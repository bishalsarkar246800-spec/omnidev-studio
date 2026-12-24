import React, { useState } from 'react'
import { Search, FileJson, Sliders, KeyRound } from 'lucide-react'

export interface EditorPreferences {
  fontSize: number
  tabSize: number
  wordWrap: 'on' | 'off'
  minimap: boolean
  autoSave: boolean
  lineNumbers: 'on' | 'relative' | 'off'
  cursorStyle: 'line' | 'block' | 'underline'
  cursorBlinking: 'expand' | 'smooth' | 'phase' | 'blink' | 'solid'
}

export const DEFAULT_EDITOR_PREFS: EditorPreferences = {
  fontSize: 13,
  tabSize: 4,
  wordWrap: 'off',
  minimap: true,
  autoSave: false,
  lineNumbers: 'on',
  cursorStyle: 'line',
  cursorBlinking: 'expand'
}

export const SettingsEditorTab: React.FC<{
  prefs: EditorPreferences
  onChangePrefs: (next: EditorPreferences) => void
  onOpenApiKeysModal: () => void
}> = ({ prefs, onChangePrefs, onOpenApiKeysModal }) => {
  const [query, setQuery] = useState('')
  const [jsonMode, setJsonMode] = useState(false)
  const [jsonText, setJsonText] = useState(() => JSON.stringify(prefs, null, 2))
  const [jsonError, setJsonError] = useState<string | null>(null)

  const update = <K extends keyof EditorPreferences>(key: K, val: EditorPreferences[K]) => {
    const next = { ...prefs, [key]: val }
    onChangePrefs(next)
    setJsonText(JSON.stringify(next, null, 2))
  }

  const handleJsonApply = (raw: string) => {
    setJsonText(raw)
    try {
      const parsed = JSON.parse(raw)
      onChangePrefs({ ...DEFAULT_EDITOR_PREFS, ...parsed })
      setJsonError(null)
    } catch (e: any) {
      setJsonError(e?.message || 'Invalid JSON')
    }
  }

  const q = query.trim().toLowerCase()
  const matches = (label: string, desc: string) =>
    !q || label.toLowerCase().includes(q) || desc.toLowerCase().includes(q)

  return (
    <div className="h-full w-full flex flex-col overflow-hidden bg-[#1f1f1f] text-zinc-200">
      {/* Header */}
      <div className="px-6 py-4 border-b border-white/[0.08] flex items-center justify-between gap-4 shrink-0">
        <div className="flex items-center space-x-2 flex-1 max-w-xl bg-[#252526] border border-white/[0.1] focus-within:border-[#0078d4] rounded-md px-3 py-1.5">
          <Search className="w-3.5 h-3.5 text-zinc-500" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search settings (font size, word wrap, minimap, auto save...)"
            className="flex-1 bg-transparent text-xs text-zinc-100 placeholder-zinc-500 outline-none"
          />
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={onOpenApiKeysModal}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-md bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.08] text-xs text-zinc-200"
          >
            <KeyRound className="w-3.5 h-3.5 text-sky-400" />
            <span>API Keys</span>
          </button>
          <button
            onClick={() => {
              setJsonText(JSON.stringify(prefs, null, 2))
              setJsonMode((m) => !m)
            }}
            className="flex items-center space-x-1.5 px-3 py-1.5 rounded-md bg-[#0078d4]/20 hover:bg-[#0078d4]/35 border border-[#0078d4]/40 text-xs text-sky-200"
          >
            {jsonMode ? <Sliders className="w-3.5 h-3.5" /> : <FileJson className="w-3.5 h-3.5" />}
            <span>{jsonMode ? 'Open Settings (UI)' : 'Open settings.json'}</span>
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto px-8 py-6 max-w-4xl w-full mx-auto">
        {jsonMode ? (
          <div className="space-y-2 h-full flex flex-col">
            <div className="text-xs text-zinc-400 font-mono">~/.omnidev/settings.json</div>
            <textarea
              value={jsonText}
              onChange={(e) => handleJsonApply(e.target.value)}
              className="flex-1 min-h-[320px] w-full bg-[#181818] border border-white/[0.1] rounded-lg p-4 font-mono text-xs text-zinc-200 outline-none focus:border-[#0078d4]"
            />
            {jsonError && <div className="text-xs text-red-400">{jsonError}</div>}
          </div>
        ) : (
          <div className="space-y-5 text-xs">
            <h2 className="text-sm font-semibold text-white pb-2 border-b border-white/[0.08]">
              Commonly Used Editor Settings
            </h2>

            {matches('Editor: Font Size', 'Controls the font size in pixels.') && (
              <div className="flex items-center justify-between py-2 border-b border-white/[0.05]">
                <div>
                  <div className="font-medium text-zinc-100">Editor: Font Size</div>
                  <div className="text-zinc-500 text-[11px]">Controls the font size in pixels.</div>
                </div>
                <input
                  type="number"
                  min={10}
                  max={28}
                  value={prefs.fontSize}
                  onChange={(e) => update('fontSize', Math.max(10, Math.min(28, Number(e.target.value) || 13)))}
                  className="w-20 bg-[#252526] border border-white/[0.12] rounded px-2 py-1 text-xs text-zinc-100 outline-none focus:border-[#0078d4]"
                />
              </div>
            )}

            {matches('Editor: Tab Size', 'The number of spaces a tab is equal to.') && (
              <div className="flex items-center justify-between py-2 border-b border-white/[0.05]">
                <div>
                  <div className="font-medium text-zinc-100">Editor: Tab Size</div>
                  <div className="text-zinc-500 text-[11px]">The number of spaces a tab is equal to.</div>
                </div>
                <select
                  value={prefs.tabSize}
                  onChange={(e) => update('tabSize', Number(e.target.value))}
                  className="bg-[#252526] border border-white/[0.12] rounded px-2.5 py-1 text-xs text-zinc-100 outline-none"
                >
                  <option value={2}>2 Spaces</option>
                  <option value={4}>4 Spaces</option>
                  <option value={8}>8 Spaces</option>
                </select>
              </div>
            )}

            {matches('Editor: Word Wrap', 'Controls how lines should wrap (Alt+Z).') && (
              <div className="flex items-center justify-between py-2 border-b border-white/[0.05]">
                <div>
                  <div className="font-medium text-zinc-100">Editor: Word Wrap</div>
                  <div className="text-zinc-500 text-[11px]">Controls how lines should wrap (Alt+Z).</div>
                </div>
                <select
                  value={prefs.wordWrap}
                  onChange={(e) => update('wordWrap', e.target.value as 'on' | 'off')}
                  className="bg-[#252526] border border-white/[0.12] rounded px-2.5 py-1 text-xs text-zinc-100 outline-none"
                >
                  <option value="off">off</option>
                  <option value="on">on</option>
                </select>
              </div>
            )}

            {matches('Editor: Minimap Enabled', 'Controls whether the minimap is shown.') && (
              <label className="flex items-center justify-between py-2 border-b border-white/[0.05] cursor-pointer">
                <div>
                  <div className="font-medium text-zinc-100">Editor: Minimap Enabled</div>
                  <div className="text-zinc-500 text-[11px]">Controls whether the code minimap is shown.</div>
                </div>
                <input
                  type="checkbox"
                  checked={prefs.minimap}
                  onChange={(e) => update('minimap', e.target.checked)}
                  className="accent-[#0078d4] w-4 h-4"
                />
              </label>
            )}

            {matches('Files: Auto Save', 'Automatically saves dirty editors after a short delay.') && (
              <label className="flex items-center justify-between py-2 border-b border-white/[0.05] cursor-pointer">
                <div>
                  <div className="font-medium text-zinc-100">Files: Auto Save</div>
                  <div className="text-zinc-500 text-[11px]">Automatically save edited files after 1 second.</div>
                </div>
                <input
                  type="checkbox"
                  checked={prefs.autoSave}
                  onChange={(e) => update('autoSave', e.target.checked)}
                  className="accent-[#0078d4] w-4 h-4"
                />
              </label>
            )}

            {matches('Editor: Line Numbers', 'Controls the display of line numbers.') && (
              <div className="flex items-center justify-between py-2 border-b border-white/[0.05]">
                <div>
                  <div className="font-medium text-zinc-100">Editor: Line Numbers</div>
                  <div className="text-zinc-500 text-[11px]">Controls the display of line numbers.</div>
                </div>
                <select
                  value={prefs.lineNumbers}
                  onChange={(e) => update('lineNumbers', e.target.value as 'on' | 'relative' | 'off')}
                  className="bg-[#252526] border border-white/[0.12] rounded px-2.5 py-1 text-xs text-zinc-100 outline-none"
                >
                  <option value="on">on</option>
                  <option value="relative">relative</option>
                  <option value="off">off</option>
                </select>
              </div>
            )}

            {matches('Editor: Cursor Style', 'Controls the cursor style.') && (
              <div className="flex items-center justify-between py-2">
                <div>
                  <div className="font-medium text-zinc-100">Editor: Cursor Style</div>
                  <div className="text-zinc-500 text-[11px]">Controls the Monaco cursor style.</div>
                </div>
                <select
                  value={prefs.cursorStyle}
                  onChange={(e) => update('cursorStyle', e.target.value as 'line' | 'block' | 'underline')}
                  className="bg-[#252526] border border-white/[0.12] rounded px-2.5 py-1 text-xs text-zinc-100 outline-none"
                >
                  <option value="line">line</option>
                  <option value="block">block</option>
                  <option value="underline">underline</option>
                </select>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
