import React, { useLayoutEffect, useRef, useState } from 'react'

export interface LiquidGlassTabItem<T extends string = string> {
  id: T
  label: string
  title?: string
  icon?: React.ReactNode
  badge?: number
  badgeVariant?: 'default' | 'error'
}

interface LiquidGlassTabsProps<T extends string = string> {
  items: LiquidGlassTabItem<T>[]
  activeId: T
  onSelect: (id: T) => void
  size?: 'xs' | 'sm' | 'md'
  fullWidth?: boolean
  className?: string
}

/**
 * Apple macOS Liquid Glass Sliding Pill Tab Bar.
 * Measures the active tab's exact DOM geometry and glides a frosted specular
 * glass capsule smoothly left-to-right with spring-physics easing.
 */
export function LiquidGlassTabs<T extends string = string>({
  items,
  activeId,
  onSelect,
  size = 'sm',
  fullWidth = false,
  className = ''
}: LiquidGlassTabsProps<T>): React.ReactElement {
  const containerRef = useRef<HTMLDivElement>(null)
  const itemRefs = useRef<Map<string, HTMLButtonElement>>(new Map())
  const [pill, setPill] = useState<{ left: number; width: number; ready: boolean }>({
    left: 0,
    width: 0,
    ready: false
  })

  const measure = () => {
    const container = containerRef.current
    const activeEl = itemRefs.current.get(activeId)
    if (!container || !activeEl) return
    const containerRect = container.getBoundingClientRect()
    const activeRect = activeEl.getBoundingClientRect()
    setPill({
      left: activeRect.left - containerRect.left,
      width: activeRect.width,
      ready: true
    })
  }

  useLayoutEffect(() => {
    measure()
    const container = containerRef.current
    if (!container || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(() => measure())
    ro.observe(container)
    return () => ro.disconnect()
  }, [activeId, items.length])

  const sizeClasses =
    size === 'xs'
      ? 'h-[24px] px-2.5 text-[10.5px]'
      : size === 'md'
      ? 'h-[30px] px-3.5 text-[12px]'
      : 'h-[26px] px-3 text-[11.5px]'

  return (
    <div
      ref={containerRef}
      role="tablist"
      className={`liquid-glass-track relative inline-flex items-center p-[3px] rounded-full select-none ${
        fullWidth ? 'w-full' : ''
      } ${className}`}
    >
      {/* Spring-Sliding Liquid Glass Capsule Indicator */}
      <div
        aria-hidden="true"
        className="liquid-glass-pill pointer-events-none absolute top-[3px] bottom-[3px] rounded-full"
        style={{
          transform: `translate3d(${pill.left}px, 0, 0)`,
          width: `${pill.width}px`,
          opacity: pill.ready && pill.width > 0 ? 1 : 0,
          transition: pill.ready
            ? 'transform 360ms cubic-bezier(0.22, 1, 0.36, 1), width 320ms cubic-bezier(0.22, 1, 0.36, 1), opacity 150ms ease'
            : 'none'
        }}
      />

      {items.map((item) => {
        const isActive = item.id === activeId
        return (
          <button
            key={item.id}
            ref={(el) => {
              if (el) itemRefs.current.set(item.id, el)
              else itemRefs.current.delete(item.id)
            }}
            role="tab"
            aria-selected={isActive}
            onClick={() => onSelect(item.id)}
            title={item.title || item.label}
            className={`relative z-10 inline-flex items-center justify-center space-x-1.5 rounded-full font-medium tracking-[-0.01em] transition-colors duration-200 ${sizeClasses} ${
              fullWidth ? 'flex-1 min-w-0' : 'shrink-0'
            } ${
              isActive
                ? 'text-white'
                : 'text-[#aeaeb2] hover:text-white/90'
            }`}
          >
            {item.icon && <span className="shrink-0 flex items-center">{item.icon}</span>}
            <span className="truncate">{item.label}</span>
            {typeof item.badge === 'number' && item.badge > 0 && (
              <span
                className={`px-1.5 py-0 rounded-full text-[9.5px] font-mono leading-[15px] ${
                  item.badgeVariant === 'error'
                    ? 'bg-red-500/30 text-red-200'
                    : isActive
                    ? 'bg-white/20 text-white'
                    : 'bg-white/[0.1] text-zinc-300'
                }`}
              >
                {item.badge > 99 ? '99+' : item.badge}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}
