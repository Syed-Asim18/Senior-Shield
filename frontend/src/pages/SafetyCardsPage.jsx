import { useSearchParams } from 'react-router-dom'
import SafetyCard from '../components/SafetyCard'
import { useBundle } from '../context/LanguageContext'

// Scam Safety Cards: twelve scenario-based cards that replace generic Do's and Don'ts.
export default function SafetyCardsPage() {
  const { ui, cards } = useBundle()
  const t = ui.cards
  const [params, setParams] = useSearchParams()
  const index = cards.findIndex((c) => c.id === params.get('card'))
  const card = cards[index]
  const choose = (id) => setParams({ card: id }, { replace: true })

  return (
    <>
      <section className="learn-hero" aria-labelledby="sc-page-title">
        <div className="container">
          <p className="badge badge--safe">{t.badge}</p>
          <h1 id="sc-page-title">{t.title}</h1>
          <p className="learn-hero__lead">{t.lead}</p>
          <p className="learn-hero__reassure">{t.reassure}</p>
        </div>
      </section>

      <section className="section section--tight" aria-labelledby="sc-choose-title">
        <div className="container">
          <h2 id="sc-choose-title">{t.chooseTitle}</h2>
          <p className="section-subtitle">{t.chooseLead}</p>
          <ul className="scam-grid">
            {cards.map((c) => {
              const selected = card?.id === c.id
              return (
                <li key={c.id}>
                  <button type="button" className={`scam-option${selected ? ' is-selected' : ''}`} aria-pressed={selected} onClick={() => choose(c.id)}>
                    <span className="scam-option__icon" aria-hidden="true">{c.icon}</span>
                    <span className="scam-option__text">
                      <span className="scam-option__title">{c.title}</span>
                      <span className="scam-option__desc">{c.summary}</span>
                    </span>
                    {selected && <span className="scam-option__tick">{t.selected}</span>}
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      </section>

      {card && (
        <SafetyCard
          key={card.id}
          card={card}
          prev={cards[(index + cards.length - 1) % cards.length]}
          next={cards[(index + 1) % cards.length]}
          onSelect={choose}
        />
      )}

      <section className="section section--tight">
        <div className="container"><p className="disclaimer-note">{ui.footer.disclaimer}</p></div>
      </section>
    </>
  )
}
