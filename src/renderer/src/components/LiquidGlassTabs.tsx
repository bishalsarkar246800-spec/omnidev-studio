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
 * Apple macOS Tahoe / Prime Video Floating Liquid Glass Pill Bar.
 * Uses exact padding-box coordinates (offsetLeft / offsetWidth) so left and right
 * capsule corners stay 100% mathematically concentric with zero border clipping,
 * paired with spring-physics liquid stretch morphing during tab travel.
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
  const prevIdRef = useRef<string>(activeId)
  const morphTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [isMorphing, setIsMorphing] = useState(false)
  const [pill, setPill] = useState<{ left: number; width: number; top: number; height: number; ready: boolean }>({
    left: 0,
    width: 0,
    top: 0,
    height: 0,
    ready: false
  })

  const measure = () => {
    const activeEl = itemRefs.current.get(activeId)
    if (!activeEl) return
    setPill({
      left: activeEl.offsetLeft,
      width: activeEl.offsetWidth,
      top: activeEl.offsetTop,
      height: activeEl.offsetHeight,
      ready: true
    })
  }

  useLayoutEffect(() => {
    if (prevIdRef.current !== activeId) {
      prevIdRef.current = activeId
      setIsMorphing(true)
      if (morphTimerRef.current) clearTimeout(morphTimerRef.current)
      morphTimerRef.current = setTimeout(() => setIsMorphing(false), 260)
    }
    measure()
    const container = containerRef.current
    if (!container || typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(() => measure())
    ro.observe(container)
    return () => {
      ro.disconnect()
    }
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
      className={`liquid-glass-track relative inline-flex items-center p-[4px] rounded-full select-none ${
        fullWidth ? 'w-full' : ''
      } ${className}`}
    >
      {/* Concentric Spring-Sliding Liquid Glass Droplet Pill */}
      <div
        aria-hidden="true"
        className={`liquid-glass-pill pointer-events-none absolute rounded-full ${
          isMorphing ? 'liquid-glass-pill-morphing' : ''
        }`}
        style={{
          top: `${pill.top}px`,
          left: 0,
          height: `${pill.height}px`,
          width: `${pill.width}px`,
          transform: `translate3d(${pill.left}px, 0, 0) ${isMorphing ? 'scaleX(1.045) scaleY(0.965)' : 'scale(1)'}`,
          opacity: pill.ready && pill.width > 0 ? 1 : 0,
          transition: pill.ready
            ? 'transform 420ms cubic-bezier(0.22, 1.15, 0.36, 1), width 380ms cubic-bezier(0.22, 1.12, 0.36, 1), opacity 150ms ease, box-shadow 220ms ease'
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
                ? 'text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]'
                : 'text-[#b4b4ba] hover:text-white/95'
            }`}
          >
            {item.icon && <span className="shrink-0 flex items-center">{item.icon}</span>}
            <span className="truncate">{item.label}</span>
            {typeof item.badge === 'number' && item.badge > 0 && (
              <span
                className={`px-1.5 py-0 rounded-full text-[9.5px] font-mono leading-[15px] ${
                  item.badgeVariant === 'error'
                    ? 'bg-red-500/35 text-red-100'
                    : isActive
                    ? 'bg-white/25 text-white'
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
