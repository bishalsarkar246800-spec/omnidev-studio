import React, { useEffect, useRef, useState } from 'react'
import { Terminal } from '@xterm/xterm'
import { FitAddon } from '@xterm/addon-fit'
import { WebLinksAddon } from '@xterm/addon-web-links'
import '@xterm/xterm/css/xterm.css'
import { Plus, X, Terminal as TerminalIcon, Trash2 } from 'lucide-react'

interface TerminalTab {
  id: string
  name: string
}

export const TerminalPane: React.FC<{
  bgColor?: string
  accentColor?: string
}> = ({ bgColor = '#111317', accentColor = '#3b82f6' }) => {
  const containerRef = useRef<HTMLDivElement>(null)
  const [tabs, setTabs] = useState<TerminalTab[]>([])
  const [activeTabId, setActiveTabId] = useState<string | null>(null)
  const terminalInstances = useRef<Map<string, { term: Terminal; fit: FitAddon }>>(new Map())

  const createNewTab = async () => {
    if (!window.electronAPI) return
    const id = await window.electronAPI.terminalCreate({ cols: 80, rows: 20 })
    const newTab: TerminalTab = { id, name: 'zsh' }
    setTabs((prev) => [...prev, newTab])
    setActiveTabId(id)
  }

  const closeTab = (id: string, e: React.MouseEvent) => {
    e.stopPropagation()
    window.electronAPI?.terminalKill(id)
    terminalInstances.current.delete(id)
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
  }

  useEffect(() => {
    if (tabs.length === 0) {
      createNewTab()
    }
  }, [])

  useEffect(() => {
    if (!activeTabId || !containerRef.current) return

    terminalInstances.current.forEach((instance) => {
      if (instance.term.element) {
        instance.term.element.style.display = 'none'
      }
    })

    if (!terminalInstances.current.has(activeTabId)) {
      const term = new Terminal({
        theme: {
          background: bgColor,
          foreground: '#e5e7eb',
          cursor: accentColor,
          black: '#1f242f',
          red: '#f87171',
          green: '#4ade80',
          yellow: '#facc15',
          blue: '#60a5fa',
          magenta: '#c084fc',
          cyan: '#38bdf8',
          white: '#f3f4f6'
        },
        fontFamily: 'Menlo, Monaco, "Courier New", monospace',
        fontSize: 12.5,
        cursorBlink: true,
        allowProposedApi: true
      })

      const fitAddon = new FitAddon()
      term.loadAddon(fitAddon)
      term.loadAddon(new WebLinksAddon())

      term.open(containerRef.current)
      fitAddon.fit()

      term.onData((data) => {
        window.electronAPI?.terminalWrite(activeTabId, data)
      })

      terminalInstances.current.set(activeTabId, { term, fit: fitAddon })
    } else {
      const instance = terminalInstances.current.get(activeTabId)
      if (instance?.term.element) {
        instance.term.element.style.display = 'block'
        instance.fit.fit()
        instance.term.focus()
      }
    }

    const removeListener = window.electronAPI?.onTerminalData((id, data) => {
      const target = terminalInstances.current.get(id)
      target?.term.write(data)
    })

    const handleResize = () => {
      const instance = terminalInstances.current.get(activeTabId)
      if (instance) {
        try {
          instance.fit.fit()
          window.electronAPI?.terminalResize(activeTabId, instance.term.cols, instance.term.rows)
        } catch {}
      }
    }

    const observer = new ResizeObserver(() => handleResize())
    observer.observe(containerRef.current)
    window.addEventListener('resize', handleResize)

    return () => {
      removeListener?.()
      observer.disconnect()
      window.removeEventListener('resize', handleResize)
    }
  }, [activeTabId])

  // Sync terminal background/cursor when active theme changes
  useEffect(() => {
    terminalInstances.current.forEach(({ term }) => {
      term.options.theme = {
        ...term.options.theme,
        background: bgColor,
        cursor: accentColor
      }
    })
  }, [bgColor, accentColor])

  return (
    <div
      className="flex flex-col h-full w-full"
      style={{ backgroundColor: bgColor }}
    >
      {/* Compact Terminal Session Switcher Bar (no duplicate PROBLEMS/OUTPUT header) */}
      <div className="flex items-center justify-end px-2.5 h-7 border-b border-white/[0.05] shrink-0 select-none">
        <div className="flex items-center space-x-1 overflow-x-auto">
          {tabs.map((tab, idx) => (
            <div
              key={tab.id}
              onClick={() => setActiveTabId(tab.id)}
              className={`flex items-center space-x-1.5 px-2 py-0.5 text-[11px] cursor-pointer rounded transition-colors ${
                activeTabId === tab.id
                  ? 'bg-white/10 text-white font-medium'
                  : 'text-gray-400 hover:text-gray-200 hover:bg-white/[0.05]'
              }`}
            >
              <TerminalIcon className="w-3 h-3" style={{ color: accentColor }} />
              <span>
                {tab.name}
                {tabs.length > 1 ? ` ${idx + 1}` : ''}
              </span>
              {tabs.length > 1 && (
                <button onClick={(e) => closeTab(tab.id, e)} className="hover:text-red-400">
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>
          ))}
          <button
            onClick={createNewTab}
            title="New Terminal"
            className="p-1 hover:text-white text-gray-400 hover:bg-white/10 rounded transition-colors"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={clearActive}
            title="Clear Terminal"
            className="p-1 hover:text-white text-gray-400 hover:bg-white/10 rounded transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Real pty xterm.js Canvas */}
      <div ref={containerRef} className="flex-1 w-full overflow-hidden p-1.5" />
    </div>
  )
}
