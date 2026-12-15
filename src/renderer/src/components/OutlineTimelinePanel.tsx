import React, { useState, useEffect, useMemo } from 'react'
import { ChevronRight, ChevronDown, Code2, Box, Braces, GitCommit, Clock } from 'lucide-react'

interface OutlineSymbol {
  name: string
  kind: 'function' | 'class' | 'interface' | 'type' | 'const' | 'def'
  line: number
}

function parseOutlineSymbols(content: string): OutlineSymbol[] {
  const symbols: OutlineSymbol[] = []
  const lines = content.split(/\r?\n/)
  const patterns: { regex: RegExp; kind: OutlineSymbol['kind'] }[] = [
    { regex: /^\s*(?:export\s+)?(?:default\s+)?(?:async\s+)?function\s+([A-Za-z_$][\w$]*)/, kind: 'function' },
    { regex: /^\s*(?:export\s+)?(?:abstract\s+)?class\s+([A-Za-z_$][\w$]*)/, kind: 'class' },
    { regex: /^\s*(?:export\s+)?interface\s+([A-Za-z_$][\w$]*)/, kind: 'interface' },
    { regex: /^\s*(?:export\s+)?type\s+([A-Za-z_$][\w$]*)\s*=/, kind: 'type' },
    {
      regex: /^\s*(?:export\s+)?const\s+([A-Za-z_$][\w$]*)\s*(?::[^=]+)?=\s*(?:async\s*)?(?:\(|[A-Za-z_$][\w$]*\s*=>)/,
      kind: 'const'
    },
    { regex: /^\s*def\s+([A-Za-z_][\w]*)\s*\(/, kind: 'def' }
  ]
  for (let i = 0; i < lines.length; i++) {
    for (const p of patterns) {
      const m = lines[i].match(p.regex)
      if (m && m[1]) {
        symbols.push({ name: m[1], kind: p.kind, line: i + 1 })
        break
      }
    }
  }
  return symbols
}

export const OutlineTimelinePanel: React.FC<{
  projectPath: string | null
  activeFilePath: string | null
  activeFileContent: string
  onJumpToLine: (line: number) => void
}> = ({ projectPath, activeFilePath, activeFileContent, onJumpToLine }) => {
  const [showOutline, setShowOutline] = useState(false)
  const [showTimeline, setShowTimeline] = useState(false)
  const [timeline, setTimeline] = useState<
    { hash: string; shortHash: string; author: string; relativeDate: string; message: string }[]
  >([])

  const symbols = useMemo(() => parseOutlineSymbols(activeFileContent || ''), [activeFileContent])

  useEffect(() => {
    if (!showTimeline || !projectPath || !activeFilePath || !window.electronAPI?.gitGetFileHistory) {
      setTimeline([])
      return
    }
    window.electronAPI
      .gitGetFileHistory(projectPath, activeFilePath)
      .then((res) => setTimeline(res || []))
      .catch(() => setTimeline([]))
  }, [showTimeline, projectPath, activeFilePath])

  const renderSymbolIcon = (kind: OutlineSymbol['kind']) => {
    if (kind === 'class') return <Box className="w-3 h-3 text-amber-400 shrink-0" />
    if (kind === 'interface' || kind === 'type') return <Braces className="w-3 h-3 text-sky-400 shrink-0" />
    return <Code2 className="w-3 h-3 text-purple-400 shrink-0" />
  }

  return (
    <div className="border-t border-white/[0.06] shrink-0 select-none">
      {/* OUTLINE Section */}
      <button
        onClick={() => setShowOutline((v) => !v)}
        className="w-full flex items-center justify-between px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400 bg-white/[0.02] hover:bg-white/[0.05] border-b border-white/[0.05]"
      >
        <span className="flex items-center space-x-1">
          {showOutline ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
          <span>Outline</span>
        </span>
        {symbols.length > 0 && <span className="font-mono text-zinc-500">{symbols.length}</span>}
      </button>

      {showOutline && (
        <div className="max-h-36 overflow-y-auto py-1 border-b border-white/[0.05]">
          {!activeFilePath || symbols.length === 0 ? (
            <div className="px-4 py-1.5 text-[11px] text-zinc-500">
              {activeFilePath ? 'No symbols found in active editor.' : 'Open a file to view its outline.'}
            </div>
          ) : (
            symbols.map((sym) => (
              <button
                key={`${sym.name}:${sym.line}`}
                onClick={() => onJumpToLine(sym.line)}
                className="w-full flex items-center justify-between px-3 py-0.5 hover:bg-white/[0.06] text-left text-[11.5px] text-zinc-300"
              >
                <span className="flex items-center space-x-1.5 min-w-0">
                  {renderSymbolIcon(sym.kind)}
                  <span className="truncate">{sym.name}</span>
                </span>
                <span className="text-[10px] font-mono text-zinc-500 ml-2">:{sym.line}</span>
              </button>
            ))
          )}
        </div>
      )}

      {/* TIMELINE Section */}
      <button
        onClick={() => setShowTimeline((v) => !v)}
        className="w-full flex items-center justify-between px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-zinc-400 bg-white/[0.02] hover:bg-white/[0.05]"
      >
        <span className="flex items-center space-x-1">
          {showTimeline ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
          <span>Timeline</span>
        </span>
        {timeline.length > 0 && <span className="font-mono text-zinc-500">{timeline.length}</span>}
      </button>

      {showTimeline && (
        <div className="max-h-36 overflow-y-auto py-1 border-t border-white/[0.05]">
          {!activeFilePath || timeline.length === 0 ? (
            <div className="px-4 py-1.5 text-[11px] text-zinc-500">
              {activeFilePath ? 'No Git timeline entries for this file.' : 'Open a file to view its timeline.'}
            </div>
          ) : (
            timeline.map((item) => (
              <div
                key={item.hash}
                className="px-3 py-1 hover:bg-white/[0.05] text-[11px] flex items-start space-x-1.5"
                title={`${item.message}\n${item.author} · ${item.shortHash}`}
              >
                <GitCommit className="w-3 h-3 text-sky-400 mt-0.5 shrink-0" />
                <div className="min-w-0 flex-1">
                  <div className="text-zinc-200 truncate">{item.message}</div>
                  <div className="text-[10px] text-zinc-500 flex items-center space-x-1">
                    <Clock className="w-2.5 h-2.5" />
                    <span>{item.relativeDate}</span>
                    <span>·</span>
                    <span className="font-mono">{item.shortHash}</span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  )
}
