import { useAuth } from '../auth'

export default function Mais() {
  const { user, logout } = useAuth()
  return (
    <>
      <div className="k"><b>Catálogo</b><span className="m">Serviços e produtos. Em construção.</span></div>
      <div className="k"><b>Configurações</b><span className="m">Valor da hora, margem e notificações. Em construção.</span></div>
      <div className="k">
        <span className="m">{user.email}</span>
        <button className="b g2" onClick={logout}>Sair</button>
      </div>
    </>
  )
}
