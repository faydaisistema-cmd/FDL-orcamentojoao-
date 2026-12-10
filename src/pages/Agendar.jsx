import { useCallback, useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { getPagina, listarHorariosLivres, reservarHorario } from '../dados'
import { horaBR, rotuloDia } from '../lib/agenda'
import { agruparHorarios, faixaHorario, mensagemAvisoJoao, validarPedido } from '../lib/agendamento'
import { urlWhatsApp } from '../lib/pesquisa'
import { Marca } from '../components/Icone'

// Página pública: o cliente escolhe um horário livre e reserva, sem login.

export default function Agendar() {
  const { slug } = useParams()
  const [estado, setEstado] = useState('carregando') // carregando | invalida | fechada | pronto | falha | reservado
  const [pagina, setPagina] = useState(null)
  const [horarios, setHorarios] = useState([])
  const [escolhido, setEscolhido] = useState(null)
  const [campos, setCampos] = useState({ nome: '', telefone: '', servico: '', obs: '' })
  const [erros, setErros] = useState({})
  const [aviso, setAviso] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [feito, setFeito] = useState(null)

  const carregarHorarios = useCallback(async (donoUid) => {
    setHorarios(await listarHorariosLivres(donoUid))
  }, [])

  useEffect(() => {
    let vivo = true
    ;(async () => {
      try {
        const p = await getPagina(slug)
        if (!vivo) return
        if (!p) { setEstado('invalida'); return }
        setPagina(p)
        if (!p.ativa) { setEstado('fechada'); return }
        await carregarHorarios(p.donoUid)
        if (vivo) setEstado('pronto')
      } catch (e) {
        if (vivo) setEstado(e?.code === 'permission-denied' ? 'invalida' : 'falha')
      }
    })()
    return () => { vivo = false }
  }, [slug, carregarHorarios])

  const grupos = agruparHorarios(horarios)
  const muda = (k) => (e) => { setCampos((c) => ({ ...c, [k]: e.target.value })); setErros((x) => ({ ...x, [k]: undefined })) }

  async function reservar(e) {
    e.preventDefault()
    setAviso('')
    const { erros: novos, valor } = validarPedido(campos)
    setErros(novos)
    if (!valor) return
    setEnviando(true)
    try {
      await reservarHorario(escolhido, valor)
      setFeito({ ...valor, inicio: escolhido.inicio })
      setEstado('reservado')
    } catch (err) {
      if (err?.code === 'permission-denied') {
        // As regras negam quando outra pessoa reservou antes (ou o horário já passou)
        setAviso('Esse horário acabou de ser reservado por outra pessoa. Escolha outro.')
        setEscolhido(null)
        await carregarHorarios(pagina.donoUid).catch(() => {})
      } else {
        setAviso('Não foi possível reservar. Confira sua internet e toque em Reservar de novo.')
      }
      setEnviando(false)
    }
  }

  const empresa = pagina?.nome || 'Estética do João'
  return (
    <main className="pesq">
      <header className="pesq-topo"><Marca /><b>{empresa}</b></header>

      {estado === 'carregando' && <p className="m">Carregando…</p>}
      {estado === 'falha' && <p className="erro" role="alert">Não foi possível abrir a página. Confira sua internet e tente de novo.</p>}
      {estado === 'invalida' && <div className="vazio"><b>Link não encontrado</b><span className="m">Confira o endereço com quem enviou.</span></div>}
      {estado === 'fechada' && <div className="vazio"><b>Agendamento fechado no momento</b><span className="m">Fale direto com {empresa}.</span></div>}

      {estado === 'reservado' && feito && (
        <div className="vazio">
          <b>Horário reservado!</b>
          <span>{rotuloDia(feito.inicio)}, {new Date(feito.inicio).toLocaleDateString('pt-BR')} às {horaBR(feito.inicio)}</span>
          <span className="m">{empresa} vai confirmar com você. Se quiser, avise agora pelo WhatsApp.</span>
          {pagina?.whatsapp && (
            <a className="b" target="_blank" rel="noreferrer" href={urlWhatsApp(pagina.whatsapp, mensagemAvisoJoao(feito))}>Avisar pelo WhatsApp</a>
          )}
        </div>
      )}

      {estado === 'pronto' && (
        <>
          <h1 className="tit">Agende seu horário</h1>
          {grupos.length === 0 ? (
            <div className="vazio"><b>Sem horários livres agora</b><span className="m">Fale direto com {empresa} para combinar.</span></div>
          ) : (
            <>
              <p className="m">Escolha um horário livre.</p>
              {grupos.map((g) => (
                <section className="k" key={g.chave}>
                  <b>{g.rotulo}{g.rotulo !== 'Hoje' && g.rotulo !== 'Amanhã' ? '' : `, ${new Date(g.itens[0].inicio).toLocaleDateString('pt-BR')}`}</b>
                  <div className="slots">
                    {g.itens.map((h) => (
                      <button key={h.id} type="button" className="slot" aria-pressed={escolhido?.id === h.id}
                        onClick={() => { setEscolhido(h); setAviso('') }}>
                        {faixaHorario(h)}
                      </button>
                    ))}
                  </div>
                </section>
              ))}
            </>
          )}

          {escolhido && (
            <form className="k" onSubmit={reservar} noValidate>
              <h2 className="sec">Seus dados</h2>
              <p className="m">Horário escolhido: <b>{rotuloDia(escolhido.inicio)}, {new Date(escolhido.inicio).toLocaleDateString('pt-BR')}, {faixaHorario(escolhido)}</b></p>
              <label className="f">Seu nome
                <input value={campos.nome} onChange={muda('nome')} maxLength={120} autoComplete="name" aria-invalid={!!erros.nome} />
                {erros.nome && <span className="erro" role="alert">{erros.nome}</span>}
              </label>
              <label className="f">Telefone (WhatsApp)
                <input type="tel" inputMode="tel" value={campos.telefone} onChange={muda('telefone')} maxLength={30} autoComplete="tel" placeholder="(47) 99999-0000" aria-invalid={!!erros.telefone} />
                {erros.telefone && <span className="erro" role="alert">{erros.telefone}</span>}
              </label>
              <label className="f">Qual serviço você quer?
                <input value={campos.servico} onChange={muda('servico')} maxLength={120} placeholder="Ex.: polimento, lavagem completa" aria-invalid={!!erros.servico} />
                {erros.servico && <span className="erro" role="alert">{erros.servico}</span>}
              </label>
              <label className="f">Observações (opcional)
                <textarea rows={3} value={campos.obs} onChange={muda('obs')} maxLength={300} placeholder="Modelo do carro, detalhes…" />
                {erros.obs && <span className="erro" role="alert">{erros.obs}</span>}
              </label>
              {aviso && <p className="erro" role="alert">{aviso}</p>}
              <button type="submit" className="b" disabled={enviando}>{enviando ? 'Reservando…' : 'Reservar horário'}</button>
            </form>
          )}
          {!escolhido && aviso && <p className="erro" role="alert">{aviso}</p>}
        </>
      )}
    </main>
  )
}
