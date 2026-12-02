import { useBundle } from '../context/LanguageContext'

const ICONS = { strong: '🔴', medium: '🟠', minor: '🟡' }

export default function IndicatorList({ indicators }) {
  const { ui } = useBundle()
  const t = ui.verifier
  if (indicators.length === 0) {
    return <p className="callout callout--info">{t.noSigns}</p>
  }
  return (
    <ul className="indicator-list">
      {indicators.map((item) => (
        <li key={item.id} className={`indicator indicator--${item.severity}`}>
          <div className="indicator__top">
            <h4 className="indicator__title">
              <span aria-hidden="true">{ICONS[item.severity]}</span> {item.title}
            </h4>
            <span className="indicator__points">{t.points(item.score)}</span>
          </div>
          <p className="indicator__kind">{item.kind === 'combination' ? t.together : t.sev[item.severity]}</p>
          <p className="indicator__text">{item.explanation}</p>
          {item.details && (
            <ul className="indicator__details">
              {item.details.map((d) => <li key={d}>{d}</li>)}
            </ul>
          )}
        </li>
      ))}
    </ul>
  )
}
