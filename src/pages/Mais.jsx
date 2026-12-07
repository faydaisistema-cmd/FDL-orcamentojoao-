import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth'
import Tutorial from '../components/Tutorial'
import { Icone } from '../components/Icone'

function Linha({ icone, titulo, texto, para, aoClicar }) {
  const dentro = (
    <>
      <span className="icone-linha"><Icone nome={icone} /></span>
      <span className="corpo">
        <b>{titulo}</b>
        <span className="m">{texto}</span>
      </span>
      <Icone nome="chevron" tamanho={20} />
    </>
  )
  return para
    ? <Link to={para} className="linha-nav">{dentro}</Link>
    : <button type="button" className="linha-nav" onClick={aoClicar}>{dentro}</button>
}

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
      <h1 className="tit">Mais</h1>
      <div className="lista-nav">
        <Linha icone="tag" titulo="Catálogo" texto="Serviços e produtos, com o preço sugerido de cada serviço." para="/mais/catalogo" />
        <Linha icone="engrenagem" titulo="Configurações" texto="Valor da hora e margem padrão." para="/mais/configuracoes" />
        <Linha icone="livro" titulo="Primeiros passos" texto="Para que serve o app e quais dados salvar." aoClicar={() => setVerPassos(true)} />
      </div>
      <div className="k">
        <span className="m">Conta: {user.email}</span>
        <button className="b g2" onClick={logout}>Sair</button>
      </div>
    </>
  )
}
