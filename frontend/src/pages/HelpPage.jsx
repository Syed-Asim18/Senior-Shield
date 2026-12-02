import { Link } from 'react-router-dom'
import { OFFICIAL_CYBERCRIME_PORTAL } from '../data/helpline'
import { OFFICIAL_SOURCES } from '../data/officialResources'
import { useBundle } from '../context/LanguageContext'

// The "What do I do now?" page: simple answers plus the official places to get help.
export default function HelpPage() {
  const { ui, helpline } = useBundle()
  const t = ui.help
  return (
    <>
      <section className="help-hero" aria-labelledby="help-title">
        <div className="container">
          <p className="badge badge--caution">{t.badge}</p>
          <h1 id="help-title">{t.title}</h1>
          <p className="help-hero__lead">{t.lead}</p>
          <p className="callout callout--info help-hero__disclaimer">{t.disclaimer}</p>
        </div>
      </section>

      <section className="section section--tight" aria-labelledby="official-title">
        <div className="container">
          <h2 id="official-title">{t.officialTitle}</h2>
          <div className="official-grid">
            <div className="official-card official-card--call">
              <h3>{t.helplineTitle}</h3>
              <p className="official-card__number" aria-label="1930">{helpline.number}</p>
              <p>{t.helplineText}</p>
              <a className="btn btn--call" href={`tel:${helpline.number}`}>
                <span aria-hidden="true">📞</span> {ui.emergency.callNumber(helpline.number)}
              </a>
            </div>
            <div className="official-card">
              <h3>{t.portalTitle}</h3>
              <p>{t.portalText}</p>
              {OFFICIAL_CYBERCRIME_PORTAL ? (
                <a className="btn btn--primary" href={OFFICIAL_CYBERCRIME_PORTAL} target="_blank" rel="noopener noreferrer">
                  {t.openPortal}
                </a>
              ) : (
                <p className="callout callout--caution">{t.portalPending}</p>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="section section--tight" aria-labelledby="tools-title">
        <div className="container">
          <h2 id="tools-title">{t.toolsTitle}</h2>
          <div className="official-grid">
            {t.tools.map((tool) => (
              <div key={tool.path} className="official-card">
                <h3><span aria-hidden="true">{tool.icon}</span> {tool.title}</h3>
                <p>{tool.text}</p>
                <Link to={tool.path} className="btn btn--primary">{tool.cta}</Link>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--tight" aria-labelledby="sections-title">
        <div className="container">
          <h2 id="sections-title">{t.sectionsTitle}</h2>
          <div className="help-sections">
            {t.sections.map((section) => (
              <article key={section.id} className="help-section" aria-labelledby={`help-${section.id}`}>
                <h3 id={`help-${section.id}`}><span aria-hidden="true">{section.icon}</span> {section.title}</h3>
                {section.id === 'scammed' ? (
                  <ol className="step-list">{section.items.map((item) => <li key={item}>{item}</li>)}</ol>
                ) : (
                  <ul className="check-list check-list--safe">{section.items.map((item) => <li key={item}>{item}</li>)}</ul>
                )}
                {section.note && <p className="callout callout--caution">{section.note}</p>}
                {section.cta && <Link to={section.cta.path} className="btn btn--secondary">{section.cta.label}</Link>}
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="section section--tight" aria-labelledby="sources-title">
        <div className="container">
          <h2 id="sources-title">{t.sourcesTitle}</h2>
          <p className="section-subtitle">{t.sourcesLead}</p>
          <ul className="sources">
            {OFFICIAL_SOURCES.map((source) => (
              <li key={source.id} className="source-card">
                <h3>{t.sources[source.id].name}</h3>
                <p>{t.sources[source.id].text}</p>
                <a className="btn btn--secondary" href={source.url} target="_blank" rel="noopener noreferrer">{t.openSite}</a>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="section section--tight" aria-labelledby="help-next-title">
        <div className="container">
          <h2 id="help-next-title">{t.journeyTitle}</h2>
          <div className="help-next">
            {t.journey.map((link) => <Link key={link.path} to={link.path} className="btn btn--secondary">{link.label}</Link>)}
          </div>
        </div>
      </section>
    </>
  )
}
