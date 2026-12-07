import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { localeHtmlLang, translations, type Locale, type Translation } from '../i18n/translations'

export type ThemePreference = 'light' | 'dark' | 'system'
export type ResolvedTheme = 'light' | 'dark'
/** 图谱节点标签显示方式：全称（label）或简称（short，缺失时回退全称） */
export type NodeLabelMode = 'full' | 'short'

const THEME_KEY = 'soul-graph:theme'
const LOCALE_KEY = 'soul-graph:locale'
const NODE_LABEL_KEY = 'soul-graph:node-label-mode'

interface PreferencesValue {
  themePreference: ThemePreference
  resolvedTheme: ResolvedTheme
  setThemePreference: (theme: ThemePreference) => void
  locale: Locale
  setLocale: (locale: Locale) => void
  nodeLabelMode: NodeLabelMode
  setNodeLabelMode: (mode: NodeLabelMode) => void
  t: Translation
}

const PreferencesContext = createContext<PreferencesValue | null>(null)

function readThemePreference(): ThemePreference {
  try {
    const value = window.localStorage.getItem(THEME_KEY)
    return value === 'light' || value === 'dark' || value === 'system' ? value : 'system'
  } catch {
    return 'system'
  }
}

function readLocale(): Locale {
  try {
    return window.localStorage.getItem(LOCALE_KEY) === 'en' ? 'en' : 'zh'
  } catch {
    return 'zh'
  }
}

function readNodeLabelMode(): NodeLabelMode {
  try {
    return window.localStorage.getItem(NODE_LABEL_KEY) === 'short' ? 'short' : 'full'
  } catch {
    return 'full'
  }
}

function systemTheme(): ResolvedTheme {
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [themePreference, setThemePreferenceState] = useState<ThemePreference>(readThemePreference)
  const [systemResolved, setSystemResolved] = useState<ResolvedTheme>(systemTheme)
  const [locale, setLocaleState] = useState<Locale>(readLocale)
  const [nodeLabelMode, setNodeLabelModeState] = useState<NodeLabelMode>(readNodeLabelMode)

  const resolvedTheme: ResolvedTheme =
    themePreference === 'system' ? systemResolved : themePreference

  useEffect(() => {
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const onChange = () => setSystemResolved(media.matches ? 'dark' : 'light')
    onChange()
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [])

  useEffect(() => {
    document.documentElement.dataset.theme = resolvedTheme
    document.documentElement.style.colorScheme = resolvedTheme
  }, [resolvedTheme])

  useEffect(() => {
    document.documentElement.lang = localeHtmlLang[locale]
    document.title = translations[locale].documentTitle
  }, [locale])

  const setThemePreference = useCallback((theme: ThemePreference) => {
    setThemePreferenceState(theme)
    try {
      window.localStorage.setItem(THEME_KEY, theme)
    } catch {
      // 隐私模式等场景下无法持久化时，仅保留本次会话内的选择
    }
  }, [])

  const setLocale = useCallback((nextLocale: Locale) => {
    setLocaleState(nextLocale)
    try {
      window.localStorage.setItem(LOCALE_KEY, nextLocale)
    } catch {
      // 隐私模式等场景下无法持久化时，仅保留本次会话内的选择
    }
  }, [])

  const setNodeLabelMode = useCallback((mode: NodeLabelMode) => {
    setNodeLabelModeState(mode)
    try {
      window.localStorage.setItem(NODE_LABEL_KEY, mode)
    } catch {
      // 隐私模式等场景下无法持久化时，仅保留本次会话内的选择
    }
  }, [])

  const value = useMemo<PreferencesValue>(
    () => ({
      themePreference,
      resolvedTheme,
      setThemePreference,
      locale,
      setLocale,
      nodeLabelMode,
      setNodeLabelMode,
      t: translations[locale],
    }),
    [themePreference, resolvedTheme, setThemePreference, locale, setLocale, nodeLabelMode, setNodeLabelMode],
  )

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>
}

export function usePreferences(): PreferencesValue {
  const ctx = useContext(PreferencesContext)
  if (!ctx) throw new Error('usePreferences 必须在 PreferencesProvider 内使用')
  return ctx
}
