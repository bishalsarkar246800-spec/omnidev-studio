import React, { useState, useEffect, useMemo, useRef } from 'react'
import {
  Search,
  FileCode,
  Terminal as TerminalIcon,
  Palette,
  Blocks,
  GitBranch,
  Container,
  Globe,
  Home,
  Settings,
  PanelLeft,
  PanelRight,
  RotateCw,
  ArrowLeftRight,
  Maximize2,
  Columns2,
  Hash,
  AtSign,
  HelpCircle,
  EyeOff,
  LayoutPanelLeft,
  FolderOpen,
  FilePlus,
  FolderPlus
} from 'lucide-react'
import type { FileNode } from './FileTree'
import type { ThemeTokens } from '../services/themes'

export interface CommandPaletteAction {
  id: string
  label: string
  category: string
  shortcut?: string
  icon: React.ReactNode
  run: () => void
}

interface EditorSymbol {
  name: string
  kind: string
  line: number
}

function flattenFiles(nodes: FileNode[], result: FileNode[] = []): FileNode[] {
  for (const node of nodes) {
    if (!node.isDirectory) result.push(node)
    if (node.children) flattenFiles(node.children, result)
  }
  return result
}

function fuzzyScore(text: string, query: string): number {
  if (!query) return 1
  const t = text.toLowerCase()
  const q = query.toLowerCase()
  const exactIdx = t.indexOf(q)
  if (exactIdx !== -1) return 1000 - exactIdx
  let qi = 0
  let score = 0
  let streak = 0
  for (let ti = 0; ti < t.length && qi < q.length; ti++) {
    if (t[ti] === q[qi]) {
      qi++
      streak++
      score += 10 + streak * 5
    } else {
      streak = 0
    }
  }
  return qi === q.length ? score : -1
}

function extractSymbols(content: string): EditorSymbol[] {
  const symbols: EditorSymbol[] = []
  const lines = content.split(/\r?\n/)
  const patterns: { regex: RegExp; kind: string }[] = [
    { regex: /^\s*(?:export\s+)?(?:default\s+)?(?:async\s+)?function\s+([A-Za-z_$][\w$]*)/, kind: 'function' },
    { regex: /^\s*(?:export\s+)?(?:abstract\s+)?class\s+([A-Za-z_$][\w$]*)/, kind: 'class' },
    { regex: /^\s*(?:export\s+)?interface\s+([A-Za-z_$][\w$]*)/, kind: 'interface' },
    { regex: /^\s*(?:export\s+)?type\s+([A-Za-z_$][\w$]*)\s*=/, kind: 'type' },
    { regex: /^\s*(?:export\s+)?const\s+([A-Za-z_$][\w$]*)\s*(?::[^=]+)?=\s*(?:async\s*)?(?:\(|[A-Za-z_$][\w$]*\s*=>)/, kind: 'const' },
    { regex: /^\s*def\s+([A-Za-z_][\w]*)\s*\(/, kind: 'def' }
  ]
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    for (const p of patterns) {
      const m = line.match(p.regex)
      if (m && m[1]) {
        symbols.push({ name: m[1], kind: p.kind, line: i + 1 })
        break
      }
    }
  }
  return symbols
}

function renderHighlightedText(text: string, query: string): React.ReactNode {
  if (!query) return text
  const q = query.toLowerCase()
  const t = text.toLowerCase()
  const exactIdx = t.indexOf(q)
  if (exactIdx !== -1) {
    return (
      <>
        {text.slice(0, exactIdx)}
        <span className="text-[#2aaaff] font-semibold">{text.slice(exactIdx, exactIdx + q.length)}</span>
        {text.slice(exactIdx + q.length)}
      </>
    )
  }
  const nodes: React.ReactNode[] = []
  let qi = 0
  for (let i = 0; i < text.length; i++) {
    if (qi < q.length && t[i] === q[qi]) {
      nodes.push(
        <span key={i} className="text-[#2aaaff] font-semibold">
          {text[i]}
        </span>
      )
      qi++
    } else {
      nodes.push(text[i])
    }
  }
  return nodes
}

export const CommandPalette: React.FC<{
  isOpen: boolean
  initialMode?: 'files' | 'commands'
  onClose: () => void
  fileTree: FileNode[]
  openTabs?: string[]
  activeFilePath?: string | null
  activeFileContent?: string
  projectPath: string | null
  recentFolders?: string[]
  themes: ThemeTokens[]
  currentThemeId: string
  sidebarPosition?: 'left' | 'right'
  zenMode?: boolean
  onSelectFile: (path: string) => void
  onOpenFolder?: () => void
  onOpenFolderPath?: (path: string) => void
  onNewFile?: () => void
  onNewFolder?: () => void
  onGoToLine?: (line: number, column?: number) => void
  onSelectTheme: (themeId: string) => void
  onToggleSidebar: () => void
  onToggleSidebarPosition?: () => void
  onToggleActivityBar?: () => void
  onToggleStatusBar?: () => void
  onToggleZenMode?: () => void
  onToggleSplitEditor?: () => void
  onToggleTerminal: () => void
  onToggleRightPane: () => void
  onOpenWelcome: () => void
  onSwitchActivity: (activity: string) => void
  onSwitchRightTab: (tab: 'web_ai' | 'chat' | 'preview') => void
  onOpenSettings: () => void
  onCheckUpdates?: () => void
}> = ({
  isOpen,
  initialMode = 'files',
  onClose,
  fileTree,
  openTabs = [],
  activeFilePath = null,
  activeFileContent = '',
  projectPath,
  recentFolders = [],
  themes,
  currentThemeId,
  sidebarPosition = 'left',
  zenMode = false,
  onSelectFile,
  onOpenFolder,
  onOpenFolderPath,
  onNewFile,
  onNewFolder,
  onGoToLine,
  onSelectTheme,
  onToggleSidebar,
  onToggleSidebarPosition,
  onToggleActivityBar,
  onToggleStatusBar,
  onToggleZenMode,
  onToggleSplitEditor,
  onToggleTerminal,
  onToggleRightPane,
  onOpenWelcome,
  onSwitchActivity,
  onSwitchRightTab,
  onOpenSettings,
  onCheckUpdates
}) => {
  const [query, setQuery] = useState('')
  const [selectedIdx, setSelectedIdx] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (isOpen) {
      setQuery(initialMode === 'commands' ? '>' : '')
      setSelectedIdx(0)
      setTimeout(() => {
        inputRef.current?.focus()
        if (initialMode === 'commands') {
          inputRef.current?.setSelectionRange(1, 1)
        }
      }, 15)
    }
  }, [isOpen, initialMode])

  const allFiles = useMemo(() => flattenFiles(fileTree), [fileTree])
  const fileSymbols = useMemo(() => extractSymbols(activeFileContent || ''), [activeFileContent])

  const commands: CommandPaletteAction[] = useMemo(
    () => [
      {
        id: 'sidebar-position',
        label: `View: Move Primary Side Bar ${sidebarPosition === 'left' ? 'Right' : 'Left'}`,
        category: 'View',
        icon: <ArrowLeftRight className="w-3.5 h-3.5 text-sky-400" />,
        run: () => onToggleSidebarPosition?.()
      },
      {
        id: 'zen-mode',
        label: `View: ${zenMode ? 'Exit' : 'Toggle'} Zen Mode`,
        category: 'View',
        shortcut: '⌘K Z',
        icon: <Maximize2 className="w-3.5 h-3.5 text-indigo-400" />,
        run: () => onToggleZenMode?.()
      },
      {
        id: 'split-editor',
        label: 'View: Split Editor Right',
        category: 'View',
        shortcut: '⌘\\',
        icon: <Columns2 className="w-3.5 h-3.5 text-sky-300" />,
        run: () => onToggleSplitEditor?.()
      },
      {
        id: 'sidebar',
        label: 'View: Toggle Primary Side Bar Visibility',
        category: 'View',
        shortcut: '⌘B',
        icon: <PanelLeft className="w-3.5 h-3.5 text-zinc-300" />,
        run: onToggleSidebar
      },
      {
        id: 'rightpane',
        label: 'View: Toggle Secondary Side Bar (AI & Preview)',
        category: 'View',
        shortcut: '⌥⌘B',
        icon: <PanelRight className="w-3.5 h-3.5 text-indigo-400" />,
        run: onToggleRightPane
      },
      {
        id: 'terminal',
        label: 'View: Toggle Bottom Panel (Terminal / Problems)',
        category: 'View',
        shortcut: '⌘J',
        icon: <TerminalIcon className="w-3.5 h-3.5 text-emerald-400" />,
        run: onToggleTerminal
      },
      {
        id: 'activity-bar',
        label: 'View: Toggle Activity Bar Visibility',
        category: 'View',
        icon: <LayoutPanelLeft className="w-3.5 h-3.5 text-zinc-300" />,
        run: () => onToggleActivityBar?.()
      },
      {
        id: 'status-bar',
        label: 'View: Toggle Status Bar Visibility',
        category: 'View',
        icon: <EyeOff className="w-3.5 h-3.5 text-zinc-300" />,
        run: () => onToggleStatusBar?.()
      },
      {
        id: 'search',
        label: 'Search: Find in Files',
        category: 'Search',
        shortcut: '⇧⌘F',
        icon: <Search className="w-3.5 h-3.5 text-sky-400" />,
        run: () => onSwitchActivity('search')
      },
      {
        id: 'welcome',
        label: 'Help: Welcome',
        category: 'Help',
        icon: <Home className="w-3.5 h-3.5 text-sky-400" />,
        run: onOpenWelcome
      },
      {
        id: 'extensions',
        label: 'View: Show Extensions Marketplace',
        category: 'View',
        shortcut: '⇧⌘X',
        icon: <Blocks className="w-3.5 h-3.5 text-sky-400" />,
        run: () => onSwitchActivity('extensions')
      },
      {
        id: 'git',
        label: 'View: Show Source Control / GitLens',
        category: 'Git',
        icon: <GitBranch className="w-3.5 h-3.5 text-teal-400" />,
        run: () => onSwitchActivity('git')
      },
      {
        id: 'docker',
        label: 'View: Show Docker Containers',
        category: 'Docker',
        icon: <Container className="w-3.5 h-3.5 text-blue-400" />,
        run: () => onSwitchActivity('docker')
      },
      {
        id: 'webai',
        label: 'AI: Open Web AI Assistant (Gemini / ChatGPT / Claude)',
        category: 'AI',
        icon: <Globe className="w-3.5 h-3.5 text-zinc-400" />,
        run: () => onSwitchRightTab('web_ai')
      },
      {
        id: 'settings',
        label: 'Preferences: Open Settings & API Keys',
        category: 'Preferences',
        shortcut: '⌘,',
        icon: <Settings className="w-3.5 h-3.5 text-zinc-400" />,
        run: onOpenSettings
      },
      ...(onCheckUpdates
        ? [
            {
              id: 'check-updates',
              label: 'OmniDev Studio: Check for Updates...',
              category: 'App',
              icon: <RotateCw className="w-3.5 h-3.5 text-zinc-400" />,
              run: onCheckUpdates
            }
          ]
        : []),
      ...themes.map((t) => ({
        id: `theme-${t.id}`,
        label: `Preferences: Color Theme — ${t.name}${t.id === currentThemeId ? ' (Active)' : ''}`,
        category: 'Theme',
        icon: (
          <span
            className="w-3.5 h-3.5 rounded-full border border-white/20 shrink-0"
            style={{ backgroundColor: t.accentColor }}
          />
        ),
        run: () => onSelectTheme(t.id)
      }))
    ],
    [
      themes,
      currentThemeId,
      sidebarPosition,
      zenMode,
      onOpenWelcome,
      onToggleTerminal,
      onToggleSidebar,
      onToggleSidebarPosition,
      onToggleActivityBar,
      onToggleStatusBar,
      onToggleZenMode,
      onToggleSplitEditor,
      onToggleRightPane,
      onSwitchActivity,
      onSwitchRightTab,
      onOpenSettings,
      onCheckUpdates,
      onSelectTheme
    ]
  )

  const mode = query.startsWith('>')
    ? 'commands'
    : query.startsWith(':')
    ? 'line'
    : query.startsWith('@')
    ? 'symbols'
    : query.startsWith('?')
    ? 'help'
    : 'files'

  const cleanQuery = (mode === 'files' ? query : query.slice(1)).trim()

  const items = useMemo(() => {
    if (mode === 'help') {
      return [
        { type: 'prefix' as const, prefix: '>', desc: 'Show and Run Commands (Command Palette)' },
        { type: 'prefix' as const, prefix: '@', desc: 'Go to Symbol in Active Editor' },
        { type: 'prefix' as const, prefix: ':', desc: 'Go to Line / Column in Active Editor' },
        { type: 'prefix' as const, prefix: '', desc: 'Go to File by Name (Fuzzy Search)' }
      ]
    }

    if (mode === 'line') {
      const parts = cleanQuery.split(':')
      const lineNum = Math.max(1, parseInt(parts[0] || '1', 10) || 1)
      const colNum = Math.max(1, parseInt(parts[1] || '1', 10) || 1)
      return [
        {
          type: 'line' as const,
          line: lineNum,
          column: colNum,
          label: activeFilePath
            ? `Go to Line ${lineNum}, Column ${colNum} in ${activeFilePath.split('/').pop()}`
            : 'Open a file first to jump to a line'
        }
      ]
    }

    if (mode === 'symbols') {
      return fileSymbols
        .map((sym) => ({ sym, score: fuzzyScore(sym.name, cleanQuery) }))
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 25)
        .map((x) => ({ type: 'symbol' as const, data: x.sym }))
    }

    if (mode === 'commands') {
      return commands
        .map((c) => ({ c, score: fuzzyScore(c.label, cleanQuery) }))
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, 24)
        .map((x) => ({ type: 'command' as const, data: x.c }))
    }

    // Default Quick Open (files mode): recently opened tabs first when query is empty, then fuzzy matched files
    if (!projectPath && !cleanQuery) {
      const quickActions: CommandPaletteAction[] = [
        ...(onOpenFolder
          ? [{
              id: 'quick-open-folder',
              label: 'File: Open Folder...',
              category: 'File',
              shortcut: '⇧⌘O',
              icon: <FolderOpen className="w-3.5 h-3.5 text-sky-400" />,
              run: onOpenFolder
            }]
          : []),
        ...(onNewFile
          ? [{
              id: 'quick-new-file',
              label: 'File: New File...',
              category: 'File',
              shortcut: '⌘N',
              icon: <FilePlus className="w-3.5 h-3.5 text-zinc-300" />,
              run: onNewFile
            }]
          : []),
        ...(onNewFolder
          ? [{
              id: 'quick-new-folder',
              label: 'File: New Folder...',
              category: 'File',
              shortcut: '⇧⌘N',
              icon: <FolderPlus className="w-3.5 h-3.5 text-zinc-300" />,
              run: onNewFolder
            }]
          : []),
        ...recentFolders.slice(0, 5).map((folder) => ({
          id: `recent-folder-${folder}`,
          label: `Open Recent: ${folder.split('/').pop() || folder}`,
          category: 'Recent',
          shortcut: folder.replace(/^\/Users\/[^/]+/, '~'),
          icon: <FolderOpen className="w-3.5 h-3.5 text-amber-400" />,
          run: () => onOpenFolderPath?.(folder)
        }))
      ]
      return quickActions.map((c) => ({ type: 'command' as const, data: c }))
    }

    if (!cleanQuery) {
      const recentItems = openTabs.map((fp) => ({
        type: 'file' as const,
        recent: true,
        data: { name: fp.split('/').pop() || fp, path: fp, isDirectory: false } as FileNode
      }))
      const otherFiles = allFiles
        .filter((f) => !openTabs.includes(f.path))
        .slice(0, Math.max(8, 16 - recentItems.length))
        .map((f) => ({ type: 'file' as const, recent: false, data: f }))
      return [...recentItems, ...otherFiles]
    }

    return allFiles
      .map((f) => {
        const rel = projectPath ? f.path.replace(`${projectPath}/`, '') : f.path
        const score = Math.max(fuzzyScore(f.name, cleanQuery) * 1.2, fuzzyScore(rel, cleanQuery))
        return { f, score }
      })
      .filter((x) => x.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 20)
      .map((x) => ({ type: 'file' as const, recent: openTabs.includes(x.f.path), data: x.f }))
  }, [mode, cleanQuery, allFiles, commands, openTabs, fileSymbols, activeFilePath, projectPath])

  useEffect(() => {
    setSelectedIdx(0)
  }, [query])

  if (!isOpen) return null

  const executeItem = (item: (typeof items)[number]) => {
    if (item.type === 'prefix') {
      setQuery(item.prefix)
      inputRef.current?.focus()
      return
    }
    if (item.type === 'line') {
      if (activeFilePath && onGoToLine) onGoToLine(item.line, item.column)
      onClose()
      return
    }
    if (item.type === 'symbol') {
      if (onGoToLine) onGoToLine(item.data.line, 1)
      onClose()
      return
    }
    if (item.type === 'file') {
      onSelectFile(item.data.path)
    } else {
      item.data.run()
    }
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/25 flex items-start justify-center pt-1.5"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[600px] rounded-lg border border-[#454545] bg-[#252526] shadow-[0_12px_40px_rgba(0,0,0,0.65)] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Authentic VS Code Quick Input Bar */}
        <div className="p-2 border-b border-white/[0.06] bg-[#252526]">
          <div className="flex items-center px-2.5 py-1.5 rounded-[4px] bg-[#3c3c3c]/70 border border-[#0078d4] space-x-2">
          {mode === 'commands' ? (
            <Palette className="w-3.5 h-3.5 text-[#3794ff] shrink-0" />
          ) : mode === 'symbols' ? (
            <AtSign className="w-3.5 h-3.5 text-sky-400 shrink-0" />
          ) : mode === 'line' ? (
            <Hash className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
          ) : mode === 'help' ? (
            <HelpCircle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
          ) : (
            <Search className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
          )}
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                onClose()
              } else if (e.key === 'ArrowDown') {
                e.preventDefault()
                setSelectedIdx((i) => Math.min(items.length - 1, i + 1))
              } else if (e.key === 'ArrowUp') {
                e.preventDefault()
                setSelectedIdx((i) => Math.max(0, i - 1))
              } else if (e.key === 'Enter' && items[selectedIdx]) {
                e.preventDefault()
                executeItem(items[selectedIdx])
              }
            }}
            placeholder="Search files by name (append : to go to line or @ to go to symbol)"
            className="flex-1 bg-transparent text-[13px] text-zinc-100 placeholder-zinc-400 outline-none"
          />
          <span className="text-[10px] px-1.5 py-0.5 rounded bg-black/30 text-zinc-400 font-mono">
            ESC
          </span>
          </div>
        </div>

        {/* Results */}
        <div className="max-h-96 overflow-y-auto py-1">
          {items.length === 0 ? (
            <div className="p-6 text-center text-xs text-zinc-500">
              {mode === 'symbols'
                ? 'No symbols found in active file.'
                : 'No matching results.'}
            </div>
          ) : (
            items.map((item, idx) => {
              const isSelected = idx === selectedIdx

              if (item.type === 'prefix') {
                return (
                  <button
                    key={item.prefix || 'files'}
                    onClick={() => executeItem(item)}
                    onMouseEnter={() => setSelectedIdx(idx)}
                    className={`w-full px-3.5 py-2 flex items-center justify-between text-left text-xs transition-colors ${
                      isSelected ? 'bg-[#04395e] text-white' : 'text-zinc-300 hover:bg-white/[0.05]'
                    }`}
                  >
                    <span className="font-mono text-sky-400 w-8">{item.prefix || 'file'}</span>
                    <span className="flex-1 text-zinc-200">{item.desc}</span>
                  </button>
                )
              }

              if (item.type === 'line') {
                return (
                  <button
                    key="goto-line"
                    onClick={() => executeItem(item)}
                    className="w-full px-3.5 py-2.5 flex items-center space-x-2.5 text-left text-xs bg-[#04395e] text-white"
                  >
                    <Hash className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                )
              }

              if (item.type === 'symbol') {
                return (
                  <button
                    key={`${item.data.name}:${item.data.line}`}
                    onClick={() => executeItem(item)}
                    onMouseEnter={() => setSelectedIdx(idx)}
                    className={`w-full px-3.5 py-1.5 flex items-center justify-between text-left text-xs transition-colors ${
                      isSelected ? 'bg-[#04395e] text-white' : 'text-zinc-300 hover:bg-white/[0.05]'
                    }`}
                  >
                    <div className="flex items-center space-x-2.5 min-w-0">
                      <span className="text-[10px] px-1.5 py-0.5 rounded bg-sky-500/20 text-sky-300 font-mono">
                        {item.data.kind}
                      </span>
                      <span className="font-medium truncate">{item.data.name}</span>
                    </div>
                    <span className="text-[11px] font-mono text-zinc-400">:{item.data.line}</span>
                  </button>
                )
              }

              if (item.type === 'file') {
                const rel = projectPath
                  ? item.data.path.replace(`${projectPath}/`, '')
                  : item.data.path
                return (
                  <button
                    key={item.data.path}
                    onClick={() => executeItem(item)}
                    onMouseEnter={() => setSelectedIdx(idx)}
                    className={`w-full px-3.5 py-1.5 flex items-center justify-between text-left text-xs transition-colors ${
                      isSelected ? 'bg-[#04395e] text-white' : 'text-zinc-300 hover:bg-white/[0.05]'
                    }`}
                  >
                    <div className="flex items-center space-x-2.5 min-w-0">
                      <FileCode className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                      <span className="font-medium truncate">
                        {renderHighlightedText(item.data.name, cleanQuery)}
                      </span>
                      <span className="text-[11px] text-zinc-400 truncate">
                        {renderHighlightedText(rel, cleanQuery)}
                      </span>
                    </div>
                    {item.recent && (
                      <span className="text-[10px] text-zinc-400 ml-2 shrink-0">recently opened</span>
                    )}
                  </button>
                )
              }

              return (
                <button
                  key={item.data.id}
                  onClick={() => executeItem(item)}
                  onMouseEnter={() => setSelectedIdx(idx)}
                  className={`w-full px-3.5 py-1.5 flex items-center justify-between text-left text-xs transition-colors ${
                    isSelected ? 'bg-[#04395e] text-white' : 'text-zinc-300 hover:bg-white/[0.05]'
                  }`}
                >
                  <div className="flex items-center space-x-2.5 min-w-0">
                    {item.data.icon}
                    <span className="truncate">{renderHighlightedText(item.data.label, cleanQuery)}</span>
                  </div>
                  {item.data.shortcut && (
                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/10 text-zinc-300 shrink-0">
                      {item.data.shortcut}
                    </span>
                  )}
                </button>
              )
            })
          )}
        </div>

        {/* Bottom Prefix Hints Bar */}
        <div className="px-3.5 py-1.5 border-t border-white/[0.06] bg-[#181818] flex items-center justify-between text-[10.5px] text-zinc-500">
          <div className="flex items-center space-x-3">
            <span><kbd className="text-zinc-300 font-mono">&gt;</kbd> Commands</span>
            <span><kbd className="text-zinc-300 font-mono">@</kbd> Symbols</span>
            <span><kbd className="text-zinc-300 font-mono">:</kbd> Go to Line</span>
            <span><kbd className="text-zinc-300 font-mono">?</kbd> Help</span>
          </div>
          <span>↑↓ Navigate · ↵ Open</span>
        </div>
      </div>
    </div>
  )
}
