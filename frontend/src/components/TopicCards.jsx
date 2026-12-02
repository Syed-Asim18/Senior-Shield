import { useBundle } from '../context/LanguageContext'

export default function TopicCards({ topics, selectedId, onSelect, onShowAll }) {
  const { edu } = useBundle()
  return (
    <section className="section section--tight" aria-labelledby="topics-title">
      <div className="container">
        <h2 id="topics-title">{edu.topicsTitle}</h2>
        {topics.length === 0 ? (
          <div className="callout callout--caution" role="status">
            <p>{edu.noResults}</p>
            <button type="button" className="btn btn--secondary" onClick={onShowAll}>{edu.showAll}</button>
          </div>
        ) : (
          <>
            {!selectedId && <p className="section-subtitle">{edu.chooseTopic}</p>}
            <ul className="scam-grid">
              {topics.map((topic) => {
                const selected = topic.id === selectedId
                return (
                  <li key={topic.id}>
                    <button
                      type="button"
                      className={`scam-option${selected ? ' is-selected' : ''}`}
                      aria-pressed={selected}
                      onClick={() => onSelect(topic.id)}
                    >
                      <span className="scam-option__icon" aria-hidden="true">{topic.icon}</span>
                      <span className="scam-option__text">
                        <span className="scam-option__title">{topic.title}</span>
                        <span className="scam-option__desc">{topic.summary}</span>
                      </span>
                      {selected && <span className="scam-option__tick">{edu.selected}</span>}
                    </button>
                  </li>
                )
              })}
            </ul>
          </>
        )}
      </div>
    </section>
  )
}
