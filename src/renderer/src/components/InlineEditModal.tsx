import React, { useState, useRef, useEffect } from 'react'
import { Sparkles, Send, X, RotateCw } from 'lucide-react'

interface InlineEditModalProps {
  isOpen: boolean
  filePath: string | null
  fileContent: string
  onClose: () => void
  onProposedEdit: (proposedContent: string) => void
}

export const InlineEditModal: React.FC<InlineEditModalProps> = ({
  isOpen,
  filePath,
  fileContent,
  onClose,
  onProposedEdit
}) => {
  const [instruction, setInstruction] = useState('')
  const [provider, setProvider] = useState('claude')
  const [model, setModel] = useState('claude-3-7-sonnet-20250219')
  const [isGenerating, setIsGenerating] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (isOpen) {
      setInstruction('')
      setError(null)
      setTimeout(() => inputRef.current?.focus(), 20)
    }
  }, [isOpen])

  if (!isOpen || !filePath) return null

  const handleSubmit = () => {
    if (!instruction.trim() || isGenerating || !window.electronAPI?.aiChatStream) return
    setIsGenerating(true)
    setError(null)
    let accumulated = ''

    const prompt = [
      `Edit the following file (${filePath.split('/').pop()}) according to the user's instruction.`,
      'Return ONLY the complete updated file inside a single fenced code block without extra prose.',
      '',
      `Instruction: ${instruction.trim()}`,
      '',
      'Current File:',
      '```',
      fileContent.slice(0, 10000),
      '```'
    ].join('\n')

    window.electronAPI.aiChatStream(
      { provider, model, messages: [{ role: 'user', content: prompt }] },
      (chunk) => {
        accumulated += chunk
      },
      () => {
        setIsGenerating(false)
        const match = accumulated.match(/```(?:[a-zA-Z0-9_-]*\n)?([\s\S]*?)```/)
        const proposed = match ? match[1].trim() : accumulated.trim()
        if (proposed) {
          onProposedEdit(proposed)
          onClose()
        } else {
          setError('Model returned empty edit.')
        }
      },
      (err) => {
        setIsGenerating(false)
        setError(err)
      }
    )
  }

  return (
    <div
      className="fixed inset-0 z-50 bg-black/30 flex items-start justify-center pt-16"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl rounded-xl border border-[#0078d4]/60 bg-[#252526] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-3 py-2 border-b border-white/[0.08] flex items-center justify-between text-xs">
          <div className="flex items-center space-x-2">
            <Sparkles className="w-3.5 h-3.5 text-[#3794ff]" />
            <span className="font-semibold text-white">Inline Edit (⌘I)</span>
            <span className="text-[11px] font-mono text-zinc-400 truncate max-w-[200px]">
              {filePath.split('/').pop()}
            </span>
          </div>
          <div className="flex items-center space-x-1.5">
            <select
              value={provider}
              onChange={(e) => {
                const p = e.target.value
                setProvider(p)
                if (p === 'claude') setModel('claude-3-7-sonnet-20250219')
                else if (p === 'openai') setModel('gpt-4o')
                else if (p === 'gemini') setModel('gemini-2.5-flash')
                else if (p === 'deepseek') setModel('deepseek-chat')
                else setModel('qwen2.5-coder')
              }}
              className="bg-[#181818] border border-white/[0.1] rounded px-1.5 py-0.5 text-[10.5px] text-zinc-300 outline-none"
            >
              <option value="claude">Claude</option>
              <option value="openai">Codex/OpenAI</option>
              <option value="gemini">Gemini</option>
              <option value="deepseek">DeepSeek</option>
              <option value="ollama">Ollama</option>
            </select>
            <button onClick={onClose} className="p-0.5 text-zinc-400 hover:text-white">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {isGenerating && (
          <div className="vscode-progress-track">
            <div className="vscode-progress-bit" />
            <div className="vscode-progress-bit vscode-progress-bit-2" />
            <div className="vscode-progress-bit vscode-progress-bit-3" />
          </div>
        )}

        <div className="p-2.5 flex items-center space-x-2">
          <input
            ref={inputRef}
            type="text"
            value={instruction}
            onChange={(e) => setInstruction(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') onClose()
              else if (e.key === 'Enter') handleSubmit()
            }}
            placeholder="Describe edit (e.g. 'add TypeScript error handling', 'refactor to async/await')..."
            className="flex-1 bg-[#181818] border border-white/[0.1] focus:border-[#0078d4] rounded-lg px-3 py-1.5 text-xs text-zinc-100 placeholder-zinc-500 outline-none"
          />
          <button
            onClick={handleSubmit}
            disabled={isGenerating || !instruction.trim()}
            className="px-3 py-1.5 rounded-lg bg-[#0078d4] hover:bg-[#1084d8] disabled:opacity-40 text-white text-xs font-medium flex items-center space-x-1.5"
          >
            {isGenerating ? <RotateCw className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
            <span>Edit</span>
          </button>
        </div>

        {error && <div className="px-3 pb-2.5 text-[11px] text-red-400">⚠️ {error}</div>}
      </div>
    </div>
  )
}
