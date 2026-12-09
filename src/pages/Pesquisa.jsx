import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { getPesquisa, responderPesquisa } from '../dados'
import { CRITERIOS, expirou, foiRespondida, tokenValido, validarResposta } from '../lib/pesquisa'
import { Marca } from '../components/Icone'

// Página pública: o cliente abre pelo link, sem login, e responde uma única vez.

function Estrelas({ valor, aoMudar, rotulo, invalido }) {
  return (
    <div className="estrelas" role="radiogroup" aria-label={rotulo} aria-invalid={invalido || undefined}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n} type="button" role="radio" aria-checked={valor === n}
          aria-label={`${n} ${n === 1 ? 'estrela' : 'estrelas'}`}
          className={n <= (valor ?? 0) ? 'cheia' : ''} onClick={() => aoMudar(n)}
        >★</button>
      ))}
    </div>
  )
}

export default function Pesquisa() {
  const { token } = useParams()
  const [estado, setEstado] = useState('carregando') // carregando | invalida | respondida | formulario | enviada | falha
  const [pesquisa, setPesquisa] = useState(null)
  const [notas, setNotas] = useState({})
  const [comentario, setComentario] = useState('')
  const [erros, setErros] = useState({})
  const [aviso, setAviso] = useState('')
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    if (!tokenValido(token)) { setEstado('invalida'); return }
    let vivo = true
    getPesquisa(token)
      .then((p) => { if (!vivo) return; setPesquisa(p); setEstado(!p ? 'invalida' : foiRespondida(p) ? 'respondida' : expirou(p) ? 'expirada' : 'formulario') })
      .catch((e) => vivo && setEstado(e?.code === 'permission-denied' ? 'invalida' : 'falha'))
    return () => { vivo = false }
  }, [token])

  async function enviar(e) {
    e.preventDefault()
    setAviso('')
    const { erros: novos, valor } = validarResposta({ notas, comentario })
    setErros(novos)
    if (!valor) return
    setEnviando(true)
    try {
      await responderPesquisa(token, valor)
      setEstado('enviada')
    } catch (err) {
      if (err?.code === 'permission-denied') {
        // As regras negaram: ou já foi respondida, ou o link venceu. Lê de novo para dizer qual.
        const atual = await getPesquisa(token).catch(() => null)
        setEstado(atual && expirou(atual) ? 'expirada' : 'respondida')
      } else setAviso('Não foi possível enviar. Confira sua internet e toque em Enviar de novo.')
      setEnviando(false)
    }
  }

  const empresa = pesquisa?.empresa || 'Estética do João'
  return (
    <main className="pesq">
      <header className="pesq-topo"><Marca /><b>{empresa}</b></header>

      {estado === 'carregando' && <p className="m">Carregando…</p>}
      {estado === 'falha' && <p className="erro" role="alert">Não foi possível abrir a pesquisa. Confira sua internet e tente de novo.</p>}
      {estado === 'invalida' && (
        <div className="vazio"><b>Link inválido</b><span className="m">Peça um novo link a quem enviou esta pesquisa.</span></div>
      )}
      {estado === 'expirada' && (
        <div className="vazio"><b>Este link expirou</b><span className="m">Peça um novo link a quem enviou esta pesquisa.</span></div>
      )}
      {estado === 'respondida' && (
        <div className="vazio"><b>Esta pesquisa já foi respondida</b><span className="m">Obrigado! Cada link aceita uma única resposta.</span></div>
      )}
      {estado === 'enviada' && (
        <div className="vazio"><b>Obrigado pela resposta!</b><span className="m">Sua opinião ajuda a melhorar o atendimento.</span></div>
      )}

      {estado === 'formulario' && pesquisa && (
        <form className="orc-form" onSubmit={enviar} noValidate>
          <h1 className="tit">Olá, {pesquisa.clienteNome}!</h1>
          <p className="m">Como foi o serviço{pesquisa.servicos?.length ? `: ${pesquisa.servicos.join(', ')}` : ''}? Leva 1 minuto.</p>
          {CRITERIOS.map((c) => (
            <section className="k" key={c.id}>
              <b>{c.rotulo}</b>
              <Estrelas valor={notas[c.id]} rotulo={c.rotulo} invalido={!!erros[c.id]}
                aoMudar={(n) => { setNotas((x) => ({ ...x, [c.id]: n })); setErros((x) => ({ ...x, [c.id]: undefined })) }} />
              {erros[c.id] && <span className="erro" role="alert">{erros[c.id]}</span>}
            </section>
          ))}
          <label className="f">Quer deixar um comentário? (opcional)
            <textarea rows={4} value={comentario} maxLength={500} onChange={(e) => setComentario(e.target.value)} />
            {erros.comentario && <span className="erro" role="alert">{erros.comentario}</span>}
          </label>
          {aviso && <p className="erro" role="alert">{aviso}</p>}
          <button type="submit" className="b" disabled={enviando}>{enviando ? 'Enviando…' : 'Enviar'}</button>
        </form>
      )}
    </main>
  )
}
