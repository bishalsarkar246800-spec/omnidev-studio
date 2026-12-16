import React, { useState, useEffect, useRef } from 'react'
import Editor, { useMonaco } from '@monaco-editor/react'
import { Group, Panel, Separator } from 'react-resizable-panels'
import {
  Files,
  Search,
  Bug,
  Blocks,
  Container,
  GitBranch,
  Settings,
  FolderOpen,
  UploadCloud,
  FilePlus,
  FolderPlus,
  Layers,
  Code2,
  Terminal as TerminalIcon,
  Eye,
  PanelLeftClose,
  PanelLeft,
  X,
  Save,
  Check,
  Palette,
  Globe,
  ChevronRight,
  ChevronDown,
  PanelRight,
  PanelRightClose,
  Home,
  AlertCircle,
  AlertTriangle,
  Radio,
  RotateCw,
  ArrowDownToLine,
  Columns2,
  LayoutGrid,
  ArrowLeftRight,
  Maximize2
} from 'lucide-react'
import { FileTree, FileNode } from './components/FileTree'
import { BottomPanel, BottomPanelTab, DiagnosticItem, OutputLogEntry } from './components/BottomPanel'
import { LivePreview } from './components/LivePreview'
import { ChatSidebar } from './components/ChatSidebar'
import { WebAIPane } from './components/WebAIPane'
import { SettingsModal } from './components/SettingsModal'
import { DiffReviewModal } from './components/DiffReviewModal'
import { NewItemModal } from './components/NewItemModal'
import { DockerPanel } from './components/DockerPanel'
import { GitLensPanel, CommitGraphView, GitStatusData } from './components/GitLensPanel'
import { CommitGraphEditorTab } from './components/CommitGraphEditorTab'
import { ExtensionsPanel } from './components/ExtensionsPanel'
import { ExtensionDetailView } from './components/ExtensionDetailView'
import { WelcomePage, WalkthroughStep } from './components/WelcomePage'
import { CommandPalette } from './components/CommandPalette'
import { SearchPanel } from './components/SearchPanel'
import { OutlineTimelinePanel } from './components/OutlineTimelinePanel'
import { InlineEditModal } from './components/InlineEditModal'
import { DebugPanel } from './components/DebugPanel'
import { SettingsEditorTab, DEFAULT_EDITOR_PREFS, type EditorPreferences } from './components/SettingsEditorTab'
import { KeybindingsTab } from './components/KeybindingsTab'
import { POPULAR_THEMES, registerAllThemes, applyMonacoTheme } from './services/themes'
import type { VSCodeExtensionItem } from './types/extensions'

function getLanguageDisplay(filePath: string | null): string {
  if (!filePath) return 'Plain Text'
  const lower = filePath.toLowerCase()
  if (lower.endsWith('.tsx')) return 'TypeScript React'
  if (lower.endsWith('.ts')) return 'TypeScript'
  if (lower.endsWith('.jsx')) return 'JavaScript React'
  if (lower.endsWith('.js') || lower.endsWith('.mjs')) return 'JavaScript'
  if (lower.endsWith('.py')) return 'Python'
  if (lower.endsWith('.java')) return 'Java'
  if (lower.endsWith('.cpp') || lower.endsWith('.cc')) return 'C++'
  if (lower.endsWith('.c') || lower.endsWith('.h')) return 'C'
  if (lower.endsWith('.sql')) return 'SQL'
  if (lower.endsWith('.go')) return 'Go'
  if (lower.endsWith('.rs')) return 'Rust'
  if (lower.endsWith('.json')) return 'JSON'
  if (lower.endsWith('.css') || lower.endsWith('.scss')) return 'CSS'
  if (lower.endsWith('.html')) return 'HTML'
  if (lower.endsWith('.md')) return 'Markdown'
  return 'Plain Text'
}

export default function App() {
  const [projectPath, setProjectPath] = useState<string | null>(null)
  const [fileTree, setFileTree] = useState<FileNode[]>([])
  const [openTabs, setOpenTabs] = useState<string[]>([])
  const [activeFilePath, setActiveFilePath] = useState<string | null>(null)
  const [fileContents, setFileContents] = useState<{ [path: string]: string }>({})
  const [detectedUrl, setDetectedUrl] = useState<string | null>(null)
  
  // Theme state: defaults cleanly to VS Code Dark Modern
  const [selectedTheme, setSelectedTheme] = useState<string>(() => {
    const migrated = localStorage.getItem('omnidev_ui_v3_vscode_migrated')
    const saved = localStorage.getItem('omnidev_theme')
    if (!migrated) {
      localStorage.setItem('omnidev_ui_v3_vscode_migrated', '1')
      if (!saved || saved === 'jellyfish' || saved === 'omnidev-zinc') {
        localStorage.setItem('omnidev_theme', 'vscode-dark-modern')
        return 'vscode-dark-modern'
      }
    }
    return saved || 'vscode-dark-modern'
  })
  
  const monaco = useMonaco()
  const theme = POPULAR_THEMES.find((t) => t.id === selectedTheme) || POPULAR_THEMES[0]

  // Left Activity Bar active tab: 'files' | 'search' | 'git' | 'docker' | 'extensions'
  const [activeActivity, setActiveActivity] = useState<string>('files')
  const [showLeftSidebar, setShowLeftSidebar] = useState(true)
  const [sidebarPosition, setSidebarPosition] = useState<'left' | 'right'>(() =>
    localStorage.getItem('omnidev_sidebar_pos') === 'right' ? 'right' : 'left'
  )
  const [showActivityBar, setShowActivityBar] = useState(true)
  const [showStatusBar, setShowStatusBar] = useState(true)
  const [isBottomMaximized, setIsBottomMaximized] = useState(false)
  const [zenMode, setZenMode] = useState(false)
  const [showLayoutMenu, setShowLayoutMenu] = useState(false)

  const toggleSidebarPosition = () => {
    setSidebarPosition((prev) => {
      const next = prev === 'left' ? 'right' : 'left'
      localStorage.setItem('omnidev_sidebar_pos', next)
      return next
    })
  }

  // Right panel view: 'web_ai' | 'chat' | 'preview'
  const [rightTab, setRightTab] = useState<'web_ai' | 'chat' | 'preview'>('web_ai')
  const [showRightPane, setShowRightPane] = useState(true)
  const [showTerminal, setShowTerminal] = useState(true)
  const [isSettingsOpen, setIsSettingsOpen] = useState(false)
  const [saveSuccess, setSaveSuccess] = useState(false)
  const [commandPalette, setCommandPalette] = useState<{
    isOpen: boolean
    mode: 'files' | 'commands'
  }>({ isOpen: false, mode: 'files' })

  // In-App Auto-Updater state (VS Code / Antigravity style)
  const [appVersion, setAppVersion] = useState<string>('1.1.0')
  const [showUpdateToast, setShowUpdateToast] = useState<boolean>(false)
  const [updateState, setUpdateState] = useState<{
    status: 'idle' | 'checking' | 'available' | 'downloading' | 'extracting' | 'ready' | 'up_to_date' | 'error'
    percent: number
    message: string
    latestVersion: string
    releaseUrl: string
    directZipUrl: string | null
    downloadUrl: string | null
    canSelfUpdate: boolean
  }>({
    status: 'idle',
    percent: 0,
    message: '',
    latestVersion: '1.1.0',
    releaseUrl: '',
    directZipUrl: null,
    downloadUrl: null,
    canSelfUpdate: false
  })

  // Search input state
  const [searchFocusSignal, setSearchFocusSignal] = useState(0)
  const [splitFilePath, setSplitFilePath] = useState<string | null>(null)
  const [activeBottomTab, setActiveBottomTab] = useState<BottomPanelTab>('terminal')
  const [problems, setProblems] = useState<DiagnosticItem[]>([])
  const [outputLogs, setOutputLogs] = useState<OutputLogEntry[]>(() => [
    {
      timestamp: new Date().toLocaleTimeString(),
      channel: 'OmniDev',
      message: 'Workbench initialized (VS Code Dark Modern).'
    }
  ])
  const [detectedPorts, setDetectedPorts] = useState<string[]>([])
  const [cursorPos, setCursorPos] = useState<{ line: number; column: number }>({ line: 1, column: 1 })
  const editorRef = useRef<any>(null)

  const handleEditorValidate = (filePath: string, markers: any[]) => {
    const next: DiagnosticItem[] = markers.map((mk) => ({
      filePath,
      line: mk.startLineNumber,
      column: mk.startColumn,
      message: mk.message,
      severity: mk.severity >= 8 ? 'error' : mk.severity >= 4 ? 'warning' : 'info',
      source: mk.source || 'monaco'
    }))
    setProblems((prev) => [...prev.filter((p) => p.filePath !== filePath), ...next])
  }
  const pendingJumpRef = useRef<{ filePath: string; line: number; column: number } | null>(null)

  // New Item (File/Folder) Modal State
  const [newItemModal, setNewItemModal] = useState<{
    isOpen: boolean
    parentPath: string | null
    type: 'file' | 'folder'
  }>({
    isOpen: false,
    parentPath: null,
    type: 'file'
  })

  // Explorer collapsible sections
  const [showOpenEditors, setShowOpenEditors] = useState(false)
  const [showExplorerGraph, setShowExplorerGraph] = useState(true)

  // Welcome, Walkthroughs & Extension Detail Tab state
  const [showWelcomeOnStartup, setShowWelcomeOnStartup] = useState<boolean>(() => {
    const saved = localStorage.getItem('omnidev_show_welcome')
    return saved === null ? true : saved === 'true'
  })
  const [showWelcomeTab, setShowWelcomeTab] = useState<boolean>(() => {
    const saved = localStorage.getItem('omnidev_show_welcome')
    return saved === null ? true : saved === 'true'
  })
  const [selectedExtension, setSelectedExtension] = useState<VSCodeExtensionItem | null>(null)
  const [showGitGraphTab, setShowGitGraphTab] = useState(false)
  const [showSettingsTab, setShowSettingsTab] = useState(false)
  const [showKeybindingsTab, setShowKeybindingsTab] = useState(false)
  const [dirtyFiles, setDirtyFiles] = useState<Record<string, boolean>>({})
  const [isInlineEditOpen, setIsInlineEditOpen] = useState(false)
  const [tabCtxMenu, setTabCtxMenu] = useState<{ x: number; y: number; tabPath: string } | null>(null)
  const [editorPrefs, setEditorPrefs] = useState<EditorPreferences>(() => {
    try {
      return { ...DEFAULT_EDITOR_PREFS, ...JSON.parse(localStorage.getItem('omnidev_editor_prefs') || '{}') }
    } catch {
      return DEFAULT_EDITOR_PREFS
    }
  })
  const [activeEditorView, setActiveEditorView] = useState<'file' | 'welcome' | 'extension' | 'gitgraph' | 'settings' | 'keybindings'>(() => {
    const saved = localStorage.getItem('omnidev_show_welcome')
    return saved === null || saved === 'true' ? 'welcome' : 'file'
  })
  const [extRefreshSignal, setExtRefreshSignal] = useState(0)
  const [recentFolders, setRecentFolders] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem('omnidev_recent_folders')
      if (saved) return JSON.parse(saved)
    } catch {}
    return ['/Users/apple/Documents/CSE PROJECT/OmniDev-Studio']
  })

  // Git state
  const [gitStatus, setGitStatus] = useState<GitStatusData>({
    branch: 'main',
    modified: 0,
    files: [],
    hasRemote: false,
    changes: [],
    stats: { additions: 0, deletions: 0, changedFilesCount: 0 }
  })
  const [isPushing, setIsPushing] = useState(false)

  // Diff Review Modal state
  const [diffModal, setDiffModal] = useState<{
    isOpen: boolean
    proposedContent: string
  }>({ isOpen: false, proposedContent: '' })

  const refreshFiles = async () => {
    if (!projectPath || !window.electronAPI) return
    const tree = await window.electronAPI.readDirectory(projectPath)
    setFileTree(tree)
    const status = await window.electronAPI.gitGetStatus(projectPath)
    setGitStatus(status)
  }

  useEffect(() => {
    refreshFiles()

    const removeUrlListener = window.electronAPI?.onLocalUrlDetected((url) => {
      setDetectedUrl(url)
      setDetectedPorts((prev) => (prev.includes(url) ? prev : [...prev, url]))
      setOutputLogs((prev) => [
        ...prev.slice(-99),
        { timestamp: new Date().toLocaleTimeString(), channel: 'Ports', message: `Detected local server at ${url}` }
      ])
    })

    return () => {
      removeUrlListener?.()
    }
  }, [projectPath])

  // Apply Monaco Theme
  useEffect(() => {
    if (monaco) {
      registerAllThemes(monaco)
      applyMonacoTheme(monaco, selectedTheme)
      localStorage.setItem('omnidev_theme', selectedTheme)
    }
  }, [monaco, selectedTheme])

  const addRecentFolder = (folderPath: string) => {
    setRecentFolders((prev) => {
      const next = [folderPath, ...prev.filter((p) => p !== folderPath)].slice(0, 12)
      localStorage.setItem('omnidev_recent_folders', JSON.stringify(next))
      return next
    })
  }

  const handleOpenFolderPath = (path: string) => {
    setProjectPath(path)
    addRecentFolder(path)
    setOpenTabs([])
    setActiveFilePath(null)
    setActiveActivity('files')
    setShowLeftSidebar(true)
  }

  const handleOpenFolder = async () => {
    if (!window.electronAPI) return
    const path = await window.electronAPI.openFolderDialog()
    if (path) {
      handleOpenFolderPath(path)
    }
  }

  const handleOpenFile = async () => {
    if (!window.electronAPI?.openFileDialog) {
      await handleOpenAny()
      return
    }
    const chosenPath = await window.electronAPI.openFileDialog()
    if (chosenPath) {
      await handleSelectFile(chosenPath)
    }
  }

  const handleOpenAny = async () => {
    if (!window.electronAPI?.openAnyDialog) {
      await handleOpenFolder()
      return
    }
    const chosen = await window.electronAPI.openAnyDialog()
    if (!chosen) return
    if (chosen.isDirectory) {
      handleOpenFolderPath(chosen.path)
    } else {
      await handleSelectFile(chosen.path)
    }
  }

  const handleCloneRepository = async (repoUrl: string, parentDir: string) => {
    if (!window.electronAPI?.gitClone) return
    const res = await window.electronAPI.gitClone(repoUrl, parentDir)
    if (res.success && res.path) {
      handleOpenFolderPath(res.path)
    } else {
      alert(res.error || 'Failed to clone repository.')
    }
  }

  const handleWalkthroughAction = (action: WalkthroughStep['actionType']) => {
    switch (action) {
      case 'theme':
      case 'extensions':
        setActiveActivity('extensions')
        setShowLeftSidebar(true)
        break
      case 'openFolder':
        handleOpenFolder()
        break
      case 'terminal':
        setShowTerminal(true)
        break
      case 'webAi':
        setShowRightPane(true)
        setRightTab('web_ai')
        break
      case 'apiChat':
        setShowRightPane(true)
        setRightTab('chat')
        break
      case 'docker':
        setActiveActivity('docker')
        setShowLeftSidebar(true)
        break
      case 'git':
        setActiveActivity('git')
        setShowLeftSidebar(true)
        break
    }
  }

  const handleSelectFile = async (path: string) => {
    if (!openTabs.includes(path)) {
      setOpenTabs((prev) => [...prev, path])
    }
    setActiveFilePath(path)
    setActiveEditorView('file')

    if (fileContents[path] === undefined && window.electronAPI) {
      const content = await window.electronAPI.readFile(path)
      setFileContents((prev) => ({ ...prev, [path]: content }))
    }
  }

  const handleCloseTab = (path: string, e: React.MouseEvent) => {
    e.stopPropagation()
    const remaining = openTabs.filter((t) => t !== path)
    setOpenTabs(remaining)
    if (activeFilePath === path) {
      if (remaining.length > 0) {
        setActiveFilePath(remaining[remaining.length - 1])
        setActiveEditorView('file')
      } else {
        setActiveFilePath(null)
        if (showWelcomeTab) setActiveEditorView('welcome')
        else if (selectedExtension) setActiveEditorView('extension')
      }
    }
  }

  const handleCloseActiveEditor = () => {
    if (activeEditorView === 'file' && activeFilePath) {
      const remaining = openTabs.filter((t) => t !== activeFilePath)
      setOpenTabs(remaining)
      if (remaining.length > 0) {
        setActiveFilePath(remaining[remaining.length - 1])
        setActiveEditorView('file')
      } else {
        setActiveFilePath(null)
        if (showWelcomeTab) setActiveEditorView('welcome')
        else if (selectedExtension) setActiveEditorView('extension')
      }
    } else if (activeEditorView === 'welcome') {
      setShowWelcomeTab(false)
      if (openTabs.length > 0) {
        setActiveFilePath(openTabs[openTabs.length - 1])
        setActiveEditorView('file')
      }
    }
  }

  const handleSaveActiveFile = async () => {
    if (!activeFilePath || !window.electronAPI) return
    const content = fileContents[activeFilePath] || ''
    await window.electronAPI.writeFile(activeFilePath, content)
    setDirtyFiles((prev) => ({ ...prev, [activeFilePath]: false }))
    setSaveSuccess(true)
    setTimeout(() => setSaveSuccess(false), 2000)
    refreshFiles()
  }

  const handleTriggerNewItem = async (parentPath: string | null, type: 'file' | 'folder') => {
    const resolvedParent = parentPath || projectPath
    if (!resolvedParent) {
      if (type === 'file' && window.electronAPI?.createFileDialog) {
        const createdPath = await window.electronAPI.createFileDialog()
        if (createdPath) {
          await handleSelectFile(createdPath)
        }
      } else {
        await handleOpenFolder()
      }
      return
    }
    setNewItemModal({
      isOpen: true,
      parentPath: resolvedParent,
      type
    })
  }

  const handleConfirmCreateItem = async (name: string, type: 'file' | 'folder') => {
    if (!window.electronAPI) return
    const targetParent = newItemModal.parentPath || projectPath
    if (!targetParent) return

    const fullPath = `${targetParent}/${name}`
    if (type === 'file') {
      await window.electronAPI.createFile(fullPath)
      await refreshFiles()
      handleSelectFile(fullPath)
    } else {
      await window.electronAPI.createDirectory(fullPath)
      await refreshFiles()
    }
  }

  const handleDeleteFile = async (targetPath: string) => {
    if (!window.electronAPI || !confirm(`Delete ${targetPath.split('/').pop()}?`)) return
    await window.electronAPI.deleteItem(targetPath)
    setOpenTabs((prev) => prev.filter((t) => t !== targetPath))
    if (activeFilePath === targetPath) setActiveFilePath(null)
    refreshFiles()
  }

  const handleGitPush = async () => {
    if (!projectPath || !window.electronAPI || isPushing) return
    setIsPushing(true)
    const commitMsg = await window.electronAPI.gitGenerateCommitMessage(projectPath)
    await window.electronAPI.gitCommit(projectPath, commitMsg)
    const pushResult = await window.electronAPI.gitPush(projectPath)
    setIsPushing(false)
    alert(pushResult.output)
    refreshFiles()
  }

  // Global IDE Keyboard Shortcuts (Cmd+P, Cmd+Shift+P, Cmd+B, Cmd+J, Cmd+S, Cmd+N, Cmd+O, Cmd+,)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && showLayoutMenu) {
        setShowLayoutMenu(false)
        return
      }
      if (e.altKey && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        setEditorPrefs((prev) => {
          const next: EditorPreferences = { ...prev, wordWrap: prev.wordWrap === 'on' ? 'off' : 'on' }
          localStorage.setItem('omnidev_editor_prefs', JSON.stringify(next))
          return next
        })
        return
      }
      if (!(e.metaKey || e.ctrlKey)) return
      const key = e.key.toLowerCase()
      if (key === 'i' && !e.shiftKey) {
        if (activeEditorView === 'file' && activeFilePath) {
          e.preventDefault()
          e.stopPropagation()
          setIsInlineEditOpen(true)
        }
      } else if (key === 'p') {
        e.preventDefault()
        e.stopPropagation()
        setCommandPalette({ isOpen: true, mode: e.shiftKey ? 'commands' : 'files' })
      } else if (key === 'f' && e.shiftKey) {
        e.preventDefault()
        e.stopPropagation()
        setActiveActivity('search')
        setShowLeftSidebar(true)
        setSearchFocusSignal((n) => n + 1)
      } else if (key === 'b' && e.altKey) {
        e.preventDefault()
        e.stopPropagation()
        setShowRightPane((s) => !s)
      } else if (key === 'b') {
        e.preventDefault()
        e.stopPropagation()
        setShowLeftSidebar((s) => !s)
      } else if (key === 'j') {
        e.preventDefault()
        e.stopPropagation()
        setShowTerminal((s) => !s)
      } else if (key === ',') {
        e.preventDefault()
        setShowSettingsTab(true)
        setActiveEditorView('settings')
      } else if (key === 'k' && e.shiftKey) {
        e.preventDefault()
        setShowKeybindingsTab(true)
        setActiveEditorView('keybindings')
      } else if (key === 'n' && !e.altKey) {
        e.preventDefault()
        handleTriggerNewItem(projectPath, e.shiftKey ? 'folder' : 'file')
      } else if (key === 'o') {
        e.preventDefault()
        if (e.shiftKey) handleOpenFolder()
        else handleOpenFile()
      } else if (key === '\\') {
        if (activeEditorView === 'file' && activeFilePath) {
          e.preventDefault()
          e.stopPropagation()
          setSplitFilePath((prev) => (prev ? null : activeFilePath))
        }
      } else if (key === 'w' && !e.shiftKey) {
        if (activeEditorView === 'file' && activeFilePath) {
          e.preventDefault()
          e.stopPropagation()
          handleCloseActiveEditor()
        }
      } else if (key === 's') {
        if (activeEditorView === 'file' && activeFilePath) {
          e.preventDefault()
          handleSaveActiveFile()
        }
      }
    }
    window.addEventListener('keydown', onKeyDown, true)
    return () => window.removeEventListener('keydown', onKeyDown, true)
  }, [activeEditorView, activeFilePath, fileContents, projectPath, showLayoutMenu])

  const handleCheckForUpdates = async (manual = false) => {
    const api = window.electronAPI
    if (!api?.checkUpdate) return
    if (manual) {
      setUpdateState((prev) => ({ ...prev, status: 'checking', message: 'Checking for updates...' }))
      setShowUpdateToast(true)
    }
    try {
      const info = await api.checkUpdate()
      if (info.currentVersion) setAppVersion(info.currentVersion)
      if (info.hasUpdate) {
        setUpdateState({
          status: 'available',
          percent: 0,
          message: `OmniDev Studio v${info.latestVersion} is available.`,
          latestVersion: info.latestVersion,
          releaseUrl: info.releaseUrl || '',
          directZipUrl: info.directZipUrl || null,
          downloadUrl: info.downloadUrl || null,
          canSelfUpdate: Boolean(info.canSelfUpdate)
        })
        setShowUpdateToast(true)
      } else if (info.ok) {
        setUpdateState((prev) => ({
          ...prev,
          status: 'up_to_date',
          latestVersion: info.latestVersion || appVersion,
          message: `You are running the latest version (v${info.currentVersion}).`
        }))
        if (manual) {
          setShowUpdateToast(true)
          setTimeout(() => setShowUpdateToast(false), 3200)
        }
      } else if (manual) {
        setUpdateState((prev) => ({
          ...prev,
          status: 'error',
          message: info.error || 'Could not reach GitHub Releases.'
        }))
        setShowUpdateToast(true)
      }
    } catch (err: any) {
      if (manual) {
        setUpdateState((prev) => ({
          ...prev,
          status: 'error',
          message: String(err?.message || err)
        }))
        setShowUpdateToast(true)
      }
    }
  }

  const handleDownloadAndApplyUpdate = async () => {
    const api = window.electronAPI
    if (!api) return
    if (updateState.status === 'ready') {
      await api.applyUpdateAndRestart()
      return
    }
    if (updateState.canSelfUpdate && updateState.directZipUrl) {
      const res = await api.startUpdate(updateState.directZipUrl, updateState.latestVersion)
      if (!res.ok) {
        setUpdateState((prev) => ({ ...prev, status: 'error', message: res.message }))
      }
      return
    }
    const target = updateState.downloadUrl || updateState.releaseUrl
    if (target) window.open(target, '_blank')
  }

  useEffect(() => {
    const api = window.electronAPI
    if (!api) return
    api.getAppVersion?.().then((v) => {
      if (v) setAppVersion(v)
    }).catch(() => {})

    const unsubscribe = api.onUpdateStatus?.((st) => {
      setUpdateState((prev) => ({
        ...prev,
        status: st.status,
        percent: st.percent ?? prev.percent,
        message: st.message || prev.message,
        latestVersion: st.version || prev.latestVersion
      }))
      if (st.status === 'downloading' || st.status === 'extracting' || st.status === 'ready' || st.status === 'error') {
        setShowUpdateToast(true)
      }
    })

    const timer = setTimeout(() => {
      handleCheckForUpdates(false)
    }, 2000)

    let lastPoll = Date.now()
    const interval = setInterval(() => {
      lastPoll = Date.now()
      handleCheckForUpdates(false)
    }, 30 * 60 * 1000)

    const onWindowFocus = () => {
      if (Date.now() - lastPoll >= 15 * 60 * 1000) {
        lastPoll = Date.now()
        handleCheckForUpdates(false)
      }
    }
    window.addEventListener('focus', onWindowFocus)

    return () => {
      clearTimeout(timer)
      clearInterval(interval)
      window.removeEventListener('focus', onWindowFocus)
      if (typeof unsubscribe === 'function') unsubscribe()
    }
  }, [])

  const menuActionHandlerRef = useRef<(action: string) => void>(() => {})
  menuActionHandlerRef.current = (action: string) => {
    switch (action) {
      case 'app:settings':
        setIsSettingsOpen(true)
        break
      case 'app:check-updates':
        handleCheckForUpdates(true)
        break
      case 'app:welcome':
        setShowWelcomeTab(true)
        setActiveEditorView('welcome')
        break
      case 'file:new-file':
        handleTriggerNewItem(projectPath, 'file')
        break
      case 'file:new-folder':
        handleTriggerNewItem(projectPath, 'folder')
        break
      case 'file:open-file':
        handleOpenFile()
        break
      case 'file:open-folder':
        handleOpenFolder()
        break
      case 'file:save':
        handleSaveActiveFile()
        break
      case 'file:close-editor':
        handleCloseActiveEditor()
        break
      case 'view:command-palette':
        setCommandPalette({ isOpen: true, mode: 'commands' })
        break
      case 'view:quick-open':
        setCommandPalette({ isOpen: true, mode: 'files' })
        break
      case 'view:explorer':
        setActiveActivity('files')
        setShowLeftSidebar(true)
        break
      case 'view:search':
        setActiveActivity('search')
        setShowLeftSidebar(true)
        setSearchFocusSignal((n) => n + 1)
        break
      case 'view:move-sidebar':
        toggleSidebarPosition()
        break
      case 'view:split-editor':
        if (activeFilePath) setSplitFilePath((prev) => (prev ? null : activeFilePath))
        break
      case 'view:toggle-zen':
        setZenMode((z) => !z)
        break
      case 'view:git':
        setActiveActivity('git')
        setShowLeftSidebar(true)
        break
      case 'view:extensions':
        setActiveActivity('extensions')
        setShowLeftSidebar(true)
        break
      case 'view:toggle-sidebar':
        setShowLeftSidebar((s) => !s)
        break
      case 'view:toggle-terminal':
        setShowTerminal((s) => !s)
        break
      case 'terminal:new':
        setShowTerminal(true)
        break
    }
  }

  useEffect(() => {
    const unsubscribe = window.electronAPI?.onMenuAction?.((action) => {
      menuActionHandlerRef.current(action)
    })
    return () => {
      if (typeof unsubscribe === 'function') unsubscribe()
    }
  }, [])

  return (
    <div
      className="flex flex-col h-screen w-screen overflow-hidden font-sans select-none text-gray-200"
      style={{ backgroundColor: theme.editorBg }}
    >
      {/* 1. COMPACT PRECISION TOP HEADER */}
      <div
        className="h-9 border-b flex items-center justify-between px-3 select-none shrink-0 app-drag"
        style={{ backgroundColor: theme.titleBarBg, borderColor: theme.borderColor }}
      >
        {/* Left: macOS traffic-light clearance + layout toggles */}
        <div className="flex items-center space-x-1.5 app-no-drag ml-16">
          <div className="flex items-center space-x-0.5 bg-white/[0.03] border border-white/[0.06] rounded p-0.5">
            <button
              onClick={() => setShowLeftSidebar(!showLeftSidebar)}
              className={`p-1 rounded transition-colors ${
                showLeftSidebar ? 'text-zinc-100 bg-white/[0.09]' : 'text-zinc-500 hover:text-zinc-200'
              }`}
              title="Toggle Sidebar (⌘B)"
            >
              {showLeftSidebar ? <PanelLeftClose className="w-3.5 h-3.5" /> : <PanelLeft className="w-3.5 h-3.5" />}
            </button>
            <button
              onClick={() => setShowTerminal(!showTerminal)}
              className={`p-1 rounded transition-colors ${
                showTerminal ? 'text-zinc-100 bg-white/[0.09]' : 'text-zinc-500 hover:text-zinc-200'
              }`}
              title="Toggle Terminal (⌘J)"
            >
              <TerminalIcon className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setShowRightPane(!showRightPane)}
              className={`p-1 rounded transition-colors ${
                showRightPane ? 'text-zinc-100 bg-white/[0.09]' : 'text-zinc-500 hover:text-zinc-200'
              }`}
              title="Toggle Tools & Preview Pane"
            >
              {showRightPane ? <PanelRightClose className="w-3.5 h-3.5" /> : <PanelRight className="w-3.5 h-3.5" />}
            </button>
          </div>

          <button
            onClick={() => {
              setShowWelcomeTab(true)
              setActiveEditorView('welcome')
            }}
            className="p-1.5 text-zinc-500 hover:text-zinc-200 hover:bg-white/[0.06] rounded transition-colors"
            title="Start Page"
          >
            <Home className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Center: Clean Monochrome Command Bar */}
        <button
          onClick={() => setCommandPalette({ isOpen: true, mode: 'files' })}
          className="app-no-drag flex items-center justify-between w-full max-w-sm mx-4 px-2.5 py-1 rounded-md bg-black/25 hover:bg-white/[0.05] border border-white/[0.07] text-[11.5px] text-zinc-400 transition-colors group"
          title="Search files or run commands (⌘P)"
        >
          <div className="flex items-center space-x-2 min-w-0">
            <Search className="w-3 h-3 text-zinc-500 group-hover:text-zinc-300 shrink-0" />
            <span className="truncate text-zinc-300 font-medium">
              {projectPath ? projectPath.split('/').pop() : 'OmniDev Studio'}
            </span>
            <span className="text-zinc-500 hidden sm:inline truncate">
              — Quick Open
            </span>
          </div>
          <span className="text-[10px] font-mono px-1.5 rounded bg-white/[0.04] border border-white/[0.07] text-zinc-500 shrink-0">
            ⌘P
          </span>
        </button>

        {/* Right: Top Update Pill, Theme Switcher, Push & Settings */}
        <div className="flex items-center space-x-1.5 app-no-drag shrink-0">
          {(updateState.status === 'available' ||
            updateState.status === 'downloading' ||
            updateState.status === 'extracting' ||
            updateState.status === 'ready') && (
            <button
              onClick={handleDownloadAndApplyUpdate}
              disabled={updateState.status === 'downloading' || updateState.status === 'extracting'}
              className={`flex items-center space-x-1.5 px-2.5 py-0.5 rounded text-[11px] font-medium border transition-colors ${
                updateState.status === 'ready'
                  ? 'bg-emerald-600/90 hover:bg-emerald-500 text-white border-emerald-400/30'
                  : 'bg-[#2563eb]/90 hover:bg-[#1d4ed8] text-white border-sky-400/30'
              } disabled:opacity-75`}
              title={updateState.message || `Update to v${updateState.latestVersion}`}
            >
              {updateState.status === 'downloading' || updateState.status === 'extracting' ? (
                <RotateCw className="w-3 h-3 animate-spin" />
              ) : (
                <ArrowDownToLine className="w-3 h-3" />
              )}
              <span>
                {updateState.status === 'ready'
                  ? 'Restart to Update'
                  : updateState.status === 'downloading'
                  ? `Updating ${updateState.percent}%`
                  : updateState.status === 'extracting'
                  ? 'Installing...'
                  : `Download Update (v${updateState.latestVersion})`}
              </span>
            </button>
          )}

          <div
            className="flex items-center space-x-1.5 border border-white/[0.07] bg-white/[0.03] hover:bg-white/[0.06] rounded px-2 py-0.5 text-xs text-zinc-300 transition-colors"
          >
            <Palette className="w-3 h-3 shrink-0 text-zinc-400" />
            <select
              value={selectedTheme}
              onChange={(e) => {
                const nextTheme = e.target.value
                setSelectedTheme(nextTheme)
                if (monaco) {
                  applyMonacoTheme(monaco, nextTheme)
                }
              }}
              className="bg-transparent text-zinc-200 text-[11px] outline-none cursor-pointer max-w-[125px]"
              title="Change Color Theme"
            >
              {POPULAR_THEMES.map((t) => (
                <option key={t.id} value={t.id} className="bg-[#12141a] text-zinc-200">
                  {t.name}
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={handleGitPush}
            disabled={isPushing}
            className="flex items-center space-x-1.5 px-2.5 py-0.5 text-zinc-200 bg-white/[0.06] hover:bg-white/[0.11] border border-white/[0.08] rounded text-[11px] font-medium transition-colors"
            title="Commit & Push to Remote"
          >
            <UploadCloud className="w-3 h-3 text-zinc-300" />
            <span className="hidden md:inline">{isPushing ? 'Pushing...' : 'Push'}</span>
          </button>

          <div className="relative">
            <button
              onClick={() => setShowLayoutMenu((v) => !v)}
              className={`p-1.5 rounded-md transition-colors ${
                showLayoutMenu
                  ? 'text-white bg-white/[0.12]'
                  : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.06]'
              }`}
              title="Customize Layout (Move Side Bar, Hide Panels, Zen Mode)"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
            </button>

            {showLayoutMenu && (
              <div
                className="absolute right-0 mt-1.5 w-64 rounded-xl border border-white/[0.12] bg-[#1e1e1e]/98 backdrop-blur-xl shadow-2xl p-1.5 z-50 text-xs text-zinc-200 space-y-0.5"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="px-2.5 py-1 text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">
                  Customize Layout
                </div>
                <button
                  onClick={() => {
                    toggleSidebarPosition()
                    setShowLayoutMenu(false)
                  }}
                  className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-white/[0.08] text-left"
                >
                  <span className="flex items-center space-x-2">
                    <ArrowLeftRight className="w-3.5 h-3.5 text-sky-400" />
                    <span>Move Primary Side Bar {sidebarPosition === 'left' ? 'Right' : 'Left'}</span>
                  </span>
                </button>
                <div className="h-px bg-white/[0.07] my-1" />
                {[
                  { label: 'Activity Bar', active: showActivityBar, toggle: () => setShowActivityBar((v) => !v) },
                  { label: 'Primary Side Bar', shortcut: '⌘B', active: showLeftSidebar, toggle: () => setShowLeftSidebar((v) => !v) },
                  { label: 'Secondary Side Bar (AI)', shortcut: '⌥⌘B', active: showRightPane, toggle: () => setShowRightPane((v) => !v) },
                  { label: 'Bottom Panel', shortcut: '⌘J', active: showTerminal, toggle: () => setShowTerminal((v) => !v) },
                  { label: 'Status Bar', active: showStatusBar, toggle: () => setShowStatusBar((v) => !v) }
                ].map((item) => (
                  <button
                    key={item.label}
                    onClick={item.toggle}
                    className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-white/[0.08] text-left"
                  >
                    <span className="flex items-center space-x-2">
                      <span className={`w-3.5 text-center ${item.active ? 'text-[#0078d4]' : 'text-transparent'}`}>✓</span>
                      <span>{item.label}</span>
                    </span>
                    {item.shortcut && <span className="text-[10px] font-mono text-zinc-500">{item.shortcut}</span>}
                  </button>
                ))}
                <div className="h-px bg-white/[0.07] my-1" />
                <button
                  onClick={() => {
                    setZenMode((z) => !z)
                    setShowLayoutMenu(false)
                  }}
                  className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-[#0078d4]/25 text-sky-300 text-left"
                >
                  <span className="flex items-center space-x-2">
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span>{zenMode ? 'Exit Zen Mode' : 'Enter Zen Mode'}</span>
                  </span>
                  <span className="text-[10px] font-mono text-zinc-400">Hide All</span>
                </button>
              </div>
            )}
          </div>

          <button
            onClick={() => setIsSettingsOpen(true)}
            className="p-1.5 text-zinc-500 hover:text-zinc-200 hover:bg-white/[0.06] rounded-md transition-colors"
            title="Settings (API Keys & Preferences)"
          >
            <Settings className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 2. MAIN WORKSPACE — Curved-Edge VS Code Shell with Movable Side Bar & Zen Mode */}
      <div
        className={`flex-1 flex overflow-hidden gap-1.5 p-1.5 ${
          sidebarPosition === 'right' ? 'flex-row-reverse' : 'flex-row'
        }`}
        style={{ backgroundColor: theme.titleBarBg }}
        onClick={() => showLayoutMenu && setShowLayoutMenu(false)}
      >
        {/* SLIM ACTIVITY BAR STRIP (44px, curved edges, hideable) */}
        {showActivityBar && !zenMode && (
          <div
            className="w-11 rounded-xl border flex flex-col justify-between items-center py-2 shrink-0 select-none z-10"
            style={{ backgroundColor: theme.activityBarBg, borderColor: theme.borderColor }}
          >
          {/* Top Activity Icons */}
          <div className="flex flex-col space-y-3">
            <button
              onClick={() => {
                if (activeActivity === 'files') setShowLeftSidebar(!showLeftSidebar)
                else {
                  setActiveActivity('files')
                  setShowLeftSidebar(true)
                }
              }}
              title="Explorer"
              className={`p-2 rounded relative ${
                activeActivity === 'files' && showLeftSidebar ? 'text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              {activeActivity === 'files' && showLeftSidebar && (
                <span
                  className="absolute left-0 top-1.5 bottom-1.5 w-[2px] rounded-r"
                  style={{ backgroundColor: theme.accentColor }}
                />
              )}
              <Files className="w-5 h-5" />
            </button>

            <button
              onClick={() => {
                if (activeActivity === 'search') setShowLeftSidebar(!showLeftSidebar)
                else {
                  setActiveActivity('search')
                  setShowLeftSidebar(true)
                }
              }}
              title="Search"
              className={`p-2 rounded relative ${
                activeActivity === 'search' && showLeftSidebar ? 'text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              {activeActivity === 'search' && showLeftSidebar && (
                <span
                  className="absolute left-0 top-1.5 bottom-1.5 w-[2px] rounded-r"
                  style={{ backgroundColor: theme.accentColor }}
                />
              )}
              <Search className="w-5 h-5" />
            </button>

            <button
              onClick={() => {
                if (activeActivity === 'git') setShowLeftSidebar(!showLeftSidebar)
                else {
                  setActiveActivity('git')
                  setShowLeftSidebar(true)
                }
              }}
              title="Source Control / GitLens"
              className={`p-2 rounded relative ${
                activeActivity === 'git' && showLeftSidebar ? 'text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              {activeActivity === 'git' && showLeftSidebar && (
                <span
                  className="absolute left-0 top-1.5 bottom-1.5 w-[2px] rounded-r"
                  style={{ backgroundColor: theme.accentColor }}
                />
              )}
              <GitBranch className="w-[18px] h-[18px]" strokeWidth={1.65} />
              {gitStatus.modified > 0 && (
                <span
                  className="absolute bottom-0.5 right-0.5 min-w-[14px] h-[14px] px-1 flex items-center justify-center rounded text-[9px] font-mono tabular-nums font-semibold bg-zinc-700 text-zinc-100 border border-black/40"
                >
                  {gitStatus.modified}
                </span>
              )}
            </button>

            <button
              onClick={() => {
                if (activeActivity === 'debug') setShowLeftSidebar(!showLeftSidebar)
                else {
                  setActiveActivity('debug')
                  setShowLeftSidebar(true)
                }
              }}
              title="Run and Debug"
              className={`p-2 rounded relative ${
                activeActivity === 'debug' && showLeftSidebar ? 'text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              {activeActivity === 'debug' && showLeftSidebar && (
                <span
                  className="absolute left-0 top-1.5 bottom-1.5 w-[2px] rounded-r"
                  style={{ backgroundColor: theme.accentColor }}
                />
              )}
              <Bug className="w-[18px] h-[18px]" strokeWidth={1.65} />
            </button>

            <button
              onClick={() => {
                if (activeActivity === 'docker') setShowLeftSidebar(!showLeftSidebar)
                else {
                  setActiveActivity('docker')
                  setShowLeftSidebar(true)
                }
              }}
              title="Containers / Docker"
              className={`p-2 rounded relative ${
                activeActivity === 'docker' && showLeftSidebar ? 'text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              {activeActivity === 'docker' && showLeftSidebar && (
                <span
                  className="absolute left-0 top-1.5 bottom-1.5 w-[2px] rounded-r"
                  style={{ backgroundColor: theme.accentColor }}
                />
              )}
              <Container className="w-5 h-5" />
            </button>

            <button
              onClick={() => {
                if (activeActivity === 'extensions') setShowLeftSidebar(!showLeftSidebar)
                else {
                  setActiveActivity('extensions')
                  setShowLeftSidebar(true)
                }
              }}
              title="Extensions (GitLens, Docker, Themes, Live Server)"
              className={`p-2 rounded relative ${
                activeActivity === 'extensions' && showLeftSidebar ? 'text-white' : 'text-gray-400 hover:text-white'
              }`}
            >
              {activeActivity === 'extensions' && showLeftSidebar && (
                <span
                  className="absolute left-0 top-1.5 bottom-1.5 w-[2px] rounded-r"
                  style={{ backgroundColor: theme.accentColor }}
                />
              )}
              <Blocks className="w-5 h-5" />
            </button>
          </div>

          {/* Bottom Settings Icon + Update Indicator Badge (VS Code style) */}
          <button
            onClick={() => {
              if (updateState.status === 'available' || updateState.status === 'ready') {
                setShowUpdateToast((s) => !s)
              } else {
                setIsSettingsOpen(true)
              }
            }}
            title={
              updateState.status === 'ready'
                ? `Restart to Update (v${updateState.latestVersion})`
                : updateState.status === 'available'
                ? `Update Available (v${updateState.latestVersion})`
                : 'Settings'
            }
            className="p-2 text-zinc-400 hover:text-zinc-100 relative transition-colors"
          >
            <Settings className="w-[18px] h-[18px]" strokeWidth={1.65} />
            {(updateState.status === 'available' || updateState.status === 'ready') && (
              <span className="absolute bottom-1 right-1 min-w-[14px] h-[14px] px-1 flex items-center justify-center rounded-full text-[9px] font-semibold bg-[#4c8bf5] text-white">
                1
              </span>
            )}
          </button>
          </div>
        )}

        {/* Resizable Panel Layout: Curved-Edge Panels */}
        <div className="flex-1 flex overflow-hidden">
          <Group
            orientation="horizontal"
            className={sidebarPosition === 'right' ? 'flex-row-reverse' : ''}
          >
            {/* 1. Primary Sidebar Pane: Explorer, Search, GitLens, Docker, or Extensions */}
            {showLeftSidebar && !zenMode && (
              <>
                <Panel
                  defaultSize="22%"
                  minSize="14%"
                  maxSize="40%"
                  className="flex flex-col overflow-hidden rounded-xl border"
                  style={{ borderColor: theme.borderColor }}
                >
                  <div
                    className="h-full flex flex-col shrink-0 select-none overflow-hidden"
                    style={{ backgroundColor: theme.sideBarBg }}
                  >
                    {activeActivity === 'files' && (
                      <div className="flex flex-col h-full w-full overflow-hidden">
                        {/* Explorer Header */}
                        <div
                          className="flex items-center justify-between px-3 py-1.5 border-b text-xs font-medium text-zinc-400 shrink-0"
                          style={{ borderColor: theme.borderColor }}
                        >
                          <span className="uppercase tracking-wider text-[10px]">Explorer</span>
                          <div className="flex items-center space-x-0.5">
                            {projectPath && (
                              <>
                                <button
                                  onClick={() => handleTriggerNewItem(projectPath, 'file')}
                                  title="New File"
                                  className="p-1 hover:bg-white/[0.08] rounded text-zinc-400 hover:text-zinc-100 transition-colors"
                                >
                                  <FilePlus className="w-3.5 h-3.5" strokeWidth={1.65} />
                                </button>
                                <button
                                  onClick={() => handleTriggerNewItem(projectPath, 'folder')}
                                  title="New Folder"
                                  className="p-1 hover:bg-white/[0.08] rounded text-zinc-400 hover:text-zinc-100 transition-colors"
                                >
                                  <FolderPlus className="w-3.5 h-3.5" strokeWidth={1.65} />
                                </button>
                              </>
                            )}
                            <button
                              onClick={handleOpenFolder}
                              title="Open Local Folder"
                              className="p-1 hover:bg-white/[0.08] rounded text-zinc-400 hover:text-zinc-100 transition-colors"
                            >
                              <FolderOpen className="w-3.5 h-3.5" strokeWidth={1.65} />
                            </button>
                          </div>
                        </div>

                        {/* Explorer Body: Authentic VS Code "No Folder Opened" Empty State vs Workspace Tree */}
                        {!projectPath ? (
                          <div className="flex-1 overflow-y-auto p-4 space-y-4">
                            <div className="space-y-2.5">
                              <p className="text-[12px] text-zinc-400 leading-relaxed">
                                You have not yet opened a folder.
                              </p>
                              <button
                                onClick={handleOpenFolder}
                                className="w-full py-1.5 px-3 rounded-md bg-[#0078d4] hover:bg-[#1084d8] text-white text-[12px] font-medium transition-colors"
                              >
                                Open Folder
                              </button>
                              <button
                                onClick={() => handleTriggerNewItem(null, 'folder')}
                                className="w-full py-1.5 px-3 rounded-md bg-white/[0.06] hover:bg-white/[0.11] border border-white/[0.08] text-zinc-200 text-[12px] font-medium transition-colors"
                              >
                                New Folder
                              </button>
                            </div>

                            {recentFolders.length > 0 && (
                              <div className="pt-2 border-t border-white/[0.06] space-y-1.5">
                                <div className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">
                                  Recent Folders
                                </div>
                                {recentFolders.slice(0, 5).map((folder) => (
                                  <button
                                    key={folder}
                                    onClick={() => handleOpenFolderPath(folder)}
                                    className="w-full text-left px-2 py-1 rounded-md hover:bg-white/[0.06] transition-colors group"
                                    title={folder}
                                  >
                                    <div className="text-[12px] text-sky-400 group-hover:text-sky-300 truncate font-medium">
                                      {folder.split('/').pop() || folder}
                                    </div>
                                    <div className="text-[10px] text-zinc-500 truncate">{folder}</div>
                                  </button>
                                ))}
                              </div>
                            )}
                          </div>
                        ) : (
                        <div className="flex-1 overflow-hidden flex flex-col">
                          <Group orientation="vertical">
                            <Panel
                              defaultSize={showExplorerGraph ? '52%' : '100%'}
                              minSize="20%"
                              className="flex flex-col overflow-hidden"
                            >
                              <div className="flex-1 overflow-y-auto">
                                {/* Open Editors Section */}
                                <button
                                  onClick={() => setShowOpenEditors(!showOpenEditors)}
                                  className="w-full flex items-center space-x-1 px-2 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-gray-300 hover:bg-white/[0.04] border-b border-white/[0.04]"
                                >
                                  {showOpenEditors ? (
                                    <ChevronDown className="w-3 h-3 text-gray-400" />
                                  ) : (
                                    <ChevronRight className="w-3 h-3 text-gray-400" />
                                  )}
                                  <span>Open Editors</span>
                                  {openTabs.length > 0 && (
                                    <span className="ml-auto text-[10px] text-gray-500">
                                      {openTabs.length}
                                    </span>
                                  )}
                                </button>

                                {showOpenEditors && (
                                  <div className="py-0.5 border-b border-white/[0.04]">
                                    {openTabs.length === 0 ? (
                                      <div className="px-5 py-1 text-[11px] text-gray-500">
                                        No open editors
                                      </div>
                                    ) : (
                                      openTabs.map((t) => (
                                        <div
                                          key={t}
                                          onClick={() => setActiveFilePath(t)}
                                          className={`group flex items-center justify-between px-4 py-0.5 text-[11.5px] cursor-pointer ${
                                            activeFilePath === t
                                              ? 'bg-white/15 text-white'
                                              : 'text-gray-300 hover:bg-white/[0.06]'
                                          }`}
                                        >
                                          <span className="truncate">{t.split('/').pop()}</span>
                                          <button
                                            onClick={(e) => handleCloseTab(t, e)}
                                            className="opacity-0 group-hover:opacity-100 hover:text-red-400 p-0.5"
                                          >
                                            <X className="w-3 h-3" />
                                          </button>
                                        </div>
                                      ))
                                    )}
                                  </div>
                                )}

                                {/* Workspace Root Header */}
                                <div className="flex items-center space-x-1 px-2 py-1 text-[10.5px] font-semibold uppercase tracking-wider text-gray-200 bg-white/[0.02]">
                                  <ChevronDown className="w-3 h-3 text-gray-400" />
                                  <span className="truncate">
                                    {projectPath ? projectPath.split('/').pop() : 'Workspace'}
                                  </span>
                                </div>

                                <div className="py-1">
                                  <FileTree
                                    files={fileTree}
                                    projectPath={projectPath}
                                    gitChanges={gitStatus.changes}
                                    activeFilePath={activeFilePath}
                                    onSelectFile={handleSelectFile}
                                    onCreateFile={(parent) => handleTriggerNewItem(parent, 'file')}
                                    onCreateFolder={(parent) => handleTriggerNewItem(parent, 'folder')}
                                    onDeleteFile={handleDeleteFile}
                                  />
                                </div>
                              </div>
                            </Panel>

                            {showExplorerGraph && (
                              <>
                                <Separator className="h-[3px] bg-white/[0.06] hover:bg-indigo-500/50 transition-colors cursor-row-resize select-none" />
                                <Panel defaultSize="48%" minSize="22%" className="flex flex-col overflow-hidden">
                                  <button
                                    onClick={() => setShowExplorerGraph(false)}
                                    className="w-full flex items-center justify-between px-2 py-1 text-[10px] font-medium uppercase tracking-wider text-zinc-400 bg-white/[0.02] hover:bg-white/[0.05] border-b border-white/[0.06] shrink-0"
                                  >
                                    <span className="flex items-center space-x-1">
                                      <ChevronDown className="w-3 h-3 text-zinc-500" />
                                      <span>Commit History</span>
                                    </span>
                                  </button>
                                  <div className="flex-1 overflow-hidden">
                                    <CommitGraphView
                                      projectPath={projectPath}
                                      gitStatus={gitStatus}
                                      onRefresh={refreshFiles}
                                      onSelectFile={handleSelectFile}
                                      onPush={handleGitPush}
                                      onOpenSourceControl={() => setActiveActivity('git')}
                                      compact
                                    />
                                  </div>
                                </Panel>
                              </>
                            )}
                          </Group>

                          {!showExplorerGraph && (
                            <button
                              onClick={() => setShowExplorerGraph(true)}
                              className="w-full flex items-center space-x-1 px-2 py-1.5 text-[10px] font-medium uppercase tracking-wider text-zinc-400 bg-white/[0.02] hover:bg-white/[0.05] border-t border-white/[0.06] shrink-0"
                            >
                              <ChevronRight className="w-3 h-3 text-zinc-500" />
                              <span>Commit History</span>
                            </button>
                          )}
                          <OutlineTimelinePanel
                            projectPath={projectPath}
                            activeFilePath={activeFilePath}
                            activeFileContent={activeFilePath ? fileContents[activeFilePath] || '' : ''}
                            onJumpToLine={(line) => {
                              if (editorRef.current) {
                                editorRef.current.revealPositionInCenter({ lineNumber: line, column: 1 })
                                editorRef.current.setPosition({ lineNumber: line, column: 1 })
                                editorRef.current.focus()
                              }
                            }}
                          />
                        </div>
                        )}
                      </div>
                    )}

                    {activeActivity === 'search' && (
                      <SearchPanel
                        projectPath={projectPath}
                        focusSignal={searchFocusSignal}
                        onOpenFolder={handleOpenFolder}
                        onJumpToMatch={async (filePath, line, column) => {
                          pendingJumpRef.current = { filePath, line, column }
                          await handleSelectFile(filePath)
                          setTimeout(() => {
                            if (editorRef.current && pendingJumpRef.current?.filePath === filePath) {
                              editorRef.current.revealPositionInCenter({ lineNumber: line, column })
                              editorRef.current.setPosition({ lineNumber: line, column })
                              editorRef.current.focus()
                              pendingJumpRef.current = null
                            }
                          }, 80)
                        }}
                        onFilesReplaced={async (replacedPaths) => {
                          if (!window.electronAPI) return
                          const updates: Record<string, string> = {}
                          for (const fp of replacedPaths) {
                            if (openTabs.includes(fp)) {
                              updates[fp] = await window.electronAPI.readFile(fp)
                            }
                          }
                          if (Object.keys(updates).length > 0) {
                            setFileContents((prev) => ({ ...prev, ...updates }))
                          }
                          refreshFiles()
                        }}
                      />
                    )}

                    {activeActivity === 'git' && (
                      <div className="flex-1 overflow-hidden flex flex-col">
                        <GitLensPanel
                          projectPath={projectPath}
                          gitStatus={gitStatus}
                          onRefresh={refreshFiles}
                          onSelectFile={handleSelectFile}
                          onPush={handleGitPush}
                          onOpenFullGraph={() => {
                            setShowGitGraphTab(true)
                            setActiveEditorView('gitgraph')
                          }}
                        />
                      </div>
                    )}

                    {activeActivity === 'debug' && (
                      <DebugPanel
                        projectPath={projectPath}
                        onRunCommandInTerminal={(cmd) => {
                          setShowTerminal(true)
                          setActiveBottomTab('terminal')
                          setOutputLogs((prev) => [
                            ...prev.slice(-99),
                            { timestamp: new Date().toLocaleTimeString(), channel: 'Run', message: `Requested: ${cmd}` }
                          ])
                        }}
                      />
                    )}

                    {activeActivity === 'docker' && (
                      <div className="flex-1 overflow-hidden flex flex-col">
                        <DockerPanel />
                      </div>
                    )}

                    {activeActivity === 'extensions' && (
                      <div className="flex-1 overflow-hidden flex flex-col">
                        <ExtensionsPanel
                          key={extRefreshSignal}
                          projectPath={projectPath}
                          onSelectExtension={(ext) => {
                            setSelectedExtension(ext)
                            setActiveEditorView('extension')
                          }}
                          onExtensionsUpdated={() => setExtRefreshSignal((n) => n + 1)}
                        />
                      </div>
                    )}
                  </div>
                </Panel>
                <Separator className="w-[5px] bg-transparent hover:bg-[#0078d4]/60 transition-colors cursor-col-resize select-none" />
              </>
            )}

            {/* 2. Center: Monaco Editor & Bottom Resizable Terminal */}
            <Panel defaultSize={showLeftSidebar && !zenMode ? '52%' : '68%'} minSize="30%" className="flex flex-col overflow-hidden">
              <Group orientation="vertical">
                {/* Monaco Editor Pane with Tabs (Curved Edges) */}
                <Panel
                  defaultSize={showTerminal && !zenMode ? (isBottomMaximized ? '25%' : '70%') : '100%'}
                  minSize="20%"
                  className="flex flex-col overflow-hidden rounded-xl border"
                  style={{ borderColor: theme.borderColor }}
                >
                  {/* Editor Tab Bar */}
                  <div
                    className="h-8 border-b flex items-center justify-between px-1 overflow-x-auto shrink-0"
                    style={{ backgroundColor: theme.tabsBg, borderColor: theme.borderColor }}
                  >
                    <div className="flex items-center">
                      {showWelcomeTab && (
                        <div
                          onClick={() => setActiveEditorView('welcome')}
                          className={`flex items-center space-x-2 px-3 py-1.5 text-[11.5px] cursor-pointer border-r border-white/[0.05] border-t transition-colors ${
                            activeEditorView === 'welcome'
                              ? 'text-zinc-100 font-medium'
                              : 'border-t-transparent text-zinc-500 hover:text-zinc-200'
                          }`}
                          style={{
                            backgroundColor: activeEditorView === 'welcome' ? theme.editorBg : 'transparent',
                            borderTopColor: activeEditorView === 'welcome' ? theme.accentColor : 'transparent'
                          }}
                        >
                          <span>Start</span>
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              setShowWelcomeTab(false)
                              if (activeEditorView === 'welcome') {
                                if (activeFilePath) setActiveEditorView('file')
                                else if (selectedExtension) setActiveEditorView('extension')
                              }
                            }}
                            className="hover:text-red-400 p-0.5"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      )}

                      {showGitGraphTab && (
                        <div
                          onClick={() => setActiveEditorView('gitgraph')}
                          className={`flex items-center space-x-1.5 px-3 py-1 text-xs cursor-pointer border-t-2 rounded-t ${
                            activeEditorView === 'gitgraph'
                              ? 'text-white font-medium'
                              : 'border-transparent text-gray-400 hover:text-gray-200'
                          }`}
                          style={{
                            backgroundColor: activeEditorView === 'gitgraph' ? theme.editorBg : 'transparent',
                            borderTopColor: activeEditorView === 'gitgraph' ? theme.accentColor : 'transparent'
                          }}
                        >
                          <GitBranch className="w-3 h-3 text-sky-400" />
                          <span>Commit Graph</span>
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              setShowGitGraphTab(false)
                              if (activeEditorView === 'gitgraph') {
                                if (activeFilePath) setActiveEditorView('file')
                                else if (showWelcomeTab) setActiveEditorView('welcome')
                              }
                            }}
                            className="hover:text-red-400 p-0.5"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      )}

                      {selectedExtension && (
                        <div
                          onClick={() => setActiveEditorView('extension')}
                          className={`flex items-center space-x-1.5 px-3 py-1 text-xs cursor-pointer border-t-2 rounded-t ${
                            activeEditorView === 'extension'
                              ? 'text-white font-medium'
                              : 'border-transparent text-gray-400 hover:text-gray-200'
                          }`}
                          style={{
                            backgroundColor: activeEditorView === 'extension' ? theme.editorBg : 'transparent',
                            borderTopColor: activeEditorView === 'extension' ? theme.accentColor : 'transparent'
                          }}
                        >
                          <Blocks className="w-3 h-3 text-sky-400" />
                          <span className="max-w-[140px] truncate">Extension: {selectedExtension.name}</span>
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              setSelectedExtension(null)
                              if (activeEditorView === 'extension') {
                                if (activeFilePath) setActiveEditorView('file')
                                else if (showWelcomeTab) setActiveEditorView('welcome')
                              }
                            }}
                            className="hover:text-red-400 p-0.5"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      )}

                      {showSettingsTab && (
                        <div
                          onClick={() => setActiveEditorView('settings')}
                          className={`flex items-center space-x-1.5 px-3 py-1 text-xs cursor-pointer border-t-2 rounded-t ${
                            activeEditorView === 'settings'
                              ? 'text-white font-medium'
                              : 'border-transparent text-gray-400 hover:text-gray-200'
                          }`}
                          style={{
                            backgroundColor: activeEditorView === 'settings' ? theme.editorBg : 'transparent',
                            borderTopColor: activeEditorView === 'settings' ? theme.accentColor : 'transparent'
                          }}
                        >
                          <Settings className="w-3 h-3 text-sky-400" />
                          <span>Settings</span>
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              setShowSettingsTab(false)
                              if (activeEditorView === 'settings') {
                                if (activeFilePath) setActiveEditorView('file')
                                else if (showWelcomeTab) setActiveEditorView('welcome')
                              }
                            }}
                            className="hover:text-red-400 p-0.5"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      )}

                      {showKeybindingsTab && (
                        <div
                          onClick={() => setActiveEditorView('keybindings')}
                          className={`flex items-center space-x-1.5 px-3 py-1 text-xs cursor-pointer border-t-2 rounded-t ${
                            activeEditorView === 'keybindings'
                              ? 'text-white font-medium'
                              : 'border-transparent text-gray-400 hover:text-gray-200'
                          }`}
                          style={{
                            backgroundColor: activeEditorView === 'keybindings' ? theme.editorBg : 'transparent',
                            borderTopColor: activeEditorView === 'keybindings' ? theme.accentColor : 'transparent'
                          }}
                        >
                          <span>Keyboard Shortcuts</span>
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              setShowKeybindingsTab(false)
                              if (activeEditorView === 'keybindings') {
                                if (activeFilePath) setActiveEditorView('file')
                                else if (showWelcomeTab) setActiveEditorView('welcome')
                              }
                            }}
                            className="hover:text-red-400 p-0.5"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      )}

                      {openTabs.map((tabPath) => (
                        <div
                          key={tabPath}
                          onClick={() => {
                            setActiveFilePath(tabPath)
                            setActiveEditorView('file')
                          }}
                          onContextMenu={(e) => {
                            e.preventDefault()
                            setTabCtxMenu({ x: e.clientX, y: e.clientY, tabPath })
                          }}
                          className={`group flex items-center space-x-1.5 px-3 py-1 text-xs cursor-pointer border-t-2 rounded-t ${
                            activeEditorView === 'file' && activeFilePath === tabPath
                              ? 'text-white font-medium'
                              : 'border-transparent text-gray-400 hover:text-gray-200'
                          }`}
                          style={{
                            backgroundColor:
                              activeEditorView === 'file' && activeFilePath === tabPath
                                ? theme.editorBg
                                : 'transparent',
                            borderTopColor:
                              activeEditorView === 'file' && activeFilePath === tabPath
                                ? theme.accentColor
                                : 'transparent'
                          }}
                        >
                          <span>{tabPath.split('/').pop()}</span>
                          {dirtyFiles[tabPath] ? (
                            <button
                              onClick={(e) => handleCloseTab(tabPath, e)}
                              className="p-0.5"
                              title="Unsaved changes (click to close)"
                            >
                              <span className="block w-2 h-2 rounded-full bg-zinc-200 group-hover:hidden" />
                              <X className="w-3 h-3 hidden group-hover:block hover:text-red-400" />
                            </button>
                          ) : (
                            <button
                              onClick={(e) => handleCloseTab(tabPath, e)}
                              className="hover:text-red-400 p-0.5"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>

                    {activeEditorView === 'file' && activeFilePath && (
                      <div className="flex items-center space-x-1 shrink-0">
                        <button
                          onClick={() => setSplitFilePath((prev) => (prev ? null : activeFilePath))}
                          className={`p-1 rounded transition-colors ${
                            splitFilePath
                              ? 'bg-[#0078d4]/30 text-sky-300 border border-[#0078d4]/50'
                              : 'text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.08]'
                          }`}
                          title="Split Editor Right (⌘\)"
                        >
                          <Columns2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={handleSaveActiveFile}
                          className="flex items-center space-x-1 px-2.5 py-0.5 bg-white/10 hover:bg-white/20 text-gray-300 rounded text-xs"
                          title="Save File (Cmd+S)"
                        >
                          {saveSuccess ? (
                            <>
                              <Check className="w-3 h-3 text-emerald-400" />
                              <span className="text-emerald-400">Saved</span>
                            </>
                          ) : (
                            <>
                              <Save className="w-3 h-3" />
                              <span>Save</span>
                            </>
                          )}
                        </button>
                      </div>
                    )}
                  </div>

                  {/* VS Code Breadcrumbs Bar */}
                  {activeEditorView === 'file' && activeFilePath && (
                    <div
                      className="h-6 border-b px-3 flex items-center space-x-1 text-[11px] text-zinc-400 overflow-x-auto no-scrollbar shrink-0 select-none"
                      style={{ backgroundColor: theme.editorBg, borderColor: theme.borderColor }}
                    >
                      {(projectPath && activeFilePath.startsWith(projectPath)
                        ? activeFilePath.slice(projectPath.length).replace(/^\/+/, '')
                        : activeFilePath
                      )
                        .split('/')
                        .filter(Boolean)
                        .map((seg, idx, arr) => (
                          <React.Fragment key={`${seg}-${idx}`}>
                            {idx > 0 && <ChevronRight className="w-3 h-3 text-zinc-600 shrink-0" />}
                            <span
                              className={
                                idx === arr.length - 1
                                  ? 'text-zinc-200 font-medium truncate'
                                  : 'text-zinc-400 hover:text-zinc-200 truncate'
                              }
                            >
                              {seg}
                            </span>
                          </React.Fragment>
                        ))}
                    </div>
                  )}

                  {/* Monaco Editor / Welcome / Extension Detail Canvas */}
                  <div
                    className="flex-1 w-full overflow-hidden transition-colors duration-200"
                    style={{ backgroundColor: theme.editorBg }}
                  >
                    {activeEditorView === 'settings' && showSettingsTab ? (
                      <SettingsEditorTab
                        prefs={editorPrefs}
                        onChangePrefs={(next) => {
                          setEditorPrefs(next)
                          localStorage.setItem('omnidev_editor_prefs', JSON.stringify(next))
                        }}
                        onOpenApiKeysModal={() => setIsSettingsOpen(true)}
                      />
                    ) : activeEditorView === 'keybindings' && showKeybindingsTab ? (
                      <KeybindingsTab />
                    ) : activeEditorView === 'gitgraph' && showGitGraphTab ? (
                      <CommitGraphEditorTab
                        projectPath={projectPath}
                        gitStatus={gitStatus}
                        onSelectFile={handleSelectFile}
                        onPush={handleGitPush}
                      />
                    ) : activeEditorView === 'extension' && selectedExtension ? (
                      <ExtensionDetailView
                        extension={selectedExtension}
                        onInstall={async (ext) => {
                          if (window.electronAPI?.extensionsInstallMarketplace) {
                            await window.electronAPI.extensionsInstallMarketplace(ext)
                            setSelectedExtension({ ...ext, installed: true, enabled: true })
                            setExtRefreshSignal((n) => n + 1)
                          }
                        }}
                        onToggleEnable={async (id, enabled) => {
                          if (window.electronAPI?.extensionsToggle) {
                            await window.electronAPI.extensionsToggle(id, enabled)
                            setSelectedExtension((prev) => (prev ? { ...prev, enabled } : null))
                            setExtRefreshSignal((n) => n + 1)
                          }
                        }}
                        onUninstall={async (id) => {
                          if (window.electronAPI?.extensionsUninstall) {
                            await window.electronAPI.extensionsUninstall(id)
                            setSelectedExtension((prev) =>
                              prev ? { ...prev, installed: false } : null
                            )
                            setExtRefreshSignal((n) => n + 1)
                          }
                        }}
                        onApplyTheme={(extId) => {
                          const lower = extId.toLowerCase()
                          if (lower.includes('jellyfish')) setSelectedTheme('jellyfish')
                          else if (lower.includes('tokyo')) setSelectedTheme('tokyo-night')
                          else if (lower.includes('material-theme') || lower.includes('one-dark'))
                            setSelectedTheme('one-dark-pro')
                          else if (lower.includes('github')) setSelectedTheme('github-dark')
                          else if (lower.includes('dracula')) setSelectedTheme('dracula')
                        }}
                        onOpenWalkthrough={() => {
                          setShowWelcomeTab(true)
                          setActiveEditorView('welcome')
                        }}
                      />
                    ) : activeEditorView === 'welcome' && showWelcomeTab ? (
                      <WelcomePage
                        recentFolders={recentFolders}
                        showOnStartup={showWelcomeOnStartup}
                        onToggleShowOnStartup={(val) => {
                          setShowWelcomeOnStartup(val)
                          localStorage.setItem('omnidev_show_welcome', String(val))
                        }}
                        onNewFile={() => handleTriggerNewItem(projectPath, 'file')}
                        onNewFolder={() => handleTriggerNewItem(projectPath, 'folder')}
                        onOpenFolder={handleOpenFolder}
                        onOpenAny={handleOpenAny}
                        onOpenFolderPath={handleOpenFolderPath}
                        onRemoveRecentFolder={(target) => {
                          setRecentFolders((prev) => {
                            const next = prev.filter((p) => p !== target)
                            localStorage.setItem('omnidev_recent_folders', JSON.stringify(next))
                            return next
                          })
                        }}
                        onCloneRepository={handleCloneRepository}
                        onConnectTo={() => {
                          setShowTerminal(true)
                          setActiveActivity('docker')
                          setShowLeftSidebar(true)
                        }}
                        onOpenAgentsWindow={() => {
                          setShowRightPane(true)
                          setRightTab('web_ai')
                        }}
                        onWalkthroughAction={handleWalkthroughAction}
                        themeName={theme.name}
                      />
                    ) : activeFilePath ? (
                      splitFilePath ? (
                        <Group orientation="horizontal" className="h-full w-full">
                          <Panel defaultSize="50%" minSize="25%" className="h-full overflow-hidden">
                            <Editor
                              height="100%"
                              path={activeFilePath}
                              value={fileContents[activeFilePath] || ''}
                              onChange={(value) => {
                                setFileContents((prev) => ({ ...prev, [activeFilePath]: value || '' }))
                              }}
                              theme={selectedTheme}
                              onValidate={(markers) => handleEditorValidate(activeFilePath, markers)}
                              beforeMount={(m) => {
                                registerAllThemes(m)
                                applyMonacoTheme(m, selectedTheme)
                              }}
                              onMount={(editor) => {
                                editorRef.current = editor
                                editor.onDidChangeCursorPosition((ev) => {
                                  setCursorPos({ line: ev.position.lineNumber, column: ev.position.column })
                                })
                                if (pendingJumpRef.current && pendingJumpRef.current.filePath === activeFilePath) {
                                  const { line, column } = pendingJumpRef.current
                                  editor.revealPositionInCenter({ lineNumber: line, column })
                                  editor.setPosition({ lineNumber: line, column })
                                  editor.focus()
                                  pendingJumpRef.current = null
                                }
                              }}
                              options={{
                                fontFamily: 'Menlo, Monaco, "Courier New", monospace',
                                fontSize: 13,
                                automaticLayout: true,
                                minimap: { enabled: true },
                                scrollBeyondLastLine: false,
                                padding: { top: 8 }
                              }}
                            />
                          </Panel>
                          <Separator className="w-[3px] bg-white/[0.06] hover:bg-[#0078d4]/60 transition-colors cursor-col-resize select-none" />
                          <Panel defaultSize="50%" minSize="25%" className="h-full flex flex-col overflow-hidden">
                            <div
                              className="h-7 border-b px-2.5 flex items-center justify-between text-[11px] shrink-0"
                              style={{ backgroundColor: theme.tabsBg, borderColor: theme.borderColor }}
                            >
                              <div className="flex items-center space-x-2 min-w-0">
                                <span className="text-zinc-200 font-medium truncate">
                                  {splitFilePath.split('/').pop()}
                                </span>
                                {openTabs.length > 1 && (
                                  <select
                                    value={splitFilePath}
                                    onChange={(e) => setSplitFilePath(e.target.value)}
                                    className="bg-black/30 border border-white/[0.08] rounded px-1.5 py-0.5 text-[10.5px] text-zinc-300 outline-none max-w-[140px]"
                                    title="Switch split editor file"
                                  >
                                    {openTabs.map((t) => (
                                      <option key={t} value={t} className="bg-[#181818] text-zinc-200">
                                        {t.split('/').pop()}
                                      </option>
                                    ))}
                                  </select>
                                )}
                              </div>
                              <button
                                onClick={() => setSplitFilePath(null)}
                                title="Close Split Editor"
                                className="p-0.5 rounded text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.08]"
                              >
                                <X className="w-3.5 h-3.5" />
                              </button>
                            </div>
                            <div className="flex-1 overflow-hidden">
                              <Editor
                                height="100%"
                                path={`split://${splitFilePath}`}
                                value={fileContents[splitFilePath] || ''}
                                onChange={(value) => {
                                  setFileContents((prev) => ({ ...prev, [splitFilePath]: value || '' }))
                                }}
                                theme={selectedTheme}
                                beforeMount={(m) => {
                                  registerAllThemes(m)
                                  applyMonacoTheme(m, selectedTheme)
                                }}
                                options={{
                                  fontFamily: 'Menlo, Monaco, "Courier New", monospace',
                                  fontSize: 13,
                                  automaticLayout: true,
                                  minimap: { enabled: false },
                                  scrollBeyondLastLine: false,
                                  padding: { top: 8 }
                                }}
                              />
                            </div>
                          </Panel>
                        </Group>
                      ) : (
                        <Editor
                          height="100%"
                          path={activeFilePath}
                          value={fileContents[activeFilePath] || ''}
                            onChange={(value) => {
                              setFileContents((prev) => ({ ...prev, [activeFilePath]: value || '' }))
                              setDirtyFiles((prev) => ({ ...prev, [activeFilePath]: true }))
                            }}
                            theme={selectedTheme}
                            onValidate={(markers) => handleEditorValidate(activeFilePath, markers)}
                            beforeMount={(m) => {
                              registerAllThemes(m)
                              applyMonacoTheme(m, selectedTheme)
                            }}
                            onMount={(editor) => {
                              editorRef.current = editor
                              editor.onDidChangeCursorPosition((ev) => {
                                setCursorPos({ line: ev.position.lineNumber, column: ev.position.column })
                              })
                              if (pendingJumpRef.current && pendingJumpRef.current.filePath === activeFilePath) {
                                const { line, column } = pendingJumpRef.current
                                editor.revealPositionInCenter({ lineNumber: line, column })
                                editor.setPosition({ lineNumber: line, column })
                                editor.focus()
                                pendingJumpRef.current = null
                              }
                            }}
                            options={{
                              fontFamily: 'Menlo, Monaco, "Courier New", monospace',
                              fontSize: editorPrefs.fontSize,
                              tabSize: editorPrefs.tabSize,
                              wordWrap: editorPrefs.wordWrap,
                              lineNumbers: editorPrefs.lineNumbers,
                              cursorStyle: editorPrefs.cursorStyle,
                              automaticLayout: true,
                              minimap: { enabled: editorPrefs.minimap },
                              scrollBeyondLastLine: false,
                              padding: { top: 10 }
                            }}
                        />
                      )
                    ) : (
                      <div
                        className="h-full flex flex-col items-center justify-center space-y-3 select-none"
                        style={{ backgroundColor: theme.editorBg }}
                      >
                        <Layers className="w-8 h-8 text-gray-500/70" />
                        <p className="text-xs text-gray-400">Select or create a file in Explorer to start coding</p>
                        <div className="flex items-center space-x-2">
                          <span className="text-[11px] px-2 py-0.5 rounded bg-black/30 text-gray-300 border border-white/10">
                            Theme: {theme.name}
                          </span>
                          <button
                            onClick={() => {
                              setShowWelcomeTab(true)
                              setActiveEditorView('welcome')
                            }}
                            className="text-[11px] px-2.5 py-0.5 rounded bg-[#007acc]/80 hover:bg-[#007acc] text-white"
                          >
                            Open Welcome Page
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                </Panel>

                {/* Bottom Resizable VS Code Panel (Problems / Output / Terminal / Ports) */}
                {showTerminal && !zenMode && (
                  <>
                    <Separator className="h-[5px] bg-transparent hover:bg-[#0078d4]/60 transition-colors cursor-row-resize select-none" />
                    <Panel
                      defaultSize={isBottomMaximized ? '75%' : '30%'}
                      minSize="15%"
                      maxSize="85%"
                      className="flex flex-col overflow-hidden rounded-xl border"
                      style={{ borderColor: theme.borderColor }}
                    >
                      <BottomPanel
                        activeTab={activeBottomTab}
                        onSelectTab={setActiveBottomTab}
                        onClose={() => {
                          setShowTerminal(false)
                          setIsBottomMaximized(false)
                        }}
                        isMaximized={isBottomMaximized}
                        onToggleMaximize={() => setIsBottomMaximized((m) => !m)}
                        bgColor={theme.terminalBg}
                        tabsBg={theme.tabsBg}
                        borderColor={theme.borderColor}
                        accentColor={theme.accentColor}
                        problems={problems}
                        onJumpToProblem={async (filePath, line, column) => {
                          pendingJumpRef.current = { filePath, line, column }
                          await handleSelectFile(filePath)
                          setTimeout(() => {
                            if (editorRef.current && pendingJumpRef.current?.filePath === filePath) {
                              editorRef.current.revealPositionInCenter({ lineNumber: line, column })
                              editorRef.current.setPosition({ lineNumber: line, column })
                              editorRef.current.focus()
                              pendingJumpRef.current = null
                            }
                          }, 80)
                        }}
                        outputLogs={outputLogs}
                        onClearOutput={() => setOutputLogs([])}
                        detectedPorts={detectedPorts}
                        onOpenPortInPreview={(url) => {
                          setDetectedUrl(url)
                          setShowRightPane(true)
                          setRightTab('preview')
                        }}
                      />
                    </Panel>
                  </>
                )}
              </Group>
            </Panel>

            {showRightPane && !zenMode && (
              <>
                <Separator className="w-[5px] bg-transparent hover:bg-[#0078d4]/60 transition-colors cursor-col-resize select-none" />

                {/* 3. Secondary Side Bar: Triple Mode (Web AI Free vs Custom Chat vs Live Preview) */}
                <Panel
                  defaultSize="28%"
                  minSize="20%"
                  maxSize="50%"
                  className="flex flex-col overflow-hidden rounded-xl border"
                  style={{ borderColor: theme.borderColor }}
                >
                  <div
                    className="h-full flex flex-col shrink-0 overflow-hidden"
                    style={{ backgroundColor: theme.sideBarBg }}
                  >
                    {/* Clean Hairline Segmented Mode Switcher */}
                    <div
                      className="h-9 border-b flex items-center justify-between px-2 shrink-0"
                      style={{ backgroundColor: theme.titleBarBg, borderColor: theme.borderColor }}
                    >
                      <div className="flex items-center space-x-0.5 w-full bg-black/25 p-0.5 rounded-md border border-white/[0.06]">
                        <button
                          onClick={() => setRightTab('web_ai')}
                          className={`flex-1 flex items-center justify-center space-x-1.5 px-2 py-1 text-[11px] rounded font-medium transition-colors ${
                            rightTab === 'web_ai'
                              ? 'bg-white/[0.1] text-zinc-100 border border-white/[0.08]'
                              : 'text-zinc-500 hover:text-zinc-200 hover:bg-white/[0.04] border border-transparent'
                          }`}
                          title="Gemini, ChatGPT, Claude Web Workspace"
                        >
                          <Globe className="w-3 h-3" />
                          <span>Web AI</span>
                        </button>

                        <button
                          onClick={() => setRightTab('chat')}
                          className={`flex-1 flex items-center justify-center space-x-1.5 px-2 py-1 text-[11px] rounded font-medium transition-colors ${
                            rightTab === 'chat'
                              ? 'bg-white/[0.1] text-zinc-100 border border-white/[0.08]'
                              : 'text-zinc-500 hover:text-zinc-200 hover:bg-white/[0.04] border border-transparent'
                          }`}
                        >
                          <Code2 className="w-3 h-3" />
                          <span>API Chat</span>
                        </button>

                        <button
                          onClick={() => setRightTab('preview')}
                          className={`flex-1 flex items-center justify-center space-x-1.5 px-2 py-1 text-[11px] rounded font-medium transition-colors ${
                            rightTab === 'preview'
                              ? 'bg-white/[0.1] text-zinc-100 border border-white/[0.08]'
                              : 'text-zinc-500 hover:text-zinc-200 hover:bg-white/[0.04] border border-transparent'
                          }`}
                        >
                          <Eye className="w-3 h-3" />
                          <span>Preview</span>
                        </button>
                      </div>
                    </div>

                    {/* Right Content */}
                    <div className="flex-1 overflow-hidden">
                      {rightTab === 'web_ai' ? (
                        <WebAIPane />
                      ) : rightTab === 'chat' ? (
                        <ChatSidebar
                          activeFilePath={activeFilePath}
                          activeFileContent={activeFilePath ? fileContents[activeFilePath] || '' : ''}
                          projectPath={projectPath}
                          fileTree={fileTree}
                          gitStatus={gitStatus}
                          onApplyCodeToFile={(code) => {
                            if (activeFilePath) {
                              setFileContents((prev) => ({ ...prev, [activeFilePath]: code }))
                            }
                          }}
                          onOpenDiffReview={(proposed) => {
                            setDiffModal({ isOpen: true, proposedContent: proposed })
                          }}
                        />
                      ) : (
                        <LivePreview detectedUrl={detectedUrl} />
                      )}
                    </div>
                  </div>
                </Panel>
              </>
            )}
          </Group>
        </div>
      </div>

      {/* Zen Mode Floating Exit Pill */}
      {zenMode && (
        <button
          onClick={() => setZenMode(false)}
          className="fixed bottom-4 right-4 z-40 px-3 py-1.5 rounded-full bg-[#1e1e1e]/95 border border-white/15 text-xs text-zinc-200 hover:text-white hover:border-[#0078d4] shadow-xl flex items-center space-x-1.5 transition-colors"
        >
          <Maximize2 className="w-3.5 h-3.5 text-sky-400" />
          <span>Exit Zen Mode</span>
        </button>
      )}

      {/* 3. QUIET PRECISION BOTTOM STATUS BAR */}
      {showStatusBar && !zenMode && (
      <div
        className="h-6 border-t flex items-center justify-between px-3 text-[11px] select-none shrink-0 text-zinc-400 tabular-nums"
        style={{ backgroundColor: theme.statusBarBg, borderColor: theme.borderColor }}
      >
        {/* Left Status Bar Items */}
        <div className="flex items-center space-x-3">
          <button
            onClick={() => {
              setShowWelcomeTab(true)
              setActiveEditorView('welcome')
            }}
            className="flex items-center space-x-1.5 pr-2.5 h-6 border-r border-white/[0.06] text-zinc-300 font-medium hover:text-white transition-colors"
            title="Open Start Page & Guides"
          >
            <Code2 className="w-3 h-3 text-zinc-400" />
            <span>OmniDev</span>
          </button>

          <button
            onClick={() => {
              setActiveActivity('git')
              setShowLeftSidebar(true)
            }}
            className="flex items-center space-x-1 hover:text-zinc-200 transition-colors"
            title="Open Source Control"
          >
            <GitBranch className="w-3 h-3 text-zinc-400" />
            <span>{gitStatus.branch}</span>
            {gitStatus.modified > 0 && (
              <span className="text-zinc-500">*{gitStatus.modified}</span>
            )}
          </button>

          <button
            onClick={() => {
              setShowTerminal(true)
              setActiveBottomTab('problems')
            }}
            className="hidden sm:flex items-center space-x-2 text-gray-400 hover:text-zinc-100 transition-colors"
            title="Show Problems"
          >
            <span className={`flex items-center space-x-1 ${problems.some((p) => p.severity === 'error') ? 'text-red-400' : ''}`}>
              <AlertCircle className="w-3 h-3" />
              <span>{problems.filter((p) => p.severity === 'error').length}</span>
            </span>
            <span className={`flex items-center space-x-1 ${problems.some((p) => p.severity === 'warning') ? 'text-amber-400' : ''}`}>
              <AlertTriangle className="w-3 h-3" />
              <span>{problems.filter((p) => p.severity === 'warning').length}</span>
            </span>
          </button>
        </div>

        {/* Right Status Bar Items */}
        <div className="flex items-center space-x-3 text-gray-400">
          {detectedUrl && (
            <button
              onClick={() => {
                setShowRightPane(true)
                setRightTab('preview')
              }}
              className="flex items-center space-x-1 text-emerald-400 hover:text-emerald-300"
              title={`Open ${detectedUrl} in Live Preview`}
            >
              <Radio className="w-3 h-3 animate-pulse" />
              <span>Go Live ({detectedUrl.split(':').pop()})</span>
            </button>
          )}

          {activeEditorView === 'file' && activeFilePath && (
            <>
              <span className="hidden sm:inline text-zinc-300">
                Ln {cursorPos.line}, Col {cursorPos.column}
              </span>
              <span className="hidden lg:inline">Spaces: 2</span>
              <span className="hidden md:inline">UTF-8</span>
              <span className="hidden lg:inline">LF</span>
              <span className="text-gray-300">{getLanguageDisplay(activeFilePath)}</span>
            </>
          )}

          <button
            onClick={() => handleCheckForUpdates(true)}
            className={`flex items-center space-x-1 transition-colors font-mono text-[10.5px] ${
              updateState.status === 'ready' || updateState.status === 'available'
                ? 'text-sky-400 hover:text-sky-300'
                : 'text-zinc-500 hover:text-zinc-200'
            }`}
            title="Check for Updates (VS Code / Antigravity Updater)"
          >
            <RotateCw className={`w-3 h-3 ${updateState.status === 'checking' ? 'animate-spin' : ''}`} />
            <span>
              {updateState.status === 'ready'
                ? `Restart to Update (v${updateState.latestVersion})`
                : updateState.status === 'available'
                ? `Update v${updateState.latestVersion}`
                : updateState.status === 'downloading'
                ? `Updating ${updateState.percent}%`
                : `v${appVersion}`}
            </span>
          </button>

          <button
            onClick={() => setCommandPalette({ isOpen: true, mode: 'commands' })}
            className="flex items-center space-x-1 hover:text-zinc-200 transition-colors"
            title="Open Command Palette (⌘⇧P)"
          >
            <Palette className="w-3 h-3 text-zinc-400" />
            <span>{theme.name}</span>
          </button>
        </div>
      </div>
      )}

      {/* VS CODE / ANTIGRAVITY FLOATING UPDATE NOTIFICATION */}
      {showUpdateToast && (
        <div className="fixed bottom-8 right-3 z-40 w-80 rounded-lg border border-white/10 bg-[#12141a]/95 backdrop-blur-md shadow-2xl p-3 text-xs text-zinc-200 space-y-2.5">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <ArrowDownToLine className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span className="font-medium text-zinc-100">OmniDev Studio Update</span>
            </div>
            <button
              onClick={() => setShowUpdateToast(false)}
              className="text-zinc-500 hover:text-zinc-200 p-0.5 rounded"
              title="Dismiss"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <p className="text-[11.5px] text-zinc-400 leading-snug">
            {updateState.message || `Checking current build v${appVersion}...`}
          </p>

          {(updateState.status === 'downloading' || updateState.status === 'extracting') && (
            <div className="w-full h-1.5 rounded-full bg-white/[0.07] overflow-hidden">
              <div
                className="h-full bg-[#4c8bf5] transition-all duration-200"
                style={{ width: `${updateState.percent}%` }}
              />
            </div>
          )}

          {(updateState.status === 'available' || updateState.status === 'ready' || updateState.status === 'error') && (
            <div className="flex items-center justify-end space-x-2 pt-0.5">
              {updateState.releaseUrl && (
                <button
                  onClick={() => window.open(updateState.releaseUrl, '_blank')}
                  className="px-2.5 py-1 rounded text-[11px] text-zinc-300 hover:text-white bg-white/[0.05] hover:bg-white/[0.09] border border-white/[0.08]"
                >
                  Release Notes
                </button>
              )}
              <button
                onClick={handleDownloadAndApplyUpdate}
                className="px-2.5 py-1 rounded text-[11px] font-medium text-white bg-[#2563eb] hover:bg-[#1d4ed8]"
              >
                {updateState.status === 'ready'
                  ? 'Restart to Update'
                  : updateState.status === 'error'
                  ? 'Retry Update'
                  : updateState.canSelfUpdate
                  ? 'Download & Update'
                  : 'Download Update'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Modals */}
      <CommandPalette
        isOpen={commandPalette.isOpen}
        initialMode={commandPalette.mode}
        onClose={() => setCommandPalette({ ...commandPalette, isOpen: false })}
        fileTree={fileTree}
        openTabs={openTabs}
        activeFilePath={activeFilePath}
        activeFileContent={activeFilePath ? fileContents[activeFilePath] || '' : ''}
        projectPath={projectPath}
        recentFolders={recentFolders}
        themes={POPULAR_THEMES}
        currentThemeId={selectedTheme}
        sidebarPosition={sidebarPosition}
        zenMode={zenMode}
        onSelectFile={handleSelectFile}
        onOpenFolder={handleOpenFolder}
        onOpenFolderPath={handleOpenFolderPath}
        onNewFile={() => handleTriggerNewItem(projectPath, 'file')}
        onNewFolder={() => handleTriggerNewItem(projectPath, 'folder')}
        onGoToLine={(line, column = 1) => {
          if (editorRef.current) {
            editorRef.current.revealPositionInCenter({ lineNumber: line, column })
            editorRef.current.setPosition({ lineNumber: line, column })
            editorRef.current.focus()
          }
        }}
        onSelectTheme={(id) => {
          setSelectedTheme(id)
          if (monaco) applyMonacoTheme(monaco, id)
        }}
        onToggleSidebar={() => setShowLeftSidebar((s) => !s)}
        onToggleSidebarPosition={toggleSidebarPosition}
        onToggleActivityBar={() => setShowActivityBar((v) => !v)}
        onToggleStatusBar={() => setShowStatusBar((v) => !v)}
        onToggleZenMode={() => setZenMode((z) => !z)}
        onToggleSplitEditor={() => {
          if (activeFilePath) setSplitFilePath((prev) => (prev ? null : activeFilePath))
        }}
        onToggleTerminal={() => setShowTerminal((s) => !s)}
        onToggleRightPane={() => setShowRightPane((s) => !s)}
        onOpenWelcome={() => {
          setShowWelcomeTab(true)
          setActiveEditorView('welcome')
        }}
        onSwitchActivity={(act) => {
          setActiveActivity(act)
          setShowLeftSidebar(true)
        }}
        onSwitchRightTab={(tab) => {
          setShowRightPane(true)
          setRightTab(tab)
        }}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onCheckUpdates={() => handleCheckForUpdates(true)}
      />

      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        appVersion={appVersion}
        onCheckUpdates={() => {
          setIsSettingsOpen(false)
          handleCheckForUpdates(true)
        }}
      />

      {/* In-App Modal for Creating Files / Folders */}
      <NewItemModal
        isOpen={newItemModal.isOpen}
        parentPath={newItemModal.parentPath}
        type={newItemModal.type}
        onClose={() => setNewItemModal({ ...newItemModal, isOpen: false })}
        onCreate={handleConfirmCreateItem}
      />

      <InlineEditModal
        isOpen={isInlineEditOpen}
        filePath={activeFilePath}
        fileContent={activeFilePath ? fileContents[activeFilePath] || '' : ''}
        onClose={() => setIsInlineEditOpen(false)}
        onProposedEdit={(proposed) => setDiffModal({ isOpen: true, proposedContent: proposed })}
      />

      {tabCtxMenu && (
        <div
          className="fixed inset-0 z-50"
          onClick={() => setTabCtxMenu(null)}
          onContextMenu={(e) => {
            e.preventDefault()
            setTabCtxMenu(null)
          }}
        >
          <div
            className="fixed w-44 rounded-lg border border-white/[0.12] bg-[#252526] shadow-2xl py-1 text-[11.5px] text-zinc-200 z-50"
            style={{ top: Math.min(tabCtxMenu.y, window.innerHeight - 200), left: Math.min(tabCtxMenu.x, window.innerWidth - 190) }}
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={(e) => {
                handleCloseTab(tabCtxMenu.tabPath, e)
                setTabCtxMenu(null)
              }}
              className="w-full text-left px-3 py-1.5 hover:bg-[#04395e] hover:text-white"
            >
              Close
            </button>
            <button
              onClick={() => {
                setOpenTabs([tabCtxMenu.tabPath])
                setActiveFilePath(tabCtxMenu.tabPath)
                setTabCtxMenu(null)
              }}
              className="w-full text-left px-3 py-1.5 hover:bg-[#04395e] hover:text-white"
            >
              Close Others
            </button>
            <button
              onClick={() => {
                const idx = openTabs.indexOf(tabCtxMenu.tabPath)
                if (idx !== -1) setOpenTabs(openTabs.slice(0, idx + 1))
                setTabCtxMenu(null)
              }}
              className="w-full text-left px-3 py-1.5 hover:bg-[#04395e] hover:text-white"
            >
              Close to the Right
            </button>
            <button
              onClick={() => {
                setOpenTabs([])
                setActiveFilePath(null)
                setSplitFilePath(null)
                setTabCtxMenu(null)
              }}
              className="w-full text-left px-3 py-1.5 hover:bg-[#04395e] hover:text-white"
            >
              Close All
            </button>
            <div className="h-px bg-white/[0.07] my-1" />
            <button
              onClick={() => {
                setSplitFilePath(tabCtxMenu.tabPath)
                setTabCtxMenu(null)
              }}
              className="w-full text-left px-3 py-1.5 hover:bg-[#04395e] hover:text-white"
            >
              Split Right
            </button>
            <button
              onClick={() => {
                navigator.clipboard?.writeText(tabCtxMenu.tabPath)
                setTabCtxMenu(null)
              }}
              className="w-full text-left px-3 py-1.5 hover:bg-[#04395e] hover:text-white"
            >
              Copy Path
            </button>
          </div>
        </div>
      )}

      {activeFilePath && (
        <DiffReviewModal
          isOpen={diffModal.isOpen}
          filePath={activeFilePath}
          originalContent={fileContents[activeFilePath] || ''}
          modifiedContent={diffModal.proposedContent}
          onAccept={async () => {
            if (activeFilePath && window.electronAPI) {
              setFileContents((prev) => ({ ...prev, [activeFilePath]: diffModal.proposedContent }))
              await window.electronAPI.writeFile(activeFilePath, diffModal.proposedContent)
              setDiffModal({ isOpen: false, proposedContent: '' })
              refreshFiles()
            }
          }}
          onReject={() => setDiffModal({ isOpen: false, proposedContent: '' })}
        />
      )}
    </div>
  )
}
