import { Routes, Route, Navigate } from 'react-router-dom'
import { useAuth } from './auth'
import Layout from './components/Layout'
import Login from './pages/Login'
import Hoje from './pages/Hoje'
import Orcar from './pages/Orcar'
import OrcarNovo from './pages/OrcarNovo'
import OrcamentoDetalhe from './pages/OrcamentoDetalhe'
import Agenda from './pages/Agenda'
import Painel from './pages/Painel'
import Mais from './pages/Mais'
import Catalogo from './pages/Catalogo'
import Configuracoes from './pages/Configuracoes'
import Clientes from './pages/Clientes'
import ClientePerfil from './pages/ClientePerfil'
import Pesquisa from './pages/Pesquisa'

// A pesquisa de satisfação é a única página aberta sem login (o cliente responde pelo link).
export default function App() {
  return (
    <Routes>
      <Route path="/pesquisa/:token" element={<Pesquisa />} />
      <Route path="*" element={<AreaDoJoao />} />
    </Routes>
  )
}

function AreaDoJoao() {
  const { user } = useAuth()
  if (user === undefined) return <p className="m" style={{ padding: 24 }}>Carregando…</p>
  if (!user) return <Login />

  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Hoje />} />
        <Route path="/orcar" element={<Orcar />} />
        <Route path="/orcar/novo" element={<OrcarNovo />} />
        <Route path="/orcar/:id" element={<OrcamentoDetalhe />} />
        <Route path="/agenda" element={<Agenda />} />
        <Route path="/painel" element={<Painel />} />
        <Route path="/mais" element={<Mais />} />
        <Route path="/mais/catalogo" element={<Catalogo />} />
        <Route path="/mais/clientes" element={<Clientes />} />
        <Route path="/mais/clientes/:id" element={<ClientePerfil />} />
        <Route path="/mais/configuracoes" element={<Configuracoes />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
