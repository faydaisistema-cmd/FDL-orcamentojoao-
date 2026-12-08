import { brl } from '../lib/calculo'
import { formatarTempo } from '../lib/catalogo'
import { montarItem } from '../lib/orcamento'
import Folha from './Folha'

// Lista os serviços ativos do catálogo para escolher um e juntar ao orçamento.
export default function ServicoSeletor({ servicos, porId, config, aoEscolher, aoFechar }) {
  const ativos = servicos.filter((s) => s.ativo !== false)
  return (
    <Folha titulo="Adicionar serviço" aoFechar={aoFechar}>
      {ativos.length === 0 && <p className="m">Nenhum serviço ativo no catálogo.</p>}
      <ul className="lista">
        {ativos.map((s) => {
          const i = montarItem(s, 1, porId, config)
          return (
            <li key={s.id}>
              <button type="button" className="item" disabled={!!i.pendente} onClick={() => aoEscolher(s)}>
                <span className="item-texto">
                  <span className="nome">{s.nome}</span>
                  <span className="m">
                    {formatarTempo(s.tempoMin)}
                    {i.pendente === 'produto' && ' · falta um produto no catálogo'}
                    {i.pendente === 'valorHora' && ' · defina o valor da hora'}
                  </span>
                </span>
                <span className="preco">{i.pendente ? 'R$ —' : brl(i.precoUnitario)}</span>
              </button>
            </li>
          )
        })}
      </ul>
    </Folha>
  )
}
