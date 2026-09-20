import React, { useState, useEffect, useRef } from 'react'
import {
  ChevronRight,
  ChevronDown,
  CaseSensitive,
  WholeWord,
  Regex,
  ReplaceAll,
  MoreHorizontal,
  FileCode2,
  RefreshCw,
  X
} from 'lucide-react'

export interface SearchFileResult {
  filePath: string
  relativePath: string
  matches: { line: number; column: number; length: number; preview: string }[]
}

interface SearchPanelProps {
  projectPath: string | null
  onJumpToMatch: (filePath: string, line: number, column: number) => void
  onFilesReplaced: (filePaths: string[]) => void
  onOpenFolder?: () => void
  focusSignal?: number
}

export const SearchPanel: React.FC<SearchPanelProps> = ({
  projectPath,
  onJumpToMatch,
  onFilesReplaced,
  onOpenFolder,
  focusSignal
}) => {
  const [query, setQuery] = useState('')
  const [replaceText, setReplaceText] = useState('')
  const [showReplace, setShowReplace] = useState(false)
  const [showFilters, setShowFilters] = useState(false)
  const [includeFilter, setIncludeFilter] = useState('')
  const [excludeFilter, setExcludeFilter] = useState('')
  const [matchCase, setMatchCase] = useState(false)
  const [wholeWord, setWholeWord] = useState(false)
  const [useRegex, setUseRegex] = useState(false)

  const [results, setResults] = useState<SearchFileResult[]>([])
  const [totalMatches, setTotalMatches] = useState(0)
  const [truncated, setTruncated] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isSearching, setIsSearching] = useState(false)
  const [collapsedFiles, setCollapsedFiles] = useState<Record<string, boolean>>({})
  const [statusMessage, setStatusMessage] = useState<string | null>(null)

  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (focusSignal) {
      inputRef.current?.focus()
      inputRef.current?.select()
    }
  }, [focusSignal])

  const runSearch = async () => {
    if (!projectPath || !query.trim() || !window.electronAPI?.searchWorkspace) {
      setResults([])
      setTotalMatches(0)
      setTruncated(false)
      setError(null)
      return
    }
    setIsSearching(true)
    setStatusMessage(null)
    try {
      const res = await window.electronAPI.searchWorkspace(projectPath, query, {
        matchCase,
        wholeWord,
        useRegex,
        include: includeFilter,
        exclude: excludeFilter
      })
      setResults(res.results || [])
      setTotalMatches(res.totalMatches || 0)
      setTruncated(Boolean(res.truncated))
      setError(res.error || null)
    } catch (err: any) {
      setError(err?.message || 'Search failed')
    } finally {
      setIsSearching(false)
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      runSearch()
    }, 180)
    return () => clearTimeout(timer)
  }, [projectPath, query, matchCase, wholeWord, useRegex, includeFilter, excludeFilter])

  const handleReplaceAll = async () => {
    if (!projectPath || !query.trim() || results.length === 0 || !window.electronAPI?.replaceInWorkspace) return
    const targetPaths = results.map((r) => r.filePath)
    const res = await window.electronAPI.replaceInWorkspace(projectPath, query, replaceText, {
      matchCase,
      wholeWord,
      useRegex,
      filePaths: targetPaths
    })
    if (res.error) {
      setError(res.error)
      return
    }
    setStatusMessage(`Replaced ${res.replacedCount} occurrences across ${res.replacedFiles} file(s).`)
    onFilesReplaced(targetPaths)
    runSearch()
  }

  const toggleFile = (filePath: string) => {
    setCollapsedFiles((prev) => ({ ...prev, [filePath]: !prev[filePath] }))
  }

  const renderHighlightedPreview = (preview: string, col: number, length: number) => {
    const startIdx = Math.max(0, col - 1)
    const before = preview.slice(Math.max(0, startIdx - 28), startIdx)
    const hit = preview.slice(startIdx, startIdx + length)
    const after = preview.slice(startIdx + length, startIdx + length + 80)
    return (
      <span className="font-mono text-[11px] truncate">
        {startIdx > 28 && <span className="text-zinc-500">…</span>}
        <span className="text-zinc-400">{before}</span>
        <span className="bg-[#0078d4]/35 text-white rounded-[2px] px-0.5 border border-[#0078d4]/50">
          {hit}
        </span>
        <span className="text-zinc-400">{after}</span>
      </span>
    )
  }

  return (
    <div className="flex flex-col h-full w-full overflow-hidden text-xs select-none">
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-white/[0.06] shrink-0">
        <span className="uppercase tracking-wider text-[10px] font-medium text-zinc-400">Search</span>
        <div className="flex items-center space-x-1">
          <button
            onClick={runSearch}
            title="Refresh Search"
            className="p-1 rounded text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.08]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSearching ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={() => {
              setQuery('')
              setReplaceText('')
              setResults([])
              setTotalMatches(0)
              setStatusMessage(null)
            }}
            title="Clear Search"
            className="p-1 rounded text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.08]"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Inputs */}
      <div className="p-2.5 space-y-2 border-b border-white/[0.06] shrink-0">
        <div className="flex items-start space-x-1">
          <button
            onClick={() => setShowReplace(!showReplace)}
            title="Toggle Replace"
            className="mt-1 p-0.5 rounded text-zinc-400 hover:text-zinc-100 hover:bg-white/[0.08]"
          >
            {showReplace ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
          </button>

          <div className="flex-1 space-y-1.5 min-w-0">
            {/* Search Box */}
            <div className="flex items-center bg-[#252526] border border-white/[0.1] focus-within:border-[#0078d4] rounded px-1.5 py-0.5">
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search"
                className="flex-1 min-w-0 bg-transparent text-[12px] text-zinc-100 placeholder-zinc-500 outline-none py-0.5"
              />
              <div className="flex items-center space-x-0.5 ml-1 shrink-0">
                <button
                  onClick={() => setMatchCase(!matchCase)}
                  title="Match Case"
                  className={`p-0.5 rounded ${
                    matchCase ? 'bg-[#0078d4]/40 text-white border border-[#0078d4]' : 'text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  <CaseSensitive className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setWholeWord(!wholeWord)}
                  title="Match Whole Word"
                  className={`p-0.5 rounded ${
                    wholeWord ? 'bg-[#0078d4]/40 text-white border border-[#0078d4]' : 'text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  <WholeWord className="w-3.5 h-3.5" />
                </button>
                <button
                  onClick={() => setUseRegex(!useRegex)}
                  title="Use Regular Expression"
                  className={`p-0.5 rounded ${
                    useRegex ? 'bg-[#0078d4]/40 text-white border border-[#0078d4]' : 'text-zinc-400 hover:text-zinc-100'
                  }`}
                >
                  <Regex className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Replace Box */}
            {showReplace && (
              <div className="flex items-center space-x-1">
                <div className="flex-1 flex items-center bg-[#252526] border border-white/[0.1] focus-within:border-[#0078d4] rounded px-1.5 py-0.5">
                  <input
                    type="text"
                    value={replaceText}
                    onChange={(e) => setReplaceText(e.target.value)}
                    placeholder="Replace"
                    className="flex-1 min-w-0 bg-transparent text-[12px] text-zinc-100 placeholder-zinc-500 outline-none py-0.5"
                  />
                </div>
                <button
                  onClick={handleReplaceAll}
                  disabled={results.length === 0}
                  title="Replace All"
                  className="p-1.5 rounded bg-white/[0.06] hover:bg-[#0078d4] text-zinc-300 hover:text-white disabled:opacity-40 transition-colors"
                >
                  <ReplaceAll className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Toggle Include/Exclude Filters */}
        <div className="flex items-center justify-between pl-5">
          <span className="text-[11px] text-zinc-400">
            {error ? (
              <span className="text-red-400">{error}</span>
            ) : query.trim() ? (
              `${totalMatches}${truncated ? '+' : ''} results in ${results.length} file${results.length === 1 ? '' : 's'}`
            ) : (
              'Type to search workspace'
            )}
          </span>
          <button
            onClick={() => setShowFilters(!showFilters)}
            title="Toggle Search Details (files to include/exclude)"
            className={`p-0.5 rounded ${
              showFilters ? 'bg-white/[0.12] text-zinc-100' : 'text-zinc-500 hover:text-zinc-200'
            }`}
          >
            <MoreHorizontal className="w-3.5 h-3.5" />
          </button>
        </div>

        {showFilters && (
          <div className="pl-5 space-y-1.5 pt-1">
            <input
              type="text"
              value={includeFilter}
              onChange={(e) => setIncludeFilter(e.target.value)}
              placeholder="files to include (e.g. src, .tsx)"
              className="w-full bg-[#252526] border border-white/[0.1] focus:border-[#0078d4] rounded px-2 py-1 text-[11px] text-zinc-200 placeholder-zinc-500 outline-none"
            />
            <input
              type="text"
              value={excludeFilter}
              onChange={(e) => setExcludeFilter(e.target.value)}
              placeholder="files to exclude (e.g. .md, test)"
              className="w-full bg-[#252526] border border-white/[0.1] focus:border-[#0078d4] rounded px-2 py-1 text-[11px] text-zinc-200 placeholder-zinc-500 outline-none"
            />
          </div>
        )}

        {statusMessage && (
          <div className="pl-5 text-[11px] text-emerald-400">{statusMessage}</div>
        )}
      </div>

      {/* VS Code 3-segment sweeping blue progress bar while searching */}
      {isSearching && (
        <div className="vscode-progress-track shrink-0">
          <div className="vscode-progress-bit" />
          <div className="vscode-progress-bit vscode-progress-bit-2" />
          <div className="vscode-progress-bit vscode-progress-bit-3" />
        </div>
      )}

      {/* Results Tree */}
      <div className="flex-1 overflow-y-auto py-1">
        {!projectPath && (
          <div className="p-4 space-y-3">
            <p className="text-[12px] text-zinc-400 leading-relaxed">
              You have not opened a folder yet. Open a folder to search across project files.
            </p>
            {onOpenFolder && (
              <button
                onClick={onOpenFolder}
                className="w-full py-1.5 px-3 rounded-md bg-[#0078d4] hover:bg-[#1084d8] text-white text-[12px] font-medium transition-colors"
              >
                Open Folder
              </button>
            )}
          </div>
        )}
        {results.map((file) => {
          const isCollapsed = Boolean(collapsedFiles[file.filePath])
          const fileName = file.relativePath.split('/').pop() || file.relativePath
          const dirPart = file.relativePath.includes('/')
            ? file.relativePath.slice(0, file.relativePath.lastIndexOf('/'))
            : ''

          return (
            <div key={file.filePath}>
              <button
                onClick={() => toggleFile(file.filePath)}
                className="w-full flex items-center space-x-1.5 px-2 py-1 hover:bg-white/[0.06] text-left"
              >
                {isCollapsed ? (
                  <ChevronRight className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                ) : (
                  <ChevronDown className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                )}
                <FileCode2 className="w-3.5 h-3.5 text-sky-400/80 shrink-0" />
                <span className="text-[12px] text-zinc-200 font-medium truncate">{fileName}</span>
                {dirPart && <span className="text-[10.5px] text-zinc-500 truncate">{dirPart}</span>}
                <span className="ml-auto px-1.5 py-0.2 rounded-full bg-white/[0.08] text-[10px] text-zinc-300 font-mono shrink-0">
                  {file.matches.length}
                </span>
              </button>

              {!isCollapsed && (
                <div className="pl-5">
                  {file.matches.map((m, idx) => (
                    <button
                      key={`${file.filePath}:${m.line}:${m.column}:${idx}`}
                      onClick={() => onJumpToMatch(file.filePath, m.line, m.column)}
                      className="w-full flex items-center space-x-2 px-2 py-0.5 hover:bg-white/[0.06] text-left rounded-sm"
                    >
                      <span className="text-[10px] font-mono text-zinc-500 w-7 text-right shrink-0">
                        {m.line}
                      </span>
                      {renderHighlightedPreview(m.preview, m.column, m.length)}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )
        })}
      </div>
    </div>
  )
}
