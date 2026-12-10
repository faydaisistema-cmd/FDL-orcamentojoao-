import { useMemo, useState } from 'react'
import { useOrcamentos, usePesquisas } from '../dados'
import { brl } from '../lib/calculo'
import { CRITERIOS, pesquisasVigentes, resumoPesquisas } from '../lib/pesquisa'
import { dataBR } from '../lib/orcamento'
import { dataDoServico, mesDe, mesIgual, resumoMes, rotuloMes, somarMes, topServicos } from '../lib/painel'
import { formatarDuracao, resumoDuracao } from '../lib/duracao'
import { Icone } from '../components/Icone'
import ErroDados from '../components/ErroDados'

const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`

export default function Painel() {
  const { itens, carregando, erro } = useOrcamentos()
  const pesq = usePesquisas()
  const sat = useMemo(() => resumoPesquisas(pesquisasVigentes(pesq.itens, itens)), [pesq.itens, itens])
  const hoje = mesDe(Date.now())
  const [mes, setMes] = useState(hoje)
  const r = useMemo(() => resumoMes(itens, mes), [itens, mes])
  const top = useMemo(() => topServicos(itens, mes), [itens, mes])
  const tempo = useMemo(() => resumoDuracao(itens.filter((o) => o.status === 'concluido' && (() => { const ms = dataDoServico(o); return ms != null && mesIgual(mesDe(ms), mes) })())), [itens, mes])
  const vazio = r.qtd === 0

  return (
    <>
      <h1 className="tit">Painel</h1>
      <ErroDados erro={erro} />
      {!erro && (
        <>
          <div className="mes-nav">
            <button type="button" className="ib" aria-label="Mês anterior" onClick={() => setMes(somarMes(mes, -1))}>
              <Icone nome="voltar" />
            </button>
            <b aria-live="polite">{rotuloMes(mes)}</b>
            <button type="button" className="ib" aria-label="Próximo mês" disabled={mesIgual(mes, hoje)} onClick={() => setMes(somarMes(mes, 1))}>
              <span style={{ display: 'inline-flex', transform: 'scaleX(-1)' }}><Icone nome="voltar" /></span>
            </button>
          </div>

          {carregando && <p className="m">Carregando…</p>}

          <section className="resumo">
            <div className="total"><span>Faturamento</span><b>{brl(r.faturamento)}</b></div>
            <div><span>Lucro</span><b>{brl(r.lucro)}</b></div>
            <div className="interno">
              <span>{plural(r.qtd, 'serviço concluído', 'serviços concluídos')}</span>
              <b>{r.margemReal != null ? `${r.margemReal.toFixed(0)}% de lucro sobre a venda` : '—'}</b>
            </div>
          </section>

          {vazio && !carregando && (
            <div className="vazio">
              <b>Nenhum serviço concluído neste mês</b>
              <span className="m">Quando você concluir um serviço na tela do orçamento, ele entra aqui.</span>
            </div>
          )}

          <div className="g-painel">
            <div className="k"><span className="m">Ticket médio</span><b className="num">{r.ticketMedio != null ? brl(r.ticketMedio) : '—'}</b></div>
            <div className="k"><span className="m">Já recebido</span><b className="num">{brl(r.recebido)}</b></div>
          </div>

          <div className="k">
            <span className="m">A receber (serviços concluídos sem pagamento)</span>
            <b className="num">{brl(r.aReceber.valor)}</b>
            <span className="m">{plural(r.aReceber.qtd, 'serviço', 'serviços')}</span>
          </div>
          <div className="k">
            <span className="m">Já aprovado, ainda por fazer</span>
            <b className="num">{brl(r.previsto.valor)}</b>
            <span className="m">{plural(r.previsto.qtd, 'orçamento', 'orçamentos')}</span>
          </div>
          <div className="k">
            <span className="m">Enviado, esperando resposta</span>
            <b className="num">{brl(r.aguardando.valor)}</b>
            <span className="m">{plural(r.aguardando.qtd, 'orçamento', 'orçamentos')}</span>
          </div>

          <section className="k">
            <h2 className="sec">Tempo dos serviços</h2>
            {!tempo ? (
              <span className="m">O tempo é medido entre "Iniciar" e "Concluir serviço". Ainda não há serviços medidos neste mês.</span>
            ) : (
              <>
                <b className="num">{formatarDuracao(tempo.mediaMs)}</b>
                <span className="m">
                  em média, em {plural(tempo.qtd, 'serviço medido', 'serviços medidos')}.
                  {tempo.prevMs != null && ` O previsto no catálogo era ${formatarDuracao(tempo.prevMs)}; o real, ${formatarDuracao(tempo.realComPrevMs)}.`}
                </span>
              </>
            )}
          </section>

          <section className="k">
            <h2 className="sec">Satisfação dos clientes</h2>
            {pesq.erro ? (
              <span className="m">Não foi possível carregar a satisfação agora.</span>
            ) : sat.respondidas === 0 ? (
              <span className="m">{sat.enviadas ? `${sat.enviadas} pesquisa(s) enviada(s), ainda sem resposta.` : 'As pesquisas são criadas quando você conclui um serviço.'}</span>
            ) : (
              <>
                <b className="num">{String(sat.media).replace('.', ',')} de 5</b>
                <span className="m">{plural(sat.respondidas, 'resposta', 'respostas')} de {sat.enviadas} enviadas ({sat.taxa}%). Soma de todos os meses.</span>
                <ul className="top">
                  {CRITERIOS.map((c) => (
                    <li key={c.id}><span>{c.rotulo}</span><b className="num">{String(sat.porCriterio[c.id]).replace('.', ',')}</b></li>
                  ))}
                </ul>
                {sat.comentarios.map((c, i) => (
                  <div className="resp" key={i}>
                    <q>{c.texto}</q>
                    <span className="m">{c.cliente}{c.quando ? ` · ${dataBR(c.quando)}` : ''}</span>
                  </div>
                ))}
              </>
            )}
          </section>

          {top.length > 0 && (
            <section className="k">
              <h2 className="sec">Serviços que mais deram lucro</h2>
              <ol className="top">
                {top.map((t) => (
                  <li key={t.nome}>
                    <span><b>{t.nome}</b><span className="m"> · {plural(t.vezes, 'vez', 'vezes')}</span></span>
                    <b className="num">{brl(t.lucro)}</b>
                  </li>
                ))}
              </ol>
            </section>
          )}
        </>
      )}
    </>
  )
}
