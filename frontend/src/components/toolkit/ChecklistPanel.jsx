import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { GROUPS, TAGS } from '../../data/toolkitData.js'
import { useBundle } from '../../context/LanguageContext'
import { buildChecklistText } from '../../utils/checklistText'
import OfficialLinks from './OfficialLinks'

// The interactive checklist for one incident category. The parent keeps the ticks in memory only
// (never in storage), keyed by category, so a different category never shows another one's ticks.
export default function ChecklistPanel({ category, ticked, onToggle, onReset }) {
  const { ui, toolkit } = useBundle()
  const t = ui.toolkit
  const headingRef = useRef(null)
  const boxRef = useRef(null)
  const [message, setMessage] = useState('')
  const [showBox, setShowBox] = useState(false)

  // Move focus to the new checklist heading when a category is chosen.
  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true })
    headingRef.current?.scrollIntoView({ block: 'start' })
  }, [category.id])

  useEffect(() => {
    if (showBox) boxRef.current?.select()
  }, [showBox])

  const allIds = GROUPS.flatMap((g) => category.groups[g])
  const total = allIds.length
  const done = allIds.filter((id) => ticked.has(id)).length
  const percent = total ? Math.round((done / total) * 100) : 0
  const status = done === 0 ? 'none' : done === total ? 'ready' : 'progress'
  const statusText = { none: t.statusNone, progress: t.statusProgress, ready: t.statusReady }[status]

  const plainText = buildChecklistText({ category, items: toolkit.items, ticked, ui, links: toolkit.links })

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(plainText)
      setShowBox(false)
      setMessage(t.copied)
    } catch {
      setShowBox(true)
      setMessage(t.copyFail)
    }
  }
  const reset = () => {
    onReset()
    setShowBox(false)
    setMessage(t.resetDone)
  }

  return (
    <section className="section section--tight" aria-labelledby="tk-checklist-title">
      <div className="container">
        <article className="tk-panel">
          <div className="tk-print-head">
            <p><strong>SeniorShield</strong> · {t.copyHeading}</p>
            <p>{t.copyDate}: ____ / ____ / ________</p>
            <p>{t.disclaimer}</p>
          </div>

          <h2 id="tk-checklist-title" ref={headingRef} tabIndex={-1} className="tk-panel__title">
            <span aria-hidden="true">{category.icon}</span> {category.title}
          </h2>
          <p className="tk-panel__intro">{category.intro}</p>
          <div className="callout callout--info"><p>{category.note}</p></div>

          <div className="tk-progress">
            <div className="tk-progress__head">
              <p className="tk-progress__count" id="tk-progress-label">{t.count(done, total)}</p>
              <p className={`tk-status tk-status--${status}`}>{status === 'ready' ? '✔ ' : ''}{statusText}</p>
            </div>
            <div
              className="tk-bar"
              role="progressbar"
              aria-labelledby="tk-progress-label"
              aria-valuemin={0}
              aria-valuemax={total}
              aria-valuenow={done}
              aria-valuetext={`${t.count(done, total)}. ${statusText}`}
            >
              <div className={`tk-bar__fill tk-bar__fill--${status}`} style={{ width: `${percent}%` }} />
            </div>
            <p className="tk-progress__note">{status === 'ready' ? t.readyNote : t.startNow}</p>
          </div>

          <details className="tk-legend">
            <summary>{t.legendTitle}</summary>
            <ul>
              {TAGS.map((tag) => (
                <li key={tag}><span className={`tk-tag tk-tag--${tag}`}>{t.tags[tag]}</span></li>
              ))}
            </ul>
            <p>{t.tagNote}</p>
          </details>

          {GROUPS.map((group) => {
            const ids = category.groups[group]
            if (!ids.length) return null
            const headId = `tk-group-${group}`
            return (
              <section key={group} className="tk-group" aria-labelledby={headId}>
                <h3 id={headId}>{t.groups[group]}</h3>
                <ul className="tk-items">
                  {ids.map((id) => {
                    const item = toolkit.items[id]
                    const checked = ticked.has(id)
                    return (
                      <li key={id} className={`tk-item${checked ? ' is-done' : ''}`}>
                        <label className="tk-item__label">
                          <input type="checkbox" checked={checked} onChange={() => onToggle(id)} />
                          <span className="tk-item__body">
                            <span className="tk-item__text">{item.text}</span>
                            <span className={`tk-tag tk-tag--${item.tag}`}>{t.tags[item.tag]}</span>
                          </span>
                        </label>
                        {item.hint && (
                          <details className="tk-hint">
                            <summary>{t.howToFind}</summary>
                            <p>{item.hint}</p>
                          </details>
                        )}
                      </li>
                    )
                  })}
                </ul>
              </section>
            )
          })}

          <div className="tk-actions" role="group" aria-label={t.printTitle}>
            <button type="button" className="btn btn--secondary" onClick={reset}>{t.reset}</button>
            <button type="button" className="btn btn--secondary" onClick={copy}>{t.copy}</button>
            <button type="button" className="btn btn--secondary" onClick={() => window.print()}>{t.print}</button>
          </div>
          <p className="tk-actions__help">{t.printHelp}</p>
          <p className="tk-message" role="status" aria-live="polite">{message}</p>
          {showBox && (
            <textarea ref={boxRef} className="tk-copybox" readOnly rows={10} value={plainText} aria-label={t.copyBoxLabel} />
          )}

          {category.ifActed.length > 0 && (
            <section className="tk-acted" aria-labelledby="tk-acted-title">
              <h3 id="tk-acted-title">{t.ifActedTitle}</h3>
              <p>{t.ifActedLead}</p>
              {category.ifActed.map((entry) => (
                <details key={entry.id} className="tk-acted__item">
                  <summary>{entry.title}</summary>
                  <ol className="step-list">{entry.steps.map((s) => <li key={s}>{s}</li>)}</ol>
                </details>
              ))}
            </section>
          )}

          <section className="tk-next" aria-labelledby="tk-next-title">
            <h3 id="tk-next-title">{t.nextTitle}</h3>
            <ol className="step-list">
              {[...(category.next ?? []), ...t.nextBase].map((s) => <li key={s}>{s}</li>)}
            </ol>
          </section>

          <OfficialLinks ids={category.links} headingId="tk-links-title" />

          {category.safetyCard && (
            <Link to={`/safety-cards?card=${category.safetyCard}`} className="btn btn--primary tk-panel__card-link">
              {t.safetyCard}
            </Link>
          )}

          <p className="tk-disclaimer callout callout--caution">{t.disclaimer}</p>
        </article>
      </div>
    </section>
  )
}
