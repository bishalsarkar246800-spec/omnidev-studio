import React, { useState, useEffect, useRef } from 'react'
import { Search, Braces, Check, X } from 'lucide-react'

export interface LanguageOption {
  id: string
  label: string
  extensions: string[]
}

export const LANGUAGE_MODES: LanguageOption[] = [
  { id: 'plaintext', label: 'Plain Text', extensions: ['.txt'] },
  { id: 'typescript', label: 'TypeScript', extensions: ['.ts', '.mts'] },
  { id: 'typescriptreact', label: 'TypeScript JSX', extensions: ['.tsx'] },
  { id: 'javascript', label: 'JavaScript', extensions: ['.js', '.mjs', '.cjs'] },
  { id: 'javascriptreact', label: 'JavaScript JSX', extensions: ['.jsx'] },
  { id: 'python', label: 'Python', extensions: ['.py'] },
  { id: 'cpp', label: 'C++', extensions: ['.cpp', '.cc', '.hpp'] },
  { id: 'c', label: 'C', extensions: ['.c', '.h'] },
  { id: 'java', label: 'Java', extensions: ['.java'] },
  { id: 'go', label: 'Go', extensions: ['.go'] },
  { id: 'rust', label: 'Rust', extensions: ['.rs'] },
  { id: 'json', label: 'JSON', extensions: ['.json'] },
  { id: 'html', label: 'HTML', extensions: ['.html', '.htm'] },
  { id: 'css', label: 'CSS', extensions: ['.css'] },
  { id: 'scss', label: 'SCSS', extensions: ['.scss'] },
  { id: 'markdown', label: 'Markdown', extensions: ['.md', '.mdx'] },
  { id: 'shell', label: 'Shell Script', extensions: ['.sh', '.zsh', '.bash'] },
  { id: 'yaml', label: 'YAML', extensions: ['.yml', '.yaml'] },
  { id: 'sql', label: 'SQL', extensions: ['.sql'] },
  { id: 'dockerfile', label: 'Dockerfile', extensions: ['Dockerfile'] }
]

interface LanguagePickerModalProps {
  isOpen: boolean
  currentLanguageId: string
  activeFileName: string | null
  onSelectLanguage: (langId: string, label: string) => void
  onClose: () => void
}

export const LanguagePickerModal: React.FC<LanguagePickerModalProps> = ({
  isOpen,
  currentLanguageId,
  activeFileName,
  onSelectLanguage,
  onClose
}) => {
  const [query, setQuery] = useState('')
  const [activeIdx, setActiveIdx] = useState(0)
  const inputRef = useRef<HTMLInputElement>(null)

  const filtered = LANGUAGE_MODES.filter((l) => {
    const q = query.trim().toLowerCase()
    if (!q) return true
    return (
      l.label.toLowerCase().includes(q) ||
      l.id.toLowerCase().includes(q) ||
      l.extensions.some((ext) => ext.toLowerCase().includes(q))
    )
  })

  useEffect(() => {
    if (isOpen) {
      setQuery('')
      setActiveIdx(0)
      requestAnimationFrame(() => inputRef.current?.focus())
    }
  }, [isOpen])

  if (!isOpen) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-14 bg-black/30"
      onClick={onClose}
    >
      <div
        className="w-[460px] max-w-[92vw] glass-popover overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-3 py-2 border-b border-white/[0.08] flex items-center space-x-2">
          <Search className="w-3.5 h-3.5 text-[#858585] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value)
              setActiveIdx(0)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose()
              else if (e.key === 'ArrowDown') {
                e.preventDefault()
                setActiveIdx((i) => Math.min(filtered.length - 1, i + 1))
              } else if (e.key === 'ArrowUp') {
                e.preventDefault()
                setActiveIdx((i) => Math.max(0, i - 1))
              } else if (e.key === 'Enter' && filtered[activeIdx]) {
                onSelectLanguage(filtered[activeIdx].id, filtered[activeIdx].label)
                onClose()
              }
            }}
            placeholder={`Select Language Mode${activeFileName ? ` for ${activeFileName}` : ''}...`}
            className="flex-1 bg-transparent text-[13px] text-[#cccccc] placeholder-[#858585] outline-none"
          />
          <button
            onClick={onClose}
            className="p-0.5 rounded text-[#858585] hover:text-white hover:bg-white/[0.08]"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="max-h-72 overflow-y-auto p-1">
          {filtered.length === 0 ? (
            <div className="px-3 py-4 text-center text-[12px] text-[#858585]">
              No matching language modes
            </div>
          ) : (
            filtered.map((lang, idx) => {
              const isSelected = idx === activeIdx
              const isCurrent = lang.id === currentLanguageId
              return (
                <button
                  key={lang.id}
                  onMouseEnter={() => setActiveIdx(idx)}
                  onClick={() => {
                    onSelectLanguage(lang.id, lang.label)
                    onClose()
                  }}
                  className={`w-full px-2.5 py-1.5 rounded-[6px] flex items-center justify-between text-[12.5px] transition-colors ${
                    isSelected
                      ? 'bg-[#0078d4] text-white'
                      : 'text-[#cccccc] hover:bg-white/[0.06]'
                  }`}
                >
                  <div className="flex items-center space-x-2">
                    <Braces className="w-3.5 h-3.5 opacity-80" />
                    <span>{lang.label}</span>
                    <span className={`text-[11px] font-mono ${isSelected ? 'text-white/80' : 'text-[#858585]'}`}>
                      ({lang.id})
                    </span>
                  </div>
                  <div className="flex items-center space-x-2">
                    <span className={`text-[11px] font-mono ${isSelected ? 'text-white/75' : 'text-[#6e7681]'}`}>
                      {lang.extensions.join(' ')}
                    </span>
                    {isCurrent && <Check className="w-3.5 h-3.5 shrink-0" />}
                  </div>
                </button>
              )
            })
          )}
        </div>
      </div>
    </div>
  )
}
