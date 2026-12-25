import React from 'react'
import { AlertCircle, AlertTriangle, Trash2, ExternalLink, X, Radio, ChevronUp, ChevronDown } from 'lucide-react'
import { TerminalPane } from './TerminalPane'
import { LiquidGlassTabs } from './LiquidGlassTabs'

export interface DiagnosticItem {
  filePath: string
  line: number
  column: number
  message: string
  severity: 'error' | 'warning' | 'info'
  source?: string
}

export interface OutputLogEntry {
  timestamp: string
  channel: string
  message: string
}

export type BottomPanelTab = 'problems' | 'output' | 'debug_console' | 'terminal' | 'ports'

interface BottomPanelProps {
  activeTab: BottomPanelTab
  onSelectTab: (tab: BottomPanelTab) => void
  onClose: () => void
  isMaximized?: boolean
  onToggleMaximize?: () => void
  bgColor: string
  tabsBg: string
  borderColor: string
  accentColor: string
  problems: DiagnosticItem[]
  onJumpToProblem: (filePath: string, line: number, column: number) => void
  outputLogs: OutputLogEntry[]
  onClearOutput: () => void
  detectedPorts: string[]
  onOpenPortInPreview: (url: string) => void
  terminalCommand?: { id: number; cmd: string } | null
  onFixTerminalError?: (errorContext: string) => void
}

export const BottomPanel: React.FC<BottomPanelProps> = ({
  activeTab,
  onSelectTab,
  onClose,
  isMaximized = false,
  onToggleMaximize,
  bgColor,
  tabsBg,
  borderColor,
  accentColor,
  problems,
  onJumpToProblem,
  outputLogs,
  onClearOutput,
  detectedPorts,
  onOpenPortInPreview,
  terminalCommand,
  onFixTerminalError
}) => {
  const [debugInput, setDebugInput] = React.useState('')
  const [debugLines, setDebugLines] = React.useState<Array<{ type: 'in' | 'out' | 'err'; text: string }>>([
    { type: 'out', text: 'OmniDev Debug Console ready. Evaluate JavaScript expressions below.' }
  ])
  const errorCount = problems.filter((p) => p.severity === 'error').length
  const warningCount = problems.filter((p) => p.severity === 'warning').length
  const isMac =
    (window.electronAPI?.platform ||
      (typeof navigator !== 'undefined' && navigator.platform.toLowerCase().includes('mac') ? 'darwin' : 'win32')) ===
    'darwin'

  const tabs: { id: BottomPanelTab; label: string; macLabel: string; badge?: number }[] = [
    { id: 'problems', label: 'PROBLEMS', macLabel: 'Problems', badge: problems.length },
    { id: 'output', label: 'OUTPUT', macLabel: 'Output' },
    { id: 'debug_console', label: 'DEBUG CONSOLE', macLabel: 'Debug' },
    { id: 'terminal', label: 'TERMINAL', macLabel: 'Terminal' },
    { id: 'ports', label: 'PORTS', macLabel: 'Ports', badge: detectedPorts.length }
  ]

  const handleEvalDebug = (e: React.FormEvent) => {
    e.preventDefault()
    const expr = debugInput.trim()
    if (!expr) return
    setDebugInput('')
    try {
      // eslint-disable-next-line no-new-func
      const result = new Function(`"use strict"; return (${expr})`)()
      const formatted =
        typeof result === 'object' ? JSON.stringify(result, null, 2) : String(result)
      setDebugLines((prev) => [...prev, { type: 'in', text: expr }, { type: 'out', text: formatted }])
    } catch (err: any) {
      setDebugLines((prev) => [
        ...prev,
        { type: 'in', text: expr },
        { type: 'err', text: err?.message || String(err) }
      ])
    }
  }

  return (
    <div className="h-full w-full flex flex-col overflow-hidden" style={{ backgroundColor: bgColor }}>
      {/* Bottom Panel Tab Strip (Apple Liquid Glass Sliding Pill on macOS | Underline Tabs on Windows) */}
      <div
        className={`${isMac ? 'h-9 px-2.5' : 'h-8 px-3'} border-b flex items-center justify-between shrink-0 select-none`}
        style={{ backgroundColor: tabsBg, borderColor }}
      >
        {isMac ? (
          <LiquidGlassTabs
            size="xs"
            activeId={activeTab}
            onSelect={onSelectTab}
            items={tabs.map((tab) => ({
              id: tab.id,
              label: tab.macLabel,
              badge: tab.badge,
              badgeVariant: tab.id === 'problems' && errorCount > 0 ? 'error' : 'default'
            }))}
          />
        ) : (
          <div className="flex items-center space-x-4 h-full">
            {tabs.map((tab) => {
              const isActive = activeTab === tab.id
              return (
                <button
                  key={tab.id}
                  onClick={() => onSelectTab(tab.id)}
                  className={`relative h-full flex items-center space-x-1.5 text-[11px] tracking-wide font-medium transition-colors ${
                    isActive ? 'text-zinc-100' : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <span>{tab.label}</span>
                  {typeof tab.badge === 'number' && tab.badge > 0 && (
                    <span
                      className={`px-1.5 py-0 rounded-full text-[9.5px] font-mono ${
                        tab.id === 'problems' && errorCount > 0
                          ? 'bg-red-500/25 text-red-300'
                          : 'bg-white/[0.1] text-zinc-300'
                      }`}
                    >
                      {tab.badge}
                    </span>
                  )}
                  {isActive && (
                    <span
                      className="absolute bottom-0 left-0 right-0 h-[1.5px]"
                      style={{ backgroundColor: accentColor }}
                    />
                  )}
                </button>
              )
            })}
          </div>
        )}

        <div className="flex items-center space-x-1">
          {activeTab === 'output' && (
            <button
              onClick={onClearOutput}
              title="Clear Output"
              className="p-1 rounded-md text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.08]"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
          {onToggleMaximize && (
            <button
              onClick={onToggleMaximize}
              title={isMaximized ? 'Restore Panel Size' : 'Maximize Panel Size'}
              className="p-1 rounded-md text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.08]"
            >
              {isMaximized ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
            </button>
          )}
          <button
            onClick={onClose}
            title="Close Panel (⌘J)"
            className="p-1 rounded-md text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.08]"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Panel Body — keep TerminalPane mounted so PTY shells persist */}
      <div className="flex-1 overflow-hidden relative">
        <div className={activeTab === 'terminal' ? 'h-full w-full' : 'hidden'}>
          <TerminalPane
            bgColor={bgColor}
            accentColor={accentColor}
            externalCommand={terminalCommand}
            onFixErrorWithAi={onFixTerminalError}
          />
        </div>

        {activeTab === 'debug_console' && (
          <div className="h-full flex flex-col overflow-hidden font-mono text-[11.5px]">
            <div className="flex-1 overflow-y-auto p-2.5 space-y-1">
              {debugLines.map((line, i) => (
                <div
                  key={i}
                  className={
                    line.type === 'in'
                      ? 'text-[#3794ff]'
                      : line.type === 'err'
                      ? 'text-[#f14c4c]'
                      : 'text-[#cccccc] whitespace-pre-wrap'
                  }
                >
                  {line.type === 'in' ? `> ${line.text}` : line.text}
                </div>
              ))}
            </div>
            <form
              onSubmit={handleEvalDebug}
              className="border-t border-white/[0.08] px-2.5 py-1.5 flex items-center space-x-2 shrink-0"
            >
              <span className="text-[#3794ff] font-bold">&gt;</span>
              <input
                type="text"
                value={debugInput}
                onChange={(e) => setDebugInput(e.target.value)}
                placeholder="Evaluate expression in Debug Console (e.g. 2 + 2, Date.now())"
                className="flex-1 bg-transparent text-[#cccccc] placeholder-[#6e7681] outline-none"
              />
            </form>
          </div>
        )}

        {activeTab === 'problems' && (
          <div className="h-full overflow-y-auto p-2 text-xs">
            {problems.length === 0 ? (
              <div className="h-full flex items-center justify-center text-zinc-500 text-[11.5px]">
                No problems have been detected in the workspace.
              </div>
            ) : (
              <div className="space-y-0.5">
                <div className="px-2 pb-1.5 text-[11px] text-zinc-400 flex items-center space-x-3">
                  <span className="flex items-center space-x-1 text-red-400">
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span>{errorCount} Errors</span>
                  </span>
                  <span className="flex items-center space-x-1 text-amber-400">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>{warningCount} Warnings</span>
                  </span>
                </div>
                {problems.map((p, i) => (
                  <button
                    key={`${p.filePath}:${p.line}:${p.column}:${i}`}
                    onClick={() => onJumpToProblem(p.filePath, p.line, p.column)}
                    className="w-full flex items-center space-x-2 px-2 py-1 hover:bg-white/[0.06] rounded text-left"
                  >
                    {p.severity === 'error' ? (
                      <AlertCircle className="w-3.5 h-3.5 text-red-400 shrink-0" />
                    ) : (
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                    )}
                    <span className="text-zinc-200 truncate">{p.message}</span>
                    {p.source && <span className="text-zinc-500 font-mono text-[10.5px] shrink-0">[{p.source}]</span>}
                    <span className="ml-auto text-zinc-500 font-mono text-[10.5px] shrink-0">
                      {p.filePath.split('/').pop()} ({p.line}, {p.column})
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'output' && (
          <div className="h-full overflow-y-auto p-2.5 font-mono text-[11px] space-y-1">
            {outputLogs.length === 0 ? (
              <div className="text-zinc-500">No output messages yet.</div>
            ) : (
              outputLogs.map((entry, idx) => (
                <div key={idx} className="flex items-start space-x-2 leading-relaxed">
                  <span className="text-zinc-500 shrink-0">[{entry.timestamp}]</span>
                  <span className="text-sky-400 shrink-0">[{entry.channel}]</span>
                  <span className="text-zinc-300 break-all">{entry.message}</span>
                </div>
              ))
            )}
          </div>
        )}

        {activeTab === 'ports' && (
          <div className="h-full overflow-y-auto p-3 text-xs">
            {detectedPorts.length === 0 ? (
              <div className="h-full flex items-center justify-center text-zinc-500 text-[11.5px]">
                No local dev servers detected yet. Start a server in Terminal to see forwarded ports here.
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/[0.08] text-[10.5px] uppercase tracking-wider text-zinc-500">
                    <th className="py-1.5 px-2">Port</th>
                    <th className="py-1.5 px-2">Local Address</th>
                    <th className="py-1.5 px-2 text-right">Action</th>
                  </tr>
                </thead>
                <tbody>
                  {detectedPorts.map((url) => {
                    const portMatch = url.match(/:(\d+)/)
                    const port = portMatch ? portMatch[1] : '80'
                    return (
                      <tr key={url} className="border-b border-white/[0.04] hover:bg-white/[0.04]">
                        <td className="py-1.5 px-2 font-mono text-emerald-400 flex items-center space-x-1.5">
                          <Radio className="w-3 h-3 animate-pulse" />
                          <span>{port}</span>
                        </td>
                        <td className="py-1.5 px-2 font-mono text-zinc-300">{url}</td>
                        <td className="py-1.5 px-2 text-right">
                          <button
                            onClick={() => onOpenPortInPreview(url)}
                            className="inline-flex items-center space-x-1 px-2 py-0.5 rounded bg-[#0078d4]/80 hover:bg-[#0078d4] text-white text-[11px]"
                          >
                            <ExternalLink className="w-3 h-3" />
                            <span>Open Preview</span>
                          </button>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
