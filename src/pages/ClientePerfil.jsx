import { useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useClientes, useOrcamentos, usePesquisas } from '../dados'
import { brl, paraMs } from '../lib/calculo'
import { resumoCliente } from '../lib/clientes'
import { STATUS, dataBR, numeroFmt } from '../lib/orcamento'
import { CRITERIOS, mediaNotas } from '../lib/pesquisa'
import { pesquisasVigentes, urlWhatsApp } from '../lib/pesquisa'
import { Icone } from '../components/Icone'
import ErroDados from '../components/ErroDados'

export default function ClientePerfil() {
  const { id } = useParams()
  const clientes = useClientes()
  const orcs = useOrcamentos()
  const pesq = usePesquisas()
  const cliente = clientes.itens.find((c) => c.id === id)
  const r = useMemo(() => resumoCliente(id, orcs.itens, pesquisasVigentes(pesq.itens, orcs.itens)), [id, orcs.itens, pesq.itens])
  const respostas = pesq.itens.filter((p) => p.clienteId === id && p.respondidaEm != null)
    .sort((a, b) => (paraMs(b.respondidaEm) ?? 0) - (paraMs(a.respondidaEm) ?? 0))
  const erro = clientes.erro || orcs.erro // a satisfação falhar não derruba o perfil

  const voltar = <Link to="/mais/clientes" className="voltar"><Icone nome="voltar" tamanho={20} />Clientes</Link>
  if (erro) return <>{voltar}<ErroDados erro={erro} /></>
  if (clientes.carregando) return <>{voltar}<p className="m">Carregando…</p></>
  if (!cliente) return <>{voltar}<div className="vazio"><b>Cliente não encontrado</b><Link className="b" to="/mais/clientes">Ver clientes</Link></div></>

  return (
    <>
      {voltar}
      <h1 className="tit">{cliente.nome}</h1>
      <div className="k">
        <span>{cliente.telefone || 'Sem telefone cadastrado'}</span>
        {cliente.telefone && (
          <a className="b g2" href={urlWhatsApp(cliente.telefone, '')} target="_blank" rel="noreferrer">Chamar no WhatsApp</a>
        )}
      </div>

      <div className="g-painel">
        <div className="k"><span className="m">Serviços concluídos</span><b className="num">{r.concluidos}</b></div>
        <div className="k"><span className="m">Total gasto</span><b className="num">{brl(r.totalGasto)}</b></div>
      </div>
      {r.ultimaVisita && <p className="m">Último serviço em {dataBR(r.ultimaVisita)}.</p>}

      <section className="k">
        <h2 className="sec">Satisfação</h2>
        {pesq.erro ? (
          <span className="m">Não foi possível carregar a satisfação agora.</span>
        ) : r.satisfacao.respondidas === 0 ? (
          <span className="m">{r.satisfacao.enviadas ? 'Pesquisa enviada, ainda sem resposta.' : 'Nenhuma pesquisa enviada ainda. Ela é criada quando você conclui um serviço.'}</span>
        ) : respostas.map((p) => (
          <div className="resp" key={p.id}>
            <b className="num">{mediaNotas(p.notas)?.toString().replace('.', ',')} de 5</b>
            <span className="m">{CRITERIOS.map((c) => `${c.rotulo}: ${p.notas[c.id]}`).join(' · ')}</span>
            {p.comentario && <q>{p.comentario}</q>}
            <span className="m">Respondida em {dataBR(paraMs(p.respondidaEm))}</span>
          </div>
        ))}
      </section>

      <section className="agenda-grupo">
        <h2 className="sec">Orçamentos</h2>
        {r.orcamentos.length === 0 && <p className="m">Nenhum orçamento para este cliente.</p>}
        <ul className="lista">
          {r.orcamentos.map((o) => (
            <li key={o.id}>
              <Link to={`/orcar/${o.id}`} className="item">
                <span className="item-texto">
                  <span className="nome">Nº {numeroFmt(o.numero)}</span>
                  <span className="m">{(o.itens ?? []).map((i) => i.nome).join(', ')}</span>
                  <span className="chip">{STATUS[o.status] ?? o.status}</span>
                </span>
                <span className="preco">{brl(o.totais?.total ?? 0)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}
