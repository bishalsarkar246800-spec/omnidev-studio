import React, { useState } from 'react'
import { Send, Globe, Clock, CheckCircle2, AlertCircle, X } from 'lucide-react'

const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const

export const RestClientTab: React.FC<{ onClose?: () => void }> = ({ onClose }) => {
  const [method, setMethod] = useState<string>('GET')
  const [url, setUrl] = useState<string>('https://jsonplaceholder.typicode.com/todos/1')
  const [headersJson, setHeadersJson] = useState<string>('{\n  "Content-Type": "application/json"\n}')
  const [bodyText, setBodyText] = useState<string>('{\n  "title": "OmniDev Studio",\n  "completed": false\n}')
  const [activeSubTab, setActiveSubTab] = useState<'body' | 'headers'>('headers')
  const [isLoading, setIsLoading] = useState(false)
  const [response, setResponse] = useState<{
    status: number
    statusText: string
    durationMs: number
    sizeBytes: number
    headers: Record<string, string>
    body: string
    error: string | null
  } | null>(null)

  const handleSend = async (e?: React.FormEvent) => {
    e?.preventDefault()
    if (!url.trim() || !window.electronAPI?.restRequest) return
    setIsLoading(true)
    try {
      let parsedHeaders: Record<string, string> = {}
      try {
        parsedHeaders = JSON.parse(headersJson)
      } catch {}
      const res = await window.electronAPI.restRequest({
        method,
        url: url.trim(),
        headers: parsedHeaders,
        body: method === 'GET' ? undefined : bodyText
      })
      setResponse(res)
    } finally {
      setIsLoading(false)
    }
  }

  const formattedBody = (() => {
    if (!response?.body) return ''
    try {
      return JSON.stringify(JSON.parse(response.body), null, 2)
    } catch {
      return response.body
    }
  })()

  return (
    <div className="flex flex-col h-full w-full bg-[#1f1f1f] text-[#cccccc] overflow-hidden select-none">
      {/* Header */}
      <div className="h-[34px] px-4 border-b border-white/[0.08] bg-[#181818] flex items-center justify-between shrink-0">
        <div className="flex items-center space-x-2 text-[12px] font-medium">
          <Globe className="w-3.5 h-3.5 text-[#3794ff]" />
          <span>REST API Client (Mini Postman)</span>
        </div>
        {onClose && (
          <button onClick={onClose} className="p-1 rounded text-[#858585] hover:text-white hover:bg-white/[0.08]">
            <X className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Request URL Bar */}
      <form onSubmit={handleSend} className="p-3 border-b border-white/[0.08] flex items-center gap-2 shrink-0">
        <select
          value={method}
          onChange={(e) => setMethod(e.target.value)}
          className="bg-[#252526] border border-white/[0.1] rounded-[8px] px-2.5 py-1.5 text-[12px] font-mono font-semibold text-[#4ec9b0] outline-none"
        >
          {METHODS.map((m) => (
            <option key={m} value={m} className="bg-[#181818]">
              {m}
            </option>
          ))}
        </select>

        <input
          type="text"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="https://api.example.com/endpoint"
          className="flex-1 bg-[#252526] border border-white/[0.1] focus:border-[#0078d4] rounded-[8px] px-3 py-1.5 text-[12.5px] font-mono text-white outline-none"
        />

        <button
          type="submit"
          disabled={isLoading}
          className="px-4 py-1.5 rounded-[8px] bg-[#0078d4] hover:bg-[#026ec1] disabled:opacity-50 text-white text-[12px] font-medium flex items-center space-x-1.5 transition-colors"
        >
          <Send className="w-3.5 h-3.5" />
          <span>{isLoading ? 'Sending...' : 'Send'}</span>
        </button>
      </form>

      {/* Request Config + Response Split */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden">
        {/* Left: Headers / Body */}
        <div className="w-full md:w-5/12 border-b md:border-b-0 md:border-r border-white/[0.08] flex flex-col overflow-hidden">
          <div className="px-3 py-1.5 border-b border-white/[0.08] flex items-center space-x-2 text-[11.5px]">
            <button
              onClick={() => setActiveSubTab('headers')}
              className={`px-2 py-0.5 rounded-[5px] ${
                activeSubTab === 'headers' ? 'bg-white/[0.1] text-white' : 'text-[#858585] hover:text-white'
              }`}
            >
              Headers (JSON)
            </button>
            <button
              onClick={() => setActiveSubTab('body')}
              className={`px-2 py-0.5 rounded-[5px] ${
                activeSubTab === 'body' ? 'bg-white/[0.1] text-white' : 'text-[#858585] hover:text-white'
              }`}
            >
              Body (JSON)
            </button>
          </div>
          <textarea
            value={activeSubTab === 'headers' ? headersJson : bodyText}
            onChange={(e) =>
              activeSubTab === 'headers' ? setHeadersJson(e.target.value) : setBodyText(e.target.value)
            }
            className="flex-1 w-full bg-[#1a1a1a] p-3 font-mono text-[12px] text-[#cccccc] outline-none resize-none select-text"
          />
        </div>

        {/* Right: Response Viewer */}
        <div className="flex-1 flex flex-col overflow-hidden">
          <div className="px-3 py-1.5 border-b border-white/[0.08] flex items-center justify-between text-[11.5px]">
            <span className="font-semibold text-[#cccccc]">Response</span>
            {response && (
              <div className="flex items-center space-x-3 font-mono text-[11px]">
                <span
                  className={`flex items-center space-x-1 ${
                    response.status >= 200 && response.status < 300 ? 'text-[#4ec9b0]' : 'text-[#f14c4c]'
                  }`}
                >
                  {response.status >= 200 && response.status < 300 ? (
                    <CheckCircle2 className="w-3 h-3" />
                  ) : (
                    <AlertCircle className="w-3 h-3" />
                  )}
                  <span>
                    {response.status} {response.statusText}
                  </span>
                </span>
                <span className="flex items-center space-x-1 text-[#858585]">
                  <Clock className="w-3 h-3" />
                  <span>{response.durationMs}ms</span>
                </span>
                <span className="text-[#858585]">{(response.sizeBytes / 1024).toFixed(2)} KB</span>
              </div>
            )}
          </div>
          <div className="flex-1 overflow-auto p-3 font-mono text-[12px] select-text">
            {!response ? (
              <div className="h-full flex items-center justify-center text-[#858585] text-[12px]">
                Click Send to inspect live HTTP response
              </div>
            ) : response.error ? (
              <div className="text-[#f14c4c]">{response.error}</div>
            ) : (
              <pre className="whitespace-pre-wrap break-words text-[#cccccc]">{formattedBody}</pre>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
