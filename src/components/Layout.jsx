import { Link, NavLink, Outlet } from 'react-router-dom'
import { Icone, Marca } from './Icone'

const ABAS = [
  ['/', 'Hoje', 'home'],
  ['/orcar', 'Orçar', 'doc'],
  ['/agenda', 'Agenda', 'cal'],
  ['/painel', 'Painel', 'chart'],
  ['/mais', 'Mais', 'menu'],
]

export default function Layout() {
  return (
    <div className="app">
      <header className="tb">
        <Link to="/" className="marca" aria-label="J.H.F Estética, tela inicial">
          <Marca />
          <span className="lg lg-cromo">J.H.F Estética</span>
        </Link>
      </header>
      <main className="c"><Outlet /></main>
      <nav className="n" aria-label="Principal">
        {ABAS.map(([to, nome, icone]) => (
          <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => (isActive ? 'on' : '')}>
            <span className="ic"><Icone nome={icone} /></span>
            {nome}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
