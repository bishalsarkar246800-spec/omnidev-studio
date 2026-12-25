import React, { useState, useEffect, useLayoutEffect, useRef } from 'react'
import {
  Files,
  Search,
  GitBranch,
  Bug,
  Container,
  Blocks,
  Sparkles,
  Settings,
  PanelLeft,
  PanelRight,
  PanelTop,
  UserCircle2
} from 'lucide-react'
import type { ThemeTokens } from '../services/themes'

export type ActivityTabId = 'files' | 'search' | 'git' | 'debug' | 'docker' | 'extensions'
export type ActivityBarLocation = 'left' | 'right' | 'top'

export interface ActivityBarProps {
  theme: ThemeTokens
  location: ActivityBarLocation
  activeActivity: string
  showLeftSidebar: boolean
  aiAgentsActive?: boolean
  gitModifiedCount: number
  extensionsBadgeCount?: number
  updateBadgeAvailable: boolean
  updateTitle: string
  onSelectActivity: (tab: ActivityTabId) => void
  onToggleAiAgents?: () => void
  onChangeLocation: (next: ActivityBarLocation) => void
  onClickAccounts?: () => void
  onClickSettings: () => void
}

const ACTIVITY_ITEMS: Array<{
  id: ActivityTabId
  title: string
  Icon: React.ComponentType<{ className?: string; strokeWidth?: number }>
}> = [
  { id: 'files', title: 'Explorer (⇧⌘E)', Icon: Files },
  { id: 'search', title: 'Search (⇧⌘F)', Icon: Search },
  { id: 'git', title: 'Source Control / GitLens (⌃⇧G)', Icon: GitBranch },
  { id: 'debug', title: 'Run and Debug (⇧⌘D)', Icon: Bug },
  { id: 'docker', title: 'Containers / Docker', Icon: Container },
  { id: 'extensions', title: 'Extensions (⇧⌘X)', Icon: Blocks }
]

export const ActivityBar: React.FC<ActivityBarProps> = ({
  theme,
  location,
  activeActivity,
  showLeftSidebar,
  aiAgentsActive = false,
  gitModifiedCount,
  extensionsBadgeCount = 0,
  updateBadgeAvailable,
  updateTitle,
  onSelectActivity,
  onToggleAiAgents,
  onChangeLocation,
  onClickAccounts,
  onClickSettings
}) => {
  const [ctxMenu, setCtxMenu] = useState<{ x: number; y: number } | null>(null)
  const navContainerRef = useRef<HTMLDivElement>(null)
  const navItemRefs = useRef<Map<string, HTMLButtonElement>>(new Map())
  const [glassIndicator, setGlassIndicator] = useState<{
    x: number
    y: number
    w: number
    h: number
    visible: boolean
  }>({ x: 0, y: 0, w: 0, h: 0, visible: false })
  const isTop = location === 'top'
  const isGlassTheme = theme.id === 'vscode-dark-modern'
  const isMac =
    (window.electronAPI?.platform ||
      (typeof navigator !== 'undefined' && navigator.platform.toLowerCase().includes('mac') ? 'darwin' : 'win32')) ===
    'darwin'
  const activeAccent = isMac && isGlassTheme ? '#0A84FF' : theme.accentColor

  useLayoutEffect(() => {
    const container = navContainerRef.current
    const activeBtn = showLeftSidebar ? navItemRefs.current.get(activeActivity) : undefined
    if (!isMac || !container || !activeBtn) {
      setGlassIndicator((prev) => ({ ...prev, visible: false }))
      return
    }
    const cRect = container.getBoundingClientRect()
    const bRect = activeBtn.getBoundingClientRect()
    const padX = isTop ? 3 : 5
    const padY = isTop ? 1 : 5
    setGlassIndicator({
      x: bRect.left - cRect.left + padX,
      y: bRect.top - cRect.top + padY,
      w: bRect.width - padX * 2,
      h: bRect.height - padY * 2,
      visible: true
    })
  }, [activeActivity, showLeftSidebar, location, isMac, isTop])

  useEffect(() => {
    if (!ctxMenu) return
    const close = () => setCtxMenu(null)
    window.addEventListener('click', close)
    return () => window.removeEventListener('click', close)
  }, [ctxMenu])

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault()
    setCtxMenu({ x: Math.min(e.clientX, window.innerWidth - 210), y: Math.min(e.clientY, window.innerHeight - 150) })
  }

  const cycleLocation = () => {
    const order: ActivityBarLocation[] = ['right', 'left', 'top']
    const next = order[(order.indexOf(location) + 1) % order.length]
    onChangeLocation(next)
  }

  const iconClass = isTop ? 'w-[20px] h-[20px]' : 'w-[25px] h-[25px]'

  return (
    <>
      <aside
        aria-label="Activity Bar"
        onContextMenu={handleContextMenu}
        className={`${isGlassTheme ? 'glass-chrome' : ''} ${isMac ? 'mac-dim-on-blur' : ''} shrink-0 select-none z-20 flex justify-between items-center ${
          isTop
            ? 'h-[36px] w-full flex-row px-2 border-b'
            : `w-12 flex-col py-1.5 ${location === 'right' ? 'border-l' : 'border-r'}`
        }`}
        style={{
          backgroundColor: isGlassTheme ? undefined : theme.activityBarBg,
          borderColor: isGlassTheme ? 'rgba(255, 255, 255, 0.08)' : theme.borderColor
        }}
      >
        {/* Primary Activity Icons with Spring-Sliding Liquid Glass Capsule on macOS */}
        <div
          ref={navContainerRef}
          className={`relative ${
            isTop
              ? 'flex flex-row items-center space-x-1 h-full'
              : 'flex flex-col w-full items-center space-y-0.5'
          }`}
        >
          {isMac && glassIndicator.visible && (
            <div
              aria-hidden="true"
              className="liquid-glass-pill pointer-events-none absolute top-0 left-0 rounded-[11px]"
              style={{
                transform: `translate3d(${glassIndicator.x}px, ${glassIndicator.y}px, 0)`,
                width: `${glassIndicator.w}px`,
                height: `${glassIndicator.h}px`,
                transition:
                  'transform 360ms cubic-bezier(0.22, 1, 0.36, 1), width 300ms cubic-bezier(0.22, 1, 0.36, 1), height 300ms cubic-bezier(0.22, 1, 0.36, 1)'
              }}
            />
          )}

          {ACTIVITY_ITEMS.map(({ id, title, Icon }) => {
            const isActive = activeActivity === id && showLeftSidebar
            const badgeCount =
              id === 'git'
                ? gitModifiedCount
                : id === 'extensions'
                ? extensionsBadgeCount
                : 0

            return (
              <button
                key={id}
                ref={(el) => {
                  if (el) navItemRefs.current.set(id, el)
                  else navItemRefs.current.delete(id)
                }}
                onClick={() => onSelectActivity(id)}
                title={`${title} (Right-click to move bar)`}
                className={`relative z-10 flex items-center justify-center transition-colors duration-200 ${
                  isTop ? 'w-[36px] h-[30px]' : 'w-12 h-12'
                } ${isActive ? 'text-white' : 'text-[#8e8e93] hover:text-white'}`}
              >
                {/* VS Code Edge Bar (Windows only — macOS uses the Liquid Glass sliding capsule) */}
                {isActive && !isMac && (
                  <span
                    className={`absolute rounded-full ${
                      isTop
                        ? 'bottom-0 left-2 right-2 h-[3px]'
                        : location === 'right'
                        ? 'right-0 top-2.5 bottom-2.5 w-[3px]'
                        : 'left-0 top-2.5 bottom-2.5 w-[3px]'
                    }`}
                    style={{ backgroundColor: activeAccent }}
                  />
                )}

                {/* Hover / Active Surface */}
                <span
                  className={`flex items-center justify-center ${
                    isMac ? 'rounded-[11px]' : 'rounded-[7px]'
                  } transition-all duration-150 ${
                    isTop ? 'w-[30px] h-[28px]' : 'w-[38px] h-[38px]'
                  } ${
                    isActive
                      ? isMac
                        ? 'bg-transparent'
                        : 'bg-white/[0.11]'
                      : 'hover:bg-white/[0.07]'
                  }`}
                >
                  <Icon className={iconClass} strokeWidth={1.75} />
                </span>

                {badgeCount > 0 && (
                  <span
                    className={`absolute bottom-1 right-1 min-w-[16px] h-[16px] px-1 flex items-center justify-center rounded-full text-[10px] font-semibold tabular-nums ${
                      isMac ? 'bg-[#0A84FF]' : 'bg-[#0078d4]'
                    } text-white leading-none shadow-sm`}
                  >
                    {badgeCount > 99 ? '99+' : badgeCount}
                  </span>
                )}
              </button>
            )
          })}

          {/* AI Agents Toggle Icon */}
          {onToggleAiAgents && (
            <button
              onClick={onToggleAiAgents}
              title="AI Agents & Assistant (⌥⌘B)"
              className={`relative flex items-center justify-center transition-all duration-150 ${
                isTop ? 'w-[36px] h-[30px]' : 'w-12 h-12'
              } ${aiAgentsActive ? 'text-white' : 'text-[#868686] hover:text-white'}`}
            >
              {aiAgentsActive && (
                <span
                  className={`absolute rounded-full ${
                    isTop
                      ? 'bottom-0 left-2 right-2 h-[3px]'
                      : location === 'right'
                      ? 'right-0 top-2.5 bottom-2.5 w-[3px]'
                      : 'left-0 top-2.5 bottom-2.5 w-[3px]'
                  }`}
                  style={{ backgroundColor: theme.accentColor }}
                />
              )}
              <span
                className={`flex items-center justify-center rounded-[8px] transition-colors duration-150 ${
                  isTop ? 'w-[30px] h-[28px]' : 'w-[38px] h-[38px]'
                } ${aiAgentsActive ? 'bg-white/[0.11]' : 'hover:bg-white/[0.08]'}`}
              >
                <Sparkles className={iconClass} strokeWidth={1.75} />
              </span>
            </button>
          )}
        </div>

        {/* Bottom / Trailing Controls: Position Switcher + Settings */}
        <div
          className={
            isTop
              ? 'flex flex-row items-center space-x-1 h-full'
              : 'flex flex-col w-full items-center space-y-0.5 pb-1'
          }
        >
          <button
            onClick={cycleLocation}
            title={`Activity Bar Position: ${location.toUpperCase()} — Click to cycle (Left / Right / Top)`}
            className={`flex items-center justify-center text-[#868686] hover:text-white transition-colors duration-150 ${
              isTop ? 'w-[30px] h-[28px]' : 'w-[38px] h-[34px]'
            } rounded-[8px] hover:bg-white/[0.08]`}
          >
            {location === 'left' ? (
              <PanelLeft className="w-[17px] h-[17px]" strokeWidth={1.75} />
            ) : location === 'right' ? (
              <PanelRight className="w-[17px] h-[17px]" strokeWidth={1.75} />
            ) : (
              <PanelTop className="w-[17px] h-[17px]" strokeWidth={1.75} />
            )}
          </button>

          {onClickAccounts && (
            <button
              onClick={onClickAccounts}
              title="Accounts & AI API Keys"
              className={`relative flex items-center justify-center text-[#868686] hover:text-white transition-colors duration-150 ${
                isTop ? 'w-[36px] h-[30px]' : 'w-12 h-11'
              }`}
            >
              <span
                className={`flex items-center justify-center rounded-[8px] hover:bg-white/[0.08] transition-colors duration-150 ${
                  isTop ? 'w-[30px] h-[28px]' : 'w-[38px] h-[38px]'
                }`}
              >
                <UserCircle2 className={iconClass} strokeWidth={1.75} />
              </span>
            </button>
          )}

          <button
            onClick={onClickSettings}
            title={updateTitle}
            className={`relative flex items-center justify-center text-[#868686] hover:text-white transition-colors duration-150 ${
              isTop ? 'w-[36px] h-[30px]' : 'w-12 h-12'
            }`}
          >
            <span
              className={`flex items-center justify-center rounded-[8px] hover:bg-white/[0.08] transition-colors duration-150 ${
                isTop ? 'w-[30px] h-[28px]' : 'w-[38px] h-[38px]'
              }`}
            >
              <Settings className={iconClass} strokeWidth={1.75} />
            </span>
            {updateBadgeAvailable && (
              <span className="absolute bottom-1.5 right-1.5 min-w-[16px] h-[16px] px-1 flex items-center justify-center rounded-full text-[10px] font-semibold bg-[#0078d4] text-white leading-none shadow-sm">
                1
              </span>
            )}
          </button>
        </div>
      </aside>

      {/* Right-Click Context Menu for Activity Bar Location */}
      {ctxMenu && (
        <div
          className="fixed z-50 w-52 py-1.5 text-[12px] text-[#cccccc] glass-popover"
          style={{ left: ctxMenu.x, top: ctxMenu.y }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="px-3 py-1 text-[10px] uppercase tracking-wider text-[#858585] font-semibold">
            Activity Bar Position
          </div>
          {(
            [
              { id: 'left', label: 'Move to Left', Icon: PanelLeft },
              { id: 'right', label: 'Move to Right', Icon: PanelRight },
              { id: 'top', label: 'Move to Top', Icon: PanelTop }
            ] as const
          ).map(({ id, label, Icon }) => (
            <button
              key={id}
              onClick={() => {
                onChangeLocation(id)
                setCtxMenu(null)
              }}
              className="w-full px-3 py-1.5 flex items-center justify-between hover:bg-[#0078d4] hover:text-white transition-colors rounded-[5px] mx-0.5"
              style={{ width: 'calc(100% - 4px)' }}
            >
              <span className="flex items-center space-x-2">
                <Icon className="w-3.5 h-3.5" strokeWidth={1.6} />
                <span>{label}</span>
              </span>
              {location === id && <span className="text-[11px] font-bold">✓</span>}
            </button>
          ))}
        </div>
      )}
    </>
  )
}
