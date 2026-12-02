import { useBundle } from '../../context/LanguageContext'

// Official links for the Complaint Toolkit and the Scam Safety Cards. `ids` are keys of OFFICIAL_LINKS.
// The helpline is a phone link; the others open the official website in a new tab.
export default function OfficialLinks({ ids, headingId, title, lead }) {
  const { ui, toolkit } = useBundle()
  const t = ui.toolkit
  return (
    <section className="tk-links" aria-labelledby={headingId}>
      <h3 id={headingId}>{title ?? t.linksTitle}</h3>
      {lead !== false && <p>{lead ?? t.linksLead}</p>}
      <ul className="tk-links__list">
        {ids.map((id) => {
          const link = toolkit.links[id]
          const text = t.links[id]
          return (
            <li key={id} className="tk-link">
              <h4 className="tk-link__name">{text.name}</h4>
              <p>{text.text}</p>
              {link.tel ? (
                <a className="btn btn--call" href={`tel:${link.tel}`}>
                  <span aria-hidden="true">📞</span> {t.callNumber(link.tel)}
                </a>
              ) : (
                <a className="btn btn--secondary" href={link.url} target="_blank" rel="noopener noreferrer">
                  {t.openLink}<span className="visually-hidden"> — {text.name} ({ui.common.newTab})</span>
                </a>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
