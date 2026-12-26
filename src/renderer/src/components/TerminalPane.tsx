import React, { useEffect, useRef, useState } from 'react'
import { Terminal } from '@xterm/xterm'
import { FitAddon } from '@xterm/addon-fit'
import { WebLinksAddon } from '@xterm/addon-web-links'
import '@xterm/xterm/css/xterm.css'
import { Plus, X, Terminal as TerminalIcon, Trash2, Columns2, Sparkles, Wand2, Play, CornerDownLeft, Loader2 } from 'lucide-react'

interface TerminalTab {
  id: string
  name: string
}

const ERROR_PATTERN = /(error:|exception|traceback|syntaxerror|typeerror|referenceerror|ts\d{4}:|command not found|enoent|eaddrinuse|failed to compile)/i
const DANGEROUS_CMD_PATTERN =
  /(\brm\s+-[a-z]*[rf]|^\s*sudo\b|\bsudo\s+|\bmkfs\b|\bdd\s+if=|\bchmod\s+-R\s+777\b|>\s*\/dev\/|\bshutdown\b|\breboot\b|\bcurl\b[^|\n]*\|\s*(ba)?sh\b|\bwget\b[^|\n]*\|\s*(ba)?sh\b|:\(\)\s*\{)/i

export const TerminalPane: React.FC<{
  bgColor?: string
  accentColor?: string
  externalCommand?: { id: number; cmd: string } | null
  onFixErrorWithAi?: (errorContext: string) => void
}> = ({ bgColor = '#181818', accentColor = '#0078d4', externalCommand, onFixErrorWithAi }) => {
  const containerRef = useRef<HTMLDivElement>(null)
  const splitContainerRef = useRef<HTMLDivElement>(null)
  const [tabs, setTabs] = useState<TerminalTab[]>([])
  const [activeTabId, setActiveTabId] = useState<string | null>(null)
  const [splitTabId, setSplitTabId] = useState<string | null>(null)
  const [detectedError, setDetectedError] = useState<string | null>(null)
  const [showAiCmdBar, setShowAiCmdBar] = useState(false)
  const [aiCmdPrompt, setAiCmdPrompt] = useState('')
  const [aiCmdResult, setAiCmdResult] = useState('')
  const [aiCmdLoading, setAiCmdLoading] = useState(false)
  const [aiCmdError, setAiCmdError] = useState<string | null>(null)
  const aiCmdInputRef = useRef<HTMLInputElement>(null)
  const recentOutputRef = useRef<string>('')
  const terminalInstances = useRef<Map<string, { term: Terminal; fit: FitAddon }>>(new Map())

  const createNewTab = async (asSplit = false) => {
    if (!window.electronAPI) return
    const id = await window.electronAPI.terminalCreate({ cols: 80, rows: 20 })
    const newTab: TerminalTab = { id, name: 'zsh' }
    setTabs((prev) => [...prev, newTab])
    if (asSplit) {
      setSplitTabId(id)
    } else {
      setActiveTabId(id)
    }
  }

  const closeTab = (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    window.electronAPI?.terminalKill(id)
    const inst = terminalInstances.current.get(id)
    inst?.term.dispose()
    terminalInstances.current.delete(id)
    if (splitTabId === id) setSplitTabId(null)
    setTabs((prev) => {
      const remaining = prev.filter((t) => t.id !== id)
      if (activeTabId === id && remaining.length > 0) {
        setActiveTabId(remaining[0].id)
      } else if (remaining.length === 0) {
        setActiveTabId(null)
      }
      return remaining
    })
  }

  const clearActive = () => {
    if (!activeTabId) return
    const inst = terminalInstances.current.get(activeTabId)
    inst?.term.clear()
    setDetectedError(null)
    recentOutputRef.current = ''
  }

  useEffect(() => {
    if (tabs.length === 0) {
      createNewTab(false)
    }
  }, [])

  // Execute commands pushed from Editor 1-click ▶ Run button or Local Autonomous Agent
  useEffect(() => {
    if (!externalCommand?.cmd || !activeTabId) return
    window.electronAPI?.terminalWrite(activeTabId, `${externalCommand.cmd}\r`)
  }, [externalCommand?.id])

  const mountOrShowTerminal = (tabId: string, host: HTMLDivElement) => {
    if (!terminalInstances.current.has(tabId)) {
      const term = new Terminal({
        theme: {
          background: bgColor,
          foreground: '#cccccc',
          cursor: accentColor,
          black: '#1f242f',
          red: '#f14c4c',
          green: '#4ec9b0',
          yellow: '#cca700',
          blue: '#3794ff',
          magenta: '#c586c0',
          cyan: '#569cd6',
          white: '#cccccc'
        },
        fontFamily: "'JetBrains Mono', 'Fira Code', Menlo, Monaco, 'Courier New', monospace",
        fontSize: 12.5,
        cursorBlink: true,
        allowProposedApi: true
      })

      const fitAddon = new FitAddon()
      term.loadAddon(fitAddon)
      term.loadAddon(new WebLinksAddon())

      term.open(host)
      fitAddon.fit()

      term.onData((data) => {
        window.electronAPI?.terminalWrite(tabId, data)
      })

      terminalInstances.current.set(tabId, { term, fit: fitAddon })
    } else {
      const instance = terminalInstances.current.get(tabId)
      if (instance?.term.element) {
        if (instance.term.element.parentElement !== host) {
          host.appendChild(instance.term.element)
        }
        instance.term.element.style.display = 'block'
        instance.fit.fit()
      }
    }
  }

  useEffect(() => {
    if (!activeTabId || !containerRef.current) return

    terminalInstances.current.forEach((instance, id) => {
      if (instance.term.element && id !== activeTabId && id !== splitTabId) {
        instance.term.element.style.display = 'none'
      }
    })

    mountOrShowTerminal(activeTabId, containerRef.current)
    terminalInstances.current.get(activeTabId)?.term.focus()

    if (splitTabId && splitContainerRef.current) {
      mountOrShowTerminal(splitTabId, splitContainerRef.current)
    }

    const removeListener = window.electronAPI?.onTerminalData((id, data) => {
      const target = terminalInstances.current.get(id)
      target?.term.write(data)
      // Track rolling output to detect errors for "Fix with AI"
      const plain = data.replace(/\x1b\[[0-9;]*[a-zA-Z]/g, '')
      recentOutputRef.current = (recentOutputRef.current + plain).slice(-1600)
      if (ERROR_PATTERN.test(plain)) {
        setDetectedError(recentOutputRef.current.trim().slice(-900))
      }
    })

    const handleResize = () => {
      ;[activeTabId, splitTabId].forEach((tid) => {
        if (!tid) return
        const instance = terminalInstances.current.get(tid)
        if (instance) {
          try {
            instance.fit.fit()
            window.electronAPI?.terminalResize(tid, instance.term.cols, instance.term.rows)
          } catch {}
        }
      })
    }

    const observer = new ResizeObserver(() => handleResize())
    observer.observe(containerRef.current)
    if (splitContainerRef.current) observer.observe(splitContainerRef.current)
    window.addEventListener('resize', handleResize)

    return () => {
      removeListener?.()
      observer.disconnect()
      window.removeEventListener('resize', handleResize)
    }
  }, [activeTabId, splitTabId])

  useEffect(() => {
    terminalInstances.current.forEach(({ term }) => {
      term.options.theme = {
        ...term.options.theme,
        background: bgColor,
        cursor: accentColor
      }
    })
  }, [bgColor, accentColor])

  const handleTriggerFixWithAi = () => {
    const context =
      detectedError ||
      recentOutputRef.current.trim().slice(-800) ||
      'Please inspect my last terminal command and help fix any errors.'
    onFixErrorWithAi?.(context)
  }

  const handleGenerateShellCommand = async (e: React.FormEvent) => {
    e.preventDefault()
    const goal = aiCmdPrompt.trim()
    if (!goal || aiCmdLoading || !window.electronAPI?.aiChatStream) return

    setAiCmdLoading(true)
    setAiCmdError(null)
    setAiCmdResult('')

    let provider = 'ollama'
    let model = 'qwen2.5-coder:7b'
    try {
      const locals = await window.electronAPI.detectLocalModels?.()
      if (locals && locals.length > 0) {
        provider = locals[0].provider
        model = locals[0].model
      } else {
        const savedProvider = localStorage.getItem('omnidev_last_provider') || 'gemini'
        const savedModel = localStorage.getItem('omnidev_last_model') || 'gemini-2.5-flash'
        provider = savedProvider
        model = savedModel
      }
    } catch {
      // use defaults
    }

    let raw = ''
    window.electronAPI.aiChatStream(
      {
        provider,
        model,
        temperature: 0.1,
        messages: [
          {
            role: 'system',
            content:
              'You are a macOS/Unix zsh command generator. Output ONLY the exact single-line shell command with no markdown, no backticks, and no explanation.'
          },
          { role: 'user', content: goal }
        ]
      },
      (chunk) => {
        raw += chunk
      },
      () => {
        const cleaned = raw
          .replace(/^```[\w-]*\n?/gm, '')
          .replace(/```$/gm, '')
          .trim()
          .split('\n')[0]
          .replace(/[\r\n\x00-\x1f\x7f]/g, '')
          .trim()
        setAiCmdResult(cleaned)
        setAiCmdLoading(false)
      },
      (err) => {
        setAiCmdError(err || 'Could not generate command. Ensure Ollama or an API key is configured.')
        setAiCmdLoading(false)
      }
    )
  }

  const isDangerousCommand = Boolean(aiCmdResult && DANGEROUS_CMD_PATTERN.test(aiCmdResult))

  const handleRunGeneratedCommand = (execute: boolean) => {
    if (!aiCmdResult || !activeTabId) return
    if (execute && isDangerousCommand) return
    const safeCmd = aiCmdResult.replace(/[\r\n\x00-\x1f\x7f]/g, '')
    window.electronAPI?.terminalWrite(activeTabId, execute ? `${safeCmd}\r` : safeCmd)
    setShowAiCmdBar(false)
    setAiCmdPrompt('')
    setAiCmdResult('')
    setAiCmdError(null)
  }

  return (
    <div
      className="flex flex-col h-full w-full"
      style={{ backgroundColor: bgColor }}
      onKeyDown={(e) => {
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
          e.preventDefault()
          setShowAiCmdBar((prev) => !prev)
          setTimeout(() => aiCmdInputRef.current?.focus(), 30)
        }
      }}
    >
      {/* Compact Terminal Action Bar */}
      <div className="flex items-center justify-between px-2.5 h-7 border-b border-white/[0.06] shrink-0 select-none">
        <div className="flex items-center space-x-2">
          <button
            onClick={() => {
              setShowAiCmdBar((prev) => !prev)
              setTimeout(() => aiCmdInputRef.current?.focus(), 30)
            }}
            className={`flex items-center space-x-1 px-2 py-0.5 rounded-[5px] text-[11px] font-medium transition-colors duration-150 ${
              showAiCmdBar
                ? 'bg-[#0078d4] text-white'
                : 'bg-white/[0.06] hover:bg-white/[0.12] text-[#cccccc]'
            }`}
            title="AI Shell Command Generator (⌘K)"
          >
            <Wand2 className="w-3 h-3" />
            <span>AI Cmd (⌘K)</span>
          </button>
          {onFixErrorWithAi && (
            <button
              onClick={handleTriggerFixWithAi}
              className={`flex items-center space-x-1 px-2 py-0.5 rounded-[5px] text-[11px] font-medium transition-colors duration-150 ${
                detectedError
                  ? 'bg-[#0078d4] hover:bg-[#026ec1] text-white'
                  : 'bg-white/[0.06] hover:bg-white/[0.12] text-[#cccccc]'
              }`}
              title="Send latest terminal error/output to AI Agent Chat"
            >
              <Sparkles className="w-3 h-3" />
              <span>{detectedError ? 'Fix Error with AI' : 'Fix with AI'}</span>
            </button>
          )}
        </div>

        <div className="flex items-center space-x-1">
          <button
            onClick={() => createNewTab(false)}
            title="New Terminal"
            className="p-1 hover:text-white text-[#858585] hover:bg-white/[0.08] rounded-[5px] transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => {
              if (splitTabId) {
                setSplitTabId(null)
              } else {
                createNewTab(true)
              }
            }}
            title={splitTabId ? 'Unsplit Terminal' : 'Split Terminal Side-by-Side'}
            className={`p-1 rounded-[5px] transition-colors ${
              splitTabId
                ? 'text-[#3794ff] bg-[#0078d4]/20'
                : 'text-[#858585] hover:text-white hover:bg-white/[0.08]'
            }`}
          >
            <Columns2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={clearActive}
            title="Clear Active Terminal"
            className="p-1 hover:text-white text-[#858585] hover:bg-white/[0.08] rounded-[5px] transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Inline AI Shell Command Generator Bar (⌘K) */}
      {showAiCmdBar && (
        <div className="px-2.5 py-1.5 border-b border-white/[0.08] bg-[#1e1e1e] flex flex-col space-y-1.5 shrink-0">
          <form onSubmit={handleGenerateShellCommand} className="flex items-center space-x-1.5">
            <Wand2 className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            <input
              ref={aiCmdInputRef}
              value={aiCmdPrompt}
              onChange={(e) => setAiCmdPrompt(e.target.value)}
              placeholder="Describe a terminal command (e.g. find files > 10MB, kill port 3000)..."
              className="flex-1 bg-black/40 border border-white/[0.1] rounded px-2 py-1 text-[11.5px] text-zinc-100 placeholder-zinc-500 outline-none focus:border-[#0078d4]"
            />
            <button
              type="submit"
              disabled={aiCmdLoading || !aiCmdPrompt.trim()}
              className="px-2.5 py-1 rounded bg-[#0078d4] hover:bg-[#026ec1] disabled:opacity-40 text-white text-[11px] font-medium flex items-center space-x-1"
            >
              {aiCmdLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
              <span>Generate</span>
            </button>
            <button
              type="button"
              onClick={() => setShowAiCmdBar(false)}
              className="p-1 text-zinc-500 hover:text-zinc-200 rounded hover:bg-white/[0.06]"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </form>

          {aiCmdError && <div className="text-[11px] text-red-400 font-mono">{aiCmdError}</div>}

          {aiCmdResult && (
            <div
              className={`flex items-center justify-between bg-black/50 border rounded px-2 py-1 ${
                isDangerousCommand ? 'border-red-500/50' : 'border-emerald-500/30'
              }`}
            >
              <div className="min-w-0 pr-2">
                <code
                  className={`text-[11.5px] font-mono truncate block ${
                    isDangerousCommand ? 'text-red-300' : 'text-emerald-300'
                  }`}
                >
                  $ {aiCmdResult}
                </code>
                {isDangerousCommand && (
                  <span className="text-[10px] text-red-400">
                    Potentially destructive command detected — 1-click Run blocked. Use Insert to review carefully.
                  </span>
                )}
              </div>
              <div className="flex items-center space-x-1 shrink-0">
                <button
                  onClick={() => handleRunGeneratedCommand(false)}
                  className="px-2 py-0.5 rounded bg-white/[0.08] hover:bg-white/[0.14] text-zinc-200 text-[10.5px] flex items-center space-x-1"
                  title="Insert command without pressing Enter"
                >
                  <CornerDownLeft className="w-3 h-3" />
                  <span>Insert</span>
                </button>
                {!isDangerousCommand && (
                  <button
                    onClick={() => handleRunGeneratedCommand(true)}
                    className="px-2 py-0.5 rounded bg-emerald-600 hover:bg-emerald-500 text-white text-[10.5px] font-medium flex items-center space-x-1"
                    title="Execute command immediately"
                  >
                    <Play className="w-3 h-3" />
                    <span>Run</span>
                  </button>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Main PTY Area + VS Code Right-Side Multi-Terminal List Sidebar */}
      <div className="flex-1 flex overflow-hidden">
        <div className="flex-1 flex overflow-hidden">
          <div ref={containerRef} className="flex-1 h-full overflow-hidden p-1.5" />
          {splitTabId && (
            <div
              ref={splitContainerRef}
              className="flex-1 h-full overflow-hidden p-1.5 border-l border-white/[0.08]"
            />
          )}
        </div>

        {/* VS Code Right-Side Terminal Sessions List */}
        <div className="w-36 border-l border-white/[0.08] py-1 px-1 flex flex-col space-y-0.5 overflow-y-auto shrink-0 select-none">
          {tabs.map((tab, idx) => {
            const isPrimary = activeTabId === tab.id
            const isSplit = splitTabId === tab.id
            return (
              <div
                key={tab.id}
                onClick={() => setActiveTabId(tab.id)}
                className={`group flex items-center justify-between px-2 py-1 rounded-[5px] text-[11.5px] cursor-pointer transition-colors ${
                  isPrimary || isSplit
                    ? 'bg-white/[0.1] text-white font-medium'
                    : 'text-[#858585] hover:text-[#cccccc] hover:bg-white/[0.05]'
                }`}
              >
                <div className="flex items-center space-x-1.5 min-w-0">
                  <TerminalIcon className="w-3 h-3 shrink-0" style={{ color: accentColor }} />
                  <span className="truncate">
                    {tab.name}
                    {tabs.length > 1 ? ` ${idx + 1}` : ''}
                    {isSplit ? ' (split)' : ''}
                  </span>
                </div>
                {tabs.length > 1 && (
                  <button
                    onClick={(e) => closeTab(tab.id, e)}
                    title="Kill Terminal"
                    className="opacity-0 group-hover:opacity-100 hover:text-red-400 p-0.5 rounded"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
