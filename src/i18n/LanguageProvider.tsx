import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react'
import { translations, type Dict, type Lang } from './translations'

const STORAGE_KEY = 'black-hole-language'
const DEFAULT_LANG: Lang = 'en'

/** Safe localStorage read (handles privacy modes / SSR). */
function readStoredLang(): Lang {
  try {
    const v = localStorage.getItem(STORAGE_KEY)
    if (v === 'en' || v === 'ua') return v
  } catch {
    /* ignore */
  }
  return DEFAULT_LANG
}

type LanguageContextValue = {
  lang: Lang
  setLang: (lang: Lang) => void
  /** The full dictionary for the active language. */
  t: Dict
}

const LanguageContext = createContext<LanguageContextValue | null>(null)

/**
 * Wraps the app and provides the active language + its dictionary. Selection is
 * persisted to localStorage ("black-hole-language") and defaults to English.
 */
export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>(readStoredLang)

  const setLang = useCallback((next: Lang) => {
    setLangState(next)
    try {
      localStorage.setItem(STORAGE_KEY, next)
    } catch {
      /* ignore */
    }
  }, [])

  const value = useMemo<LanguageContextValue>(
    () => ({ lang, setLang, t: translations[lang] }),
    [lang, setLang],
  )

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

/** Access the active language, its dictionary (`t`), and the setter. */
export function useI18n(): LanguageContextValue {
  const ctx = useContext(LanguageContext)
  if (!ctx) throw new Error('useI18n must be used within a LanguageProvider')
  return ctx
}
