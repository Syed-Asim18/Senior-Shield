import { useEffect, useRef } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import SeniorModeBar from './SeniorModeBar'
import Navbar from './Navbar'
import Footer from './Footer'
import { useBundle } from '../context/LanguageContext'

export default function Layout() {
  const { pathname } = useLocation()
  const { ui } = useBundle()
  const isFirstLoad = useRef(true)

  // Start every new page at the top and move focus to the main content,
  // so keyboard and screen-reader users know the page has changed.
  // Skipped on the very first load so the skip link and menu stay first in the Tab order.
  useEffect(() => {
    if (isFirstLoad.current) {
      isFirstLoad.current = false
      return
    }
    window.scrollTo(0, 0)
    document.getElementById('main-content')?.focus({ preventScroll: true })
  }, [pathname])

  return (
    <>
      <a className="skip-link" href="#main-content">{ui.common.skip}</a>
      <SeniorModeBar />
      <Navbar />
      <main id="main-content" tabIndex={-1}>
        <Outlet />
      </main>
      <Footer />
    </>
  )
}
