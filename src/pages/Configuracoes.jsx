import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth'
import { useConfig, salvarConfig, salvarPagina } from '../dados'
import { brl, centavos } from '../lib/calculo'
import { lerEnderecoApp, lerNumero, paraCampo, pct, validarConfig } from '../lib/catalogo'
import { linkAgendamento, lerWhatsApp, sugerirSlug, validarSlug } from '../lib/agendamento'
import { urlWhatsApp } from '../lib/pesquisa'
import { mensagemDados } from '../lib/erros'
import { Icone } from '../components/Icone'
import ErroDados from '../components/ErroDados'

export default function Configuracoes() {
  const { user } = useAuth()
  const { config, carregando, erro } = useConfig()
  const [valorHora, setValorHora] = useState('')
  const [margem, setMargem] = useState('')
  const [empresa, setEmpresa] = useState('')
  const [urlApp, setUrlApp] = useState('')
  const [slug, setSlug] = useState('')
  const [whats, setWhats] = useState('')
  const [ativa, setAtiva] = useState(true)
  const [copiado, setCopiado] = useState(false)
  const [erros, setErros] = useState({})
  const [estado, setEstado] = useState({ salvando: false, ok: false, erro: '' })
  const [pronto, setPronto] = useState(false)

  // Preenche os campos uma vez, quando os dados chegam
  useEffect(() => {
    if (carregando || pronto) return
    setValorHora(paraCampo(config?.valorHora))
    setMargem(paraCampo(config?.margemPadrao))
    setEmpresa(config?.empresa ?? '')
    setUrlApp(config?.urlApp ?? '')
    setSlug(config?.paginaSlug ?? '')
    setWhats(config?.whatsapp ?? '')
    setAtiva(config?.paginaAtiva ?? true)
    setPronto(true)
  }, [carregando, pronto, config])

  async function salvar(e) {
    e.preventDefault()
    const { erros: novos, valor } = validarConfig({ valorHora, margem, empresa, urlApp })
    setErros(novos)
    if (!valor) return

    // Link de agendamento (opcional): só valida e salva se o nome do link foi preenchido
    let pagina = null
    if (slug.trim()) {
      const sl = validarSlug(slug)
      const wa = lerWhatsApp(whats)
      const nomes = {}
      if (sl.erro) nomes.slug = sl.erro
      if (wa.erro) nomes.whats = wa.erro
      if (!valor.empresa) nomes.empresa = 'Informe o nome do negócio para criar o link de agendamento.'
      if (Object.keys(nomes).length) { setErros({ ...novos, ...nomes }); return }
      pagina = { slug: sl.valor, slugAnterior: config?.paginaSlug || null, nome: valor.empresa, whatsapp: wa.valor, ativa }
    } else if (lerWhatsApp(whats).erro) {
      setErros({ ...novos, whats: lerWhatsApp(whats).erro })
      return
    }

    setEstado({ salvando: true, ok: false, erro: '' })
    try {
      await salvarConfig(user.uid, valor)
      if (pagina) {
        await salvarPagina(user.uid, pagina)
        setSlug(pagina.slug)
      }
      setEstado({ salvando: false, ok: true, erro: '' })
    } catch (err) {
      if (err?.code === 'slug-em-uso') {
        setErros({ slug: 'Esse nome de link já está em uso. Escolha outro.' })
        setEstado({ salvando: false, ok: false, erro: '' })
      } else {
        setEstado({ salvando: false, ok: false, erro: mensagemDados(err) })
      }
    }
  }

  // Link pronto para compartilhar (só depois de salvo)
  const origem = (() => { const e = lerEnderecoApp(urlApp); return e.valor || window.location.origin })()
  const linkSalvo = config?.paginaSlug ? linkAgendamento(config.paginaSlug, origem) : ''
  async function copiar() {
    try { await navigator.clipboard.writeText(linkSalvo); setCopiado(true); setTimeout(() => setCopiado(false), 2500) } catch { /* sem permissão: o link aparece na tela */ }
  }

  // Exemplo ao vivo: deixa claro que a margem é acréscimo sobre o custo
  const m = lerNumero(margem)
  const exemplo = m === null ? null : {
    preco: centavos(100 * (1 + m / 100)),
    lucro: centavos(m),
    real: m / 100 / (1 + m / 100),
  }

  return (
    <>
      <Link to="/mais" className="voltar"><Icone nome="voltar" tamanho={20} />Mais</Link>
      <h1 className="tit">Configurações</h1>
      <ErroDados erro={erro} />

      {!erro && (
        <form className="k" onSubmit={salvar} noValidate onChange={() => estado.ok && setEstado({ ...estado, ok: false })}>
          <label className="f">Valor da sua hora (R$)
            <input inputMode="decimal" value={valorHora} onChange={(e) => setValorHora(e.target.value)}
              aria-invalid={!!erros.valorHora} aria-describedby="d-hora" placeholder="70,00" disabled={carregando} />
            <span className="m" id="d-hora">Quanto você precisa ganhar por hora, contando as despesas do dia a dia.</span>
            {erros.valorHora && <span className="erro" role="alert">{erros.valorHora}</span>}
          </label>

          <label className="f">Margem padrão (%)
            <input inputMode="decimal" value={margem} onChange={(e) => setMargem(e.target.value)}
              aria-invalid={!!erros.margem} aria-describedby="d-margem" placeholder="40" disabled={carregando} />
            <span className="m" id="d-margem">Quanto você soma em cima do custo para ter lucro. Cada serviço pode ter a sua própria.</span>
            {erros.margem && <span className="erro" role="alert">{erros.margem}</span>}
          </label>

          {exemplo && (
            <p className="exemplo">
              Um serviço que custa <b>R$&nbsp;100,00</b> sai por <b>{brl(exemplo.preco)}</b>. O lucro de{' '}
              <b>{brl(exemplo.lucro)}</b> é {pct(exemplo.real)} do preço.
            </p>
          )}

          <label className="f">Nome do negócio
            <input value={empresa} onChange={(e) => setEmpresa(e.target.value)}
              aria-invalid={!!erros.empresa} aria-describedby="d-nome" placeholder="Estética do João" disabled={carregando} />
            <span className="m" id="d-nome">Aparece no orçamento, no PDF, na pesquisa e na página de agendamento.</span>
            {erros.empresa && <span className="erro" role="alert">{erros.empresa}</span>}
          </label>

          <label className="f">Endereço do app (opcional)
            <input inputMode="url" autoCapitalize="none" value={urlApp} onChange={(e) => setUrlApp(e.target.value)}
              aria-invalid={!!erros.urlApp} aria-describedby="d-url" placeholder={window.location.origin} disabled={carregando} />
            <span className="m" id="d-url">Usado no link da pesquisa de satisfação. Preencha com o endereço oficial para o cliente nunca receber um link de teste.</span>
            {erros.urlApp && <span className="erro" role="alert">{erros.urlApp}</span>}
          </label>

          <fieldset className="grupo">
            <legend>Agendamento pelo cliente</legend>
            <label className="f">Nome do link
              <input value={slug} onChange={(e) => { setSlug(e.target.value); setErros((x) => ({ ...x, slug: undefined })) }}
                aria-invalid={!!erros.slug} aria-describedby="d-slug" autoCapitalize="none" autoCorrect="off"
                placeholder={sugerirSlug(empresa) || 'estetica-do-joao'} disabled={carregando} />
              <span className="m" id="d-slug">
                Endereço: {origem.replace(/^https?:\/\//, '')}/agendar/<b>{sugerirSlug(slug) || sugerirSlug(empresa) || 'seu-nome'}</b>
              </span>
              {erros.slug && <span className="erro" role="alert">{erros.slug}</span>}
              {!slug.trim() && sugerirSlug(empresa).length >= 3 && (
                <button type="button" className="texto-btn" onClick={() => setSlug(sugerirSlug(empresa))}>Usar "{sugerirSlug(empresa)}"</button>
              )}
            </label>
            <label className="f">Seu WhatsApp (opcional)
              <input type="tel" inputMode="tel" value={whats} onChange={(e) => setWhats(e.target.value)} aria-invalid={!!erros.whats}
                aria-describedby="d-whats" placeholder="(47) 99999-0000" disabled={carregando} />
              <span className="m" id="d-whats">O cliente usa para te avisar logo depois de reservar.</span>
              {erros.whats && <span className="erro" role="alert">{erros.whats}</span>}
            </label>
            <label className="check">
              <input type="checkbox" checked={ativa} onChange={(e) => setAtiva(e.target.checked)} />
              Aceitar agendamentos pelo link
            </label>
            {linkSalvo && (
              <div className="link-pronto">
                <span className="m">Seu link para compartilhar</span>
                <b className="link-url">{linkSalvo}</b>
                <div className="linha-botoes">
                  <button type="button" className="b g2" onClick={copiar}>{copiado ? 'Copiado!' : 'Copiar link'}</button>
                  <a className="b" target="_blank" rel="noreferrer"
                    href={urlWhatsApp('', `Agende seu horário na ${empresa || 'Estética do João'}: ${linkSalvo}`)}>Enviar pelo WhatsApp</a>
                </div>
              </div>
            )}
          </fieldset>

          {estado.erro && <p className="erro" role="alert">{estado.erro}</p>}
          <button className="b" disabled={estado.salvando || carregando}>
            {estado.salvando ? 'Salvando…' : 'Salvar configurações'}
          </button>
          <p className="ok-msg" role="status">{estado.ok ? 'Configurações salvas.' : ''}</p>
        </form>
      )}
    </>
  )
}
