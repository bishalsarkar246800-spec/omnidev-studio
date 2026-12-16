import React, { useState, useEffect, useMemo } from 'react'
import {
  RotateCw,
  MoreHorizontal,
  Settings,
  Upload,
  Filter,
  ListFilter,
  BadgeCheck,
  Star,
  DownloadCloud,
  ChevronRight,
  ChevronDown,
  Clock,
  Package,
  X
} from 'lucide-react'
import type { VSCodeExtensionItem } from '../types/extensions'

const POPULAR_CATALOG_EXTENSIONS: VSCodeExtensionItem[] = [
  {
    id: 'ms-python.python',
    name: 'Python',
    publisher: 'Microsoft',
    verified: true,
    iconUrl: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/python/python-original.svg',
    description: 'Python language support with IntelliSense, linting, debugging, and formatting.',
    version: '2026.10.0',
    categories: ['Programming Languages'],
    downloadCount: 158_000_000,
    rating: 4.7,
    recommended: true
  },
  {
    id: 'esbenp.prettier-vscode',
    name: 'Prettier - Code formatter',
    publisher: 'Prettier',
    verified: true,
    iconUrl: 'https://raw.githubusercontent.com/prettier/prettier-logo/master/images/prettier-icon-dark.png',
    description: 'Code formatter using prettier for JS, TS, CSS, HTML, JSON, and Markdown.',
    version: '11.0.0',
    categories: ['Formatters'],
    downloadCount: 54_000_000,
    rating: 4.6,
    recommended: true
  },
  {
    id: 'dbaeumer.vscode-eslint',
    name: 'ESLint',
    publisher: 'Microsoft',
    verified: true,
    iconUrl: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/eslint/eslint-original.svg',
    description: 'Integrates ESLint JavaScript & TypeScript linting into the editor.',
    version: '3.0.10',
    categories: ['Linters'],
    downloadCount: 41_000_000,
    rating: 4.5,
    recommended: true
  },
  {
    id: 'bradlc.vscode-tailwindcss',
    name: 'Tailwind CSS IntelliSense',
    publisher: 'Tailwind Labs',
    verified: true,
    iconUrl: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/tailwindcss/tailwindcss-original.svg',
    description: 'Intelligent Tailwind CSS tooling: autocomplete, syntax highlighting, and linting.',
    version: '0.14.0',
    categories: ['Other'],
    downloadCount: 18_500_000,
    rating: 4.8,
    recommended: true
  },
  {
    id: 'eamodio.gitlens',
    name: 'GitLens — Git supercharged',
    publisher: 'GitKraken',
    verified: true,
    iconUrl: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/git/git-original.svg',
    description: 'Supercharge Git — visualize code authorship at a glance with Git blame & history.',
    version: '19.7.0',
    categories: ['SCM Providers'],
    downloadCount: 38_000_000,
    rating: 4.6,
    recommended: true
  },
  {
    id: 'ms-vscode.cpptools',
    name: 'C/C++',
    publisher: 'Microsoft',
    verified: true,
    iconUrl: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/cplusplus/cplusplus-original.svg',
    description: 'C/C++ IntelliSense, debugging, and code browsing.',
    version: '1.35.6',
    categories: ['Programming Languages', 'Debuggers'],
    downloadCount: 79_000_000,
    rating: 4.4,
    recommended: true
  },
  {
    id: 'ms-azuretools.vscode-docker',
    name: 'Docker',
    publisher: 'Microsoft',
    verified: true,
    iconUrl: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/docker/docker-original.svg',
    description: 'Makes it easy to create, manage, and debug containerized applications.',
    version: '2.0.0',
    categories: ['Other'],
    downloadCount: 35_000_000,
    rating: 4.6,
    recommended: true
  },
  {
    id: 'golang.go',
    name: 'Go',
    publisher: 'Go Team at Google',
    verified: true,
    iconUrl: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/go/go-original-wordmark.svg',
    description: 'Rich Go language support with IntelliSense, testing, and debugging.',
    version: '0.58.0',
    categories: ['Programming Languages'],
    downloadCount: 16_000_000,
    rating: 4.7,
    recommended: true
  },
  {
    id: 'vscjava.vscode-java-pack',
    name: 'Extension Pack for Java',
    publisher: 'Microsoft',
    verified: true,
    iconUrl: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/java/java-original.svg',
    description: 'Popular extensions for Java development: IntelliSense, debugging, Maven & Gradle.',
    version: '0.31.2',
    categories: ['Programming Languages', 'Extension Packs'],
    packCount: 6,
    downloadCount: 34_000_000,
    rating: 4.5,
    recommended: true
  }
]

const RECOMMENDED_EXTENSIONS: VSCodeExtensionItem[] = [
  {
    id: 'davidanson.vscode-markdownlint',
    name: 'markdownlint',
    publisher: 'David Anson',
    verified: true,
    iconUrl: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/markdown/markdown-original.svg',
    description: 'Markdown linting and style checking for Visual Studio Code',
    version: '0.57.0',
    categories: ['Linters'],
    downloadCount: 12_600_000,
    rating: 4.5,
    recommended: true
  },
  {
    id: 'ms-edgedevtools.vscode-edge-devtools',
    name: 'Microsoft Edge Tools for VS Code',
    publisher: 'Microsoft',
    verified: true,
    iconUrl: 'https://cdn.jsdelivr.net/gh/devicons/devicon/icons/chrome/chrome-original.svg',
    description: 'Use the Microsoft Edge Tools from within VS Code to see your site runtime.',
    version: '2.1.6',
    categories: ['Other'],
    downloadCount: 6_700_000,
    rating: 4.0,
    recommended: true
  },
  {
    id: 'mtxr.sqltools',
    name: 'SQLTools — Database Manager',
    publisher: 'Matheus Teixeira',
    verified: false,
    description: 'Connect & query PostgreSQL, MySQL, SQLite, Oracle, MSSQL with table explorer.',
    version: '0.28.3',
    categories: ['Database'],
    downloadCount: 4_200_000,
    rating: 4.6,
    recommended: true
  },
  {
    id: 'rust-lang.rust-analyzer',
    name: 'rust-analyzer',
    publisher: 'The Rust Programming Language',
    verified: true,
    description: 'Rust language support for Visual Studio Code',
    version: '0.4.2',
    categories: ['Programming Languages'],
    downloadCount: 7_400_000,
    rating: 4.9,
    recommended: true
  },
  {
    id: 'bradlc.vscode-tailwindcss',
    name: 'Tailwind CSS IntelliSense',
    publisher: 'Tailwind Labs',
    verified: true,
    description: 'Intelligent Tailwind CSS tooling for VS Code',
    version: '0.14.3',
    categories: ['Programming Languages'],
    downloadCount: 14_100_000,
    rating: 4.8,
    recommended: true
  },
  {
    id: 'dbaeumer.vscode-eslint',
    name: 'ESLint',
    publisher: 'Microsoft',
    verified: true,
    description: 'Integrates ESLint JavaScript into VS Code.',
    version: '3.0.10',
    categories: ['Linters', 'Programming Languages'],
    downloadCount: 38_000_000,
    rating: 4.7,
    recommended: true
  }
]

function formatDownloads(n?: number): string {
  if (!n) return ''
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1_000) return `${Math.round(n / 1_000)}K`
  return `${n}`
}

function getFallbackBadge(ext: VSCodeExtensionItem) {
  const id = ext.id.toLowerCase()
  let bg = '#007acc'
  let label = ext.name.slice(0, 2).toUpperCase()
  if (id.includes('markdownlint')) {
    bg = '#1e1e1e'
    label = 'M↓'
  } else if (id.includes('edge')) {
    bg = '#0078d4'
    label = 'e'
  } else if (id.includes('sql')) {
    bg = '#d97706'
    label = 'SQL'
  } else if (id.includes('rust')) {
    bg = '#b45309'
    label = 'RS'
  } else if (id.includes('tailwind')) {
    bg = '#0ea5e9'
    label = 'TW'
  } else if (id.includes('eslint')) {
    bg = '#4b32c3'
    label = 'ES'
  } else if (id.includes('python')) {
    bg = '#3776ab'
    label = 'PY'
  } else if (id.includes('java')) {
    bg = '#b07219'
    label = 'JV'
  } else if (id.includes('cpp')) {
    bg = '#00599c'
    label = 'C++'
  } else if (id.includes('docker') || id.includes('container')) {
    bg = '#2496ed'
    label = 'DK'
  }
  return { bg, label }
}

export const ExtensionsPanel: React.FC<{
  projectPath?: string | null
  onSelectExtension?: (ext: VSCodeExtensionItem) => void
  onExtensionsUpdated?: () => void
}> = ({ projectPath = null, onSelectExtension, onExtensionsUpdated }) => {
  const [installedExts, setInstalledExts] = useState<VSCodeExtensionItem[]>([])
  const [popularExts, setPopularExts] = useState<VSCodeExtensionItem[]>([])
  const [workspaceRecIds, setWorkspaceRecIds] = useState<string[]>([])
  const [marketplaceExts, setMarketplaceExts] = useState<VSCodeExtensionItem[]>([])
  const [search, setSearch] = useState('')
  const [loading, setLoading] = useState(false)
  const [searchingRemote, setSearchingRemote] = useState(false)
  const [showInstalled, setShowInstalled] = useState(true)
  const [showRecommended, setShowRecommended] = useState(true)
  const [showFilterMenu, setShowFilterMenu] = useState(false)
  const [activeGearId, setActiveGearId] = useState<string | null>(null)

  const loadInstalled = async () => {
    setLoading(true)
    try {
      if (window.electronAPI?.extensionsListInstalled) {
        const list = await window.electronAPI.extensionsListInstalled()
        setInstalledExts(Array.isArray(list) ? list : [])
      } else {
        setInstalledExts([])
      }
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadInstalled()
    if (window.electronAPI?.extensionsListPopular) {
      setLoading(true)
      window.electronAPI
        .extensionsListPopular()
        .then((res) => {
          if (res?.items && res.items.length > 0) setPopularExts(res.items)
        })
        .catch(() => {})
        .finally(() => setLoading(false))
    }
  }, [])

  useEffect(() => {
    if (!projectPath || !window.electronAPI?.readWorkspaceRecommendations) {
      setWorkspaceRecIds([])
      return
    }
    window.electronAPI
      .readWorkspaceRecommendations(projectPath)
      .then((ids) => setWorkspaceRecIds((ids || []).map((x) => x.toLowerCase())))
      .catch(() => setWorkspaceRecIds([]))
  }, [projectPath])

  // Query Open-VSX Marketplace when user types non-@ search query
  useEffect(() => {
    const clean = search.trim()
    if (!clean || clean.startsWith('@')) {
      setMarketplaceExts([])
      return
    }
    const timer = setTimeout(async () => {
      if (!window.electronAPI?.extensionsSearchMarketplace) return
      setSearchingRemote(true)
      try {
        const res = await window.electronAPI.extensionsSearchMarketplace(clean)
        setMarketplaceExts(res.items || [])
      } finally {
        setSearchingRemote(false)
      }
    }, 350)
    return () => clearTimeout(timer)
  }, [search])

  const handleInstallVsix = async () => {
    if (!window.electronAPI?.extensionsInstallVsix) return
    const res = await window.electronAPI.extensionsInstallVsix()
    if (res.success) {
      await loadInstalled()
      onExtensionsUpdated?.()
    } else if (res.error && !res.canceled) {
      alert(res.error)
    }
  }

  const handleInstallExtension = async (ext: VSCodeExtensionItem) => {
    if (window.electronAPI?.extensionsInstallMarketplace) {
      await window.electronAPI.extensionsInstallMarketplace(ext)
      await loadInstalled()
      onExtensionsUpdated?.()
    } else {
      setInstalledExts((prev) => [...prev, { ...ext, installed: true, enabled: true }])
    }
  }

  const handleToggleEnable = async (id: string, enabled: boolean) => {
    setActiveGearId(null)
    if (window.electronAPI?.extensionsToggle) {
      await window.electronAPI.extensionsToggle(id, enabled)
      await loadInstalled()
    } else {
      setInstalledExts((prev) =>
        prev.map((e) => (e.id === id ? { ...e, enabled } : e))
      )
    }
  }

  const handleUninstall = async (id: string) => {
    setActiveGearId(null)
    if (window.electronAPI?.extensionsUninstall) {
      await window.electronAPI.extensionsUninstall(id)
      await loadInstalled()
    } else {
      setInstalledExts((prev) => prev.filter((e) => e.id !== id))
    }
  }

  const installedIds = useMemo(
    () => new Set(installedExts.map((e) => e.id.toLowerCase())),
    [installedExts]
  )

  // Filter logic supporting @installed, @recommended, @disabled, @category:...
  const { filteredInstalled, filteredRecommended, filteredMarketplace } = useMemo(() => {
    const q = search.trim().toLowerCase()
    const isInstalledFilter = q === '@installed'
    const isRecommendedFilter = q === '@recommended'
    const isDisabledFilter = q === '@disabled'
    const sortMatch = q.match(/^@sort:(installs|rating|name)$/)
    const catMatch = q.match(/^@category:(.+)$/)

    const matchesText = (e: VSCodeExtensionItem) => {
      if (!q || isInstalledFilter || isRecommendedFilter || sortMatch) return true
      if (isDisabledFilter) return e.enabled === false
      if (catMatch) {
        const cat = catMatch[1].trim()
        return (e.categories || []).some((c) => c.toLowerCase().includes(cat))
      }
      return (
        e.name.toLowerCase().includes(q) ||
        e.description.toLowerCase().includes(q) ||
        e.publisher.toLowerCase().includes(q) ||
        e.id.toLowerCase().includes(q)
      )
    }

    const sortList = (list: VSCodeExtensionItem[]) => {
      if (!sortMatch) return list
      const by = sortMatch[1]
      return [...list].sort((a, b) => {
        if (by === 'installs') return (b.downloadCount || 0) - (a.downloadCount || 0)
        if (by === 'rating') return (b.rating || 0) - (a.rating || 0)
        return a.name.localeCompare(b.name)
      })
    }

    const inst = sortList(isRecommendedFilter ? [] : installedExts.filter(matchesText))
    const allCatalog = popularExts.length > 0 ? popularExts : [...POPULAR_CATALOG_EXTENSIONS, ...RECOMMENDED_EXTENSIONS]
    const rec = sortList(
      isInstalledFilter || isDisabledFilter
        ? []
        : allCatalog
            .filter((e) => !installedIds.has(e.id.toLowerCase()) && matchesText(e))
            .sort((a, b) => {
              const aWs = workspaceRecIds.includes(a.id.toLowerCase()) ? 1 : 0
              const bWs = workspaceRecIds.includes(b.id.toLowerCase()) ? 1 : 0
              return bWs - aWs
            })
    )
    const remote = sortList(
      q && !q.startsWith('@')
        ? marketplaceExts.filter((e) => !installedIds.has(e.id.toLowerCase()))
        : []
    )

    return { filteredInstalled: inst, filteredRecommended: rec, filteredMarketplace: remote }
  }, [installedExts, popularExts, marketplaceExts, installedIds, workspaceRecIds, search])

  const renderExtensionRow = (ext: VSCodeExtensionItem, isRecommendedCard = false) => {
    const fallback = getFallbackBadge(ext)
    const isDisabled = ext.installed && ext.enabled === false

    return (
      <div
        key={ext.id}
        onClick={() => onSelectExtension?.(ext)}
        className="group relative flex items-start space-x-2.5 mx-1.5 my-0.5 px-2.5 py-2 rounded-[8px] hover:bg-white/[0.05] cursor-pointer transition-colors duration-150"
      >
        {/* Extension Artwork Icon — clean unobstructed 44px rounded official VS Code logo */}
        <div className="relative w-[44px] h-[44px] shrink-0 mt-0.5">

          {ext.iconUrl ? (
            <img
              src={ext.iconUrl}
              alt={ext.name}
              className={`w-[44px] h-[44px] rounded-[8px] object-contain bg-white/[0.04] p-0.5 ${
                isDisabled ? 'opacity-45 grayscale' : ''
              }`}
            />
          ) : (
            <div
              className={`w-[44px] h-[44px] rounded-[8px] flex items-center justify-center font-bold text-[12px] text-white ${
                isDisabled ? 'opacity-45' : ''
              }`}
              style={{ backgroundColor: fallback.bg }}
            >
              {fallback.label}
            </div>
          )}

          {ext.packCount && ext.packCount > 0 ? (
            <span
              className="absolute -bottom-1 -left-1 px-1 min-w-[16px] h-4 rounded-full bg-[#383838] border border-white/20 text-[9.5px] font-bold text-gray-200 flex items-center justify-center"
              title={`Extension Pack (${ext.packCount} extensions)`}
            >
              {ext.packCount}
            </span>
          ) : null}
        </div>

        {/* Details Column */}
        <div className={`flex-1 min-w-0 ${isDisabled ? 'opacity-60' : ''}`}>
          <div className="flex items-center justify-between gap-1">
            <h4 className="font-semibold text-[13px] text-[#e6e6e6] truncate group-hover:text-white">
              {ext.name}
            </h4>
            {ext.activationMs ? (
              <span
                className="flex items-center space-x-0.5 text-[10px] text-gray-400 shrink-0"
                title="Extension activation time"
              >
                <Clock className="w-2.5 h-2.5" />
                <span>{ext.activationMs}ms</span>
              </span>
            ) : null}
          </div>

          <p className="text-[12px] text-[#9d9d9d] truncate leading-snug mt-0.5">
            {ext.description}
          </p>

          {/* Bottom Metadata Row */}
          <div className="flex items-center justify-between gap-1 mt-1">
            <div className="flex items-center space-x-1.5 text-[10.5px] text-[#aaaaaa] min-w-0">
              {ext.verified && (
                <BadgeCheck className="w-3.5 h-3.5 text-[#3794ff] shrink-0" />
              )}
              <span className="truncate font-medium">{ext.publisher}</span>
              {!ext.installed && ext.downloadCount ? (
                <>
                  <span className="flex items-center space-x-0.5 text-gray-400 shrink-0">
                    <DownloadCloud className="w-2.5 h-2.5" />
                    <span>{formatDownloads(ext.downloadCount)}</span>
                  </span>
                  {ext.rating ? (
                    <span className="flex items-center space-x-0.5 text-amber-400 shrink-0 tabular-nums">
                      <Star className="w-2.5 h-2.5 fill-amber-400" />
                      <span>{Number(ext.rating).toFixed(1)}</span>
                    </span>
                  ) : null}
                </>
              ) : null}
            </div>

            {/* Action Button / Gear */}
            <div
              className="shrink-0 relative"
              onClick={(e) => e.stopPropagation()}
            >
              {ext.installed ? (
                <div className="flex items-center space-x-1">
                  {isDisabled && (
                    <button
                      onClick={() => handleToggleEnable(ext.id, true)}
                      className="px-1.5 py-0.5 rounded-[2px] bg-[#007acc] hover:bg-[#0062a3] text-white text-[10px] font-medium"
                    >
                      Enable
                    </button>
                  )}
                  <button
                    onClick={() =>
                      setActiveGearId(activeGearId === ext.id ? null : ext.id)
                    }
                    title="Manage"
                    className="p-0.5 text-gray-400 hover:text-white rounded hover:bg-white/10"
                  >
                    <Settings className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : (
                <button
                  onClick={() => handleInstallExtension(ext)}
                  className="px-[10px] py-[2px] rounded-[5px] bg-[#0078d4] hover:bg-[#026ec1] text-white text-[11px] font-medium transition-colors duration-150"
                >
                  Install
                </button>
              )}

              {/* Gear Quick Menu */}
              {activeGearId === ext.id && (
                <div className="absolute right-0 bottom-6 z-30 w-40 glass-popover py-1 text-[12px] text-[#cccccc]">
                  <button
                    onClick={() => {
                      setActiveGearId(null)
                      onSelectExtension?.(ext)
                    }}
                    className="w-full text-left px-3 py-1 hover:bg-[#094771]"
                  >
                    Extension Details
                  </button>
                  <button
                    onClick={() => handleToggleEnable(ext.id, ext.enabled === false)}
                    className="w-full text-left px-3 py-1 hover:bg-[#094771]"
                  >
                    {ext.enabled === false ? 'Enable' : 'Disable'}
                  </button>
                  <button
                    onClick={() => handleUninstall(ext.id)}
                    className="w-full text-left px-3 py-1 hover:bg-[#094771] text-red-300"
                  >
                    Uninstall
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-col h-full w-full select-none text-[#cccccc] font-sans text-xs overflow-hidden">
      {/* 1. VS Code Header */}
      <div className="px-3 py-1.5 flex items-center justify-between border-b border-[#2b2b2b] shrink-0">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-[#cccccc]">
          Extensions
        </span>
        <div className="flex items-center space-x-1 text-gray-400">
          <button
            onClick={loadInstalled}
            title="Refresh"
            className="p-1 hover:text-white rounded hover:bg-white/10"
          >
            <RotateCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          </button>
          <button
            onClick={handleInstallVsix}
            title="Install from VSIX..."
            className="p-1 hover:text-white rounded hover:bg-white/10"
          >
            <Upload className="w-3.5 h-3.5" />
          </button>
          <button
            onClick={() => setShowFilterMenu(!showFilterMenu)}
            title="Views and More Actions..."
            className="p-1 hover:text-white rounded hover:bg-white/10"
          >
            <MoreHorizontal className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* 2. Search Input with Inline Clear + Filter Presets */}
      <div className="p-2 border-b border-white/[0.08] shrink-0 relative">
        <div className="flex items-center bg-[#242424]/90 border border-white/[0.1] focus-within:border-[#0078d4] rounded-[8px] px-2.5 py-1.5 space-x-1.5 transition-colors duration-150">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search Extensions in Marketplace"
            className="w-full bg-transparent text-[11.5px] text-gray-200 placeholder-gray-500 outline-none"
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              title="Clear Extensions Search Results"
              className="p-0.5 text-gray-400 hover:text-white rounded"
            >
              <X className="w-3 h-3" />
            </button>
          )}
          <button
            onClick={() => setShowFilterMenu(!showFilterMenu)}
            title="Filter Extensions..."
            className={`p-0.5 rounded ${
              showFilterMenu ? 'text-white bg-white/10' : 'text-gray-400 hover:text-white'
            }`}
          >
            <Filter className="w-3 h-3" />
          </button>
        </div>

        {showFilterMenu && (
          <div className="absolute right-2 top-9 z-30 w-52 rounded-md bg-[#181b21] border border-zinc-700/80 shadow-xl py-1 text-[11px] text-zinc-200">
            {[
              { label: 'All (Installed + Recommended)', value: '' },
              { label: 'Installed (@installed)', value: '@installed' },
              { label: 'Recommended (@recommended)', value: '@recommended' },
              { label: 'Disabled (@disabled)', value: '@disabled' },
              { label: 'Sort: Most Popular (@sort:installs)', value: '@sort:installs' },
              { label: 'Sort: Highest Rated (@sort:rating)', value: '@sort:rating' },
              { label: 'Sort: Name (@sort:name)', value: '@sort:name' },
              { label: 'Languages (@category:languages)', value: '@category:programming languages' },
              { label: 'Themes (@category:themes)', value: '@category:themes' }
            ].map((opt) => (
              <button
                key={opt.label}
                onClick={() => {
                  setSearch(opt.value)
                  setShowFilterMenu(false)
                }}
                className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 flex items-center space-x-2 transition-colors"
              >
                <ListFilter className="w-3 h-3 text-zinc-400" />
                <span>{opt.label}</span>
              </button>
            ))}
            <div className="border-t border-zinc-800 my-1" />
            <button
              onClick={() => {
                setShowFilterMenu(false)
                handleInstallVsix()
              }}
              className="w-full text-left px-3 py-1.5 hover:bg-zinc-800 flex items-center space-x-2 text-sky-300 transition-colors"
            >
              <Package className="w-3 h-3" />
              <span>Install from VSIX...</span>
            </button>
          </div>
        )}
      </div>

      {/* VS Code 3-segment sweeping blue progress bar while loading/searching Marketplace */}
      {(loading || searchingRemote) && (
        <div className="vscode-progress-track shrink-0">
          <div className="vscode-progress-bit" />
          <div className="vscode-progress-bit vscode-progress-bit-2" />
          <div className="vscode-progress-bit vscode-progress-bit-3" />
        </div>
      )}

      {/* 3. Scrollable Collapsible Sections: Installed / Recommended / Marketplace */}
      <div className="flex-1 overflow-y-auto">
        {/* INSTALLED SECTION */}
        {(filteredInstalled.length > 0 || !search) && (
          <div>
            <button
              onClick={() => setShowInstalled(!showInstalled)}
              className="w-full px-2 py-1.5 bg-[#181b21]/80 hover:bg-[#1f232b] border-b border-zinc-800/70 flex items-center justify-between text-[11px] font-semibold text-zinc-300 transition-colors"
            >
              <span className="flex items-center space-x-1 uppercase tracking-wider text-[10.5px]">
                {showInstalled ? (
                  <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5 text-zinc-400" />
                )}
                <span>Installed</span>
              </span>
              <span className="px-1.5 py-[1px] rounded-full bg-zinc-800 text-[10px] text-zinc-300">
                {filteredInstalled.length}
              </span>
            </button>
            {showInstalled &&
              filteredInstalled.map((ext) => renderExtensionRow(ext, false))}
          </div>
        )}

        {/* RECOMMENDED SECTION */}
        {filteredRecommended.length > 0 && (
          <div>
            <button
              onClick={() => setShowRecommended(!showRecommended)}
              className="w-full px-2 py-1.5 bg-[#181b21]/80 hover:bg-[#1f232b] border-b border-zinc-800/70 flex items-center justify-between text-[11px] font-semibold text-zinc-300 transition-colors"
            >
              <span className="flex items-center space-x-1 uppercase tracking-wider text-[10.5px]">
                {showRecommended ? (
                  <ChevronDown className="w-3.5 h-3.5 text-zinc-400" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5 text-zinc-400" />
                )}
                <span>Recommended</span>
              </span>
              <span className="px-1.5 py-[1px] rounded-full bg-zinc-800 text-[10px] text-zinc-300">
                {filteredRecommended.length}
              </span>
            </button>
            {showRecommended &&
              filteredRecommended.map((ext) => renderExtensionRow(ext, true))}
          </div>
        )}

        {/* LIVE OPEN-VSX MARKETPLACE RESULTS (when searching) */}
        {(searchingRemote || filteredMarketplace.length > 0) && (
          <div>
            <div className="w-full px-2.5 py-1.5 bg-[#181b21]/80 border-b border-zinc-800/70 flex items-center justify-between text-[10.5px] font-semibold uppercase tracking-wider text-zinc-300">
              <span>Marketplace</span>
              {searchingRemote ? (
                <RotateCw className="w-3 h-3 animate-spin text-sky-400" />
              ) : (
                <span className="px-1.5 py-[1px] rounded-full bg-zinc-800 text-[10px] text-zinc-300">
                  {filteredMarketplace.length}
                </span>
              )}
            </div>
            {filteredMarketplace.map((ext) => renderExtensionRow(ext, false))}
          </div>
        )}

        {filteredInstalled.length === 0 &&
          filteredRecommended.length === 0 &&
          filteredMarketplace.length === 0 &&
          !searchingRemote && (
            <div className="p-4 text-center text-gray-500 text-[11px]">
              No extensions found.
            </div>
          )}
      </div>
    </div>
  )
}
