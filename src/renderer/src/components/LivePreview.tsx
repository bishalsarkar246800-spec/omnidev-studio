import React, { useRef, useState, useEffect } from 'react'
import {
  RotateCw,
  ArrowLeft,
  ArrowRight,
  ExternalLink,
  Laptop,
  Tablet,
  Smartphone,
  Code2,
  AlertTriangle,
  Sparkles,
  X
} from 'lucide-react'

interface LivePreviewProps {
  detectedUrl: string | null
  reloadNonce?: number
  onStartLiveServer?: () => void
  onSendErrorToAi?: (errorMsg: string) => void
}

export const LivePreview: React.FC<LivePreviewProps> = ({
  detectedUrl,
  reloadNonce = 0,
  onStartLiveServer,
  onSendErrorToAi
}) => {
  const [url, setUrl] = useState(detectedUrl || 'http://localhost:5173')
  const [inputUrl, setInputUrl] = useState(detectedUrl || 'http://localhost:5173')
  const [viewport, setViewport] = useState<'desktop' | 'tablet' | 'mobile'>('desktop')
  const [consoleErrors, setConsoleErrors] = useState<string[]>([])
  const [loadFailed, setLoadFailed] = useState(false)
  const webviewRef = useRef<any>(null)
  const domReadyRef = useRef(false)

  useEffect(() => {
    const wv = webviewRef.current
    if (!wv) return
    domReadyRef.current = false
    const onDomReady = () => {
      domReadyRef.current = true
    }
    const onConsole = (ev: any) => {
      if (ev.level >= 2 && ev.message) {
        setConsoleErrors((prev) => [...prev.slice(-9), String(ev.message)])
      }
    }
    const onFail = (ev: any) => {
      // Ignore benign aborted navigations (-3)
      if (ev?.errorCode !== -3) {
        setLoadFailed(true)
      }
    }
    const onSuccess = () => {
      setLoadFailed(false)
    }
    wv.addEventListener?.('dom-ready', onDomReady)
    wv.addEventListener?.('console-message', onConsole)
    wv.addEventListener?.('did-fail-load', onFail)
    wv.addEventListener?.('did-finish-load', onSuccess)
    return () => {
      domReadyRef.current = false
      wv.removeEventListener?.('dom-ready', onDomReady)
      wv.removeEventListener?.('console-message', onConsole)
      wv.removeEventListener?.('did-fail-load', onFail)
      wv.removeEventListener?.('did-finish-load', onSuccess)
    }
  }, [url])

  useEffect(() => {
    if (detectedUrl) {
      setLoadFailed(false)
      setUrl(detectedUrl)
      setInputUrl(detectedUrl)
    }
  }, [detectedUrl])

  useEffect(() => {
    if (reloadNonce > 0 && domReadyRef.current) {
      setLoadFailed(false)
      try {
        webviewRef.current?.reload()
      } catch {
        // ignore if guest not yet attached
      }
    }
  }, [reloadNonce])

  const handleNavigate = (e: React.FormEvent) => {
    e.preventDefault()
    let target = inputUrl.trim()
    if (!target.startsWith('http://') && !target.startsWith('https://')) {
      target = 'http://' + target
    }
    setUrl(target)
    setInputUrl(target)
  }

  const handleReload = () => {
    if (!domReadyRef.current) return
    try {
      webviewRef.current?.reload()
    } catch {
      // ignore if guest not ready
    }
  }

  const handleBack = () => {
    if (!domReadyRef.current) return
    try {
      webviewRef.current?.goBack()
    } catch {
      // ignore if guest not ready
    }
  }

  const handleForward = () => {
    if (!domReadyRef.current) return
    try {
      webviewRef.current?.goForward()
    } catch {
      // ignore if guest not ready
    }
  }

  const handleOpenExternal = () => {
    window.open(url, '_blank')
  }

  const handleToggleDevTools = () => {
    if (!domReadyRef.current) return
    try {
      if (webviewRef.current?.isDevToolsOpened()) {
        webviewRef.current?.closeDevTools()
      } else {
        webviewRef.current?.openDevTools()
      }
    } catch {
      // ignore if guest not ready
    }
  }

  const getViewportWidth = () => {
    switch (viewport) {
      case 'mobile':
        return '390px'
      case 'tablet':
        return '768px'
      case 'desktop':
      default:
        return '100%'
    }
  }

  return (
    <div className="flex flex-col h-full w-full bg-[#090a0f] border-l border-[#1e2430]">
      {/* Auto-detected URL banner */}
      {detectedUrl && detectedUrl !== url && (
        <div className="flex items-center justify-between px-3 py-1.5 bg-indigo-950/60 border-b border-indigo-800/50 text-xs text-indigo-300">
          <span>Active server detected at {detectedUrl}</span>
          <button
            onClick={() => {
              setUrl(detectedUrl)
              setInputUrl(detectedUrl)
            }}
            className="px-2 py-0.5 bg-blue-600 hover:bg-blue-500 text-white rounded text-[11px] font-medium"
          >
            Load in Preview
          </button>
        </div>
      )}

      {/* Browser Controls Toolbar */}
      <div className="flex items-center justify-between px-3 py-1.5 bg-[#14171d] border-b border-zinc-800/80 space-x-2">
        <div className="flex items-center space-x-1">
          <button
            onClick={handleBack}
            title="Back"
            className="p-1 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/80 rounded"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={handleForward}
            title="Forward"
            className="p-1 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/80 rounded"
          >
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={handleReload}
            title="Reload"
            className="p-1 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/80 rounded"
          >
            <RotateCw className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Address Bar */}
        <form onSubmit={handleNavigate} className="flex-1 max-w-lg">
          <input
            type="text"
            value={inputUrl}
            onChange={(e) => setInputUrl(e.target.value)}
            className="w-full bg-[#111317] border border-zinc-800 focus:border-blue-500/80 rounded px-2.5 py-0.5 text-xs text-zinc-200 outline-none"
            placeholder="http://localhost:5173"
          />
        </form>

        {/* Viewport Toggles and Tools */}
        <div className="flex items-center space-x-1">
          <div className="flex items-center bg-[#181b21] rounded p-0.5 border border-zinc-800">
            <button
              onClick={() => setViewport('desktop')}
              title="Desktop View (100%)"
              className={`p-1 rounded ${
                viewport === 'desktop' ? 'bg-zinc-700 text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Laptop className="w-3 h-3" />
            </button>
            <button
              onClick={() => setViewport('tablet')}
              title="Tablet View (768px)"
              className={`p-1 rounded ${
                viewport === 'tablet' ? 'bg-zinc-700 text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Tablet className="w-3 h-3" />
            </button>
            <button
              onClick={() => setViewport('mobile')}
              title="Mobile View (390px)"
              className={`p-1 rounded ${
                viewport === 'mobile' ? 'bg-zinc-700 text-white' : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Smartphone className="w-3 h-3" />
            </button>
          </div>

          <button
            onClick={handleToggleDevTools}
            title="Toggle DevTools"
            className="p-1 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/80 rounded"
          >
            <Code2 className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={handleOpenExternal}
            title="Open in default browser"
            className="p-1 text-zinc-400 hover:text-zinc-100 hover:bg-zinc-800/80 rounded"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Embedded Webview Container */}
      <div className="flex-1 relative flex justify-center items-stretch bg-[#0d0f13] overflow-hidden p-2">
        <div
          className="h-full bg-white rounded-md shadow-2xl overflow-hidden transition-all duration-200 relative"
          style={{ width: getViewportWidth() }}
        >
          <webview
            ref={webviewRef}
            src={url}
            className="w-full h-full border-0"
            // @ts-ignore
            allowpopups="true"
          />
          {loadFailed && (
            <div className="absolute inset-0 bg-[#141416] flex flex-col items-center justify-center p-6 text-center space-y-3">
              <div className="text-[13px] font-medium text-zinc-200">
                No server running at <span className="font-mono text-sky-400">{url}</span>
              </div>
              <p className="text-[11.5px] text-zinc-400 max-w-xs leading-relaxed">
                Start the built-in Live Server to preview your HTML/CSS/JS workspace instantly, or run your dev server in Terminal.
              </p>
              <div className="flex items-center space-x-2 pt-1">
                {onStartLiveServer && (
                  <button
                    onClick={() => {
                      setLoadFailed(false)
                      onStartLiveServer()
                    }}
                    className="px-3.5 py-1.5 rounded-lg bg-[#0A84FF] hover:bg-[#1a8eff] text-white text-xs font-medium transition-colors"
                  >
                    Start Live Server
                  </button>
                )}
                <button
                  onClick={() => {
                    setLoadFailed(false)
                    handleReload()
                  }}
                  className="px-3 py-1.5 rounded-lg bg-white/[0.08] hover:bg-white/[0.14] text-zinc-200 text-xs transition-colors"
                >
                  Retry
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
      {/* Captured Preview Console Errors Bar -> 1-Click Send to AI */}
      {consoleErrors.length > 0 && (
        <div className="px-3 py-1.5 bg-red-950/50 border-t border-red-500/30 flex items-center justify-between gap-2 text-[11px] text-red-200 shrink-0">
          <div className="flex items-center space-x-1.5 min-w-0">
            <AlertTriangle className="w-3.5 h-3.5 text-red-400 shrink-0" />
            <span className="truncate font-mono">{consoleErrors[consoleErrors.length - 1]}</span>
          </div>
          <div className="flex items-center space-x-1 shrink-0">
            {onSendErrorToAi && (
              <button
                onClick={() => onSendErrorToAi(consoleErrors.join('\n'))}
                className="flex items-center space-x-1 px-2 py-0.5 rounded-[5px] bg-[#0078d4] hover:bg-[#026ec1] text-white font-medium"
              >
                <Sparkles className="w-3 h-3" />
                <span>Fix with AI</span>
              </button>
            )}
            <button
              onClick={() => setConsoleErrors([])}
              className="p-0.5 text-red-300 hover:text-white"
              title="Clear console errors"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
