import React, { useState, useEffect } from 'react'
import { Play, Bug, Terminal, RefreshCw, CircleDot } from 'lucide-react'

interface DebugPanelProps {
  projectPath: string | null
  onRunCommandInTerminal: (cmd: string) => void
}

export const DebugPanel: React.FC<DebugPanelProps> = ({ projectPath, onRunCommandInTerminal }) => {
  const [scripts, setScripts] = useState<{ name: string; command: string }[]>([])
  const [loading, setLoading] = useState(false)

  const loadScripts = async () => {
    if (!projectPath || !window.electronAPI?.readFile) {
      setScripts([])
      return
    }
    setLoading(true)
    try {
      const raw = await window.electronAPI.readFile(`${projectPath.replace(/\/$/, '')}/package.json`)
      const pkg = JSON.parse(raw)
      if (pkg?.scripts && typeof pkg.scripts === 'object') {
        setScripts(
          Object.entries(pkg.scripts).map(([name, cmd]) => ({
            name,
            command: String(cmd)
          }))
        )
      } else {
        setScripts([])
      }
    } catch {
      setScripts([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadScripts()
  }, [projectPath])

  return (
    <div className="flex flex-col h-full w-full overflow-hidden text-xs select-none">
      <div className="px-3 py-1.5 border-b border-white/[0.06] flex items-center justify-between shrink-0">
        <span className="uppercase tracking-wider text-[10px] font-medium text-zinc-400">
          Run and Debug
        </span>
        <button
          onClick={loadScripts}
          title="Refresh Run Configurations"
          className="p-1 rounded text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.08]"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-3 space-y-4">
        {!projectPath ? (
          <p className="text-[11.5px] text-zinc-500 leading-relaxed">
            Open a folder to detect runnable scripts and debug configurations.
          </p>
        ) : scripts.length === 0 ? (
          <div className="space-y-2 text-[11.5px] text-zinc-400">
            <p>No npm scripts found in this workspace.</p>
            <button
              onClick={() => onRunCommandInTerminal('ls -la')}
              className="w-full py-1.5 px-3 rounded-md bg-[#0078d4] hover:bg-[#1084d8] text-white font-medium flex items-center justify-center space-x-1.5"
            >
              <Terminal className="w-3.5 h-3.5" />
              <span>Open Debug Terminal</span>
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">
              Detected Scripts (package.json)
            </div>
            <div className="space-y-1">
              {scripts.map((s) => (
                <div
                  key={s.name}
                  className="group flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-white/[0.03] hover:bg-white/[0.07] border border-white/[0.05]"
                >
                  <div className="min-w-0 pr-2">
                    <div className="flex items-center space-x-1.5 text-zinc-200 font-medium">
                      <Bug className="w-3 h-3 text-emerald-400 shrink-0" />
                      <span className="truncate">{s.name}</span>
                    </div>
                    <div className="text-[10px] font-mono text-zinc-500 truncate">{s.command}</div>
                  </div>
                  <button
                    onClick={() => onRunCommandInTerminal(`npm run ${s.name}`)}
                    title={`Run npm run ${s.name}`}
                    className="p-1.5 rounded-md bg-[#0078d4]/80 hover:bg-[#0078d4] text-white shrink-0"
                  >
                    <Play className="w-3 h-3 fill-white" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Breakpoints Section */}
        <div className="pt-2 border-t border-white/[0.06] space-y-1.5">
          <div className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">
            Breakpoints
          </div>
          <label className="flex items-center space-x-2 text-[11.5px] text-zinc-300 cursor-pointer">
            <input type="checkbox" defaultChecked className="accent-[#0078d4]" />
            <CircleDot className="w-3 h-3 text-red-400" />
            <span>Uncaught Exceptions</span>
          </label>
          <label className="flex items-center space-x-2 text-[11.5px] text-zinc-400 cursor-pointer">
            <input type="checkbox" className="accent-[#0078d4]" />
            <CircleDot className="w-3 h-3 text-amber-400" />
            <span>Caught Exceptions</span>
          </label>
        </div>
      </div>
    </div>
  )
}
