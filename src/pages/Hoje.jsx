import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useConfig, useProdutos, useServicos } from '../dados'
import { brl } from '../lib/calculo'
import { paraCampo } from '../lib/catalogo'
import { dispensarGuia, guiaDispensado, reabrirGuia } from '../lib/guia'
import { Icone } from '../components/Icone'
import ErroDados from '../components/ErroDados'
import Guia from '../components/Guia'

const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`

function dataDeHoje() {
  const t = new Date().toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })
  return t.charAt(0).toUpperCase() + t.slice(1)
}

function Passo({ para, feito, titulo, detalhe }) {
  return (
    <Link to={para} className="passo">
      <span className={`ok${feito ? ' feito' : ''}`}>{feito && <Icone nome="check" tamanho={16} />}</span>
      <span className="corpo">
        <b>{titulo}</b>
        <span className="m">{detalhe}</span>
      </span>
      <Icone nome="chevron" tamanho={20} />
    </Link>
  )
}

export default function Hoje() {
  const { config, carregando: c1, erro: e1 } = useConfig()
  const { itens: produtos, carregando: c2, erro: e2 } = useProdutos()
  const { itens: servicos, carregando: c3, erro: e3 } = useServicos()
  const erro = e1 || e2 || e3
  const carregando = c1 || c2 || c3

  const porId = useMemo(() => Object.fromEntries(produtos.map((p) => [p.id, p])), [produtos])
  const nProdutos = produtos.filter((p) => p.ativo !== false).length
  const nServicos = servicos.filter((s) => s.ativo !== false).length
  const temHora = typeof config?.valorHora === 'number' && config.valorHora > 0
  const tudoPronto = temHora && nProdutos > 0 && nServicos > 0

  // O guia abre sozinho quando falta algo, a não ser que a pessoa tenha escolhido "Fazer depois".
  // Decidimos uma vez, quando os dados chegam, para ele não sumir assim que o último passo salva.
  const [emGuia, setEmGuia] = useState(null)
  useEffect(() => {
    if (emGuia === null && !carregando && !erro) setEmGuia(!tudoPronto && !guiaDispensado())
  }, [emGuia, carregando, erro, tudoPronto])

  const dispensar = () => {
    dispensarGuia()
    setEmGuia(false)
  }
  const retomar = () => {
    reabrirGuia()
    setEmGuia(true)
  }

  return (
    <>
      <div>
        <h1 className="tit">Hoje</h1>
        <p className="sub">{dataDeHoje()}</p>
      </div>

      <ErroDados erro={erro} />

      {!erro && (carregando || emGuia === null) && <p className="m">Carregando…</p>}

      {!erro && !carregando && emGuia === true && (
        <Guia config={config} produtos={produtos} porId={porId} aoDispensar={dispensar} aoConcluir={() => setEmGuia(false)} />
      )}

      {!erro && !carregando && emGuia === false && (
        <section className="k passos" aria-label="Preparação do app">
          <div className="passos-topo">
            <b>{tudoPronto ? 'Tudo pronto para orçar' : 'Deixe o app pronto para orçar'}</b>
            <span className="m">
              {tudoPronto
                ? 'O catálogo está montado. O orçamento com PDF e a agenda são as próximas telas.'
                : 'Três passos, nesta ordem. O preço de cada serviço sai daqui.'}
            </span>
          </div>
          <Passo
            para="/mais/configuracoes"
            feito={temHora}
            titulo="Defina o valor da sua hora"
            detalhe={temHora
              ? `${brl(config.valorHora)} por hora, margem padrão de ${paraCampo(config.margemPadrao ?? 0)}%`
              : 'Quanto você precisa ganhar por hora de trabalho.'}
          />
          <Passo
            para="/mais/catalogo?aba=produtos"
            feito={nProdutos > 0}
            titulo="Cadastre os produtos que você usa"
            detalhe={nProdutos > 0
              ? plural(nProdutos, 'produto cadastrado', 'produtos cadastrados')
              : 'Shampoo, cera, microfibra: o preço da embalagem e quanto ela rende.'}
          />
          <Passo
            para="/mais/catalogo"
            feito={nServicos > 0}
            titulo="Monte os seus serviços"
            detalhe={nServicos > 0
              ? plural(nServicos, 'serviço pronto', 'serviços prontos')
              : 'O tempo que cada serviço leva e os produtos que gasta.'}
          />
          {!tudoPronto && (
            <div className="passos-rodape">
              <button type="button" className="b" onClick={retomar}>Continuar o passo a passo</button>
            </div>
          )}
        </section>
      )}
    </>
  )
}
