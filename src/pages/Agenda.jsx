import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { apagarHorario, useConfig, useHorarios, useOrcamentos, usePedidos } from '../dados'
import { brl } from '../lib/calculo'
import { agruparAgenda, horaBR, semData } from '../lib/agenda'
import { STATUS, numeroFmt } from '../lib/orcamento'
import ErroDados from '../components/ErroDados'
import HorariosFolha from '../components/HorariosFolha'
import PedidosAgenda from '../components/PedidosAgenda'
import { Icone } from '../components/Icone'
import { agruparHorarios, faixaHorario } from '../lib/agendamento'
import { mensagemDados } from '../lib/erros'

const resumoServicos = (o) => (o.itens ?? []).map((i) => (i.quantidade > 1 ? `${i.quantidade}× ${i.nome}` : i.nome)).join(', ')

export default function Agenda() {
  const { itens, carregando, erro } = useOrcamentos()
  const { config } = useConfig()
  const horarios = useHorarios()
  const pedidos = usePedidos()
  const [abrindo, setAbrindo] = useState(false)
  const [msgHorario, setMsgHorario] = useState('')
  const inicioHoje = useMemo(() => { const d = new Date(); d.setHours(0, 0, 0, 0); return d.getTime() }, [])
  const pedidosFuturos = useMemo(() => pedidos.itens.filter((p) => p.inicio >= inicioHoje), [pedidos.itens, inicioHoje])
  const livres = useMemo(() => agruparHorarios(horarios.itens.filter((h) => h.reservado === false)), [horarios.itens])
  const totalLivres = livres.reduce((n, g) => n + g.itens.length, 0)

  async function apagar(id) {
    setMsgHorario('')
    try { await apagarHorario(id) } catch (e) { setMsgHorario(mensagemDados(e)) }
  }
  const grupos = useMemo(() => agruparAgenda(itens), [itens])
  const aprovados = useMemo(() => semData(itens), [itens])

  return (
    <>
      <h1 className="tit">Agenda</h1>
      <ErroDados erro={erro} />
      {!erro && carregando && <p className="m">Carregando…</p>}

      {!erro && (
        <div className="k">
          <b>Agendamento pelo cliente</b>
          <span className="m">
            {config?.paginaSlug
              ? `${totalLivres} ${totalLivres === 1 ? 'horário livre' : 'horários livres'} no seu link.`
              : 'Crie o nome do seu link em Configurações para os clientes poderem agendar.'}
          </span>
          <div className="linha-botoes">
            <button type="button" className="b" onClick={() => setAbrindo(true)}><Icone nome="mais" tamanho={20} />Abrir horários</button>
            {!config?.paginaSlug && <Link className="b g2" to="/mais/configuracoes">Abrir Configurações</Link>}
          </div>
        </div>
      )}
      <ErroDados erro={horarios.erro || pedidos.erro} />

      {!erro && pedidosFuturos.length > 0 && <PedidosAgenda pedidos={pedidosFuturos} empresa={config?.empresa} />}

      {!erro && !carregando && grupos.length === 0 && aprovados.length === 0 && pedidosFuturos.length === 0 && (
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

      {!erro && livres.length > 0 && (
        <section className="agenda-grupo">
          <h2 className="sec">Horários livres para clientes</h2>
          {livres.map((g) => (
            <div key={g.chave} className="k">
              <b>{g.rotulo}</b>
              <ul className="lista">
                {g.itens.map((h) => (
                  <li key={h.id} className="horario-linha">
                    <span>{faixaHorario(h)}</span>
                    <button type="button" className="ib" aria-label={`Apagar o horário ${faixaHorario(h)} de ${g.rotulo}`} onClick={() => apagar(h.id)}>
                      <Icone nome="lixo" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          {msgHorario && <p className="erro" role="alert">{msgHorario}</p>}
        </section>
      )}

      {abrindo && <HorariosFolha existentes={horarios.itens} aoFechar={() => setAbrindo(false)} />}
    </>
  )
}
