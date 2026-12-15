import React, { useState, useEffect } from 'react'
import {
  BadgeCheck,
  Star,
  Download,
  Settings,
  Check,
  Trash2,
  Compass,
  Package,
  Clock,
  ExternalLink,
  Tag,
  ShieldCheck,
  Terminal,
  Sliders,
  Code2,
  Keyboard,
  Palette,
  Layers
} from 'lucide-react'
import type { VSCodeExtensionItem } from '../types/extensions'

function formatCount(n?: number): string {
  if (!n) return ''
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `${Math.round(n / 1_000)}K`
  return `${n}`
}

function renderStars(rating: number) {
  const full = Math.round(rating)
  return (
    <span className="inline-flex items-center space-x-0.5 text-amber-400" title={`${rating.toFixed(1)} / 5`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          className={`w-3 h-3 ${i <= full ? 'fill-amber-400 text-amber-400' : 'text-zinc-600'}`}
        />
      ))}
    </span>
  )
}

function renderMarkdownBlocks(markdown: string): React.ReactNode {
  const lines = markdown.split(/\r?\n/)
  const blocks: React.ReactNode[] = []
  let inCodeBlock = false
  let codeLines: string[] = []
  let listItems: string[] = []

  const flushList = (keyBase: number) => {
    if (listItems.length > 0) {
      blocks.push(
        <ul key={`ul-${keyBase}`} className="list-disc pl-5 space-y-1 text-[13px] text-zinc-300 my-2">
          {listItems.map((item, idx) => (
            <li key={idx} className="leading-relaxed">
              {renderInline(item)}
            </li>
          ))}
        </ul>
      )
      listItems = []
    }
  }

  const renderInline = (text: string): React.ReactNode => {
    // Render inline markdown images if absolute HTTPS URL
    const imgMatch = text.match(/!\[([^\]]*)\]\((https?:\/\/[^)\s]+)\)/)
    if (imgMatch && text.trim() === imgMatch[0]) {
      return (
        <img
          src={imgMatch[2]}
          alt={imgMatch[1] || 'Extension screenshot'}
          className="max-w-full rounded-lg border border-white/[0.08] my-2.5 max-h-[380px] object-contain"
        />
      )
    }
    const htmlImg = text.match(/<img[^>]+src=["'](https?:\/\/[^"']+)["'][^>]*>/i)
    if (htmlImg && text.trim().startsWith('<img')) {
      return (
        <img
          src={htmlImg[1]}
          alt="Extension media"
          className="max-w-full rounded-lg border border-white/[0.08] my-2.5 max-h-[380px] object-contain"
        />
      )
    }

    const cleaned = text
      .replace(/\[!\[[^\]]*\]\([^)]*\)\]\([^)]*\)/g, '')
      .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
      .replace(/<[^>]+>/g, '')
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1')
      .trim()
    if (!cleaned) return null
    const parts = cleaned.split(/(`[^`]+`|\*\*[^*]+\*\*)/g)
    return parts.map((part, idx) => {
      if (part.startsWith('`') && part.endsWith('`')) {
        return (
          <code
            key={idx}
            className="px-1.5 py-0.5 rounded bg-white/[0.08] text-sky-300 font-mono text-[11.5px]"
          >
            {part.slice(1, -1)}
          </code>
        )
      }
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={idx} className="font-semibold text-zinc-100">
            {part.slice(2, -2)}
          </strong>
        )
      }
      return <React.Fragment key={idx}>{part}</React.Fragment>
    })
  }

  for (let i = 0; i < lines.length; i++) {
    const raw = lines[i]
    if (raw.trim().startsWith('```')) {
      flushList(i)
      if (inCodeBlock) {
        blocks.push(
          <pre
            key={`code-${i}`}
            className="my-3 p-3 rounded-lg bg-[#141414] border border-white/[0.08] overflow-x-auto font-mono text-[11.5px] text-zinc-200 leading-relaxed"
          >
            {codeLines.join('\n')}
          </pre>
        )
        codeLines = []
        inCodeBlock = false
      } else {
        inCodeBlock = true
      }
      continue
    }

    if (inCodeBlock) {
      codeLines.push(raw)
      continue
    }

    const trimmed = raw.trim()
    if (!trimmed) {
      flushList(i)
      continue
    }

    if (trimmed.startsWith('### ')) {
      flushList(i)
      blocks.push(
        <h3 key={`h3-${i}`} className="text-[14px] font-semibold text-zinc-100 mt-4 mb-1.5">
          {renderInline(trimmed.slice(4))}
        </h3>
      )
    } else if (trimmed.startsWith('## ')) {
      flushList(i)
      blocks.push(
        <h2
          key={`h2-${i}`}
          className="text-[16px] font-semibold text-white mt-5 mb-2 pb-1 border-b border-white/[0.08]"
        >
          {renderInline(trimmed.slice(3))}
        </h2>
      )
    } else if (trimmed.startsWith('# ')) {
      flushList(i)
      blocks.push(
        <h1
          key={`h1-${i}`}
          className="text-[19px] font-semibold text-white mt-2 mb-3 pb-1.5 border-b border-white/[0.1]"
        >
          {renderInline(trimmed.slice(2))}
        </h1>
      )
    } else if (/^[-*+]\s+/.test(trimmed)) {
      listItems.push(trimmed.replace(/^[-*+]\s+/, ''))
    } else if (/^---+$/.test(trimmed)) {
      flushList(i)
      blocks.push(<hr key={`hr-${i}`} className="my-4 border-white/[0.08]" />)
    } else {
      flushList(i)
      const content = renderInline(trimmed)
      if (content) {
        blocks.push(
          <div key={`p-${i}`} className="text-[13px] text-zinc-300 leading-relaxed my-1.5">
            {content}
          </div>
        )
      }
    }
  }
  flushList(lines.length)
  return blocks
}

function buildFallbackReadme(ext: VSCodeExtensionItem): string {
  const cats = (ext.categories || ['General']).join(', ')
  return [
    `# ${ext.name}`,
    '',
    ext.description || `${ext.name} extension by ${ext.publisher} for OmniDev Studio.`,
    '',
    '## Key Features',
    `- Full integration with **OmniDev Studio** Monaco editor, Command Palette (\`Cmd+P\`), and workspace tools.`,
    `- Published by **${ext.publisher}** (\`${ext.id}\`) — Version \`v${ext.version}\`.`,
    `- Categories: **${cats}**.`,
    '',
    '## Quick Start',
    '1. Click **Install** above to activate this extension in OmniDev Studio.',
    '2. Open any supported project folder from **Explorer** or via `Cmd+P` Quick Open.',
    '3. Configure extension preferences anytime from **Settings (`Cmd+,`)**.'
  ].join('\n')
}

type LiveExtensionDetails = {
  iconUrl?: string | null
  readme?: string
  changelog?: string
  license?: string
  repository?: string
  homepage?: string
  bugs?: string
  lastUpdated?: string
  downloadCount?: number
  rating?: number
  reviewCount?: number
  categories?: string[]
  tags?: string[]
  contributions?: {
    commands: { command: string; title: string; category?: string }[]
    settings: { key: string; type?: string; default?: string; description?: string }[]
    languages: { id: string; extensions: string[] }[]
    keybindings: { command: string; key?: string; mac?: string }[]
    themes: { label: string; uiTheme?: string }[]
  }
  extensionDependencies?: string[]
  extensionPack?: string[]
  vscodeEngine?: string
}

export const ExtensionDetailView: React.FC<{
  extension: VSCodeExtensionItem
  onInstall: (ext: VSCodeExtensionItem) => void
  onToggleEnable: (id: string, enabled: boolean) => void
  onUninstall: (id: string) => void
  onOpenWalkthrough?: (walkthroughId: string) => void
  onApplyTheme?: (extId: string) => void
}> = ({
  extension,
  onInstall,
  onToggleEnable,
  onUninstall,
  onOpenWalkthrough,
  onApplyTheme
}) => {
  const [activeTab, setActiveTab] = useState<'details' | 'features' | 'changelog' | 'dependencies' | 'runtime'>('details')
  const [loadingDetails, setLoadingDetails] = useState(false)
  const [imgFailed, setImgFailed] = useState(false)
  const [autoUpdate, setAutoUpdate] = useState(true)
  const [liveMeta, setLiveMeta] = useState<LiveExtensionDetails | null>(null)

  useEffect(() => {
    let cancelled = false
    setImgFailed(false)
    setLiveMeta(null)
    setActiveTab('details')

    if (!window.electronAPI?.extensionsGetDetails) return
    setLoadingDetails(true)
    window.electronAPI
      .extensionsGetDetails(extension.id)
      .then((res) => {
        if (!cancelled && res?.ok) {
          setLiveMeta(res)
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadingDetails(false)
      })

    return () => {
      cancelled = true
    }
  }, [extension.id])

  const isTheme =
    extension.categories?.includes('Themes') ||
    extension.id.includes('theme') ||
    extension.id.includes('jellyfish') ||
    extension.id.includes('tokyo-night')

  const displayIcon = liveMeta?.iconUrl || extension.iconUrl
  const displayDownloads = liveMeta?.downloadCount || extension.downloadCount
  const displayRating = liveMeta?.rating || extension.rating
  const displayCategories =
    liveMeta?.categories && liveMeta.categories.length > 0
      ? liveMeta.categories
      : extension.categories || ['Other']
  const displayReadme = liveMeta?.readme?.trim() || extension.readme?.trim() || buildFallbackReadme(extension)
  const displayChangelog = liveMeta?.changelog?.trim() || ''
  const contribs = liveMeta?.contributions
  const deps = [...(liveMeta?.extensionPack || []), ...(liveMeta?.extensionDependencies || [])]

  return (
    <div className="h-full w-full flex flex-col overflow-hidden text-zinc-200 select-text bg-[#1f1f1f]">
      {/* VS Code 3-segment sweeping blue progress bar while fetching extension README & manifest */}
      {loadingDetails && (
        <div className="vscode-progress-track shrink-0">
          <div className="vscode-progress-bit" />
          <div className="vscode-progress-bit vscode-progress-bit-2" />
          <div className="vscode-progress-bit vscode-progress-bit-3" />
        </div>
      )}

      <div className="flex-1 overflow-y-auto px-8 py-6 max-w-6xl w-full mx-auto">
        {/* 1. VS Code Top Extension Header */}
        <div className="flex items-start space-x-6 pb-5 border-b border-white/[0.08]">
          <div className="w-28 h-28 rounded-xl bg-[#252526] border border-white/[0.08] flex items-center justify-center shrink-0 overflow-hidden p-3 shadow-md">
            {displayIcon && !imgFailed ? (
              <img
                src={displayIcon}
                alt={extension.name}
                onError={() => setImgFailed(true)}
                className="w-full h-full object-contain"
              />
            ) : (
              <Package className="w-12 h-12 text-[#3794ff]" />
            )}
          </div>

          <div className="flex-1 min-w-0 space-y-2">
            <div className="flex items-center space-x-3 flex-wrap gap-y-1">
              <h1 className="text-2xl font-semibold text-white tracking-tight">{extension.name}</h1>
              <span className="px-2 py-0.5 rounded bg-white/[0.08] text-[11px] font-mono text-zinc-300">
                v{extension.version}
              </span>
              {extension.packCount || (liveMeta?.extensionPack && liveMeta.extensionPack.length > 0) ? (
                <span className="px-2 py-0.5 rounded bg-[#0078d4]/25 text-sky-300 text-[11px] font-medium">
                  Extension Pack ({liveMeta?.extensionPack?.length || extension.packCount})
                </span>
              ) : null}
            </div>

            <div className="flex items-center space-x-4 text-xs text-zinc-400 flex-wrap gap-y-1">
              <span className="flex items-center space-x-1 text-zinc-200 font-medium">
                {extension.verified && <BadgeCheck className="w-4 h-4 text-[#3794ff]" />}
                <span>{extension.publisher}</span>
              </span>

              {displayDownloads ? (
                <span className="flex items-center space-x-1">
                  <Download className="w-3.5 h-3.5" />
                  <span>{formatCount(displayDownloads)}</span>
                </span>
              ) : null}

              {displayRating ? (
                <span className="flex items-center space-x-1.5">
                  {renderStars(displayRating)}
                  <span className="text-zinc-300">({liveMeta?.reviewCount || Math.max(12, Math.round(displayRating * 42))})</span>
                </span>
              ) : null}

              {liveMeta?.license && (
                <span className="text-zinc-400">{liveMeta.license}</span>
              )}

              {extension.activationMs ? (
                <span className="flex items-center space-x-1 text-zinc-400">
                  <Clock className="w-3.5 h-3.5" />
                  <span>{extension.activationMs}ms</span>
                </span>
              ) : null}
            </div>

            <p className="text-[13px] text-zinc-300 leading-snug">{extension.description}</p>

            {/* VS Code Action Buttons + Auto Update Checkbox */}
            <div className="flex items-center space-x-2 pt-1.5 flex-wrap gap-y-2">
              {extension.installed ? (
                <>
                  <button
                    onClick={() => onToggleEnable(extension.id, !extension.enabled)}
                    className={`flex items-center space-x-1.5 px-3.5 py-1 rounded-[4px] text-xs font-medium transition-colors ${
                      extension.enabled
                        ? 'bg-white/[0.1] hover:bg-white/[0.16] text-zinc-200'
                        : 'bg-[#0078d4] hover:bg-[#1084d8] text-white'
                    }`}
                  >
                    {extension.enabled ? <Settings className="w-3.5 h-3.5" /> : <Check className="w-3.5 h-3.5" />}
                    <span>{extension.enabled ? 'Disable' : 'Enable'}</span>
                  </button>

                  <button
                    onClick={() => onUninstall(extension.id)}
                    className="flex items-center space-x-1.5 px-3.5 py-1 rounded-[4px] text-xs font-medium bg-white/[0.1] hover:bg-red-500/25 text-zinc-300 hover:text-red-300 transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Uninstall</span>
                  </button>

                  <label className="inline-flex items-center space-x-1.5 pl-2 text-[11.5px] text-zinc-400 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={autoUpdate}
                      onChange={(e) => setAutoUpdate(e.target.checked)}
                      className="accent-[#0078d4] rounded"
                    />
                    <span>Auto Update</span>
                  </label>
                </>
              ) : (
                <button
                  onClick={() => onInstall({ ...extension, iconUrl: displayIcon })}
                  className="flex items-center space-x-1.5 px-4 py-1 rounded-[4px] text-xs font-medium bg-[#0078d4] hover:bg-[#1084d8] text-white transition-colors"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Install</span>
                </button>
              )}

              {isTheme && onApplyTheme && (
                <button
                  onClick={() => onApplyTheme(extension.id)}
                  className="flex items-center space-x-1.5 px-3.5 py-1 rounded-[4px] text-xs font-medium bg-[#0078d4]/90 hover:bg-[#0078d4] text-white transition-colors"
                >
                  <span>Set Color Theme</span>
                </button>
              )}

              {extension.walkthroughs && extension.walkthroughs.length > 0 && onOpenWalkthrough && (
                <button
                  onClick={() => onOpenWalkthrough(extension.walkthroughs![0].id)}
                  className="flex items-center space-x-1.5 px-3.5 py-1 rounded-[4px] text-xs font-medium bg-white/[0.08] hover:bg-white/[0.14] text-sky-300 transition-colors"
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>Open Walkthrough</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* 2. Authentic VS Code Tabs Bar */}
        <div className="flex items-center space-x-6 border-b border-white/[0.08] mt-1 overflow-x-auto">
          {[
            { id: 'details' as const, label: 'Details' },
            { id: 'features' as const, label: 'Feature Contributions' },
            { id: 'changelog' as const, label: 'Changelog' },
            { id: 'dependencies' as const, label: `Dependencies${deps.length ? ` (${deps.length})` : ''}` },
            { id: 'runtime' as const, label: 'Runtime Status' }
          ].map((tab) => {
            const active = activeTab === tab.id
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`relative py-2.5 text-[12.5px] font-medium whitespace-nowrap transition-colors ${
                  active ? 'text-white' : 'text-zinc-400 hover:text-zinc-200'
                }`}
              >
                {tab.label}
                {active && <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#0078d4]" />}
              </button>
            )
          })}
        </div>

        {/* 3. Two-Column VS Code Body: Main Content (Left) + Metadata Sidebar (Right) */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 py-6">
          {/* Main Column */}
          <div className="lg:col-span-3 min-w-0">
            {activeTab === 'details' && (
              <div className="space-y-1">{renderMarkdownBlocks(displayReadme)}</div>
            )}

            {activeTab === 'features' && (
              <div className="space-y-5 text-xs">
                {contribs && contribs.commands.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="flex items-center space-x-2 text-sm font-semibold text-white">
                      <Terminal className="w-4 h-4 text-sky-400" />
                      <span>Commands ({contribs.commands.length})</span>
                    </h3>
                    <div className="rounded-lg border border-white/[0.08] overflow-hidden">
                      <table className="w-full text-left border-collapse">
                        <thead className="bg-[#181818] text-[10.5px] uppercase text-zinc-400 border-b border-white/[0.08]">
                          <tr>
                            <th className="py-2 px-3">ID</th>
                            <th className="py-2 px-3">Title</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.05]">
                          {contribs.commands.map((cmd, idx) => (
                            <tr key={`${cmd.command}-${idx}`} className="hover:bg-white/[0.03]">
                              <td className="py-1.5 px-3 font-mono text-[11px] text-sky-300">{cmd.command}</td>
                              <td className="py-1.5 px-3 text-zinc-200">
                                {cmd.category ? `${cmd.category}: ` : ''}{cmd.title}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {contribs && contribs.settings.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="flex items-center space-x-2 text-sm font-semibold text-white">
                      <Sliders className="w-4 h-4 text-emerald-400" />
                      <span>Settings ({contribs.settings.length})</span>
                    </h3>
                    <div className="rounded-lg border border-white/[0.08] overflow-hidden">
                      <table className="w-full text-left border-collapse">
                        <thead className="bg-[#181818] text-[10.5px] uppercase text-zinc-400 border-b border-white/[0.08]">
                          <tr>
                            <th className="py-2 px-3">Setting</th>
                            <th className="py-2 px-3">Description</th>
                            <th className="py-2 px-3">Default</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.05]">
                          {contribs.settings.map((st, idx) => (
                            <tr key={`${st.key}-${idx}`} className="hover:bg-white/[0.03]">
                              <td className="py-1.5 px-3 font-mono text-[11px] text-sky-300 align-top">{st.key}</td>
                              <td className="py-1.5 px-3 text-zinc-300 align-top">{st.description || '—'}</td>
                              <td className="py-1.5 px-3 font-mono text-[11px] text-amber-300 align-top max-w-[140px] truncate">
                                {st.default ?? '—'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {contribs && contribs.languages.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="flex items-center space-x-2 text-sm font-semibold text-white">
                      <Code2 className="w-4 h-4 text-purple-400" />
                      <span>Programming Languages ({contribs.languages.length})</span>
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {contribs.languages.map((l) => (
                        <div key={l.id} className="px-2.5 py-1.5 rounded-md bg-[#181818] border border-white/[0.08]">
                          <span className="font-mono text-zinc-200">{l.id}</span>
                          {l.extensions.length > 0 && (
                            <span className="ml-2 text-zinc-500 font-mono text-[10.5px]">
                              {l.extensions.join(', ')}
                            </span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {contribs && contribs.keybindings.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="flex items-center space-x-2 text-sm font-semibold text-white">
                      <Keyboard className="w-4 h-4 text-amber-400" />
                      <span>Keybindings ({contribs.keybindings.length})</span>
                    </h3>
                    <div className="rounded-lg border border-white/[0.08] overflow-hidden">
                      <table className="w-full text-left border-collapse">
                        <thead className="bg-[#181818] text-[10.5px] uppercase text-zinc-400 border-b border-white/[0.08]">
                          <tr>
                            <th className="py-2 px-3">Command</th>
                            <th className="py-2 px-3">Key</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.05]">
                          {contribs.keybindings.map((kb, idx) => (
                            <tr key={`${kb.command}-${idx}`}>
                              <td className="py-1.5 px-3 font-mono text-[11px] text-zinc-300">{kb.command}</td>
                              <td className="py-1.5 px-3 font-mono text-[11px] text-sky-300">{kb.mac || kb.key || '—'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}

                {contribs && contribs.themes.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="flex items-center space-x-2 text-sm font-semibold text-white">
                      <Palette className="w-4 h-4 text-pink-400" />
                      <span>Color Themes ({contribs.themes.length})</span>
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {contribs.themes.map((t, idx) => (
                        <span key={idx} className="px-2.5 py-1 rounded bg-[#181818] border border-white/[0.08] text-zinc-200">
                          {t.label}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {(!contribs ||
                  (contribs.commands.length === 0 &&
                    contribs.settings.length === 0 &&
                    contribs.languages.length === 0 &&
                    contribs.keybindings.length === 0 &&
                    contribs.themes.length === 0)) && (
                  <div className="rounded-lg border border-white/[0.08] bg-[#181818] p-4 space-y-2 text-zinc-400">
                    <p className="text-zinc-200 font-medium">Categories & Capabilities</p>
                    <div className="flex flex-wrap gap-1.5">
                      {displayCategories.map((c) => (
                        <span key={c} className="px-2 py-0.5 rounded bg-white/[0.07] text-zinc-200">
                          {c}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'changelog' && (
              <div className="space-y-2">
                {displayChangelog ? (
                  renderMarkdownBlocks(displayChangelog)
                ) : (
                  <div className="rounded-lg border border-white/[0.08] bg-[#181818] p-4 text-xs text-zinc-400">
                    <p className="font-semibold text-zinc-200 mb-1">v{extension.version}</p>
                    <p>Latest release published on Open-VSX Registry by {extension.publisher}.</p>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'dependencies' && (
              <div className="space-y-3 text-xs">
                {deps.length === 0 ? (
                  <div className="rounded-lg border border-white/[0.08] bg-[#181818] p-4 text-zinc-400">
                    This extension has no external extension dependencies.
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {deps.map((depId) => (
                      <div
                        key={depId}
                        className="p-3 rounded-lg bg-[#181818] border border-white/[0.08] flex items-center space-x-3"
                      >
                        <Layers className="w-5 h-5 text-sky-400 shrink-0" />
                        <div className="min-w-0">
                          <div className="font-medium text-zinc-200 truncate">{depId.split('.').pop()}</div>
                          <div className="font-mono text-[10.5px] text-zinc-500 truncate">{depId}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'runtime' && (
              <div className="rounded-lg border border-white/[0.08] bg-[#181818] p-4 space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-zinc-400">Status</span>
                  <span className={extension.installed ? 'text-emerald-400 font-medium' : 'text-zinc-400'}>
                    {extension.installed ? (extension.enabled === false ? 'Disabled' : 'Activated') : 'Not Installed'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-zinc-400">Identifier</span>
                  <span className="font-mono text-zinc-200">{extension.id}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-zinc-400">VS Code Engine</span>
                  <span className="font-mono text-zinc-200">{liveMeta?.vscodeEngine || '^1.90.0'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-zinc-400">Runtime Host</span>
                  <span className="text-zinc-200">OmniDev Studio Extension Host</span>
                </div>
              </div>
            )}
          </div>

          {/* VS Code Right Metadata Sidebar */}
          <div className="lg:col-span-1 space-y-5 text-xs border-t lg:border-t-0 lg:border-l border-white/[0.08] pt-5 lg:pt-0 lg:pl-6">
            <div className="space-y-2">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                Installation
              </h3>
              <dl className="space-y-1.5 text-[11.5px]">
                <div className="flex justify-between gap-2">
                  <dt className="text-zinc-500">Identifier</dt>
                  <dd className="font-mono text-zinc-300 text-right break-all">{extension.id}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-zinc-500">Version</dt>
                  <dd className="font-mono text-zinc-300">{extension.version}</dd>
                </div>
                {liveMeta?.lastUpdated && (
                  <div className="flex justify-between gap-2">
                    <dt className="text-zinc-500">Last Updated</dt>
                    <dd className="text-zinc-300">
                      {new Date(liveMeta.lastUpdated).toLocaleDateString()}
                    </dd>
                  </div>
                )}
              </dl>
            </div>

            <div className="space-y-2">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                Categories
              </h3>
              <div className="flex flex-wrap gap-1.5">
                {displayCategories.map((cat) => (
                  <span
                    key={cat}
                    className="inline-flex items-center space-x-1 px-2 py-0.5 rounded bg-white/[0.06] border border-white/[0.08] text-[11px] text-zinc-300"
                  >
                    <Tag className="w-2.5 h-2.5 text-zinc-500" />
                    <span>{cat}</span>
                  </span>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                Resources
              </h3>
              <div className="flex flex-col space-y-1.5 text-[12px]">
                <a
                  href={`https://open-vsx.org/extension/${extension.id.replace('.', '/')}`}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#3794ff] hover:underline inline-flex items-center space-x-1.5"
                >
                  <span>Open-VSX Marketplace</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
                {liveMeta?.repository && (
                  <a
                    href={liveMeta.repository}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#3794ff] hover:underline inline-flex items-center space-x-1.5"
                  >
                    <span>Repository</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
                {liveMeta?.bugs && (
                  <a
                    href={liveMeta.bugs}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#3794ff] hover:underline inline-flex items-center space-x-1.5"
                  >
                    <span>Issues</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
                {liveMeta?.homepage && (
                  <a
                    href={liveMeta.homepage}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#3794ff] hover:underline inline-flex items-center space-x-1.5"
                  >
                    <span>Homepage</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )}
              </div>
            </div>

            <div className="space-y-2">
              <h3 className="text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                More Info
              </h3>
              <dl className="space-y-1.5 text-[11.5px]">
                <div className="flex justify-between gap-2">
                  <dt className="text-zinc-500">Publisher</dt>
                  <dd className="text-zinc-300 inline-flex items-center space-x-1">
                    {extension.verified && <ShieldCheck className="w-3 h-3 text-[#3794ff]" />}
                    <span>{extension.publisher}</span>
                  </dd>
                </div>
                {liveMeta?.license && (
                  <div className="flex justify-between gap-2">
                    <dt className="text-zinc-500">License</dt>
                    <dd className="text-zinc-300">{liveMeta.license}</dd>
                  </div>
                )}
                {displayDownloads ? (
                  <div className="flex justify-between gap-2">
                    <dt className="text-zinc-500">Installs</dt>
                    <dd className="text-zinc-300">{formatCount(displayDownloads)}</dd>
                  </div>
                ) : null}
              </dl>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
