import { createContext, useContext, useEffect, useMemo, useState } from 'react'
import { DEFAULT_LANGUAGE, LANGUAGES, getBundle } from '../data/i18n/index.js'

// The chosen language is saved in this browser only (localStorage), like Senior Mode.
export const LANGUAGE_KEY = 'seniorShieldLanguage'

const LanguageContext = createContext({ lang: DEFAULT_LANGUAGE, setLang: () => {}, bundle: getBundle(DEFAULT_LANGUAGE) })

function readSavedLanguage() {
  try {
    const saved = window.localStorage.getItem(LANGUAGE_KEY)
    return LANGUAGES.some((l) => l.code === saved) ? saved : DEFAULT_LANGUAGE
  } catch {
    return DEFAULT_LANGUAGE
  }
}

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState(readSavedLanguage)

  // Keeps the page's language label correct for screen readers and saves the choice.
  useEffect(() => {
    document.documentElement.lang = lang
    const { brand } = getBundle(lang)
    document.title = `${brand.name} – ${brand.tagline}`
    try {
      window.localStorage.setItem(LANGUAGE_KEY, lang)
    } catch {
      // ignore: the choice just will not be remembered
    }
  }, [lang])

  const value = useMemo(() => ({ lang, setLang, bundle: getBundle(lang) }), [lang])
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
}

export function useLanguage() {
  return useContext(LanguageContext)
}

// All screen text and lesson content for the current language.
export function useBundle() {
  return useContext(LanguageContext).bundle
}
