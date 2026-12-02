import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import { SeniorModeProvider } from './context/SeniorModeContext'
import { LanguageProvider } from './context/LanguageContext'
import './styles/index.css'

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <LanguageProvider>
      <SeniorModeProvider>
        <BrowserRouter>
          <App />
        </BrowserRouter>
      </SeniorModeProvider>
    </LanguageProvider>
  </StrictMode>,
)
