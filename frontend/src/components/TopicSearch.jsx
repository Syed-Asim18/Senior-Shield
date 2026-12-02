import { useBundle } from '../context/LanguageContext'

export default function TopicSearch({ query, onQueryChange, category, onCategoryChange, resultCount }) {
  const { edu, learn } = useBundle()
  return (
    <section className="section section--tight" aria-labelledby="search-title">
      <div className="container">
        <h2 id="search-title">{edu.searchTitle}</h2>
        <div className="search-row">
          <input
            id="topic-search"
            type="search"
            className="search-input"
            aria-labelledby="search-title"
            placeholder={edu.searchPlaceholder}
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            autoComplete="off"
            spellCheck={false}
          />
          {query && (
            <button type="button" className="btn btn--secondary search-clear" onClick={() => onQueryChange('')}>
              {edu.searchClear}
            </button>
          )}
        </div>

        <div className="chips" role="group" aria-label={edu.categoriesLabel}>
          {learn.categories.map((c) => (
            <button
              key={c.id}
              type="button"
              className={`chip${c.id === category ? ' is-active' : ''}`}
              aria-pressed={c.id === category}
              onClick={() => onCategoryChange(c.id)}
            >
              {c.label}
            </button>
          ))}
        </div>
        <p className="results-count" role="status">{edu.topicCount(resultCount)}</p>
      </div>
    </section>
  )
}
