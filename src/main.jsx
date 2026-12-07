import React from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { configurado, variaveisFaltando } from './firebase'
import { AuthProvider } from './auth'
import App from './App'
import { ConfigFaltando, CapturaErros } from './components/Avisos'
import '@fontsource/barlow/latin-400.css'
import '@fontsource/barlow/latin-500.css'
import '@fontsource/barlow/latin-600.css'
import '@fontsource/barlow-condensed/latin-600.css'
import '@fontsource/barlow-condensed/latin-700.css'
import './styles.css'

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <CapturaErros>
      {configurado ? (
        <BrowserRouter>
          <AuthProvider>
            <App />
          </AuthProvider>
        </BrowserRouter>
      ) : (
        <ConfigFaltando faltando={variaveisFaltando} />
      )}
    </CapturaErros>
  </React.StrictMode>
)
