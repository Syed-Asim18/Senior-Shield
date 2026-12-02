import { useBundle } from '../context/LanguageContext'

export default function EmergencyHeader() {
  const { ui, helpline } = useBundle()
  const t = ui.emergency
  return (
    <section className="emergency-header" aria-labelledby="emergency-title">
      <div className="container">
        <p className="badge badge--danger">{t.badge}</p>
        <h1 id="emergency-title">{t.title}</h1>
        <p className="emergency-header__lead">{t.lead}</p>
        <a className="btn btn--primary" href={`tel:${helpline.number}`}>
          <span aria-hidden="true">📞</span> {t.callNumber(helpline.number)}
        </a>
      </div>
    </section>
  )
}
