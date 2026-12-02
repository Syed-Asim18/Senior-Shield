import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import ChecklistPanel from '../components/toolkit/ChecklistPanel'
import OfficialLinks from '../components/toolkit/OfficialLinks'
import { useBundle } from '../context/LanguageContext'

// Cybercrime Complaint Toolkit: choose what happened, then work through a checklist that fits.
// Ticks are kept in memory only (not saved anywhere), per category.
export default function ToolkitPage() {
  const { ui, toolkit } = useBundle()
  const t = ui.toolkit
  const [params, setParams] = useSearchParams()
  const [ticks, setTicks] = useState({}) // { categoryId: string[] of ticked item ids }

  const category = toolkit.categories.find((c) => c.id === params.get('type'))
  const ticked = new Set(category ? ticks[category.id] ?? [] : [])

  const choose = (id) => setParams({ type: id }, { replace: true })
  const toggle = (itemId) =>
    setTicks((prev) => {
      const current = new Set(prev[category.id] ?? [])
      if (current.has(itemId)) current.delete(itemId)
      else current.add(itemId)
      return { ...prev, [category.id]: [...current] }
    })
  const reset = () => setTicks((prev) => ({ ...prev, [category.id]: [] }))

  return (
    <>
      <section className="tk-hero" aria-labelledby="tk-title">
        <div className="container">
          <p className="badge badge--safe">{t.badge}</p>
          <h1 id="tk-title">{t.title}</h1>
          <p className="tk-hero__lead">{t.lead}</p>
          <p className="callout callout--caution tk-hero__disclaimer">{t.disclaimer}</p>
          <p className="tk-hero__small">{t.notGov} {t.anyTime}</p>
          <p className="tk-hero__small">{t.privacy}</p>
        </div>
      </section>

      <section className="section section--tight tk-picker" aria-labelledby="tk-choose-title">
        <div className="container">
          <h2 id="tk-choose-title">{t.chooseTitle}</h2>
          <p className="section-subtitle">{t.chooseLead}</p>
          <ul className="scam-grid">
            {toolkit.categories.map((c) => {
              const selected = category?.id === c.id
              return (
                <li key={c.id}>
                  <button type="button" className={`scam-option${selected ? ' is-selected' : ''}`} aria-pressed={selected} onClick={() => choose(c.id)}>
                    <span className="scam-option__icon" aria-hidden="true">{c.icon}</span>
                    <span className="scam-option__text">
                      <span className="scam-option__title">{c.title}</span>
                      <span className="scam-option__desc">{c.description}</span>
                    </span>
                    {selected && <span className="scam-option__tick">{t.selected}</span>}
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      </section>

      {category ? (
        <ChecklistPanel key={category.id} category={category} ticked={ticked} onToggle={toggle} onReset={reset} />
      ) : (
        <div className="section section--tight">
          <div className="container">
            <p className="callout callout--info">{t.emptyState}</p>
            <OfficialLinks ids={['helpline', 'portal', 'portalFaq', 'portalLogin']} headingId="tk-links-title" />
            <p className="tk-disclaimer callout callout--caution">{t.disclaimer}</p>
          </div>
        </div>
      )}

      <section className="section section--tight">
        <div className="container"><p className="disclaimer-note">{t.sources}</p></div>
      </section>
    </>
  )
}
