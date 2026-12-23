import React, { useState, useEffect, useMemo } from 'react'
import { Group, Panel, Separator } from 'react-resizable-panels'
import {
  GitBranch,
  RotateCw,
  Search,
  UploadCloud,
  Sparkles,
  Plus,
  Minus,
  Undo2,
  Archive,
  ChevronRight,
  ChevronDown,
  Check,
  GitCommit,
  FileDiff,
  ShieldAlert,
  X
} from 'lucide-react'
import { scanContentForSecrets, type SecretFinding } from '../services/secretScanner'

export interface GitCommitItem {
  hash: string
  shortHash: string
  author: string
  email: string
  date: string
  relativeDate: string
  message: string
  refs: string[]
  parents: string[]
}

export interface GitChangeItem {
  path: string
  status: string
  indexStatus: string
  worktreeStatus: string
  staged: boolean
  unstaged: boolean
}

export interface GitStatusData {
  branch: string
  modified: number
  files: string[]
  hasRemote?: boolean
  changes?: GitChangeItem[]
  stats?: {
    additions: number
    deletions: number
    changedFilesCount: number
  }
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/)
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
  return name.slice(0, 2).toUpperCase() || 'DV'
}

function getAvatarColor(name: string): string {
  const colors = ['#8b5cf6', '#06b6d4', '#10b981', '#f59e0b', '#ec4899', '#3b82f6']
  let sum = 0
  for (let i = 0; i < name.length; i++) sum += name.charCodeAt(i)
  return colors[sum % colors.length]
}

function getStatusBadgeClass(status: string): string {
  switch (status) {
    case 'M':
      return 'text-[#e2c08d]'
    case 'U':
    case 'A':
      return 'text-[#73c991]'
    case 'D':
      return 'text-[#c74e39]'
    default:
      return 'text-[#e2c08d]'
  }
}

/* ============================================================================
 * 1. GITLENS: COMMIT GRAPH VIEW (Reusable in Explorer & Source Control)
 * ========================================================================== */
export const CommitGraphView: React.FC<{
  projectPath: string | null
  gitStatus?: GitStatusData
  onRefresh?: () => void
  onSelectFile?: (fullPath: string) => void
  onPush?: () => void
  onOpenSourceControl?: () => void
  compact?: boolean
}> = ({
  projectPath,
  gitStatus,
  onRefresh,
  onSelectFile,
  onPush,
  onOpenSourceControl,
  compact = false
}) => {
  const [commits, setCommits] = useState<GitCommitItem[]>([])
  const [loading, setLoading] = useState(false)
  const [query, setQuery] = useState('')
  const [selectedHash, setSelectedHash] = useState<string | null>(null)
  const [commitDetails, setCommitDetails] = useState<{
    body: string
    files: { status: string; path: string }[]
  } | null>(null)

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

  const handleToggleCommit = async (hash: string) => {
    if (selectedHash === hash) {
      setSelectedHash(null)
      setCommitDetails(null)
      return
    }
    setSelectedHash(hash)
    if (projectPath && window.electronAPI) {
      const details = await window.electronAPI.gitGetCommitDetails(projectPath, hash)
      setCommitDetails(details)
    }
  }

  const filteredCommits = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return commits
    return commits.filter(
      (c) =>
        c.message.toLowerCase().includes(q) ||
        c.author.toLowerCase().includes(q) ||
        c.shortHash.toLowerCase().includes(q) ||
        c.hash.toLowerCase().includes(q)
    )
  }, [commits, query])

  const additions = gitStatus?.stats?.additions ?? 0
  const changedCount = gitStatus?.stats?.changedFilesCount ?? gitStatus?.modified ?? 0
  const branch = gitStatus?.branch && gitStatus.branch !== 'none' ? gitStatus.branch : 'main'

  return (
    <div className="flex flex-col h-full w-full select-none text-[11px] text-[#cccccc] overflow-hidden">
      {/* Top Action Strip: Branch + Publish/Push + Stats */}
      <div className="px-2 py-1.5 border-b border-white/[0.06] flex items-center justify-between gap-1 shrink-0">
        <div className="flex items-center space-x-1.5 min-w-0">
          <div className="flex items-center space-x-1 px-1.5 py-0.5 rounded bg-white/[0.05] text-zinc-200 font-medium truncate border border-white/[0.06]">
            <GitBranch className="w-3 h-3 text-zinc-400 shrink-0" />
            <span className="truncate">{branch}</span>
          </div>

          {!compact && onPush && (
            <button
              onClick={onPush}
              className="flex items-center space-x-1 px-1.5 py-0.5 rounded hover:bg-white/[0.08] text-zinc-400 hover:text-zinc-100 transition-colors truncate"
              title={gitStatus?.hasRemote ? 'Push commits to remote' : 'Publish Repository'}
            >
              <UploadCloud className="w-3 h-3 text-zinc-400 shrink-0" />
              <span className="truncate">{gitStatus?.hasRemote ? 'Push' : 'Publish'}</span>
            </button>
          )}

          {changedCount > 0 && (
            <button
              onClick={onOpenSourceControl}
              className="flex items-center space-x-1 px-1.5 py-0.5 rounded hover:bg-white/[0.06] font-mono text-[10px] tabular-nums shrink-0 transition-colors"
              title={`${additions} additions across ${changedCount} changed files`}
            >
              <span className="text-emerald-400/90">+{additions}</span>
              <span className="text-zinc-600">/</span>
              <span className="text-zinc-400">{changedCount}</span>
            </button>
          )}
        </div>

        <button
          onClick={() => {
            fetchHistory()
            onRefresh?.()
          }}
          className="p-1 text-zinc-500 hover:text-zinc-200 hover:bg-white/[0.06] rounded shrink-0 transition-colors"
          title="Refresh Commit History"
        >
          <RotateCw className={`w-3 h-3 ${loading ? 'animate-spin' : ''}`} />
        </button>
      </div>

      {/* Search Commits Input */}
      <div className="px-2 py-1.5 border-b border-white/[0.06] shrink-0">
        <div className="flex items-center bg-black/25 border border-white/[0.08] focus-within:border-white/25 rounded px-2 py-1 space-x-1.5 transition-colors">
          <Search className="w-3 h-3 text-zinc-500 shrink-0" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter commits..."
            className="w-full bg-transparent text-[11px] text-zinc-200 placeholder-zinc-500 outline-none"
          />
          {query && (
            <button onClick={() => setQuery('')} className="text-zinc-500 hover:text-zinc-200">
              <X className="w-3 h-3" />
            </button>
          )}
        </div>
      </div>

      {/* Precision Commit Timeline List */}
      <div className="flex-1 overflow-y-auto">
        {/* Working Changes Row (Top Node if dirty) */}
        {changedCount > 0 && (
          <div
            onClick={onOpenSourceControl}
            className="group flex items-center px-2 h-7 hover:bg-white/[0.04] cursor-pointer border-b border-white/[0.04]"
          >
            {/* Subtle Hairline Graph Rail SVG */}
            <div className="w-5 h-7 flex items-center justify-center shrink-0 relative">
              <svg width="20" height="28" className="overflow-visible">
                <line
                  x1="10"
                  y1="17"
                  x2="10"
                  y2="28"
                  stroke="#52525b"
                  strokeWidth="1.25"
                  strokeDasharray="2,2"
                />
                <circle
                  cx="10"
                  cy="14"
                  r="3.2"
                  fill="none"
                  stroke="#71717a"
                  strokeWidth="1.25"
                  strokeDasharray="2,1.5"
                />
              </svg>
            </div>

            <div className="flex items-center space-x-1.5 flex-1 min-w-0">
              <span className="font-mono text-[10px] tabular-nums text-zinc-400 shrink-0">
                {changedCount} dirty
              </span>
              <span className="text-zinc-300 truncate font-normal">Working Changes</span>
              <span className="px-1.5 py-0.2 rounded bg-white/[0.05] text-[9.5px] text-zinc-400 border border-white/[0.07] shrink-0">
                {branch}
              </span>
            </div>
          </div>
        )}

        {filteredCommits.length === 0 ? (
          <div className="p-4 text-center text-zinc-500 text-[11px]">
            {commits.length === 0 ? 'No git history found.' : 'No matching commits.'}
          </div>
        ) : (
          filteredCommits.map((c, idx) => {
            const isHead = idx === 0 || c.refs.some((r) => r.includes('HEAD'))
            const isSelected = selectedHash === c.hash
            const isLast = idx === filteredCommits.length - 1
            const hasMerge = c.parents.length > 1
            const railColor = '#3f3f46'
            const nodeStroke = isHead ? '#93c5fd' : '#52525b'

            return (
              <div key={c.hash} className="border-b border-white/[0.03]">
                <div
                  onClick={() => handleToggleCommit(c.hash)}
                  className={`flex items-center px-2 h-7 cursor-pointer transition-colors ${
                    isSelected ? 'bg-white/[0.07] text-white' : 'hover:bg-white/[0.04]'
                  }`}
                  title={`${c.message}\n${c.author} • ${c.relativeDate} (${c.shortHash})`}
                >
                  {/* Hairline Graph Rail SVG */}
                  <div className="w-5 h-7 flex items-center justify-center shrink-0">
                    <svg width="20" height="28" className="overflow-visible">
                      {(idx > 0 || changedCount > 0) && (
                        <line x1="10" y1="0" x2="10" y2="11" stroke={railColor} strokeWidth="1.25" />
                      )}
                      {!isLast && (
                        <line x1="10" y1="17" x2="10" y2="28" stroke={railColor} strokeWidth="1.25" />
                      )}
                      {hasMerge && (
                        <path
                          d="M 10 14 C 15 14, 15 23, 15 28"
                          fill="none"
                          stroke="#52525b"
                          strokeWidth="1.1"
                        />
                      )}
                      <circle
                        cx="10"
                        cy="14"
                        r={isHead ? 3.2 : 2.5}
                        fill={isHead ? '#111317' : '#71717a'}
                        stroke={nodeStroke}
                        strokeWidth={isHead ? '1.6' : '1'}
                      />
                    </svg>
                  </div>

                  {/* Subtle Branch tag on HEAD */}
                  {isHead && (
                    <span className="mr-1.5 px-1.5 py-[1px] rounded bg-white/[0.06] border border-white/[0.1] text-zinc-200 text-[9.5px] font-medium shrink-0 flex items-center space-x-1">
                      <GitBranch className="w-2.5 h-2.5 text-zinc-400" />
                      <span>{branch}</span>
                    </span>
                  )}

                  {/* Clean Commit Message */}
                  <span
                    className={`flex-1 truncate text-[11.5px] ${
                      isHead ? 'text-zinc-100 font-medium' : 'text-zinc-300/90'
                    }`}
                  >
                    {c.message}
                  </span>

                  {/* Subtle Tabular Timestamp & Short Hash (Zero rainbow avatar circles) */}
                  <div className="flex items-center space-x-2 pl-2 shrink-0 tabular-nums">
                    <span className="text-[10px] text-zinc-500 text-right">{c.date}</span>
                    {!compact && (
                      <span className="font-mono text-[10px] text-zinc-600 w-10 text-right truncate">
                        {c.shortHash.slice(0, 5)}
                      </span>
                    )}
                  </div>
                </div>

                {/* Expanded Commit Details */}
                {isSelected && (
                  <div className="bg-black/30 px-3 py-2 text-[11px] border-t border-white/[0.06] space-y-1.5">
                    <div className="text-gray-200 font-medium leading-snug break-words">
                      {c.message}
                    </div>
                    <div className="flex items-center justify-between text-[10px] text-gray-400">
                      <span>{c.author}</span>
                      <span className="font-mono text-sky-400">
                        {c.shortHash} • {c.relativeDate}
                      </span>
                    </div>
                    {commitDetails && commitDetails.files.length > 0 && (
                      <div className="pt-1 border-t border-white/[0.05] space-y-0.5 max-h-32 overflow-y-auto">
                        {commitDetails.files.map((f) => (
                          <div
                            key={f.path}
                            onClick={() => {
                              if (projectPath && onSelectFile) {
                                onSelectFile(`${projectPath.replace(/\/$/, '')}/${f.path}`)
                              }
                            }}
                            className="flex items-center justify-between py-0.5 px-1 rounded hover:bg-white/10 cursor-pointer"
                          >
                            <span className="truncate text-gray-300">{f.path}</span>
                            <span className={`font-bold text-[10px] ml-2 ${getStatusBadgeClass(f.status)}`}>
                              {f.status}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}

/* ============================================================================
 * 2. SOURCE CONTROL SECTION (Files Changed + Stage/Unstage + Commit to Branch)
 * ========================================================================== */
export const SourceControlView: React.FC<{
  projectPath: string | null
  gitStatus?: GitStatusData
  onRefresh?: () => void
  onSelectFile?: (fullPath: string) => void
  onOpenDiff?: (fullPath: string) => void
  onPush?: () => void
}> = ({ projectPath, gitStatus, onRefresh, onSelectFile, onOpenDiff, onPush }) => {
  const [fileFilter, setFileFilter] = useState('')
  const [commitMessage, setCommitMessage] = useState('')
  const [amend, setAmend] = useState(false)
  const [isComposing, setIsComposing] = useState(false)
  const [secretFindings, setSecretFindings] = useState<SecretFinding[] | null>(null)
  const [isScanningSecrets, setIsScanningSecrets] = useState(false)

  const handleScanSecrets = async () => {
    if (!projectPath || !window.electronAPI?.readFile) return
    setIsScanningSecrets(true)
    try {
      const findings: SecretFinding[] = []
      const targets = (gitStatus?.changes || []).slice(0, 25)
      for (const item of targets) {
        const full = `${projectPath.replace(/\/$/, '')}/${item.path}`
        try {
          const content = await window.electronAPI.readFile(full)
          findings.push(...scanContentForSecrets(item.path, content))
        } catch {}
      }
      setSecretFindings(findings)
    } finally {
      setIsScanningSecrets(false)
    }
  }
  const [isCommitting, setIsCommitting] = useState(false)
  const [showFiles, setShowFiles] = useState(true)

  const changes = gitStatus?.changes || []
  const stagedCount = changes.filter((c) => c.staged).length
  const totalCount = changes.length
  const branch = gitStatus?.branch && gitStatus.branch !== 'none' ? gitStatus.branch : 'main'

  const filteredChanges = useMemo(() => {
    const q = fileFilter.trim().toLowerCase()
    if (!q) return changes
    return changes.filter((c) => c.path.toLowerCase().includes(q))
  }, [changes, fileFilter])

  const handleStage = async (filePath: string) => {
    if (!projectPath || !window.electronAPI) return
    await window.electronAPI.gitStageFile(projectPath, filePath)
    onRefresh?.()
  }

  const handleUnstage = async (filePath: string) => {
    if (!projectPath || !window.electronAPI) return
    await window.electronAPI.gitUnstageFile(projectPath, filePath)
    onRefresh?.()
  }

  const handleDiscard = async (item: GitChangeItem) => {
    if (!projectPath || !window.electronAPI) return
    if (!confirm(`Discard changes in ${item.path}?`)) return
    await window.electronAPI.gitDiscardFile(projectPath, item.path, item.status === 'U')
    onRefresh?.()
  }

  const handleStageAll = async () => {
    if (!projectPath || !window.electronAPI) return
    await window.electronAPI.gitStageAll(projectPath)
    onRefresh?.()
  }

  const handleUnstageAll = async () => {
    if (!projectPath || !window.electronAPI) return
    await window.electronAPI.gitUnstageAll(projectPath)
    onRefresh?.()
  }

  const handleStash = async () => {
    if (!projectPath || !window.electronAPI) return
    const res = await window.electronAPI.gitStash(projectPath)
    if (!res.success) alert(res.message)
    onRefresh?.()
  }

  const handleCompose = async () => {
    if (!projectPath || !window.electronAPI) return
    setIsComposing(true)
    try {
      const msg = await window.electronAPI.gitGenerateCommitMessage(projectPath)
      setCommitMessage(msg)
    } finally {
      setIsComposing(false)
    }
  }

  const handleCommit = async () => {
    if (!projectPath || !window.electronAPI || !commitMessage.trim() || isCommitting) return
    setIsCommitting(true)
    try {
      const ok = await window.electronAPI.gitCommit(projectPath, commitMessage.trim(), { amend })
      if (ok) {
        setCommitMessage('')
        setAmend(false)
        onRefresh?.()
      } else {
        alert('Commit failed. Make sure git user.name/email are set and changes exist.')
      }
    } finally {
      setIsCommitting(false)
    }
  }

  return (
    <div className="flex flex-col h-full w-full select-none text-[11px] text-[#cccccc] overflow-hidden">
      {/* FILES CHANGED Header */}
      <div className="px-2 py-1.5 bg-white/[0.03] border-b border-white/[0.06] flex items-center justify-between shrink-0">
        <button
          onClick={() => setShowFiles(!showFiles)}
          className="flex items-center space-x-1 font-semibold text-[10px] tracking-wider uppercase text-gray-300 hover:text-white"
        >
          {showFiles ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
          <span>FILES CHANGED</span>
          <span className="text-gray-500 font-normal">
            ({stagedCount} OF {totalCount} STAGED)
          </span>
        </button>

        <div className="flex items-center space-x-1">
          <button
            onClick={handleScanSecrets}
            disabled={isScanningSecrets}
            className="flex items-center space-x-0.5 px-1.5 py-0.5 rounded hover:bg-white/10 text-amber-300/90 hover:text-amber-200 text-[10px]"
            title="Scan modified files for leaked API keys, tokens, and console.logs before committing"
          >
            <ShieldAlert className="w-3 h-3" />
            <span>{isScanningSecrets ? 'Scanning...' : 'Scan Secrets'}</span>
          </button>
          <button
            onClick={handleStash}
            className="flex items-center space-x-0.5 px-1.5 py-0.5 rounded hover:bg-white/10 text-gray-400 hover:text-white text-[10px]"
            title="Stash all working changes"
          >
            <Archive className="w-3 h-3" />
            <span>Stash</span>
          </button>
          <button
            onClick={handleStageAll}
            className="p-1 rounded hover:bg-white/10 text-gray-400 hover:text-white"
            title="Stage All Changes"
          >
            <Plus className="w-3 h-3" />
          </button>
          <button
            onClick={handleUnstageAll}
            className="p-1 rounded hover:bg-white/10 text-gray-400 hover:text-white"
            title="Unstage All Changes"
          >
            <Minus className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Secret Leak Scanner Results Banner */}
      {secretFindings !== null && (
        <div className="px-2 py-1.5 border-b border-white/[0.08] bg-black/30 text-[10.5px] shrink-0 space-y-1">
          <div className="flex items-center justify-between">
            <span className={secretFindings.length > 0 ? 'text-amber-300 font-medium' : 'text-emerald-400 font-medium'}>
              {secretFindings.length > 0
                ? `⚠️ ${secretFindings.length} potential issue${secretFindings.length > 1 ? 's' : ''} found`
                : '✓ No leaked secrets or debug logs found'}
            </span>
            <button onClick={() => setSecretFindings(null)} className="text-gray-400 hover:text-white">
              <X className="w-3 h-3" />
            </button>
          </div>
          {secretFindings.slice(0, 5).map((f, i) => (
            <div key={i} className="text-[10px] text-gray-300 truncate font-mono">
              <span className={f.severity === 'critical' ? 'text-red-400' : 'text-amber-300'}>[{f.kind}]</span>{' '}
              {f.filePath}:{f.line}
            </div>
          ))}
        </div>
      )}

      {/* Filter & Changed Files List */}
      {showFiles && (
        <div className="flex-1 flex flex-col min-h-0 overflow-hidden">
          <div className="px-2 py-1 border-b border-white/[0.05] shrink-0">
            <input
              type="text"
              value={fileFilter}
              onChange={(e) => setFileFilter(e.target.value)}
              placeholder="Filter files..."
              className="w-full bg-black/30 border border-white/10 focus:border-sky-500/70 rounded px-2 py-0.5 text-[11px] text-gray-200 placeholder-gray-500 outline-none"
            />
          </div>

          <div className="flex-1 overflow-y-auto py-0.5">
            {filteredChanges.length === 0 ? (
              <div className="p-3 text-center text-gray-500 text-[11px]">
                {totalCount === 0 ? 'Working tree clean.' : 'No files match filter.'}
              </div>
            ) : (
              filteredChanges.map((item) => {
                const fileName = item.path.split('/').pop() || item.path
                const dirName = item.path.includes('/')
                  ? item.path.slice(0, item.path.lastIndexOf('/'))
                  : ''

                return (
                  <div
                    key={item.path}
                    onClick={() => {
                      if (projectPath && onSelectFile) {
                        onSelectFile(`${projectPath.replace(/\/$/, '')}/${item.path}`)
                      }
                    }}
                    className="group flex items-center justify-between px-2 py-1 hover:bg-white/[0.06] cursor-pointer"
                  >
                    <div className="flex items-center space-x-1.5 min-w-0 flex-1">
                      <FileDiff className="w-3.5 h-3.5 text-gray-400 shrink-0" />
                      <span
                        className={`truncate text-[11.5px] ${getStatusBadgeClass(item.status)}`}
                      >
                        {fileName}
                      </span>
                      {dirName && (
                        <span className="truncate text-[10px] text-gray-500">{dirName}</span>
                      )}
                    </div>

                    <div className="flex items-center space-x-1 shrink-0 pl-1">
                      <div className="hidden group-hover:flex items-center space-x-0.5">
                        {onOpenDiff && projectPath && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              onOpenDiff(`${projectPath.replace(/\/$/, '')}/${item.path}`)
                            }}
                            title="Open Side-by-Side Git Diff (HEAD ↔ Working Tree)"
                            className="p-0.5 rounded hover:bg-white/10 text-[#3794ff] hover:text-white"
                          >
                            <FileDiff className="w-3 h-3" />
                          </button>
                        )}
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            handleDiscard(item)
                          }}
                          title="Discard Changes"
                          className="p-0.5 rounded hover:bg-white/10 text-gray-400 hover:text-red-400"
                        >
                          <Undo2 className="w-3 h-3" />
                        </button>
                        {item.staged ? (
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              handleUnstage(item.path)
                            }}
                            title="Unstage File"
                            className="p-0.5 rounded hover:bg-white/10 text-gray-400 hover:text-white"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                        ) : (
                          <button
                            onClick={(e) => {
                              e.stopPropagation()
                              handleStage(item.path)
                            }}
                            title="Stage File"
                            className="p-0.5 rounded hover:bg-white/10 text-gray-400 hover:text-emerald-400"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        )}
                      </div>

                      {item.staged && (
                        <span title="Staged">
                          <Check className="w-3 h-3 text-emerald-400" />
                        </span>
                      )}
                      <span className={`text-[10px] font-bold w-3 text-right ${getStatusBadgeClass(item.status)}`}>
                        {item.status}
                      </span>
                    </div>
                  </div>
                )
              })
            )}
          </div>
        </div>
      )}

      {/* Bottom Commit Controls (Matches VS Code Screenshot) */}
      <div className="p-2 border-t border-white/[0.08] bg-black/20 space-y-1.5 shrink-0">
        <div className="flex items-center justify-between">
          <label className="flex items-center space-x-1.5 text-[11px] text-gray-300 cursor-pointer">
            <input
              type="checkbox"
              checked={amend}
              onChange={(e) => setAmend(e.target.checked)}
              className="rounded border-white/20 bg-black/40 accent-sky-500"
            />
            <span>Amend Previous Commit</span>
          </label>

          <button
            onClick={handleCompose}
            disabled={isComposing}
            className="flex items-center space-x-1 px-1.5 py-0.5 rounded bg-white/[0.07] hover:bg-white/15 text-[10px] text-sky-300 transition-colors"
            title="Auto-compose commit message from changes"
          >
            <Sparkles className={`w-3 h-3 ${isComposing ? 'animate-pulse' : ''}`} />
            <span>Compose</span>
          </button>
        </div>

        <textarea
          rows={2}
          value={commitMessage}
          onChange={(e) => setCommitMessage(e.target.value)}
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
              e.preventDefault()
              handleCommit()
            }
          }}
          placeholder="Commit message (⌘Enter to commit)"
          className="w-full bg-black/40 border border-white/10 focus:border-sky-500 rounded px-2 py-1.5 text-[11px] text-gray-100 placeholder-gray-500 outline-none resize-none"
        />

        <div className="flex items-center space-x-1.5">
          <button
            onClick={handleCommit}
            disabled={!commitMessage.trim() || isCommitting}
            className="flex-1 flex items-center justify-center space-x-1.5 py-1.5 rounded bg-[#0066b8] hover:bg-[#0078d4] disabled:opacity-45 disabled:cursor-not-allowed text-white font-medium text-[11px] transition-colors"
          >
            <GitCommit className="w-3.5 h-3.5" />
            <span>{isCommitting ? 'Committing...' : `Commit to ${branch}`}</span>
          </button>

          {onPush && (
            <button
              onClick={onPush}
              title="Push to remote"
              className="px-2 py-1.5 rounded bg-white/[0.08] hover:bg-white/15 text-gray-200 transition-colors"
            >
              <UploadCloud className="w-3.5 h-3.5 text-sky-400" />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

/* ============================================================================
 * 3. FULL SOURCE CONTROL / GITLENS SIDEBAR PANEL (Commit Graph + Files Changed)
 * ========================================================================== */
export const GitLensPanel: React.FC<{
  projectPath: string | null
  gitStatus?: GitStatusData
  onRefresh?: () => void
  onSelectFile?: (fullPath: string) => void
  onOpenDiff?: (fullPath: string) => void
  onPush?: () => void
  onOpenFullGraph?: () => void
}> = ({ projectPath, gitStatus, onRefresh, onSelectFile, onOpenDiff, onPush, onOpenFullGraph }) => {
  return (
    <div className="flex flex-col h-full w-full overflow-hidden">
      <div className="px-3 py-1.5 border-b border-white/[0.06] flex items-center justify-between shrink-0">
        <span className="uppercase tracking-wider font-semibold text-gray-400 text-[10px]">
          GitLens: Commit Graph
        </span>
        {onOpenFullGraph && (
          <button
            onClick={onOpenFullGraph}
            className="text-[10px] px-1.5 py-0.5 rounded bg-[#0078d4]/25 hover:bg-[#0078d4] text-sky-300 hover:text-white transition-colors"
            title="Open Full-Screen GitLens Commit Graph Tab"
          >
            Open Graph
          </button>
        )}
      </div>

      <div className="flex-1 overflow-hidden">
        <Group orientation="vertical">
          <Panel defaultSize="52%" minSize="25%" className="flex flex-col overflow-hidden">
            <CommitGraphView
              projectPath={projectPath}
              gitStatus={gitStatus}
              onRefresh={onRefresh}
              onSelectFile={onSelectFile}
              onPush={onPush}
            />
          </Panel>

          <Separator className="h-[3px] bg-white/[0.06] hover:bg-sky-500/60 transition-colors cursor-row-resize select-none" />

          <Panel defaultSize="48%" minSize="25%" className="flex flex-col overflow-hidden">
            <SourceControlView
              projectPath={projectPath}
              gitStatus={gitStatus}
              onRefresh={onRefresh}
              onSelectFile={onSelectFile}
              onOpenDiff={onOpenDiff}
              onPush={onPush}
            />
          </Panel>
        </Group>
      </div>
    </div>
  )
}
