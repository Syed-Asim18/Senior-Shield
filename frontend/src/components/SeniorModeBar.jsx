import { useSeniorMode } from '../context/SeniorModeContext'
import { useBundle } from '../context/LanguageContext'
import LanguageSwitcher from './LanguageSwitcher'

// A slim bar above the navbar: language choice, plus the Senior Mode switch with a clear ON/OFF label.
export default function SeniorModeBar() {
  const { seniorMode, toggleSeniorMode } = useSeniorMode()
  const { ui } = useBundle()
  return (
    <div className={`senior-bar${seniorMode ? ' is-on' : ''}`} role="region" aria-label={`${ui.language.label} · ${ui.senior.label}`}>
      <div className="container senior-bar__inner">
        <p className="senior-bar__status">{seniorMode ? ui.senior.statusOn : ui.senior.hintOff}</p>
        <LanguageSwitcher />
        <button
          type="button"
          role="switch"
          aria-checked={seniorMode}
          className="senior-bar__switch"
          onClick={toggleSeniorMode}
        >
          <span aria-hidden="true">👓</span>
          <span>{ui.senior.label}: {seniorMode ? ui.senior.on : ui.senior.off}</span>
          <span className="senior-bar__pill" aria-hidden="true"><span className="senior-bar__knob" /></span>
        </button>
      </div>
    </div>
  )
}
