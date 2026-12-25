import React, { useState, useRef, useEffect, useMemo } from 'react'
import {
  Send,
  Sparkles,
  Bot,
  User,
  Copy,
  Check,
  FileText,
  FolderSync,
  Plus,
  History,
  AtSign,
  GitBranch,
  FolderTree,
  Square,
  Wand2,
  Bug,
  Compass,
  Code2,
  X,
  CheckCheck,
  Mic,
  MicOff,
  RotateCcw,
  Cpu,
  Zap,
  BookOpen
} from 'lucide-react'
import type { FileNode } from './FileTree'
import type { GitStatusData } from './GitLensPanel'
import type { AiCheckpoint } from '../services/checkpoints'
import { parseAutonomousActions, AUTONOMOUS_AGENT_SYSTEM_ADDON } from '../services/localAgent'

type AgentMode = 'code' | 'architect' | 'ask' | 'debug'

interface Message {
  role: 'user' | 'assistant'
  content: string
  mode?: AgentMode
  modelLabel?: string
}

interface ChatSession {
  id: string
  title: string
  timestamp: string
  messages: Message[]
}

interface AttachedContext {
  id: string
  type: 'file' | 'git' | 'workspace'
  label: string
  path?: string
}

interface ChatSidebarProps {
  activeFilePath: string | null
  activeFileContent: string
  projectPath: string | null
  fileTree?: FileNode[]
  gitStatus?: GitStatusData
  externalPrompt?: { id: number; text: string } | null
  localModels?: Array<{ provider: 'ollama' | 'lmstudio' | 'mlx'; model: string; endpoint: string }>
  checkpoints?: AiCheckpoint[]
  onRefreshLocalModels?: () => void
  onRestoreCheckpoint?: (checkpointId: string) => Promise<void>
  onRunAgentCommand?: (command: string) => void
  onApplyCodeToFile: (code: string) => void
  onApplyMultipleFiles?: (files: Array<{ filePath: string; content: string }>) => Promise<void>
  onOpenDiffReview: (proposedContent: string) => void
  onOpenFile?: (filePath: string) => void
}

function buildSkeletonContent(code: string): string {
  const lines = code.split('\n')
  const kept = lines.filter((l) =>
    /^\s*(import |export |interface |type |class |function |const \w+\s*=|def |async def |struct |enum |public |private |#include)/.test(
      l
    )
  )
  return kept.length > 0 ? `// [Smart Skeleton Mode — 70% fewer tokens]\n${kept.join('\n')}` : code.slice(0, 3000)
}

function extractMultiFileBlocks(markdown: string): Array<{ filePath: string; content: string }> {
  const results: Array<{ filePath: string; content: string }> = []
  const regex = /```[\w+-]*:([^\n`]+)\n([\s\S]*?)```/g
  let match: RegExpExecArray | null
  while ((match = regex.exec(markdown)) !== null) {
    const filePath = match[1].trim()
    const content = match[2]
    if (filePath && content.trim()) {
      results.push({ filePath, content })
    }
  }
  return results
}

const MODE_META: Record<
  AgentMode,
  { label: string; icon: React.ReactNode; systemPrompt: string; color: string }
> = {
  code: {
    label: 'Code',
    icon: <Code2 className="w-3 h-3" />,
    color: 'text-sky-400',
    systemPrompt:
      'You are OmniDev Code Agent (Claude Code / Codex / Kilo style). Write clean, production-ready code with concise explanations and complete fenced code blocks ready to apply.'
  },
  architect: {
    label: 'Architect',
    icon: <Compass className="w-3 h-3" />,
    color: 'text-purple-400',
    systemPrompt:
      'You are OmniDev Architect Agent. Break requirements into clear architectural steps, file changes, interfaces, and trade-offs before writing code.'
  },
  debug: {
    label: 'Debug',
    icon: <Bug className="w-3 h-3" />,
    color: 'text-amber-400',
    systemPrompt:
      'You are OmniDev Debug Agent. Identify root causes systematically, point to exact lines/conditions, and provide minimal, safe fixes.'
  },
  ask: {
    label: 'Ask',
    icon: <Sparkles className="w-3 h-3" />,
    color: 'text-emerald-400',
    systemPrompt:
      'You are OmniDev Ask Agent. Answer questions concisely and accurately based on the attached workspace context.'
  }
}

const PROVIDER_MODELS: Record<string, { label: string; models: string[] }> = {
  claude: {
    label: 'Claude Code',
    models: ['claude-3-7-sonnet-20250219', 'claude-3-5-sonnet-20241022', 'claude-3-5-haiku-20241022']
  },
  openai: {
    label: 'Codex / OpenAI',
    models: ['gpt-4o', 'o3-mini', 'gpt-4.1']
  },
  gemini: {
    label: 'Gemini',
    models: ['gemini-2.5-flash', 'gemini-2.5-pro', 'gemini-1.5-flash']
  },
  deepseek: {
    label: 'DeepSeek',
    models: ['deepseek-chat', 'deepseek-reasoner']
  },
  ollama: {
    label: 'Ollama (Local)',
    models: ['qwen2.5-coder', 'llama3', 'deepseek-r1']
  },
  lmstudio: {
    label: 'LM Studio (Local)',
    models: ['local-model']
  },
  mlx: {
    label: 'Apple MLX (Local)',
    models: ['mlx-local']
  }
}

const SLASH_COMMANDS = [
  { cmd: '/fix', desc: 'Find and fix bugs in active file', mode: 'debug' as AgentMode },
  { cmd: '/explain', desc: 'Explain how the active file works', mode: 'ask' as AgentMode },
  { cmd: '/refactor', desc: 'Refactor active file for clarity & performance', mode: 'code' as AgentMode },
  { cmd: '/tests', desc: 'Generate unit tests for active file', mode: 'code' as AgentMode },
  { cmd: '/plan', desc: 'Create an architectural implementation plan', mode: 'architect' as AgentMode }
]

function flattenFilePaths(nodes: FileNode[], out: FileNode[] = []): FileNode[] {
  for (const n of nodes) {
    if (!n.isDirectory) out.push(n)
    if (n.children) flattenFilePaths(n.children, out)
  }
  return out
}

export const ChatSidebar: React.FC<ChatSidebarProps> = ({
  activeFilePath,
  activeFileContent,
  projectPath,
  fileTree = [],
  gitStatus,
  externalPrompt,
  localModels = [],
  checkpoints = [],
  onRefreshLocalModels,
  onRestoreCheckpoint,
  onRunAgentCommand,
  onApplyCodeToFile,
  onApplyMultipleFiles,
  onOpenDiffReview,
  onOpenFile
}) => {
  const [mode, setMode] = useState<AgentMode>('code')
  const [provider, setProvider] = useState('claude')
  const [model, setModel] = useState('claude-3-7-sonnet-20250219')
  const [messages, setMessages] = useState<Message[]>([])
  const [sessions, setSessions] = useState<ChatSession[]>(() => {
    try {
      return JSON.parse(localStorage.getItem('omnidev_chat_sessions') || '[]')
    } catch {
      return []
    }
  })
  const [showHistory, setShowHistory] = useState(false)
  const [input, setInput] = useState('')
  const [attachments, setAttachments] = useState<AttachedContext[]>([])
  const [showMentionMenu, setShowMentionMenu] = useState(false)
  const [mentionFilter, setMentionFilter] = useState('')
  const [isStreaming, setIsStreaming] = useState(false)
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null)
  const [appliedIndex, setAppliedIndex] = useState<number | null>(null)
  const [multiAppliedIndex, setMultiAppliedIndex] = useState<number | null>(null)
  const [autoBuildMode, setAutoBuildMode] = useState(false)
  const [skeletonMode, setSkeletonMode] = useState(false)
  const [isListening, setIsListening] = useState(false)
  const [projectRules, setProjectRules] = useState<{
    found: boolean
    fileName: string | null
    filePath: string | null
    content: string
  }>({ found: false, fileName: null, filePath: null, content: '' })
  const [rulesEnabled, setRulesEnabled] = useState(true)
  const recognitionRef = useRef<any>(null)

  useEffect(() => {
    let active = true
    if (!projectPath || !window.electronAPI?.readProjectRules) {
      setProjectRules({ found: false, fileName: null, filePath: null, content: '' })
      return
    }
    window.electronAPI
      .readProjectRules(projectPath)
      .then((res) => {
        if (active && res) setProjectRules(res)
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [projectPath])

  const handleOpenOrCreateRules = async () => {
    if (!projectPath) return
    if (projectRules.found && projectRules.filePath) {
      onOpenFile?.(projectRules.filePath)
      return
    }
    const targetPath = `${projectPath}/.omnidevrules`
    const starter = `# OmniDev Studio Project Rules\n\n## Tech Stack & Architecture\n- Describe your primary framework, language, and folder conventions here.\n\n## Coding Standards\n- Prefer small, modular, strongly typed functions.\n- Handle errors explicitly and never hardcode secrets.\n- Write unit tests for new logic.\n`
    try {
      await window.electronAPI?.writeFile(targetPath, starter)
      setProjectRules({ found: true, fileName: '.omnidevrules', filePath: targetPath, content: starter })
      setRulesEnabled(true)
      onOpenFile?.(targetPath)
    } catch {
      // ignore write failure
    }
  }

  const dynamicProviderModels = useMemo(() => {
    const merged: Record<string, { label: string; models: string[] }> = { ...PROVIDER_MODELS }
    for (const lm of localModels) {
      const existing = merged[lm.provider]?.models || []
      if (!existing.includes(lm.model)) {
        merged[lm.provider] = {
          label: merged[lm.provider]?.label || lm.provider,
          models: [lm.model, ...existing]
        }
      }
    }
    return merged
  }, [localModels])

  const estimatedTokens = useMemo(() => {
    const activeChars =
      activeFilePath && (input.includes('@file') || attachments.some((a) => a.type === 'file'))
        ? (skeletonMode ? buildSkeletonContent(activeFileContent) : activeFileContent.slice(0, 6000)).length
        : 0
    return Math.max(1, Math.round((input.length + activeChars + 240) / 4))
  }, [input, activeFilePath, activeFileContent, attachments, skeletonMode])

  const isLocalProvider = provider === 'ollama' || provider === 'lmstudio' || provider === 'mlx'
  const estimatedCost = isLocalProvider
    ? 'Local $0.00'
    : `~$${((estimatedTokens / 1_000_000) * 3).toFixed(4)}`

  const handleToggleVoice = () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition
    if (!SpeechRecognition) return
    if (isListening) {
      recognitionRef.current?.stop()
      setIsListening(false)
      return
    }
    const rec = new SpeechRecognition()
    rec.lang = 'en-IN'
    rec.interimResults = false
    rec.onresult = (ev: any) => {
      const t = ev.results?.[0]?.[0]?.transcript || ''
      if (t) setInput((prev) => (prev ? `${prev} ${t}` : t))
      setIsListening(false)
    }
    rec.onerror = () => setIsListening(false)
    rec.onend = () => setIsListening(false)
    recognitionRef.current = rec
    rec.start()
    setIsListening(true)
  }

  useEffect(() => {
    if (externalPrompt?.text) {
      setMode('debug')
      setInput(externalPrompt.text)
    }
  }, [externalPrompt?.id])

  const messagesEndRef = useRef<HTMLDivElement>(null)
  const stopStreamRef = useRef<(() => void) | null>(null)

  const allFiles = useMemo(() => flattenFilePaths(fileTree), [fileTree])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  const saveCurrentSession = (msgs: Message[]) => {
    if (msgs.length === 0) return
    const firstUser = msgs.find((m) => m.role === 'user')?.content || 'New Agent Chat'
    const title = firstUser.slice(0, 48).replace(/\s+/g, ' ')
    const session: ChatSession = {
      id: `${Date.now()}`,
      title,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      messages: msgs
    }
    setSessions((prev) => {
      const next = [session, ...prev].slice(0, 15)
      localStorage.setItem('omnidev_chat_sessions', JSON.stringify(next))
      return next
    })
  }

  const handleNewChat = () => {
    stopStreamRef.current?.()
    setIsStreaming(false)
    if (messages.length > 0) saveCurrentSession(messages)
    setMessages([])
    setAttachments([])
    setShowHistory(false)
  }

  const handleProviderChange = (newProvider: string) => {
    setProvider(newProvider)
    const first = dynamicProviderModels[newProvider]?.models[0]
    if (first) setModel(first)
  }

  const addAttachment = (ctx: AttachedContext) => {
    setAttachments((prev) => (prev.some((a) => a.id === ctx.id) ? prev : [...prev, ctx]))
    setShowMentionMenu(false)
    setMentionFilter('')
  }

  const removeAttachment = (id: string) => {
    setAttachments((prev) => prev.filter((a) => a.id !== id))
  }

  const handleStopStreaming = () => {
    stopStreamRef.current?.()
    stopStreamRef.current = null
    setIsStreaming(false)
  }

  const handleSend = async (overridePrompt?: string) => {
    const rawPrompt = (overridePrompt ?? input).trim()
    if (!rawPrompt || isStreaming) return

    let effectiveMode = mode
    let promptText = rawPrompt

    // Expand slash commands
    for (const sc of SLASH_COMMANDS) {
      if (promptText.startsWith(sc.cmd)) {
        effectiveMode = sc.mode
        setMode(sc.mode)
        const rest = promptText.slice(sc.cmd.length).trim()
        promptText = rest ? `${sc.desc}: ${rest}` : sc.desc
        break
      }
    }

    // Assemble context blocks from attachments + inline @file / @git / @workspace
    const contextChunks: string[] = []
    if ((promptText.includes('@file') || attachments.some((a) => a.type === 'file' && !a.path)) && activeFilePath) {
      const prepared = skeletonMode
        ? buildSkeletonContent(activeFileContent)
        : activeFileContent.slice(0, 6000)
      contextChunks.push(
        `[Active File: ${activeFilePath}]\n\`\`\`\n${prepared}\n\`\`\``
      )
    }

    for (const att of attachments) {
      if (att.type === 'file' && att.path && window.electronAPI?.readFile) {
        try {
          const content = await window.electronAPI.readFile(att.path)
          contextChunks.push(`[File: ${att.label}]\n\`\`\`\n${content.slice(0, 5000)}\n\`\`\``)
        } catch {
          // ignore unreadable
        }
      } else if (att.type === 'git' && gitStatus) {
        const changed = (gitStatus.changes || []).map((c) => `${c.status} ${c.path}`).join('\n')
        contextChunks.push(
          `[Git Status]\nBranch: ${gitStatus.branch}\nModified (${gitStatus.modified}):\n${changed || 'Clean'}`
        )
      } else if (att.type === 'workspace') {
        const sample = allFiles
          .slice(0, 60)
          .map((f) => (projectPath ? f.path.replace(`${projectPath}/`, '') : f.name))
          .join('\n')
        contextChunks.push(`[Workspace Files (${projectPath || 'none'})]\n${sample}`)
      }
    }

    if (promptText.includes('@git') && gitStatus && !attachments.some((a) => a.type === 'git')) {
      const changed = (gitStatus.changes || []).map((c) => `${c.status} ${c.path}`).join('\n')
      contextChunks.push(`[Git Status]\nBranch: ${gitStatus.branch}\n${changed || 'Clean'}`)
    }

    const apiContent =
      contextChunks.length > 0 ? `${contextChunks.join('\n\n')}\n\nUser Request:\n${promptText}` : promptText

    const displayUserMsg: Message = { role: 'user', content: rawPrompt, mode: effectiveMode }
    const nextMessages: Message[] = [...messages, displayUserMsg]
    setMessages([
      ...nextMessages,
      { role: 'assistant', content: '', mode: effectiveMode, modelLabel: `${PROVIDER_MODELS[provider]?.label || provider} · ${model}` }
    ])
    setInput('')
    setIsStreaming(true)

    const baseSystemPrompt = autoBuildMode
      ? `${MODE_META[effectiveMode].systemPrompt}\n${AUTONOMOUS_AGENT_SYSTEM_ADDON}`
      : MODE_META[effectiveMode].systemPrompt
    const rulesAddon =
      rulesEnabled && projectRules.found && projectRules.content.trim()
        ? `\n\n[Workspace Project Rules (${projectRules.fileName})]\nFollow these project-specific instructions strictly:\n${projectRules.content}`
        : ''

    const payloadMessages = [
      {
        role: 'system',
        content: `${baseSystemPrompt}${rulesAddon}`
      },
      ...messages.map((m) => ({ role: m.role, content: m.content })),
      { role: 'user', content: apiContent }
    ]

    let accumulatedResponse = ''

    const cleanup = window.electronAPI?.aiChatStream(
      { provider, model, messages: payloadMessages },
      (chunk) => {
        accumulatedResponse += chunk
        setMessages((prev) => {
          const updated = [...prev]
          updated[updated.length - 1] = {
            ...updated[updated.length - 1],
            content: accumulatedResponse
          }
          return updated
        })
      },
      async () => {
        stopStreamRef.current = null
        setIsStreaming(false)
        // Autonomous Auto-Build Mode: execute parsed file creations & verification commands automatically
        if (autoBuildMode && accumulatedResponse) {
          const actions = parseAutonomousActions(accumulatedResponse)
          const fileWrites = actions
            .filter((a) => a.type === 'create_file' && a.path && a.content)
            .map((a) => ({ filePath: a.path!, content: a.content! }))
          if (fileWrites.length > 0 && onApplyMultipleFiles) {
            await onApplyMultipleFiles(fileWrites)
          }
          for (const act of actions) {
            if (act.type === 'run_command' && act.command && onRunAgentCommand) {
              onRunAgentCommand(act.command)
            }
          }
        }
      },
      (error) => {
        stopStreamRef.current = null
        setIsStreaming(false)
        setMessages((prev) => {
          const updated = [...prev]
          updated[updated.length - 1] = {
            ...updated[updated.length - 1],
            content: `⚠️ ${error}\n\nTip: Configure your API key in Settings (⌘,) or switch to Ollama for 100% local models.`
          }
          return updated
        })
      }
    )
    if (typeof cleanup === 'function') stopStreamRef.current = cleanup
  }

  const copyToClipboard = (text: string, index: number) => {
    navigator.clipboard.writeText(text)
    setCopiedIndex(index)
    setTimeout(() => setCopiedIndex(null), 1800)
  }

  const extractCodeBlock = (markdown: string): string | null => {
    const match = markdown.match(/```(?:[a-zA-Z0-9_-]*\n)?([\s\S]*?)```/)
    return match ? match[1].trim() : null
  }

  const filteredFilesForMention = useMemo(() => {
    const q = mentionFilter.trim().toLowerCase()
    return allFiles
      .filter((f) => !q || f.name.toLowerCase().includes(q) || f.path.toLowerCase().includes(q))
      .slice(0, 8)
  }, [allFiles, mentionFilter])

  const showSlashMenu = input.startsWith('/') && !input.includes(' ')

  return (
    <div className="flex flex-col h-full w-full bg-[#181818] text-zinc-200 overflow-hidden select-none">
      {/* 1. Claude Code / Kilo / Codex Style Header */}
      <div className="px-2.5 py-2 bg-[#181818] border-b border-white/[0.08] space-y-2 shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#3794ff]" />
            <span className="text-[11.5px] font-semibold text-zinc-100">AI Agent Chat</span>
          </div>
          <div className="flex items-center space-x-1">
            {checkpoints.length > 0 && onRestoreCheckpoint && (
              <button
                onClick={() => onRestoreCheckpoint(checkpoints[0].id)}
                title={`Undo last AI edit: ${checkpoints[0].label} (${checkpoints[0].timestamp})`}
                className="flex items-center space-x-1 px-1.5 py-0.5 rounded-[5px] bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/30 text-amber-300 text-[10px] font-medium transition-colors"
              >
                <RotateCcw className="w-2.5 h-2.5" />
                <span>Undo AI</span>
              </button>
            )}
            <button
              onClick={() => setAutoBuildMode((v) => !v)}
              title={
                autoBuildMode
                  ? 'Auto-Build Mode ON: AI autonomously creates/edits files & runs commands'
                  : 'Review Mode (Safe): Click to enable Autonomous Auto-Build Mode'
              }
              className={`flex items-center space-x-1 px-1.5 py-0.5 rounded-[5px] text-[10px] font-medium border transition-colors ${
                autoBuildMode
                  ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                  : 'bg-white/[0.05] border-white/[0.08] text-zinc-400 hover:text-white'
              }`}
            >
              <Zap className="w-2.5 h-2.5" />
              <span>{autoBuildMode ? 'Auto-Build' : 'Review'}</span>
            </button>
            {onRefreshLocalModels && (
              <button
                onClick={onRefreshLocalModels}
                title={`Detect Local Models (Ollama / LM Studio / MLX) — ${localModels.length} found`}
                className={`p-1 rounded-md transition-colors ${
                  localModels.length > 0
                    ? 'text-emerald-400 hover:bg-white/[0.08]'
                    : 'text-zinc-400 hover:text-white hover:bg-white/[0.08]'
                }`}
              >
                <Cpu className="w-3.5 h-3.5" />
              </button>
            )}
            <button
              onClick={() => setShowHistory((h) => !h)}
              title="Chat History"
              className={`p-1 rounded-md transition-colors ${
                showHistory ? 'bg-white/[0.12] text-white' : 'text-zinc-400 hover:text-white hover:bg-white/[0.08]'
              }`}
            >
              <History className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={handleNewChat}
              title="New Agent Chat"
              className="p-1 rounded-md text-zinc-400 hover:text-white hover:bg-white/[0.08]"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Agent Mode Selector (Code | Architect | Debug | Ask) */}
        <div className="grid grid-cols-4 gap-1 bg-black/30 p-0.5 rounded-lg border border-white/[0.06]">
          {(['code', 'architect', 'debug', 'ask'] as AgentMode[]).map((m) => {
            const active = mode === m
            return (
              <button
                key={m}
                onClick={() => setMode(m)}
                className={`flex items-center justify-center space-x-1 py-1 rounded-md text-[10.5px] font-medium transition-colors ${
                  active
                    ? 'bg-[#0078d4]/25 text-white border border-[#0078d4]/50'
                    : 'text-zinc-400 hover:text-zinc-200 border border-transparent'
                }`}
              >
                <span className={MODE_META[m].color}>{MODE_META[m].icon}</span>
                <span>{MODE_META[m].label}</span>
              </button>
            )
          })}
        </div>

        {/* Provider & Model Picker */}
        <div className="flex items-center space-x-1.5">
          <select
            value={provider}
            onChange={(e) => handleProviderChange(e.target.value)}
            className="bg-[#252526] border border-white/[0.1] text-zinc-200 text-[11px] rounded-md px-2 py-1 outline-none cursor-pointer"
          >
            {Object.entries(dynamicProviderModels).map(([key, info]) => (
              <option key={key} value={key} className="bg-[#1e1e1e]">
                {info.label}
              </option>
            ))}
          </select>

          <select
            value={model}
            onChange={(e) => setModel(e.target.value)}
            className="flex-1 min-w-0 bg-[#252526] border border-white/[0.1] text-zinc-200 text-[11px] rounded-md px-2 py-1 outline-none cursor-pointer font-mono"
          >
            {(dynamicProviderModels[provider]?.models || [model]).map((m) => (
              <option key={m} value={m} className="bg-[#1e1e1e]">
                {m}
              </option>
            ))}
          </select>
        </div>

        {/* Workspace Project Rules Strip (.omnidevrules / OMNIDEV.md / .cursorrules / CLAUDE.md) */}
        {projectPath && (
          <div className="flex items-center justify-between pt-0.5 text-[10.5px]">
            <button
              onClick={handleOpenOrCreateRules}
              title={
                projectRules.found
                  ? `Open ${projectRules.fileName} in Editor`
                  : 'Create starter .omnidevrules file in workspace root'
              }
              className={`inline-flex items-center space-x-1.5 px-2 py-0.5 rounded-md border transition-colors ${
                projectRules.found && rulesEnabled
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300 hover:bg-emerald-500/20'
                  : 'bg-white/[0.04] border-white/[0.08] text-zinc-400 hover:text-zinc-200 hover:bg-white/[0.08]'
              }`}
            >
              <BookOpen className="w-3 h-3" />
              <span>
                {projectRules.found ? `Rules: ${projectRules.fileName}` : '+ Add .omnidevrules'}
              </span>
            </button>
            {projectRules.found && (
              <button
                onClick={() => setRulesEnabled((v) => !v)}
                className="text-[10px] text-zinc-500 hover:text-zinc-200 px-1.5 py-0.5 rounded hover:bg-white/[0.06]"
              >
                {rulesEnabled ? 'Active' : 'Paused'}
              </button>
            )}
          </div>
        )}
      </div>

      {/* VS Code 3-segment sweeping blue progress bar while streaming */}
      {isStreaming && (
        <div className="vscode-progress-track shrink-0">
          <div className="vscode-progress-bit" />
          <div className="vscode-progress-bit vscode-progress-bit-2" />
          <div className="vscode-progress-bit vscode-progress-bit-3" />
        </div>
      )}

      {/* Optional History Drawer */}
      {showHistory ? (
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          <div className="flex items-center justify-between text-[10.5px] uppercase tracking-wider text-zinc-500 font-semibold">
            <span>Recent Agent Chats</span>
            <button onClick={() => setShowHistory(false)} className="text-zinc-400 hover:text-white">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          {sessions.length === 0 ? (
            <div className="text-xs text-zinc-500 py-6 text-center">No saved chat sessions yet.</div>
          ) : (
            sessions.map((s) => (
              <button
                key={s.id}
                onClick={() => {
                  setMessages(s.messages)
                  setShowHistory(false)
                }}
                className="w-full text-left p-2.5 rounded-lg bg-[#252526]/70 hover:bg-[#252526] border border-white/[0.06] space-y-1"
              >
                <div className="text-xs text-zinc-200 truncate font-medium">{s.title}</div>
                <div className="text-[10px] text-zinc-500">
                  {s.messages.length} messages · {s.timestamp}
                </div>
              </button>
            ))
          )}
        </div>
      ) : (
        /* 2. Messages Feed or Empty Starter Cards */
        <div className="flex-1 overflow-y-auto mx-2 mt-2 mb-1 p-3 rounded-[16px] bg-[#141414]/65 border border-white/[0.07] space-y-3 select-text">
          {messages.length === 0 ? (
            <div className="h-full flex flex-col justify-center space-y-4 px-1">
              <div className="text-center space-y-1.5">
                <div className="w-10 h-10 mx-auto rounded-xl bg-[#0078d4]/15 border border-[#0078d4]/30 flex items-center justify-center">
                  <Wand2 className="w-5 h-5 text-[#3794ff]" />
                </div>
                <h3 className="text-sm font-semibold text-white">OmniDev Agent</h3>
                <p className="text-[11.5px] text-zinc-400 leading-relaxed">
                  Claude Code, Codex, Kilo &amp; Ollama workflows — type <code className="text-sky-300">@</code> for files/git or <code className="text-sky-300">/</code> for commands.
                </p>
              </div>

              <div className="grid grid-cols-1 gap-1.5">
                {[
                  { label: 'Explain active file', prompt: '/explain' },
                  { label: 'Find bugs & edge cases', prompt: '/fix' },
                  { label: 'Refactor for clarity', prompt: '/refactor' },
                  { label: 'Write unit tests', prompt: '/tests' }
                ].map((starter) => (
                  <button
                    key={starter.label}
                    onClick={() => handleSend(starter.prompt)}
                    className="w-full text-left px-3 py-2 rounded-lg bg-[#252526]/80 hover:bg-[#2a2d2e] border border-white/[0.07] text-[11.5px] text-zinc-300 hover:text-white flex items-center justify-between transition-colors"
                  >
                    <span>{starter.label}</span>
                    <span className="font-mono text-[10px] text-sky-400">{starter.prompt}</span>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((m, idx) => {
              const codeBlock = m.role === 'assistant' ? extractCodeBlock(m.content) : null
              return (
                <div
                  key={idx}
                  className={`flex flex-col space-y-1 text-xs ${
                    m.role === 'user' ? 'items-end' : 'items-start'
                  }`}
                >
                  <div className="flex items-center space-x-1.5 text-zinc-500 text-[10px]">
                    {m.role === 'user' ? (
                      <User className="w-3 h-3" />
                    ) : (
                      <Bot className="w-3 h-3 text-[#3794ff]" />
                    )}
                    <span>{m.role === 'user' ? 'You' : m.modelLabel || `${provider} · ${model}`}</span>
                  </div>

                  <div
                    className={`p-2.5 rounded-xl max-w-[96%] leading-relaxed break-words whitespace-pre-wrap ${
                      m.role === 'user'
                        ? 'bg-[#0078d4] text-white'
                        : 'bg-[#1f1f1f] text-zinc-200 border border-white/[0.08]'
                    }`}
                  >
                    {m.content || (isStreaming && idx === messages.length - 1 ? 'Thinking...' : '')}
                  </div>

                  {(() => {
                    const multiFiles = m.role === 'assistant' ? extractMultiFileBlocks(m.content) : []
                    if (multiFiles.length === 0 || !onApplyMultipleFiles) return null
                    return (
                      <div className="mt-1.5 p-2 rounded-[8px] bg-[#0078d4]/15 border border-[#0078d4]/40 flex items-center justify-between gap-2">
                        <div className="text-[11px] text-[#cccccc] truncate">
                          <span className="font-semibold text-[#4daafc]">Composer:</span>{' '}
                          {multiFiles.length} file{multiFiles.length > 1 ? 's' : ''} ready ({multiFiles.map((f) => f.filePath.split('/').pop()).join(', ')})
                        </div>
                        <button
                          onClick={async () => {
                            await onApplyMultipleFiles(multiFiles)
                            setMultiAppliedIndex(idx)
                            setTimeout(() => setMultiAppliedIndex(null), 2000)
                          }}
                          className="px-2.5 py-1 rounded-[5px] bg-[#0078d4] hover:bg-[#026ec1] text-white text-[11px] font-medium shrink-0 transition-colors"
                        >
                          {multiAppliedIndex === idx ? 'Applied All ✓' : `Accept All (${multiFiles.length})`}
                        </button>
                      </div>
                    )
                  })()}

                  {codeBlock && (
                    <div className="flex items-center flex-wrap gap-1.5 pt-0.5">
                      <button
                        onClick={() => copyToClipboard(codeBlock, idx)}
                        className="flex items-center space-x-1 text-[10.5px] text-zinc-300 hover:text-white px-2 py-0.5 bg-[#252526] border border-white/[0.08] rounded-md"
                      >
                        {copiedIndex === idx ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-400" />
                            <span>Copied</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" />
                            <span>Copy</span>
                          </>
                        )}
                      </button>

                      {activeFilePath && (
                        <>
                          <button
                            onClick={() => onOpenDiffReview(codeBlock)}
                            className="flex items-center space-x-1 text-[10.5px] text-sky-300 hover:text-white px-2 py-0.5 bg-[#0078d4]/20 border border-[#0078d4]/40 rounded-md"
                          >
                            <FolderSync className="w-3 h-3" />
                            <span>Review Diff</span>
                          </button>
                          <button
                            onClick={() => {
                              onApplyCodeToFile(codeBlock)
                              setAppliedIndex(idx)
                              setTimeout(() => setAppliedIndex(null), 1800)
                            }}
                            className="flex items-center space-x-1 text-[10.5px] text-emerald-300 hover:text-white px-2 py-0.5 bg-emerald-500/15 border border-emerald-500/30 rounded-md"
                          >
                            <CheckCheck className="w-3 h-3" />
                            <span>{appliedIndex === idx ? 'Applied' : 'Apply'}</span>
                          </button>
                        </>
                      )}
                    </div>
                  )}
                </div>
              )
            })
          )}
          <div ref={messagesEndRef} />
        </div>
      )}

      {/* 3. Prompt Composer with @Context Pills & /Slash Menu */}
      <div className="p-2.5 bg-[#181818] border-t border-white/[0.08] space-y-2 relative shrink-0">
        {/* Slash Command Popover */}
        {showSlashMenu && (
          <div className="absolute bottom-full left-2.5 right-2.5 mb-1.5 rounded-xl border border-white/[0.12] bg-[#252526] shadow-2xl p-1 z-30">
            {SLASH_COMMANDS.filter((s) => s.cmd.startsWith(input.toLowerCase())).map((sc) => (
              <button
                key={sc.cmd}
                onClick={() => {
                  setInput(`${sc.cmd} `)
                  setMode(sc.mode)
                }}
                className="w-full flex items-center justify-between px-2.5 py-1.5 rounded-lg hover:bg-[#04395e] text-left text-xs"
              >
                <span className="font-mono text-sky-300">{sc.cmd}</span>
                <span className="text-[11px] text-zinc-400 truncate ml-2">{sc.desc}</span>
              </button>
            ))}
          </div>
        )}

        {/* @ Mention Context Popover */}
        {showMentionMenu && (
          <div className="absolute bottom-full left-2.5 right-2.5 mb-1.5 rounded-xl border border-white/[0.12] bg-[#252526] shadow-2xl p-1.5 z-30 space-y-1 max-h-60 overflow-y-auto">
            <input
              type="text"
              value={mentionFilter}
              onChange={(e) => setMentionFilter(e.target.value)}
              placeholder="Filter files or context..."
              autoFocus
              className="w-full bg-[#181818] border border-white/[0.1] rounded-md px-2 py-1 text-[11px] text-zinc-200 outline-none"
            />
            {activeFilePath && (
              <button
                onClick={() =>
                  addAttachment({
                    id: 'active-file',
                    type: 'file',
                    label: `@file (${activeFilePath.split('/').pop()})`
                  })
                }
                className="w-full flex items-center space-x-2 px-2 py-1.5 rounded-md hover:bg-[#04395e] text-xs text-zinc-200"
              >
                <FileText className="w-3.5 h-3.5 text-sky-400" />
                <span>@file — Active File ({activeFilePath.split('/').pop()})</span>
              </button>
            )}
            <button
              onClick={() => addAttachment({ id: 'git-status', type: 'git', label: '@git status' })}
              className="w-full flex items-center space-x-2 px-2 py-1.5 rounded-md hover:bg-[#04395e] text-xs text-zinc-200"
            >
              <GitBranch className="w-3.5 h-3.5 text-emerald-400" />
              <span>@git — Branch &amp; Modified Files</span>
            </button>
            <button
              onClick={() => addAttachment({ id: 'workspace-tree', type: 'workspace', label: '@workspace' })}
              className="w-full flex items-center space-x-2 px-2 py-1.5 rounded-md hover:bg-[#04395e] text-xs text-zinc-200"
            >
              <FolderTree className="w-3.5 h-3.5 text-amber-400" />
              <span>@workspace — Project File Tree</span>
            </button>
            {filteredFilesForMention.map((f) => (
              <button
                key={f.path}
                onClick={() => addAttachment({ id: f.path, type: 'file', label: f.name, path: f.path })}
                className="w-full flex items-center justify-between px-2 py-1 rounded-md hover:bg-[#04395e] text-xs text-zinc-300"
              >
                <span className="truncate">{f.name}</span>
                <span className="text-[10px] text-zinc-500 truncate ml-2">
                  {projectPath ? f.path.replace(`${projectPath}/`, '') : f.path}
                </span>
              </button>
            ))}
          </div>
        )}

        {/* Attached Context Chips + Skeleton Mode + Live Token/Cost Meter */}
        <div className="flex items-center justify-between gap-1 flex-wrap">
          <div className="flex items-center flex-wrap gap-1">
            <button
              onClick={() => setShowMentionMenu((v) => !v)}
              className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-md bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.08] text-[10.5px] text-zinc-300"
            >
              <AtSign className="w-3 h-3 text-sky-400" />
              <span>Add Context</span>
            </button>
            <button
              onClick={() => setSkeletonMode((v) => !v)}
              title="Smart Skeleton Mode: Send only imports & function signatures (~70% token savings)"
              className={`inline-flex items-center px-2 py-0.5 rounded-md border text-[10px] font-medium transition-colors ${
                skeletonMode
                  ? 'bg-emerald-500/20 border-emerald-500/40 text-emerald-300'
                  : 'bg-white/[0.04] border-white/[0.08] text-zinc-400 hover:text-zinc-200'
              }`}
            >
              Skeleton {skeletonMode ? 'ON' : 'OFF'}
            </button>

            {attachments.map((att) => (
              <span
                key={att.id}
                className="inline-flex items-center space-x-1 px-2 py-0.5 rounded-md bg-[#0078d4]/20 border border-[#0078d4]/40 text-[10.5px] text-sky-200"
              >
                <span className="max-w-[130px] truncate">{att.label}</span>
                <button onClick={() => removeAttachment(att.id)} className="hover:text-white">
                  <X className="w-2.5 h-2.5" />
                </button>
              </span>
            ))}
          </div>

          <span className="text-[10px] font-mono text-[#858585] tabular-nums shrink-0">
            ~{estimatedTokens} tok · {estimatedCost}
          </span>
        </div>

        {/* Floating Circular-Corner Prompt Composer Box (Antigravity Style) */}
        <div className="flex items-end space-x-1.5 bg-[#222222]/95 border border-white/[0.12] focus-within:border-[#0078d4] rounded-[18px] px-2.5 py-2 shadow-lg transition-colors">
          <button
            onClick={handleToggleVoice}
            title="Voice-to-Prompt (Hindi / English)"
            className={`p-1.5 rounded-lg transition-colors shrink-0 ${
              isListening
                ? 'bg-red-500/25 text-red-400 animate-pulse'
                : 'text-zinc-400 hover:text-white hover:bg-white/[0.08]'
            }`}
          >
            {isListening ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
          </button>
          <textarea
            value={input}
            onChange={(e) => {
              const val = e.target.value
              setInput(val)
              if (val.endsWith('@')) setShowMentionMenu(true)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                setShowMentionMenu(false)
              } else if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                handleSend()
              }
            }}
            placeholder={`Ask ${PROVIDER_MODELS[provider]?.label || provider} (${MODE_META[mode].label} mode)...`}
            rows={2}
            className="flex-1 bg-transparent px-1.5 py-0.5 text-xs text-zinc-100 placeholder-zinc-500 outline-none resize-none"
          />
          {isStreaming ? (
            <button
              onClick={handleStopStreaming}
              title="Stop Generating"
              className="p-2 bg-red-600/90 hover:bg-red-500 text-white rounded-lg transition-colors shrink-0"
            >
              <Square className="w-3.5 h-3.5 fill-white" />
            </button>
          ) : (
            <button
              onClick={() => handleSend()}
              disabled={!input.trim()}
              title="Send (Enter)"
              className="p-2 bg-[#0078d4] hover:bg-[#1084d8] disabled:opacity-40 text-white rounded-lg transition-colors shrink-0"
            >
              <Send className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
