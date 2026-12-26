import React, { useMemo, useState } from 'react'
import { Wrench, Braces, KeyRound, Binary, Regex, Copy, Check, RefreshCw, X } from 'lucide-react'

type ToolId = 'json' | 'jwt' | 'encode' | 'regex'

interface DevToolsTabProps {
  onClose?: () => void
}

function decodeBase64Url(input: string): string {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(input.length / 4) * 4, '=')
  const binary = atob(padded)
  const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}

function generateUuidV4(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0
    const v = c === 'x' ? r : (r & 0x3) | 0x8
    return v.toString(16)
  })
}

export const DevToolsTab: React.FC<DevToolsTabProps> = ({ onClose }) => {
  const [activeTool, setActiveTool] = useState<ToolId>('json')
  const [copiedKey, setCopiedKey] = useState<string | null>(null)

  // JSON Formatter state
  const [jsonInput, setJsonInput] = useState('{\n  "app": "OmniDev Studio",\n  "version": "1.6.2",\n  "localFirst": true\n}')
  const [jsonOutput, setJsonOutput] = useState('')
  const [jsonError, setJsonError] = useState<string | null>(null)

  // JWT Decoder state
  const [jwtInput, setJwtInput] = useState('')

  // Base64 / URL Encoder state
  const [encodeMode, setEncodeMode] = useState<'base64' | 'url'>('base64')
  const [encodeInput, setEncodeInput] = useState('')
  const [encodeOutput, setEncodeOutput] = useState('')
  const [encodeError, setEncodeError] = useState<string | null>(null)

  // Regex Tester & UUID state
  const [regexPattern, setRegexPattern] = useState('https?://localhost:(\\d+)')
  const [regexFlags, setRegexFlags] = useState('g')
  const [regexSample, setRegexSample] = useState('Dev server running at http://localhost:5173 and API at http://localhost:8000')
  const [uuids, setUuids] = useState<string[]>(() => [generateUuidV4(), generateUuidV4(), generateUuidV4()])

  const copyText = (key: string, value: string) => {
    if (!value) return
    navigator.clipboard?.writeText(value)
    setCopiedKey(key)
    setTimeout(() => setCopiedKey(null), 1500)
  }

  const handleFormatJson = (indent: number) => {
    try {
      const parsed = JSON.parse(jsonInput)
      setJsonOutput(JSON.stringify(parsed, null, indent))
      setJsonError(null)
    } catch (e: any) {
      setJsonError(e?.message || 'Invalid JSON')
      setJsonOutput('')
    }
  }

  const decodedJwt = useMemo(() => {
    const token = jwtInput.trim()
    if (!token) return null
    const parts = token.split('.')
    if (parts.length < 2) return { error: 'JWT must have at least 2 dot-separated segments (header.payload.signature).' }
    try {
      const header = JSON.parse(decodeBase64Url(parts[0]))
      const payload = JSON.parse(decodeBase64Url(parts[1]))
      const exp = typeof payload.exp === 'number' ? new Date(payload.exp * 1000) : null
      const isExpired = exp ? exp.getTime() < Date.now() : null
      return { header, payload, exp, isExpired, error: null }
    } catch (e: any) {
      return { error: e?.message || 'Failed to decode JWT payload' }
    }
  }, [jwtInput])

  const handleEncode = (direction: 'encode' | 'decode') => {
    setEncodeError(null)
    try {
      if (encodeMode === 'base64') {
        if (direction === 'encode') {
          const bytes = new TextEncoder().encode(encodeInput)
          const binary = Array.from(bytes, (b) => String.fromCharCode(b)).join('')
          setEncodeOutput(btoa(binary))
        } else {
          setEncodeOutput(decodeBase64Url(encodeInput.trim()))
        }
      } else {
        setEncodeOutput(direction === 'encode' ? encodeURIComponent(encodeInput) : decodeURIComponent(encodeInput))
      }
    } catch (e: any) {
      setEncodeError(e?.message || 'Conversion failed')
      setEncodeOutput('')
    }
  }

  const regexEvaluation = useMemo(() => {
    if (!regexPattern) return { matches: [] as Array<{ text: string; index: number; groups: string[] }>, error: null }
    if (regexPattern.length > 500) {
      return { matches: [], error: 'Regex pattern too long (max 500 chars for safety).' }
    }
    const sanitizedFlags = regexFlags.replace(/[^gimsuy]/g, '')
    const boundedSample = regexSample.slice(0, 20000)
    try {
      const safeFlags = sanitizedFlags.includes('g') ? sanitizedFlags : `${sanitizedFlags}g`
      const re = new RegExp(regexPattern, safeFlags)
      const matches: Array<{ text: string; index: number; groups: string[] }> = []
      let m: RegExpExecArray | null
      let guard = 0
      while ((m = re.exec(boundedSample)) !== null && guard < 100) {
        guard += 1
        matches.push({ text: m[0], index: m.index, groups: m.slice(1) })
        if (m[0].length === 0) re.lastIndex += 1
      }
      return { matches, error: null }
    } catch (e: any) {
      return { matches: [], error: e?.message || 'Invalid regular expression' }
    }
  }, [regexPattern, regexFlags, regexSample])

  const tools: Array<{ id: ToolId; label: string; Icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'json', label: 'JSON Formatter', Icon: Braces },
    { id: 'jwt', label: 'JWT Decoder', Icon: KeyRound },
    { id: 'encode', label: 'Base64 / URL', Icon: Binary },
    { id: 'regex', label: 'Regex & UUID', Icon: Regex }
  ]

  return (
    <div className="h-full w-full flex flex-col bg-[#1e1e1e] text-zinc-200 overflow-hidden">
      {/* Header */}
      <div className="px-4 py-2.5 border-b border-white/[0.08] flex items-center justify-between bg-[#181818] shrink-0">
        <div className="flex items-center space-x-2">
          <Wrench className="w-4 h-4 text-sky-400" />
          <span className="text-[12.5px] font-semibold text-white">DevTools Utility Suite</span>
          <span className="text-[10.5px] text-zinc-500">100% Local · Offline</span>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="p-1 text-zinc-400 hover:text-white hover:bg-white/[0.08] rounded"
            title="Close DevTools Tab"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Tool Tabs */}
      <div className="px-4 py-2 border-b border-white/[0.06] flex items-center space-x-1.5 bg-[#1b1b1b] shrink-0">
        {tools.map(({ id, label, Icon }) => {
          const active = activeTool === id
          return (
            <button
              key={id}
              onClick={() => setActiveTool(id)}
              className={`inline-flex items-center space-x-1.5 px-3 py-1 rounded-md text-[11.5px] font-medium transition-colors ${
                active
                  ? 'bg-[#0078d4] text-white'
                  : 'bg-white/[0.05] text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.1]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          )
        })}
      </div>

      {/* Tool Workspace */}
      <div className="flex-1 overflow-y-auto p-4">
        {activeTool === 'json' && (
          <div className="h-full flex flex-col space-y-3">
            <div className="flex items-center space-x-2">
              <button
                onClick={() => handleFormatJson(2)}
                className="px-3 py-1 rounded bg-[#0078d4] hover:bg-[#026ec1] text-white text-xs font-medium"
              >
                Format (2 Spaces)
              </button>
              <button
                onClick={() => handleFormatJson(0)}
                className="px-3 py-1 rounded bg-white/[0.08] hover:bg-white/[0.14] text-zinc-200 text-xs"
              >
                Minify
              </button>
              <button
                onClick={() => copyText('json', jsonOutput || jsonInput)}
                className="ml-auto inline-flex items-center space-x-1 px-2.5 py-1 rounded bg-white/[0.06] hover:bg-white/[0.12] text-xs text-zinc-300"
              >
                {copiedKey === 'json' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKey === 'json' ? 'Copied' : 'Copy Output'}</span>
              </button>
            </div>

            {jsonError && (
              <div className="px-3 py-2 rounded bg-red-500/10 border border-red-500/30 text-red-300 text-xs font-mono">
                {jsonError}
              </div>
            )}

            <div className="flex-1 grid grid-cols-2 gap-3 min-h-[320px]">
              <textarea
                value={jsonInput}
                onChange={(e) => setJsonInput(e.target.value)}
                placeholder="Paste raw JSON here..."
                className="w-full h-full bg-[#141414] border border-white/[0.1] rounded-lg p-3 font-mono text-xs text-zinc-200 outline-none focus:border-[#0078d4] resize-none"
              />
              <textarea
                readOnly
                value={jsonOutput}
                placeholder="Formatted JSON output..."
                className="w-full h-full bg-[#141414] border border-white/[0.1] rounded-lg p-3 font-mono text-xs text-emerald-300 outline-none resize-none"
              />
            </div>
          </div>
        )}

        {activeTool === 'jwt' && (
          <div className="space-y-3">
            <textarea
              value={jwtInput}
              onChange={(e) => setJwtInput(e.target.value)}
              rows={4}
              placeholder="Paste JWT token (eyJhbGciOi...) to decode locally..."
              className="w-full bg-[#141414] border border-white/[0.1] rounded-lg p-3 font-mono text-xs text-zinc-200 outline-none focus:border-[#0078d4]"
            />
            {decodedJwt?.error && (
              <div className="px-3 py-2 rounded bg-red-500/10 border border-red-500/30 text-red-300 text-xs font-mono">
                {decodedJwt.error}
              </div>
            )}
            {decodedJwt && !decodedJwt.error && (
              <div className="space-y-3">
                {decodedJwt.exp && (
                  <div
                    className={`inline-flex items-center space-x-2 px-2.5 py-1 rounded text-xs font-medium ${
                      decodedJwt.isExpired
                        ? 'bg-red-500/15 text-red-300 border border-red-500/30'
                        : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                    }`}
                  >
                    <span>{decodedJwt.isExpired ? 'Expired' : 'Valid'}</span>
                    <span className="font-mono text-[11px]">exp: {decodedJwt.exp.toLocaleString()}</span>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-[#141414] border border-white/[0.08] rounded-lg p-3">
                    <div className="text-[10.5px] uppercase tracking-wider text-zinc-500 mb-1.5">Header</div>
                    <pre className="font-mono text-xs text-sky-300 overflow-x-auto">
                      {JSON.stringify(decodedJwt.header, null, 2)}
                    </pre>
                  </div>
                  <div className="bg-[#141414] border border-white/[0.08] rounded-lg p-3">
                    <div className="text-[10.5px] uppercase tracking-wider text-zinc-500 mb-1.5">Payload</div>
                    <pre className="font-mono text-xs text-emerald-300 overflow-x-auto">
                      {JSON.stringify(decodedJwt.payload, null, 2)}
                    </pre>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTool === 'encode' && (
          <div className="space-y-3">
            <div className="flex items-center space-x-2">
              <select
                value={encodeMode}
                onChange={(e) => setEncodeMode(e.target.value as 'base64' | 'url')}
                className="bg-[#252526] border border-white/[0.1] rounded px-2.5 py-1 text-xs text-zinc-200 outline-none"
              >
                <option value="base64">Base64</option>
                <option value="url">URL Component</option>
              </select>
              <button
                onClick={() => handleEncode('encode')}
                className="px-3 py-1 rounded bg-[#0078d4] hover:bg-[#026ec1] text-white text-xs font-medium"
              >
                Encode
              </button>
              <button
                onClick={() => handleEncode('decode')}
                className="px-3 py-1 rounded bg-white/[0.08] hover:bg-white/[0.14] text-zinc-200 text-xs"
              >
                Decode
              </button>
              <button
                onClick={() => copyText('encode', encodeOutput)}
                className="ml-auto inline-flex items-center space-x-1 px-2.5 py-1 rounded bg-white/[0.06] hover:bg-white/[0.12] text-xs text-zinc-300"
              >
                {copiedKey === 'encode' ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedKey === 'encode' ? 'Copied' : 'Copy'}</span>
              </button>
            </div>

            {encodeError && (
              <div className="px-3 py-2 rounded bg-red-500/10 border border-red-500/30 text-red-300 text-xs font-mono">
                {encodeError}
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 min-h-[260px]">
              <textarea
                value={encodeInput}
                onChange={(e) => setEncodeInput(e.target.value)}
                placeholder="Input text..."
                className="w-full h-64 bg-[#141414] border border-white/[0.1] rounded-lg p-3 font-mono text-xs text-zinc-200 outline-none focus:border-[#0078d4] resize-none"
              />
              <textarea
                readOnly
                value={encodeOutput}
                placeholder="Output..."
                className="w-full h-64 bg-[#141414] border border-white/[0.1] rounded-lg p-3 font-mono text-xs text-amber-300 outline-none resize-none"
              />
            </div>
          </div>
        )}

        {activeTool === 'regex' && (
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="flex items-center space-x-2">
                <input
                  value={regexPattern}
                  onChange={(e) => setRegexPattern(e.target.value)}
                  placeholder="Regular expression..."
                  className="flex-1 bg-[#141414] border border-white/[0.1] rounded px-3 py-1.5 font-mono text-xs text-zinc-100 outline-none focus:border-[#0078d4]"
                />
                <input
                  value={regexFlags}
                  onChange={(e) => setRegexFlags(e.target.value)}
                  placeholder="Flags"
                  className="w-20 bg-[#141414] border border-white/[0.1] rounded px-2.5 py-1.5 font-mono text-xs text-sky-300 outline-none focus:border-[#0078d4]"
                />
              </div>
              <textarea
                value={regexSample}
                onChange={(e) => setRegexSample(e.target.value)}
                rows={4}
                placeholder="Test string..."
                className="w-full bg-[#141414] border border-white/[0.1] rounded-lg p-3 font-mono text-xs text-zinc-200 outline-none focus:border-[#0078d4]"
              />
              {regexEvaluation.error ? (
                <div className="text-xs text-red-400 font-mono">{regexEvaluation.error}</div>
              ) : (
                <div className="bg-[#141414] border border-white/[0.08] rounded-lg p-3 space-y-1.5">
                  <div className="text-[11px] text-zinc-400">
                    Matches: <span className="text-emerald-400 font-mono">{regexEvaluation.matches.length}</span>
                  </div>
                  {regexEvaluation.matches.map((m, idx) => (
                    <div key={idx} className="text-xs font-mono flex items-center space-x-2">
                      <span className="text-zinc-500">#{idx + 1}</span>
                      <span className="px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-300">{m.text}</span>
                      <span className="text-zinc-500">@{m.index}</span>
                      {m.groups.length > 0 && (
                        <span className="text-sky-300">groups: [{m.groups.join(', ')}]</span>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="border-t border-white/[0.08] pt-3 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-zinc-300">UUID v4 Generator</span>
                <button
                  onClick={() => setUuids([generateUuidV4(), generateUuidV4(), generateUuidV4()])}
                  className="inline-flex items-center space-x-1 px-2.5 py-1 rounded bg-white/[0.06] hover:bg-white/[0.12] text-xs text-zinc-200"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Regenerate</span>
                </button>
              </div>
              <div className="space-y-1">
                {uuids.map((id) => (
                  <div
                    key={id}
                    className="flex items-center justify-between bg-[#141414] border border-white/[0.06] rounded px-3 py-1.5 font-mono text-xs"
                  >
                    <span className="text-zinc-200">{id}</span>
                    <button
                      onClick={() => copyText(id, id)}
                      className="text-zinc-400 hover:text-white inline-flex items-center space-x-1"
                    >
                      {copiedKey === id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
