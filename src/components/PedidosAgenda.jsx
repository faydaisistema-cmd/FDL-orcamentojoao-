import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { confirmarPedido, liberarHorario } from '../dados'
import { horaBR, rotuloDia } from '../lib/agenda'
import { STATUS_PEDIDO, mensagemConfirmacao } from '../lib/agendamento'
import { mensagemDados } from '../lib/erros'
import { urlWhatsApp } from '../lib/pesquisa'

// Pedidos feitos pelos clientes no link de agendamento.
export default function PedidosAgenda({ pedidos, empresa }) {
  const navegar = useNavigate()
  const [ocupado, setOcupado] = useState('')
  const [msg, setMsg] = useState('')
  const [liberando, setLiberando] = useState('')

  async function executar(id, fn) {
    setOcupado(id); setMsg('')
    try { await fn() } catch (e) { setMsg(mensagemDados(e)) }
    setOcupado(''); setLiberando('')
  }

  return (
    <section className="agenda-grupo">
      <h2 className="sec">Pedidos de clientes</h2>
      <ul className="lista">
        {pedidos.map((p) => (
          <li key={p.id} className="k pedido">
            <div className="pedido-topo">
              <b className="pedido-quando">{rotuloDia(p.inicio)}, {horaBR(p.inicio)}</b>
              <span className={`chip${p.status === 'pendente' ? ' am' : ''}`}>{STATUS_PEDIDO[p.status] ?? p.status}</span>
            </div>
            <b>{p.nome}</b>
            <span className="m">{p.telefone} · {p.servico}</span>
            {p.obs && <q className="m">{p.obs}</q>}

            <div className="linha-botoes">
              {p.status === 'pendente' && (
                <button type="button" className="b" disabled={ocupado === p.id} onClick={() => executar(p.id, () => confirmarPedido(p.id))}>Confirmar</button>
              )}
              <a className="b g2" target="_blank" rel="noreferrer"
                href={urlWhatsApp(p.telefone, mensagemConfirmacao({ nome: p.nome, inicio: p.inicio, empresa }))}>
                {p.status === 'pendente' ? 'Falar no WhatsApp' : 'Avisar no WhatsApp'}
              </a>
              <button type="button" className="b g2" onClick={() => navegar('/orcar/novo', { state: { nome: p.nome, telefone: p.telefone } })}>Fazer orçamento</button>
            </div>
            {liberando === p.id ? (
              <div className="confirma">
                <span>Liberar este horário? O pedido de {p.nome.split(' ')[0]} será apagado.</span>
                <div className="linha-botoes">
                  <button type="button" className="b g2" onClick={() => setLiberando('')}>Manter</button>
                  <button type="button" className="b" disabled={ocupado === p.id} onClick={() => executar(p.id, () => liberarHorario(p.id))}>Liberar horário</button>
                </div>
              </div>
            ) : (
              <button type="button" className="texto-btn" onClick={() => setLiberando(p.id)}>Liberar horário</button>
            )}
          </li>
        ))}
      </ul>
      {msg && <p className="erro" role="alert">{msg}</p>}
    </section>
  )
}
