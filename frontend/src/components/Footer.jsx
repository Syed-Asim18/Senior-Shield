import { Link } from 'react-router-dom'
import Brand from './Brand'
import { useBundle } from '../context/LanguageContext'

export default function Footer() {
  const { nav, ui } = useBundle()
  return (
    <footer className="footer">
      <div className="container footer__inner">
        <div className="footer__about">
          <Brand light />
          <p>{ui.footer.about}</p>
        </div>
        <nav aria-label={ui.common.footerNav}>
          <ul className="footer__links">
            {[...nav.items, ...nav.secondary].map((item) => (
              <li key={item.path}>
                <Link to={item.path}>{item.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="container">
        <p className="footer__disclaimer">{ui.footer.disclaimer}</p>
      </div>
    </footer>
  )
}
