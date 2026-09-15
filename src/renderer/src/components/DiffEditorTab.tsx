import React, { useState } from 'react'
import { DiffEditor } from '@monaco-editor/react'
import { GitCompare, Columns2, AlignJustify, X } from 'lucide-react'
import { registerAllThemes, applyMonacoTheme } from '../services/themes'

interface DiffEditorTabProps {
  filePath: string
  originalContent: string
  modifiedContent: string
  themeId: string
  onClose: () => void
}

function guessMonacoLang(filePath: string): string {
  const lower = filePath.toLowerCase()
  if (lower.endsWith('.tsx')) return 'typescript'
  if (lower.endsWith('.ts')) return 'typescript'
  if (lower.endsWith('.jsx') || lower.endsWith('.js')) return 'javascript'
  if (lower.endsWith('.py')) return 'python'
  if (lower.endsWith('.json')) return 'json'
  if (lower.endsWith('.css') || lower.endsWith('.scss')) return 'css'
  if (lower.endsWith('.html')) return 'html'
  if (lower.endsWith('.md')) return 'markdown'
  if (lower.endsWith('.cpp') || lower.endsWith('.cc') || lower.endsWith('.h')) return 'cpp'
  return 'plaintext'
}

export const DiffEditorTab: React.FC<DiffEditorTabProps> = ({
  filePath,
  originalContent,
  modifiedContent,
  themeId,
  onClose
}) => {
  const [renderSideBySide, setRenderSideBySide] = useState(true)
  const fileName = filePath.split('/').pop() || filePath

  return (
    <div className="flex flex-col h-full w-full overflow-hidden bg-[#1f1f1f]">
      {/* Diff Header */}
      <div className="h-[30px] px-3 border-b border-white/[0.08] bg-[#181818] flex items-center justify-between text-[12px] shrink-0 select-none">
        <div className="flex items-center space-x-2 min-w-0">
          <GitCompare className="w-3.5 h-3.5 text-[#e2c08d] shrink-0" />
          <span className="text-[#cccccc] font-medium truncate">{fileName}</span>
          <span className="text-[11px] text-[#858585] truncate">(HEAD ↔ Working Tree)</span>
        </div>

        <div className="flex items-center space-x-1 shrink-0">
          <button
            onClick={() => setRenderSideBySide((v) => !v)}
            className="flex items-center space-x-1 px-2 py-0.5 rounded-[5px] text-[11px] text-[#cccccc] hover:bg-white/[0.1] transition-colors"
            title="Toggle Side-by-Side / Inline Diff"
          >
            {renderSideBySide ? (
              <>
                <AlignJustify className="w-3 h-3" />
                <span>Inline</span>
              </>
            ) : (
              <>
                <Columns2 className="w-3 h-3" />
                <span>Side-by-Side</span>
              </>
            )}
          </button>
          <button
            onClick={onClose}
            className="p-1 rounded-[5px] text-[#858585] hover:text-white hover:bg-white/[0.08]"
            title="Close Diff Editor"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Monaco DiffEditor */}
      <div className="flex-1 w-full overflow-hidden">
        <DiffEditor
          height="100%"
          original={originalContent}
          modified={modifiedContent}
          language={guessMonacoLang(filePath)}
          theme={themeId}
          beforeMount={(m) => {
            registerAllThemes(m)
            applyMonacoTheme(m, themeId)
          }}
          options={{
            readOnly: true,
            renderSideBySide,
            fontFamily: "'JetBrains Mono', 'Fira Code', Menlo, Monaco, 'Courier New', monospace",
            fontSize: 13,
            lineHeight: 20,
            minimap: { enabled: false },
            scrollBeyondLastLine: false,
            automaticLayout: true
          }}
        />
      </div>
    </div>
  )
}
