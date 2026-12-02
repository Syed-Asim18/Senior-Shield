import { useBundle } from '../context/LanguageContext'

export default function ScamTypeSelector({ selectedId, onSelect }) {
  const { ui, emergency } = useBundle()
  return (
    <section className="section section--tight" aria-labelledby="what-happened-title">
      <div className="container">
        <h2 id="what-happened-title">{ui.emergency.whatHappened}</h2>
        <p className="section-subtitle">{ui.emergency.chooseClosest}</p>
        <ul className="scam-grid">
          {emergency.scamTypes.map((scam) => {
            const selected = scam.id === selectedId
            return (
              <li key={scam.id}>
                <button
                  type="button"
                  className={`scam-option${selected ? ' is-selected' : ''}`}
                  aria-pressed={selected}
                  onClick={() => onSelect(scam.id)}
                >
                  <span className="scam-option__icon" aria-hidden="true">{scam.icon}</span>
                  <span className="scam-option__text">
                    <span className="scam-option__title">{scam.title}</span>
                    <span className="scam-option__desc">{scam.description}</span>
                  </span>
                  {selected && <span className="scam-option__tick">{ui.emergency.selected}</span>}
                </button>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
