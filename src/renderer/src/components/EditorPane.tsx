import React, { useEffect, useState } from 'react'
import Editor from '@monaco-editor/react'
import { Group, Panel, Separator } from 'react-resizable-panels'
import { ChevronRight, FileText, Layers, X, BookOpen, Folder } from 'lucide-react'
import type { ThemeTokens } from '../services/themes'
import { registerAllThemes, applyMonacoTheme } from '../services/themes'
import { registerAiInlineCompletions, setAiAutocompleteEnabled } from '../services/aiAutocomplete'
import type { EditorPreferences } from './SettingsEditorTab'
import { MarkdownPreviewPane } from './MarkdownPreviewPane'

export interface EditorPaneProps {
  theme: ThemeTokens
  selectedTheme: string
  projectPath: string | null
  activeFilePath: string | null
  splitFilePath: string | null
  openTabs: string[]
  fileContents: Record<string, string>
  languageOverrides?: Record<string, string>
  editorPrefs: EditorPreferences
  autocompleteEnabled: boolean
  editorRef: React.MutableRefObject<any>
  pendingJumpRef: React.MutableRefObject<{ filePath: string; line: number; column: number } | null>
  onChangeFileContent: (filePath: string, value: string, markDirty?: boolean) => void
  onValidate: (filePath: string, markers: any[]) => void
  onCursorPositionChange: (pos: { line: number; column: number }) => void
  onChangeSplitFile: (filePath: string | null) => void
  onSelectFile?: (filePath: string) => void
  onOpenWelcome: () => void
  onTriggerInlineEdit?: () => void
  onSelectLanguage?: () => void
}

const MONACO_FONT_FAMILY = "'JetBrains Mono', 'Fira Code', Menlo, Monaco, 'Courier New', monospace"

export const EditorPane: React.FC<EditorPaneProps> = ({
  theme,
  selectedTheme,
  projectPath,
  activeFilePath,
  splitFilePath,
  openTabs,
  fileContents,
  languageOverrides = {},
  editorPrefs,
  autocompleteEnabled,
  editorRef,
  pendingJumpRef,
  onChangeFileContent,
  onValidate,
  onCursorPositionChange,
  onChangeSplitFile,
  onSelectFile,
  onOpenWelcome,
  onTriggerInlineEdit,
  onSelectLanguage
}) => {
  const [showMarkdownPreview, setShowMarkdownPreview] = useState(false)
  const [crumbDropdown, setCrumbDropdown] = useState<{
    idx: number
    items: Array<{ name: string; path: string; isDirectory: boolean }>
  } | null>(null)

  useEffect(() => {
    setAiAutocompleteEnabled(autocompleteEnabled)
  }, [autocompleteEnabled])

  useEffect(() => {
    setCrumbDropdown(null)
    if (!activeFilePath?.toLowerCase().endsWith('.md')) {
      setShowMarkdownPreview(false)
    }
  }, [activeFilePath])

  // Auto-focus Monaco editor whenever the active file tab changes so the blinking cursor is immediately visible
  useEffect(() => {
    if (!activeFilePath) return
    const focusNow = () => {
      if (editorRef.current) {
        editorRef.current.focus()
        const pos = editorRef.current.getPosition?.()
        if (pos) {
          onCursorPositionChange({ line: pos.lineNumber, column: pos.column })
        }
      }
    }
    const frameId = requestAnimationFrame(focusNow)
    const timerId = window.setTimeout(focusNow, 80)
    return () => {
      cancelAnimationFrame(frameId)
      window.clearTimeout(timerId)
    }
  }, [activeFilePath])

  const workspaceRootName = projectPath
    ? projectPath.split('/').pop() || 'OmniDev Studio'
    : 'OmniDev Studio'

  const breadcrumbSegments = activeFilePath
    ? activeFilePath.startsWith('/')
      ? activeFilePath.split('/').filter(Boolean)
      : [workspaceRootName, activeFilePath]
    : []

  const handleBreadcrumbClick = async (idx: number) => {
    if (!activeFilePath || !activeFilePath.startsWith('/')) return
    if (crumbDropdown?.idx === idx) {
      setCrumbDropdown(null)
      return
    }
    // Clicking a directory segment opens its children; clicking the file segment opens its parent folder
    const dirSegments =
      idx === breadcrumbSegments.length - 1
        ? breadcrumbSegments.slice(0, idx)
        : breadcrumbSegments.slice(0, idx + 1)
    const targetDir = '/' + dirSegments.join('/')
    try {
      const entries = await window.electronAPI?.readDirectory(targetDir)
      if (entries && entries.length > 0) {
        setCrumbDropdown({
          idx,
          items: entries.slice(0, 30).map((e: any) => ({
            name: e.name,
            path: e.path,
            isDirectory: e.isDirectory
          }))
        })
      }
    } catch {}
  }

  const buildEditorOptions = (minimapEnabled: boolean) => ({
    fontFamily: MONACO_FONT_FAMILY,
    fontSize: editorPrefs.fontSize || 13,
    lineHeight: 20,
    tabSize: editorPrefs.tabSize || 4,
    insertSpaces: true,
    wordWrap: editorPrefs.wordWrap,
    lineNumbers: editorPrefs.lineNumbers,
    cursorBlinking: editorPrefs.cursorBlinking || ('expand' as const),
    cursorSmoothCaretAnimation: 'on' as const,
    cursorStyle: editorPrefs.cursorStyle || ('line' as const),
    cursorWidth: 2,
    renderLineHighlight: 'all' as const,
    inlineSuggest: { enabled: autocompleteEnabled },
    quickSuggestions: autocompleteEnabled,
    suggestOnTriggerCharacters: autocompleteEnabled,
    automaticLayout: true,
    minimap: { enabled: minimapEnabled },
    scrollBeyondLastLine: false,
    padding: { top: 8 }
  })

  const handleMainEditorMount = (editor: any) => {
    editorRef.current = editor
    editor.onDidChangeCursorPosition((ev: any) => {
      onCursorPositionChange({ line: ev.position.lineNumber, column: ev.position.column })
    })

    if (pendingJumpRef.current && pendingJumpRef.current.filePath === activeFilePath) {
      const { line, column } = pendingJumpRef.current
      editor.revealPositionInCenter({ lineNumber: line, column })
      editor.setPosition({ lineNumber: line, column })
      pendingJumpRef.current = null
    }

    requestAnimationFrame(() => editor.focus())
    window.setTimeout(() => editor.focus(), 80)
  }

  if (!activeFilePath) {
    return (
      <div
        className="h-full flex flex-col items-center justify-center space-y-3 select-none"
        style={{ backgroundColor: theme.editorBg }}
      >
        <Layers className="w-8 h-8 text-[#858585]/70" strokeWidth={1.5} />
        <p className="text-[13px] text-[#858585]">Select or create a file in Explorer to start coding</p>
        <div className="flex items-center space-x-2">
          <span className="text-[11px] px-2 py-0.5 rounded-[6px] bg-black/30 text-[#cccccc] border border-white/[0.08]">
            Theme: {theme.name}
          </span>
          <button
            onClick={onOpenWelcome}
            className="text-[11px] px-2.5 py-0.5 rounded-[6px] bg-[#0078d4] hover:bg-[#026ec1] text-white transition-colors"
          >
            Open Welcome Page
          </button>
        </div>
      </div>
    )
  }

  const isEmptyDocument = (fileContents[activeFilePath] || '').length === 0
  const isMarkdownFile = activeFilePath.toLowerCase().endsWith('.md')
  const activeLanguageOverride = languageOverrides[activeFilePath]

  const renderGhostHint = () => {
    if (!isEmptyDocument) return null
    return (
      <div
        className="pointer-events-none absolute top-[8px] left-[66px] right-4 z-10 text-[13px] leading-[20px] italic text-[#6e7681] font-mono select-none truncate"
        aria-hidden="true"
      >
        <button
          type="button"
          onClick={() => onTriggerInlineEdit?.()}
          className="pointer-events-auto text-[#4daafc] hover:underline italic"
        >
          Generate code (⌘I)
        </button>
        <span>, or </span>
        <button
          type="button"
          onClick={() => onSelectLanguage?.()}
          className="pointer-events-auto text-[#4daafc] hover:underline italic"
        >
          select a language (⌘K M)
        </button>
        <span>. Start typing to dismiss.</span>
      </div>
    )
  }

  return (
    <div
      className="flex flex-col h-full w-full overflow-hidden relative"
      onClick={() => crumbDropdown && setCrumbDropdown(null)}
    >
      {/* Interactive VS Code Breadcrumbs Bar + Markdown Preview Toggle */}
      <div
        className="h-[24px] border-b px-3 flex items-center justify-between text-[12px] text-[#858585] shrink-0 select-none relative"
        style={{ backgroundColor: theme.editorBg, borderColor: 'rgba(255, 255, 255, 0.08)' }}
      >
        <div className="flex items-center space-x-1 overflow-x-auto no-scrollbar min-w-0">
          {breadcrumbSegments.map((seg, idx, arr) => (
            <React.Fragment key={`${seg}-${idx}`}>
              {idx > 0 && <ChevronRight className="w-3 h-3 text-[#6e6e6e] shrink-0" />}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  handleBreadcrumbClick(idx)
                }}
                className={`flex items-center space-x-1 px-1 py-0.5 rounded-[4px] hover:bg-white/[0.08] transition-colors truncate ${
                  idx === arr.length - 1
                    ? 'text-[#cccccc] font-normal'
                    : 'text-[#858585] hover:text-[#cccccc]'
                }`}
              >
                {idx === arr.length - 1 && (
                  <FileText className="w-3 h-3 text-[#858585] shrink-0" strokeWidth={1.6} />
                )}
                <span className="truncate">{seg}</span>
              </button>
            </React.Fragment>
          ))}
        </div>

        {isMarkdownFile && (
          <button
            onClick={() => setShowMarkdownPreview((v) => !v)}
            title="Open Markdown Preview to the Side"
            className={`ml-2 px-1.5 py-0.5 rounded-[4px] flex items-center space-x-1 text-[11px] shrink-0 transition-colors ${
              showMarkdownPreview
                ? 'bg-[#0078d4]/25 text-[#4daafc]'
                : 'text-[#858585] hover:text-white hover:bg-white/[0.08]'
            }`}
          >
            <BookOpen className="w-3 h-3" />
            <span>Preview</span>
          </button>
        )}

        {/* Interactive Breadcrumb Sibling Dropdown */}
        {crumbDropdown && (
          <div
            className="absolute left-3 top-6 z-40 w-60 max-h-64 overflow-y-auto glass-popover p-1 text-[12px]"
            onClick={(e) => e.stopPropagation()}
          >
            {crumbDropdown.items.map((item) => (
              <button
                key={item.path}
                onClick={() => {
                  setCrumbDropdown(null)
                  if (!item.isDirectory) {
                    onSelectFile?.(item.path)
                  }
                }}
                className="w-full px-2 py-1 rounded-[5px] flex items-center space-x-2 text-left text-[#cccccc] hover:bg-[#0078d4] hover:text-white transition-colors"
              >
                {item.isDirectory ? (
                  <Folder className="w-3.5 h-3.5 text-[#90a4ae] shrink-0" />
                ) : (
                  <FileText className="w-3.5 h-3.5 text-[#858585] shrink-0" />
                )}
                <span className="truncate">{item.name}</span>
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Monaco Editor Canvas (Single, Split, or Markdown Side Preview) */}
      <div className="flex-1 w-full overflow-hidden relative" style={{ backgroundColor: theme.editorBg }}>
        {showMarkdownPreview && isMarkdownFile ? (
          <Group orientation="horizontal" className="h-full w-full">
            <Panel defaultSize="50%" minSize="25%" className="h-full overflow-hidden relative">
              {renderGhostHint()}
              <Editor
                height="100%"
                path={activeFilePath}
                language={activeLanguageOverride}
                value={fileContents[activeFilePath] || ''}
                onChange={(value) => onChangeFileContent(activeFilePath, value || '', true)}
                theme={selectedTheme}
                onValidate={(markers) => onValidate(activeFilePath, markers)}
                beforeMount={(m) => {
                  registerAllThemes(m)
                  applyMonacoTheme(m, selectedTheme)
                  registerAiInlineCompletions(m)
                }}
                onMount={handleMainEditorMount}
                options={buildEditorOptions(false)}
              />
            </Panel>
            <Separator className="w-[1px] bg-white/[0.08] hover:w-[3px] hover:bg-[#0078d4] transition-all cursor-col-resize select-none" />
            <Panel defaultSize="50%" minSize="25%" className="h-full overflow-hidden">
              <MarkdownPreviewPane
                fileName={activeFilePath.split('/').pop() || 'Markdown'}
                content={fileContents[activeFilePath] || ''}
                onClose={() => setShowMarkdownPreview(false)}
              />
            </Panel>
          </Group>
        ) : splitFilePath ? (
          <Group orientation="horizontal" className="h-full w-full">
            <Panel defaultSize="50%" minSize="25%" className="h-full overflow-hidden relative">
              {renderGhostHint()}
              <Editor
                height="100%"
                path={activeFilePath}
                language={activeLanguageOverride}
                value={fileContents[activeFilePath] || ''}
                onChange={(value) => onChangeFileContent(activeFilePath, value || '', true)}
                theme={selectedTheme}
                onValidate={(markers) => onValidate(activeFilePath, markers)}
                beforeMount={(m) => {
                  registerAllThemes(m)
                  applyMonacoTheme(m, selectedTheme)
                  registerAiInlineCompletions(m)
                }}
                onMount={handleMainEditorMount}
                options={buildEditorOptions(editorPrefs.minimap)}
              />
            </Panel>
            <Separator className="w-[1px] bg-white/[0.08] hover:w-[3px] hover:bg-[#0078d4] transition-all cursor-col-resize select-none" />
            <Panel defaultSize="50%" minSize="25%" className="h-full flex flex-col overflow-hidden">
              <div
                className="h-[35px] border-b px-2.5 flex items-center justify-between text-[12px] shrink-0"
                style={{ backgroundColor: theme.tabsBg, borderColor: 'rgba(255, 255, 255, 0.08)' }}
              >
                <div className="flex items-center space-x-2 min-w-0">
                  <span className="text-[#cccccc] font-medium truncate">
                    {splitFilePath.split('/').pop()}
                  </span>
                  {openTabs.length > 1 && (
                    <select
                      value={splitFilePath}
                      onChange={(e) => onChangeSplitFile(e.target.value)}
                      className="bg-[#252526] border border-white/[0.1] rounded-[6px] px-1.5 py-0.5 text-[11px] text-[#cccccc] outline-none max-w-[140px]"
                      title="Switch split editor file"
                    >
                      {openTabs.map((t) => (
                        <option key={t} value={t} className="bg-[#181818] text-[#cccccc]">
                          {t.split('/').pop()}
                        </option>
                      ))}
                    </select>
                  )}
                </div>
                <button
                  onClick={() => onChangeSplitFile(null)}
                  title="Close Split Editor"
                  className="p-0.5 rounded text-[#858585] hover:text-white hover:bg-white/[0.08]"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
              <div className="flex-1 overflow-hidden">
                <Editor
                  height="100%"
                  path={`split://${splitFilePath}`}
                  language={languageOverrides[splitFilePath]}
                  value={fileContents[splitFilePath] || ''}
                  onChange={(value) => onChangeFileContent(splitFilePath, value || '', true)}
                  theme={selectedTheme}
                  beforeMount={(m) => {
                    registerAllThemes(m)
                    applyMonacoTheme(m, selectedTheme)
                    registerAiInlineCompletions(m)
                  }}
                  options={buildEditorOptions(false)}
                />
              </div>
            </Panel>
          </Group>
        ) : (
          <>
            {renderGhostHint()}
            <Editor
              height="100%"
              path={activeFilePath}
              language={activeLanguageOverride}
              value={fileContents[activeFilePath] || ''}
              onChange={(value) => onChangeFileContent(activeFilePath, value || '', true)}
              theme={selectedTheme}
              onValidate={(markers) => onValidate(activeFilePath, markers)}
              beforeMount={(m) => {
                registerAllThemes(m)
                applyMonacoTheme(m, selectedTheme)
                registerAiInlineCompletions(m)
              }}
              onMount={handleMainEditorMount}
              options={buildEditorOptions(editorPrefs.minimap)}
            />
          </>
        )}
      </div>
    </div>
  )
}
