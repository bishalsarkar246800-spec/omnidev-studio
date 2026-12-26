import React, { useState, useEffect, useRef } from 'react'
import { useMonaco } from '@monaco-editor/react'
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
  ArrowLeft,
  ArrowRight,
  FileCode2,
  FileText,
  Pin,
  GitCompare,
  Play,
  Maximize2,
  Wrench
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
import { WalkthroughStep } from './components/WelcomePage'
import { WelcomeTab } from './components/WelcomeTab'
import { ActivityBar, type ActivityBarLocation } from './components/ActivityBar'
import { EditorPane } from './components/EditorPane'
import { StatusBar } from './components/StatusBar'
import { LanguagePickerModal, LANGUAGE_MODES } from './components/LanguagePickerModal'
import { NotificationCenter, type AppNotification } from './components/NotificationCenter'
import { DiffEditorTab } from './components/DiffEditorTab'
import { RestClientTab } from './components/RestClientTab'
import { LiquidGlassTabs } from './components/LiquidGlassTabs'
import { DevToolsTab } from './components/DevToolsTab'
import {
  createCheckpoint,
  appendCheckpoint,
  type AiCheckpoint,
  type FileSnapshot
} from './services/checkpoints'
import { setLocalAutocompleteModel } from './services/aiAutocomplete'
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
  const [openTabs, setOpenTabs] = useState<string[]>(['Untitled-1'])
  const [activeFilePath, setActiveFilePath] = useState<string | null>('Untitled-1')
  const [fileContents, setFileContents] = useState<{ [path: string]: string }>({ 'Untitled-1': '' })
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
  const [sidebarPosition, setSidebarPosition] = useState<'left' | 'right'>(() => {
    const migrated = localStorage.getItem('omnidev_sidebar_pos_v2_right')
    if (!migrated) {
      localStorage.setItem('omnidev_sidebar_pos_v2_right', '1')
      localStorage.setItem('omnidev_sidebar_pos', 'right')
      return 'right'
    }
    return localStorage.getItem('omnidev_sidebar_pos') === 'left' ? 'left' : 'right'
  })
  const [activityBarLocation, setActivityBarLocation] = useState<ActivityBarLocation>(() => {
    const saved = localStorage.getItem('omnidev_activity_bar_location')
    if (saved === 'left' || saved === 'right' || saved === 'top') return saved
    return localStorage.getItem('omnidev_sidebar_pos') === 'left' ? 'left' : 'right'
  })

  const handleChangeActivityBarLocation = (next: ActivityBarLocation) => {
    setActivityBarLocation(next)
    localStorage.setItem('omnidev_activity_bar_location', next)
    if (next === 'left' || next === 'right') {
      setSidebarPosition(next)
      localStorage.setItem('omnidev_sidebar_pos', next)
    }
  }
  const [showActivityBar, setShowActivityBar] = useState(true)
  const [showStatusBar, setShowStatusBar] = useState(true)
  const [isBottomMaximized, setIsBottomMaximized] = useState(false)
  const [zenMode, setZenMode] = useState(false)
  const [showLayoutMenu, setShowLayoutMenu] = useState(false)

  const toggleSidebarPosition = () => {
    setSidebarPosition((prev) => {
      const next = prev === 'left' ? 'right' : 'left'
      localStorage.setItem('omnidev_sidebar_pos', next)
      if (activityBarLocation !== 'top') {
        setActivityBarLocation(next)
        localStorage.setItem('omnidev_activity_bar_location', next)
      }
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
  const [eol, setEol] = useState<'LF' | 'CRLF'>('LF')
  const [autocompleteEnabled, setAutocompleteEnabled] = useState<boolean>(() => {
    const saved = localStorage.getItem('omnidev_autocomplete_enabled')
    return saved === null ? true : saved === 'true'
  })
  const [sandboxEnabled, setSandboxEnabled] = useState<boolean>(() => {
    return localStorage.getItem('omnidev_sandbox_enabled') === 'true'
  })
  const [liveServerActive, setLiveServerActive] = useState(false)
  const [livePreviewReloadNonce, setLivePreviewReloadNonce] = useState(0)
  const [isFullScreen, setIsFullScreen] = useState(false)
  const [leftSidebarSize, setLeftSidebarSize] = useState<number>(() => {
    const saved = parseFloat(localStorage.getItem('omnidev_left_sidebar_size') || '22')
    return Number.isFinite(saved) && saved >= 10 && saved <= 45 ? saved : 22
  })
  const [rightPaneSize, setRightPaneSize] = useState<number>(() => {
    const saved = parseFloat(localStorage.getItem('omnidev_right_pane_size') || '28')
    return Number.isFinite(saved) && saved >= 18 && saved <= 50 ? saved : 28
  })
  const [bottomTerminalSize, setBottomTerminalSize] = useState<number>(() => {
    const saved = parseFloat(localStorage.getItem('omnidev_bottom_terminal_size') || '30')
    return Number.isFinite(saved) && saved >= 15 && saved <= 80 ? saved : 30
  })
  const isMac =
    (window.electronAPI?.platform ||
      (typeof navigator !== 'undefined' && navigator.platform.toLowerCase().includes('mac') ? 'darwin' : 'win32')) ===
    'darwin'

  useEffect(() => {
    document.documentElement.dataset.platform = isMac ? 'darwin' : 'win32'
    const unsubFocus = window.electronAPI?.onWindowFocusChange?.((focused) => {
      document.documentElement.classList.toggle('window-blurred', !focused)
    })
    const unsubFull = window.electronAPI?.onFullScreenChange?.((full) => {
      setIsFullScreen(full)
    })
    return () => {
      unsubFocus?.()
      unsubFull?.()
    }
  }, [isMac])

  const handleToggleIndentation = () => {
    setEditorPrefs((prev) => {
      const next = { ...prev, tabSize: prev.tabSize === 4 ? 2 : 4 }
      localStorage.setItem('omnidev_editor_prefs', JSON.stringify(next))
      return next
    })
  }

  const handleFormatActiveDocument = () => {
    if (editorRef.current) {
      editorRef.current.getAction?.('editor.action.formatDocument')?.run()
      editorRef.current.focus?.()
    }
  }
  const [activeEditorView, setActiveEditorView] = useState<'file' | 'welcome' | 'extension' | 'gitgraph' | 'settings' | 'keybindings' | 'diff' | 'rest' | 'devtools'>('file')
  const [showRestTab, setShowRestTab] = useState(false)
  const [showDevToolsTab, setShowDevToolsTab] = useState(false)
  const [localModels, setLocalModels] = useState<
    Array<{ provider: 'ollama' | 'lmstudio' | 'mlx'; model: string; endpoint: string }>
  >([])
  const [ramMB, setRamMB] = useState<number | null>(null)
  const [checkpoints, setCheckpoints] = useState<AiCheckpoint[]>([])
  const [terminalCommand, setTerminalCommand] = useState<{ id: number; cmd: string } | null>(null)

  const refreshLocalModels = async () => {
    if (!window.electronAPI?.detectLocalModels) return
    try {
      const detected = await window.electronAPI.detectLocalModels()
      setLocalModels(detected || [])
      const firstOllama = (detected || []).find((m) => m.provider === 'ollama')
      setLocalAutocompleteModel(firstOllama ? firstOllama.model : null)
    } catch {}
  }

  useEffect(() => {
    refreshLocalModels()
    const pollMetrics = async () => {
      try {
        const m = await window.electronAPI?.getSystemMetrics?.()
        if (m?.ramMB) setRamMB(m.ramMB)
      } catch {}
    }
    pollMetrics()
    const timer = window.setInterval(pollMetrics, 8000)
    return () => window.clearInterval(timer)
  }, [])

  const runInTerminal = (cmd: string) => {
    setShowTerminal(true)
    setActiveBottomTab('terminal')
    setTerminalCommand({ id: Date.now(), cmd })
  }

  const handleRunActiveFile = () => {
    if (!activeFilePath || !activeFilePath.startsWith('/')) {
      pushNotification('warning', 'Save File First', 'Save this Untitled file to disk (⌘S) before running.')
      return
    }
    const q = JSON.stringify(activeFilePath)
    const lower = activeFilePath.toLowerCase()
    let cmd = ''
    if (lower.endsWith('.py')) cmd = `python3 ${q}`
    else if (lower.endsWith('.js') || lower.endsWith('.mjs')) cmd = `node ${q}`
    else if (lower.endsWith('.ts') || lower.endsWith('.tsx')) cmd = `npx tsx ${q}`
    else if (lower.endsWith('.cpp') || lower.endsWith('.cc')) cmd = `g++ -std=c++17 ${q} -o /tmp/omnidev_run && /tmp/omnidev_run`
    else if (lower.endsWith('.c')) cmd = `gcc ${q} -o /tmp/omnidev_run && /tmp/omnidev_run`
    else if (lower.endsWith('.java')) cmd = `java ${q}`
    else if (lower.endsWith('.go')) cmd = `go run ${q}`
    else if (lower.endsWith('.sh') || lower.endsWith('.zsh')) cmd = `bash ${q}`
    else {
      pushNotification('info', 'Run File', 'Unsupported extension for 1-click Run. Use Terminal directly.')
      return
    }
    runInTerminal(cmd)
  }

  const handleRestoreCheckpoint = async (checkpointId: string) => {
    const target = checkpoints.find((c) => c.id === checkpointId)
    if (!target || !window.electronAPI) return
    for (const snap of target.files) {
      if (snap.previousContent === null) {
        await window.electronAPI.deleteItem(snap.filePath)
        setOpenTabs((prev) => prev.filter((t) => t !== snap.filePath))
      } else {
        if (snap.filePath.startsWith('/')) {
          await window.electronAPI.writeFile(snap.filePath, snap.previousContent)
        }
        setFileContents((prev) => ({ ...prev, [snap.filePath]: snap.previousContent! }))
        setDirtyFiles((prev) => ({ ...prev, [snap.filePath]: false }))
      }
    }
    setCheckpoints((prev) => prev.filter((c) => c.id !== checkpointId))
    refreshFiles()
    pushNotification('success', 'Checkpoint Restored', `Reverted: ${target.label}`)
  }
  const [isLanguagePickerOpen, setIsLanguagePickerOpen] = useState(false)
  const [languageOverrides, setLanguageOverrides] = useState<Record<string, string>>({})
  const [isNotificationCenterOpen, setIsNotificationCenterOpen] = useState(false)
  const [isAccountsOpen, setIsAccountsOpen] = useState(false)
  const [notifications, setNotifications] = useState<AppNotification[]>([
    {
      id: 'welcome-ready',
      type: 'info',
      title: 'OmniDev Studio Ready',
      message: 'VS Code Dark Modern + macOS Glassmorphism workbench initialized.',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    }
  ])
  const [diffEditorTab, setDiffEditorTab] = useState<{
    filePath: string
    original: string
    modified: string
  } | null>(null)
  const [pinnedTabs, setPinnedTabs] = useState<Record<string, boolean>>({})
  const [dragTabPath, setDragTabPath] = useState<string | null>(null)
  const [isDraggingExternalFile, setIsDraggingExternalFile] = useState(false)
  const [terminalAiPrompt, setTerminalAiPrompt] = useState<{ id: number; text: string } | null>(null)

  const pushNotification = (type: AppNotification['type'], title: string, message: string) => {
    setNotifications((prev) => [
      {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        type,
        title,
        message,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      },
      ...prev.slice(0, 29)
    ])
  }

  const handleOpenGitDiff = async (fullPath: string) => {
    if (!projectPath || !window.electronAPI) return
    const [headRes, currentContent] = await Promise.all([
      window.electronAPI.gitGetFileAtHead(projectPath, fullPath),
      window.electronAPI.readFile(fullPath).catch(() => fileContents[fullPath] || '')
    ])
    setDiffEditorTab({
      filePath: fullPath,
      original: headRes?.content || '',
      modified: currentContent
    })
    setActiveEditorView('diff')
  }

  const handleApplyMultipleFiles = async (files: Array<{ filePath: string; content: string }>) => {
    if (!window.electronAPI) return
    const snapshots: FileSnapshot[] = []
    let applied = 0
    for (const item of files) {
      const targetPath = item.filePath.startsWith('/')
        ? item.filePath
        : projectPath
        ? `${projectPath.replace(/\/$/, '')}/${item.filePath.replace(/^\/+/, '')}`
        : null
      if (!targetPath) continue
      let previousContent: string | null = null
      try {
        previousContent = await window.electronAPI.readFile(targetPath)
      } catch {
        previousContent = null
      }
      snapshots.push({ filePath: targetPath, previousContent })
      await window.electronAPI.createFile(targetPath)
      await window.electronAPI.writeFile(targetPath, item.content)
      setFileContents((prev) => ({ ...prev, [targetPath]: item.content }))
      setDirtyFiles((prev) => ({ ...prev, [targetPath]: false }))
      if (!openTabs.includes(targetPath)) {
        setOpenTabs((prev) => [...prev, targetPath])
      }
      applied += 1
    }
    if (applied > 0) {
      setCheckpoints((prev) =>
        appendCheckpoint(
          prev,
          createCheckpoint(`Composer (${applied} files)`, 'local-agent', snapshots)
        )
      )
      refreshFiles()
      pushNotification('success', 'Composer Applied', `Applied edits to ${applied} file${applied > 1 ? 's' : ''} (Checkpoint saved).`)
    }
  }

  const handleOpenUntitledFile = () => {
    let idx = 1
    while (openTabs.includes(`Untitled-${idx}`)) idx += 1
    const name = `Untitled-${idx}`
    setOpenTabs((prev) => [...prev, name])
    setFileContents((prev) => ({ ...prev, [name]: '' }))
    setActiveFilePath(name)
    setActiveEditorView('file')
  }

  const handleNavigateTabs = (dir: -1 | 1) => {
    if (openTabs.length === 0) return
    const currentIdx = activeFilePath ? openTabs.indexOf(activeFilePath) : -1
    const nextIdx =
      currentIdx === -1
        ? 0
        : (currentIdx + dir + openTabs.length) % openTabs.length
    setActiveFilePath(openTabs[nextIdx])
    setActiveEditorView('file')
  }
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

    // Native Save As Dialog for Untitled-* buffers
    if (!activeFilePath.startsWith('/')) {
      const langId = languageOverrides[activeFilePath]
      const extHint = LANGUAGE_MODES.find((l) => l.id === langId)?.extensions[0] || '.txt'
      const defaultName = activeFilePath.includes('.') ? activeFilePath : `${activeFilePath}${extHint}`
      const res = await window.electronAPI.saveAsDialog(defaultName, content, projectPath)
      if (!res || res.canceled || !res.filePath) return

      const savedPath = res.filePath
      setOpenTabs((prev) => prev.map((t) => (t === activeFilePath ? savedPath : t)))
      setFileContents((prev) => {
        const next = { ...prev, [savedPath]: content }
        delete next[activeFilePath]
        return next
      })
      setDirtyFiles((prev) => ({ ...prev, [savedPath]: false }))
      setActiveFilePath(savedPath)
      setSaveSuccess(true)
      setTimeout(() => setSaveSuccess(false), 2000)
      pushNotification('success', 'File Saved', savedPath.split('/').pop() || savedPath)
      refreshFiles()
      return
    }

    await window.electronAPI.writeFile(activeFilePath, content)
    setDirtyFiles((prev) => ({ ...prev, [activeFilePath]: false }))
    setSaveSuccess(true)
    setTimeout(() => setSaveSuccess(false), 2000)
    pushNotification('success', 'File Saved', activeFilePath.split('/').pop() || activeFilePath)
    refreshFiles()
    if (liveServerActive) {
      setLivePreviewReloadNonce((n) => n + 1)
    }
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
    if (updateState.directZipUrl) {
      const res = await api.startUpdate(updateState.directZipUrl, updateState.latestVersion)
      if (!res.ok) {
        setUpdateState((prev) => ({ ...prev, status: 'error', message: res.message }))
        setShowUpdateToast(true)
      }
      return
    }
    setUpdateState((prev) => ({
      ...prev,
      status: 'error',
      message: 'No in-app update archive found for this release.'
    }))
    setShowUpdateToast(true)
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

  const isGlassTheme = theme.id === 'vscode-dark-modern'

  const renderUnifiedActivityBar = (loc: ActivityBarLocation) => (
    <ActivityBar
      theme={theme}
      location={loc}
      activeActivity={activeActivity}
      showLeftSidebar={showLeftSidebar}
      aiAgentsActive={showRightPane && (rightTab === 'chat' || rightTab === 'web_ai')}
      gitModifiedCount={gitStatus.modified}
      updateBadgeAvailable={updateState.status === 'available' || updateState.status === 'ready'}
      updateTitle={
        updateState.status === 'ready'
          ? `Restart to Update (v${updateState.latestVersion})`
          : updateState.status === 'available'
          ? `Update Available (v${updateState.latestVersion})`
          : 'Settings'
      }
      onSelectActivity={(tab) => {
        if (activeActivity === tab) setShowLeftSidebar(!showLeftSidebar)
        else {
          setActiveActivity(tab)
          setShowLeftSidebar(true)
        }
      }}
      onToggleAiAgents={() => {
        if (showRightPane && (rightTab === 'chat' || rightTab === 'web_ai')) {
          setShowRightPane(false)
        } else {
          setShowRightPane(true)
          setRightTab('chat')
        }
      }}
      onChangeLocation={handleChangeActivityBarLocation}
      onClickAccounts={() => setIsAccountsOpen((v) => !v)}
      onClickSettings={() => {
        if (updateState.status === 'available' || updateState.status === 'ready') {
          setShowUpdateToast((s) => !s)
        } else {
          setIsSettingsOpen(true)
        }
      }}
    />
  )

  return (
    <div
      className="flex flex-col h-screen w-screen overflow-hidden font-sans select-none text-[#cccccc] relative"
      style={{ backgroundColor: isGlassTheme ? 'rgba(24, 24, 24, 0.72)' : theme.editorBg }}
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes('Files')) {
          e.preventDefault()
          setIsDraggingExternalFile(true)
        }
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setIsDraggingExternalFile(false)
      }}
      onDrop={async (e) => {
        if (!e.dataTransfer.files || e.dataTransfer.files.length === 0) return
        e.preventDefault()
        setIsDraggingExternalFile(false)
        for (const f of Array.from(e.dataTransfer.files)) {
          const droppedPath = (f as any).path as string | undefined
          if (!droppedPath) continue
          try {
            const content = await window.electronAPI?.readFile(droppedPath)
            if (typeof content === 'string') {
              await handleSelectFile(droppedPath)
              pushNotification('info', 'File Opened', droppedPath.split('/').pop() || droppedPath)
            }
          } catch {
            // Likely a dropped folder
            await handleOpenFolderPath(droppedPath)
            pushNotification('info', 'Folder Opened', droppedPath.split('/').pop() || droppedPath)
          }
        }
      }}
    >
      {isDraggingExternalFile && (
        <div className="fixed inset-0 z-50 bg-[#0078d4]/15 backdrop-blur-sm border-2 border-dashed border-[#0078d4] flex items-center justify-center pointer-events-none">
          <div className="glass-popover px-6 py-4 text-[14px] font-medium text-white">
            Drop files or folders to open in OmniDev Studio
          </div>
        </div>
      )}
      {/* 1. PIXEL-MATCHED VS CODE TITLE BAR (35px, Full-Screen Aware) */}
      <div
        className={`${isGlassTheme ? 'glass-chrome' : ''} h-[35px] border-b flex items-center justify-between px-3 select-none shrink-0 app-drag`}
        style={{
          backgroundColor: isGlassTheme ? undefined : theme.titleBarBg,
          borderColor: isGlassTheme ? 'rgba(255, 255, 255, 0.08)' : theme.borderColor
        }}
      >
        {/* Left: macOS traffic-light clearance (auto-collapses in Full Screen) */}
        <div
          className={`flex items-center space-x-1 app-no-drag shrink-0 transition-all duration-200 ${
            isMac ? (isFullScreen ? 'ml-1 w-8' : 'ml-16 w-20') : 'ml-0 w-20'
          }`}
        />

        {/* Center: Navigation Arrows + Original VS Code Command Center (38% width) */}
        <div className="app-no-drag flex items-center space-x-1.5 w-[38%] min-w-[260px] max-w-[540px] mx-2">
          <button
            onClick={() => handleNavigateTabs(-1)}
            className="p-1 rounded-[6px] text-[#858585] hover:text-[#cccccc] hover:bg-white/[0.08] transition-colors duration-150 shrink-0"
            title="Go Back"
          >
            <ArrowLeft className="w-3.5 h-3.5" strokeWidth={1.6} />
          </button>
          <button
            onClick={() => handleNavigateTabs(1)}
            className="p-1 rounded-[6px] text-[#858585] hover:text-[#cccccc] hover:bg-white/[0.08] transition-colors duration-150 shrink-0"
            title="Go Forward"
          >
            <ArrowRight className="w-3.5 h-3.5" strokeWidth={1.6} />
          </button>
          <button
            onClick={() => setCommandPalette({ isOpen: true, mode: 'files' })}
            className="flex-1 h-[26px] flex items-center justify-between px-3.5 rounded-full bg-[#242424]/90 hover:bg-[#2a2a2a] border border-white/[0.1] hover:border-white/[0.16] text-[12px] text-[#cccccc] transition-all duration-150 group"
            title={isMac ? 'Search files or run commands (⌘P)' : 'Search files or run commands (Ctrl+P)'}
          >
            <div className="flex items-center space-x-2 min-w-0">
              <Search className="w-3.5 h-3.5 text-[#858585] group-hover:text-[#cccccc] shrink-0" />
              <span className="truncate text-[#cccccc]">
                {projectPath ? projectPath.split('/').pop() : 'Search'}
              </span>
            </div>
            <span className="text-[10px] font-mono text-[#858585] shrink-0">
              {isMac ? '⌘P' : 'Ctrl+P'}
            </span>
          </button>
          <button
            onClick={() => {
              setShowRightPane(true)
              setRightTab('chat')
            }}
            className="h-[25px] px-2 rounded-[8px] bg-[#242424]/90 hover:bg-[#2a2a2a] border border-white/[0.1] text-[#858585] hover:text-[#cccccc] transition-colors duration-150 shrink-0 flex items-center"
            title="Open AI Agent Chat"
          >
            <Code2 className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Right: Update Pill (when available) + Crisp VS Code Layout Controls */}
        <div className="flex items-center space-x-1 app-no-drag shrink-0">
          {(updateState.status === 'available' ||
            updateState.status === 'downloading' ||
            updateState.status === 'extracting' ||
            updateState.status === 'ready') && (
            <button
              onClick={handleDownloadAndApplyUpdate}
              disabled={updateState.status === 'downloading' || updateState.status === 'extracting'}
              className={`flex items-center space-x-1.5 px-2.5 py-0.5 mr-1 rounded-[5px] text-[11px] font-medium border transition-colors ${
                updateState.status === 'ready'
                  ? 'bg-emerald-600/90 hover:bg-emerald-500 text-white border-emerald-400/30'
                  : 'bg-[#0078d4] hover:bg-[#1084d8] text-white border-sky-400/30'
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

          <div className="flex items-center space-x-1">
          <button
            onClick={() => setShowLeftSidebar(!showLeftSidebar)}
            className={`p-1.5 rounded-[5px] transition-colors ${
              showLeftSidebar ? 'text-zinc-200 hover:bg-white/[0.08]' : 'text-zinc-500 hover:text-zinc-200 hover:bg-white/[0.06]'
            }`}
            title="Toggle Primary Side Bar (⌘B)"
          >
            {showLeftSidebar ? <PanelLeftClose className="w-3.5 h-3.5" /> : <PanelLeft className="w-3.5 h-3.5" />}
          </button>
          <button
            onClick={() => setShowTerminal(!showTerminal)}
            className={`p-1.5 rounded-[5px] transition-colors ${
              showTerminal ? 'text-zinc-200 hover:bg-white/[0.08]' : 'text-zinc-500 hover:text-zinc-200 hover:bg-white/[0.06]'
            }`}
            title="Toggle Panel (⌘J)"
          >
            <TerminalIcon className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setShowRightPane(!showRightPane)}
            className={`p-1.5 rounded-[5px] transition-colors ${
              showRightPane ? 'text-zinc-200 hover:bg-white/[0.08]' : 'text-zinc-500 hover:text-zinc-200 hover:bg-white/[0.06]'
            }`}
            title="Toggle Secondary Side Bar (⌥⌘B)"
          >
            {showRightPane ? <PanelRightClose className="w-3.5 h-3.5" /> : <PanelRight className="w-3.5 h-3.5" />}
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
                className="absolute right-0 mt-1.5 w-64 glass-popover p-1.5 z-50 text-xs text-zinc-200 space-y-0.5"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="px-2.5 py-1 text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">
                  Activity Bar Position
                </div>
                <div className="grid grid-cols-3 gap-1 px-1.5 pb-1">
                  {(['left', 'right', 'top'] as const).map((pos) => (
                    <button
                      key={pos}
                      onClick={() => {
                        handleChangeActivityBarLocation(pos)
                        setShowLayoutMenu(false)
                      }}
                      className={`py-1 rounded-[6px] text-[11px] font-medium capitalize transition-colors duration-150 ${
                        activityBarLocation === pos
                          ? 'bg-[#0078d4] text-white'
                          : 'bg-white/[0.05] text-zinc-300 hover:bg-white/[0.1]'
                      }`}
                    >
                      {pos}
                    </button>
                  ))}
                </div>
                <div className="h-px bg-white/[0.08] my-1" />
                <div className="px-2.5 py-1 text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">
                  Customize Layout
                </div>
                <button
                  onClick={() => {
                    toggleSidebarPosition()
                    setShowLayoutMenu(false)
                  }}
                  className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-[6px] hover:bg-white/[0.08] text-left transition-colors"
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

          {!isMac && (
            <div className="flex items-center ml-2 pl-2 border-l border-white/[0.08] space-x-0.5">
              <button
                onClick={() => window.electronAPI?.minimize()}
                className="w-7 h-6 flex items-center justify-center rounded hover:bg-white/[0.08] text-zinc-400 hover:text-white text-xs"
                title="Minimize"
              >
                &#8722;
              </button>
              <button
                onClick={() => window.electronAPI?.maximize()}
                className="w-7 h-6 flex items-center justify-center rounded hover:bg-white/[0.08] text-zinc-400 hover:text-white text-[11px]"
                title="Maximize"
              >
                &#9633;
              </button>
              <button
                onClick={() => window.electronAPI?.close()}
                className="w-7 h-6 flex items-center justify-center rounded hover:bg-red-600 text-zinc-400 hover:text-white text-xs"
                title="Close"
              >
                &#10005;
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Optional Top-Mode Unified Activity Bar (36px) */}
      {showActivityBar && !zenMode && activityBarLocation === 'top' && renderUnifiedActivityBar('top')}

      {/* 2. MAIN WORKSPACE — Seamless Edge-to-Edge VS Code Shell */}
      <div
        className={`flex-1 flex overflow-hidden ${
          activityBarLocation === 'right' || (activityBarLocation === 'top' && sidebarPosition === 'right')
            ? 'flex-row-reverse'
            : 'flex-row'
        }`}
        style={{ backgroundColor: isGlassTheme ? 'transparent' : theme.titleBarBg }}
        onClick={() => showLayoutMenu && setShowLayoutMenu(false)}
      >
        {/* SINGLE UNIFIED VS CODE ACTIVITY BAR (Left or Right) */}
        {showActivityBar && !zenMode && activityBarLocation !== 'top' && renderUnifiedActivityBar(activityBarLocation)}

        {/* Resizable Floating Rounded-Card Bento Workspace */}
        <div className="flex-1 flex overflow-hidden p-1.5">
          <Group
            orientation="horizontal"
            className={sidebarPosition === 'right' ? 'flex-row-reverse' : ''}
          >
            {/* 1. Primary Sidebar Card: Explorer, Search, GitLens, Docker, or Extensions */}
            {showLeftSidebar && !zenMode && (
              <>
                <Panel
                  id="left-sidebar"
                  defaultSize={`${leftSidebarSize}%`}
                  minSize="10%"
                  maxSize="45%"
                  onResize={(sz) => {
                    if (sz.asPercentage >= 10 && sz.asPercentage <= 45) {
                      setLeftSidebarSize(sz.asPercentage)
                      localStorage.setItem('omnidev_left_sidebar_size', String(Math.round(sz.asPercentage * 10) / 10))
                    }
                  }}
                  className="flex flex-col overflow-hidden"
                >
                  <div
                    className={`${isGlassTheme ? 'glass-sidebar' : ''} bento-card h-full flex flex-col shrink-0 select-none`}
                    style={{ backgroundColor: isGlassTheme ? undefined : theme.sideBarBg }}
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
                                className="w-full py-1.5 px-3 rounded-[8px] bg-[#0078d4] hover:bg-[#026ec1] text-white text-[12px] font-medium transition-colors duration-150"
                              >
                                Open Folder
                              </button>
                              <button
                                onClick={() => handleTriggerNewItem(null, 'folder')}
                                className="w-full py-1.5 px-3 rounded-[8px] bg-white/[0.06] hover:bg-white/[0.11] border border-white/[0.08] text-zinc-200 text-[12px] font-medium transition-colors duration-150"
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
                          onOpenDiff={handleOpenGitDiff}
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
                <Separator className="w-[6px] bg-transparent hover:bg-[#0078d4]/60 rounded-full transition-colors cursor-col-resize select-none" />
              </>
            )}

            {/* 2. Center: Floating Editor Card & Floating Bottom Terminal Card */}
            <Panel
              id="center-editor"
              defaultSize={`${Math.max(
                30,
                100 -
                  (showLeftSidebar && !zenMode ? leftSidebarSize : 0) -
                  (showRightPane && !zenMode ? rightPaneSize : 0)
              )}%`}
              minSize="30%"
              className="flex flex-col overflow-hidden"
            >
              <Group orientation="vertical">
                {/* Monaco Editor Floating Card */}
                <Panel
                  id="editor-top"
                  defaultSize={
                    showTerminal && !zenMode
                      ? isBottomMaximized
                        ? '25%'
                        : `${Math.max(20, 100 - bottomTerminalSize)}%`
                      : '100%'
                  }
                  minSize="20%"
                  className="bento-card flex flex-col"
                >
                  {/* Editor Tab Bar (35px VS Code Dark Modern, Rounded Top Tabs) */}
                  <div
                    className={`${isGlassTheme ? 'glass-chrome' : ''} h-[35px] border-b flex items-end justify-between px-1.5 pt-1 overflow-x-auto no-scrollbar shrink-0`}
                    style={{
                      backgroundColor: isGlassTheme ? undefined : theme.tabsBg,
                      borderColor: isGlassTheme ? 'rgba(255, 255, 255, 0.08)' : theme.borderColor
                    }}
                  >
                    <div className="flex items-end space-x-1 h-full">
                      {showWelcomeTab && (
                        <div
                          onClick={() => setActiveEditorView('welcome')}
                          className={`h-full flex items-center space-x-2 px-3 text-[12.5px] cursor-pointer rounded-t-[8px] border-t-2 border-x transition-colors duration-150 ${
                            activeEditorView === 'welcome'
                              ? 'text-white font-normal border-x-white/[0.08]'
                              : 'border-t-transparent border-x-transparent text-[#858585] hover:text-[#cccccc] hover:bg-white/[0.04]'
                          }`}
                          style={{
                            backgroundColor: activeEditorView === 'welcome' ? theme.editorBg : 'transparent',
                            borderTopColor: activeEditorView === 'welcome' ? theme.accentColor : 'transparent'
                          }}
                        >
                          <FileText className="w-3.5 h-3.5 text-[#858585] shrink-0" strokeWidth={1.6} />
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
                            className="hover:text-white hover:bg-white/10 rounded p-0.5"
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

                      {showRestTab && (
                        <div
                          onClick={() => setActiveEditorView('rest')}
                          className={`h-full flex items-center space-x-1.5 px-3 text-[12.5px] cursor-pointer rounded-t-[8px] border-t-2 border-x transition-colors ${
                            activeEditorView === 'rest'
                              ? 'text-white border-x-white/[0.08]'
                              : 'border-t-transparent border-x-transparent text-[#858585] hover:text-[#cccccc]'
                          }`}
                          style={{
                            backgroundColor: activeEditorView === 'rest' ? theme.editorBg : 'transparent',
                            borderTopColor: activeEditorView === 'rest' ? theme.accentColor : 'transparent'
                          }}
                        >
                          <Globe className="w-3.5 h-3.5 text-[#4ec9b0] shrink-0" />
                          <span>REST Client</span>
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              setShowRestTab(false)
                              if (activeEditorView === 'rest') {
                                setActiveEditorView(activeFilePath ? 'file' : 'welcome')
                              }
                            }}
                            className="hover:text-white hover:bg-white/10 rounded p-0.5"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      )}

                      {showDevToolsTab && (
                        <div
                          onClick={() => setActiveEditorView('devtools')}
                          className={`h-full flex items-center space-x-1.5 px-3 text-[12.5px] cursor-pointer rounded-t-[8px] border-t-2 border-x transition-colors ${
                            activeEditorView === 'devtools'
                              ? 'text-white border-x-white/[0.08]'
                              : 'border-t-transparent border-x-transparent text-[#858585] hover:text-[#cccccc]'
                          }`}
                          style={{
                            backgroundColor: activeEditorView === 'devtools' ? theme.editorBg : 'transparent',
                            borderTopColor: activeEditorView === 'devtools' ? theme.accentColor : 'transparent'
                          }}
                        >
                          <Wrench className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                          <span>DevTools</span>
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              setShowDevToolsTab(false)
                              if (activeEditorView === 'devtools') {
                                setActiveEditorView(activeFilePath ? 'file' : 'welcome')
                              }
                            }}
                            className="hover:text-white hover:bg-white/10 rounded p-0.5"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      )}

                      {diffEditorTab && (
                        <div
                          onClick={() => setActiveEditorView('diff')}
                          className={`h-full flex items-center space-x-1.5 px-3 text-[12.5px] cursor-pointer rounded-t-[8px] border-t-2 border-x transition-colors ${
                            activeEditorView === 'diff'
                              ? 'text-white border-x-white/[0.08]'
                              : 'border-t-transparent border-x-transparent text-[#858585] hover:text-[#cccccc]'
                          }`}
                          style={{
                            backgroundColor: activeEditorView === 'diff' ? theme.editorBg : 'transparent',
                            borderTopColor: activeEditorView === 'diff' ? theme.accentColor : 'transparent'
                          }}
                        >
                          <GitCompare className="w-3.5 h-3.5 text-[#e2c08d] shrink-0" />
                          <span className="max-w-[160px] truncate">
                            {diffEditorTab.filePath.split('/').pop()} (Diff)
                          </span>
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              setDiffEditorTab(null)
                              if (activeEditorView === 'diff') {
                                setActiveEditorView(activeFilePath ? 'file' : 'welcome')
                              }
                            }}
                            className="hover:text-white hover:bg-white/10 rounded p-0.5"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      )}

                      {openTabs.map((tabPath) => {
                        const isActiveTab = activeEditorView === 'file' && activeFilePath === tabPath
                        const isPinned = Boolean(pinnedTabs[tabPath])
                        const fileName = tabPath.split('/').pop() || tabPath
                        const isCodeFile = /\.(ts|tsx|js|jsx|py|java|cpp|c|go|rs|html|css|json)$/i.test(fileName)
                        return (
                          <div
                            key={tabPath}
                            draggable
                            onDragStart={() => setDragTabPath(tabPath)}
                            onDragOver={(e) => {
                              if (dragTabPath && dragTabPath !== tabPath) e.preventDefault()
                            }}
                            onDrop={(e) => {
                              e.preventDefault()
                              if (!dragTabPath || dragTabPath === tabPath) return
                              setOpenTabs((prev) => {
                                const fromIdx = prev.indexOf(dragTabPath)
                                const toIdx = prev.indexOf(tabPath)
                                if (fromIdx === -1 || toIdx === -1) return prev
                                const next = [...prev]
                                const [moved] = next.splice(fromIdx, 1)
                                next.splice(toIdx, 0, moved)
                                return next
                              })
                              setDragTabPath(null)
                            }}
                            onDragEnd={() => setDragTabPath(null)}
                            onClick={() => {
                              setActiveFilePath(tabPath)
                              setActiveEditorView('file')
                            }}
                            onDoubleClick={() => {
                              setPinnedTabs((prev) => ({ ...prev, [tabPath]: !prev[tabPath] }))
                            }}
                            onContextMenu={(e) => {
                              e.preventDefault()
                              setTabCtxMenu({ x: e.clientX, y: e.clientY, tabPath })
                            }}
                            className={`group h-full flex items-center space-x-2 px-3 text-[12.5px] cursor-pointer rounded-t-[8px] border-t-2 border-x transition-colors duration-150 ${
                              isActiveTab
                                ? 'text-white font-normal border-x-white/[0.08]'
                                : 'border-t-transparent border-x-transparent text-[#858585] hover:text-[#cccccc] hover:bg-white/[0.04]'
                            }`}
                            style={{
                              backgroundColor: isActiveTab ? theme.editorBg : 'transparent',
                              borderTopColor: isActiveTab ? theme.accentColor : 'transparent'
                            }}
                            title="Drag to reorder · Double-click to Pin/Unpin"
                          >
                            {isPinned && <Pin className="w-3 h-3 text-[#3794ff] shrink-0" />}
                            {isCodeFile ? (
                              <FileCode2 className="w-3.5 h-3.5 text-[#3794ff] shrink-0" strokeWidth={1.6} />
                            ) : (
                              <FileText className="w-3.5 h-3.5 text-[#858585] shrink-0" strokeWidth={1.6} />
                            )}
                            <span>{fileName}</span>
                            {dirtyFiles[tabPath] ? (
                              <button
                                onClick={(e) => handleCloseTab(tabPath, e)}
                                className="p-0.5 rounded hover:bg-white/10"
                                title="Unsaved changes (click to close)"
                              >
                                <span className="block w-2 h-2 rounded-full bg-[#cccccc] group-hover:hidden" />
                                <X className="w-3 h-3 hidden group-hover:block hover:text-white" />
                              </button>
                            ) : !isPinned ? (
                              <button
                                onClick={(e) => handleCloseTab(tabPath, e)}
                                className="opacity-70 group-hover:opacity-100 hover:text-white hover:bg-white/10 rounded p-0.5"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            ) : null}
                          </div>
                        )
                      })}
                    </div>

                    <div className="flex items-center space-x-0.5 shrink-0 pb-1">
                      {activeEditorView === 'file' && activeFilePath && (
                        <>
                          <button
                            onClick={handleRunActiveFile}
                            className="p-1.5 rounded-[5px] text-[#858585] hover:text-white hover:bg-white/[0.08] transition-colors"
                            title="Run Active File in Terminal"
                          >
                            <Play className="w-3.5 h-3.5" strokeWidth={1.7} />
                          </button>
                          <button
                            onClick={() => setSplitFilePath((prev) => (prev ? null : activeFilePath))}
                            className={`p-1.5 rounded-[5px] transition-colors ${
                              splitFilePath
                                ? 'text-white bg-white/[0.12]'
                                : 'text-[#858585] hover:text-white hover:bg-white/[0.08]'
                            }`}
                            title="Split Editor Right (⌘\)"
                          >
                            <Columns2 className="w-3.5 h-3.5" strokeWidth={1.6} />
                          </button>
                          <button
                            onClick={handleSaveActiveFile}
                            className="p-1.5 rounded-[5px] text-[#858585] hover:text-white hover:bg-white/[0.08] transition-colors"
                            title="Save File (⌘S)"
                          >
                            {saveSuccess ? (
                              <Check className="w-3.5 h-3.5 text-[#4ec9b0]" strokeWidth={2} />
                            ) : (
                              <Save className="w-3.5 h-3.5" strokeWidth={1.6} />
                            )}
                          </button>
                        </>
                      )}
                      <button
                        onClick={() => {
                          setShowRestTab(true)
                          setActiveEditorView('rest')
                        }}
                        className={`p-1.5 rounded-[5px] transition-colors ${
                          activeEditorView === 'rest'
                            ? 'text-white bg-white/[0.12]'
                            : 'text-[#858585] hover:text-white hover:bg-white/[0.08]'
                        }`}
                        title="Open REST API Client"
                      >
                        <Globe className="w-3.5 h-3.5" strokeWidth={1.6} />
                      </button>
                      <button
                        onClick={() => {
                          setShowDevToolsTab(true)
                          setActiveEditorView('devtools')
                        }}
                        className={`p-1.5 rounded-[5px] transition-colors ${
                          activeEditorView === 'devtools'
                            ? 'text-white bg-white/[0.12]'
                            : 'text-[#858585] hover:text-white hover:bg-white/[0.08]'
                        }`}
                        title="Open DevTools Utility Suite (JSON, JWT, Base64, Regex, UUID)"
                      >
                        <Wrench className="w-3.5 h-3.5" strokeWidth={1.6} />
                      </button>
                    </div>
                  </div>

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
                      <WelcomeTab
                        recentFolders={recentFolders}
                        showOnStartup={showWelcomeOnStartup}
                        onToggleShowOnStartup={(val) => {
                          setShowWelcomeOnStartup(val)
                          localStorage.setItem('omnidev_show_welcome', String(val))
                        }}
                        onNewFile={() => {
                          if (projectPath) {
                            handleTriggerNewItem(projectPath, 'file')
                          } else {
                            handleOpenUntitledFile()
                          }
                        }}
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
                        editorBg={theme.editorBg}
                      />
                    ) : activeEditorView === 'rest' && showRestTab ? (
                      <RestClientTab
                        onClose={() => {
                          setShowRestTab(false)
                          setActiveEditorView(activeFilePath ? 'file' : 'welcome')
                        }}
                      />
                    ) : activeEditorView === 'devtools' && showDevToolsTab ? (
                      <DevToolsTab
                        onClose={() => {
                          setShowDevToolsTab(false)
                          setActiveEditorView(activeFilePath ? 'file' : 'welcome')
                        }}
                      />
                    ) : activeEditorView === 'diff' && diffEditorTab ? (
                      <DiffEditorTab
                        filePath={diffEditorTab.filePath}
                        originalContent={diffEditorTab.original}
                        modifiedContent={diffEditorTab.modified}
                        themeId={selectedTheme}
                        onClose={() => {
                          setDiffEditorTab(null)
                          setActiveEditorView(activeFilePath ? 'file' : 'welcome')
                        }}
                      />
                    ) : (
                      <EditorPane
                        theme={theme}
                        selectedTheme={selectedTheme}
                        projectPath={projectPath}
                        activeFilePath={activeFilePath}
                        splitFilePath={splitFilePath}
                        openTabs={openTabs}
                        fileContents={fileContents}
                        languageOverrides={languageOverrides}
                        editorPrefs={editorPrefs}
                        autocompleteEnabled={autocompleteEnabled}
                        editorRef={editorRef}
                        pendingJumpRef={pendingJumpRef}
                        onChangeFileContent={(filePath, value, markDirty) => {
                          setFileContents((prev) => ({ ...prev, [filePath]: value }))
                          if (markDirty) {
                            setDirtyFiles((prev) => ({ ...prev, [filePath]: true }))
                          }
                        }}
                        onValidate={handleEditorValidate}
                        onCursorPositionChange={setCursorPos}
                        onChangeSplitFile={setSplitFilePath}
                        onSelectFile={handleSelectFile}
                        onOpenWelcome={() => {
                          setShowWelcomeTab(true)
                          setActiveEditorView('welcome')
                        }}
                        onTriggerInlineEdit={() => setIsInlineEditOpen(true)}
                        onSelectLanguage={() => setIsLanguagePickerOpen(true)}
                      />
                    )}
                  </div>
                </Panel>

                {/* Bottom Resizable Floating Card (Problems / Output / Debug Console / Terminal / Ports) */}
                {showTerminal && !zenMode && (
                  <>
                    <Separator className="h-[6px] bg-transparent hover:bg-[#0078d4]/60 rounded-full transition-colors cursor-row-resize select-none" />
                    <Panel
                      id="bottom-terminal"
                      defaultSize={isBottomMaximized ? '75%' : `${bottomTerminalSize}%`}
                      minSize="15%"
                      maxSize="85%"
                      onResize={(sz) => {
                        if (!isBottomMaximized && sz.asPercentage >= 15 && sz.asPercentage <= 80) {
                          setBottomTerminalSize(sz.asPercentage)
                          localStorage.setItem(
                            'omnidev_bottom_terminal_size',
                            String(Math.round(sz.asPercentage * 10) / 10)
                          )
                        }
                      }}
                      className="bento-card flex flex-col"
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
                        terminalCommand={terminalCommand}
                        onFixTerminalError={(errorContext) => {
                          setShowRightPane(true)
                          setRightTab('chat')
                          setTerminalAiPrompt({
                            id: Date.now(),
                            text: `Fix this terminal error:\n\`\`\`\n${errorContext}\n\`\`\``
                          })
                        }}
                      />
                    </Panel>
                  </>
                )}
              </Group>
            </Panel>

            {showRightPane && !zenMode && (
              <>
                <Separator className="w-[6px] bg-transparent hover:bg-[#0078d4]/60 rounded-full transition-colors cursor-col-resize select-none" />

                {/* 3. Secondary Side Bar Floating Card: Web AI vs API Chat vs Live Preview */}
                <Panel
                  id="right-pane"
                  defaultSize={`${rightPaneSize}%`}
                  minSize="18%"
                  maxSize="50%"
                  onResize={(sz) => {
                    if (sz.asPercentage >= 18 && sz.asPercentage <= 50) {
                      setRightPaneSize(sz.asPercentage)
                      localStorage.setItem('omnidev_right_pane_size', String(Math.round(sz.asPercentage * 10) / 10))
                    }
                  }}
                  className="flex flex-col overflow-hidden"
                >
                  <div
                    className={`${isGlassTheme ? 'glass-sidebar' : ''} bento-card h-full flex flex-col shrink-0`}
                    style={{ backgroundColor: isGlassTheme ? undefined : theme.sideBarBg }}
                  >
                    {/* Right Panel Header: Seamless Bar with Pure Apple Liquid Glass Sliding Active Pill */}
                    <div
                      className="h-[38px] border-b flex items-center justify-between px-2 shrink-0 select-none"
                      style={{
                        backgroundColor: isGlassTheme ? 'rgba(24,24,24,0.72)' : theme.titleBarBg,
                        borderColor: 'rgba(255,255,255,0.08)'
                      }}
                    >
                      <LiquidGlassTabs
                        fullWidth
                        size="sm"
                        activeId={rightTab}
                        onSelect={(id) => setRightTab(id)}
                        items={[
                          { id: 'web_ai', label: 'Web AI', title: 'Embedded Web AI (Gemini, ChatGPT, Claude)' },
                          { id: 'chat', label: 'Agent', title: 'Local & API AI Agent Chat' },
                          { id: 'preview', label: 'Preview', title: 'Live Localhost Preview' }
                        ]}
                      />
                    </div>

                    {/* Right Content */}
                    <div className="flex-1 overflow-hidden">
                      {rightTab === 'web_ai' ? (
                        <WebAIPane
                          activeFilePath={activeFilePath}
                          activeFileContent={activeFilePath ? fileContents[activeFilePath] || '' : ''}
                          onPullCodeToEditor={(code) => {
                            if (activeFilePath) {
                              setCheckpoints((prev) =>
                                appendCheckpoint(
                                  prev,
                                  createCheckpoint(`Web AI Pull (${activeFilePath.split('/').pop()})`, 'web-ai', [
                                    { filePath: activeFilePath, previousContent: fileContents[activeFilePath] || '' }
                                  ])
                                )
                              )
                            }
                            setDiffModal({ isOpen: true, proposedContent: code })
                          }}
                          onNotify={(type, title, message) => pushNotification(type, title, message)}
                        />
                      ) : rightTab === 'chat' ? (
                        <ChatSidebar
                          activeFilePath={activeFilePath}
                          activeFileContent={activeFilePath ? fileContents[activeFilePath] || '' : ''}
                          projectPath={projectPath}
                          fileTree={fileTree}
                          gitStatus={gitStatus}
                          externalPrompt={terminalAiPrompt}
                          localModels={localModels}
                          checkpoints={checkpoints}
                          onRefreshLocalModels={refreshLocalModels}
                          onRestoreCheckpoint={handleRestoreCheckpoint}
                          onRunAgentCommand={runInTerminal}
                          onApplyCodeToFile={(code) => {
                            if (activeFilePath) {
                              setCheckpoints((prev) =>
                                appendCheckpoint(
                                  prev,
                                  createCheckpoint(`AI Edit (${activeFilePath.split('/').pop()})`, 'api-chat', [
                                    { filePath: activeFilePath, previousContent: fileContents[activeFilePath] || '' }
                                  ])
                                )
                              )
                              setFileContents((prev) => ({ ...prev, [activeFilePath]: code }))
                              setDirtyFiles((prev) => ({ ...prev, [activeFilePath]: true }))
                            }
                          }}
                          onApplyMultipleFiles={handleApplyMultipleFiles}
                          onOpenDiffReview={(proposed) => {
                            setDiffModal({ isOpen: true, proposedContent: proposed })
                          }}
                          onOpenFile={(filePath) => {
                            handleSelectFile(filePath)
                          }}
                        />
                      ) : (
                        <LivePreview
                          detectedUrl={detectedUrl}
                          reloadNonce={livePreviewReloadNonce}
                          onStartLiveServer={async () => {
                            const rootDir =
                              projectPath ||
                              (activeFilePath && activeFilePath.includes('/')
                                ? activeFilePath.slice(0, activeFilePath.lastIndexOf('/'))
                                : null)
                            if (!rootDir || !window.electronAPI?.liveServerStart) {
                              pushNotification('warning', 'Live Server', 'Open a folder first to start Live Server.')
                              return
                            }
                            const res = await window.electronAPI.liveServerStart({
                              rootDir,
                              entryFile: activeFilePath
                            })
                            if (res.ok && res.url) {
                              setLiveServerActive(true)
                              setDetectedUrl(res.url)
                              setShowRightPane(true)
                              setRightTab('preview')
                            } else {
                              pushNotification('warning', 'Live Server Failed', res.error || 'Could not start server.')
                            }
                          }}
                          onSendErrorToAi={(errMsg) => {
                            setRightTab('chat')
                            setTerminalAiPrompt({
                              id: Date.now(),
                              text: `Fix this browser preview console error:\n\`\`\`\n${errMsg}\n\`\`\``
                            })
                          }}
                        />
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

      {/* 3. FULL VS CODE-STYLE BOTTOM STATUS BAR (22px) */}
      {showStatusBar && !zenMode && (
        <StatusBar
          theme={theme}
          gitBranch={gitStatus.branch}
          gitModifiedCount={gitStatus.modified}
          isGitSyncing={isPushing}
          errorCount={problems.filter((p) => p.severity === 'error').length}
          warningCount={problems.filter((p) => p.severity === 'warning').length}
          hasActiveFile={activeEditorView === 'file' && Boolean(activeFilePath)}
          cursorPos={cursorPos}
          tabSize={editorPrefs.tabSize}
          eol={eol}
          languageDisplay={
            activeFilePath && languageOverrides[activeFilePath]
              ? LANGUAGE_MODES.find((l) => l.id === languageOverrides[activeFilePath])?.label ||
                languageOverrides[activeFilePath]
              : activeFilePath
              ? getLanguageDisplay(activeFilePath)
              : 'Plain Text'
          }
          liveServerUrl={detectedUrl}
          liveServerActive={liveServerActive}
          autocompleteEnabled={autocompleteEnabled}
          sandboxEnabled={sandboxEnabled}
          ramMB={ramMB}
          aiModelLabel={
            localModels.length > 0
              ? `${localModels[0].model} · Local`
              : 'Local MLX / AI Ready'
          }
          updateStatus={updateState.status}
          updatePercent={updateState.percent}
          updateLatestVersion={updateState.latestVersion}
          hasNotifications={updateState.status === 'available' || updateState.status === 'ready'}
          onClickRemoteIndicator={() => {
            setShowWelcomeTab(true)
            setActiveEditorView('welcome')
          }}
          onClickGitBranch={() => {
            setActiveActivity('git')
            setShowLeftSidebar(true)
          }}
          onSyncGit={handleGitPush}
          onClickProblems={() => {
            setShowTerminal(true)
            setActiveBottomTab('problems')
          }}
          onClickCursorPos={() => {
            if (editorRef.current) {
              editorRef.current.focus?.()
              editorRef.current.getAction?.('editor.action.gotoLine')?.run()
            } else {
              setCommandPalette({ isOpen: true, mode: 'files' })
            }
          }}
          onToggleIndentation={handleToggleIndentation}
          onToggleEol={() => setEol((prev) => (prev === 'LF' ? 'CRLF' : 'LF'))}
          onClickLanguageMode={() => setIsLanguagePickerOpen(true)}
          onFormatDocument={() => {
            handleFormatActiveDocument()
            pushNotification('success', 'Document Formatted', 'Formatted active document with Prettier.')
          }}
          onToggleLiveServer={async () => {
            if (liveServerActive) {
              await window.electronAPI?.liveServerStop?.()
              setLiveServerActive(false)
              return
            }
            const rootDir =
              projectPath ||
              (activeFilePath && activeFilePath.includes('/')
                ? activeFilePath.slice(0, activeFilePath.lastIndexOf('/'))
                : null)
            if (!rootDir || !window.electronAPI?.liveServerStart) {
              setShowRightPane(true)
              setRightTab('preview')
              pushNotification('warning', 'Live Server', 'Open a folder first to serve HTML files.')
              return
            }
            const res = await window.electronAPI.liveServerStart({
              rootDir,
              entryFile: activeFilePath
            })
            if (res.ok && res.url) {
              setLiveServerActive(true)
              setDetectedUrl(res.url)
              setShowRightPane(true)
              setRightTab('preview')
              pushNotification('success', 'Live Server Started', `Serving at ${res.url}`)
            } else {
              pushNotification('warning', 'Live Server Failed', res.error || 'Could not start Live Server.')
            }
          }}
          onToggleAutocomplete={() => {
            setAutocompleteEnabled((prev) => {
              const next = !prev
              localStorage.setItem('omnidev_autocomplete_enabled', String(next))
              return next
            })
          }}
          onToggleSandbox={() => {
            setSandboxEnabled((prev) => {
              const next = !prev
              localStorage.setItem('omnidev_sandbox_enabled', String(next))
              return next
            })
          }}
          onClickAiModel={() => {
            if (updateState.status === 'available' || updateState.status === 'ready') {
              setShowUpdateToast((s) => !s)
            } else {
              setShowRightPane(true)
              setRightTab('chat')
            }
          }}
          onClickNotifications={() => {
            setIsNotificationCenterOpen((v) => !v)
          }}
        />
      )}

      {/* Language Mode QuickPick Modal (⌘K M / StatusBar Language) */}
      <LanguagePickerModal
        isOpen={isLanguagePickerOpen}
        currentLanguageId={
          (activeFilePath && languageOverrides[activeFilePath]) || 'plaintext'
        }
        activeFileName={activeFilePath ? activeFilePath.split('/').pop() || activeFilePath : null}
        onSelectLanguage={(langId, label) => {
          if (activeFilePath) {
            setLanguageOverrides((prev) => ({ ...prev, [activeFilePath]: langId }))
            pushNotification('info', 'Language Mode Changed', `Set to ${label}`)
          }
        }}
        onClose={() => setIsLanguagePickerOpen(false)}
      />

      {/* VS Code Glassmorphic Notification Center Drawer */}
      <NotificationCenter
        isOpen={isNotificationCenterOpen}
        notifications={notifications}
        onDismiss={(id) => setNotifications((prev) => prev.filter((n) => n.id !== id))}
        onClearAll={() => setNotifications([])}
        onClose={() => setIsNotificationCenterOpen(false)}
        onCheckForUpdates={() => {
          setIsNotificationCenterOpen(false)
          handleCheckForUpdates(true)
        }}
      />

      {/* Accounts & Profile Quick Popover */}
      {isAccountsOpen && (
        <div
          className="fixed bottom-12 right-14 z-50 w-64 glass-popover p-2 text-[12px] text-[#cccccc] space-y-1"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="px-2 py-1 text-[10px] uppercase tracking-wider text-[#858585] font-semibold">
            Accounts &amp; AI Providers
          </div>
          <div className="px-2 py-1.5 rounded-[6px] bg-white/[0.04] flex items-center justify-between">
            <span>GitHub Repo</span>
            <span className="text-[11px] text-[#4ec9b0]">Connected</span>
          </div>
          <div className="px-2 py-1.5 rounded-[6px] bg-white/[0.04] flex items-center justify-between">
            <span>Local MLX / Ollama</span>
            <span className="text-[11px] text-[#3794ff]">Ready</span>
          </div>
          <div className="h-px bg-white/[0.08] my-1" />
          <button
            onClick={() => {
              setIsAccountsOpen(false)
              setIsSettingsOpen(true)
            }}
            className="w-full px-2 py-1.5 rounded-[6px] text-left hover:bg-[#0078d4] hover:text-white transition-colors"
          >
            Manage AI API Keys &amp; Settings...
          </button>
        </div>
      )}

      {/* VS CODE / ANTIGRAVITY FLOATING UPDATE NOTIFICATION */}
      {showUpdateToast && (
        <div className="fixed bottom-8 right-3 z-40 w-80 glass-popover p-3 text-xs text-zinc-200 space-y-2.5">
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
