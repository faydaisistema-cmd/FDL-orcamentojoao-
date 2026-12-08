import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useOrcamentos } from '../dados'
import { brl } from '../lib/calculo'
import { agruparAgenda, horaBR, semData } from '../lib/agenda'
import { STATUS, numeroFmt } from '../lib/orcamento'
import ErroDados from '../components/ErroDados'

const resumoServicos = (o) => (o.itens ?? []).map((i) => (i.quantidade > 1 ? `${i.quantidade}× ${i.nome}` : i.nome)).join(', ')

export default function Agenda() {
  const { itens, carregando, erro } = useOrcamentos()
  const grupos = useMemo(() => agruparAgenda(itens), [itens])
  const aprovados = useMemo(() => semData(itens), [itens])

  return (
    <>
      <h1 className="tit">Agenda</h1>
      <ErroDados erro={erro} />
      {!erro && carregando && <p className="m">Carregando…</p>}

      {!erro && !carregando && grupos.length === 0 && aprovados.length === 0 && (
        <div className="vazio">
          <b>Nada marcado</b>
          <span className="m">Quando o cliente aprovar um orçamento, marque o dia e a hora aqui.</span>
          <Link className="b" to="/orcar">Ver orçamentos</Link>
        </div>
      )}

      {!erro && aprovados.length > 0 && (
        <section className="agenda-grupo">
          <h2 className="sec">Aprovados, falta marcar o dia</h2>
          <ul className="lista">
            {aprovados.map((o) => (
              <li key={o.id}>
                <Link to={`/orcar/${o.id}`} className="item">
                  <span className="item-texto">
                    <span className="nome">{o.cliente?.nome}</span>
                    <span className="m">{resumoServicos(o)}</span>
                    <span className="chip">Agendar</span>
                  </span>
                  <span className="preco">{brl(o.totais?.total ?? 0)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {!erro && grupos.map((g) => (
        <section className="agenda-grupo" key={g.chave}>
          <h2 className={`sec${g.chave === 'atrasados' ? ' atraso' : ''}`}>{g.rotulo}</h2>
          <ul className="lista">
            {g.itens.map((o) => (
              <li key={o.id}>
                <Link to={`/orcar/${o.id}`} className="item">
                  <span className="item-texto">
                    <span className="nome">{horaBR(o.quando)} · {o.cliente?.nome}</span>
                    <span className="m">{resumoServicos(o)}</span>
                    <span className="chip">{STATUS[o.status]} · Nº {numeroFmt(o.numero)}</span>
                  </span>
                  <span className="preco">{brl(o.totais?.total ?? 0)}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  )
}
