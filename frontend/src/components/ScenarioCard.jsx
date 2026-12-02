import { useEffect, useRef, useState } from 'react'
import PhoneMessage from './PhoneMessage'
import ScenarioResult from './ScenarioResult'
import { useBundle } from '../context/LanguageContext'

export default function ScenarioCard({ scenario, number, total, choiceId, onAnswer, onNext, focusHeading }) {
  const headingRef = useRef(null)
  const { sim, ui } = useBundle()
  const answered = choiceId !== undefined
  const [focusOnOpen] = useState(focusHeading) // decided once, when this scenario opens

  // After "Try Another Scenario", start the new scenario at its heading.
  useEffect(() => {
    if (!focusOnOpen) return
    headingRef.current?.focus({ preventScroll: true })
    headingRef.current?.scrollIntoView({ block: 'start' })
  }, [focusOnOpen])

  const choose = (id) => {
    if (!answered) onAnswer(scenario.id, id)
  }

  return (
    <article className="sim-card" aria-labelledby="scenario-title">
      <h2 id="scenario-title" ref={headingRef} tabIndex={-1} className="sim-card__title">
        <span className="sim-card__category">{scenario.category}</span>
        {scenario.title}
      </h2>
      <PhoneMessage scenario={scenario} />

      <h3 id="scenario-question" className="sim-card__question">{sim.question}</h3>
      <div role="group" aria-labelledby="scenario-question">
        <ul className="quiz__options">
          {scenario.choices.map((choice, index) => {
            const isChosen = choice.id === choiceId
            const isBest = answered && !isChosen && choice.id === scenario.correctChoice
            const safeChoice = choice.id === scenario.correctChoice || choice.id === 'unsure'
            const state = isChosen ? (safeChoice ? 'is-correct' : 'is-wrong') : isBest ? 'is-best' : ''
            return (
              <li key={choice.id}>
                <button
                  type="button"
                  className={`quiz-option ${state}`}
                  aria-pressed={isChosen}
                  aria-disabled={answered ? 'true' : undefined}
                  onClick={() => choose(choice.id)}
                >
                  <span className="quiz-option__letter" aria-hidden="true">{ui.common.letters[index]}</span>
                  <span className="quiz-option__text">{choice.text}</span>
                  {isChosen && <span className="quiz-option__mark">{safeChoice ? sim.yourSafe : sim.yourRisky}</span>}
                  {isBest && <span className="quiz-option__mark">{sim.safestMark}</span>}
                </button>
              </li>
            )
          })}
        </ul>
      </div>

      {answered && (
        <ScenarioResult
          scenario={scenario}
          choiceId={choiceId}
          isLast={number === total}
          onNext={onNext}
        />
      )}
    </article>
  )
}
