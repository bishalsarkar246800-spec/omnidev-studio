import React from 'react'
import { Bell, CheckCircle2, AlertTriangle, Info, Trash2, X, ArrowDownToLine } from 'lucide-react'

export interface AppNotification {
  id: string
  type: 'info' | 'success' | 'warning' | 'update'
  title: string
  message: string
  timestamp: string
}

interface NotificationCenterProps {
  isOpen: boolean
  notifications: AppNotification[]
  onDismiss: (id: string) => void
  onClearAll: () => void
  onClose: () => void
  onCheckForUpdates: () => void
}

export const NotificationCenter: React.FC<NotificationCenterProps> = ({
  isOpen,
  notifications,
  onDismiss,
  onClearAll,
  onClose,
  onCheckForUpdates
}) => {
  if (!isOpen) return null

  return (
    <div
      className="fixed bottom-8 right-2 z-50 w-96 max-w-[92vw] glass-popover overflow-hidden flex flex-col select-none"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Header */}
      <div className="px-3 py-2 border-b border-white/[0.08] flex items-center justify-between">
        <div className="flex items-center space-x-2 text-[11px] font-semibold uppercase tracking-wider text-[#cccccc]">
          <Bell className="w-3.5 h-3.5 text-[#3794ff]" />
          <span>Notifications ({notifications.length})</span>
        </div>
        <div className="flex items-center space-x-1">
          <button
            onClick={onCheckForUpdates}
            title="Check for Updates"
            className="px-2 py-0.5 rounded-[5px] text-[11px] text-[#cccccc] hover:bg-white/[0.1] transition-colors"
          >
            Check Updates
          </button>
          {notifications.length > 0 && (
            <button
              onClick={onClearAll}
              title="Clear All Notifications"
              className="p-1 rounded-[5px] text-[#858585] hover:text-white hover:bg-white/[0.08]"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            onClick={onClose}
            title="Close Notifications"
            className="p-1 rounded-[5px] text-[#858585] hover:text-white hover:bg-white/[0.08]"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Notification List */}
      <div className="max-h-72 overflow-y-auto divide-y divide-white/[0.06]">
        {notifications.length === 0 ? (
          <div className="py-8 text-center text-[12px] text-[#858585]">
            No new notifications
          </div>
        ) : (
          notifications.map((n) => (
            <div key={n.id} className="px-3 py-2.5 flex items-start space-x-2.5 hover:bg-white/[0.04] transition-colors">
              <div className="mt-0.5 shrink-0">
                {n.type === 'success' ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#4ec9b0]" />
                ) : n.type === 'warning' ? (
                  <AlertTriangle className="w-3.5 h-3.5 text-[#cca700]" />
                ) : n.type === 'update' ? (
                  <ArrowDownToLine className="w-3.5 h-3.5 text-[#3794ff]" />
                ) : (
                  <Info className="w-3.5 h-3.5 text-[#3794ff]" />
                )}
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] font-medium text-[#e6e6e6] truncate">{n.title}</span>
                  <span className="text-[10px] text-[#6e7681] shrink-0">{n.timestamp}</span>
                </div>
                <p className="text-[11.5px] text-[#9d9d9d] mt-0.5 leading-snug break-words">{n.message}</p>
              </div>
              <button
                onClick={() => onDismiss(n.id)}
                className="p-0.5 text-[#6e7681] hover:text-white rounded"
                title="Dismiss"
              >
                <X className="w-3 h-3" />
              </button>
            </div>
          ))
        )}
      </div>
    </div>
  )
}
