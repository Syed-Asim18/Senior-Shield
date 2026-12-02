import { useBundle } from '../context/LanguageContext'

// A bar that fills from 0 to 100. The score and category are always written out as text too.
export default function RiskMeter({ score, level }) {
  const { ui, verifier } = useBundle()
  const valueText = ui.verifier.meterValue(score, level.label)
  return (
    <div className="meter">
      <div
        className={`meter__track meter__track--${level.id}`}
        role="meter"
        aria-label={ui.verifier.meterLabel}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={score}
        aria-valuetext={valueText}
      >
        <div className="meter__fill" style={{ width: `${Math.max(score, 2)}%` }} />
        {[20, 40, 60, 80].map((tick) => (
          <span key={tick} className="meter__tick" style={{ left: `${tick}%` }} aria-hidden="true" />
        ))}
      </div>
      <div className="meter__ends" aria-hidden="true"><span>0</span><span>100</span></div>
      <ul className="meter__scale" aria-hidden="true">
        {verifier.levels.map((l) => (
          <li key={l.id} className={l.id === level.id ? 'is-current' : ''}>{l.label}</li>
        ))}
      </ul>
    </div>
  )
}
