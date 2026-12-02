import { useState } from 'react'
import { useBundle } from '../context/LanguageContext'

// One question per topic. The answer is checked at once and explained in words.
// The parent gives this component a new key for each topic, so it starts fresh.
export default function QuickQuiz({ quiz }) {
  const [chosenId, setChosenId] = useState(null)
  const { edu, ui } = useBundle()
  const answered = chosenId !== null
  const correct = chosenId === quiz.correctId

  return (
    <div className="quiz">
      <h3 id="quiz-title">{edu.quizTitle}</h3>
      <p id="quiz-question" className="quiz__question">{quiz.question}</p>
      <div role="group" aria-labelledby="quiz-question">
        <ul className="quiz__options">
          {quiz.options.map((option, index) => {
            const isChosen = option.id === chosenId
            const state = isChosen ? (correct ? 'is-correct' : 'is-wrong') : ''
            return (
              <li key={option.id}>
                <button
                  type="button"
                  className={`quiz-option ${state}`}
                  aria-pressed={isChosen}
                  onClick={() => setChosenId(option.id)}
                >
                  <span className="quiz-option__letter" aria-hidden="true">{ui.common.letters[index]}</span>
                  <span className="quiz-option__text">{option.text}</span>
                  {isChosen && (
                    <span className="quiz-option__mark">{correct ? edu.quizCorrectMark : edu.quizWrongMark}</span>
                  )}
                </button>
              </li>
            )
          })}
        </ul>
      </div>
      <div className="quiz__feedback" role="status" aria-live="polite">
        {answered && (
          <div className={`callout ${correct ? 'callout--info' : 'callout--caution'}`}>
            <p><strong>{correct ? edu.quizCorrect : edu.quizWrong}</strong></p>
            <p>{correct ? quiz.correctFeedback : quiz.incorrectFeedback}</p>
            {!correct && <p>{edu.quizTryAgain}</p>}
          </div>
        )}
      </div>
    </div>
  )
}
