import { Link } from 'react-router-dom'
import { useOrcamentos } from '../dados'
import { brl, paraMs } from '../lib/calculo'
import { STATUS, dataBR, numeroFmt } from '../lib/orcamento'
import { Icone } from '../components/Icone'
import ErroDados from '../components/ErroDados'

export default function Orcar() {
  const { itens, carregando, erro } = useOrcamentos()
  return (
    <>
      <h1 className="tit">Orçamentos</h1>
      <ErroDados erro={erro} />
      {!erro && (
        <>
          <Link to="/orcar/novo" className="b"><Icone nome="mais" tamanho={20} />Novo orçamento</Link>
          {carregando && <p className="m">Carregando…</p>}
          {!carregando && itens.length === 0 && (
            <div className="vazio">
              <b>Nenhum orçamento ainda</b>
              <span className="m">Escolha o cliente e os serviços. O app soma tudo e gera o PDF para enviar.</span>
            </div>
          )}
          <ul className="lista">
            {itens.map((o) => {
              const ms = paraMs(o.criadoEm)
              return (
                <li key={o.id}>
                  <Link to={`/orcar/${o.id}`} className="item">
                    <span className="item-texto">
                      <span className="nome">{o.cliente?.nome ?? 'Sem nome'}</span>
                      <span className="m">Nº {numeroFmt(o.numero)}{ms ? ` · ${dataBR(ms)}` : ''}</span>
                      <span className="chip">{STATUS[o.status] ?? o.status}</span>
                    </span>
                    <span className="preco">{brl(o.totais?.total ?? 0)}</span>
                  </Link>
                </li>
              )
            })}
          </ul>
        </>
      )}
    </>
  )
}
