import { useState } from 'react'
import { useAuth } from '../auth'
import Tutorial from '../components/Tutorial'

export default function Mais() {
  const { user, logout } = useAuth()
  const [verPassos, setVerPassos] = useState(false)

  if (verPassos) {
    return (
      <Tutorial embutido rotuloFinal="Fechar" rotuloPular="Fechar" aoTerminar={() => setVerPassos(false)} />
    )
  }

  return (
    <>
      <div className="k">
        <b>Primeiros passos</b>
        <span className="m">Para que serve o app e quais dados salvar primeiro.</span>
        <button className="b" onClick={() => setVerPassos(true)}>Ver o passo a passo</button>
      </div>
      <div className="k"><b>Catálogo</b><span className="m">Serviços e produtos. Em construção.</span></div>
      <div className="k"><b>Configurações</b><span className="m">Valor da hora, margem e notificações. Em construção.</span></div>
      <div className="k">
        <span className="m">{user.email}</span>
        <button className="b g2" onClick={logout}>Sair</button>
      </div>
    </>
  )
}
