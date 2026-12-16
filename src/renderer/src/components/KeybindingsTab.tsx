import React, { useState } from 'react'
import { Search, Keyboard } from 'lucide-react'

const KEYBINDINGS = [
  { command: 'Quick Open, Go to File...', key: '⌘P', source: 'Default' },
  { command: 'Show All Commands (Command Palette)', key: '⇧⌘P', source: 'Default' },
  { command: 'Inline AI Quick Edit', key: '⌘I', source: 'OmniDev AI' },
  { command: 'Search in Files', key: '⇧⌘F', source: 'Default' },
  { command: 'Toggle Primary Side Bar', key: '⌘B', source: 'Default' },
  { command: 'Toggle Secondary Side Bar (AI & Preview)', key: '⌥⌘B', source: 'Default' },
  { command: 'Toggle Bottom Panel (Terminal / Problems)', key: '⌘J', source: 'Default' },
  { command: 'Split Editor Right', key: '⌘\\', source: 'Default' },
  { command: 'Toggle Word Wrap', key: '⌥Z', source: 'Default' },
  { command: 'Save Active File', key: '⌘S', source: 'Default' },
  { command: 'Close Active Editor', key: '⌘W', source: 'Default' },
  { command: 'New File...', key: '⌘N', source: 'Default' },
  { command: 'New Folder...', key: '⇧⌘N', source: 'Default' },
  { command: 'Open File...', key: '⌘O', source: 'Default' },
  { command: 'Open Folder...', key: '⇧⌘O', source: 'Default' },
  { command: 'Open Settings', key: '⌘,', source: 'Default' },
  { command: 'Explorer View', key: '⇧⌘E', source: 'Default' },
  { command: 'Extensions View', key: '⇧⌘X', source: 'Default' }
]

export const KeybindingsTab: React.FC = () => {
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  const filtered = KEYBINDINGS.filter(
    (kb) => !q || kb.command.toLowerCase().includes(q) || kb.key.toLowerCase().includes(q)
  )

  return (
    <div className="h-full w-full flex flex-col overflow-hidden bg-[#1f1f1f] text-zinc-200 select-none">
      <div className="px-6 py-4 border-b border-white/[0.08] flex items-center space-x-3 shrink-0">
        <Keyboard className="w-4 h-4 text-[#3794ff]" />
        <div className="flex items-center space-x-2 flex-1 max-w-xl bg-[#252526] border border-white/[0.1] focus-within:border-[#0078d4] rounded-md px-3 py-1.5">
          <Search className="w-3.5 h-3.5 text-zinc-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type to search in keybindings..."
            className="flex-1 bg-transparent text-xs text-zinc-100 placeholder-zinc-500 outline-none"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-4 max-w-4xl w-full mx-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-white/[0.08] text-[10.5px] uppercase tracking-wider text-zinc-500">
              <th className="py-2 px-3">Command</th>
              <th className="py-2 px-3">Keybinding</th>
              <th className="py-2 px-3 text-right">Source</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/[0.04]">
            {filtered.map((kb) => (
              <tr key={kb.command} className="hover:bg-white/[0.04]">
                <td className="py-2 px-3 text-zinc-200">{kb.command}</td>
                <td className="py-2 px-3">
                  <kbd className="px-2 py-0.5 rounded bg-[#252526] border border-white/[0.12] font-mono text-[11px] text-sky-300">
                    {kb.key}
                  </kbd>
                </td>
                <td className="py-2 px-3 text-right text-zinc-500">{kb.source}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
