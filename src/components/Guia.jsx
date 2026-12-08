import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth'
import { salvarConfig, salvarProduto, salvarServico } from '../dados'
import { brl, centavos } from '../lib/calculo'
import {
  lerNumero, paraCampo, pct, custoPorUso, resumoServico,
  validarConfig, validarProduto, validarServico,
} from '../lib/catalogo'
import { mensagemDados } from '../lib/erros'
import Etiqueta from './Etiqueta'

const TITULOS = {
  1: 'Quanto vale a sua hora?',
  2: 'Um produto que você usa',
  3: 'Seu primeiro serviço',
  4: 'Seu primeiro serviço está pronto',
}
const TEXTOS = {
  1: 'O app usa isso para cobrar o seu tempo em cada serviço.',
  2: 'Cadastre um produto de um serviço seu. Os outros você adiciona depois, no catálogo.',
  3: 'Junte o tempo e os produtos. O preço sugerido aparece enquanto você preenche.',
  4: 'É assim que o app vai calcular o preço de todos os seus orçamentos.',
}

// Cada passo salva de verdade. O passo atual sai dos dados já salvos, então se a pessoa
// sair no meio, volta exatamente de onde parou.
export default function Guia({ config, produtos, porId, aoDispensar, aoConcluir }) {
  const { user } = useAuth()
  const temHora = typeof config?.valorHora === 'number' && config.valorHora > 0
  const ativos = produtos.filter((p) => p.ativo !== false)
  const [pulouProduto, setPulouProduto] = useState(false)
  const [salvo, setSalvo] = useState(null) // serviço recém-salvo, para a tela final
  const passo = salvo ? 4 : !temHora ? 1 : ativos.length === 0 && !pulouProduto ? 2 : 3

  // A cada passo novo, o foco vai para o título (leitores de tela anunciam a mudança)
  const titulo = useRef(null)
  const primeira = useRef(true)
  useEffect(() => {
    if (primeira.current) {
      primeira.current = false
      return
    }
    titulo.current?.focus({ preventScroll: true })
    window.scrollTo?.(0, 0)
  }, [passo])

  return (
    <section className="k guia" aria-labelledby="guia-t">
      <div className="guia-progresso" aria-hidden="true">
        {[1, 2, 3].map((n) => <i key={n} className={passo > n ? 'feito' : passo === n ? 'on' : ''} />)}
      </div>
      <span className="m">{passo < 4 ? `Passo ${passo} de 3` : 'Tudo certo'}</span>
      <h2 id="guia-t" className="guia-t" tabIndex={-1} ref={titulo}>{TITULOS[passo]}</h2>
      <p className="guia-texto">{TEXTOS[passo]}</p>

      {passo === 1 && <PassoHora uid={user.uid} config={config} />}
      {passo === 2 && <PassoProduto uid={user.uid} aoPular={() => setPulouProduto(true)} />}
      {passo === 3 && <PassoServico uid={user.uid} config={config} ativos={ativos} porId={porId} aoSalvar={setSalvo} />}
      {passo === 4 && <PassoFim salvo={salvo} config={config} porId={porId} aoConcluir={aoConcluir} />}

      {passo < 4 && (
        <button type="button" className="texto-btn" onClick={aoDispensar}>
          Fazer depois
        </button>
      )}
    </section>
  )
}

// Envia o formulário e mostra o erro de gravação, se houver
function useEnvio() {
  const [estado, setEstado] = useState({ enviando: false, erro: '' })
  async function enviar(fazer) {
    setEstado({ enviando: true, erro: '' })
    try {
      await fazer()
    } catch (err) {
      setEstado({ enviando: false, erro: mensagemDados(err) })
    }
    // Em caso de sucesso o passo muda sozinho e este formulário sai da tela
  }
  return [estado, enviar]
}

function PassoHora({ uid, config }) {
  const [valorHora, setValorHora] = useState(paraCampo(config?.valorHora))
  // 40% é uma sugestão comum, escrita no campo para a pessoa ver e ajustar
  const [margem, setMargem] = useState(config?.margemPadrao != null ? paraCampo(config.margemPadrao) : '40')
  const [erros, setErros] = useState({})
  const [{ enviando, erro }, enviar] = useEnvio()

  const m = lerNumero(margem)
  const exemplo = m === null ? null : { preco: centavos(100 * (1 + m / 100)), real: m / 100 / (1 + m / 100) }

  function salvar(e) {
    e.preventDefault()
    const { erros: novos, valor } = validarConfig({ valorHora, margem })
    setErros(novos)
    if (!valor) return
    enviar(() => salvarConfig(uid, valor))
  }

  return (
    <form className="guia-form" onSubmit={salvar} noValidate>
      <label className="f">Valor da sua hora (R$)
        <input inputMode="decimal" value={valorHora} onChange={(e) => setValorHora(e.target.value)}
          aria-invalid={!!erros.valorHora} aria-describedby="g-hora" placeholder="70,00" />
        <span className="m" id="g-hora">Quanto você precisa ganhar por hora, contando as despesas do dia a dia.</span>
        {erros.valorHora && <span className="erro" role="alert">{erros.valorHora}</span>}
      </label>
      <label className="f">Margem de lucro (%)
        <input inputMode="decimal" value={margem} onChange={(e) => setMargem(e.target.value)}
          aria-invalid={!!erros.margem} aria-describedby="g-margem" placeholder="40" />
        <span className="m" id="g-margem">Sugestão de 40%. Ajuste como quiser; dá para mudar depois em Configurações.</span>
        {erros.margem && <span className="erro" role="alert">{erros.margem}</span>}
      </label>
      {exemplo && (
        <p className="exemplo">
          Um custo de <b>R$&nbsp;100,00</b> vira <b>{brl(exemplo.preco)}</b>, e o lucro é {pct(exemplo.real)} do preço.
        </p>
      )}
      {erro && <p className="erro" role="alert">{erro}</p>}
      <button className="b" disabled={enviando}>{enviando ? 'Salvando…' : 'Salvar e continuar'}</button>
    </form>
  )
}

function PassoProduto({ uid, aoPular }) {
  const [nome, setNome] = useState('')
  const [preco, setPreco] = useState('')
  const [rendimento, setRendimento] = useState('')
  const [erros, setErros] = useState({})
  const [{ enviando, erro }, enviar] = useEnvio()

  const p = lerNumero(preco)
  const r = lerNumero(rendimento)
  const custo = p !== null && r > 0 ? custoPorUso(p, r) : null

  function salvar(e) {
    e.preventDefault()
    const { erros: novos, valor } = validarProduto({ nome, preco, rendimento })
    setErros(novos)
    if (!valor) return
    enviar(() => salvarProduto(uid, null, valor, undefined))
  }

  return (
    <form className="guia-form" onSubmit={salvar} noValidate>
      <label className="f">Nome do produto
        <input value={nome} onChange={(e) => setNome(e.target.value)} aria-invalid={!!erros.nome}
          placeholder="Shampoo automotivo" maxLength={120} />
        {erros.nome && <span className="erro" role="alert">{erros.nome}</span>}
      </label>
      <label className="f">Preço da embalagem (R$)
        <input inputMode="decimal" value={preco} onChange={(e) => setPreco(e.target.value)}
          aria-invalid={!!erros.preco} placeholder="48,00" />
        {erros.preco && <span className="erro" role="alert">{erros.preco}</span>}
      </label>
      <label className="f">Quantos usos a embalagem rende
        <input inputMode="decimal" value={rendimento} onChange={(e) => setRendimento(e.target.value)}
          aria-invalid={!!erros.rendimento} aria-describedby="g-rend" placeholder="20" />
        <span className="m" id="g-rend">Um uso é o que você gasta em um serviço. Ex.: uma lavagem, uma dose.</span>
        {erros.rendimento && <span className="erro" role="alert">{erros.rendimento}</span>}
      </label>
      <p className="exemplo" aria-live="polite">
        {custo === null ? 'Informe o preço e o rendimento para ver quanto cada uso custa.' : <>Cada uso custa <b>{brl(custo)}</b>.</>}
      </p>
      {erro && <p className="erro" role="alert">{erro}</p>}
      <button className="b" disabled={enviando}>{enviando ? 'Salvando…' : 'Salvar e continuar'}</button>
      <button type="button" className="b g2" onClick={aoPular}>Meu serviço não usa produto</button>
    </form>
  )
}

function PassoServico({ uid, config, ativos, porId, aoSalvar }) {
  const [nome, setNome] = useState('')
  const [tempo, setTempo] = useState('')
  // Com um único produto cadastrado, já vem marcado com 1 uso. Com vários, a pessoa escolhe.
  const [sel, setSel] = useState(() => Object.fromEntries(ativos.map((p) => [p.id, { on: ativos.length === 1, q: '1' }])))
  const [erros, setErros] = useState({})
  const [{ enviando, erro }, enviar] = useEnvio()

  const linha = (p) => sel[p.id] ?? { on: false, q: '1' }
  const mudar = (p, campo, valor) => setSel((s) => ({ ...s, [p.id]: { ...linha(p), [campo]: valor } }))
  const marcados = ativos.filter((p) => linha(p).on)
  const insumos = marcados.map((p) => ({ produtoId: p.id, quantidade: linha(p).q }))

  const t = lerNumero(tempo)
  const validos = insumos
    .map((i) => ({ produtoId: i.produtoId, quantidade: lerNumero(i.quantidade) }))
    .filter((i) => i.quantidade > 0)
  const resumo = t > 0 ? resumoServico({ tempoMin: t, margem: null, insumos: validos }, porId, config) : null

  function salvar(e) {
    e.preventDefault()
    const { erros: novos, valor } = validarServico({ nome, tempo, margem: '', insumos })
    setErros(novos)
    if (!valor) return
    enviar(async () => {
      await salvarServico(uid, null, valor)
      aoSalvar(valor)
    })
  }

  return (
    <>
      <Etiqueta resumo={resumo} />
      <form className="guia-form" onSubmit={salvar} noValidate>
        <label className="f">Nome do serviço
          <input value={nome} onChange={(e) => setNome(e.target.value)} aria-invalid={!!erros.nome}
            placeholder="Lavagem completa" maxLength={120} />
          {erros.nome && <span className="erro" role="alert">{erros.nome}</span>}
        </label>
        <label className="f">Tempo do serviço (minutos)
          <input inputMode="decimal" value={tempo} onChange={(e) => setTempo(e.target.value)}
            aria-invalid={!!erros.tempo} placeholder="90" />
          {erros.tempo && <span className="erro" role="alert">{erros.tempo}</span>}
        </label>

        {ativos.length > 0 ? (
          <fieldset className="insumos">
            <legend>Produtos usados</legend>
            {ativos.map((p) => {
              const l = linha(p)
              const idx = marcados.findIndex((m) => m.id === p.id)
              const erroQtd = idx >= 0 ? erros.linhas?.[idx]?.quantidade : ''
              return (
                <div key={p.id} className="prod-linha">
                  <label className="prod-marca">
                    <input type="checkbox" checked={l.on} onChange={(e) => mudar(p, 'on', e.target.checked)} />
                    <span className="corpo">
                      <b>{p.nome}</b>
                      <span className="m">{brl(p.custoUnitario)} por uso</span>
                    </span>
                  </label>
                  {l.on && (
                    <label className="f usos">Usos
                      <input inputMode="decimal" value={l.q} aria-invalid={!!erroQtd}
                        onChange={(e) => mudar(p, 'q', e.target.value)} />
                    </label>
                  )}
                  {erroQtd && <span className="erro prod-erro" role="alert">{erroQtd}</span>}
                </div>
              )
            })}
          </fieldset>
        ) : (
          <p className="m">Você não cadastrou produtos, então este serviço cobra só o seu tempo.</p>
        )}

        {erro && <p className="erro" role="alert">{erro}</p>}
        <button className="b" disabled={enviando}>{enviando ? 'Salvando…' : 'Salvar serviço'}</button>
      </form>
    </>
  )
}

function PassoFim({ salvo, config, porId, aoConcluir }) {
  const resumo = resumoServico(salvo, porId, config)
  return (
    <>
      <p className="guia-nome">{salvo.nome}</p>
      <Etiqueta resumo={resumo} />
      <button type="button" className="b" onClick={aoConcluir}>Ir para o início</button>
      <Link className="b g2" to="/mais/catalogo">Cadastrar outro serviço</Link>
    </>
  )
}
