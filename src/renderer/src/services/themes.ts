import type { Monaco } from '@monaco-editor/react'

import dracula from '../themes/dracula.json'
import monokai from '../themes/monokai.json'
import githubDark from '../themes/github-dark.json'
import githubLight from '../themes/github-light.json'
import nightOwl from '../themes/night-owl.json'
import nord from '../themes/nord.json'
import cobalt2 from '../themes/cobalt2.json'
import solarizedDark from '../themes/solarized-dark.json'
import solarizedLight from '../themes/solarized-light.json'
import tomorrowNight from '../themes/tomorrow-night.json'
import oneDarkPro from '../themes/one-dark-pro.json'
import twilight from '../themes/twilight.json'
import jellyfish from '../themes/jellyfish.json'
import tokyoNight from '../themes/tokyo-night.json'
import tokyoNightStorm from '../themes/tokyo-night-storm.json'

export interface ThemeTokens {
  id: string
  name: string
  isDark: boolean
  // Holistic UI chrome colors
  activityBarBg: string
  sideBarBg: string
  editorBg: string
  tabsBg: string
  terminalBg: string
  statusBarBg: string
  titleBarBg: string
  borderColor: string
  accentColor: string
}

export const POPULAR_THEMES: ThemeTokens[] = [
  {
    id: 'vscode-dark-modern',
    name: 'Dark Modern',
    isDark: true,
    activityBarBg: '#181818',
    sideBarBg: '#181818',
    editorBg: '#1f1f1f',
    tabsBg: '#181818',
    terminalBg: '#181818',
    statusBarBg: '#181818',
    titleBarBg: '#181818',
    borderColor: '#2b2b2b',
    accentColor: '#0078d4'
  },
  {
    id: 'omnidev-zinc',
    name: 'Obsidian Zinc',
    isDark: true,
    activityBarBg: '#0d0f13',
    sideBarBg: '#101217',
    editorBg: '#14171d',
    tabsBg: '#101217',
    terminalBg: '#111419',
    statusBarBg: '#0d0f13',
    titleBarBg: '#101217',
    borderColor: '#1f232c',
    accentColor: '#4c8bf5'
  },
  {
    id: 'jellyfish',
    name: 'JellyFish (Extension)',
    isDark: true,
    activityBarBg: '#000028',
    sideBarBg: '#000025',
    editorBg: '#00002c',
    tabsBg: '#000028',
    terminalBg: '#00002c',
    statusBarBg: '#a00060',
    titleBarBg: '#000028',
    borderColor: '#1a1a45',
    accentColor: '#da0093'
  },
  {
    id: 'tokyo-night',
    name: 'Tokyo Night',
    isDark: true,
    activityBarBg: '#16161e',
    sideBarBg: '#16161e',
    editorBg: '#1a1b26',
    tabsBg: '#16161e',
    terminalBg: '#1a1b26',
    statusBarBg: '#1f2335',
    titleBarBg: '#16161e',
    borderColor: '#292e42',
    accentColor: '#7aa2f7'
  },
  {
    id: 'tokyo-night-storm',
    name: 'Tokyo Night Storm',
    isDark: true,
    activityBarBg: '#1f2335',
    sideBarBg: '#1f2335',
    editorBg: '#24283b',
    tabsBg: '#1f2335',
    terminalBg: '#24283b',
    statusBarBg: '#1a1b26',
    titleBarBg: '#1f2335',
    borderColor: '#292e42',
    accentColor: '#7aa2f7'
  },
  {
    id: 'dracula',
    name: 'Dracula Official',
    isDark: true,
    activityBarBg: '#21222c',
    sideBarBg: '#21222c',
    editorBg: '#282a36',
    tabsBg: '#191a21',
    terminalBg: '#282a36',
    statusBarBg: '#191a21',
    titleBarBg: '#21222c',
    borderColor: '#44475a',
    accentColor: '#bd93f9'
  },
  {
    id: 'one-dark-pro',
    name: 'One Dark Pro',
    isDark: true,
    activityBarBg: '#21252b',
    sideBarBg: '#21252b',
    editorBg: '#282c34',
    tabsBg: '#21252b',
    terminalBg: '#282c34',
    statusBarBg: '#21252b',
    titleBarBg: '#21252b',
    borderColor: '#181a1f',
    accentColor: '#61afef'
  },
  {
    id: 'night-owl',
    name: 'Night Owl',
    isDark: true,
    activityBarBg: '#011627',
    sideBarBg: '#011627',
    editorBg: '#011627',
    tabsBg: '#01111d',
    terminalBg: '#011627',
    statusBarBg: '#011627',
    titleBarBg: '#011627',
    borderColor: '#0b2942',
    accentColor: '#82aaff'
  },
  {
    id: 'nord',
    name: 'Nord',
    isDark: true,
    activityBarBg: '#2e3440',
    sideBarBg: '#2e3440',
    editorBg: '#2e3440',
    tabsBg: '#242933',
    terminalBg: '#2e3440',
    statusBarBg: '#3b4252',
    titleBarBg: '#2e3440',
    borderColor: '#434c5e',
    accentColor: '#88c0d0'
  },
  {
    id: 'cobalt2',
    name: 'Cobalt2',
    isDark: true,
    activityBarBg: '#15232d',
    sideBarBg: '#15232d',
    editorBg: '#193549',
    tabsBg: '#122738',
    terminalBg: '#193549',
    statusBarBg: '#15232d',
    titleBarBg: '#15232d',
    borderColor: '#0d3a58',
    accentColor: '#ffc600'
  },
  {
    id: 'monokai',
    name: 'Monokai Pro',
    isDark: true,
    activityBarBg: '#1e1f1c',
    sideBarBg: '#1e1f1c',
    editorBg: '#272822',
    tabsBg: '#1e1f1c',
    terminalBg: '#272822',
    statusBarBg: '#414339',
    titleBarBg: '#1e1f1c',
    borderColor: '#3e3d32',
    accentColor: '#a6e22e'
  },
  {
    id: 'github-dark',
    name: 'GitHub Dark',
    isDark: true,
    activityBarBg: '#24292e',
    sideBarBg: '#1f2428',
    editorBg: '#24292e',
    tabsBg: '#1f2428',
    terminalBg: '#24292e',
    statusBarBg: '#24292e',
    titleBarBg: '#1f2428',
    borderColor: '#1b1f23',
    accentColor: '#2188ff'
  },
  {
    id: 'solarized-dark',
    name: 'Solarized Dark',
    isDark: true,
    activityBarBg: '#00212b',
    sideBarBg: '#00212b',
    editorBg: '#002b36',
    tabsBg: '#00212b',
    terminalBg: '#002b36',
    statusBarBg: '#002b36',
    titleBarBg: '#00212b',
    borderColor: '#073642',
    accentColor: '#268bd2'
  },
  {
    id: 'twilight',
    name: 'Twilight',
    isDark: true,
    activityBarBg: '#141414',
    sideBarBg: '#141414',
    editorBg: '#141414',
    tabsBg: '#0d0d0d',
    terminalBg: '#141414',
    statusBarBg: '#141414',
    titleBarBg: '#0d0d0d',
    borderColor: '#232323',
    accentColor: '#cda869'
  },
  {
    id: 'vs-dark',
    name: 'VS Code Dark+ (Default)',
    isDark: true,
    activityBarBg: '#333333',
    sideBarBg: '#252526',
    editorBg: '#1e1e1e',
    tabsBg: '#2d2d2d',
    terminalBg: '#1e1e1e',
    statusBarBg: '#007acc',
    titleBarBg: '#3c3c3c',
    borderColor: '#252526',
    accentColor: '#007acc'
  }
]

const THEME_MAP: Record<string, any> = {
  'omnidev-zinc': githubDark,
  jellyfish,
  'tokyo-night': tokyoNight,
  'tokyo-night-storm': tokyoNightStorm,
  dracula,
  monokai,
  'github-dark': githubDark,
  'github-light': githubLight,
  'night-owl': nightOwl,
  nord,
  cobalt2,
  'solarized-dark': solarizedDark,
  'solarized-light': solarizedLight,
  'tomorrow-night': tomorrowNight,
  'one-dark-pro': oneDarkPro,
  twilight
}

export function registerAllThemes(monaco: Monaco) {
  try {
    monaco.editor.defineTheme('vscode-dark-modern', {
      base: 'vs-dark',
      inherit: true,
      rules: [],
      colors: {
        'editor.background': '#1f1f1f',
        'editor.foreground': '#cccccc',
        'editor.lineHighlightBackground': '#282828',
        'editor.lineHighlightBorder': '#2b2b2b',
        'editor.selectionBackground': '#264f78',
        'editorLineNumber.foreground': '#6e7681',
        'editorLineNumber.activeForeground': '#cccccc',
        'editorIndentGuide.background1': '#404040',
        'editorCursor.foreground': '#ffffff'
      }
    })
  } catch (e) {
    console.warn('Could not define theme vscode-dark-modern:', e)
  }
  for (const [id, themeData] of Object.entries(THEME_MAP)) {
    try {
      monaco.editor.defineTheme(id, {
        base: themeData.type === 'light' ? 'vs' : 'vs-dark',
        inherit: true,
        rules: (themeData.tokenColors || []).flatMap((tc: any) => {
          const scopes = Array.isArray(tc.scope) ? tc.scope : (tc.scope ? [tc.scope] : [])
          return scopes.map((scope: string) => ({
            token: scope,
            foreground: tc.settings?.foreground?.replace('#', ''),
            fontStyle: tc.settings?.fontStyle
          }))
        }),
        colors: themeData.colors || {}
      })
    } catch (e) {
      console.warn(`Could not define theme ${id}:`, e)
    }
  }
}

export function applyMonacoTheme(monaco: Monaco, themeId: string) {
  registerAllThemes(monaco)
  monaco.editor.setTheme(themeId)
}
