import { Link } from 'react-router-dom'
import { OFFICIAL_CYBERCRIME_PORTAL } from '../data/helpline'
import { useBundle } from '../context/LanguageContext'

export default function OfficialHelpCard() {
  const { ui, helpline } = useBundle()
  const t = ui.emergency
  return (
    <section className="section section--tight" aria-labelledby="official-title">
      <div className="container">
        <h2 id="official-title">{t.officialTitle}</h2>
        <div className="official-grid">
          <div className="official-card official-card--call">
            <h3>{helpline.title}</h3>
            <p className="official-card__number" aria-label="1930">{helpline.number}</p>
            <a className="btn btn--call" href={`tel:${helpline.number}`}>
              <span aria-hidden="true">📞</span> {t.callNumber(helpline.number)}
            </a>
          </div>

          <div className="official-card">
            <h3>{t.portalTitle}</h3>
            {OFFICIAL_CYBERCRIME_PORTAL ? (
              <a className="btn btn--primary" href={OFFICIAL_CYBERCRIME_PORTAL} target="_blank" rel="noopener noreferrer">
                {t.openPortal}
              </a>
            ) : (
              <p className="callout callout--caution">{t.portalPending}</p>
            )}
            <p>{helpline.note}</p>
          </div>
        </div>

        <p className="disclaimer-note">{t.disclaimer}</p>

        <div className="emergency-return">
          <Link to="/help" className="btn btn--secondary">{t.moreHelp}</Link>
          <Link to="/learn" className="btn btn--secondary">{t.learnNext}</Link>
          <Link to="/" className="btn btn--primary">{t.returnHome}</Link>
        </div>
      </div>
    </section>
  )
}
