import { useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import MessageInput from '../components/MessageInput'
import RiskResult from '../components/RiskResult'
import ExampleMessages from '../components/ExampleMessages'
import ScannerTabs from '../components/ScannerTabs'
import { analyzeMessage } from '../utils/messageAnalyzer'
import { combine } from '../utils/hybridEngine'
import { analyzeCombined } from '../services/api'
import { useBundle } from '../context/LanguageContext'

export default function MessageVerifierPage() {
  const { ui, verifier } = useBundle()
  const t = ui.verifier
  const [message, setMessage] = useState('')
  const [checkedMessage, setCheckedMessage] = useState(null) // the text that was checked, or null
  const [checkCount, setCheckCount] = useState(0)
  const [showEmpty, setShowEmpty] = useState(false)
  const [exampleId, setExampleId] = useState(null)
  const textareaRef = useRef(null)
  // Extra checks from the Python backend: null (none yet) | { ok, data } | { ok: false, error }.
  const [backend, setBackend] = useState(null)
  const [loading, setLoading] = useState(false)
  const abortRef = useRef(null)

  // The rule-based result is worked out first, instantly and in this browser. It is the only
  // thing shown if the backend is unavailable. The language only changes the words.
  const ruleResult = useMemo(
    () => (checkedMessage === null ? null : analyzeMessage(checkedMessage, verifier)),
    [checkedMessage, verifier],
  )
  const result = useMemo(
    () => (ruleResult ? combine(ruleResult, loading ? null : backend, verifier) : null),
    [ruleResult, backend, loading, verifier],
  )

  useEffect(() => () => abortRef.current?.abort(), [])
  const cancelExtra = () => { abortRef.current?.abort(); abortRef.current = null; setBackend(null); setLoading(false) }

  // Editing the text hides the old result so it never describes a different message.
  const handleChange = (value) => {
    setMessage(value)
    setCheckedMessage(null)
    setShowEmpty(false)
    setExampleId(null)
    cancelExtra()
  }

  const handleCheck = () => {
    setExampleId(null)
    if (message.trim() === '') {
      setCheckedMessage(null)
      setShowEmpty(true)
      textareaRef.current?.focus()
      return
    }
    setShowEmpty(false)
    setCheckedMessage(message)
    setCheckCount((n) => n + 1)
    // Ask the backend for the ML spam prediction and the link analysis. If it fails, the
    // rule-based result above simply stays on screen.
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    setBackend(null)
    setLoading(true)
    analyzeCombined(message, { signal: controller.signal }).then((res) => {
      if (controller.signal.aborted) return
      setBackend(res)
      setLoading(false)
    })
  }

  const handleClear = () => {
    handleChange('')
    textareaRef.current?.focus()
  }

  // Fills the box but does not check it, so the person stays in control.
  const handlePickExample = (example) => {
    setMessage(example.text)
    setCheckedMessage(null)
    cancelExtra()
    setShowEmpty(false)
    setExampleId(example.id)
    textareaRef.current?.focus({ preventScroll: true })
    textareaRef.current?.scrollIntoView({ block: 'center' })
  }

  const example = verifier.examples.find((e) => e.id === exampleId)

  return (
    <>
      <section className="verifier-header" aria-labelledby="verifier-title">
        <div className="container">
          <p className="badge badge--caution">{t.badge}</p>
          <h1 id="verifier-title">{t.title}</h1>
          <p className="verifier-header__lead">{t.lead}</p>
          <ScannerTabs />
        </div>
      </section>

      <MessageInput
        value={message}
        onChange={handleChange}
        onCheck={handleCheck}
        onClear={handleClear}
        error={showEmpty ? t.emptyError : ''}
        notice={example ? t.exampleAdded(example.title) : ''}
        textareaRef={textareaRef}
      />

      {result && <RiskResult result={result} focusKey={checkCount} loading={loading} />}

      <ExampleMessages onPick={handlePickExample} />

      <section className="section section--tight" aria-labelledby="verifier-disclaimer-title">
        <div className="container">
          <div className="callout callout--info">
            <h2 id="verifier-disclaimer-title" className="callout__title">{t.rememberTitle}</h2>
            <p>{t.rememberText}</p>
            <p className="verifier-links">
              {t.nextLead} <Link to="/learn">{t.learnLink}</Link> · <Link to="/simulator">{t.practiceLink}</Link>
            </p>
          </div>
        </div>
      </section>
    </>
  )
}
