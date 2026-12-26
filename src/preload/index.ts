import { contextBridge, ipcRenderer } from 'electron'

export interface FileItem {
  name: string
  path: string
  isDirectory: boolean
  children?: FileItem[]
}

export interface VSCodeExtensionItem {
  id: string
  name: string
  publisher: string
  publisherId?: string
  verified?: boolean
  description: string
  version: string
  categories?: string[]
  iconUrl?: string | null
  packCount?: number
  activationMs?: number
  downloadCount?: number
  rating?: number
  installed?: boolean
  enabled?: boolean
  recommended?: boolean
  readme?: string
  walkthroughs?: {
    id: string
    title: string
    description: string
    steps: { id: string; title: string; description: string }[]
  }[]
  source?: string
}

export interface ElectronAPI {
  // Platform & Window controls
  platform: NodeJS.Platform
  minimize: () => void
  maximize: () => void
  close: () => void
  newWindow: () => void
  onWindowFocusChange: (callback: (focused: boolean) => void) => () => void
  onFullScreenChange: (callback: (isFullScreen: boolean) => void) => () => void

  // File System Operations
  openFolderDialog: () => Promise<string | null>
  openFileDialog: () => Promise<string | null>
  createFileDialog: () => Promise<string | null>
  openAnyDialog: () => Promise<{ path: string; isDirectory: boolean } | null>
  readDirectory: (dirPath: string) => Promise<FileItem[]>
  readFile: (filePath: string) => Promise<string>
  writeFile: (filePath: string, content: string) => Promise<boolean>
  createFile: (filePath: string) => Promise<boolean>
  createDirectory: (dirPath: string) => Promise<boolean>
  deleteItem: (targetPath: string) => Promise<boolean>
  renameItem: (oldPath: string, newPath: string) => Promise<boolean>
  revealInFinder: (targetPath: string) => Promise<boolean>
  readWorkspaceRecommendations: (rootPath: string) => Promise<string[]>
  gitGetFileHistory: (
    projectPath: string,
    filePath: string
  ) => Promise<{ hash: string; shortHash: string; author: string; relativeDate: string; message: string }[]>
  searchWorkspace: (
    rootPath: string,
    query: string,
    options?: {
      matchCase?: boolean
      wholeWord?: boolean
      useRegex?: boolean
      include?: string
      exclude?: string
    }
  ) => Promise<{
    results: {
      filePath: string
      relativePath: string
      matches: { line: number; column: number; length: number; preview: string }[]
    }[]
    totalMatches: number
    truncated: boolean
    error: string | null
  }>
  replaceInWorkspace: (
    rootPath: string,
    query: string,
    replacement: string,
    options?: {
      matchCase?: boolean
      wholeWord?: boolean
      useRegex?: boolean
      filePaths?: string[]
    }
  ) => Promise<{ replacedFiles: number; replacedCount: number; error: string | null }>

  // Terminal PTY
  terminalCreate: (options?: { cols?: number; rows?: number }) => Promise<string>
  terminalWrite: (id: string, data: string) => void
  terminalResize: (id: string, cols: number, rows: number) => void
  terminalKill: (id: string) => void
  onTerminalData: (callback: (id: string, data: string) => void) => () => void

  // Git & GitLens
  gitGetFileAtHead: (
    projectPath: string,
    filePath: string
  ) => Promise<{ content: string; error: string | null }>
  saveAsDialog: (
    defaultName: string,
    content: string,
    defaultDir?: string | null
  ) => Promise<{ canceled: boolean; filePath: string | null }>
  gitGetStatus: (projectPath: string) => Promise<{
    branch: string
    modified: number
    files: string[]
    hasRemote: boolean
    changes: {
      path: string
      status: string
      indexStatus: string
      worktreeStatus: string
      staged: boolean
      unstaged: boolean
    }[]
    stats: {
      additions: number
      deletions: number
      changedFilesCount: number
    }
  }>
  gitGetHistory: (projectPath: string) => Promise<
    {
      hash: string
      shortHash: string
      author: string
      email: string
      date: string
      relativeDate: string
      message: string
      refs: string[]
      parents: string[]
    }[]
  >
  gitGetCommitDetails: (
    projectPath: string,
    hash: string
  ) => Promise<{ body: string; files: { status: string; path: string }[] }>
  gitStageFile: (projectPath: string, filePath: string) => Promise<boolean>
  gitUnstageFile: (projectPath: string, filePath: string) => Promise<boolean>
  gitStageAll: (projectPath: string) => Promise<boolean>
  gitUnstageAll: (projectPath: string) => Promise<boolean>
  gitDiscardFile: (projectPath: string, filePath: string, isUntracked: boolean) => Promise<boolean>
  gitStash: (projectPath: string) => Promise<{ success: boolean; message: string }>
  gitCommit: (
    projectPath: string,
    message: string,
    options?: { amend?: boolean }
  ) => Promise<boolean>
  gitPush: (projectPath: string) => Promise<{ success: boolean; output: string }>
  gitGenerateCommitMessage: (projectPath: string) => Promise<string>
  gitClone: (
    repoUrl: string,
    targetParentDir: string
  ) => Promise<{ success: boolean; path?: string; error?: string }>

  // Extensions (Local VS Code + VSIX + Open-VSX Marketplace)
  extensionsListInstalled: () => Promise<VSCodeExtensionItem[]>
  extensionsListPopular: () => Promise<{ items: VSCodeExtensionItem[]; offline: boolean }>
  extensionsInstallVsix: () => Promise<{
    success: boolean
    canceled?: boolean
    error?: string
    extension?: VSCodeExtensionItem
  }>
  extensionsSearchMarketplace: (
    query: string
  ) => Promise<{ items: VSCodeExtensionItem[]; offline: boolean }>
  extensionsGetDetails: (extId: string) => Promise<{
    ok: boolean
    iconUrl?: string | null
    publisherDomain?: string | null
    verified?: boolean
    readme?: string
    changelog?: string
    description?: string
    version?: string
    license?: string
    licenseUrl?: string
    repository?: string
    homepage?: string
    bugs?: string
    publishedDate?: string
    lastUpdated?: string
    downloadCount?: number
    rating?: number
    reviewCount?: number
    categories?: string[]
    tags?: string[]
    contributions?: {
      commands: { command: string; title: string; category?: string }[]
      settings: { key: string; type?: string; default?: string; description?: string }[]
      languages: { id: string; extensions: string[] }[]
      keybindings: { command: string; key?: string; mac?: string }[]
      themes: { label: string; uiTheme?: string }[]
    }
    extensionDependencies?: string[]
    extensionPack?: string[]
    vscodeEngine?: string
    error?: string
  }>
  extensionsInstallMarketplace: (ext: VSCodeExtensionItem) => Promise<boolean>
  extensionsToggle: (id: string, enabled: boolean) => Promise<boolean>
  extensionsUninstall: (id: string) => Promise<boolean>

  // Docker
  dockerGetContainers: () => Promise<{ error?: string; containers?: any[] }>
  dockerAction: (action: 'start' | 'stop' | 'rm', containerId: string) => Promise<{ success: boolean; error?: string }>

  // Local AI Auto-Detect, Inline Completion, System Metrics & REST Client
  detectLocalModels: () =>
    Promise<Array<{ provider: 'ollama' | 'lmstudio' | 'mlx'; model: string; endpoint: string }>>
  aiInlineComplete: (payload: {
    model: string
    prefix: string
    suffix: string
    language: string
  }) => Promise<{ completion: string }>
  getSystemMetrics: () => Promise<{ ramMB: number; processCount: number }>
  liveServerStart: (payload: {
    rootDir: string
    entryFile?: string | null
  }) => Promise<{ ok: boolean; url: string | null; port: number; error: string | null }>
  liveServerStop: () => Promise<{ ok: boolean }>
  restRequest: (payload: {
    method: string
    url: string
    headers?: Record<string, string>
    body?: string
  }) => Promise<{
    status: number
    statusText: string
    durationMs: number
    sizeBytes: number
    headers: Record<string, string>
    body: string
    error: string | null
  }>

  // Live Listening Ports & Project Rules
  portsListActive: () => Promise<{
    ports: Array<{ port: number; pid: number; processName: string; address: string; url: string }>
    error: string | null
  }>
  portsKillProcess: (pid: number) => Promise<{ ok: boolean; error: string | null }>
  readProjectRules: (rootPath: string) => Promise<{
    found: boolean
    fileName: string | null
    filePath: string | null
    content: string
  }>

  // Safe Storage (Encrypted Settings)
  saveApiKey: (provider: string, key: string) => Promise<boolean>
  getApiKey: (provider: string) => Promise<string>

  // AI Chat & Agent Streaming
  aiChatStream: (
    payload: {
      provider: string
      model: string
      messages: { role: string; content: string }[]
      temperature?: number
    },
    onChunk: (chunk: string) => void,
    onComplete: (fullResponse: string) => void,
    onError: (err: string) => void
  ) => () => void

  // Local URL detection event
  onLocalUrlDetected: (callback: (url: string) => void) => () => void

  // In-App Auto-Updater (VS Code / Antigravity style)
  getAppVersion: () => Promise<string>
  checkUpdate: () => Promise<{
    ok: boolean
    source?: string
    hasUpdate: boolean
    currentVersion: string
    latestVersion: string
    releaseTitle?: string
    releaseUrl?: string
    releaseNotes?: string
    directZipUrl?: string | null
    downloadUrl?: string | null
    canSelfUpdate?: boolean
    error?: string | null
  }>
  startUpdate: (downloadUrl: string, version: string) => Promise<{ ok: boolean; message: string }>
  getUpdateStatus: () => Promise<{
    status: 'idle' | 'downloading' | 'extracting' | 'ready' | 'error'
    percent: number
    message: string
    version: string
    ready: boolean
  }>
  applyUpdateAndRestart: () => Promise<{ ok: boolean; message: string }>
  onUpdateStatus: (
    callback: (st: {
      status: 'idle' | 'downloading' | 'extracting' | 'ready' | 'error'
      percent: number
      message: string
      version: string
      ready: boolean
    }) => void
  ) => () => void

  // Native macOS/Desktop Menu Events
  onMenuAction: (callback: (action: string) => void) => () => void
}

const api: ElectronAPI = {
  platform: process.platform,
  minimize: () => ipcRenderer.send('window:minimize'),
  maximize: () => ipcRenderer.send('window:maximize'),
  close: () => ipcRenderer.send('window:close'),
  newWindow: () => ipcRenderer.send('window:new'),
  onWindowFocusChange: (callback) => {
    const handler = (_event: any, focused: boolean) => callback(focused)
    ipcRenderer.on('window:focusChange', handler)
    return () => ipcRenderer.removeListener('window:focusChange', handler)
  },
  onFullScreenChange: (callback) => {
    const handler = (_event: any, isFullScreen: boolean) => callback(isFullScreen)
    ipcRenderer.on('window:fullScreenChange', handler)
    return () => ipcRenderer.removeListener('window:fullScreenChange', handler)
  },

  openFolderDialog: () => ipcRenderer.invoke('fs:openFolderDialog'),
  openFileDialog: () => ipcRenderer.invoke('fs:openFileDialog'),
  createFileDialog: () => ipcRenderer.invoke('fs:createFileDialog'),
  openAnyDialog: () => ipcRenderer.invoke('fs:openAnyDialog'),
  readDirectory: (dirPath: string) => ipcRenderer.invoke('fs:readDirectory', dirPath),
  readFile: (filePath: string) => ipcRenderer.invoke('fs:readFile', filePath),
  writeFile: (filePath: string, content: string) => ipcRenderer.invoke('fs:writeFile', filePath, content),
  saveAsDialog: (defaultName: string, content: string, defaultDir?: string | null) =>
    ipcRenderer.invoke('fs:saveAsDialog', defaultName, content, defaultDir),
  gitGetFileAtHead: (projectPath: string, filePath: string) =>
    ipcRenderer.invoke('git:getFileAtHead', projectPath, filePath),
  createFile: (filePath: string) => ipcRenderer.invoke('fs:createFile', filePath),
  createDirectory: (dirPath: string) => ipcRenderer.invoke('fs:createDirectory', dirPath),
  deleteItem: (targetPath: string) => ipcRenderer.invoke('fs:deleteItem', targetPath),
  renameItem: (oldPath: string, newPath: string) => ipcRenderer.invoke('fs:renameItem', oldPath, newPath),
  revealInFinder: (targetPath: string) => ipcRenderer.invoke('fs:revealInFinder', targetPath),
  readWorkspaceRecommendations: (rootPath: string) =>
    ipcRenderer.invoke('fs:readWorkspaceRecommendations', rootPath),
  gitGetFileHistory: (projectPath: string, filePath: string) =>
    ipcRenderer.invoke('git:getFileHistory', projectPath, filePath),
  searchWorkspace: (rootPath, query, options) =>
    ipcRenderer.invoke('fs:searchWorkspace', rootPath, query, options),
  replaceInWorkspace: (rootPath, query, replacement, options) =>
    ipcRenderer.invoke('fs:replaceInWorkspace', rootPath, query, replacement, options),

  terminalCreate: (options) => ipcRenderer.invoke('terminal:create', options),
  terminalWrite: (id, data) => ipcRenderer.send('terminal:write', { id, data }),
  terminalResize: (id, cols, rows) => ipcRenderer.send('terminal:resize', { id, cols, rows }),
  terminalKill: (id) => ipcRenderer.send('terminal:kill', id),
  onTerminalData: (callback) => {
    const handler = (_event: any, { id, data }: { id: string; data: string }) => callback(id, data)
    ipcRenderer.on('terminal:data', handler)
    return () => ipcRenderer.removeListener('terminal:data', handler)
  },

  gitGetStatus: (projectPath) => ipcRenderer.invoke('git:getStatus', projectPath),
  gitGetHistory: (projectPath) => ipcRenderer.invoke('git:getHistory', projectPath),
  gitGetCommitDetails: (projectPath, hash) => ipcRenderer.invoke('git:getCommitDetails', projectPath, hash),
  gitStageFile: (projectPath, filePath) => ipcRenderer.invoke('git:stageFile', projectPath, filePath),
  gitUnstageFile: (projectPath, filePath) => ipcRenderer.invoke('git:unstageFile', projectPath, filePath),
  gitStageAll: (projectPath) => ipcRenderer.invoke('git:stageAll', projectPath),
  gitUnstageAll: (projectPath) => ipcRenderer.invoke('git:unstageAll', projectPath),
  gitDiscardFile: (projectPath, filePath, isUntracked) =>
    ipcRenderer.invoke('git:discardFile', projectPath, filePath, isUntracked),
  gitStash: (projectPath) => ipcRenderer.invoke('git:stash', projectPath),
  gitCommit: (projectPath, message, options) => ipcRenderer.invoke('git:commit', projectPath, message, options),
  gitPush: (projectPath) => ipcRenderer.invoke('git:push', projectPath),
  gitGenerateCommitMessage: (projectPath) => ipcRenderer.invoke('git:generateCommitMessage', projectPath),
  gitClone: (repoUrl, targetParentDir) => ipcRenderer.invoke('git:clone', repoUrl, targetParentDir),

  extensionsListInstalled: () => ipcRenderer.invoke('extensions:listInstalled'),
  extensionsListPopular: () => ipcRenderer.invoke('extensions:listPopular'),
  extensionsInstallVsix: () => ipcRenderer.invoke('extensions:installVsix'),
  extensionsSearchMarketplace: (query) => ipcRenderer.invoke('extensions:searchMarketplace', query),
  extensionsGetDetails: (extId) => ipcRenderer.invoke('extensions:getDetails', extId),
  extensionsInstallMarketplace: (ext) => ipcRenderer.invoke('extensions:installMarketplace', ext),
  extensionsToggle: (id, enabled) => ipcRenderer.invoke('extensions:toggle', id, enabled),
  extensionsUninstall: (id) => ipcRenderer.invoke('extensions:uninstall', id),

  dockerGetContainers: () => ipcRenderer.invoke('docker:getContainers'),
  dockerAction: (action, containerId) => ipcRenderer.invoke('docker:action', { action, containerId }),

  detectLocalModels: () => ipcRenderer.invoke('ai:detectLocalModels'),
  aiInlineComplete: (payload) => ipcRenderer.invoke('ai:inlineComplete', payload),
  getSystemMetrics: () => ipcRenderer.invoke('system:getMetrics'),
  liveServerStart: (payload) => ipcRenderer.invoke('liveServer:start', payload),
  liveServerStop: () => ipcRenderer.invoke('liveServer:stop'),
  restRequest: (payload) => ipcRenderer.invoke('rest:request', payload),
  portsListActive: () => ipcRenderer.invoke('ports:listActive'),
  portsKillProcess: (pid) => ipcRenderer.invoke('ports:killProcess', pid),
  readProjectRules: (rootPath) => ipcRenderer.invoke('fs:readProjectRules', rootPath),

  saveApiKey: (provider, key) => ipcRenderer.invoke('settings:saveApiKey', provider, key),
  getApiKey: (provider) => ipcRenderer.invoke('settings:getApiKey', provider),

  aiChatStream: (payload, onChunk, onComplete, onError) => {
    const streamId = Math.random().toString(36).substring(7)
    
    const chunkHandler = (_event: any, { id, chunk }: { id: string; chunk: string }) => {
      if (id === streamId) onChunk(chunk)
    }
    const completeHandler = (_event: any, { id, response }: { id: string; response: string }) => {
      if (id === streamId) {
        onComplete(response)
        cleanup()
      }
    }
    const errorHandler = (_event: any, { id, error }: { id: string; error: string }) => {
      if (id === streamId) {
        onError(error)
        cleanup()
      }
    }

    const cleanup = () => {
      ipcRenderer.removeListener('ai:chunk', chunkHandler)
      ipcRenderer.removeListener('ai:complete', completeHandler)
      ipcRenderer.removeListener('ai:error', errorHandler)
    }

    ipcRenderer.on('ai:chunk', chunkHandler)
    ipcRenderer.on('ai:complete', completeHandler)
    ipcRenderer.on('ai:error', errorHandler)

    ipcRenderer.send('ai:startStream', { ...payload, streamId })
    return cleanup
  },

  onLocalUrlDetected: (callback) => {
    const handler = (_event: any, url: string) => callback(url)
    ipcRenderer.on('terminal:urlDetected', handler)
    return () => ipcRenderer.removeListener('terminal:urlDetected', handler)
  },

  getAppVersion: () => ipcRenderer.invoke('app:getVersion'),
  checkUpdate: () => ipcRenderer.invoke('app:checkUpdate'),
  startUpdate: (downloadUrl, version) => ipcRenderer.invoke('app:startUpdate', downloadUrl, version),
  getUpdateStatus: () => ipcRenderer.invoke('app:getUpdateStatus'),
  applyUpdateAndRestart: () => ipcRenderer.invoke('app:applyUpdateAndRestart'),
  onUpdateStatus: (callback) => {
    const handler = (_event: any, st: any) => callback(st)
    ipcRenderer.on('app:updaterStatus', handler)
    return () => ipcRenderer.removeListener('app:updaterStatus', handler)
  },

  onMenuAction: (callback) => {
    const handler = (_event: any, action: string) => callback(action)
    ipcRenderer.on('menu:action', handler)
    return () => ipcRenderer.removeListener('menu:action', handler)
  }
}

try {
  contextBridge.exposeInMainWorld('electronAPI', api)
} catch (error) {
  console.error('Failed to expose electronAPI to preload:', error)
}
