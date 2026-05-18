import React, { useEffect } from 'react'
import Editor from '@monaco-editor/react'
import { Group, Panel, Separator } from 'react-resizable-panels'
import { ChevronRight, FileText, Layers, X } from 'lucide-react'
import type { ThemeTokens } from '../services/themes'
import { registerAllThemes, applyMonacoTheme } from '../services/themes'
import type { EditorPreferences } from './SettingsEditorTab'

export interface EditorPaneProps {
  theme: ThemeTokens
  selectedTheme: string
  projectPath: string | null
  activeFilePath: string | null
  splitFilePath: string | null
  openTabs: string[]
  fileContents: Record<string, string>
  editorPrefs: EditorPreferences
  autocompleteEnabled: boolean
  editorRef: React.MutableRefObject<any>
  pendingJumpRef: React.MutableRefObject<{ filePath: string; line: number; column: number } | null>
  onChangeFileContent: (filePath: string, value: string, markDirty?: boolean) => void
  onValidate: (filePath: string, markers: any[]) => void
  onCursorPositionChange: (pos: { line: number; column: number }) => void
  onChangeSplitFile: (filePath: string | null) => void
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
  editorPrefs,
  autocompleteEnabled,
  editorRef,
  pendingJumpRef,
  onChangeFileContent,
  onValidate,
  onCursorPositionChange,
  onChangeSplitFile,
  onOpenWelcome,
  onTriggerInlineEdit,
  onSelectLanguage
}) => {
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

  const buildEditorOptions = (minimapEnabled: boolean) => ({
    fontFamily: MONACO_FONT_FAMILY,
    fontSize: editorPrefs.fontSize || 13,
    lineHeight: 20,
    tabSize: editorPrefs.tabSize || 4,
    insertSpaces: true,
    wordWrap: editorPrefs.wordWrap,
    lineNumbers: editorPrefs.lineNumbers,
    cursorBlinking: 'smooth' as const,
    cursorSmoothCaretAnimation: 'on' as const,
    cursorStyle: 'line' as const,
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

    // Immediately focus editor so the blinking cursor is visible and ready to type without clicking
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
          <span className="text-[11px] px-2 py-0.5 rounded-[3px] bg-black/30 text-[#cccccc] border border-[#2b2b2b]">
            Theme: {theme.name}
          </span>
          <button
            onClick={onOpenWelcome}
            className="text-[11px] px-2.5 py-0.5 rounded-[3px] bg-[#0078d4] hover:bg-[#1084d8] text-white transition-colors"
          >
            Open Welcome Page
          </button>
        </div>
      </div>
    )
  }

  const isEmptyDocument = (fileContents[activeFilePath] || '').length === 0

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
          className="pointer-events-auto text-[#3794ff] hover:underline italic"
        >
          Generate code (⌘I)
        </button>
        <span>, or </span>
        <button
          type="button"
          onClick={() => onSelectLanguage?.()}
          className="pointer-events-auto text-[#3794ff] hover:underline italic"
        >
          select a language (⌘K M)
        </button>
        <span>. Start typing to dismiss.</span>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full w-full overflow-hidden">
      {/* VS Code Breadcrumbs Bar directly above line 1 */}
      <div
        className="h-[22px] border-b px-3 flex items-center space-x-1 text-[12px] text-[#858585] overflow-x-auto no-scrollbar shrink-0 select-none"
        style={{ backgroundColor: theme.editorBg, borderColor: theme.borderColor }}
      >
        {breadcrumbSegments.map((seg, idx, arr) => (
          <React.Fragment key={`${seg}-${idx}`}>
            {idx > 0 && <ChevronRight className="w-3 h-3 text-[#6e6e6e] shrink-0" />}
            {idx === arr.length - 1 && (
              <FileText className="w-3 h-3 text-[#858585] shrink-0 mr-0.5" strokeWidth={1.6} />
            )}
            <span
              className={
                idx === arr.length - 1
                  ? 'text-[#cccccc] font-normal truncate'
                  : 'text-[#858585] hover:text-[#cccccc] cursor-default truncate transition-colors'
              }
            >
              {seg}
            </span>
          </React.Fragment>
        ))}
      </div>

      {/* Monaco Editor Canvas (Single or Split) */}
      <div className="flex-1 w-full overflow-hidden relative" style={{ backgroundColor: theme.editorBg }}>
        {splitFilePath ? (
          <Group orientation="horizontal" className="h-full w-full">
            <Panel defaultSize="50%" minSize="25%" className="h-full overflow-hidden relative">
              {renderGhostHint()}
              <Editor
                height="100%"
                path={activeFilePath}
                value={fileContents[activeFilePath] || ''}
                onChange={(value) => onChangeFileContent(activeFilePath, value || '', true)}
                theme={selectedTheme}
                onValidate={(markers) => onValidate(activeFilePath, markers)}
                beforeMount={(m) => {
                  registerAllThemes(m)
                  applyMonacoTheme(m, selectedTheme)
                }}
                onMount={handleMainEditorMount}
                options={buildEditorOptions(editorPrefs.minimap)}
              />
            </Panel>
            <Separator className="w-[1px] bg-[#2b2b2b] hover:w-[3px] hover:bg-[#0078d4] transition-all cursor-col-resize select-none" />
            <Panel defaultSize="50%" minSize="25%" className="h-full flex flex-col overflow-hidden">
              <div
                className="h-[35px] border-b px-2.5 flex items-center justify-between text-[12px] shrink-0"
                style={{ backgroundColor: theme.tabsBg, borderColor: theme.borderColor }}
              >
                <div className="flex items-center space-x-2 min-w-0">
                  <span className="text-[#cccccc] font-medium truncate">
                    {splitFilePath.split('/').pop()}
                  </span>
                  {openTabs.length > 1 && (
                    <select
                      value={splitFilePath}
                      onChange={(e) => onChangeSplitFile(e.target.value)}
                      className="bg-[#252526] border border-[#2b2b2b] rounded px-1.5 py-0.5 text-[11px] text-[#cccccc] outline-none max-w-[140px]"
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
                  value={fileContents[splitFilePath] || ''}
                  onChange={(value) => onChangeFileContent(splitFilePath, value || '', true)}
                  theme={selectedTheme}
                  beforeMount={(m) => {
                    registerAllThemes(m)
                    applyMonacoTheme(m, selectedTheme)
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
              value={fileContents[activeFilePath] || ''}
              onChange={(value) => onChangeFileContent(activeFilePath, value || '', true)}
              theme={selectedTheme}
              onValidate={(markers) => onValidate(activeFilePath, markers)}
              beforeMount={(m) => {
                registerAllThemes(m)
                applyMonacoTheme(m, selectedTheme)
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
