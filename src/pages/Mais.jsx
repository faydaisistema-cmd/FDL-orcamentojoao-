import { Link } from 'react-router-dom'
import { useAuth } from '../auth'
import { Icone } from '../components/Icone'

function Linha({ icone, titulo, texto, para }) {
  return (
    <Link to={para} className="linha-nav">
      <span className="icone-linha"><Icone nome={icone} /></span>
      <span className="corpo">
        <b>{titulo}</b>
        <span className="m">{texto}</span>
      </span>
      <Icone nome="chevron" tamanho={20} />
    </Link>
  )
}

export default function Mais() {
  const { user, logout } = useAuth()

  return (
    <>
      <h1 className="tit">Mais</h1>
      <div className="lista-nav">
        <Linha icone="doc" titulo="Clientes" texto="Dados, histórico e satisfação de cada cliente." para="/mais/clientes" />
        <Linha icone="tag" titulo="Catálogo" texto="Serviços e produtos, com o preço sugerido de cada serviço." para="/mais/catalogo" />
        <Linha icone="engrenagem" titulo="Configurações" texto="Valor da hora e margem padrão." para="/mais/configuracoes" />
      </div>
      <div className="k">
        <span className="m">Conta: {user.email}</span>
        <button className="b g2" onClick={logout}>Sair</button>
      </div>
    </>
  )
}
