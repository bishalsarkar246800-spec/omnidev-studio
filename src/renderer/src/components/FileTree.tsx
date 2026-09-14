import React, { useState, useMemo } from 'react'
import {
  Folder,
  FolderOpen,
  ChevronRight,
  ChevronDown,
  Plus,
  Trash2,
  FileText,
  Braces,
  Terminal,
  Database,
  Code2,
  Atom,
  FileJson
} from 'lucide-react'

export interface FileNode {
  name: string
  path: string
  isDirectory: boolean
  children?: FileNode[]
}

export interface GitFileChange {
  path: string
  status: string
  staged: boolean
  unstaged: boolean
}

interface FileTreeProps {
  files: FileNode[]
  projectPath?: string | null
  gitChanges?: GitFileChange[]
  activeFilePath: string | null
  onSelectFile: (path: string) => void
  onCreateFile: (parentPath: string) => void
  onCreateFolder?: (parentPath: string) => void
  onDeleteFile: (path: string) => void
}

function getFileIcon(filename: string) {
  const lower = filename.toLowerCase()
  if (lower === 'package.json' || lower === 'package-lock.json') {
    return <FileJson className="w-3.5 h-3.5 text-[#cb3837] shrink-0" strokeWidth={1.7} />
  }
  if (lower === 'dockerfile' || lower.startsWith('docker-compose')) {
    return <span className="text-[9px] font-mono font-bold text-[#2496ed] w-3.5 text-center shrink-0">DK</span>
  }
  if (lower === '.gitignore' || lower === '.gitattributes') {
    return <span className="text-[9px] font-mono font-bold text-[#f05032] w-3.5 text-center shrink-0">GI</span>
  }
  if (lower.endsWith('.tsx') || lower.endsWith('.jsx')) {
    return <Atom className="w-3.5 h-3.5 text-[#61dafb] shrink-0" strokeWidth={1.75} />
  }
  if (lower.endsWith('.ts') || lower.endsWith('.mts')) {
    return <span className="text-[9px] font-mono font-bold text-[#3178c6] w-3.5 text-center shrink-0">TS</span>
  }
  if (lower.endsWith('.js') || lower.endsWith('.mjs') || lower.endsWith('.cjs')) {
    return <span className="text-[9px] font-mono font-bold text-[#f7df1e] w-3.5 text-center shrink-0">JS</span>
  }
  if (lower.endsWith('.css') || lower.endsWith('.scss') || lower.endsWith('.less')) {
    return <Braces className="w-3.5 h-3.5 text-[#519aba] shrink-0" strokeWidth={1.75} />
  }
  if (lower.endsWith('.html') || lower.endsWith('.htm')) {
    return <Code2 className="w-3.5 h-3.5 text-[#e44d26] shrink-0" strokeWidth={1.75} />
  }
  if (lower.endsWith('.json') || lower.endsWith('.jsonc')) {
    return <FileJson className="w-3.5 h-3.5 text-[#cbcb41] shrink-0" strokeWidth={1.7} />
  }
  if (lower.endsWith('.py')) {
    return <span className="text-[9px] font-mono font-bold text-[#3776ab] w-3.5 text-center shrink-0">PY</span>
  }
  if (lower.endsWith('.java')) {
    return <span className="text-[9px] font-mono font-bold text-[#cc3e44] w-3.5 text-center shrink-0">JV</span>
  }
  if (lower.endsWith('.go')) {
    return <span className="text-[9px] font-mono font-bold text-[#00add8] w-3.5 text-center shrink-0">GO</span>
  }
  if (lower.endsWith('.rs')) {
    return <span className="text-[9px] font-mono font-bold text-[#dea584] w-3.5 text-center shrink-0">RS</span>
  }
  if (lower.endsWith('.c') || lower.endsWith('.cpp') || lower.endsWith('.cc') || lower.endsWith('.h') || lower.endsWith('.hpp')) {
    return <span className="text-[9px] font-mono font-bold text-[#519aba] w-3.5 text-center shrink-0">C+</span>
  }
  if (lower.endsWith('.yml') || lower.endsWith('.yaml')) {
    return <span className="text-[9px] font-mono font-bold text-[#a074c4] w-3.5 text-center shrink-0">YM</span>
  }
  if (lower.endsWith('.sql')) {
    return <Database className="w-3.5 h-3.5 text-[#f55385] shrink-0" strokeWidth={1.7} />
  }
  if (lower.endsWith('.sh') || lower.endsWith('.zsh') || lower.endsWith('.bash')) {
    return <Terminal className="w-3.5 h-3.5 text-[#89e051] shrink-0" strokeWidth={1.7} />
  }
  if (lower.endsWith('.md') || lower.endsWith('.mdx')) {
    return <FileText className="w-3.5 h-3.5 text-[#519aba] shrink-0" strokeWidth={1.7} />
  }
  if (/\.(png|jpg|jpeg|svg|gif|webp|ico)$/i.test(lower)) {
    return <span className="text-[9px] font-mono font-bold text-[#a074c4] w-3.5 text-center shrink-0">IM</span>
  }
  return <Code2 className="w-3.5 h-3.5 text-[#858585] shrink-0" strokeWidth={1.65} />
}

function getFolderColor(name: string): string {
  const lower = name.toLowerCase()
  if (lower === 'src' || lower === 'app') return 'text-[#4ec9b0]'
  if (lower === 'components' || lower === 'ui') return 'text-[#519aba]'
  if (lower === 'services' || lower === 'lib' || lower === 'utils') return 'text-[#dcdcaa]'
  if (lower === 'scripts' || lower === 'build' || lower === 'dist') return 'text-[#ce9178]'
  if (lower === 'public' || lower === 'assets') return 'text-[#c586c0]'
  return 'text-[#90a4ae]'
}

function getStatusColor(status: string | undefined) {
  if (!status) return ''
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

export const FileTree: React.FC<FileTreeProps> = ({
  files,
  projectPath,
  gitChanges = [],
  activeFilePath,
  onSelectFile,
  onCreateFile,
  onCreateFolder,
  onDeleteFile
}) => {
  const [ctxMenu, setCtxMenu] = useState<{ x: number; y: number; node: FileNode } | null>(null)
  // Build map of relative paths & folder containment for git indicators
  const { exactMap, folderSet } = useMemo(() => {
    const exact = new Map<string, string>()
    const folders = new Map<string, string>()
    const rootPrefix = projectPath ? `${projectPath.replace(/\/$/, '')}/` : ''

    for (const ch of gitChanges) {
      const full = rootPrefix ? `${rootPrefix}${ch.path}` : ch.path
      exact.set(full, ch.status)
      exact.set(ch.path, ch.status)

      const parts = ch.path.split('/')
      let accum = rootPrefix.replace(/\/$/, '')
      for (let i = 0; i < parts.length - 1; i++) {
        accum = accum ? `${accum}/${parts[i]}` : parts[i]
        // Prefer 'M' over 'U' if any modified exists inside
        const prev = folders.get(accum)
        if (!prev || ch.status === 'M') {
          folders.set(accum, ch.status)
        }
      }
    }
    return { exactMap: exact, folderSet: folders }
  }, [gitChanges, projectPath])

  return (
    <div className="flex flex-col text-xs select-none" onClick={() => ctxMenu && setCtxMenu(null)}>
      {files.map((node) => (
        <FileTreeItem
          key={node.path}
          node={node}
          activeFilePath={activeFilePath}
          exactMap={exactMap}
          folderSet={folderSet}
          onSelectFile={onSelectFile}
          onCreateFile={onCreateFile}
          onDeleteFile={onDeleteFile}
          onContextMenu={(e, n) => {
            e.preventDefault()
            e.stopPropagation()
            setCtxMenu({ x: e.clientX, y: e.clientY, node: n })
          }}
          depth={0}
        />
      ))}

      {ctxMenu && (
        <div
          className="fixed inset-0 z-50"
          onClick={() => setCtxMenu(null)}
          onContextMenu={(e) => {
            e.preventDefault()
            setCtxMenu(null)
          }}
        >
          <div
            className="fixed w-48 rounded-lg border border-white/[0.12] bg-[#252526] shadow-2xl py-1 text-[11.5px] text-zinc-200 z-50"
            style={{ top: Math.min(ctxMenu.y, window.innerHeight - 220), left: Math.min(ctxMenu.x, window.innerWidth - 200) }}
            onClick={(e) => e.stopPropagation()}
          >
            {ctxMenu.node.isDirectory && (
              <>
                <button
                  onClick={() => {
                    onCreateFile(ctxMenu.node.path)
                    setCtxMenu(null)
                  }}
                  className="w-full text-left px-3 py-1.5 hover:bg-[#04395e] hover:text-white"
                >
                  New File...
                </button>
                {onCreateFolder && (
                  <button
                    onClick={() => {
                      onCreateFolder(ctxMenu.node.path)
                      setCtxMenu(null)
                    }}
                    className="w-full text-left px-3 py-1.5 hover:bg-[#04395e] hover:text-white"
                  >
                    New Folder...
                  </button>
                )}
                <div className="h-px bg-white/[0.07] my-1" />
              </>
            )}
            <button
              onClick={() => {
                navigator.clipboard?.writeText(ctxMenu.node.path)
                setCtxMenu(null)
              }}
              className="w-full text-left px-3 py-1.5 hover:bg-[#04395e] hover:text-white"
            >
              Copy Path
            </button>
            <button
              onClick={() => {
                const rel = projectPath
                  ? ctxMenu.node.path.replace(`${projectPath.replace(/\/$/, '')}/`, '')
                  : ctxMenu.node.name
                navigator.clipboard?.writeText(rel)
                setCtxMenu(null)
              }}
              className="w-full text-left px-3 py-1.5 hover:bg-[#04395e] hover:text-white"
            >
              Copy Relative Path
            </button>
            <button
              onClick={() => {
                window.electronAPI?.revealInFinder?.(ctxMenu.node.path)
                setCtxMenu(null)
              }}
              className="w-full text-left px-3 py-1.5 hover:bg-[#04395e] hover:text-white"
            >
              Reveal in Finder
            </button>
            <div className="h-px bg-white/[0.07] my-1" />
            <button
              onClick={() => {
                onDeleteFile(ctxMenu.node.path)
                setCtxMenu(null)
              }}
              className="w-full text-left px-3 py-1.5 hover:bg-red-500/25 text-red-300"
            >
              Delete
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

const FileTreeItem: React.FC<{
  node: FileNode
  activeFilePath: string | null
  exactMap: Map<string, string>
  folderSet: Map<string, string>
  onSelectFile: (path: string) => void
  onCreateFile: (parentPath: string) => void
  onDeleteFile: (path: string) => void
  onContextMenu: (e: React.MouseEvent, node: FileNode) => void
  depth: number
}> = ({ node, activeFilePath, exactMap, folderSet, onSelectFile, onCreateFile, onDeleteFile, onContextMenu, depth }) => {
  const [isOpen, setIsOpen] = useState(node.name === 'src' || node.name === 'renderer')
  const isSelected = activeFilePath === node.path
  const fileStatus = exactMap.get(node.path)
  const folderStatus = node.isDirectory ? folderSet.get(node.path) : undefined

  const handleClick = () => {
    if (node.isDirectory) {
      setIsOpen(!isOpen)
    } else {
      onSelectFile(node.path)
    }
  }

  return (
    <div>
      <div
        className={`group flex items-center justify-between py-[3px] pr-2 cursor-pointer transition-colors ${
          isSelected
            ? 'bg-white/15 text-white font-medium'
            : 'hover:bg-white/[0.06] text-[#cccccc]'
        }`}
        style={{ paddingLeft: `${depth * 12 + 6}px` }}
        onClick={handleClick}
        onContextMenu={(e) => onContextMenu(e, node)}
      >
        <div className="flex items-center space-x-1.5 overflow-hidden min-w-0">
          {node.isDirectory ? (
            <>
              {isOpen ? (
                <ChevronDown className="w-3.5 h-3.5 text-gray-400 shrink-0" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5 text-gray-400 shrink-0" />
              )}
              {isOpen ? (
                <FolderOpen className="w-3.5 h-3.5 text-zinc-400 shrink-0" strokeWidth={1.6} />
              ) : (
                <Folder className={`w-3.5 h-3.5 shrink-0 ${getFolderColor(node.name)}`} strokeWidth={1.65} />
              )}
            </>
          ) : (
            <>
              <span className="w-3.5 shrink-0" />
              {getFileIcon(node.name)}
            </>
          )}
          <span
            className={`truncate text-[12px] leading-tight ${
              fileStatus
                ? getStatusColor(fileStatus)
                : folderStatus
                ? getStatusColor(folderStatus)
                : ''
            }`}
          >
            {node.name}
          </span>
        </div>

        <div className="flex items-center space-x-1.5 shrink-0">
          <div className="hidden group-hover:flex items-center space-x-0.5 text-gray-400">
            {node.isDirectory && (
              <button
                title="New File"
                onClick={(e) => {
                  e.stopPropagation()
                  onCreateFile(node.path)
                }}
                className="hover:text-white p-0.5 rounded"
              >
                <Plus className="w-3 h-3" />
              </button>
            )}
            <button
              title="Delete"
              onClick={(e) => {
                e.stopPropagation()
                onDeleteFile(node.path)
              }}
              className="hover:text-red-400 p-0.5 rounded"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>

          {fileStatus && (
            <span className={`text-[10px] font-bold w-3 text-right ${getStatusColor(fileStatus)}`}>
              {fileStatus}
            </span>
          )}
          {!fileStatus && folderStatus && (
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                folderStatus === 'U' ? 'bg-[#73c991]' : 'bg-[#e2c08d]'
              }`}
            />
          )}
        </div>
      </div>

      {node.isDirectory && isOpen && node.children && (
        <div className="relative">
          <div
            className="pointer-events-none absolute top-0 bottom-0 w-px bg-white/[0.09]"
            style={{ left: `${depth * 12 + 12}px` }}
          />
          {node.children.map((child) => (
            <FileTreeItem
              key={child.path}
              node={child}
              activeFilePath={activeFilePath}
              exactMap={exactMap}
              folderSet={folderSet}
              onSelectFile={onSelectFile}
              onCreateFile={onCreateFile}
              onDeleteFile={onDeleteFile}
              onContextMenu={onContextMenu}
              depth={depth + 1}
            />
          ))}
        </div>
      )}
    </div>
  )
}
