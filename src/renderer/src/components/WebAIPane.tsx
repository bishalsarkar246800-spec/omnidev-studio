import React, { useState, useRef } from 'react'
import {
  RotateCw,
  ExternalLink,
  Plus,
  Send,
  Download,
  Columns2,
  Mic,
  MicOff,
  X,
  Check,
  Wand2
} from 'lucide-react'

export interface WebAIProvider {
  id: string
  name: string
  url: string
  dot: string
  custom?: boolean
}

export const DEFAULT_WEB_AI_PROVIDERS: WebAIProvider[] = [
  { id: 'gemini', name: 'Gemini', url: 'https://gemini.google.com/app', dot: '#38bdf8' },
  { id: 'chatgpt', name: 'ChatGPT', url: 'https://chatgpt.com', dot: '#10b981' },
  { id: 'claude', name: 'Claude', url: 'https://claude.ai', dot: '#f59e0b' },
  { id: 'deepseek', name: 'DeepSeek', url: 'https://chat.deepseek.com', dot: '#6366f1' },
  { id: 'v0', name: 'v0', url: 'https://v0.dev', dot: '#e5e7eb' }
]

const PROMPT_CHIPS = [
  { label: 'Explain File', prefix: 'Explain how this file works concisely:\n' },
  { label: 'Find Bugs', prefix: 'Review this code and find any bugs or edge cases:\n' },
  { label: 'Optimize', prefix: 'Optimize this code for readability and performance:\n' },
  { label: 'Write Tests', prefix: 'Write clean unit tests for this code:\n' },
  { label: 'Refactor', prefix: 'Refactor this code cleanly without changing behavior:\n' }
]

interface WebAIPaneProps {
  activeFilePath?: string | null
  activeFileContent?: string
  onPullCodeToEditor?: (code: string) => void
  onNotify?: (type: 'info' | 'success' | 'warning', title: string, message: string) => void
}

function buildInjectPromptScript(text: string): string {
  const safeJson = JSON.stringify(text)
  return `(() => {
    const promptText = ${safeJson};
    const candidates = [
      document.querySelector('div.ProseMirror[contenteditable="true"]'),
      document.querySelector('rich-textarea div[contenteditable="true"]'),
      document.querySelector('div[contenteditable="true"][role="textbox"]'),
      document.querySelector('textarea#prompt-textarea'),
      document.querySelector('textarea')
    ].filter(Boolean);
    const el = candidates[0];
    if (!el) return false;
    el.focus();
    if (el.tagName === 'TEXTAREA') {
      const setter = Object.getOwnPropertyDescriptor(window.HTMLTextAreaElement.prototype, 'value')?.set;
      if (setter) setter.call(el, promptText);
      else el.value = promptText;
      el.dispatchEvent(new Event('input', { bubbles: true }));
    } else {
      el.textContent = promptText;
      el.dispatchEvent(new InputEvent('input', { bubbles: true, data: promptText }));
    }
    return true;
  })()`
}

const EXTRACT_LAST_CODE_SCRIPT = `(() => {
  const blocks = Array.from(document.querySelectorAll('pre code, pre'));
  for (let i = blocks.length - 1; i >= 0; i--) {
    const txt = (blocks[i].innerText || blocks[i].textContent || '').trim();
    if (txt.length >= 12) return txt;
  }
  return '';
})()`

export const WebAIPane: React.FC<WebAIPaneProps> = ({
  activeFilePath,
  activeFileContent = '',
  onPullCodeToEditor,
  onNotify
}) => {
  const [providers, setProviders] = useState<WebAIProvider[]>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('omnidev_custom_web_ai') || '[]')
      if (Array.isArray(saved) && saved.length > 0) {
        return [...DEFAULT_WEB_AI_PROVIDERS, ...saved]
      }
    } catch {}
    return DEFAULT_WEB_AI_PROVIDERS
  })

  const [activeProvider, setActiveProvider] = useState<string>('gemini')
  const [mountedIds, setMountedIds] = useState<string[]>(['gemini'])
  const [battleMode, setBattleMode] = useState(false)
  const [battleProvider, setBattleProvider] = useState<string>('claude')
  const [showAddCustom, setShowAddCustom] = useState(false)
  const [showQuickPrompts, setShowQuickPrompts] = useState(false)
  const [customName, setCustomName] = useState('')
  const [customUrl, setCustomUrl] = useState('')
  const [bridgeStatus, setBridgeStatus] = useState<string | null>(null)
  const [isListening, setIsListening] = useState(false)

  const webviewRefs = useRef<Record<string, any>>({})
  const recognitionRef = useRef<any>(null)

  const current = providers.find((p) => p.id === activeProvider) || providers[0]

  const selectProvider = (id: string) => {
    setActiveProvider(id)
    setMountedIds((prev) => (prev.includes(id) ? prev : [...prev, id]))
  }

  const toggleBattleMode = () => {
    setBattleMode((prev) => {
      const next = !prev
      if (next) {
        setMountedIds((m) => (m.includes(battleProvider) ? m : [...m, battleProvider]))
      }
      return next
    })
  }

  const showFlash = (msg: string) => {
    setBridgeStatus(msg)
    setTimeout(() => setBridgeStatus(null), 2000)
  }

  const injectPromptIntoWebviews = async (promptText: string) => {
    const targetIds = battleMode ? Array.from(new Set([activeProvider, battleProvider])) : [activeProvider]
    let injectedAny = false
    for (const id of targetIds) {
      const wv = webviewRefs.current[id]
      if (wv?.executeJavaScript) {
        try {
          const ok = await wv.executeJavaScript(buildInjectPromptScript(promptText))
          if (ok) injectedAny = true
        } catch {}
      }
    }

    if (injectedAny) {
      showFlash(battleMode ? 'Injected into Both AIs ✓' : `Sent to ${current.name} ✓`)
    } else {
      try {
        await navigator.clipboard.writeText(promptText)
        showFlash('Copied to clipboard (⌘V to paste)')
        onNotify?.('info', 'Web AI Bridge', 'Prompt copied to clipboard — press ⌘V inside the chat box.')
      } catch {}
    }
  }

  const handleSendActiveFile = async (prefix = 'Here is my active file:\n') => {
    const fileName = activeFilePath ? activeFilePath.split('/').pop() : 'Untitled'
    const snippet = activeFileContent.slice(0, 12000)
    const prompt = `${prefix}\nFile: ${fileName}\n\`\`\`\n${snippet}\n\`\`\``
    await injectPromptIntoWebviews(prompt)
  }

  const handlePullLastCode = async () => {
    const wv = webviewRefs.current[activeProvider]
    if (!wv?.executeJavaScript) return
    try {
      const code = await wv.executeJavaScript(EXTRACT_LAST_CODE_SCRIPT)
      if (code && code.trim()) {
        onPullCodeToEditor?.(code)
        showFlash('Pulled code to Diff Review ✓')
        onNotify?.('success', 'Web AI Pull', `Extracted latest code block from ${current.name}.`)
      } else {
        showFlash('No code block found')
        onNotify?.('warning', 'Web AI Pull', `No code block detected on ${current.name} yet.`)
      }
    } catch {
      showFlash('Unable to read page')
    }
  }

  const handleAddCustomProvider = (e: React.FormEvent) => {
    e.preventDefault()
    const name = customName.trim()
    let url = customUrl.trim()
    if (!name || !url) return
    if (!/^https?:\/\//i.test(url)) url = `https://${url}`
    const item: WebAIProvider = {
      id: `custom-${Date.now()}`,
      name,
      url,
      dot: '#a855f7',
      custom: true
    }
    const nextCustom = [...providers.filter((p) => p.custom), item]
    localStorage.setItem('omnidev_custom_web_ai', JSON.stringify(nextCustom))
    setProviders([...DEFAULT_WEB_AI_PROVIDERS, ...nextCustom])
    selectProvider(item.id)
    setCustomName('')
    setCustomUrl('')
    setShowAddCustom(false)
  }

  const handleToggleVoice = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SpeechRecognition) {
      onNotify?.('warning', 'Voice Input', 'Speech recognition is not available in this WebView.')
      return
    }
    if (isListening) {
      recognitionRef.current?.stop()
      setIsListening(false)
      return
    }
    const rec = new SpeechRecognition()
    rec.lang = 'en-IN'
    rec.interimResults = false
    rec.onresult = (ev: any) => {
      const transcript = ev.results?.[0]?.[0]?.transcript || ''
      if (transcript) {
        injectPromptIntoWebviews(transcript)
      }
      setIsListening(false)
    }
    rec.onerror = () => setIsListening(false)
    rec.onend = () => setIsListening(false)
    recognitionRef.current = rec
    rec.start()
    setIsListening(true)
  }

  const handleReload = () => {
    webviewRefs.current[activeProvider]?.reload()
  }

  const handleOpenExternal = () => {
    window.open(current.url, '_blank')
  }

  return (
    <div
      className="flex flex-col h-full w-full"
      onClick={() => showQuickPrompts && setShowQuickPrompts(false)}
    >
      {/* Single Ultra-Clean Native 32px Toolbar (Zero Stacked Pill Clutter) */}
      <div className="h-[32px] flex items-center justify-between px-2.5 border-b border-white/[0.08] bg-[#181818]/80 shrink-0 gap-2 select-none relative">
        {/* Left: Clean Borderless Provider Switcher */}
        <div className="flex items-center space-x-1 overflow-x-auto no-scrollbar min-w-0">
          {providers.map((p) => {
            const isActive = activeProvider === p.id
            return (
              <button
                key={p.id}
                onClick={() => selectProvider(p.id)}
                className={`px-2 py-0.5 text-[11.5px] rounded-[5px] transition-colors whitespace-nowrap ${
                  isActive
                    ? 'bg-white/[0.1] text-white font-medium'
                    : 'text-[#858585] hover:text-[#cccccc] hover:bg-white/[0.05]'
                }`}
              >
                {p.name}
              </button>
            )
          })}
          <button
            onClick={() => setShowAddCustom((v) => !v)}
            title="Add Custom AI Website (Perplexity, Grok, OpenWebUI...)"
            className="p-1 text-[#858585] hover:text-white hover:bg-white/[0.08] rounded-[5px] transition-colors shrink-0"
          >
            <Plus className="w-3 h-3" />
          </button>
        </div>

        {/* Right: Quiet Monochrome VS Code Ghost Action Icons */}
        <div className="flex items-center space-x-0.5 shrink-0">
          {bridgeStatus && (
            <span className="flex items-center space-x-1 text-[10.5px] text-[#4ec9b0] mr-1 truncate max-w-[110px]">
              <Check className="w-3 h-3 shrink-0" />
              <span className="truncate">{bridgeStatus}</span>
            </span>
          )}

          {battleMode && (
            <select
              value={battleProvider}
              onChange={(e) => {
                const next = e.target.value
                setBattleProvider(next)
                setMountedIds((m) => (m.includes(next) ? m : [...m, next]))
              }}
              className="bg-white/[0.06] border border-white/[0.08] rounded-[5px] px-1.5 py-0.5 text-[10.5px] text-[#cccccc] outline-none mr-1"
              title="Second AI for Battle Mode"
            >
              {providers.map((p) => (
                <option key={p.id} value={p.id} className="bg-[#181818]">
                  vs {p.name}
                </option>
              ))}
            </select>
          )}

          <button
            onClick={() => handleSendActiveFile()}
            disabled={!activeFilePath}
            title="Send Active File to Web AI"
            className="p-1 text-[#858585] hover:text-white hover:bg-white/[0.08] disabled:opacity-35 rounded-[5px] transition-colors"
          >
            <Send className="w-3.5 h-3.5" strokeWidth={1.6} />
          </button>
          <button
            onClick={handlePullLastCode}
            title="Pull Latest Code Block into Diff Review"
            className="p-1 text-[#858585] hover:text-white hover:bg-white/[0.08] rounded-[5px] transition-colors"
          >
            <Download className="w-3.5 h-3.5" strokeWidth={1.6} />
          </button>
          <div className="relative">
            <button
              onClick={(e) => {
                e.stopPropagation()
                setShowQuickPrompts((v) => !v)
              }}
              disabled={!activeFilePath}
              title="Quick Prompts (Explain, Find Bugs, Optimize, Tests, Refactor)"
              className={`p-1 rounded-[5px] disabled:opacity-35 transition-colors ${
                showQuickPrompts
                  ? 'text-white bg-white/[0.12]'
                  : 'text-[#858585] hover:text-white hover:bg-white/[0.08]'
              }`}
            >
              <Wand2 className="w-3.5 h-3.5" strokeWidth={1.6} />
            </button>
            {showQuickPrompts && (
              <div
                className="absolute right-0 top-7 z-40 w-44 glass-popover p-1 text-[11.5px] text-[#cccccc] space-y-0.5"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="px-2 py-1 text-[10px] uppercase tracking-wider text-[#858585] font-semibold">
                  Quick Actions
                </div>
                {PROMPT_CHIPS.map((chip) => (
                  <button
                    key={chip.label}
                    onClick={() => {
                      setShowQuickPrompts(false)
                      handleSendActiveFile(chip.prefix)
                    }}
                    className="w-full text-left px-2 py-1 rounded-[5px] hover:bg-[#0078d4] hover:text-white transition-colors"
                  >
                    {chip.label}
                  </button>
                ))}
              </div>
            )}
          </div>
          <button
            onClick={handleToggleVoice}
            title="Voice-to-Prompt (Hindi / English)"
            className={`p-1 rounded-[5px] transition-colors ${
              isListening
                ? 'text-red-400 bg-red-500/20 animate-pulse'
                : 'text-[#858585] hover:text-white hover:bg-white/[0.08]'
            }`}
          >
            {isListening ? <MicOff className="w-3.5 h-3.5" strokeWidth={1.6} /> : <Mic className="w-3.5 h-3.5" strokeWidth={1.6} />}
          </button>
          <button
            onClick={toggleBattleMode}
            title="Split Compare 2 Web AIs Side-by-Side"
            className={`p-1 rounded-[5px] transition-colors ${
              battleMode
                ? 'text-white bg-white/[0.12]'
                : 'text-[#858585] hover:text-white hover:bg-white/[0.08]'
            }`}
          >
            <Columns2 className="w-3.5 h-3.5" strokeWidth={1.6} />
          </button>
          <button
            onClick={handleReload}
            title="Reload Active Web AI"
            className="p-1 text-[#858585] hover:text-white hover:bg-white/[0.08] rounded-[5px] transition-colors"
          >
            <RotateCw className="w-3.5 h-3.5" strokeWidth={1.6} />
          </button>
          <button
            onClick={handleOpenExternal}
            title="Open in Browser"
            className="p-1 text-[#858585] hover:text-white hover:bg-white/[0.08] rounded-[5px] transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" strokeWidth={1.6} />
          </button>
        </div>
      </div>

      {/* Optional Add Custom AI URL Form */}
      {showAddCustom && (
        <form
          onSubmit={handleAddCustomProvider}
          className="px-2.5 py-1.5 border-b border-white/[0.08] bg-[#1e1e1e] flex items-center gap-1.5 shrink-0"
        >
          <input
            type="text"
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            placeholder="Name (e.g. Perplexity)"
            className="w-28 bg-[#242424] border border-white/[0.1] focus:border-[#0078d4] rounded-[6px] px-2 py-1 text-[11px] text-white outline-none"
          />
          <input
            type="text"
            value={customUrl}
            onChange={(e) => setCustomUrl(e.target.value)}
            placeholder="https://perplexity.ai"
            className="flex-1 bg-[#242424] border border-white/[0.1] focus:border-[#0078d4] rounded-[6px] px-2 py-1 text-[11px] text-white outline-none"
          />
          <button
            type="submit"
            className="px-2 py-1 rounded-[6px] bg-[#0078d4] hover:bg-[#026ec1] text-white text-[11px] font-medium"
          >
            Add
          </button>
          <button
            type="button"
            onClick={() => setShowAddCustom(false)}
            className="p-1 text-[#858585] hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </form>
      )}

      {/* 3. Keep-Alive Webview Container (Single or Side-by-Side Battle Mode) */}
      <div className={`flex-1 w-full h-full bg-[#0b0d13] relative ${battleMode ? 'flex flex-row' : ''}`}>
        {providers
          .filter((p) => mountedIds.includes(p.id))
          .map((p) => {
            const isPrimary = p.id === activeProvider
            const isSecondary = battleMode && p.id === battleProvider && p.id !== activeProvider
            const isVisible = isPrimary || isSecondary

            return (
              <div
                key={p.id}
                className={
                  isVisible
                    ? battleMode
                      ? 'flex-1 h-full relative border-r last:border-r-0 border-white/[0.08]'
                      : 'w-full h-full relative'
                    : 'hidden'
                }
              >
                <webview
                  ref={(el: any) => {
                    if (el) webviewRefs.current[p.id] = el
                  }}
                  src={p.url}
                  className="w-full h-full border-0"
                  // @ts-ignore
                  allowpopups="true"
                  partition="persist:omni_web_ai"
                  useragent="Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36"
                />
              </div>
            )
          })}
      </div>
    </div>
  )
}
