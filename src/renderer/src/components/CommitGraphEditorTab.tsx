import React, { useState, useEffect, useMemo } from 'react'
import {
  GitBranch,
  GitCommit,
  RotateCw,
  Search,
  Tag,
  Copy,
  Check,
  FileDiff,
  UploadCloud,
  X
} from 'lucide-react'
import type { GitCommitItem, GitStatusData } from './GitLensPanel'

const LANE_COLORS = ['#3794ff', '#10b981', '#a855f7', '#f59e0b', '#ec4899', '#06b6d4']

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/)
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
  return name.slice(0, 2).toUpperCase() || 'DV'
}

export const CommitGraphEditorTab: React.FC<{
  projectPath: string | null
  gitStatus?: GitStatusData
  onSelectFile?: (fullPath: string) => void
  onPush?: () => void
}> = ({ projectPath, gitStatus, onSelectFile, onPush }) => {
  const [commits, setCommits] = useState<GitCommitItem[]>([])
  const [loading, setLoading] = useState(false)
  const [query, setQuery] = useState('')
  const [selectedCommit, setSelectedCommit] = useState<GitCommitItem | null>(null)
  const [details, setDetails] = useState<{ body: string; files: { status: string; path: string }[] } | null>(null)
  const [copiedHash, setCopiedHash] = useState<string | null>(null)

  const fetchHistory = async () => {
    if (!projectPath || !window.electronAPI) return
    setLoading(true)
    try {
      const res = await window.electronAPI.gitGetHistory(projectPath)
      setCommits(res || [])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchHistory()
  }, [projectPath, gitStatus?.modified])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return commits
    return commits.filter(
      (c) =>
        c.message.toLowerCase().includes(q) ||
        c.author.toLowerCase().includes(q) ||
        c.shortHash.toLowerCase().includes(q) ||
        c.refs.some((r) => r.toLowerCase().includes(q))
    )
  }, [commits, query])

  const handleSelectCommit = async (commit: GitCommitItem) => {
    setSelectedCommit(commit)
    if (projectPath && window.electronAPI) {
      const d = await window.electronAPI.gitGetCommitDetails(projectPath, commit.hash)
      setDetails(d)
    }
  }

  const handleCopySha = (hash: string, e: React.MouseEvent) => {
    e.stopPropagation()
    navigator.clipboard?.writeText(hash)
    setCopiedHash(hash)
    setTimeout(() => setCopiedHash(null), 1500)
  }

  return (
    <div className="h-full w-full flex flex-col overflow-hidden bg-[#1f1f1f] text-zinc-200 select-none">
      {/* Top GitLens Commit Graph Toolbar */}
      <div className="h-10 px-4 border-b border-white/[0.08] bg-[#181818] flex items-center justify-between gap-3 shrink-0">
        <div className="flex items-center space-x-2.5 min-w-0">
          <GitBranch className="w-4 h-4 text-[#3794ff] shrink-0" />
          <span className="text-xs font-semibold text-white">GitLens Commit Graph</span>
          <span className="px-2 py-0.5 rounded-full bg-[#0078d4]/20 border border-[#0078d4]/40 text-[#3794ff] font-mono text-[10.5px]">
            {gitStatus?.branch || 'main'}
          </span>
          <span className="text-[11px] text-zinc-500 font-mono">{filtered.length} commits</span>
        </div>

        <div className="flex items-center space-x-2">
          <div className="flex items-center bg-[#252526] border border-white/[0.1] focus-within:border-[#0078d4] rounded-md px-2 py-1 w-64">
            <Search className="w-3.5 h-3.5 text-zinc-500 mr-1.5 shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search commits, authors, SHAs, tags..."
              className="flex-1 bg-transparent text-[11.5px] text-zinc-200 placeholder-zinc-500 outline-none"
            />
          </div>
          {onPush && (
            <button
              onClick={onPush}
              className="flex items-center space-x-1.5 px-2.5 py-1 rounded-md bg-white/[0.07] hover:bg-white/[0.12] text-zinc-200 text-[11px] font-medium"
            >
              <UploadCloud className="w-3.5 h-3.5" />
              <span>Push</span>
            </button>
          )}
          <button
            onClick={fetchHistory}
            title="Refresh Commit Graph"
            className="p-1.5 rounded-md text-zinc-400 hover:text-white hover:bg-white/[0.08]"
          >
            <RotateCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {loading && (
        <div className="vscode-progress-track shrink-0">
          <div className="vscode-progress-bit" />
          <div className="vscode-progress-bit vscode-progress-bit-2" />
          <div className="vscode-progress-bit vscode-progress-bit-3" />
        </div>
      )}

      {/* Main Split: Graph Table + Commit Inspector Drawer */}
      <div className="flex-1 flex overflow-hidden">
        <div className="flex-1 overflow-y-auto">
          {!projectPath ? (
            <div className="h-full flex items-center justify-center text-xs text-zinc-500">
              Open a Git repository folder to view its Commit Graph.
            </div>
          ) : (
            <div className="min-w-[640px]">
              {/* Column Headers */}
              <div className="grid grid-cols-[64px_1fr_140px_110px_86px] px-3 py-1.5 border-b border-white/[0.07] bg-[#181818]/70 text-[10px] uppercase tracking-wider font-semibold text-zinc-500 sticky top-0 z-10">
                <span>Graph</span>
                <span>Commit Message &amp; Refs</span>
                <span>Author</span>
                <span>Date</span>
                <span className="text-right">SHA</span>
              </div>

              {filtered.map((c, idx) => {
                const isSelected = selectedCommit?.hash === c.hash
                const isMerge = c.parents.length > 1
                const lane = isMerge ? 1 : 0
                const color = LANE_COLORS[lane % LANE_COLORS.length]
                const cx = 18 + lane * 14

                return (
                  <div
                    key={c.hash}
                    onClick={() => handleSelectCommit(c)}
                    className={`grid grid-cols-[64px_1fr_140px_110px_86px] items-center px-3 h-8 border-b border-white/[0.03] text-xs cursor-pointer transition-colors ${
                      isSelected ? 'bg-[#04395e]/70 text-white' : 'hover:bg-white/[0.04] text-zinc-300'
                    }`}
                  >
                    {/* Multi-lane SVG Branch Rail */}
                    <svg width="56" height="32" className="shrink-0 overflow-visible">
                      {idx > 0 && (
                        <line x1={18} y1={0} x2={18} y2={16} stroke={LANE_COLORS[0]} strokeWidth="2" />
                      )}
                      {idx < filtered.length - 1 && (
                        <line x1={18} y1={16} x2={18} y2={32} stroke={LANE_COLORS[0]} strokeWidth="2" />
                      )}
                      {isMerge && (
                        <path
                          d={`M 18 16 C ${cx} 16, ${cx} 24, 18 32`}
                          fill="none"
                          stroke={LANE_COLORS[1]}
                          strokeWidth="1.75"
                        />
                      )}
                      <circle
                        cx={cx}
                        cy={16}
                        r={idx === 0 ? 5 : 4}
                        fill={idx === 0 ? '#0078d4' : '#1f1f1f'}
                        stroke={color}
                        strokeWidth="2.2"
                      />
                    </svg>

                    {/* Message + Branch/Tag Pills */}
                    <div className="flex items-center space-x-1.5 min-w-0 pr-3">
                      {c.refs.slice(0, 3).map((ref) => {
                        const isTag = ref.startsWith('tag:')
                        const isHead = ref.includes('HEAD')
                        return (
                          <span
                            key={ref}
                            className={`inline-flex items-center space-x-1 px-1.5 py-0.2 rounded text-[10px] font-mono shrink-0 ${
                              isTag
                                ? 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
                                : isHead
                                ? 'bg-[#0078d4]/30 text-sky-200 border border-[#0078d4]/50'
                                : 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                            }`}
                          >
                            {isTag ? <Tag className="w-2.5 h-2.5" /> : <GitBranch className="w-2.5 h-2.5" />}
                            <span>{ref.replace(/^tag:\s*/, '')}</span>
                          </span>
                        )
                      })}
                      <span className="truncate font-medium">{c.message}</span>
                    </div>

                    {/* Author */}
                    <div className="flex items-center space-x-1.5 min-w-0 pr-2">
                      <span className="w-5 h-5 rounded-full bg-[#0078d4]/25 border border-[#0078d4]/40 text-[9.5px] font-semibold text-sky-300 flex items-center justify-center shrink-0">
                        {getInitials(c.author)}
                      </span>
                      <span className="truncate text-[11px] text-zinc-400">{c.author}</span>
                    </div>

                    {/* Relative Date */}
                    <span className="text-[11px] text-zinc-500 truncate">{c.relativeDate}</span>

                    {/* Copyable SHA */}
                    <button
                      onClick={(e) => handleCopySha(c.hash, e)}
                      title="Copy full commit SHA"
                      className="ml-auto inline-flex items-center space-x-1 font-mono text-[11px] text-zinc-400 hover:text-sky-300"
                    >
                      <span>{c.shortHash}</span>
                      {copiedHash === c.hash ? (
                        <Check className="w-3 h-3 text-emerald-400" />
                      ) : (
                        <Copy className="w-3 h-3 opacity-60" />
                      )}
                    </button>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Commit Inspector Drawer */}
        {selectedCommit && (
          <div className="w-80 border-l border-white/[0.08] bg-[#181818] flex flex-col overflow-hidden shrink-0">
            <div className="px-3 py-2 border-b border-white/[0.08] flex items-center justify-between">
              <div className="flex items-center space-x-1.5 text-xs font-semibold text-white">
                <GitCommit className="w-3.5 h-3.5 text-[#3794ff]" />
                <span>Commit {selectedCommit.shortHash}</span>
              </div>
              <button
                onClick={() => setSelectedCommit(null)}
                className="p-1 rounded hover:bg-white/[0.08] text-zinc-400 hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
            <div className="p-3 space-y-3 overflow-y-auto flex-1 text-xs">
              <div>
                <div className="font-semibold text-zinc-100 leading-snug">{selectedCommit.message}</div>
                <div className="text-[11px] text-zinc-400 mt-1">
                  {selectedCommit.author} · {selectedCommit.relativeDate}
                </div>
              </div>
              {details?.body && (
                <pre className="whitespace-pre-wrap font-sans text-[11.5px] text-zinc-400 bg-black/25 p-2 rounded border border-white/[0.06]">
                  {details.body}
                </pre>
              )}
              <div className="space-y-1">
                <div className="text-[10px] uppercase tracking-wider text-zinc-500 font-semibold">
                  Files Changed ({details?.files?.length || 0})
                </div>
                {(details?.files || []).map((f) => (
                  <button
                    key={f.path}
                    onClick={() => {
                      if (projectPath && onSelectFile) {
                        onSelectFile(`${projectPath.replace(/\/$/, '')}/${f.path}`)
                      }
                    }}
                    className="w-full flex items-center justify-between px-2 py-1 rounded hover:bg-white/[0.06] text-left"
                  >
                    <span className="flex items-center space-x-1.5 min-w-0">
                      <FileDiff className="w-3.5 h-3.5 text-zinc-500 shrink-0" />
                      <span className="truncate text-[11.5px] text-zinc-200">{f.path}</span>
                    </span>
                    <span className="font-mono text-[10.5px] font-bold text-amber-300 ml-2">{f.status}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
