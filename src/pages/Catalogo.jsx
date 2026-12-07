import { useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useConfig, useProdutos, useServicos } from '../dados'
import { brl } from '../lib/calculo'
import { formatarTempo, paraCampo, resumoServico, usosPorProduto } from '../lib/catalogo'
import { Icone } from '../components/Icone'
import ErroDados from '../components/ErroDados'
import ProdutoFolha from '../components/ProdutoFolha'
import ServicoFolha from '../components/ServicoFolha'

const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`

export default function Catalogo() {
  const [params, setParams] = useSearchParams()
  const aba = params.get('aba') === 'produtos' ? 'produtos' : 'servicos'
  const [mostrarOff, setMostrarOff] = useState(false)
  const [folha, setFolha] = useState(null) // { tipo: 'produto' | 'servico', item }

  const { config } = useConfig()
  const produtos = useProdutos()
  const servicos = useServicos()
  const erro = produtos.erro || servicos.erro
  const carregando = produtos.carregando || servicos.carregando

  const porId = useMemo(() => Object.fromEntries(produtos.itens.map((p) => [p.id, p])), [produtos.itens])
  const usos = useMemo(() => usosPorProduto(servicos.itens), [servicos.itens])
  const temHora = typeof config?.valorHora === 'number' && config.valorHora > 0

  const lista = aba === 'servicos' ? servicos.itens : produtos.itens
  const desativados = lista.filter((i) => i.ativo === false).length
  const visiveis = lista.filter((i) => mostrarOff || i.ativo !== false)

  const trocarAba = (nova) => setParams(nova === 'servicos' ? {} : { aba: nova }, { replace: true })

  return (
    <>
      <Link to="/mais" className="voltar"><Icone nome="voltar" tamanho={20} />Mais</Link>
      <h1 className="tit">Catálogo</h1>

      <div className="seg" role="tablist" aria-label="Catálogo">
        {[['servicos', 'Serviços'], ['produtos', 'Produtos']].map(([id, nome]) => (
          <button key={id} type="button" role="tab" id={`aba-${id}`} aria-selected={aba === id}
            aria-controls="painel-catalogo" onClick={() => trocarAba(id)}>
            {nome}
          </button>
        ))}
      </div>

      <div id="painel-catalogo" role="tabpanel" aria-labelledby={`aba-${aba}`} className="painel-catalogo">
        <ErroDados erro={erro} />

        {!erro && (
          <>
            <button type="button" className="b"
              onClick={() => setFolha({ tipo: aba === 'servicos' ? 'servico' : 'produto', item: null })}>
              <Icone nome="mais" tamanho={20} />{aba === 'servicos' ? 'Novo serviço' : 'Novo produto'}
            </button>

            {aba === 'servicos' && !temHora && !carregando && (
              <div className="k aviso-card">
                <span>Para ver o preço sugerido de cada serviço, defina o valor da sua hora.</span>
                <Link className="b g2" to="/mais/configuracoes">Abrir Configurações</Link>
              </div>
            )}

            {carregando && <p className="m">Carregando…</p>}

            {!carregando && visiveis.length === 0 && (
              <div className="vazio">
                {aba === 'servicos' ? (
                  <>
                    <b>Nenhum serviço ainda</b>
                    <span className="m">
                      Um serviço junta o tempo que você leva e os produtos que gasta. O app calcula o preço sugerido.
                      {produtos.itens.length === 0 && ' Comece cadastrando os produtos que você usa.'}
                    </span>
                  </>
                ) : (
                  <>
                    <b>Nenhum produto ainda</b>
                    <span className="m">Cadastre o que você gasta nos serviços, como shampoo, cera e microfibra.</span>
                  </>
                )}
              </div>
            )}

            <ul className="lista">
              {aba === 'servicos' && visiveis.map((s) => {
                const r = resumoServico(
                  { tempoMin: s.tempoMin, margem: typeof s.margem === 'number' ? s.margem : null, insumos: s.insumos ?? [] },
                  porId, config
                )
                const n = (s.insumos ?? []).length
                return (
                  <li key={s.id}>
                    <button type="button" className={`item${s.ativo === false ? ' off' : ''}`}
                      onClick={() => setFolha({ tipo: 'servico', item: s })}>
                      <span className="item-texto">
                        <span className="nome">{s.nome}</span>
                        <span className="m">
                          {formatarTempo(s.tempoMin)} · {n === 0 ? 'só mão de obra' : plural(n, 'produto', 'produtos')}
                        </span>
                        {s.ativo === false && <span className="chip">Desativado</span>}
                      </span>
                      {!r.pendente ? (
                        <span className="preco">{brl(r.preco)}<small>lucro {brl(r.lucro)}</small></span>
                      ) : (
                        <span className="preco sem">R$ —<small>sem valor da hora</small></span>
                      )}
                    </button>
                  </li>
                )
              })}

              {aba === 'produtos' && visiveis.map((p) => (
                <li key={p.id}>
                  <button type="button" className={`item${p.ativo === false ? ' off' : ''}`}
                    onClick={() => setFolha({ tipo: 'produto', item: p })}>
                    <span className="item-texto">
                      <span className="nome">{p.nome}</span>
                      <span className="m">{brl(p.precoEmbalagem)} · rende {paraCampo(p.rendimento)} usos</span>
                      {p.ativo === false && <span className="chip">Desativado</span>}
                      {p.ativo !== false && usos[p.id] > 0 && (
                        <span className="chip">Em {plural(usos[p.id], 'serviço', 'serviços')}</span>
                      )}
                    </span>
                    <span className="preco">{brl(p.custoUnitario)}<small>por uso</small></span>
                  </button>
                </li>
              ))}
            </ul>

            {desativados > 0 && (
              <label className="check">
                <input type="checkbox" checked={mostrarOff} onChange={(e) => setMostrarOff(e.target.checked)} />
                Mostrar desativados ({desativados})
              </label>
            )}
          </>
        )}
      </div>

      {folha?.tipo === 'produto' && (
        <ProdutoFolha produto={folha.item} usos={folha.item ? usos[folha.item.id] ?? 0 : 0} aoFechar={() => setFolha(null)} />
      )}
      {folha?.tipo === 'servico' && (
        <ServicoFolha servico={folha.item} produtos={produtos.itens} porId={porId} config={config} aoFechar={() => setFolha(null)} />
      )}
    </>
  )
}
