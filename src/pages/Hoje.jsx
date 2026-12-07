import { Link } from 'react-router-dom'
import { useConfig, useProdutos, useServicos } from '../dados'
import { brl } from '../lib/calculo'
import { paraCampo } from '../lib/catalogo'
import { Icone } from '../components/Icone'
import ErroDados from '../components/ErroDados'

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

  const nProdutos = produtos.filter((p) => p.ativo !== false).length
  const nServicos = servicos.filter((s) => s.ativo !== false).length
  const temHora = typeof config?.valorHora === 'number' && config.valorHora > 0
  const tudoPronto = temHora && nProdutos > 0 && nServicos > 0

  return (
    <>
      <div>
        <h1 className="tit">Hoje</h1>
        <p className="sub">{dataDeHoje()}</p>
      </div>

      <ErroDados erro={erro} />

      {!erro && (c1 || c2 || c3) && <p className="m">Carregando…</p>}

      {!erro && !(c1 || c2 || c3) && (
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
              ? `${plural(nProdutos, 'produto cadastrado', 'produtos cadastrados')}`
              : 'Shampoo, cera, microfibra: o preço da embalagem e quanto ela rende.'}
          />
          <Passo
            para="/mais/catalogo"
            feito={nServicos > 0}
            titulo="Monte os seus serviços"
            detalhe={nServicos > 0
              ? `${plural(nServicos, 'serviço pronto', 'serviços prontos')}`
              : 'O tempo que cada serviço leva e os produtos que gasta.'}
          />
        </section>
      )}
    </>
  )
}
