import React from 'react'
import {
  Files,
  Search,
  GitBranch,
  Bug,
  Container,
  Blocks,
  Settings
} from 'lucide-react'
import type { ThemeTokens } from '../services/themes'

export type ActivityTabId = 'files' | 'search' | 'git' | 'debug' | 'docker' | 'extensions'

export interface ActivityBarProps {
  theme: ThemeTokens
  sidebarPosition: 'left' | 'right'
  activeActivity: string
  showLeftSidebar: boolean
  gitModifiedCount: number
  extensionsBadgeCount?: number
  updateBadgeAvailable: boolean
  updateTitle: string
  onSelectActivity: (tab: ActivityTabId) => void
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
  sidebarPosition,
  activeActivity,
  showLeftSidebar,
  gitModifiedCount,
  extensionsBadgeCount = 0,
  updateBadgeAvailable,
  updateTitle,
  onSelectActivity,
  onClickSettings
}) => {
  const indicatorEdgeClass =
    sidebarPosition === 'right' ? 'right-0 rounded-l-[1px]' : 'left-0 rounded-r-[1px]'

  return (
    <aside
      aria-label="Activity Bar"
      className={`w-12 flex flex-col justify-between items-center py-1 shrink-0 select-none z-10 ${
        sidebarPosition === 'right' ? 'border-l' : 'border-r'
      }`}
      style={{ backgroundColor: theme.activityBarBg, borderColor: theme.borderColor }}
    >
      {/* Top Activity Icons */}
      <div className="flex flex-col w-full items-center">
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
              onClick={() => onSelectActivity(id)}
              title={title}
              className={`w-12 h-12 flex items-center justify-center relative transition-colors ${
                isActive ? 'text-white' : 'text-[#858585] hover:text-white'
              }`}
            >
              {isActive && (
                <span
                  className={`absolute top-0 bottom-0 w-[2px] ${indicatorEdgeClass}`}
                  style={{ backgroundColor: theme.accentColor }}
                />
              )}
              <Icon className="w-[22px] h-[22px]" strokeWidth={1.5} />
              {badgeCount > 0 && (
                <span
                  className="absolute bottom-2 right-1.5 min-w-[16px] h-[16px] px-1 flex items-center justify-center rounded-full text-[10px] font-semibold tabular-nums bg-[#0078d4] text-white leading-none"
                >
                  {badgeCount > 99 ? '99+' : badgeCount}
                </span>
              )}
            </button>
          )
        })}
      </div>

      {/* Bottom Settings Icon + Update Badge */}
      <div className="flex flex-col w-full items-center pb-1">
        <button
          onClick={onClickSettings}
          title={updateTitle}
          className="w-12 h-11 flex items-center justify-center text-[#858585] hover:text-white relative transition-colors"
        >
          <Settings className="w-[22px] h-[22px]" strokeWidth={1.5} />
          {updateBadgeAvailable && (
            <span className="absolute bottom-2 right-1.5 min-w-[16px] h-[16px] px-1 flex items-center justify-center rounded-full text-[10px] font-semibold bg-[#0078d4] text-white leading-none">
              1
            </span>
          )}
        </button>
      </div>
    </aside>
  )
}
