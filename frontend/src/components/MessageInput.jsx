import { useBundle } from '../context/LanguageContext'

export const MAX_MESSAGE_LENGTH = 5000

export default function MessageInput({ value, onChange, onCheck, onClear, error, notice, textareaRef }) {
  const { ui } = useBundle()
  const t = ui.verifier
  return (
    <section className="section section--tight" aria-labelledby="input-title">
      <div className="container">
        <div className="message-box">
          <h2 id="input-title" className="visually-hidden">{t.inputTitle}</h2>
          <label htmlFor="message-text" className="message-box__label">{t.label}</label>
          <textarea
            id="message-text"
            ref={textareaRef}
            className={`message-box__input${error ? ' has-error' : ''}`}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={t.placeholder}
            maxLength={MAX_MESSAGE_LENGTH}
            rows={8}
            autoComplete="off"
            spellCheck={false}
            aria-invalid={error ? 'true' : undefined}
            aria-describedby={`message-hint${error ? ' message-error' : ''}`}
          />
          <p id="message-hint" className="message-box__hint">
            {t.charCount(value.length, MAX_MESSAGE_LENGTH)} {t.privacy}
          </p>

          {error && (
            <p id="message-error" className="field-error" role="alert">
              <span aria-hidden="true">⚠️</span> {error}
            </p>
          )}
          <p className="visually-hidden" role="status">{notice}</p>
          {notice && <p className="message-box__notice" aria-hidden="true">{notice}</p>}

          <div className="verifier-actions">
            <button type="button" className="btn btn--primary" onClick={onCheck}>
              <span aria-hidden="true">🔍</span> {t.check}
            </button>
            <button type="button" className="btn btn--secondary" onClick={onClear}>
              {t.clear}
            </button>
          </div>
        </div>
      </div>
    </section>
  )
}
