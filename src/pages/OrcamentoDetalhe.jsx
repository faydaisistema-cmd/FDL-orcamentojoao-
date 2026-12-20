import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../auth'
import { agendarOrcamento, atualizarPagamento, atualizarStatus, concluirServico, criarPesquisa, usePesquisas, excluirOrcamento, useConfig, useOrcamentos } from '../dados'
import { brl, paraMs } from '../lib/calculo'
import { mensagemDados } from '../lib/erros'
import { ACAO_STATUS, STATUS, dataBR, numeroFmt, podeAgendar, proximosStatus, validadeAte } from '../lib/orcamento'
import { expirou, foiRespondida, linkPesquisa, origemDoLink, mediaNotas, mensagemPesquisa, urlWhatsApp, CRITERIOS } from '../lib/pesquisa'
import { horaBR, lerDataHora, paraCampos, rotuloDia } from '../lib/agenda'
import { duracaoMs, formatarDuracao, previstoMin, relogio } from '../lib/duracao'
import { Icone } from '../components/Icone'
import ErroDados from '../components/ErroDados'

// Cronômetro do serviço em andamento. Conta a partir do horário gravado em "Iniciar",
// então continua certo mesmo se o app for fechado e aberto de novo.
function Cronometro({ inicio, previsto }) {
  const [aberturaLocal] = useState(() => Date.now()) // enquanto o horário do servidor não chega
  const [agora, setAgora] = useState(() => Date.now())
  useEffect(() => {
    const t = setInterval(() => setAgora(Date.now()), 1000)
    return () => clearInterval(t)
  }, [])
  const base = inicio ?? aberturaLocal
  return (
    <section className="k cron" aria-label="Cronômetro do serviço">
      <span className="m">Serviço em andamento</span>
      <b className="cron-relogio num" role="timer">{relogio(agora - base)}</b>
      {previsto != null && <span className="m">Previsto: {formatarDuracao(previsto * 60000)}</span>}
    </section>
  )
}

export default function OrcamentoDetalhe() {
  const { id } = useParams()
  const { user } = useAuth()
  const navegar = useNavigate()
  const { itens, carregando, erro } = useOrcamentos()
  const { config } = useConfig()
  const pesquisas = usePesquisas()
  const [ocupado, setOcupado] = useState(false)
  const [msg, setMsg] = useState('')
  const [confirmaExcluir, setConfirmaExcluir] = useState(false)
  const o = itens.find((x) => x.id === id)
  const [data, setData] = useState(null)
  const [hora, setHora] = useState(null)
  const [erroData, setErroData] = useState('')

  async function gerar() {
    const { gerarPdf, carregarLogo } = await import('../lib/pdf') // só carrega ao usar
    return gerarPdf(o, { empresa: o.empresa || config?.empresa, logo: await carregarLogo() })
  }
  async function baixar() {
    setOcupado(true); setMsg('')
    try {
      const { blob, nome } = await gerar()
      const url = URL.createObjectURL(blob)
      const a = Object.assign(document.createElement('a'), { href: url, download: nome })
      document.body.appendChild(a); a.click(); a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 10000)
    } catch { setMsg('Não foi possível gerar o PDF. Tente de novo.') }
    setOcupado(false)
  }
  async function compartilhar() {
    setOcupado(true); setMsg('')
    try {
      const { blob, nome } = await gerar()
      const arquivo = new File([blob], nome, { type: 'application/pdf' })
      if (navigator.canShare?.({ files: [arquivo] })) await navigator.share({ files: [arquivo], title: `Orçamento ${numeroFmt(o.numero)}` })
      else setMsg('Este aparelho não compartilha arquivos. Use Baixar PDF.')
    } catch (e) { if (e?.name !== 'AbortError') setMsg('Não foi possível compartilhar. Use Baixar PDF.') }
    setOcupado(false)
  }
  async function mudar(status) {
    setOcupado(true); setMsg('')
    try {
      if (status === 'concluido') await concluirServico(user.uid, o, config?.empresa) // já cria o link da pesquisa
      else await atualizarStatus(user.uid, o.id, status)
    } catch (e) { setMsg(mensagemDados(e)) }
    setOcupado(false)
  }
  async function agendar(e) {
    e.preventDefault()
    const marcado = paraMs(o.agendadoPara)
    const atual = marcado ? paraCampos(marcado) : { data: '', hora: '08:00' }
    const { erro: msgErro, ms: quando } = lerDataHora(data ?? atual.data, hora ?? atual.hora)
    setErroData(msgErro ?? '')
    if (!quando) return
    setOcupado(true); setMsg('')
    try { await agendarOrcamento(user.uid, o.id, quando); setData(null); setHora(null) } catch (err) { setMsg(mensagemDados(err)) }
    setOcupado(false)
  }
  async function gerarPesquisa() {
    setOcupado(true); setMsg('')
    try { await criarPesquisa(user.uid, o, config?.empresa) } catch (e) { setMsg(mensagemDados(e)) }
    setOcupado(false)
  }
  async function copiarLink(link) {
    try { await navigator.clipboard.writeText(link); setMsg('Link copiado.') } catch { setMsg(`Copie o link: ${link}`) }
  }
  async function pagar(pago) {
    setOcupado(true); setMsg('')
    try { await atualizarPagamento(user.uid, o.id, pago) } catch (e) { setMsg(mensagemDados(e)) }
    setOcupado(false)
  }
  async function excluir() {
    setOcupado(true); setMsg('')
    try { await excluirOrcamento(user.uid, o.id); navegar('/orcar', { replace: true }) }
    catch (e) { setMsg(mensagemDados(e)); setOcupado(false) }
  }

  const voltar = <Link to="/orcar" className="voltar"><Icone nome="voltar" tamanho={20} />Orçamentos</Link>
  if (erro) return <>{voltar}<ErroDados erro={erro} /></>
  if (carregando) return <>{voltar}<p className="m">Carregando…</p></>
  if (!o) return <>{voltar}<div className="vazio"><b>Orçamento não encontrado</b><Link className="b" to="/orcar">Ver orçamentos</Link></div></>

  const ms = paraMs(o.criadoEm)
  const t = o.totais ?? {}
  const pdfPronto = o.numero != null
  const pesquisa = o.pesquisaToken ? pesquisas.itens.find((p) => p.id === o.pesquisaToken) : null
  const link = o.pesquisaToken ? linkPesquisa(o.pesquisaToken, origemDoLink(config, window.location.origin)) : ''
  const marcado = paraMs(o.agendadoPara)
  const campos = marcado ? paraCampos(marcado) : { data: '', hora: '08:00' }
  return (
    <>
      {voltar}
      <h1 className="tit">Orçamento {numeroFmt(o.numero)}</h1>
      <div className="k">
        <span className="chip">{STATUS[o.status] ?? o.status}</span>
        {o.clienteId
          ? <Link className="orc-cliente" to={`/mais/clientes/${o.clienteId}`}><b>{o.cliente?.nome}</b></Link>
          : <b className="orc-cliente">{o.cliente?.nome}</b>}
        {o.cliente?.telefone && <span className="m">{o.cliente.telefone}</span>}
        {marcado && o.status !== 'concluido' && <span className="orc-quando">{rotuloDia(marcado)} às {horaBR(marcado)}</span>}
        {ms && <span className="m">Emitido em {dataBR(ms)} · válido até {dataBR(validadeAte(ms, o.validadeDias ?? 7))}</span>}
      </div>

      <div className="k">
        {(o.itens ?? []).map((i, n) => (
          <div className="orc-linha ro" key={n}>
            <div className="orc-nome"><b>{i.nome}</b><span className="m">{i.quantidade} × {brl(i.precoUnitario)}</span></div>
            <b className="orc-valor">{brl(i.preco)}</b>
          </div>
        ))}
      </div>

      <section className="resumo">
        <div><span>Subtotal</span><b>{brl(t.subtotal ?? t.total)}</b></div>
        {t.desconto > 0 && <div><span>Desconto</span><b>− {brl(t.desconto)}</b></div>}
        <div className="total"><span>Total</span><b>{brl(t.total)}</b></div>
        <div className="interno"><span>Seu lucro previsto (só você vê)</span><b>{brl(t.lucroPrevisto)}</b></div>
      </section>

      {o.observacoes && <div className="k"><span className="m">Observações</span><span>{o.observacoes}</span></div>}

      {podeAgendar(o.status) && (
        <form className="k" onSubmit={agendar} noValidate>
          <h2 className="sec">{o.status === 'agendado' ? 'Remarcar serviço' : 'Agendar serviço'}</h2>
          <div className="g-dh">
            <label className="f">Dia
              <input type="date" value={data ?? campos.data} onChange={(e) => { setData(e.target.value); setErroData('') }} aria-invalid={!!erroData} />
            </label>
            <label className="f">Hora
              <input type="time" value={hora ?? campos.hora} onChange={(e) => { setHora(e.target.value); setErroData('') }} aria-invalid={!!erroData} />
            </label>
          </div>
          {erroData && <span className="erro" role="alert">{erroData}</span>}
          <button type="submit" className="b" disabled={ocupado}>{o.status === 'agendado' ? 'Remarcar' : 'Agendar'}</button>
        </form>
      )}

      {o.status === 'em_andamento' && <Cronometro inicio={paraMs(o.iniciadoEm)} previsto={previstoMin(o)} />}

      {o.status === 'concluido' && duracaoMs(o) != null && (
        <div className="k">
          <span className="m">Tempo do serviço</span>
          <b className="num">{formatarDuracao(duracaoMs(o))}</b>
          {previstoMin(o) != null && <span className="m">Previsto: {formatarDuracao(previstoMin(o) * 60000)}</span>}
        </div>
      )}

      {o.status === 'concluido' && (
        <section className="k">
          <h2 className="sec">Pesquisa de satisfação</h2>
          {!o.pesquisaToken && (
            <>
              <span className="m">Este serviço ainda não tem pesquisa.</span>
              <button type="button" className="b g2" onClick={gerarPesquisa} disabled={ocupado}>Criar link da pesquisa</button>
            </>
          )}
          {pesquisa && foiRespondida(pesquisa) && (
            <>
              <b className="num">{String(mediaNotas(pesquisa.notas)).replace('.', ',')} de 5</b>
              <span className="m">{CRITERIOS.map((c) => `${c.rotulo}: ${pesquisa.notas[c.id]}`).join(' · ')}</span>
              {pesquisa.comentario && <q>{pesquisa.comentario}</q>}
            </>
          )}
          {o.pesquisaToken && !pesquisa && (
            <span className="m">{pesquisas.erro ? 'Não foi possível carregar a pesquisa agora. Confira se as regras do Firestore foram publicadas.' : 'Preparando o link da pesquisa…'}</span>
          )}
          {o.pesquisaToken && pesquisa && !foiRespondida(pesquisa) && pesquisa.sincronizada === false && (
            <span className="m">Salvando o link no servidor. Ele fica disponível para enviar assim que a internet permitir.</span>
          )}
          {o.pesquisaToken && pesquisa && expirou(pesquisa) && (
            <>
              <span className="m">O link venceu sem resposta. Gere um novo para enviar de novo.</span>
              <button type="button" className="b g2" onClick={gerarPesquisa} disabled={ocupado}>Gerar novo link</button>
            </>
          )}
          {o.pesquisaToken && pesquisa && !foiRespondida(pesquisa) && !expirou(pesquisa) && pesquisa.sincronizada !== false && (
            <>
              <span className="m">
                Aguardando a resposta do cliente. O link aceita uma única resposta
                {paraMs(pesquisa.expiraEm) ? ` e vale até ${dataBR(paraMs(pesquisa.expiraEm))}` : ''}.
              </span>
              <a className="b" target="_blank" rel="noreferrer"
                href={urlWhatsApp(o.cliente?.telefone, mensagemPesquisa({ nome: o.cliente?.nome, empresa: o.empresa || config?.empresa, link }))}>
                Enviar pelo WhatsApp
              </a>
              <button type="button" className="b g2" onClick={() => copiarLink(link)}>Copiar link</button>
            </>
          )}
        </section>
      )}

      {['aprovado', 'agendado', 'em_andamento', 'concluido'].includes(o.status) && (
        <div className="k">
          <span className="m">Pagamento</span>
          <b>{o.pagamentoStatus === 'pago' ? 'Pago' : 'Pendente'}</b>
          <button type="button" className="b g2" disabled={ocupado} onClick={() => pagar(o.pagamentoStatus !== 'pago')}>
            {o.pagamentoStatus === 'pago' ? 'Voltar para pendente' : 'Marcar como pago'}
          </button>
        </div>
      )}

      <div className="orc-acoes">
        <button type="button" className="b" onClick={baixar} disabled={ocupado || !pdfPronto}>Baixar PDF</button>
        {typeof navigator !== 'undefined' && navigator.canShare && (
          <button type="button" className="b g2" onClick={compartilhar} disabled={ocupado || !pdfPronto}>Compartilhar</button>
        )}
        {proximosStatus(o.status).map((s) => (
          <button key={s} type="button" className="b g2" onClick={() => mudar(s)} disabled={ocupado}>{ACAO_STATUS[s]}</button>
        ))}
        {o.status === 'rascunho' && !confirmaExcluir && (
          <button type="button" className="texto-btn" onClick={() => setConfirmaExcluir(true)}>Excluir rascunho</button>
        )}
        {confirmaExcluir && (
          <div className="k">
            <span>Excluir este rascunho? Não dá para desfazer.</span>
            <button type="button" className="b g2" onClick={() => setConfirmaExcluir(false)}>Manter</button>
            <button type="button" className="b" onClick={excluir} disabled={ocupado}>Excluir</button>
          </div>
        )}
      </div>
      {msg && <p className="erro" role="alert">{msg}</p>}
    </>
  )
}
