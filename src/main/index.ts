import { app, shell, BrowserWindow, ipcMain, dialog, safeStorage } from 'electron'
import { setupApplicationMenu, type MenuAction } from './menu'
import { join } from 'path'
import * as fs from 'fs'
import * as path from 'path'
import { exec, execFile, execFileSync, execSync, spawn } from 'child_process'
import * as https from 'https'
import * as http from 'http'
import * as os from 'os'
import * as pty from 'node-pty'

let mainWindow: BrowserWindow | null = null
const appWindows = new Set<BrowserWindow>()
const terminals = new Map<string, pty.IPty>()
const settingsFilePath = join(app.getPath('userData'), 'secure_keys.json')

function getTargetWindow(sender?: Electron.WebContents): BrowserWindow | null {
  if (sender) {
    const owner = BrowserWindow.fromWebContents(sender)
    if (owner && !owner.isDestroyed()) return owner
  }
  const focused = BrowserWindow.getFocusedWindow()
  if (focused && !focused.isDestroyed()) return focused
  if (mainWindow && !mainWindow.isDestroyed()) return mainWindow
  return BrowserWindow.getAllWindows().find((w) => !w.isDestroyed()) || null
}

function loadEncryptedKeys(): Record<string, string> {
  try {
    if (!fs.existsSync(settingsFilePath)) return {}
    const raw = fs.readFileSync(settingsFilePath)
    if (safeStorage.isEncryptionAvailable()) {
      const decrypted = safeStorage.decryptString(raw)
      return JSON.parse(decrypted)
    } else {
      return JSON.parse(raw.toString('utf-8'))
    }
  } catch (e) {
    console.error('Failed to load keys:', e)
    return {}
  }
}

function saveEncryptedKeys(keys: Record<string, string>): boolean {
  try {
    const jsonStr = JSON.stringify(keys)
    if (safeStorage.isEncryptionAvailable()) {
      const encrypted = safeStorage.encryptString(jsonStr)
      fs.writeFileSync(settingsFilePath, encrypted)
    } else {
      fs.writeFileSync(settingsFilePath, jsonStr, 'utf-8')
    }
    return true
  } catch (e) {
    console.error('Failed to save keys:', e)
    return false
  }
}

function createWindow(): BrowserWindow {
  const offset = (appWindows.size % 5) * 24
  const isMac = process.platform === 'darwin'
  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    x: appWindows.size > 0 ? 80 + offset : undefined,
    y: appWindows.size > 0 ? 60 + offset : undefined,
    minWidth: 1024,
    minHeight: 700,
    show: false,
    autoHideMenuBar: true,
    titleBarStyle: isMac ? 'hiddenInset' : 'hidden',
    ...(isMac ? { trafficLightPosition: { x: 14, y: 12 } } : {}),
    backgroundColor: isMac ? '#00000000' : '#181818',
    ...(isMac
      ? {
          vibrancy: 'under-window' as const,
          visualEffectState: 'followWindow' as const
        }
      : {}),
    webPreferences: {
      preload: join(__dirname, '../preload/index.js'),
      sandbox: false,
      webviewTag: true,
      contextIsolation: true,
      nodeIntegration: false
    }
  })

  appWindows.add(win)
  mainWindow = win

  win.on('focus', () => {
    mainWindow = win
    if (!win.isDestroyed()) {
      win.webContents.send('window:focusChange', true)
    }
  })

  win.on('blur', () => {
    if (!win.isDestroyed()) {
      win.webContents.send('window:focusChange', false)
    }
  })

  win.on('enter-full-screen', () => {
    if (!win.isDestroyed()) {
      win.webContents.send('window:fullScreenChange', true)
    }
  })

  win.on('leave-full-screen', () => {
    if (!win.isDestroyed()) {
      win.webContents.send('window:fullScreenChange', false)
    }
  })

  win.on('closed', () => {
    appWindows.delete(win)
    if (mainWindow === win) {
      mainWindow = appWindows.values().next().value || null
    }
  })

  win.on('ready-to-show', () => {
    win.show()
  })

  win.webContents.setWindowOpenHandler((details) => {
    shell.openExternal(details.url)
    return { action: 'deny' }
  })

  if (process.env.ELECTRON_RENDERER_URL) {
    win.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    win.loadFile(join(__dirname, '../renderer/index.html'))
  }

  return win
}

function sendMenuActionToWindow(action: MenuAction): void {
  const win = getTargetWindow()
  if (!win) {
    const fresh = createWindow()
    fresh.webContents.once('did-finish-load', () => {
      if (!fresh.isDestroyed()) fresh.webContents.send('menu:action', action)
    })
    return
  }
  if (win.isMinimized()) win.restore()
  win.focus()
  win.webContents.send('menu:action', action)
}

app.whenReady().then(() => {
  setupApplicationMenu({
    onNewWindow: () => createWindow(),
    onOpenFolderAction: () => sendMenuActionToWindow('file:open-folder'),
    onOpenRepo: () => shell.openExternal(`https://github.com/${OMNIDEV_GITHUB_REPO}`),
    onSendAction: (action) => sendMenuActionToWindow(action)
  })
  createWindow()

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow()
  })
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

// --- Window Controls ---
ipcMain.on('window:minimize', (event) => getTargetWindow(event.sender)?.minimize())
ipcMain.on('window:maximize', (event) => {
  const target = getTargetWindow(event.sender)
  if (target?.isMaximized()) target.unmaximize()
  else target?.maximize()
})
ipcMain.on('window:close', (event) => getTargetWindow(event.sender)?.close())
ipcMain.on('window:new', () => {
  createWindow()
})

// --- File System IPC Handlers ---
ipcMain.handle('fs:openFolderDialog', async (event) => {
  const target = getTargetWindow(event.sender)
  if (!target) return null
  const result = await dialog.showOpenDialog(target, {
    title: 'Open Folder',
    properties: ['openDirectory', 'createDirectory']
  })
  if (result.canceled || result.filePaths.length === 0) return null
  return result.filePaths[0]
})

ipcMain.handle('fs:openFileDialog', async (event) => {
  const target = getTargetWindow(event.sender)
  if (!target) return null
  const result = await dialog.showOpenDialog(target, {
    title: 'Open File',
    properties: ['openFile']
  })
  if (result.canceled || result.filePaths.length === 0) return null
  return result.filePaths[0]
})

ipcMain.handle('fs:createFileDialog', async (event) => {
  const target = getTargetWindow(event.sender)
  if (!target) return null
  const result = await dialog.showSaveDialog(target, {
    title: 'New File',
    buttonLabel: 'Create File',
    defaultPath: path.join(app.getPath('documents'), 'untitled.ts')
  })
  if (result.canceled || !result.filePath) return null
  fs.mkdirSync(path.dirname(result.filePath), { recursive: true })
  if (!fs.existsSync(result.filePath)) {
    fs.writeFileSync(result.filePath, '', 'utf-8')
  }
  return result.filePath
})

ipcMain.handle('fs:openAnyDialog', async (event) => {
  const target = getTargetWindow(event.sender)
  if (!target) return null
  const result = await dialog.showOpenDialog(target, {
    properties: ['openFile', 'openDirectory', 'createDirectory']
  })
  if (result.canceled || result.filePaths.length === 0) return null
  const chosen = result.filePaths[0]
  const isDirectory = fs.existsSync(chosen) && fs.statSync(chosen).isDirectory()
  return { path: chosen, isDirectory }
})

function getDirectoryTree(dirPath: string): any[] {
  try {
    const entries = fs.readdirSync(dirPath, { withFileTypes: true })
    const items = []

    for (const entry of entries) {
      if (entry.name.startsWith('.') && entry.name !== '.env') continue
      if (entry.name === 'node_modules' || entry.name === 'dist' || entry.name === 'out') continue

      const fullPath = path.join(dirPath, entry.name)
      if (entry.isDirectory()) {
        items.push({
          name: entry.name,
          path: fullPath,
          isDirectory: true,
          children: getDirectoryTree(fullPath)
        })
      } else {
        items.push({
          name: entry.name,
          path: fullPath,
          isDirectory: false
        })
      }
    }
    return items
  } catch (err) {
    console.error('Error reading dir tree:', err)
    return []
  }
}

ipcMain.handle('fs:readDirectory', async (_event, dirPath: string) => {
  return getDirectoryTree(dirPath)
})

ipcMain.handle('fs:readFile', async (_event, filePath: string) => {
  return fs.readFileSync(filePath, 'utf-8')
})

ipcMain.handle('fs:writeFile', async (_event, filePath: string, content: string) => {
  fs.writeFileSync(filePath, content, 'utf-8')
  return true
})

ipcMain.handle(
  'fs:saveAsDialog',
  async (event, defaultName: string, content: string, defaultDir?: string | null) => {
    const win = getTargetWindow(event.sender)
    const defaultPath = defaultDir ? path.join(defaultDir, defaultName) : defaultName
    const res = await dialog.showSaveDialog(win || undefined as any, {
      title: 'Save File',
      defaultPath
    })
    if (res.canceled || !res.filePath) {
      return { canceled: true, filePath: null }
    }
    fs.mkdirSync(path.dirname(res.filePath), { recursive: true })
    fs.writeFileSync(res.filePath, content, 'utf-8')
    return { canceled: false, filePath: res.filePath }
  }
)

ipcMain.handle(
  'git:getFileAtHead',
  async (_event, projectPath: string, filePath: string): Promise<{ content: string; error: string | null }> => {
    try {
      const relPath = path.isAbsolute(filePath)
        ? path.relative(projectPath, filePath)
        : filePath
      const normalized = relPath.replace(/\\/g, '/')
      const content = execFileSync('git', ['show', `HEAD:${normalized}`], {
        cwd: projectPath,
        encoding: 'utf-8',
        maxBuffer: 5 * 1024 * 1024,
        stdio: ['ignore', 'pipe', 'pipe']
      })
      return { content, error: null }
    } catch (e: any) {
      return { content: '', error: e?.message || 'File not in HEAD' }
    }
  }
)

ipcMain.handle('fs:createFile', async (_event, filePath: string) => {
  if (!fs.existsSync(filePath)) {
    fs.mkdirSync(path.dirname(filePath), { recursive: true })
    fs.writeFileSync(filePath, '', 'utf-8')
  }
  return true
})

ipcMain.handle('fs:createDirectory', async (_event, dirPath: string) => {
  fs.mkdirSync(dirPath, { recursive: true })
  return true
})

ipcMain.handle('fs:deleteItem', async (_event, targetPath: string) => {
  if (fs.existsSync(targetPath)) {
    const stat = fs.statSync(targetPath)
    if (stat.isDirectory()) {
      fs.rmSync(targetPath, { recursive: true, force: true })
    } else {
      fs.unlinkSync(targetPath)
    }
  }
  return true
})

ipcMain.handle('fs:renameItem', async (_event, oldPath: string, newPath: string) => {
  fs.renameSync(oldPath, newPath)
  return true
})

ipcMain.handle('fs:revealInFinder', async (_event, targetPath: string) => {
  if (targetPath && fs.existsSync(targetPath)) {
    shell.showItemInFolder(targetPath)
    return true
  }
  return false
})

ipcMain.handle('fs:readWorkspaceRecommendations', async (_event, rootPath: string) => {
  if (!rootPath) return []
  const recPath = join(rootPath, '.vscode', 'extensions.json')
  if (!fs.existsSync(recPath)) return []
  try {
    const raw = fs.readFileSync(recPath, 'utf8').replace(/\/\/.*$/gm, '')
    const parsed = JSON.parse(raw)
    return Array.isArray(parsed.recommendations) ? parsed.recommendations : []
  } catch {
    return []
  }
})

ipcMain.handle('git:getFileHistory', async (_event, projectPath: string, filePath: string) => {
  if (!projectPath || !filePath || !fs.existsSync(projectPath)) return []
  try {
    const rel = path.relative(projectPath, filePath)
    const out = execFileSync(
      'git',
      ['log', '-n', '20', '--pretty=format:%H|%h|%an|%ar|%s', '--', rel],
      { cwd: projectPath, encoding: 'utf8', maxBuffer: 2 * 1024 * 1024 }
    )
    return out
      .split(/\r?\n/)
      .filter(Boolean)
      .map((line) => {
        const [hash, shortHash, author, relativeDate, ...msgParts] = line.split('|')
        return { hash, shortHash, author, relativeDate, message: msgParts.join('|') }
      })
  } catch {
    return []
  }
})

const SEARCH_IGNORED_DIRS = new Set([
  'node_modules',
  '.git',
  'dist',
  'out',
  '.next',
  'build',
  '.cache',
  'coverage',
  '__pycache__',
  '.venv',
  'venv'
])

const BINARY_EXTENSIONS = new Set([
  '.png', '.jpg', '.jpeg', '.gif', '.webp', '.ico', '.icns', '.pdf', '.zip',
  '.dmg', '.tar', '.gz', '.woff', '.woff2', '.ttf', '.eot', '.mp3', '.mp4',
  '.mov', '.exe', '.dll', '.dylib', '.so', '.node', '.lock', '.tsbuildinfo'
])

function buildSearchRegex(
  query: string,
  options?: { matchCase?: boolean; wholeWord?: boolean; useRegex?: boolean }
): RegExp {
  const escaped = options?.useRegex ? query : query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const pattern = options?.wholeWord ? `\\b${escaped}\\b` : escaped
  const flags = options?.matchCase ? 'g' : 'gi'
  return new RegExp(pattern, flags)
}

function matchesFilterPattern(relPath: string, patternStr?: string): boolean {
  if (!patternStr || !patternStr.trim()) return true
  const tokens = patternStr
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean)
  if (tokens.length === 0) return true
  const lower = relPath.toLowerCase()
  return tokens.some((tok) => {
    const cleaned = tok.replace(/^\*+\/?/, '').replace(/\*+$/, '')
    return cleaned ? lower.includes(cleaned) : true
  })
}

ipcMain.handle(
  'fs:searchWorkspace',
  async (
    _event,
    rootPath: string,
    query: string,
    options?: {
      matchCase?: boolean
      wholeWord?: boolean
      useRegex?: boolean
      include?: string
      exclude?: string
    }
  ) => {
    if (!rootPath || !query || !fs.existsSync(rootPath)) {
      return { results: [], totalMatches: 0, truncated: false, error: null }
    }
    let regex: RegExp
    try {
      regex = buildSearchRegex(query, options)
    } catch (err: any) {
      return { results: [], totalMatches: 0, truncated: false, error: err?.message || 'Invalid regex' }
    }

    const results: {
      filePath: string
      relativePath: string
      matches: { line: number; column: number; length: number; preview: string }[]
    }[] = []
    let totalMatches = 0
    let truncated = false
    const MAX_TOTAL_MATCHES = 500
    const MAX_FILE_BYTES = 1024 * 1024

    const walk = (dir: string) => {
      if (truncated) return
      let entries: fs.Dirent[]
      try {
        entries = fs.readdirSync(dir, { withFileTypes: true })
      } catch {
        return
      }
      for (const entry of entries) {
        if (truncated) return
        if (entry.isDirectory()) {
          if (SEARCH_IGNORED_DIRS.has(entry.name)) continue
          walk(join(dir, entry.name))
        } else if (entry.isFile()) {
          const ext = path.extname(entry.name).toLowerCase()
          if (BINARY_EXTENSIONS.has(ext)) continue
          const fullPath = join(dir, entry.name)
          const relPath = path.relative(rootPath, fullPath)
          if (options?.include && !matchesFilterPattern(relPath, options.include)) continue
          if (options?.exclude && options.exclude.trim() && matchesFilterPattern(relPath, options.exclude)) continue

          let stat: fs.Stats
          try {
            stat = fs.statSync(fullPath)
          } catch {
            continue
          }
          if (stat.size > MAX_FILE_BYTES) continue

          let content: string
          try {
            content = fs.readFileSync(fullPath, 'utf8')
          } catch {
            continue
          }
          if (content.includes('\0')) continue

          const lines = content.split(/\r?\n/)
          const fileMatches: { line: number; column: number; length: number; preview: string }[] = []
          for (let i = 0; i < lines.length; i++) {
            const lineText = lines[i]
            regex.lastIndex = 0
            let match: RegExpExecArray | null
            while ((match = regex.exec(lineText)) !== null) {
              if (match[0].length === 0) {
                regex.lastIndex++
                continue
              }
              fileMatches.push({
                line: i + 1,
                column: match.index + 1,
                length: match[0].length,
                preview: lineText.slice(0, 220)
              })
              totalMatches++
              if (totalMatches >= MAX_TOTAL_MATCHES) {
                truncated = true
                break
              }
            }
            if (truncated) break
          }
          if (fileMatches.length > 0) {
            results.push({ filePath: fullPath, relativePath: relPath, matches: fileMatches })
          }
        }
      }
    }

    walk(rootPath)
    return { results, totalMatches, truncated, error: null }
  }
)

ipcMain.handle(
  'fs:replaceInWorkspace',
  async (
    _event,
    rootPath: string,
    query: string,
    replacement: string,
    options?: {
      matchCase?: boolean
      wholeWord?: boolean
      useRegex?: boolean
      filePaths?: string[]
    }
  ) => {
    if (!rootPath || !query || !fs.existsSync(rootPath)) {
      return { replacedFiles: 0, replacedCount: 0, error: 'Invalid workspace or query' }
    }
    let regex: RegExp
    try {
      regex = buildSearchRegex(query, options)
    } catch (err: any) {
      return { replacedFiles: 0, replacedCount: 0, error: err?.message || 'Invalid regex' }
    }

    const targets = (options?.filePaths || []).filter((fp) => {
      const resolved = path.resolve(fp)
      return resolved.startsWith(path.resolve(rootPath) + path.sep) && fs.existsSync(resolved)
    })

    let replacedFiles = 0
    let replacedCount = 0
    for (const filePath of targets) {
      try {
        const content = fs.readFileSync(filePath, 'utf8')
        let count = 0
        const updated = content.replace(regex, (m) => {
          count++
          return options?.useRegex ? m.replace(new RegExp(regex.source, options?.matchCase ? '' : 'i'), replacement) : replacement
        })
        if (count > 0 && updated !== content) {
          fs.writeFileSync(filePath, updated, 'utf8')
          replacedFiles++
          replacedCount += count
        }
      } catch {
        // skip unreadable files
      }
    }
    return { replacedFiles, replacedCount, error: null }
  }
)

// --- Terminal PTY Handlers ---
ipcMain.handle('terminal:create', async (_event, options) => {
  const isWin = process.platform === 'win32'
  const shellPath = isWin
    ? process.env.COMSPEC || 'powershell.exe'
    : process.env.SHELL || '/bin/zsh'
  const termId = Math.random().toString(36).substring(7)

  const ptyProcess = pty.spawn(shellPath, [], {
    name: 'xterm-256color',
    cols: options?.cols || 80,
    rows: options?.rows || 24,
    cwd: os.homedir(),
    env: process.env as Record<string, string>
  })

  terminals.set(termId, ptyProcess)

  ptyProcess.onData((data: string) => {
    mainWindow?.webContents.send('terminal:data', { id: termId, data })

    // Auto-Port URL Detection regex
    const urlMatch = data.match(/http:\/\/(localhost|127\.0\.0\.1):[0-9]{3,5}/)
    if (urlMatch) {
      mainWindow?.webContents.send('terminal:urlDetected', urlMatch[0])
    }
  })

  ptyProcess.onExit(() => {
    terminals.delete(termId)
  })

  return termId
})

ipcMain.on('terminal:write', (_event, { id, data }: { id: string; data: string }) => {
  const term = terminals.get(id)
  term?.write(data)
})

ipcMain.on('terminal:resize', (_event, { id, cols, rows }: { id: string; cols: number; rows: number }) => {
  const term = terminals.get(id)
  term?.resize(cols, rows)
})

ipcMain.on('terminal:kill', (_event, id: string) => {
  const term = terminals.get(id)
  if (term) {
    term.kill()
    terminals.delete(id)
  }
})

// --- Git & GitLens Helpers ---
function toCompactRelativeDate(rel: string): string {
  const s = rel.trim()
  const match = s.match(/^(\d+)\s+(second|minute|hour|day|week|month|year)s?\s+ago$/i)
  if (!match) return s
  const num = match[1]
  const unit = match[2].toLowerCase()
  const map: Record<string, string> = {
    second: 's',
    minute: 'm',
    hour: 'h',
    day: 'd',
    week: 'w',
    month: 'mo',
    year: 'y'
  }
  return `${num}${map[unit] || unit[0]}`
}

function parsePorcelainStatus(output: string) {
  const lines = output.split('\n').filter((l) => l.length > 0)
  return lines.map((line) => {
    const indexStatus = line[0] || ' '
    const worktreeStatus = line[1] || ' '
    let filePath = line.slice(3).trim()
    if (filePath.includes(' -> ')) {
      filePath = filePath.split(' -> ')[1].trim()
    }
    if (filePath.startsWith('"') && filePath.endsWith('"')) {
      filePath = filePath.slice(1, -1)
    }

    const isUntracked = indexStatus === '?' && worktreeStatus === '?'
    const staged = !isUntracked && indexStatus !== ' '
    let status = 'M'
    if (isUntracked) status = 'U'
    else if (indexStatus === 'A' || worktreeStatus === 'A') status = 'A'
    else if (indexStatus === 'D' || worktreeStatus === 'D') status = 'D'
    else if (indexStatus === 'R' || worktreeStatus === 'R') status = 'R'

    return {
      path: filePath,
      status,
      indexStatus,
      worktreeStatus,
      staged,
      unstaged: isUntracked || worktreeStatus !== ' '
    }
  })
}

function getNumStat(projectPath: string) {
  let additions = 0
  let deletions = 0
  try {
    const unstaged = execSync('git diff --numstat 2>/dev/null', { cwd: projectPath, encoding: 'utf-8' })
    const staged = execSync('git diff --cached --numstat 2>/dev/null', { cwd: projectPath, encoding: 'utf-8' })
    for (const line of [...unstaged.split('\n'), ...staged.split('\n')]) {
      if (!line.trim()) continue
      const [add, del] = line.split('\t')
      const a = parseInt(add, 10)
      const d = parseInt(del, 10)
      if (!Number.isNaN(a)) additions += a
      if (!Number.isNaN(d)) deletions += d
    }
  } catch {
    // ignore diff stat errors on initial repo
  }
  return { additions, deletions }
}

ipcMain.handle('git:getStatus', async (_event, projectPath: string) => {
  try {
    const branch = execSync('git rev-parse --abbrev-ref HEAD 2>/dev/null', {
      cwd: projectPath,
      encoding: 'utf-8'
    }).trim()
    const statusOutput = execSync('git status --porcelain 2>/dev/null', {
      cwd: projectPath,
      encoding: 'utf-8'
    })
    const remotes = execSync('git remote 2>/dev/null', {
      cwd: projectPath,
      encoding: 'utf-8'
    }).trim()
    const files = statusOutput.split('\n').filter(Boolean)
    const changes = parsePorcelainStatus(statusOutput)
    const numStat = getNumStat(projectPath)
    return {
      branch: branch || 'main',
      modified: files.length,
      files,
      hasRemote: remotes.length > 0,
      changes,
      stats: {
        additions: numStat.additions,
        deletions: numStat.deletions,
        changedFilesCount: changes.length
      }
    }
  } catch {
    return {
      branch: 'none',
      modified: 0,
      files: [],
      hasRemote: false,
      changes: [],
      stats: { additions: 0, deletions: 0, changedFilesCount: 0 }
    }
  }
})

ipcMain.handle('git:getHistory', async (_event, projectPath: string) => {
  try {
    const raw = execSync(
      'git log -n 40 --pretty=format:"%H|%h|%an|%ae|%ar|%s|%D|%P" 2>/dev/null',
      { cwd: projectPath, encoding: 'utf-8' }
    )
    return raw
      .split('\n')
      .filter(Boolean)
      .map((line) => {
        const parts = line.split('|')
        const hash = parts[0] || ''
        const shortHash = parts[1] || hash.slice(0, 7)
        const author = parts[2] || 'Unknown'
        const email = parts[3] || ''
        const relativeDate = parts[4] || ''
        const date = toCompactRelativeDate(relativeDate)
        const message = parts[5] || ''
        const refsRaw = parts[6] || ''
        const parentsRaw = parts[7] || ''
        const refs = refsRaw
          .split(',')
          .map((r) => r.trim())
          .filter(Boolean)
        const parents = parentsRaw.split(' ').filter(Boolean)
        return {
          hash,
          shortHash,
          author,
          email,
          date,
          relativeDate,
          message,
          refs,
          parents
        }
      })
  } catch {
    return []
  }
})

ipcMain.handle('git:getCommitDetails', async (_event, projectPath: string, hash: string) => {
  try {
    const raw = execFileSync(
      'git',
      ['show', '--name-status', '--format=%B', hash],
      { cwd: projectPath, encoding: 'utf-8' }
    )
    const lines = raw.split('\n')
    const files: { status: string; path: string }[] = []
    const bodyLines: string[] = []
    for (const line of lines) {
      const m = line.match(/^([MADRCU])\t(.+)$/)
      if (m) {
        files.push({ status: m[1], path: m[2] })
      } else if (line.trim()) {
        bodyLines.push(line)
      }
    }
    return { body: bodyLines.join('\n'), files }
  } catch {
    return { body: '', files: [] }
  }
})

ipcMain.handle('git:stageFile', async (_event, projectPath: string, filePath: string) => {
  try {
    execFileSync('git', ['add', '--', filePath], { cwd: projectPath })
    return true
  } catch {
    return false
  }
})

ipcMain.handle('git:unstageFile', async (_event, projectPath: string, filePath: string) => {
  try {
    execFileSync('git', ['reset', 'HEAD', '--', filePath], { cwd: projectPath })
    return true
  } catch {
    return false
  }
})

ipcMain.handle('git:stageAll', async (_event, projectPath: string) => {
  try {
    execFileSync('git', ['add', '-A'], { cwd: projectPath })
    return true
  } catch {
    return false
  }
})

ipcMain.handle('git:unstageAll', async (_event, projectPath: string) => {
  try {
    execFileSync('git', ['reset', 'HEAD'], { cwd: projectPath })
    return true
  } catch {
    return false
  }
})

ipcMain.handle(
  'git:discardFile',
  async (_event, projectPath: string, filePath: string, isUntracked: boolean) => {
    try {
      if (isUntracked) {
        const target = path.join(projectPath, filePath)
        if (fs.existsSync(target)) {
          fs.rmSync(target, { recursive: true, force: true })
        }
      } else {
        execFileSync('git', ['checkout', '--', filePath], { cwd: projectPath })
      }
      return true
    } catch {
      return false
    }
  }
)

ipcMain.handle('git:stash', async (_event, projectPath: string) => {
  try {
    execFileSync('git', ['stash', 'push', '-u', '-m', 'OmniDev Studio Stash'], {
      cwd: projectPath
    })
    return { success: true, message: 'Stashed working changes.' }
  } catch (e: any) {
    return { success: false, message: e.message || 'Stash failed' }
  }
})

ipcMain.handle(
  'git:commit',
  async (_event, projectPath: string, message: string, options?: { amend?: boolean }) => {
    try {
      const stagedCheck = execSync('git diff --cached --name-only 2>/dev/null', {
        cwd: projectPath,
        encoding: 'utf-8'
      }).trim()
      if (!stagedCheck && !options?.amend) {
        execFileSync('git', ['add', '-A'], { cwd: projectPath })
      }
      const args = ['commit', '-m', message]
      if (options?.amend) {
        args.push('--amend')
      }
      execFileSync('git', args, { cwd: projectPath })
      return true
    } catch (e) {
      console.error('Git commit error:', e)
      return false
    }
  }
)

ipcMain.handle('git:push', async (_event, projectPath: string) => {
  return new Promise((resolve) => {
    exec('git push', { cwd: projectPath }, (err, stdout, stderr) => {
      if (err) {
        resolve({ success: false, output: stderr || err.message })
      } else {
        resolve({ success: true, output: stdout || 'Successfully pushed to remote.' })
      }
    })
  })
})

ipcMain.handle('git:generateCommitMessage', async (_event, projectPath: string) => {
  try {
    const stagedNames = execSync('git diff --cached --name-only 2>/dev/null', {
      cwd: projectPath,
      encoding: 'utf-8'
    }).trim()
    const unstagedNames = execSync('git status --porcelain 2>/dev/null', {
      cwd: projectPath,
      encoding: 'utf-8'
    }).trim()
    const targetNames = stagedNames || unstagedNames
    if (!targetNames) return 'chore: update workspace'
    const count = targetNames.split('\n').filter(Boolean).length
    const firstFile = targetNames.split('\n')[0].replace(/^[MADRCU?\s]+/, '').split('/').pop()
    return count === 1
      ? `feat: update ${firstFile}`
      : `feat: update ${firstFile} and ${count - 1} other file${count > 2 ? 's' : ''}`
  } catch {
    return 'chore: update codebase'
  }
})

// --- Docker Extension IPC Handlers ---
ipcMain.handle('docker:getContainers', async () => {
  try {
    const raw = execSync('docker ps -a --format "{{.ID}}|{{.Image}}|{{.Command}}|{{.CreatedAt}}|{{.Status}}|{{.Ports}}|{{.Names}}"', { encoding: 'utf-8' })
    const containers = raw.split('\n').filter(Boolean).map((line) => {
      const [id, image, command, created, status, ports, names] = line.split('|')
      return { id, image, command, created, status, ports, names }
    })
    return { containers }
  } catch (err: any) {
    return { error: err.message || 'Docker not available' }
  }
})

ipcMain.handle('docker:action', async (_event, { action, containerId }: { action: string; containerId: string }) => {
  try {
    execSync(`docker ${action} ${containerId}`)
    return { success: true }
  } catch (err: any) {
    return { success: false, error: err.message }
  }
})

// --- Safe Storage (Encrypted Settings) ---
ipcMain.handle('settings:saveApiKey', async (_event, provider: string, key: string) => {
  const keys = loadEncryptedKeys()
  keys[provider.toLowerCase()] = key.trim()
  return saveEncryptedKeys(keys)
})

ipcMain.handle('settings:getApiKey', async (_event, provider: string) => {
  const keys = loadEncryptedKeys()
  return keys[provider.toLowerCase()] || ''
})

// --- Local AI Engine Auto-Detector (Ollama, LM Studio, Apple Silicon MLX) ---
ipcMain.handle('ai:detectLocalModels', async () => {
  const found: Array<{ provider: 'ollama' | 'lmstudio' | 'mlx'; model: string; endpoint: string }> = []

  const tryFetchJson = async (url: string, timeoutMs = 1400): Promise<any | null> => {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), timeoutMs)
    try {
      const res = await fetch(url, { signal: controller.signal })
      if (!res.ok) return null
      return await res.json()
    } catch {
      return null
    } finally {
      clearTimeout(timer)
    }
  }

  const [ollamaData, lmStudioData, mlxData] = await Promise.all([
    tryFetchJson('http://127.0.0.1:11434/api/tags'),
    tryFetchJson('http://127.0.0.1:1234/v1/models'),
    tryFetchJson('http://127.0.0.1:8080/v1/models')
  ])

  if (Array.isArray(ollamaData?.models)) {
    for (const m of ollamaData.models) {
      if (m?.name) {
        found.push({ provider: 'ollama', model: m.name, endpoint: 'http://127.0.0.1:11434' })
      }
    }
  }
  if (Array.isArray(lmStudioData?.data)) {
    for (const m of lmStudioData.data) {
      if (m?.id) {
        found.push({ provider: 'lmstudio', model: m.id, endpoint: 'http://127.0.0.1:1234' })
      }
    }
  }
  if (Array.isArray(mlxData?.data)) {
    for (const m of mlxData.data) {
      if (m?.id) {
        found.push({ provider: 'mlx', model: m.id, endpoint: 'http://127.0.0.1:8080' })
      }
    }
  }

  return found
})

// --- Fast Local Inline Ghost-Text Completion (Ollama FIM) ---
ipcMain.handle(
  'ai:inlineComplete',
  async (_event, payload: { model: string; prefix: string; suffix: string; language: string }) => {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(), 1800)
    try {
      const res = await fetch('http://127.0.0.1:11434/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          model: payload.model || 'qwen2.5-coder',
          prompt: `Complete the next 1-2 lines of ${payload.language} code only. No markdown, no explanation.\n${payload.prefix.slice(-500)}`,
          stream: false,
          options: { num_predict: 48, temperature: 0.1, stop: ['\n\n', '```'] }
        })
      })
      if (!res.ok) return { completion: '' }
      const data: any = await res.json()
      return { completion: String(data?.response || '').replace(/^```[\w]*\n?/, '').replace(/```$/, '') }
    } catch {
      return { completion: '' }
    } finally {
      clearTimeout(timer)
    }
  }
)

// --- Built-in Static Live Server (Go Live for HTML/CSS/JS workspaces) ---
let liveHttpServer: http.Server | null = null
let liveServerPort = 0

const LIVE_MIME_TYPES: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.otf': 'font/otf',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.wasm': 'application/wasm',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8'
}

function stopBuiltInLiveServer(): Promise<void> {
  return new Promise((resolve) => {
    if (!liveHttpServer) {
      liveServerPort = 0
      resolve()
      return
    }
    const srv = liveHttpServer
    liveHttpServer = null
    liveServerPort = 0
    try {
      srv.close(() => resolve())
    } catch {
      resolve()
    }
  })
}

ipcMain.handle(
  'liveServer:start',
  async (_event, payload: { rootDir: string; entryFile?: string | null }) => {
    if (!payload?.rootDir || typeof payload.rootDir !== 'string') {
      return { ok: false, url: null, port: 0, error: 'Open a folder first to start Live Server.' }
    }
    let resolvedRoot: string
    try {
      resolvedRoot = fs.realpathSync(payload.rootDir)
    } catch {
      return { ok: false, url: null, port: 0, error: 'Workspace folder does not exist.' }
    }

    await stopBuiltInLiveServer()

    const server = http.createServer((req, res) => {
      try {
        const reqUrl = new URL(req.url || '/', 'http://127.0.0.1')
        let relPath = decodeURIComponent(reqUrl.pathname)
        if (relPath === '/' || relPath === '') {
          relPath = '/index.html'
        }
        const candidate = path.resolve(resolvedRoot, '.' + relPath)
        if (candidate !== resolvedRoot && !candidate.startsWith(resolvedRoot + path.sep)) {
          res.writeHead(403)
          res.end('Forbidden')
          return
        }
        let targetFile = candidate
        if (fs.existsSync(targetFile) && fs.statSync(targetFile).isDirectory()) {
          targetFile = join(targetFile, 'index.html')
        }
        if (!fs.existsSync(targetFile) || !fs.statSync(targetFile).isFile()) {
          res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' })
          res.end(`404 Not Found: ${relPath}`)
          return
        }
        const realTarget = fs.realpathSync(targetFile)
        if (!realTarget.startsWith(resolvedRoot + path.sep)) {
          res.writeHead(403)
          res.end('Forbidden')
          return
        }
        const ext = path.extname(realTarget).toLowerCase()
        res.writeHead(200, {
          'Content-Type': LIVE_MIME_TYPES[ext] || 'application/octet-stream',
          'Cache-Control': 'no-store, no-cache, must-revalidate'
        })
        fs.createReadStream(realTarget).pipe(res)
      } catch {
        res.writeHead(500)
        res.end('Internal Server Error')
      }
    })

    const bindPort = (portToTry: number): Promise<number> =>
      new Promise((resolve, reject) => {
        server.once('error', (err: any) => {
          if (err?.code === 'EADDRINUSE' && portToTry >= 5500 && portToTry < 5520) {
            resolve(bindPort(portToTry + 1))
          } else if (err?.code === 'EADDRINUSE' && portToTry !== 0) {
            resolve(bindPort(0))
          } else {
            reject(err)
          }
        })
        server.listen(portToTry, '127.0.0.1', () => {
          const addr = server.address()
          const bound = typeof addr === 'object' && addr ? addr.port : portToTry
          resolve(bound)
        })
      })

    try {
      const port = await bindPort(5500)
      liveHttpServer = server
      liveServerPort = port

      let entryUrlPath = '/'
      if (payload.entryFile && /\.(html?|svg)$/i.test(payload.entryFile)) {
        try {
          const resolvedEntry = fs.realpathSync(payload.entryFile)
          if (resolvedEntry.startsWith(resolvedRoot + path.sep)) {
            entryUrlPath =
              '/' +
              path
                .relative(resolvedRoot, resolvedEntry)
                .split(path.sep)
                .map(encodeURIComponent)
                .join('/')
          }
        } catch {
          // fallback to root
        }
      }
      const url = `http://127.0.0.1:${port}${entryUrlPath}`
      return { ok: true, url, port, error: null }
    } catch (e: any) {
      return { ok: false, url: null, port: 0, error: e?.message || 'Failed to start Live Server' }
    }
  }
)

ipcMain.handle('liveServer:stop', async () => {
  await stopBuiltInLiveServer()
  return { ok: true }
})

// --- Live System RAM & Performance Metrics ---
ipcMain.handle('system:getMetrics', async () => {
  const mem = process.memoryUsage()
  const appMetrics = app.getAppMetrics()
  const totalWorkingSetKB = appMetrics.reduce((acc, m) => acc + (m.memory?.workingSetSize || 0), 0)
  const ramMB = Math.round(totalWorkingSetKB > 0 ? totalWorkingSetKB / 1024 : mem.rss / (1024 * 1024))
  return {
    ramMB,
    processCount: appMetrics.length
  }
})

// --- Built-in REST API Client Request Runner (CORS-free via Main Process) ---
ipcMain.handle(
  'rest:request',
  async (
    _event,
    payload: { method: string; url: string; headers?: Record<string, string>; body?: string }
  ) => {
    const start = Date.now()
    try {
      const init: RequestInit = {
        method: payload.method || 'GET',
        headers: payload.headers || {}
      }
      if (payload.body && !['GET', 'HEAD'].includes((payload.method || 'GET').toUpperCase())) {
        init.body = payload.body
      }
      const res = await fetch(payload.url, init)
      const text = await res.text()
      const headersObj: Record<string, string> = {}
      res.headers.forEach((v, k) => {
        headersObj[k] = v
      })
      return {
        status: res.status,
        statusText: res.statusText,
        durationMs: Date.now() - start,
        sizeBytes: Buffer.byteLength(text, 'utf-8'),
        headers: headersObj,
        body: text,
        error: null
      }
    } catch (e: any) {
      return {
        status: 0,
        statusText: 'Network Error',
        durationMs: Date.now() - start,
        sizeBytes: 0,
        headers: {},
        body: '',
        error: e?.message || 'Request failed'
      }
    }
  }
)

// --- Live Listening Ports & Process Manager ---
const allowedKillablePortPids = new Set<number>()

function getProtectedAppPids(): Set<number> {
  const protectedPids = new Set<number>([process.pid, process.ppid])
  try {
    for (const metric of app.getAppMetrics()) {
      if (metric.pid) protectedPids.add(metric.pid)
    }
  } catch {
    // ignore metrics failure
  }
  return protectedPids
}

ipcMain.handle('ports:listActive', async () => {
  try {
    const protectedPids = getProtectedAppPids()
    if (process.platform === 'win32') {
      const { stdout } = await new Promise<{ stdout: string }>((resolve, reject) => {
        execFile('netstat', ['-ano', '-p', 'TCP'], { timeout: 5000 }, (err, stdout) => {
          if (err) reject(err)
          else resolve({ stdout: stdout || '' })
        })
      })
      const seen = new Set<string>()
      const ports: Array<{ port: number; pid: number; processName: string; address: string; url: string }> = []
      allowedKillablePortPids.clear()
      for (const line of stdout.split('\n')) {
        if (!line.includes('LISTENING')) continue
        const parts = line.trim().split(/\s+/)
        if (parts.length < 5) continue
        const addr = parts[1]
        const pid = Number(parts[4])
        const portMatch = addr.match(/:(\d+)$/)
        if (!portMatch || !Number.isInteger(pid) || pid <= 1) continue
        const port = Number(portMatch[1])
        const key = `${port}:${pid}`
        if (seen.has(key)) continue
        seen.add(key)
        if (!protectedPids.has(pid)) allowedKillablePortPids.add(pid)
        ports.push({
          port,
          pid,
          processName: `PID ${pid}`,
          address: addr,
          url: `http://localhost:${port}`
        })
      }
      return { ports: ports.sort((a, b) => a.port - b.port), error: null }
    }

    const { stdout } = await new Promise<{ stdout: string }>((resolve, reject) => {
      execFile('lsof', ['-iTCP', '-sTCP:LISTEN', '-nP'], { timeout: 5000 }, (err, stdout) => {
        if (err && !stdout) reject(err)
        else resolve({ stdout: stdout || '' })
      })
    })
    const seen = new Set<string>()
    const ports: Array<{ port: number; pid: number; processName: string; address: string; url: string }> = []
    allowedKillablePortPids.clear()
    for (const line of stdout.split('\n').slice(1)) {
      const parts = line.trim().split(/\s+/)
      if (parts.length < 9) continue
      const processName = parts[0]
      const pid = Number(parts[1])
      const nameCol = parts[8] || ''
      const portMatch = nameCol.match(/:(\d+)$/)
      if (!portMatch || !Number.isInteger(pid) || pid <= 1) continue
      const port = Number(portMatch[1])
      const key = `${port}:${pid}`
      if (seen.has(key)) continue
      seen.add(key)
      if (!protectedPids.has(pid)) allowedKillablePortPids.add(pid)
      ports.push({
        port,
        pid,
        processName,
        address: nameCol,
        url: `http://localhost:${port}`
      })
    }
    return { ports: ports.sort((a, b) => a.port - b.port), error: null }
  } catch (e: any) {
    return { ports: [], error: e?.message || 'Unable to scan listening ports' }
  }
})

ipcMain.handle('ports:killProcess', async (_event, pid: number) => {
  const numericPid = Number(pid)
  const protectedPids = getProtectedAppPids()
  if (
    !Number.isInteger(numericPid) ||
    numericPid <= 1 ||
    protectedPids.has(numericPid) ||
    !allowedKillablePortPids.has(numericPid)
  ) {
    return {
      ok: false,
      error: 'Blocked: PID is protected or not an active listening port process. Refresh ports first.'
    }
  }
  try {
    process.kill(numericPid, 'SIGTERM')
    allowedKillablePortPids.delete(numericPid)
    return { ok: true, error: null }
  } catch (e: any) {
    return { ok: false, error: e?.message || 'Failed to terminate process' }
  }
})

// --- Workspace Project Rules Loader (.omnidevrules / OMNIDEV.md / .cursorrules / CLAUDE.md) ---
function redactRulesSecrets(text: string): string {
  return text
    .replace(/-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g, '[REDACTED_PRIVATE_KEY]')
    .replace(/\b(sk-[A-Za-z0-9_-]{20,}|ghp_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|AIza[0-9A-Za-z_-]{35})\b/g, '[REDACTED_SECRET]')
}

ipcMain.handle('fs:readProjectRules', async (_event, rootPath: string) => {
  if (!rootPath || typeof rootPath !== 'string') {
    return { found: false, fileName: null, filePath: null, content: '' }
  }
  let resolvedRoot: string
  try {
    resolvedRoot = fs.realpathSync(rootPath)
  } catch {
    return { found: false, fileName: null, filePath: null, content: '' }
  }

  const candidates = ['.omnidevrules', 'OMNIDEV.md', '.cursorrules', 'CLAUDE.md']
  for (const fileName of candidates) {
    const candidatePath = join(resolvedRoot, fileName)
    try {
      if (!fs.existsSync(candidatePath)) continue
      const lstat = fs.lstatSync(candidatePath)
      // Reject symlinks to prevent exfiltrating files outside the workspace (e.g. ~/.ssh/id_rsa)
      if (lstat.isSymbolicLink() || !lstat.isFile()) continue
      const resolvedCandidate = fs.realpathSync(candidatePath)
      if (!resolvedCandidate.startsWith(resolvedRoot + path.sep)) continue
      const rawContent = fs.readFileSync(resolvedCandidate, 'utf-8').slice(0, 12000)
      const content = redactRulesSecrets(rawContent)
      return { found: true, fileName, filePath: resolvedCandidate, content }
    } catch {
      // Ignore unreadable candidates and continue
    }
  }
  return { found: false, fileName: null, filePath: null, content: '' }
})

// --- Multi-Model AI Streaming Engine ---
ipcMain.on('ai:startStream', async (_event, payload) => {
  const { provider, model, messages, streamId } = payload
  const keys = loadEncryptedKeys()
  const apiKey = keys[provider.toLowerCase()] || ''

  try {
    const lowerProvider = provider.toLowerCase()
    if (lowerProvider === 'lmstudio' || lowerProvider === 'mlx') {
      const baseUrl = lowerProvider === 'lmstudio' ? 'http://127.0.0.1:1234' : 'http://127.0.0.1:8080'
      const response = await fetch(`${baseUrl}/v1/chat/completions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: model || 'default',
          messages,
          stream: true
        })
      })
      if (!response.body) throw new Error(`${provider} did not return a response stream.`)
      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let fullResponse = ''
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        const lines = decoder.decode(value).split('\n')
        for (const line of lines) {
          if (!line.startsWith('data: ')) continue
          const dataStr = line.slice(6).trim()
          if (dataStr === '[DONE]') continue
          try {
            const parsed = JSON.parse(dataStr)
            const text = parsed.choices?.[0]?.delta?.content || ''
            if (text) {
              fullResponse += text
              mainWindow?.webContents.send('ai:chunk', { id: streamId, chunk: text })
            }
          } catch {}
        }
      }
      mainWindow?.webContents.send('ai:complete', { id: streamId, response: fullResponse })
      return
    }

    if (lowerProvider === 'ollama') {
      const response = await fetch('http://localhost:11434/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: model || 'llama3',
          messages,
          stream: true
        })
      })

      if (!response.body) throw new Error('Ollama did not return response stream.')
      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let fullResponse = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        const raw = decoder.decode(value)
        const lines = raw.split('\n').filter(Boolean)
        for (const line of lines) {
          try {
            const parsed = JSON.parse(line)
            const text = parsed.message?.content || ''
            fullResponse += text
            mainWindow?.webContents.send('ai:chunk', { id: streamId, chunk: text })
          } catch {}
        }
      }
      mainWindow?.webContents.send('ai:complete', { id: streamId, response: fullResponse })
      return
    }

    if (!apiKey) {
      throw new Error(`API key for ${provider} not found. Please click the ⚙️ Settings icon in the sidebar to add your key.`)
    }

    // Google Gemini Stream API
    if (provider.toLowerCase() === 'gemini') {
      const geminiModel = model || 'gemini-1.5-flash'
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:streamGenerateContent?alt=sse&key=${apiKey}`
      
      const contents = messages.map((m: any) => ({
        role: m.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: m.content }]
      }))

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents })
      })

      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`Gemini API Error: ${errorText}`)
      }

      if (!response.body) throw new Error('Empty Gemini stream.')
      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let fullResponse = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        const text = decoder.decode(value)
        const lines = text.split('\n')
        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6))
              const chunk = data.candidates?.[0]?.content?.parts?.[0]?.text || ''
              fullResponse += chunk
              mainWindow?.webContents.send('ai:chunk', { id: streamId, chunk })
            } catch {}
          }
        }
      }
      mainWindow?.webContents.send('ai:complete', { id: streamId, response: fullResponse })
      return
    }

    // OpenAI / DeepSeek compatible streaming
    const baseUrl = provider.toLowerCase() === 'deepseek' ? 'https://api.deepseek.com/v1/chat/completions' : 'https://api.openai.com/v1/chat/completions'
    const chosenModel = model || (provider.toLowerCase() === 'deepseek' ? 'deepseek-chat' : 'gpt-4o')

    const response = await fetch(baseUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: chosenModel,
        messages,
        stream: true
      })
    })

    if (!response.ok) {
      const err = await response.text()
      throw new Error(`${provider} API Error: ${err}`)
    }

    if (!response.body) throw new Error('No stream body.')
    const reader = response.body.getReader()
    const decoder = new TextDecoder()
    let fullResponse = ''

    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      const raw = decoder.decode(value)
      const lines = raw.split('\n')
      for (const line of lines) {
        if (line.startsWith('data: ') && line.trim() !== 'data: [DONE]') {
          try {
            const data = JSON.parse(line.slice(6))
            const chunk = data.choices?.[0]?.delta?.content || ''
            fullResponse += chunk
            mainWindow?.webContents.send('ai:chunk', { id: streamId, chunk })
          } catch {}
        }
      }
    }

    mainWindow?.webContents.send('ai:complete', { id: streamId, response: fullResponse })
  } catch (err: any) {
    console.error('AI Stream Error:', err)
    mainWindow?.webContents.send('ai:error', { id: streamId, error: err.message || 'Stream failed.' })
  }
})

// --- Git Clone ---
ipcMain.handle('git:clone', async (_event, repoUrl: string, targetParentDir: string) => {
  return new Promise((resolve) => {
    const cleanUrl = repoUrl.trim()
    if (!cleanUrl) {
      resolve({ success: false, error: 'Repository URL is required.' })
      return
    }
    const repoName = cleanUrl.split('/').pop()?.replace(/\.git$/, '') || 'cloned-repo'
    const destPath = path.join(targetParentDir, repoName)
    execFileSync('mkdir', ['-p', targetParentDir])
    exec(`git clone "${cleanUrl.replace(/"/g, '')}" "${destPath.replace(/"/g, '')}"`, (err, _stdout, stderr) => {
      if (err) {
        resolve({ success: false, error: stderr || err.message })
      } else {
        resolve({ success: true, path: destPath })
      }
    })
  })
})

// --- VS Code Extensions Discovery, VSIX Installer & Open-VSX Marketplace ---
const omniExtensionsRoot = path.join(app.getPath('home'), '.omnidev-studio', 'extensions')
const omniStateFile = path.join(omniExtensionsRoot, 'state.json')

function loadExtState(): { disabled: string[]; installedCustom: any[]; uninstalled: string[] } {
  try {
    if (!fs.existsSync(omniStateFile)) return { disabled: [], installedCustom: [], uninstalled: [] }
    return JSON.parse(fs.readFileSync(omniStateFile, 'utf-8'))
  } catch {
    return { disabled: [], installedCustom: [], uninstalled: [] }
  }
}

function saveExtState(state: { disabled: string[]; installedCustom: any[]; uninstalled: string[] }) {
  fs.mkdirSync(omniExtensionsRoot, { recursive: true })
  fs.writeFileSync(omniStateFile, JSON.stringify(state, null, 2), 'utf-8')
}

function resolveNlsValue(str: unknown, nls: Record<string, string>): string {
  if (typeof str !== 'string') return ''
  return str.replace(/%([^%]+)%/g, (_m, k) => nls[k] || _m)
}

function imageFileToDataUrl(filePath: string | null): string | null {
  try {
    if (!filePath || !fs.existsSync(filePath)) return null
    const ext = path.extname(filePath).toLowerCase()
    const mime =
      ext === '.svg'
        ? 'image/svg+xml'
        : ext === '.jpg' || ext === '.jpeg'
        ? 'image/jpeg'
        : 'image/png'
    const buf = fs.readFileSync(filePath)
    return `data:${mime};base64,${buf.toString('base64')}`
  } catch {
    return null
  }
}

const VERIFIED_PUBLISHERS = new Set([
  'microsoft',
  'ms-python',
  'ms-vscode',
  'ms-azuretools',
  'vscjava',
  'github',
  'gitkraken',
  'eamodio',
  'redhat',
  'golang',
  'rust-lang',
  'bradlc',
  'dbaeumer',
  'esbenp',
  'davidanson'
])

const PUBLISHER_DISPLAY: Record<string, string> = {
  'ms-python': 'Microsoft',
  'ms-vscode': 'Microsoft',
  'ms-azuretools': 'Microsoft',
  vscjava: 'Microsoft',
  github: 'GitHub',
  eamodio: 'GitKraken',
  gitkraken: 'GitKraken',
  golang: 'Go Team at Google',
  redhat: 'Red Hat',
  pawelborkar: 'Pawel Borkar',
  enkia: 'Enkia',
  ritwickdey: 'Ritwick Dey',
  zhuangtongfa: 'binaryify',
  davidanson: 'David Anson'
}

function parseExtensionDir(extPath: string, fallbackId?: string, fallbackVersion?: string) {
  let pkg: any = {}
  let nls: Record<string, string> = {}
  let readme = ''
  try {
    pkg = JSON.parse(fs.readFileSync(path.join(extPath, 'package.json'), 'utf-8'))
  } catch {
    return null
  }
  try {
    nls = JSON.parse(fs.readFileSync(path.join(extPath, 'package.nls.json'), 'utf-8'))
  } catch {}
  try {
    const readmePath = path.join(extPath, 'README.md')
    if (fs.existsSync(readmePath)) {
      readme = fs.readFileSync(readmePath, 'utf-8').slice(0, 6000)
    }
  } catch {}

  const publisherKey = (pkg.publisher || '').toLowerCase()
  const id = fallbackId || `${pkg.publisher || 'local'}.${pkg.name || 'extension'}`
  const displayName = resolveNlsValue(pkg.displayName || pkg.name, nls) || id
  const description = resolveNlsValue(pkg.description, nls)
  const iconDataUrl = pkg.icon ? imageFileToDataUrl(path.join(extPath, pkg.icon)) : null
  const packCount = Array.isArray(pkg.extensionPack) ? pkg.extensionPack.length : 0
  const walkthroughs = Array.isArray(pkg.contributes?.walkthroughs)
    ? pkg.contributes.walkthroughs.map((w: any) => ({
        id: w.id,
        title: resolveNlsValue(w.title, nls),
        description: resolveNlsValue(w.description, nls),
        steps: Array.isArray(w.steps)
          ? w.steps.map((s: any) => ({
              id: s.id,
              title: resolveNlsValue(s.title, nls),
              description: resolveNlsValue(s.description, nls)
            }))
          : []
      }))
    : []

  return {
    id,
    name: displayName,
    publisher: PUBLISHER_DISPLAY[publisherKey] || pkg.publisher || 'Community',
    publisherId: pkg.publisher || '',
    verified: VERIFIED_PUBLISHERS.has(publisherKey),
    description,
    version: fallbackVersion || pkg.version || '1.0.0',
    categories: Array.isArray(pkg.categories) ? pkg.categories : ['Other'],
    iconUrl: iconDataUrl,
    packCount,
    walkthroughs,
    readme,
    source: 'vscode-local' as const
  }
}

ipcMain.handle('extensions:listInstalled', async () => {
  const state = loadExtState()
  const disabledSet = new Set(state.disabled)
  const uninstalledSet = new Set(state.uninstalled)
  const results: any[] = []
  const seenIds = new Set<string>()

  // Only return extensions explicitly installed inside OmniDev Studio (Marketplace or VSIX)
  for (const custom of state.installedCustom || []) {
    const id = custom.id
    if (!id || uninstalledSet.has(id.toLowerCase()) || seenIds.has(id.toLowerCase())) continue
    seenIds.add(id.toLowerCase())
    results.push({
      ...custom,
      installed: true,
      enabled: !disabledSet.has(id.toLowerCase())
    })
  }

  results.sort((a, b) => a.name.localeCompare(b.name))
  return results
})

ipcMain.handle('extensions:installVsix', async (event) => {
  const target = getTargetWindow(event.sender)
  if (!target) return { success: false, error: 'No main window' }
  const result = await dialog.showOpenDialog(target, {
    title: 'Install from VSIX',
    properties: ['openFile'],
    filters: [{ name: 'VS Code Extension (.vsix)', extensions: ['vsix', 'zip'] }]
  })
  if (result.canceled || result.filePaths.length === 0) {
    return { success: false, canceled: true }
  }

  const vsixPath = result.filePaths[0]
  const tmpDir = path.join(omniExtensionsRoot, `_tmp_${Date.now()}`)
  try {
    fs.mkdirSync(tmpDir, { recursive: true })
    execFileSync('unzip', ['-q', '-o', vsixPath, '-d', tmpDir])
    const extSubdir = fs.existsSync(path.join(tmpDir, 'extension'))
      ? path.join(tmpDir, 'extension')
      : tmpDir
    const parsed = parseExtensionDir(extSubdir)
    if (!parsed) {
      fs.rmSync(tmpDir, { recursive: true, force: true })
      return { success: false, error: 'Invalid VSIX archive: missing extension/package.json' }
    }
    const targetDir = path.join(omniExtensionsRoot, `${parsed.id}-${parsed.version}`)
    fs.rmSync(targetDir, { recursive: true, force: true })
    fs.renameSync(extSubdir, targetDir)
    fs.rmSync(tmpDir, { recursive: true, force: true })

    const state = loadExtState()
    state.uninstalled = state.uninstalled.filter((x) => x !== parsed.id.toLowerCase())
    state.installedCustom = state.installedCustom.filter((x) => x.id.toLowerCase() !== parsed.id.toLowerCase())
    state.installedCustom.push({ ...parsed, source: 'vsix', installPath: targetDir })
    saveExtState(state)
    return { success: true, extension: parsed }
  } catch (e: any) {
    fs.rmSync(tmpDir, { recursive: true, force: true })
    return { success: false, error: e.message || 'Failed to extract VSIX' }
  }
})

const VSCODE_MARKETPLACE_API =
  'https://marketplace.visualstudio.com/_apis/public/gallery/extensionquery'

async function queryVsCodeMarketplace(bodyObj: any): Promise<any> {
  const payload = JSON.stringify(bodyObj)
  if (process.platform === 'darwin' && fs.existsSync('/usr/bin/curl')) {
    const out = await execFileAsync(
      '/usr/bin/curl',
      [
        '-sS',
        '--ipv4',
        '--connect-timeout', '8',
        '--max-time', '15',
        '-X', 'POST',
        '-H', 'Content-Type: application/json',
        '-H', 'Accept: application/json;api-version=3.0-preview.1',
        '-d', payload,
        VSCODE_MARKETPLACE_API
      ],
      16000
    )
    return JSON.parse(out)
  }
  const res = await fetch(VSCODE_MARKETPLACE_API, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json;api-version=3.0-preview.1'
    },
    body: payload
  })
  if (!res.ok) throw new Error(`Marketplace HTTP ${res.status}`)
  return res.json()
}

async function fetchTextUrl(urlStr: string): Promise<string> {
  if (!urlStr) return ''
  try {
    if (process.platform === 'darwin' && fs.existsSync('/usr/bin/curl')) {
      return await execFileAsync(
        '/usr/bin/curl',
        ['-fsSL', '--ipv4', '--connect-timeout', '8', '--max-time', '12', urlStr],
        13000
      )
    }
    const r = await fetchJsonOrHead(urlStr, 'GET')
    return r.status === 200 ? r.body : ''
  } catch {
    return ''
  }
}

function mapMarketplaceExtension(ext: any) {
  const pub = ext.publisher || {}
  const ver = (ext.versions && ext.versions[0]) || {}
  const files: any[] = ver.files || []
  const stats: any[] = ext.statistics || []
  const getStat = (name: string) => stats.find((s) => s.statisticName === name)?.value || 0
  const getFile = (type: string) => files.find((f) => f.assetType === type)?.source || null
  const id = `${pub.publisherName}.${ext.extensionName}`
  const domain = (pub.domain || '').replace(/^https?:\/\//i, '').replace(/\/+$/, '')

  return {
    id,
    name: ext.displayName || ext.extensionName,
    publisher: pub.displayName || pub.publisherName || 'Community',
    publisherId: pub.publisherName || '',
    publisherDomain: domain || null,
    verified: Boolean(pub.isDomainVerified) || VERIFIED_PUBLISHERS.has((pub.publisherName || '').toLowerCase()),
    description: ext.shortDescription || '',
    version: ver.version || '1.0.0',
    categories: ext.categories || ['Other'],
    tags: ext.tags || [],
    iconUrl:
      getFile('Microsoft.VisualStudio.Services.Icons.Default') ||
      getFile('Microsoft.VisualStudio.Services.Icons.Small') ||
      null,
    downloadCount: Math.round(getStat('install')),
    rating: Number(getStat('averagerating') || 0),
    reviewCount: Math.round(getStat('ratingcount')),
    publishedDate: ext.publishedDate || '',
    lastUpdated: ext.lastUpdated || ver.lastUpdated || '',
    packCount: 0,
    source: 'vscode-marketplace'
  }
}

ipcMain.handle('extensions:listPopular', async () => {
  try {
    const data = await queryVsCodeMarketplace({
      filters: [
        {
          criteria: [{ filterType: 8, value: 'Microsoft.VisualStudio.Code' }],
          pageNumber: 1,
          pageSize: 20,
          sortBy: 4, // InstallCount
          sortOrder: 0
        }
      ],
      flags: 914
    })
    const exts = data?.results?.[0]?.extensions || []
    return { items: exts.map(mapMarketplaceExtension), offline: false }
  } catch {
    return { items: [], offline: true }
  }
})

ipcMain.handle('extensions:searchMarketplace', async (_event, query: string) => {
  const q = (query || '').trim()
  if (!q) return { items: [], offline: false }
  try {
    const data = await queryVsCodeMarketplace({
      filters: [
        {
          criteria: [
            { filterType: 8, value: 'Microsoft.VisualStudio.Code' },
            { filterType: 10, value: q }
          ],
          pageNumber: 1,
          pageSize: 24,
          sortBy: 0,
          sortOrder: 0
        }
      ],
      flags: 914
    })
    const exts = data?.results?.[0]?.extensions || []
    return { items: exts.map(mapMarketplaceExtension), offline: false }
  } catch {
    // Fallback to Open-VSX if Microsoft Marketplace unreachable
    try {
      const res = await fetchJsonOrHead(
        `https://open-vsx.org/api/-/search?query=${encodeURIComponent(q)}&size=20`,
        'GET'
      )
      if (res.status !== 200) throw new Error(`HTTP ${res.status}`)
      const data: any = JSON.parse(res.body)
      const items = (data.extensions || []).map((ext: any) => {
        const id = `${ext.namespace}.${ext.name}`
        const pubLower = (ext.namespace || '').toLowerCase()
        return {
          id,
          name: ext.displayName || ext.name,
          publisher: PUBLISHER_DISPLAY[pubLower] || ext.namespace,
          publisherId: ext.namespace,
          verified: ext.verified === true || VERIFIED_PUBLISHERS.has(pubLower),
          description: ext.description || '',
          version: ext.version || '1.0.0',
          categories: ext.categories || ['Other'],
          iconUrl: ext.files?.icon || null,
          downloadCount: ext.downloadCount || 0,
          rating: ext.averageRating || 4.5,
          packCount: 0,
          source: 'open-vsx'
        }
      })
      return { items, offline: false }
    } catch {
      return { items: [], offline: true }
    }
  }
})

ipcMain.handle('extensions:getDetails', async (_event, extId: string) => {
  if (!extId || !extId.includes('.')) return { ok: false, error: 'Invalid extension ID' }

  // 1. Primary: Official Microsoft VS Code Marketplace Gallery API (exact icons, stats, README, Changelog, manifest)
  try {
    const data = await queryVsCodeMarketplace({
      filters: [{ criteria: [{ filterType: 7, value: extId }] }],
      flags: 914
    })
    const ext = data?.results?.[0]?.extensions?.[0]
    if (ext) {
      const mapped = mapMarketplaceExtension(ext)
      const ver = (ext.versions && ext.versions[0]) || {}
      const files: any[] = ver.files || []
      const props: any[] = ver.properties || []
      const getFile = (type: string) => files.find((f) => f.assetType === type)?.source || ''
      const getProp = (key: string) => props.find((p) => p.key === key)?.value || ''

      const readmeUrl = getFile('Microsoft.VisualStudio.Services.Content.Details')
      const changelogUrl = getFile('Microsoft.VisualStudio.Services.Content.Changelog')
      const manifestUrl = getFile('Microsoft.VisualStudio.Code.Manifest')

      const [readme, changelog, manifestRaw] = await Promise.all([
        fetchTextUrl(readmeUrl),
        fetchTextUrl(changelogUrl),
        fetchTextUrl(manifestUrl)
      ])

      const contributions: {
        commands: { command: string; title: string; category?: string }[]
        settings: { key: string; type?: string; default?: string; description?: string }[]
        languages: { id: string; extensions: string[] }[]
        keybindings: { command: string; key?: string; mac?: string }[]
        themes: { label: string; uiTheme?: string }[]
      } = { commands: [], settings: [], languages: [], keybindings: [], themes: [] }
      let extensionDependencies: string[] = []
      let extensionPack: string[] = []
      let vscodeEngine = ''
      let license = ''

      if (manifestRaw) {
        try {
          const pkg = JSON.parse(manifestRaw)
          const c = pkg.contributes || {}
          if (Array.isArray(c.commands)) {
            contributions.commands = c.commands.slice(0, 60).map((cmd: any) => ({
              command: String(cmd.command || ''),
              title: String(cmd.title || cmd.command || ''),
              category: cmd.category ? String(cmd.category) : undefined
            }))
          }
          const configs = Array.isArray(c.configuration) ? c.configuration : c.configuration ? [c.configuration] : []
          for (const cfg of configs) {
            if (cfg?.properties && typeof cfg.properties === 'object') {
              for (const [k, v] of Object.entries<any>(cfg.properties)) {
                if (contributions.settings.length >= 60) break
                contributions.settings.push({
                  key: k,
                  type: Array.isArray(v?.type) ? v.type.join(' | ') : v?.type ? String(v.type) : undefined,
                  default: v?.default !== undefined ? JSON.stringify(v.default) : undefined,
                  description: String(v?.markdownDescription || v?.description || '')
                })
              }
            }
          }
          if (Array.isArray(c.languages)) {
            contributions.languages = c.languages.slice(0, 30).map((l: any) => ({
              id: String(l.id || ''),
              extensions: Array.isArray(l.extensions) ? l.extensions.slice(0, 8) : []
            }))
          }
          if (Array.isArray(c.keybindings)) {
            contributions.keybindings = c.keybindings.slice(0, 30).map((kb: any) => ({
              command: String(kb.command || ''),
              key: kb.key ? String(kb.key) : undefined,
              mac: kb.mac ? String(kb.mac) : undefined
            }))
          }
          if (Array.isArray(c.themes)) {
            contributions.themes = c.themes.slice(0, 20).map((t: any) => ({
              label: String(t.label || ''),
              uiTheme: t.uiTheme ? String(t.uiTheme) : undefined
            }))
          }
          if (Array.isArray(pkg.extensionDependencies)) extensionDependencies = pkg.extensionDependencies
          if (Array.isArray(pkg.extensionPack)) extensionPack = pkg.extensionPack
          if (pkg.engines?.vscode) vscodeEngine = String(pkg.engines.vscode)
          if (pkg.license) license = String(pkg.license)
        } catch {
          // ignore malformed manifest
        }
      }

      return {
        ok: true,
        iconUrl: mapped.iconUrl,
        publisherDomain: mapped.publisherDomain,
        verified: mapped.verified,
        readme,
        changelog,
        description: mapped.description,
        version: mapped.version,
        license: license || getFile('Microsoft.VisualStudio.Services.Content.License') ? 'License' : '',
        licenseUrl: getFile('Microsoft.VisualStudio.Services.Content.License') || '',
        repository: getProp('Microsoft.VisualStudio.Services.Links.Source') || getProp('Microsoft.VisualStudio.Services.Links.GitHub') || '',
        homepage: getProp('Microsoft.VisualStudio.Services.Links.Learn') || '',
        bugs: getProp('Microsoft.VisualStudio.Services.Links.Support') || '',
        publishedDate: mapped.publishedDate,
        lastUpdated: mapped.lastUpdated,
        downloadCount: mapped.downloadCount,
        rating: mapped.rating,
        reviewCount: mapped.reviewCount,
        categories: mapped.categories,
        tags: mapped.tags,
        contributions,
        extensionDependencies,
        extensionPack,
        vscodeEngine
      }
    }
  } catch {
    // fallback to Open-VSX below
  }

  const parts = (extId || '').split('.')
  if (parts.length < 2) return { ok: false, error: 'Invalid extension ID' }
  const namespace = parts[0]
  const name = parts.slice(1).join('.')
  try {
    const res = await fetchJsonOrHead(
      `https://open-vsx.org/api/${encodeURIComponent(namespace)}/${encodeURIComponent(name)}`,
      'GET'
    )
    if (res.status !== 200) return { ok: false, error: `HTTP ${res.status}` }
    const data: any = JSON.parse(res.body)
    const readme = data.files?.readme ? await fetchTextUrl(data.files.readme) : ''
    const changelog = data.files?.changelog ? await fetchTextUrl(data.files.changelog) : ''
    return {
      ok: true,
      iconUrl: data.files?.icon || null,
      readme,
      changelog,
      description: data.description || '',
      version: data.version || '',
      license: data.license || '',
      repository: data.repository || '',
      homepage: data.homepage || '',
      bugs: data.bugs || '',
      lastUpdated: data.timestamp || '',
      downloadCount: data.downloadCount || 0,
      rating: data.averageRating || 0,
      reviewCount: data.reviewCount || 0,
      categories: data.categories || [],
      tags: data.tags || []
    }
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Offline' }
  }
})

ipcMain.handle('extensions:installMarketplace', async (_event, ext: any) => {
  const state = loadExtState()
  const lower = ext.id.toLowerCase()
  state.uninstalled = state.uninstalled.filter((x) => x !== lower)
  state.disabled = state.disabled.filter((x) => x !== lower)
  state.installedCustom = state.installedCustom.filter((x) => x.id.toLowerCase() !== lower)
  state.installedCustom.push({
    ...ext,
    installed: true,
    enabled: true
  })
  saveExtState(state)
  return true
})

ipcMain.handle('extensions:toggle', async (_event, id: string, enabled: boolean) => {
  const state = loadExtState()
  const lower = id.toLowerCase()
  if (enabled) {
    state.disabled = state.disabled.filter((x) => x !== lower)
  } else if (!state.disabled.includes(lower)) {
    state.disabled.push(lower)
  }
  saveExtState(state)
  return true
})

ipcMain.handle('extensions:uninstall', async (_event, id: string) => {
  const state = loadExtState()
  const lower = id.toLowerCase()
  state.installedCustom = state.installedCustom.filter((x) => x.id.toLowerCase() !== lower)
  if (!state.uninstalled.includes(lower)) {
    state.uninstalled.push(lower)
  }
  saveExtState(state)
  return true
})

// ============================================================================
// VS CODE / ANTIGRAVITY-STYLE IN-APP AUTO-UPDATER (GitHub Releases + Zip-Slip)
// ============================================================================

const OMNIDEV_GITHUB_REPO = 'bishalsarkar246800-spec/omnidev-studio'

interface UpdaterState {
  status: 'idle' | 'downloading' | 'extracting' | 'ready' | 'error'
  percent: number
  message: string
  version: string
  stagedTarget: string | null
  tempDir: string | null
}

let updaterState: UpdaterState = {
  status: 'idle',
  percent: 0,
  message: '',
  version: '',
  stagedTarget: null,
  tempDir: null
}

function broadcastUpdaterState() {
  Array.from(appWindows).forEach((win) => {
    if (!win.isDestroyed()) {
      win.webContents.send('app:updaterStatus', {
        status: updaterState.status,
        percent: updaterState.percent,
        message: updaterState.message,
        version: updaterState.version,
        ready: updaterState.status === 'ready'
      })
    }
  })
}

function parseVersionTuple(ver: string): [number, number, number] {
  const cleaned = (ver || '').trim().replace(/^[vV]/, '')
  const nums: number[] = []
  for (const seg of cleaned.split('.')) {
    const m = seg.match(/^(\d+)/)
    if (m) nums.push(parseInt(m[1], 10))
  }
  while (nums.length < 3) nums.push(0)
  return [nums[0] || 0, nums[1] || 0, nums[2] || 0]
}

function isNewerVersion(candidate: string, current: string): boolean {
  const a = parseVersionTuple(candidate)
  const b = parseVersionTuple(current)
  for (let i = 0; i < 3; i++) {
    if (a[i] > b[i]) return true
    if (a[i] < b[i]) return false
  }
  return false
}

function isTrustedUpdateUrl(rawUrl: string): boolean {
  if (!rawUrl || /[\r\n\0]/.test(rawUrl)) return false
  try {
    const parsed = new URL(rawUrl)
    const host = parsed.hostname.toLowerCase()
    if (
      parsed.protocol === 'https:' &&
      (host === 'github.com' || host.endsWith('.github.com') || host.endsWith('.githubusercontent.com'))
    ) {
      return true
    }
    if (
      process.env.OMNIDEV_UPDATE_API_URL &&
      parsed.protocol === 'http:' &&
      (host === '127.0.0.1' || host === 'localhost')
    ) {
      return true
    }
  } catch {
    return false
  }
  return false
}

function detectCurrentBundlePath(): string | null {
  if (!app.isPackaged && process.platform === 'darwin') {
    const marker = '.app/Contents/'
    const idx = process.execPath.indexOf(marker)
    if (idx !== -1) return process.execPath.slice(0, idx + 4)
    return null
  }
  if (process.platform === 'darwin') {
    const marker = '.app/Contents/'
    const idx = process.execPath.indexOf(marker)
    if (idx !== -1) return process.execPath.slice(0, idx + 4)
  } else if (process.platform === 'win32' && app.isPackaged) {
    return path.dirname(process.execPath)
  }
  return null
}

function fetchJsonOrHead(
  urlStr: string,
  method: 'GET' | 'HEAD' = 'GET',
  redirectsLeft = 5
): Promise<{ status: number; finalUrl: string; body: string }> {
  return new Promise((resolve, reject) => {
    const client = urlStr.startsWith('https:') ? https : http
    const req = client.request(
      urlStr,
      {
        method,
        family: 4,
        headers: {
          'User-Agent': 'OmniDev-Studio-App',
          Accept: 'application/vnd.github.v3+json'
        },
        timeout: 10000
      },
      (res) => {
        const status = res.statusCode || 0
        const loc = res.headers.location
        if (status >= 300 && status < 400 && loc && redirectsLeft > 0) {
          res.resume()
          const nextUrl = new URL(loc, urlStr).toString()
          resolve(fetchJsonOrHead(nextUrl, method, redirectsLeft - 1))
          return
        }
        let body = ''
        res.setEncoding('utf8')
        res.on('data', (chunk) => {
          body += chunk
        })
        res.on('end', () => {
          resolve({ status, finalUrl: urlStr, body })
        })
      }
    )
    req.on('timeout', () => {
      req.destroy(new Error('Request timed out'))
    })
    req.on('error', reject)
    req.end()
  })
}

function execFileAsync(file: string, args: string[], timeoutMs = 12000): Promise<string> {
  return new Promise((resolve, reject) => {
    execFile(file, args, { encoding: 'utf8', maxBuffer: 2 * 1024 * 1024, timeout: timeoutMs }, (err, stdout) => {
      if (err) reject(err)
      else resolve(stdout || '')
    })
  })
}

async function downloadViaCurl(
  urlStr: string,
  destPath: string,
  onProgress: (pct: number, detail?: string) => void
): Promise<void> {
  if (!isTrustedUpdateUrl(urlStr)) {
    throw new Error('Blocked untrusted update download origin.')
  }
  return new Promise((resolve, reject) => {
    let maxPct = 5
    let lastBytes = 0
    let lastTime = Date.now()
    onProgress(5, 'Connecting...')

    const curl = spawn('/usr/bin/curl', [
      '-fLsS',
      '--http1.1',
      '--retry', '2',
      '--retry-delay', '1',
      '--connect-timeout', '8',
      '--max-time', '45',
      '-o', destPath,
      urlStr
    ])

    let errTail = ''
    curl.stderr.on('data', (chunk: Buffer) => {
      errTail = (errTail + chunk.toString('utf8')).slice(-400)
    })

    const pollTimer = setInterval(() => {
      try {
        if (!fs.existsSync(destPath)) return
        const currentBytes = fs.statSync(destPath).size
        const now = Date.now()
        const dtSec = Math.max(0.15, (now - lastTime) / 1000)
        const speedMBs = Math.max(0, (currentBytes - lastBytes) / (1024 * 1024) / dtSec)
        lastBytes = currentBytes
        lastTime = now
        const mbDone = (currentBytes / (1024 * 1024)).toFixed(2)
        if (maxPct < 95) maxPct = Math.min(95, maxPct + 4)
        onProgress(maxPct, `${mbDone} MB · ${speedMBs.toFixed(1)} MB/s`)
      } catch {
        // ignore transient stat race
      }
    }, 150)

    const cleanup = () => clearInterval(pollTimer)
    curl.on('error', (err) => {
      cleanup()
      reject(err)
    })
    curl.on('close', (code) => {
      cleanup()
      if (code === 0 && fs.existsSync(destPath) && fs.statSync(destPath).size > 0) {
        onProgress(100, 'Complete')
        resolve()
      } else {
        reject(new Error(`curl download failed (exit ${code}): ${errTail.trim() || 'network error'}`))
      }
    })
  })
}

async function downloadViaStreamingFetch(
  urlStr: string,
  destPath: string,
  onProgress: (pct: number, detail?: string) => void
): Promise<void> {
  if (!isTrustedUpdateUrl(urlStr)) {
    throw new Error('Blocked untrusted update download origin.')
  }
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 45000)
  try {
    onProgress(1, 'Connecting...')
    const res = await fetch(urlStr, {
      redirect: 'follow',
      headers: { 'User-Agent': 'OmniDev-Studio-App' },
      signal: controller.signal
    })
    if (!res.ok || !res.body) {
      throw new Error(`HTTP ${res.status}`)
    }
    const totalBytes = parseInt(res.headers.get('content-length') || '0', 10)
    const reader = res.body.getReader()
    const out = fs.createWriteStream(destPath)
    let downloaded = 0
    let lastReport = 0
    let lastBytes = 0
    let lastTime = Date.now()

    try {
      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        if (value) {
          out.write(Buffer.from(value))
          downloaded += value.byteLength
          const now = Date.now()
          if (now - lastReport >= 60 || (totalBytes > 0 && downloaded >= totalBytes)) {
            const dtSec = Math.max(0.05, (now - lastTime) / 1000)
            const speedMBs = Math.max(0, (downloaded - lastBytes) / (1024 * 1024) / dtSec)
            lastBytes = downloaded
            lastTime = now
            lastReport = now
            const mbDone = (downloaded / (1024 * 1024)).toFixed(2)
            if (totalBytes > 0) {
              const pct = Math.min(99, Math.max(1, Math.floor((downloaded * 100) / totalBytes)))
              const mbTotal = (totalBytes / (1024 * 1024)).toFixed(2)
              onProgress(pct, `${mbDone}/${mbTotal} MB · ${speedMBs.toFixed(1)} MB/s`)
            } else {
              onProgress(Math.min(95, Math.max(5, Math.floor(downloaded / 16384))), `${mbDone} MB`)
            }
          }
        }
      }
      await new Promise<void>((resolve, reject) => {
        out.end(() => resolve())
        out.on('error', reject)
      })
      onProgress(100, 'Complete')
    } catch (streamErr) {
      out.destroy()
      throw streamErr
    }
  } finally {
    clearTimeout(timeoutId)
  }
}

async function downloadTrustedFile(
  urlStr: string,
  destPath: string,
  onProgress: (pct: number, detail?: string) => void
): Promise<void> {
  if (!isTrustedUpdateUrl(urlStr)) {
    throw new Error('Blocked untrusted update download origin.')
  }

  // Primary: Native streaming fetch() — zero extra HEAD round-trip, real 1%->100% chunk progress, <1s for patch ZIP
  try {
    await downloadViaStreamingFetch(urlStr, destPath, onProgress)
    return
  } catch (fetchErr) {
    if (fs.existsSync(destPath)) {
      try {
        fs.unlinkSync(destPath)
      } catch {
        // ignore cleanup error
      }
    }
    // Fallback on macOS: fast curl --http1.1 (no IPv4 lock, no 5-minute retry hang)
    if (process.platform === 'darwin' && fs.existsSync('/usr/bin/curl')) {
      return downloadViaCurl(urlStr, destPath, onProgress)
    }
    throw fetchErr
  }
}

function validateZipSafe(archivePath: string): void {
  const listing =
    process.platform === 'win32'
      ? execFileSync(
          'powershell.exe',
          [
            '-NoProfile',
            '-NonInteractive',
            '-Command',
            `Add-Type -AssemblyName System.IO.Compression.FileSystem; [System.IO.Compression.ZipFile]::OpenRead('${archivePath.replace(/'/g, "''")}').Entries | ForEach-Object { $_.FullName }`
          ],
          { encoding: 'utf8', maxBuffer: 8 * 1024 * 1024 }
        )
      : execFileSync('unzip', ['-Z1', archivePath], {
          encoding: 'utf8',
          maxBuffer: 8 * 1024 * 1024
        })
  for (const rawLine of listing.split(/\r?\n/)) {
    const entry = rawLine.trim()
    if (!entry) continue
    if (entry.startsWith('/') || entry.startsWith('\\')) {
      throw new Error(`Unsafe absolute path in update archive: ${entry}`)
    }
    if (entry.length >= 2 && entry[1] === ':' && /[A-Za-z]/.test(entry[0])) {
      throw new Error(`Unsafe drive path in update archive: ${entry}`)
    }
    const parts = entry.replace(/\\/g, '/').split('/')
    if (parts.includes('..')) {
      throw new Error(`Zip-Slip traversal blocked in update archive: ${entry}`)
    }
  }
}

function findBundledAppDir(rootDir: string): string | null {
  const entries = fs.readdirSync(rootDir, { withFileTypes: true })
  for (const e of entries) {
    if (e.isDirectory()) {
      const full = join(rootDir, e.name)
      if (e.name.endsWith('.app')) return full
      const nested = findBundledAppDir(full)
      if (nested) return nested
    }
  }
  return null
}

ipcMain.handle('app:getVersion', async () => {
  return app.getVersion()
})

async function resolveLatestTagViaWebRedirect(repo: string): Promise<{ tag: string; releaseUrl: string } | null> {
  const latestUrl = `https://github.com/${repo}/releases/latest`
  if (process.platform === 'darwin' && fs.existsSync('/usr/bin/curl')) {
    try {
      const headers = await execFileAsync(
        '/usr/bin/curl',
        ['-sI', '--ipv4', '--connect-timeout', '6', '--max-time', '10', latestUrl],
        11000
      )
      const locMatch = headers.match(/^location:\s*(\S+)/im)
      if (locMatch && locMatch[1]) {
        const finalUrl = locMatch[1].trim()
        const tagMatch = finalUrl.match(/\/releases\/tag\/v?([^/?#\s]+)/)
        if (tagMatch && tagMatch[1]) {
          return { tag: tagMatch[1].replace(/^[vV]/, ''), releaseUrl: finalUrl }
        }
      }
    } catch {
      // fall through
    }
  }
  return null
}

ipcMain.handle('app:checkUpdate', async () => {
  const currentVersion = app.getVersion()
  const overrideUrl = (process.env.OMNIDEV_UPDATE_API_URL || '').trim()
  const bundlePath = detectCurrentBundlePath()
  let lastError: string | null = null

  // 1. Primary path (instant <500ms, async, rate-limit-free): resolve github.com/<repo>/releases/latest 302 redirect
  if (!overrideUrl) {
    const redirected = await resolveLatestTagViaWebRedirect(OMNIDEV_GITHUB_REPO)
    if (redirected) {
      const latestVersion = redirected.tag
      const baseDl = `https://github.com/${OMNIDEV_GITHUB_REPO}/releases/download/v${latestVersion}`
      const patchZipUrl = `${baseDl}/OmniDev-Studio-${latestVersion}-patch.zip`
      const macZipUrl = `${baseDl}/OmniDev-Studio-${latestVersion}-arm64-mac.zip`
      const dmgUrl = `${baseDl}/OmniDev-Studio-${latestVersion}-arm64.dmg`
      const winZipUrl = `${baseDl}/OmniDev-Studio-${latestVersion}-win-x64.zip`
      const winSetupUrl = `${baseDl}/OmniDev-Studio-${latestVersion}-win-x64-Setup.exe`
      // Prefer tiny (~456 KB) fast-patch ZIP on macOS; startUpdate automatically falls back to full macZipUrl if missing
      const directZipUrl =
        process.platform === 'darwin' ? patchZipUrl : process.platform === 'win32' ? winZipUrl : null
      return {
        ok: true,
        source: 'web-redirect',
        hasUpdate: isNewerVersion(latestVersion, currentVersion),
        currentVersion,
        latestVersion,
        releaseTitle: `OmniDev Studio v${latestVersion}`,
        releaseUrl: redirected.releaseUrl,
        releaseNotes: '',
        directZipUrl,
        downloadUrl: process.platform === 'win32' ? winSetupUrl : dmgUrl,
        canSelfUpdate: Boolean(bundlePath && directZipUrl),
        error: null
      }
    }
  }

  // 2. Secondary path: GitHub REST API (used for overrideUrl or non-macOS)
  try {
    const apiUrl = overrideUrl || `https://api.github.com/repos/${OMNIDEV_GITHUB_REPO}/releases/latest`
    const res = await fetchJsonOrHead(apiUrl, 'GET')
    if (res.status === 200) {
      const data = JSON.parse(res.body)
      const latestVersion = String(data.tag_name || '').replace(/^[vV]/, '')
      let macZipUrl: string | null = null
      let dmgUrl: string | null = null
      let winUrl: string | null = null
      for (const asset of data.assets || []) {
        const name = String(asset.name || '').toLowerCase()
        const dlUrl = asset.browser_download_url
        if (name.endsWith('.zip') && (name.includes('mac') || name.includes('darwin') || name.includes('arm64'))) {
          macZipUrl = dlUrl
        } else if (name.endsWith('.dmg')) {
          dmgUrl = dlUrl
        } else if (name.endsWith('.zip') && name.includes('win')) {
          winUrl = dlUrl
        }
      }
      const directZipUrl = process.platform === 'darwin' ? macZipUrl : process.platform === 'win32' ? winUrl : null
      return {
        ok: true,
        source: 'github-api',
        hasUpdate: isNewerVersion(latestVersion, currentVersion),
        currentVersion,
        latestVersion: latestVersion || currentVersion,
        releaseTitle: String(data.name || `OmniDev Studio v${latestVersion}`),
        releaseUrl: String(data.html_url || `https://github.com/${OMNIDEV_GITHUB_REPO}/releases`),
        releaseNotes: String(data.body || '').slice(0, 300),
        directZipUrl,
        downloadUrl: dmgUrl || directZipUrl,
        canSelfUpdate: Boolean(bundlePath && directZipUrl),
        error: null
      }
    }
    if (res.status === 404) {
      return {
        ok: true,
        source: 'github-api',
        hasUpdate: false,
        currentVersion,
        latestVersion: currentVersion,
        releaseTitle: `OmniDev Studio v${currentVersion}`,
        releaseUrl: `https://github.com/${OMNIDEV_GITHUB_REPO}/releases`,
        releaseNotes: '',
        directZipUrl: null,
        downloadUrl: null,
        canSelfUpdate: false,
        error: null
      }
    }
    lastError = `GitHub API returned HTTP ${res.status}`
  } catch (err: any) {
    lastError = String(err?.message || err)
  }

  if (!overrideUrl) {
    try {
      const webRes = await fetchJsonOrHead(`https://github.com/${OMNIDEV_GITHUB_REPO}/releases/latest`, 'HEAD')
      const m = webRes.finalUrl.match(/\/releases\/tag\/v?([^/?#]+)/)
      if (m) {
        const latestVersion = m[1].replace(/^[vV]/, '')
        const baseDl = `https://github.com/${OMNIDEV_GITHUB_REPO}/releases/download/v${latestVersion}`
        const macZipCandidate = `${baseDl}/OmniDev-Studio-${latestVersion}-arm64-mac.zip`
        const dmgCandidate = `${baseDl}/OmniDev-Studio-${latestVersion}-arm64.dmg`
        const winZipCandidate = `${baseDl}/OmniDev-Studio-${latestVersion}-win-x64.zip`
        const winSetupCandidate = `${baseDl}/OmniDev-Studio-${latestVersion}-win-x64-Setup.exe`
        let directZipUrl: string | null = null
        if (process.platform === 'darwin') {
          const probe = await fetchJsonOrHead(macZipCandidate, 'HEAD').catch(() => null)
          if (probe && probe.status >= 200 && probe.status < 400) directZipUrl = macZipCandidate
        } else if (process.platform === 'win32') {
          const probe = await fetchJsonOrHead(winZipCandidate, 'HEAD').catch(() => null)
          if (probe && probe.status >= 200 && probe.status < 400) directZipUrl = winZipCandidate
        }
        return {
          ok: true,
          source: 'web-redirect',
          hasUpdate: isNewerVersion(latestVersion, currentVersion),
          currentVersion,
          latestVersion,
          releaseTitle: `OmniDev Studio v${latestVersion}`,
          releaseUrl: webRes.finalUrl,
          releaseNotes: '',
          directZipUrl,
          downloadUrl: process.platform === 'win32' ? winSetupCandidate : dmgCandidate,
          canSelfUpdate: Boolean(bundlePath && directZipUrl),
          error: null
        }
      }
    } catch (webErr: any) {
      lastError = `${lastError || ''}; fallback: ${webErr?.message || webErr}`
    }
  }

  return {
    ok: false,
    hasUpdate: false,
    currentVersion,
    latestVersion: currentVersion,
    releaseTitle: '',
    releaseUrl: `https://github.com/${OMNIDEV_GITHUB_REPO}/releases`,
    releaseNotes: '',
    directZipUrl: null,
    downloadUrl: null,
    canSelfUpdate: false,
    error: lastError || 'Could not reach GitHub Releases'
  }
})

ipcMain.handle('app:getUpdateStatus', async () => {
  return {
    status: updaterState.status,
    percent: updaterState.percent,
    message: updaterState.message,
    version: updaterState.version,
    ready: updaterState.status === 'ready'
  }
})

ipcMain.handle('app:startUpdate', async (_event, downloadUrl: string, version: string) => {
  if (!isTrustedUpdateUrl(downloadUrl)) {
    return { ok: false, message: 'Untrusted update download URL blocked.' }
  }
  const bundlePath = detectCurrentBundlePath()
  if (!bundlePath) {
    return { ok: false, message: 'Running from source — open packaged OmniDev Studio.app for in-place updates.' }
  }
  if (updaterState.status === 'downloading' || updaterState.status === 'extracting') {
    return { ok: true, message: 'Update already in progress.' }
  }

  updaterState = {
    status: 'downloading',
    percent: 0,
    message: `Downloading v${version}...`,
    version,
    stagedTarget: null,
    tempDir: null
  }
  broadcastUpdaterState()

  ;(async () => {
    let tempDir: string | null = null
    try {
      tempDir = fs.mkdtempSync(join(os.tmpdir(), 'omnidev_update_'))
      const archivePath = join(tempDir, 'update.zip')
      const extractDir = join(tempDir, 'extracted')
      fs.mkdirSync(extractDir, { recursive: true })

      try {
        await downloadTrustedFile(downloadUrl, archivePath, (pct, detail) => {
          updaterState = {
            ...updaterState,
            status: 'downloading',
            percent: Math.max(updaterState.percent, pct),
            message: detail
              ? `Downloading v${version} (${Math.max(updaterState.percent, pct)}% · ${detail})`
              : `Downloading v${version} (${Math.max(updaterState.percent, pct)}%)...`
          }
          broadcastUpdaterState()
        })
      } catch (patchErr) {
        // If fast-patch ZIP isn't on an older release, fall back seamlessly to the full macOS ZIP
        if (process.platform === 'darwin' && downloadUrl.endsWith('-patch.zip')) {
          if (fs.existsSync(archivePath)) fs.unlinkSync(archivePath)
          const fallbackUrl = downloadUrl.replace(/-patch\.zip$/, '-arm64-mac.zip')
          await downloadTrustedFile(fallbackUrl, archivePath, (pct, detail) => {
            updaterState = {
              ...updaterState,
              status: 'downloading',
              percent: Math.max(updaterState.percent, pct),
              message: detail
                ? `Downloading v${version} (${Math.max(updaterState.percent, pct)}% · ${detail})`
                : `Downloading v${version} (${Math.max(updaterState.percent, pct)}%)...`
            }
            broadcastUpdaterState()
          })
        } else {
          throw patchErr
        }
      }

      updaterState = {
        ...updaterState,
        status: 'extracting',
        percent: 100,
        message: `Verifying & extracting v${version}...`
      }
      broadcastUpdaterState()

      validateZipSafe(archivePath)
      if (process.platform === 'darwin') {
        execFileSync('ditto', ['-x', '-k', archivePath, extractDir])
        const stagedPatchAsar = join(extractDir, 'app.asar')
        const stagedApp = findBundledAppDir(extractDir)
        const stagedTarget = fs.existsSync(stagedPatchAsar) ? stagedPatchAsar : stagedApp
        if (!stagedTarget) throw new Error('No .app bundle or app.asar patch found inside update archive.')
        updaterState = {
          status: 'ready',
          percent: 100,
          message: `OmniDev Studio v${version} is ready to install.`,
          version,
          stagedTarget,
          tempDir
        }
      } else if (process.platform === 'win32') {
        execFileSync('powershell.exe', [
          '-NoProfile',
          '-NonInteractive',
          '-Command',
          `Expand-Archive -Path '${archivePath.replace(/'/g, "''")}' -DestinationPath '${extractDir.replace(/'/g, "''")}' -Force`
        ])
        updaterState = {
          status: 'ready',
          percent: 100,
          message: `OmniDev Studio v${version} is ready to install.`,
          version,
          stagedTarget: extractDir,
          tempDir
        }
      } else {
        throw new Error('In-place self-update currently supports macOS and Windows packages.')
      }
      broadcastUpdaterState()
    } catch (err: any) {
      if (tempDir && fs.existsSync(tempDir)) {
        fs.rmSync(tempDir, { recursive: true, force: true })
      }
      updaterState = {
        status: 'error',
        percent: 0,
        message: `Update failed: ${err?.message || err}`,
        version,
        stagedTarget: null,
        tempDir: null
      }
      broadcastUpdaterState()
    }
  })()

  return { ok: true, message: 'Update download started.' }
})

ipcMain.handle('app:applyUpdateAndRestart', async () => {
  const currentBundle = detectCurrentBundlePath()
  if (
    updaterState.status !== 'ready' ||
    !updaterState.stagedTarget ||
    !updaterState.tempDir ||
    !currentBundle ||
    !fs.existsSync(updaterState.stagedTarget)
  ) {
    return { ok: false, message: 'No staged update ready to install.' }
  }

  if (process.platform === 'darwin') {
    if (currentBundle.startsWith('/Volumes/')) {
      return {
        ok: false,
        message: 'Drag OmniDev Studio to Applications first before applying an in-place update.'
      }
    }
    const isAsarPatch = updaterState.stagedTarget.endsWith('.asar')
    const helperPath = join(updaterState.tempDir, 'apply_omnidev_update.sh')
    const script = [
      '#!/bin/bash',
      `PID=${process.pid}`,
      `OLD_APP=${JSON.stringify(currentBundle)}`,
      `NEW_TARGET=${JSON.stringify(updaterState.stagedTarget)}`,
      `NEW_VERSION=${JSON.stringify(updaterState.version || '')}`,
      `TEMP_DIR=${JSON.stringify(updaterState.tempDir)}`,
      'for i in $(seq 1 60); do',
      '  kill -0 "$PID" 2>/dev/null || break',
      '  sleep 0.2',
      'done',
      ...(isAsarPatch
        ? [
            'cp -f "$NEW_TARGET" "$OLD_APP/Contents/Resources/app.asar"',
            'if [ -n "$NEW_VERSION" ]; then',
            '  /usr/libexec/PlistBuddy -c "Set :CFBundleShortVersionString $NEW_VERSION" "$OLD_APP/Contents/Info.plist" 2>/dev/null || true',
            '  /usr/libexec/PlistBuddy -c "Set :CFBundleVersion $NEW_VERSION" "$OLD_APP/Contents/Info.plist" 2>/dev/null || true',
            'fi'
          ]
        : [
            'rm -rf "$OLD_APP"',
            'ditto "$NEW_TARGET" "$OLD_APP"'
          ]),
      'xattr -cr "$OLD_APP" 2>/dev/null || true',
      'codesign --deep --force --sign - "$OLD_APP" >/dev/null 2>&1 || true',
      'touch "$OLD_APP" 2>/dev/null || true',
      'open -n "$OLD_APP"',
      'rm -rf "$TEMP_DIR"'
    ].join('\n')
    fs.writeFileSync(helperPath, script, { mode: 0o755 })
    const child = spawn('/bin/bash', [helperPath], {
      detached: true,
      stdio: 'ignore'
    })
    child.unref()

    setTimeout(() => {
      app.quit()
    }, 300)
    return { ok: true, message: 'Applying update and restarting OmniDev Studio...' }
  }

  if (process.platform === 'win32') {
    const helperPath = join(updaterState.tempDir, 'apply_omnidev_update.bat')
    const exeName = path.basename(process.execPath)
    const script = [
      '@echo off',
      'setlocal',
      `set PID=${process.pid}`,
      `set "SRC=${updaterState.stagedTarget}"`,
      `set "DST=${currentBundle}"`,
      `set "TMPDIR=${updaterState.tempDir}"`,
      ':waitloop',
      'tasklist /FI "PID eq %PID%" 2>NUL | find /I "%PID%" >NUL',
      'if not errorlevel 1 (',
      '  timeout /t 1 /nobreak >NUL',
      '  goto waitloop',
      ')',
      'robocopy "%SRC%" "%DST%" /E /IS /IT /R:5 /W:1 >NUL',
      `start "" "%DST%\\${exeName}"`,
      'rmdir /S /Q "%TMPDIR%" 2>NUL',
      'endlocal'
    ].join('\r\n')
    fs.writeFileSync(helperPath, script, 'utf8')
    const child = spawn('cmd.exe', ['/c', helperPath], {
      detached: true,
      stdio: 'ignore',
      windowsHide: true
    })
    child.unref()

    setTimeout(() => {
      app.quit()
    }, 300)
    return { ok: true, message: 'Applying update and restarting OmniDev Studio...' }
  }

  return { ok: false, message: 'Unsupported platform for self-restart.' }
})
