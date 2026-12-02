import { createContext, useContext, useEffect, useState } from 'react'

// Senior Mode is a global display setting. The choice is saved in this browser only
// (localStorage) so it stays on after refreshing or coming back later. Nothing is sent anywhere.
export const SENIOR_MODE_KEY = 'seniorShieldSeniorMode'

const SeniorModeContext = createContext({ seniorMode: false, toggleSeniorMode: () => {} })

function readSavedMode() {
  try {
    return window.localStorage.getItem(SENIOR_MODE_KEY) === 'on'
  } catch {
    return false // storage can be blocked; Senior Mode then simply works for this visit
  }
}

export function SeniorModeProvider({ children }) {
  const [seniorMode, setSeniorMode] = useState(readSavedMode)

  // The attribute on <html> is what the CSS in senior.css reacts to.
  useEffect(() => {
    document.documentElement.dataset.seniorMode = seniorMode ? 'on' : 'off'
    try {
      window.localStorage.setItem(SENIOR_MODE_KEY, seniorMode ? 'on' : 'off')
    } catch {
      // ignore: preference just will not be remembered
    }
  }, [seniorMode])

  const toggleSeniorMode = () => setSeniorMode((on) => !on)
  return (
    <SeniorModeContext.Provider value={{ seniorMode, toggleSeniorMode }}>{children}</SeniorModeContext.Provider>
  )
}

export function useSeniorMode() {
  return useContext(SeniorModeContext)
}
