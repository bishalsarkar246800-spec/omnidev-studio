import React from 'react'
import { AlertCircle, AlertTriangle, Trash2, ExternalLink, X, Radio, ChevronUp, ChevronDown, RefreshCw, Skull } from 'lucide-react'
import { TerminalPane } from './TerminalPane'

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
  const [activePorts, setActivePorts] = React.useState<
    Array<{ port: number; pid: number; processName: string; address: string; url: string }>
  >([])
  const [portsLoading, setPortsLoading] = React.useState(false)
  const [portError, setPortError] = React.useState<string | null>(null)
  const [killingPid, setKillingPid] = React.useState<number | null>(null)

  const refreshActivePorts = React.useCallback(async () => {
    if (!window.electronAPI?.portsListActive) return
    setPortsLoading(true)
    setPortError(null)
    try {
      const res = await window.electronAPI.portsListActive()
      setActivePorts(res.ports || [])
      if (res.error) setPortError(res.error)
    } catch (e: any) {
      setPortError(e?.message || 'Failed to scan ports')
    } finally {
      setPortsLoading(false)
    }
  }, [])

  React.useEffect(() => {
    if (activeTab === 'ports') {
      refreshActivePorts()
    }
  }, [activeTab, refreshActivePorts])

  const handleKillPortProcess = async (pid: number) => {
    if (!window.electronAPI?.portsKillProcess) return
    setKillingPid(pid)
    try {
      const res = await window.electronAPI.portsKillProcess(pid)
      if (!res.ok && res.error) {
        setPortError(res.error)
      } else {
        setTimeout(() => refreshActivePorts(), 300)
      }
    } finally {
      setKillingPid(null)
    }
  }

  const errorCount = problems.filter((p) => p.severity === 'error').length
  const warningCount = problems.filter((p) => p.severity === 'warning').length

  const totalPortsBadge = Math.max(detectedPorts.length, activePorts.length)

  const tabs: { id: BottomPanelTab; label: string; badge?: number }[] = [
    { id: 'problems', label: 'PROBLEMS', badge: problems.length },
    { id: 'output', label: 'OUTPUT' },
    { id: 'debug_console', label: 'DEBUG CONSOLE' },
    { id: 'terminal', label: 'TERMINAL' },
    { id: 'ports', label: 'PORTS', badge: totalPortsBadge }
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
      {/* VS Code Bottom Panel Tab Strip */}
      <div
        className="h-8 border-b px-3 flex items-center justify-between shrink-0 select-none"
        style={{ backgroundColor: tabsBg, borderColor }}
      >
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
          <div className="h-full overflow-y-auto p-3 text-xs space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="text-[11px] text-zinc-400">
                Live Listening TCP Ports &amp; Terminal Servers
              </div>
              <button
                onClick={refreshActivePorts}
                disabled={portsLoading}
                className="inline-flex items-center space-x-1 px-2 py-0.5 rounded bg-white/[0.06] hover:bg-white/[0.12] text-zinc-200 text-[11px] disabled:opacity-50"
              >
                <RefreshCw className={`w-3 h-3 ${portsLoading ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </button>
            </div>

            {portError && (
              <div className="px-2.5 py-1.5 rounded bg-red-500/10 border border-red-500/30 text-red-300 text-[11px]">
                {portError}
              </div>
            )}

            {activePorts.length === 0 && detectedPorts.length === 0 ? (
              <div className="h-32 flex items-center justify-center text-zinc-500 text-[11.5px]">
                No listening local ports detected. Start a server or click Refresh to scan.
              </div>
            ) : (
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/[0.08] text-[10.5px] uppercase tracking-wider text-zinc-500">
                    <th className="py-1.5 px-2">Port</th>
                    <th className="py-1.5 px-2">Process</th>
                    <th className="py-1.5 px-2">PID</th>
                    <th className="py-1.5 px-2">Local Address</th>
                    <th className="py-1.5 px-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {activePorts.map((item) => (
                    <tr
                      key={`${item.port}-${item.pid}`}
                      className="border-b border-white/[0.04] hover:bg-white/[0.04]"
                    >
                      <td className="py-1.5 px-2 font-mono text-emerald-400 flex items-center space-x-1.5">
                        <Radio className="w-3 h-3 animate-pulse" />
                        <span>{item.port}</span>
                      </td>
                      <td className="py-1.5 px-2 font-mono text-zinc-200">{item.processName}</td>
                      <td className="py-1.5 px-2 font-mono text-zinc-400">{item.pid}</td>
                      <td className="py-1.5 px-2 font-mono text-zinc-300">{item.url}</td>
                      <td className="py-1.5 px-2 text-right space-x-1.5">
                        <button
                          onClick={() => onOpenPortInPreview(item.url)}
                          className="inline-flex items-center space-x-1 px-2 py-0.5 rounded bg-[#0078d4]/80 hover:bg-[#0078d4] text-white text-[11px]"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>Preview</span>
                        </button>
                        <button
                          onClick={() => handleKillPortProcess(item.pid)}
                          disabled={killingPid === item.pid}
                          className="inline-flex items-center space-x-1 px-2 py-0.5 rounded bg-red-500/20 hover:bg-red-500/35 text-red-300 border border-red-500/30 text-[11px] disabled:opacity-40"
                          title={`Terminate PID ${item.pid}`}
                        >
                          <Skull className="w-3 h-3" />
                          <span>{killingPid === item.pid ? 'Killing...' : 'Kill'}</span>
                        </button>
                      </td>
                    </tr>
                  ))}
                  {detectedPorts
                    .filter((url) => {
                      const m = url.match(/:(\d+)/)
                      const p = m ? Number(m[1]) : 80
                      return !activePorts.some((ap) => ap.port === p)
                    })
                    .map((url) => {
                      const portMatch = url.match(/:(\d+)/)
                      const port = portMatch ? portMatch[1] : '80'
                      return (
                        <tr key={url} className="border-b border-white/[0.04] hover:bg-white/[0.04]">
                          <td className="py-1.5 px-2 font-mono text-emerald-400 flex items-center space-x-1.5">
                            <Radio className="w-3 h-3 animate-pulse" />
                            <span>{port}</span>
                          </td>
                          <td className="py-1.5 px-2 font-mono text-zinc-400">terminal</td>
                          <td className="py-1.5 px-2 font-mono text-zinc-500">—</td>
                          <td className="py-1.5 px-2 font-mono text-zinc-300">{url}</td>
                          <td className="py-1.5 px-2 text-right">
                            <button
                              onClick={() => onOpenPortInPreview(url)}
                              className="inline-flex items-center space-x-1 px-2 py-0.5 rounded bg-[#0078d4]/80 hover:bg-[#0078d4] text-white text-[11px]"
                            >
                              <ExternalLink className="w-3 h-3" />
                              <span>Preview</span>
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
