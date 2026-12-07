import { useState } from 'react'
import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './auth'
import Layout from './components/Layout'
import Tutorial, { tutorialJaVisto, marcarTutorialVisto } from './components/Tutorial'
import Login from './pages/Login'
import Hoje from './pages/Hoje'
import Orcar from './pages/Orcar'
import Agenda from './pages/Agenda'
import Painel from './pages/Painel'
import Mais from './pages/Mais'
import Catalogo from './pages/Catalogo'
import Configuracoes from './pages/Configuracoes'

export default function App() {
  const { user } = useAuth()
  const [, atualizar] = useState(0)
  if (user === undefined) return <p className="m" style={{ padding: 24 }}>Carregando…</p>
  if (!user) return <Login />

  // Quem já estava logado e nunca viu o passo a passo vê uma vez, antes de usar o app.
  // Depois ele fica sempre disponível em Mais > Primeiros passos.
  if (!tutorialJaVisto()) {
    return (
      <Tutorial
        rotuloFinal="Entendi, abrir o app"
        rotuloPular="Pular"
        aoTerminar={() => {
          marcarTutorialVisto()
          atualizar((n) => n + 1)
        }}
      />
    )
  }

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Hoje />} />
        <Route path="/orcar" element={<Orcar />} />
        <Route path="/agenda" element={<Agenda />} />
        <Route path="/painel" element={<Painel />} />
        <Route path="/mais" element={<Mais />} />
        <Route path="/mais/catalogo" element={<Catalogo />} />
        <Route path="/mais/configuracoes" element={<Configuracoes />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
