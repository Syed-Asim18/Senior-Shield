import { useEffect, useRef } from 'react'
import QuickQuiz from './QuickQuiz'
import { useBundle } from '../context/LanguageContext'

export default function TopicLesson({ topic }) {
  const headingRef = useRef(null)
  const { edu: EDU_TEXT } = useBundle()

  // When a topic is chosen, bring its lesson into view and move focus to the heading.
  useEffect(() => {
    headingRef.current?.focus({ preventScroll: true })
    headingRef.current?.scrollIntoView({ block: 'start' })
  }, [topic.id])

  return (
    <section className="section section--tight" aria-labelledby="lesson-title">
      <div className="container">
        <article className="guidance lesson">
          <h2 id="lesson-title" ref={headingRef} tabIndex={-1} className="guidance__title">
            <span aria-hidden="true">{topic.icon}</span> {topic.title}
          </h2>

          <div className="guidance__block">
            <h3>{EDU_TEXT.whatIsIt}</h3>
            <p className="guidance__intro">{topic.whatItIs}</p>
          </div>

          <div className="guidance__block">
            <h3>{EDU_TEXT.howItWorks}</h3>
            <ol className="step-list">
              {topic.howItWorks.map((step) => <li key={step}>{step}</li>)}
            </ol>
          </div>

          <div className="guidance__block">
            <h3>{EDU_TEXT.warningSigns}</h3>
            <ul className="check-list check-list--caution">
              {topic.warningSigns.map((sign) => <li key={sign}>{sign}</li>)}
            </ul>
          </div>

          <div className="callout callout--info lesson__key">
            <strong>{topic.keyPoint.title}</strong>
            <p>{topic.keyPoint.text}</p>
          </div>

          <div className="guidance__block">
            <h3>{EDU_TEXT.exampleTitle}</h3>
            <figure className="message-example">
              <figcaption>{EDU_TEXT.exampleLabel}</figcaption>
              <blockquote>“{topic.example.message}”</blockquote>
            </figure>
            <h4>{EDU_TEXT.whySuspicious}</h4>
            <ul className="check-list check-list--caution">
              {topic.example.whySuspicious.map((reason) => <li key={reason}>{reason}</li>)}
            </ul>
            <div className="callout callout--info">
              <strong>{EDU_TEXT.safeResponse}</strong>
              <p>{topic.example.safeResponse}</p>
            </div>
          </div>

          <div className="guidance__columns">
            <div className="guidance__block guidance__block--safe">
              <h3>{EDU_TEXT.doTitle} <span className="lesson__sub">{EDU_TEXT.doSubtitle}</span></h3>
              <ul className="check-list check-list--safe">
                {topic.doItems.map((item) => <li key={item}>{item}</li>)}
              </ul>
            </div>
            <div className="guidance__block guidance__block--danger">
              <h3>{EDU_TEXT.dontTitle} <span className="lesson__sub">{EDU_TEXT.dontSubtitle}</span></h3>
              <ul className="check-list check-list--danger">
                {topic.dontItems.map((item) => <li key={item}>{item}</li>)}
              </ul>
            </div>
          </div>

          <QuickQuiz key={topic.id} quiz={topic.quiz} />
        </article>
      </div>
    </section>
  )
}
