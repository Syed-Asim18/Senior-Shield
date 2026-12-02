import { useEffect, useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import Brand from './Brand'
import { useBundle } from '../context/LanguageContext'

export default function Navbar() {
  const [open, setOpen] = useState(false)
  const { pathname } = useLocation()
  const { nav, ui } = useBundle()

  // Close the mobile menu after navigating.
  useEffect(() => setOpen(false), [pathname])

  // Close the mobile menu with the Escape key.
  useEffect(() => {
    if (!open) return undefined
    const onKey = (e) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <header className="navbar">
      <div className="container navbar__inner">
        <Brand />
        <button
          type="button"
          className="navbar__toggle"
          aria-expanded={open}
          aria-controls="primary-nav"
          onClick={() => setOpen((v) => !v)}
        >
          <span aria-hidden="true">{open ? '✕' : '☰'}</span>
          <span>{open ? ui.common.close : ui.common.menu}</span>
        </button>
        <nav id="primary-nav" className={`navbar__nav${open ? ' is-open' : ''}`} aria-label={ui.common.mainNav}>
          <ul>
            {nav.items.map((item) => (
              <li key={item.path}>
                <NavLink to={item.path} end={item.path === '/'} className="navbar__link">
                  {item.label}
                </NavLink>
              </li>
            ))}
            {nav.secondary.map((item) => (
              <li key={item.path} className="navbar__item--mobile-only">
                <NavLink to={item.path} className="navbar__link">{item.label}</NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  )
}
