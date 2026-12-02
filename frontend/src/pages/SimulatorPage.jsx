import { useState } from 'react'
import ScenarioCard from '../components/ScenarioCard'
import SimulatorProgress from '../components/SimulatorProgress'
import SimulatorSummary from '../components/SimulatorSummary'
import { useBundle } from '../context/LanguageContext'

// Everything here lives in React state only: no answers are saved or sent anywhere.
export default function SimulatorPage() {
  const { sim: SIM_TEXT, scenarios: SCAM_SCENARIOS } = useBundle()
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState({}) // { scenarioId: choiceId }
  const [finished, setFinished] = useState(false)
  const [started, setStarted] = useState(false)

  const total = SCAM_SCENARIOS.length
  const scenario = SCAM_SCENARIOS[index]
  const completed = Object.keys(answers).length

  const handleAnswer = (scenarioId, choiceId) => {
    setAnswers((prev) => ({ ...prev, [scenarioId]: choiceId }))
    setStarted(true)
  }

  const handleNext = () => {
    if (index + 1 >= total) setFinished(true)
    else setIndex(index + 1)
  }

  const handleRestart = () => {
    setIndex(0)
    setAnswers({})
    setFinished(false)
    setStarted(false)
    window.scrollTo(0, 0)
  }

  return (
    <>
      <section className="sim-hero" aria-labelledby="sim-title">
        <div className="container">
          <p className="badge badge--safe">{SIM_TEXT.badge}</p>
          <h1 id="sim-title">{SIM_TEXT.title}</h1>
          <p className="sim-hero__lead">{SIM_TEXT.lead}</p>
          <p className="sim-hero__reassure">{SIM_TEXT.reassure}</p>
        </div>
      </section>

      <section className="section section--tight">
        <div className="container container--narrow">
          {finished ? (
            <SimulatorSummary scenarios={SCAM_SCENARIOS} answers={answers} onRestart={handleRestart} />
          ) : (
            <>
              <SimulatorProgress current={index + 1} completed={completed} total={total} />
              <ScenarioCard
                key={scenario.id}
                scenario={scenario}
                number={index + 1}
                total={total}
                choiceId={answers[scenario.id]}
                onAnswer={handleAnswer}
                onNext={handleNext}
                focusHeading={started}
              />
            </>
          )}
        </div>
      </section>
    </>
  )
}
