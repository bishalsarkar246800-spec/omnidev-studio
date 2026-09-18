import React, { useState } from 'react'
import {
  GitBranch,
  RefreshCw,
  XCircle,
  AlertTriangle,
  CheckCheck,
  Radio,
  Sparkles,
  Shield,
  ShieldCheck,
  Cpu,
  Bell,
  Braces
} from 'lucide-react'
import type { ThemeTokens } from '../services/themes'

export interface StatusBarProps {
  theme: ThemeTokens
  gitBranch: string
  gitModifiedCount: number
  isGitSyncing: boolean
  errorCount: number
  warningCount: number
  hasActiveFile: boolean
  cursorPos: { line: number; column: number }
  tabSize: number
  eol: 'LF' | 'CRLF'
  languageDisplay: string
  liveServerUrl: string | null
  liveServerActive: boolean
  autocompleteEnabled: boolean
  sandboxEnabled: boolean
  aiModelLabel: string
  updateStatus: string
  updatePercent: number
  updateLatestVersion?: string
  hasNotifications: boolean
  onClickRemoteIndicator: () => void
  onClickGitBranch: () => void
  onSyncGit: () => void
  onClickProblems: () => void
  onClickCursorPos: () => void
  onToggleIndentation: () => void
  onToggleEol: () => void
  onClickLanguageMode: () => void
  onFormatDocument: () => void
  onToggleLiveServer: () => void
  onToggleAutocomplete: () => void
  onToggleSandbox: () => void
  onClickAiModel: () => void
  onClickNotifications: () => void
}

export const StatusBar: React.FC<StatusBarProps> = ({
  theme,
  gitBranch,
  gitModifiedCount,
  isGitSyncing,
  errorCount,
  warningCount,
  hasActiveFile,
  cursorPos,
  tabSize,
  eol,
  languageDisplay,
  liveServerUrl,
  liveServerActive,
  autocompleteEnabled,
  sandboxEnabled,
  aiModelLabel,
  updateStatus,
  updatePercent,
  updateLatestVersion,
  hasNotifications,
  onClickRemoteIndicator,
  onClickGitBranch,
  onSyncGit,
  onClickProblems,
  onClickCursorPos,
  onToggleIndentation,
  onToggleEol,
  onClickLanguageMode,
  onFormatDocument,
  onToggleLiveServer,
  onToggleAutocomplete,
  onToggleSandbox,
  onClickAiModel,
  onClickNotifications
}) => {
  const [justFormatted, setJustFormatted] = useState(false)

  const handleFormatClick = () => {
    onFormatDocument()
    setJustFormatted(true)
    setTimeout(() => setJustFormatted(false), 1400)
  }

  const livePort = liveServerUrl ? liveServerUrl.split(':').pop()?.replace(/\/.*$/, '') : null

  return (
    <footer
      aria-label="Status Bar"
      className="h-[22px] border-t flex items-center justify-between text-[12px] leading-none select-none shrink-0 text-[#cccccc] tabular-nums overflow-hidden"
      style={{ backgroundColor: theme.statusBarBg, borderColor: theme.borderColor }}
    >
      {/* LEFT SIDE */}
      <div className="flex items-center h-full min-w-0">
        {/* Remote / Workspace Indicator Pill */}
        <button
          onClick={onClickRemoteIndicator}
          className="h-full px-2.5 flex items-center space-x-1.5 bg-[#0078d4] hover:bg-[#1084d8] text-white font-medium transition-colors shrink-0"
          title="OmniDev Workspace — Open Start Page"
        >
          <span className="font-mono text-[11px] tracking-tighter font-semibold">&gt;&lt;</span>
          <span>OmniDev</span>
        </button>

        {/* Git Branch + Sync */}
        <div className="flex items-center h-full">
          <button
            onClick={onClickGitBranch}
            className="h-full px-2 flex items-center space-x-1 text-[#cccccc] hover:bg-white/[0.1] hover:text-white transition-colors"
            title="Checkout Branch / Open Source Control"
          >
            <GitBranch className="w-3.5 h-3.5 shrink-0" strokeWidth={1.6} />
            <span className="max-w-[110px] truncate">{gitBranch || 'main'}</span>
            {gitModifiedCount > 0 && (
              <span className="text-[#858585]">*{gitModifiedCount}</span>
            )}
          </button>
          <button
            onClick={onSyncGit}
            className="h-full px-1.5 flex items-center text-[#cccccc] hover:bg-white/[0.1] hover:text-white transition-colors"
            title="Synchronize Changes"
          >
            <RefreshCw
              className={`w-3 h-3 ${isGitSyncing ? 'animate-spin text-[#3794ff]' : ''}`}
              strokeWidth={1.6}
            />
          </button>
        </div>

        {/* Diagnostics Counter (Errors & Warnings) */}
        <button
          onClick={onClickProblems}
          className="h-full px-2 flex items-center space-x-2 text-[#cccccc] hover:bg-white/[0.1] hover:text-white transition-colors"
          title="Show Problems (⇧⌘M)"
        >
          <span className={`flex items-center space-x-1 ${errorCount > 0 ? 'text-[#f14c4c]' : ''}`}>
            <XCircle className="w-3.5 h-3.5" strokeWidth={1.6} />
            <span>{errorCount}</span>
          </span>
          <span className={`flex items-center space-x-1 ${warningCount > 0 ? 'text-[#cca700]' : ''}`}>
            <AlertTriangle className="w-3.5 h-3.5" strokeWidth={1.6} />
            <span>{warningCount}</span>
          </span>
        </button>
      </div>

      {/* RIGHT SIDE (Clickable & Stateful Items) */}
      <div className="flex items-center h-full pr-1 overflow-x-auto no-scrollbar">
        {/* Cursor Position */}
        <button
          onClick={onClickCursorPos}
          className="h-full px-2 flex items-center text-[#cccccc] hover:bg-white/[0.1] hover:text-white transition-colors shrink-0"
          title="Go to Line/Column (⌃G)"
        >
          Ln {hasActiveFile ? cursorPos.line : 1}, Col {hasActiveFile ? cursorPos.column : 1}
        </button>

        {/* Indentation (click to toggle 2 <-> 4) */}
        <button
          onClick={onToggleIndentation}
          className="hidden md:flex h-full px-2 items-center text-[#cccccc] hover:bg-white/[0.1] hover:text-white transition-colors shrink-0"
          title="Click to toggle indentation (Spaces: 2 / Spaces: 4)"
        >
          Spaces: {tabSize}
        </button>

        {/* Encoding */}
        <button
          onClick={onClickLanguageMode}
          className="hidden lg:flex h-full px-2 items-center text-[#cccccc] hover:bg-white/[0.1] hover:text-white transition-colors shrink-0"
          title="Select Encoding"
        >
          UTF-8
        </button>

        {/* End of Line */}
        <button
          onClick={onToggleEol}
          className="hidden lg:flex h-full px-2 items-center text-[#cccccc] hover:bg-white/[0.1] hover:text-white transition-colors shrink-0"
          title="Select End of Line Sequence (LF / CRLF)"
        >
          {eol}
        </button>

        {/* Language Mode */}
        <button
          onClick={onClickLanguageMode}
          className="h-full px-2 flex items-center space-x-1 text-[#cccccc] hover:bg-white/[0.1] hover:text-white transition-colors shrink-0"
          title="Select Language Mode"
        >
          <Braces className="w-3 h-3 text-[#858585]" strokeWidth={1.7} />
          <span>{hasActiveFile ? languageDisplay : 'Plain Text'}</span>
        </button>

        {/* Formatter Status (Prettier) */}
        <button
          onClick={handleFormatClick}
          className={`hidden sm:flex h-full px-2 items-center space-x-1 hover:bg-white/[0.1] transition-colors shrink-0 ${
            justFormatted ? 'text-[#4ec9b0]' : 'text-[#cccccc] hover:text-white'
          }`}
          title="Format Active Document with Prettier"
        >
          <CheckCheck className="w-3.5 h-3.5" strokeWidth={1.7} />
          <span>{justFormatted ? 'Formatted' : 'Prettier'}</span>
        </button>

        {/* Live Server Toggle */}
        <button
          onClick={onToggleLiveServer}
          className={`h-full px-2 flex items-center space-x-1 hover:bg-white/[0.1] transition-colors shrink-0 ${
            liveServerActive || liveServerUrl
              ? 'text-[#4ec9b0]'
              : 'text-[#cccccc] hover:text-white'
          }`}
          title={
            liveServerUrl
              ? `Live Server active at ${liveServerUrl} — Click to toggle Live Preview`
              : 'Click to toggle Live Preview Server'
          }
        >
          <Radio
            className={`w-3.5 h-3.5 ${liveServerActive || liveServerUrl ? 'animate-pulse' : ''}`}
            strokeWidth={1.6}
          />
          <span>{livePort ? `Port: ${livePort}` : liveServerActive ? 'Live' : 'Go Live'}</span>
        </button>

        {/* AI Autocomplete Toggle */}
        <button
          onClick={onToggleAutocomplete}
          className={`hidden xl:flex h-full px-2 items-center space-x-1 hover:bg-white/[0.1] transition-colors shrink-0 ${
            autocompleteEnabled ? 'text-[#cccccc] hover:text-white' : 'text-[#858585] line-through'
          }`}
          title={
            autocompleteEnabled
              ? 'AI Autocomplete: On (Click to disable inline suggestions)'
              : 'AI Autocomplete: Off (Click to enable inline suggestions)'
          }
        >
          <Sparkles
            className={`w-3 h-3 ${autocompleteEnabled ? 'text-[#3794ff]' : 'text-[#858585]'}`}
            strokeWidth={1.7}
          />
          <span>Autocomplete</span>
        </button>

        {/* Sandbox Indicator */}
        <button
          onClick={onToggleSandbox}
          className={`hidden xl:flex h-full px-2 items-center space-x-1 hover:bg-white/[0.1] transition-colors shrink-0 ${
            sandboxEnabled ? 'text-[#4ec9b0]' : 'text-[#cccccc] hover:text-white'
          }`}
          title="Toggle Docker / Execution Sandbox Mode"
        >
          {sandboxEnabled ? (
            <ShieldCheck className="w-3.5 h-3.5 text-[#4ec9b0]" strokeWidth={1.6} />
          ) : (
            <Shield className="w-3.5 h-3.5 text-[#858585]" strokeWidth={1.6} />
          )}
          <span>Sandbox: {sandboxEnabled ? 'On' : 'Off'}</span>
        </button>

        {/* Active AI Model / Quota Pill (or Update status when active) */}
        <button
          onClick={onClickAiModel}
          className={`hidden sm:flex h-full px-2 items-center space-x-1 hover:bg-white/[0.1] transition-colors shrink-0 ${
            updateStatus === 'available' || updateStatus === 'ready'
              ? 'text-[#3794ff]'
              : 'text-[#cccccc] hover:text-white'
          }`}
          title="AI Engine & Quota Status — Click to open AI Assistant"
        >
          <Cpu className="w-3.5 h-3.5 text-[#3794ff]" strokeWidth={1.6} />
          <span>
            {updateStatus === 'downloading'
              ? `Updating ${updatePercent}%`
              : updateStatus === 'ready'
              ? `Restart v${updateLatestVersion}`
              : aiModelLabel}
          </span>
        </button>

        {/* Notification Bell */}
        <button
          onClick={onClickNotifications}
          className="h-full px-2 flex items-center justify-center relative text-[#cccccc] hover:bg-white/[0.1] hover:text-white transition-colors shrink-0"
          title="Notifications & Updates"
        >
          <Bell className="w-3.5 h-3.5" strokeWidth={1.6} />
          {hasNotifications && (
            <span className="absolute top-1 right-1.5 w-1.5 h-1.5 rounded-full bg-[#3794ff]" />
          )}
        </button>
      </div>
    </footer>
  )
}
