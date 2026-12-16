import React, { useState } from 'react'
import {
  FilePlus,
  FolderPlus,
  FolderOpen,
  GitBranch,
  Link2,
  Star,
  Lightbulb,
  Sparkles,
  Coffee,
  Container,
  Code2,
  ArrowLeft,
  CheckCircle2,
  Circle,
  X,
  Terminal as TerminalIcon,
  Blocks,
  Palette
} from 'lucide-react'

export interface WalkthroughStep {
  id: string
  title: string
  description: string
  actionLabel?: string
  actionType?: 'theme' | 'openFolder' | 'terminal' | 'extensions' | 'webAi' | 'apiChat' | 'docker' | 'git'
}

export interface WalkthroughItem {
  id: string
  title: string
  subtitle?: string
  badge?: 'Updated' | 'New'
  icon: 'star' | 'bulb' | 'ai' | 'java' | 'docker' | 'python'
  steps: WalkthroughStep[]
}

export const DEFAULT_WALKTHROUGHS: WalkthroughItem[] = [
  {
    id: 'get-started',
    title: 'Get started with OmniDev Studio',
    subtitle: 'Customize your editor, learn the basics, and start coding',
    icon: 'star',
    steps: [
      {
        id: 'choose-theme',
        title: 'Choose your theme',
        description:
          'The right theme helps you focus on your code, is easy on your eyes, and is simply more fun to use. Switch between JellyFish, Tokyo Night, One Dark Pro, Dracula, and GitHub Dark.',
        actionLabel: 'Browse Themes in Extensions',
        actionType: 'theme'
      },
      {
        id: 'open-code',
        title: 'Open up your code',
        description:
          "You're all set to start coding. Open a local folder or clone a Git repository to bring your files into Explorer.",
        actionLabel: 'Open Folder...',
        actionType: 'openFolder'
      },
      {
        id: 'terminal',
        title: 'Built-in terminal',
        description:
          'Quickly run shell commands, compilers, Python/Java scripts, and dev servers right below your editor with live port auto-detection.',
        actionLabel: 'Toggle Terminal',
        actionType: 'terminal'
      },
      {
        id: 'git',
        title: 'Track your code with Git',
        description:
          'Visualize commit history in the GitLens Commit Graph, stage individual files, compose commit messages, and push to GitHub.',
        actionLabel: 'Open Source Control',
        actionType: 'git'
      }
    ]
  },
  {
    id: 'fundamentals',
    title: 'Learn the Fundamentals',
    icon: 'bulb',
    steps: [
      {
        id: 'extensions',
        title: 'Code with extensions',
        description:
          'Install extensions for Python, Java, C/C++, SQL, Go, Rust, or import any custom .vsix package directly from the Extensions sidebar.',
        actionLabel: 'Open Extensions',
        actionType: 'extensions'
      },
      {
        id: 'resizable',
        title: 'Resize panels to fit your workflow',
        description:
          'Drag any vertical or horizontal border between Explorer, Editor, Terminal, and the AI/Preview pane to customize your workspace.',
        actionLabel: 'Open Terminal',
        actionType: 'terminal'
      }
    ]
  },
  {
    id: 'agents-ai',
    title: 'Web AI & Copilot Agents',
    badge: 'Updated',
    icon: 'ai',
    steps: [
      {
        id: 'web-ai',
        title: 'Use Web AI with zero API keys',
        description:
          'Launch free Gemini, ChatGPT, Claude, or DeepSeek sessions directly inside the right-hand Web AI pane with persistent login.',
        actionLabel: 'Open Web AI',
        actionType: 'webAi'
      },
      {
        id: 'api-chat',
        title: 'Connect BYOK API keys or local Ollama',
        description:
          'Use API Chat with Gemini, OpenAI, DeepSeek, or local Ollama models and review proposed code diffs before applying.',
        actionLabel: 'Open API Chat',
        actionType: 'apiChat'
      }
    ]
  },
  {
    id: 'java-dev',
    title: 'Get Started with Java Development',
    badge: 'Updated',
    icon: 'java',
    steps: [
      {
        id: 'java-ext',
        title: 'Verify Extension Pack for Java',
        description:
          'Check Language Support for Java, Debugger, Maven, and Gradle inside the Installed extensions view.',
        actionLabel: 'View Java Extensions',
        actionType: 'extensions'
      },
      {
        id: 'java-run',
        title: 'Compile & run in built-in zsh terminal',
        description:
          'Use javac / java, mvn, or ./gradlew inside the integrated terminal drawer below the editor.',
        actionLabel: 'Open Terminal',
        actionType: 'terminal'
      }
    ]
  },
  {
    id: 'container-tools',
    title: 'Getting Started with Container Tools',
    badge: 'Updated',
    icon: 'docker',
    steps: [
      {
        id: 'docker-view',
        title: 'Open Container Explorer',
        description:
          'Inspect running and stopped Docker containers, start/stop services, or remove unused containers directly from the sidebar.',
        actionLabel: 'Open Docker Containers',
        actionType: 'docker'
      }
    ]
  },
  {
    id: 'python-dev',
    title: 'Get Started with Python',
    icon: 'python',
    steps: [
      {
        id: 'python-ext',
        title: 'Python, Pylance & Debugger ready',
        description:
          'Use Python IntelliSense, linting, and run scripts or virtual environments in the integrated terminal.',
        actionLabel: 'Open Extensions',
        actionType: 'extensions'
      }
    ]
  }
]

function shortenHomePath(p: string): string {
  return p.replace(/^\/Users\/[^/]+/, '~')
}

function renderWalkthroughIcon(icon: WalkthroughItem['icon']) {
  switch (icon) {
    case 'star':
      return <Star className="w-4 h-4 text-zinc-300" strokeWidth={1.65} />
    case 'bulb':
      return <Lightbulb className="w-4 h-4 text-zinc-400" strokeWidth={1.65} />
    case 'ai':
      return <Code2 className="w-4 h-4 text-zinc-300" strokeWidth={1.65} />
    case 'java':
      return <Coffee className="w-4 h-4 text-zinc-400" strokeWidth={1.65} />
    case 'docker':
      return <Container className="w-4 h-4 text-zinc-400" strokeWidth={1.65} />
    case 'python':
      return <TerminalIcon className="w-4 h-4 text-zinc-400" strokeWidth={1.65} />
  }
}

export const WelcomePage: React.FC<{
  recentFolders: string[]
  showOnStartup: boolean
  onToggleShowOnStartup: (val: boolean) => void
  onNewFile: () => void
  onNewFolder?: () => void
  onOpenFolder?: () => void
  onOpenAny: () => void
  onOpenFolderPath: (path: string) => void
  onRemoveRecentFolder: (path: string) => void
  onCloneRepository: (repoUrl: string, parentDir: string) => Promise<void>
  onConnectTo: () => void
  onOpenAgentsWindow: () => void
  onWalkthroughAction: (action: WalkthroughStep['actionType']) => void
  initialWalkthroughId?: string | null
  themeName?: string
}> = ({
  recentFolders,
  showOnStartup,
  onToggleShowOnStartup,
  onNewFile,
  onNewFolder,
  onOpenFolder,
  onOpenAny,
  onOpenFolderPath,
  onRemoveRecentFolder,
  onCloneRepository,
  onConnectTo,
  onOpenAgentsWindow,
  onWalkthroughAction,
  initialWalkthroughId = null,
  themeName
}) => {
  const [showAllRecent, setShowAllRecent] = useState(false)
  const [showAllWalkthroughs, setShowAllWalkthroughs] = useState(false)
  const [activeWalkthroughId, setActiveWalkthroughId] = useState<string | null>(
    initialWalkthroughId
  )
  const [activeStepIdx, setActiveStepIdx] = useState(0)

  // Persisted step completions
  const [completedSteps, setCompletedSteps] = useState<Record<string, boolean>>(() => {
    try {
      const saved = localStorage.getItem('omnidev_walkthrough_progress')
      return saved ? JSON.parse(saved) : { 'choose-theme': true }
    } catch {
      return { 'choose-theme': true }
    }
  })

  // Clone Repository inline dialog state
  const [isCloningModal, setIsCloningModal] = useState(false)
  const [repoUrl, setRepoUrl] = useState('')
  const [isCloning, setIsCloning] = useState(false)

  const toggleStepDone = (stepId: string, forceTrue?: boolean) => {
    setCompletedSteps((prev) => {
      const next = { ...prev, [stepId]: forceTrue !== undefined ? forceTrue : !prev[stepId] }
      localStorage.setItem('omnidev_walkthrough_progress', JSON.stringify(next))
      return next
    })
  }

  const handleStartClone = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!repoUrl.trim() || !window.electronAPI) return
    const destParent = await window.electronAPI.openFolderDialog()
    if (!destParent) return
    setIsCloning(true)
    try {
      await onCloneRepository(repoUrl.trim(), destParent)
      setIsCloningModal(false)
      setRepoUrl('')
    } finally {
      setIsCloning(false)
    }
  }

  const activeWalkthrough = DEFAULT_WALKTHROUGHS.find((w) => w.id === activeWalkthroughId)

  // Interactive Walkthrough View
  if (activeWalkthrough) {
    const steps = activeWalkthrough.steps
    const currentStep = steps[activeStepIdx] || steps[0]
    const doneCount = steps.filter((s) => completedSteps[s.id]).length
    const progressPct = Math.round((doneCount / Math.max(1, steps.length)) * 100)

    return (
      <div className="h-full w-full overflow-y-auto px-8 py-7 max-w-4xl mx-auto select-none text-gray-200">
        <button
          onClick={() => {
            setActiveWalkthroughId(null)
            setActiveStepIdx(0)
          }}
          className="flex items-center space-x-1.5 text-xs text-gray-400 hover:text-white mb-5"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Go Back</span>
        </button>

        <div className="flex items-center space-x-3 mb-2">
          <div className="p-2 rounded-lg bg-white/[0.06] border border-white/10">
            {renderWalkthroughIcon(activeWalkthrough.icon)}
          </div>
          <div>
            <h1 className="text-xl font-semibold text-white">{activeWalkthrough.title}</h1>
            {activeWalkthrough.subtitle && (
              <p className="text-xs text-gray-400">{activeWalkthrough.subtitle}</p>
            )}
          </div>
        </div>

        {/* Progress Indicator */}
        <div className="flex items-center space-x-3 my-4">
          <div className="flex-1 h-1.5 rounded-full bg-white/10 overflow-hidden">
            <div
              className="h-full bg-[#007acc] transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <span className="text-[11px] text-gray-400 shrink-0">
            {doneCount} of {steps.length} steps complete
          </span>
        </div>

        {/* Two-column Walkthrough Body */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 mt-5">
          <div className="md:col-span-6 space-y-2">
            {steps.map((step, idx) => {
              const isDone = !!completedSteps[step.id]
              const isSelected = idx === activeStepIdx
              return (
                <div
                  key={step.id}
                  onClick={() => setActiveStepIdx(idx)}
                  className={`p-3 rounded-md border cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-white/[0.08] border-[#007acc]/70'
                      : 'bg-white/[0.03] border-white/[0.06] hover:bg-white/[0.06]'
                  }`}
                >
                  <div className="flex items-start space-x-2.5">
                    <button
                      onClick={(e) => {
                        e.stopPropagation()
                        toggleStepDone(step.id)
                      }}
                      className="mt-0.5 shrink-0"
                      title={isDone ? 'Mark Step Incomplete' : 'Mark Step Complete'}
                    >
                      {isDone ? (
                        <CheckCircle2 className="w-4 h-4 text-[#3794ff]" />
                      ) : (
                        <Circle className="w-4 h-4 text-gray-500 hover:text-gray-300" />
                      )}
                    </button>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-medium text-white">{step.title}</div>
                      {isSelected && (
                        <div className="mt-2 space-y-3">
                          <p className="text-[11.5px] text-gray-300 leading-relaxed">
                            {step.description}
                          </p>
                          <div className="flex items-center space-x-2">
                            {step.actionLabel && step.actionType && (
                              <button
                                onClick={(e) => {
                                  e.stopPropagation()
                                  toggleStepDone(step.id, true)
                                  onWalkthroughAction(step.actionType)
                                }}
                                className="px-3 py-1.5 rounded-[3px] bg-[#007acc] hover:bg-[#0062a3] text-white text-xs font-medium transition-colors"
                              >
                                {step.actionLabel}
                              </button>
                            )}
                            <button
                              onClick={(e) => {
                                e.stopPropagation()
                                toggleStepDone(step.id)
                              }}
                              className="px-2.5 py-1.5 rounded-[3px] bg-white/10 hover:bg-white/15 text-gray-300 text-xs"
                            >
                              {isDone ? 'Completed' : 'Mark Done'}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )
            })}
          </div>

          {/* Visual Preview Card */}
          <div className="md:col-span-6 rounded-lg border border-white/10 bg-black/25 p-6 flex flex-col items-center justify-center text-center space-y-3 min-h-[240px]">
            {currentStep.actionType === 'theme' ? (
              <Palette className="w-12 h-12 text-pink-400" />
            ) : currentStep.actionType === 'terminal' ? (
              <TerminalIcon className="w-12 h-12 text-emerald-400" />
            ) : currentStep.actionType === 'extensions' ? (
              <Blocks className="w-12 h-12 text-sky-400" />
            ) : (
              renderWalkthroughIcon(activeWalkthrough.icon)
            )}
            <h3 className="text-sm font-semibold text-white">{currentStep.title}</h3>
            <p className="text-xs text-gray-400 max-w-xs">{currentStep.description}</p>
          </div>
        </div>
      </div>
    )
  }

  const visibleRecent = showAllRecent ? recentFolders : recentFolders.slice(0, 5)
  const visibleWalkthroughs = showAllWalkthroughs
    ? DEFAULT_WALKTHROUGHS
    : DEFAULT_WALKTHROUGHS.slice(0, 5)

  return (
    <div className="h-full w-full overflow-y-auto flex flex-col justify-between px-10 py-8 select-none text-gray-200">
      <div className="max-w-4xl w-full mx-auto my-auto space-y-8">
        {/* Title & Workspace Meta */}
        <div className="flex items-end justify-between border-b border-[#2b2b2b] pb-4">
          <div>
            <h1 className="text-[24px] font-normal text-[#cccccc] tracking-tight leading-tight">OmniDev Studio</h1>
            <p className="text-[13px] text-[#858585] mt-1">Local workspace, Monaco editor &amp; integrated tools</p>
          </div>
          {themeName && (
            <span className="text-[11px] px-2 py-0.5 rounded bg-[#2d2d2d] text-[#cccccc] border border-[#3c3c3c]">
              {themeName}
            </span>
          )}
        </div>

        {/* Inline Clone Repository Form (when triggered) */}
        {isCloningModal && (
          <form
            onSubmit={handleStartClone}
            className="p-3.5 rounded-md bg-white/[0.05] border border-[#007acc]/60 flex items-center space-x-2"
          >
            <GitBranch className="w-4 h-4 text-[#3794ff] shrink-0" />
            <input
              type="text"
              autoFocus
              value={repoUrl}
              onChange={(e) => setRepoUrl(e.target.value)}
              placeholder="Provide repository URL (e.g. https://github.com/user/repo.git)"
              className="flex-1 bg-black/40 border border-white/10 focus:border-[#007acc] rounded px-2.5 py-1.5 text-xs text-white outline-none"
            />
            <button
              type="submit"
              disabled={!repoUrl.trim() || isCloning}
              className="px-3 py-1.5 rounded bg-[#007acc] hover:bg-[#0062a3] disabled:opacity-50 text-white text-xs font-medium"
            >
              {isCloning ? 'Cloning...' : 'Choose Folder & Clone'}
            </button>
            <button
              type="button"
              onClick={() => setIsCloningModal(false)}
              className="p-1.5 text-gray-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </form>
        )}

        {/* Main 2-Column VS Code Welcome Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-12 items-start">
          {/* LEFT COLUMN: START + RECENT */}
          <div className="space-y-8">
            {/* Start */}
            <div className="space-y-2.5">
              <h2 className="text-[15px] font-normal text-gray-200">Start</h2>
              <div className="space-y-1.5 text-[13px]">
                <button
                  onClick={onNewFile}
                  className="flex items-center space-x-2.5 text-[#3794ff] hover:text-[#66b0ff] transition-colors py-0.5"
                >
                  <FilePlus className="w-4 h-4 shrink-0" />
                  <span>New File...</span>
                </button>
                {onNewFolder && (
                  <button
                    onClick={onNewFolder}
                    className="flex items-center space-x-2.5 text-[#3794ff] hover:text-[#66b0ff] transition-colors py-0.5"
                  >
                    <FolderPlus className="w-4 h-4 shrink-0" />
                    <span>New Folder...</span>
                  </button>
                )}
                <button
                  onClick={onOpenFolder || onOpenAny}
                  className="flex items-center space-x-2.5 text-[#3794ff] hover:text-[#66b0ff] transition-colors py-0.5"
                >
                  <FolderOpen className="w-4 h-4 shrink-0" />
                  <span>Open Folder...</span>
                </button>
                <button
                  onClick={onOpenAny}
                  className="flex items-center space-x-2.5 text-[#3794ff] hover:text-[#66b0ff] transition-colors py-0.5"
                >
                  <FolderOpen className="w-4 h-4 shrink-0" />
                  <span>Open File or Workspace...</span>
                </button>
                <button
                  onClick={() => setIsCloningModal(true)}
                  className="flex items-center space-x-2.5 text-[#3794ff] hover:text-[#66b0ff] transition-colors py-0.5"
                >
                  <GitBranch className="w-4 h-4 shrink-0" />
                  <span>Clone Git Repository...</span>
                </button>
                <button
                  onClick={onConnectTo}
                  className="flex items-center space-x-2.5 text-[#3794ff] hover:text-[#66b0ff] transition-colors py-0.5"
                >
                  <Link2 className="w-4 h-4 shrink-0" />
                  <span>Connect to...</span>
                </button>
              </div>
            </div>

            {/* Recent */}
            <div className="space-y-2.5">
              <h2 className="text-[15px] font-normal text-gray-200">Recent</h2>
              {recentFolders.length === 0 ? (
                <p className="text-xs text-gray-400">
                  You have no recent folders,{' '}
                  <button
                    onClick={onOpenAny}
                    className="text-[#3794ff] hover:underline"
                  >
                    open a folder
                  </button>{' '}
                  to start.
                </p>
              ) : (
                <div className="space-y-1 text-[12.5px]">
                  {visibleRecent.map((folderPath) => {
                    const name = folderPath.split('/').pop() || folderPath
                    const parentShort = shortenHomePath(
                      folderPath.slice(0, Math.max(0, folderPath.lastIndexOf('/')))
                    )
                    return (
                      <div
                        key={folderPath}
                        className="group flex items-center space-x-2.5 py-0.5"
                      >
                        <button
                          onClick={() => onOpenFolderPath(folderPath)}
                          className="text-[#3794ff] hover:underline truncate font-normal shrink-0 max-w-[150px]"
                          title={`Open ${folderPath}`}
                        >
                          {name}
                        </button>
                        <span className="text-gray-400 text-[12px] truncate flex-1">
                          {parentShort}
                        </span>
                        <button
                          onClick={() => onRemoveRecentFolder(folderPath)}
                          title="Remove from Recently Opened"
                          className="opacity-0 group-hover:opacity-100 text-gray-500 hover:text-gray-200 p-0.5"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </div>
                    )
                  })}
                  {recentFolders.length > 5 && (
                    <button
                      onClick={() => setShowAllRecent(!showAllRecent)}
                      className="text-[#3794ff] hover:underline text-[12.5px] pt-1"
                    >
                      {showAllRecent ? 'Show Less' : 'More...'}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* RIGHT COLUMN: WALKTHROUGHS */}
          <div className="space-y-2.5">
            <h2 className="text-[15px] font-normal text-gray-200">Walkthroughs</h2>
            <div className="space-y-2">
              {visibleWalkthroughs.map((w) => {
                const doneCount = w.steps.filter((s) => completedSteps[s.id]).length
                const pct = Math.round((doneCount / Math.max(1, w.steps.length)) * 100)

                return (
                  <button
                    key={w.id}
                    onClick={() => {
                      setActiveWalkthroughId(w.id)
                      setActiveStepIdx(0)
                    }}
                    className="w-full text-left rounded-[10px] bg-white/[0.03] hover:bg-white/[0.06] border border-white/[0.08] overflow-hidden transition-all duration-150 relative group"
                  >
                    <div className="px-[14px] py-[10px] flex items-start space-x-3">
                      <div className="mt-0.5 shrink-0">{renderWalkthroughIcon(w.icon)}</div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-2">
                          <span className="text-[13px] font-medium text-[#cccccc] truncate">
                            {w.title}
                          </span>
                          {w.badge && (
                            <span className="px-1.5 py-[1px] rounded bg-[#2d2d2d] border border-[#3c3c3c] text-[#cccccc] text-[10px] font-normal shrink-0">
                              {w.badge}
                            </span>
                          )}
                        </div>
                        {w.subtitle && (
                          <p className="text-[12px] text-[#858585] mt-0.5 leading-snug">
                            {w.subtitle}
                          </p>
                        )}
                      </div>
                    </div>
                    {pct > 0 && (
                      <div className="h-[2px] w-full bg-white/[0.04]">
                        <div
                          className="h-full bg-zinc-400/70 transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    )}
                  </button>
                )
              })}

              <button
                onClick={() => setShowAllWalkthroughs(!showAllWalkthroughs)}
                className="text-[#3794ff] hover:underline text-[12.5px] pt-0.5 block"
              >
                {showAllWalkthroughs ? 'Show Less' : 'More...'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Shortcut Legend & Startup Toggle */}
      <div className="pt-5 pb-2 flex flex-col items-center space-y-2.5 shrink-0">
        <div className="flex items-center space-x-4 text-[11px] text-zinc-500">
          <span><kbd className="px-1.5 py-0.5 rounded bg-white/[0.05] border border-white/[0.08] font-mono text-[10px] text-zinc-300">⌘P</kbd> Quick Open</span>
          <span><kbd className="px-1.5 py-0.5 rounded bg-white/[0.05] border border-white/[0.08] font-mono text-[10px] text-zinc-300">⌘⇧P</kbd> Commands</span>
          <button onClick={onOpenAgentsWindow} className="hover:text-zinc-200 transition-colors">
            Focus Assistant
          </button>
        </div>

        <label className="flex items-center space-x-2 text-[11.5px] text-zinc-400 cursor-pointer">
          <input
            type="checkbox"
            checked={showOnStartup}
            onChange={(e) => onToggleShowOnStartup(e.target.checked)}
            className="rounded border-white/20 bg-black/40 accent-zinc-300"
          />
          <span>Show start page on launch</span>
        </label>
      </div>
    </div>
  )
}
