import { NavLink, Outlet } from 'react-router-dom'

const ICONES = {
  home: 'M3 11l9-8 9 8v9a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z',
  doc: 'M6 3h9l4 4v14H6z M12 11v6M9 14h6',
  cal: 'M3 7a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z M3 10h18M8 3v4M16 3v4',
  chart: 'M4 20V10M10 20V4M16 20v-8M22 20H2',
  menu: 'M4 6h16M4 12h16M4 18h16',
}
const ABAS = [
  ['/', 'Hoje', 'home'],
  ['/orcar', 'Orçar', 'doc'],
  ['/agenda', 'Agenda', 'cal'],
  ['/painel', 'Painel', 'chart'],
  ['/mais', 'Mais', 'menu'],
]

function Icone({ d }) {
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={d} />
    </svg>
  )
}

export default function Layout() {
  return (
    <div className="app">
      <header className="tb"><h1 className="lg">Estética do João</h1></header>
      <main className="c"><Outlet /></main>
      <nav className="n">
        {ABAS.map(([to, nome, icone]) => (
          <NavLink key={to} to={to} end={to === '/'} className={({ isActive }) => (isActive ? 'on' : '')}>
            <Icone d={ICONES[icone]} />
            {nome}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
