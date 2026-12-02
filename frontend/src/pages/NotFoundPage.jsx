import { Link } from 'react-router-dom'
import { useBundle } from '../context/LanguageContext'

export default function NotFoundPage() {
  const { ui } = useBundle()
  return (
    <section className="section">
      <div className="container container--narrow">
        <div className="notfound-card">
          <h1>{ui.notFound.title}</h1>
          <p>{ui.notFound.text}</p>
          <Link to="/" className="btn btn--primary">{ui.common.backHome}</Link>
        </div>
      </div>
    </section>
  )
}
