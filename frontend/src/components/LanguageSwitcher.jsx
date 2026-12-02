import { useBundle, useLanguage } from '../context/LanguageContext'
import { LANGUAGES } from '../data/i18n/index.js'

// Two real buttons, one per language. Each name is written in its own language and script.
export default function LanguageSwitcher() {
  const { lang, setLang } = useLanguage()
  const { ui } = useBundle()
  return (
    <div className="lang-switch" role="group" aria-label={ui.language.label}>
      {LANGUAGES.map((l) => (
        <button
          key={l.code}
          type="button"
          lang={l.code}
          className={`lang-switch__btn${l.code === lang ? ' is-active' : ''}`}
          aria-pressed={l.code === lang}
          onClick={() => setLang(l.code)}
        >
          {l.label}
        </button>
      ))}
    </div>
  )
}
