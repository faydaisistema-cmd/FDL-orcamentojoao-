import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../auth'
import { useConfig, salvarConfig } from '../dados'
import { brl, centavos } from '../lib/calculo'
import { lerNumero, paraCampo, pct, validarConfig } from '../lib/catalogo'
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
    setPronto(true)
  }, [carregando, pronto, config])

  async function salvar(e) {
    e.preventDefault()
    const { erros: novos, valor } = validarConfig({ valorHora, margem, empresa, urlApp })
    setErros(novos)
    if (!valor) return

    setEstado({ salvando: true, ok: false, erro: '' })
    try {
      await salvarConfig(user.uid, valor)
      setEstado({ salvando: false, ok: true, erro: '' })
    } catch (err) {
      setEstado({ salvando: false, ok: false, erro: mensagemDados(err) })
    }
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

          <label className="f">Nome no orçamento (opcional)
            <input value={empresa} onChange={(e) => setEmpresa(e.target.value)}
              aria-invalid={!!erros.empresa} placeholder="Estética do João" disabled={carregando} />
            {erros.empresa && <span className="erro" role="alert">{erros.empresa}</span>}
          </label>

          <label className="f">Endereço do app (opcional)
            <input inputMode="url" autoCapitalize="none" value={urlApp} onChange={(e) => setUrlApp(e.target.value)}
              aria-invalid={!!erros.urlApp} aria-describedby="d-url" placeholder={window.location.origin} disabled={carregando} />
            <span className="m" id="d-url">Usado no link da pesquisa de satisfação. Preencha com o endereço oficial para o cliente nunca receber um link de teste.</span>
            {erros.urlApp && <span className="erro" role="alert">{erros.urlApp}</span>}
          </label>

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
