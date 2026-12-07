import { useState } from 'react'
import { useAuth } from '../auth'
import { alternarAtivo, salvarServico } from '../dados'
import { brl } from '../lib/calculo'
import { formatarTempo, lerNumero, paraCampo, resumoServico, validarServico } from '../lib/catalogo'
import { mensagemDados } from '../lib/erros'
import Folha from './Folha'
import Etiqueta from './Etiqueta'
import { Icone } from './Icone'

let contador = 0
const novaChave = () => ++contador

export default function ServicoFolha({ servico, produtos, porId, config, aoFechar }) {
  const { user } = useAuth()
  const [nome, setNome] = useState(servico?.nome ?? '')
  const [tempo, setTempo] = useState(paraCampo(servico?.tempoMin))
  const [margem, setMargem] = useState(paraCampo(servico?.margem))
  const [linhas, setLinhas] = useState(() =>
    (servico?.insumos ?? []).map((i) => ({ chave: novaChave(), produtoId: i.produtoId, quantidade: paraCampo(i.quantidade) }))
  )
  const [erros, setErros] = useState({})
  const [erroGeral, setErroGeral] = useState('')
  const [salvando, setSalvando] = useState(false)
  const desativado = servico?.ativo === false

  // Produtos que podem ser escolhidos: os ativos, mais os que este serviço já usa
  const usados = new Set(linhas.map((l) => l.produtoId))
  const opcoes = produtos.filter((p) => p.ativo !== false || usados.has(p.id))

  // Etiqueta ao vivo, com o que já foi digitado
  const t = lerNumero(tempo)
  const m = String(margem).trim() === '' ? null : lerNumero(margem)
  const insumosValidos = linhas
    .map((l) => ({ produtoId: l.produtoId, quantidade: lerNumero(l.quantidade) }))
    .filter((l) => l.produtoId && l.quantidade > 0)
  const resumo = t > 0 ? resumoServico({ tempoMin: t, margem: m, insumos: insumosValidos }, porId, config) : null

  const mudarLinha = (chave, campo, valor) =>
    setLinhas((ls) => ls.map((l) => (l.chave === chave ? { ...l, [campo]: valor } : l)))

  async function salvar(e) {
    e.preventDefault()
    const { erros: novos, valor } = validarServico({ nome, tempo, margem, insumos: linhas })
    setErros(novos)
    if (!valor) return
    setSalvando(true)
    setErroGeral('')
    try {
      await salvarServico(user.uid, servico?.id, valor)
      aoFechar()
    } catch (err) {
      setErroGeral(mensagemDados(err))
      setSalvando(false)
    }
  }

  async function alternar() {
    setSalvando(true)
    setErroGeral('')
    try {
      await alternarAtivo(user.uid, 'servicos', servico.id, desativado)
      aoFechar()
    } catch (err) {
      setErroGeral(mensagemDados(err))
      setSalvando(false)
    }
  }

  return (
    <Folha
      titulo={servico ? 'Editar serviço' : 'Novo serviço'}
      aoFechar={aoFechar}
      rodape={
        <>
          <button type="button" className="b g2" onClick={aoFechar}>Cancelar</button>
          <button type="submit" form="form-servico" className="b" disabled={salvando}>
            {salvando ? 'Salvando…' : 'Salvar serviço'}
          </button>
        </>
      }
    >
      <Etiqueta resumo={resumo} />

      <form id="form-servico" className="folha-form" onSubmit={salvar} noValidate>
        <label className="f">Nome do serviço
          <input value={nome} onChange={(e) => setNome(e.target.value)} aria-invalid={!!erros.nome}
            placeholder="Lavagem completa" maxLength={120} />
          {erros.nome && <span className="erro" role="alert">{erros.nome}</span>}
        </label>

        <label className="f">Tempo do serviço (minutos)
          <input inputMode="decimal" value={tempo} onChange={(e) => setTempo(e.target.value)}
            aria-invalid={!!erros.tempo} placeholder="90" />
          {t > 0 && <span className="m">{formatarTempo(t)} de trabalho.</span>}
          {erros.tempo && <span className="erro" role="alert">{erros.tempo}</span>}
        </label>

        <fieldset className="insumos">
          <legend>Produtos usados</legend>
          {opcoes.length === 0 && linhas.length === 0 && (
            <p className="m">
              Você ainda não cadastrou produtos. Cadastre na aba Produtos para usar aqui. Um serviço só
              com mão de obra também funciona.
            </p>
          )}
          {linhas.map((l, i) => {
            const e = erros.linhas?.[i] ?? {}
            const p = porId[l.produtoId]
            return (
              <div className="insumo" key={l.chave}>
                <label className="f">Produto
                  <select value={l.produtoId} onChange={(ev) => mudarLinha(l.chave, 'produtoId', ev.target.value)}
                    aria-invalid={!!e.produtoId}>
                    <option value="">Escolha o produto</option>
                    {opcoes.map((o) => (
                      <option key={o.id} value={o.id}>{o.nome}{o.ativo === false ? ' (desativado)' : ''}</option>
                    ))}
                    {l.produtoId && !porId[l.produtoId] && <option value={l.produtoId}>Produto não encontrado</option>}
                  </select>
                </label>
                <label className="f">Usos
                  <input inputMode="decimal" value={l.quantidade} aria-invalid={!!e.quantidade}
                    onChange={(ev) => mudarLinha(l.chave, 'quantidade', ev.target.value)} placeholder="1" />
                </label>
                <button type="button" className="ib" aria-label={`Remover ${p?.nome ?? 'produto'}`}
                  onClick={() => setLinhas((ls) => ls.filter((x) => x.chave !== l.chave))}>
                  <Icone nome="lixo" />
                </button>
                {p && <span className="m insumo-info">{brl(p.custoUnitario)} por uso</span>}
                {(e.produtoId || e.quantidade) && (
                  <span className="erro insumo-info" role="alert">{e.produtoId || e.quantidade}</span>
                )}
              </div>
            )
          })}
          {erros.insumos && <span className="erro" role="alert">{erros.insumos}</span>}
          <button type="button" className="b g2"
            onClick={() => setLinhas((ls) => [...ls, { chave: novaChave(), produtoId: '', quantidade: '1' }])}
            disabled={opcoes.length === 0}>
            <Icone nome="mais" tamanho={18} />Adicionar produto
          </button>
        </fieldset>

        <label className="f">Margem deste serviço (%)
          <input inputMode="decimal" value={margem} onChange={(e) => setMargem(e.target.value)}
            aria-invalid={!!erros.margem} aria-describedby="d-mg"
            placeholder={config?.margemPadrao != null ? paraCampo(config.margemPadrao) : 'Margem padrão'} />
          <span className="m" id="d-mg">
            Deixe vazio para usar a margem padrão{config?.margemPadrao != null ? ` (${paraCampo(config.margemPadrao)}%)` : ''}.
          </span>
          {erros.margem && <span className="erro" role="alert">{erros.margem}</span>}
        </label>

        {servico && (
          <div className="zona">
            <span className="m">
              {desativado
                ? 'Este serviço está desativado e não aparece ao orçar.'
                : 'Desativar não apaga nada: o serviço só deixa de aparecer ao montar orçamentos novos.'}
            </span>
            <button type="button" className="b g2" onClick={alternar} disabled={salvando}>
              {desativado ? 'Reativar serviço' : 'Desativar serviço'}
            </button>
          </div>
        )}
        {erroGeral && <p className="erro" role="alert">{erroGeral}</p>}
      </form>
    </Folha>
  )
}
