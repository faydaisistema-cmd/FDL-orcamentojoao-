import { useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../auth'
import { criarOrcamento, novosIds, useClientes, useConfig, useProdutos, useServicos } from '../dados'
import { brl } from '../lib/calculo'
import { mensagemDados } from '../lib/erros'
import { montarItem, montarOrcamento } from '../lib/orcamento'
import { Icone } from '../components/Icone'
import ErroDados from '../components/ErroDados'
import ServicoSeletor from '../components/ServicoSeletor'

export default function OrcarNovo() {
  const { user } = useAuth()
  const navegar = useNavigate()
  const { state: vindoDoPedido } = useLocation() // nome e telefone vindos de um pedido de agendamento
  const { config, erro: erroConfig } = useConfig()
  const produtos = useProdutos()
  const servicos = useServicos()
  const clientes = useClientes()
  const erro = erroConfig || produtos.erro || servicos.erro || clientes.erro

  const [clienteId, setClienteId] = useState('') // '' = novo cliente
  const [nome, setNome] = useState(vindoDoPedido?.nome ?? '')
  const [telefone, setTelefone] = useState(vindoDoPedido?.telefone ?? '')
  const [linhas, setLinhas] = useState([]) // [{ servicoId, quantidade }]
  const [desconto, setDesconto] = useState('')
  const [validade, setValidade] = useState('7')
  const [obs, setObs] = useState('')
  const [escolhendo, setEscolhendo] = useState(false)
  const [erros, setErros] = useState({})
  const [erroGeral, setErroGeral] = useState('')
  const [salvando, setSalvando] = useState(false)
  const ids = useRef(null) // ids do orçamento e do cliente novo, fixos enquanto o formulário estiver aberto

  const porId = useMemo(() => Object.fromEntries(produtos.itens.map((p) => [p.id, p])), [produtos.itens])
  const porServico = useMemo(() => Object.fromEntries(servicos.itens.map((s) => [s.id, s])), [servicos.itens])
  const temHora = typeof config?.valorHora === 'number' && config.valorHora > 0
  const carregando = produtos.carregando || servicos.carregando || clientes.carregando
  const existente = clientes.itens.find((c) => c.id === clienteId)

  // Preços sempre calculados com o catálogo de agora
  const montados = linhas.map((l) => ({ l, item: porServico[l.servicoId] ? montarItem(porServico[l.servicoId], l.quantidade, porId, config) : { pendente: 'invalido' } }))
  const pendentes = montados.filter((m) => m.item.pendente)
  const itens = montados.filter((m) => !m.item.pendente).map((m) => m.item)

  const cliente = existente ? { nome: existente.nome, telefone: existente.telefone } : { nome, telefone }
  const previa = montarOrcamento({ cliente: { nome: 'x' }, itens, desconto, validadeDias: validade, observacoes: obs })

  // Some o aviso de um campo assim que a pessoa mexe nele
  const limpar = (...campos) => setErros((e) => Object.fromEntries(Object.entries(e).filter(([k]) => !campos.includes(k))))

  const escolher = (s) => {
    limpar('itens')
    setLinhas((ls) => ls.some((l) => l.servicoId === s.id)
      ? ls.map((l) => (l.servicoId === s.id ? { ...l, quantidade: Math.min(999, l.quantidade + 1) } : l))
      : [...ls, { servicoId: s.id, quantidade: 1 }])
    setEscolhendo(false)
  }
  const mudarQtd = (id, d) => {
    limpar('desconto')
    setLinhas((ls) => ls.map((l) => (l.servicoId === id ? { ...l, quantidade: Math.max(1, Math.min(999, l.quantidade + d)) } : l)))
  }

  async function salvar(e) {
    e.preventDefault()
    setErroGeral('')
    if (pendentes.length) {
      setErroGeral('Há serviços com problema no catálogo. Remova-os ou corrija o catálogo.')
      return
    }
    const { erros: novos, valor } = montarOrcamento({ cliente, itens, desconto, validadeDias: validade, observacoes: obs })
    setErros(novos)
    if (!valor) return
    setSalvando(true)
    try {
      ids.current ??= novosIds(user.uid)
      const { id } = await criarOrcamento(user.uid, valor, { ids: ids.current, clienteId: clienteId || null, empresa: config?.empresa })
      navegar(`/orcar/${id}`, { replace: true })
    } catch (err) {
      setErroGeral(err?.code === 'unavailable'
        ? 'Sem conexão. O orçamento precisa de internet para receber o número. Toque em Salvar de novo quando voltar; se ele já tiver sido salvo, será aberto em vez de duplicar.'
        : mensagemDados(err))
      setSalvando(false)
    }
  }

  const t = previa.valor?.totais ?? { subtotal: itens.reduce((s, i) => s + i.preco, 0), desconto: 0, total: itens.reduce((s, i) => s + i.preco, 0), lucroPrevisto: 0 }

  return (
    <>
      <Link to="/orcar" className="voltar"><Icone nome="voltar" tamanho={20} />Orçamentos</Link>
      <h1 className="tit">Novo orçamento</h1>
      <ErroDados erro={erro} />

      {!erro && !carregando && !temHora && (
        <div className="k aviso-card">
          <span>Defina o valor da sua hora para calcular os preços.</span>
          <Link className="b g2" to="/mais/configuracoes">Abrir Configurações</Link>
        </div>
      )}
      {!erro && !carregando && temHora && servicos.itens.filter((s) => s.ativo !== false).length === 0 && (
        <div className="vazio">
          <b>Cadastre um serviço primeiro</b>
          <span className="m">O orçamento é montado com os serviços do seu catálogo.</span>
          <Link className="b" to="/mais/catalogo">Abrir o catálogo</Link>
        </div>
      )}

      {!erro && temHora && servicos.itens.some((s) => s.ativo !== false) && (
        <form className="orc-form" onSubmit={salvar} noValidate>
          <section className="k">
            <h2 className="sec">Cliente</h2>
            {clientes.itens.length > 0 && (
              <label className="f">Quem é o cliente?
                <select value={clienteId} onChange={(e) => setClienteId(e.target.value)}>
                  <option value="">Novo cliente</option>
                  {clientes.itens.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
                </select>
              </label>
            )}
            {!existente && (
              <>
                <label className="f">Nome
                  <input value={nome} onChange={(e) => { setNome(e.target.value); limpar('clienteNome') }} maxLength={120} aria-invalid={!!erros.clienteNome} />
                  {erros.clienteNome && <span className="erro" role="alert">{erros.clienteNome}</span>}
                </label>
                <label className="f">Telefone (opcional)
                  <input type="tel" inputMode="tel" value={telefone} onChange={(e) => setTelefone(e.target.value)} maxLength={30} />
                  {erros.clienteTelefone && <span className="erro" role="alert">{erros.clienteTelefone}</span>}
                </label>
              </>
            )}
            {existente?.telefone && <span className="m">{existente.telefone}</span>}
          </section>

          <section className="k">
            <h2 className="sec">Serviços</h2>
            {montados.map(({ l, item }) => {
              const s = porServico[l.servicoId]
              return (
                <div className="orc-linha" key={l.servicoId}>
                  <div className="orc-nome">
                    <b>{s?.nome ?? 'Serviço removido'}</b>
                    <span className={item.pendente ? 'erro' : 'm'}>
                      {item.pendente ? 'Não dá para calcular este serviço. Remova ou corrija o catálogo.' : `${brl(item.precoUnitario)} cada`}
                    </span>
                  </div>
                  <div className="qtd" role="group" aria-label={`Quantidade de ${s?.nome ?? 'serviço'}`}>
                    <button type="button" className="ib" aria-label="Diminuir" onClick={() => mudarQtd(l.servicoId, -1)} disabled={l.quantidade <= 1}>−</button>
                    <output aria-live="polite">{l.quantidade}</output>
                    <button type="button" className="ib" aria-label="Aumentar" onClick={() => mudarQtd(l.servicoId, 1)}>+</button>
                  </div>
                  <b className="orc-valor">{item.pendente ? '—' : brl(item.preco)}</b>
                  <button type="button" className="ib" aria-label={`Remover ${s?.nome ?? 'serviço'}`}
                    onClick={() => setLinhas((ls) => ls.filter((x) => x.servicoId !== l.servicoId))}>
                    <Icone nome="lixo" />
                  </button>
                </div>
              )
            })}
            {erros.itens && <span className="erro" role="alert">{erros.itens}</span>}
            <button type="button" className="b g2" onClick={() => setEscolhendo(true)}>
              <Icone nome="mais" tamanho={18} />Adicionar serviço
            </button>
          </section>

          <section className="k">
            <h2 className="sec">Condições</h2>
            <label className="f">Desconto em R$ (opcional)
              <input inputMode="decimal" value={desconto} onChange={(e) => { setDesconto(e.target.value); limpar('desconto') }} placeholder="0,00" aria-invalid={!!erros.desconto} />
              {erros.desconto && <span className="erro" role="alert">{erros.desconto}</span>}
            </label>
            <label className="f">Válido por (dias)
              <input inputMode="numeric" value={validade} onChange={(e) => { setValidade(e.target.value); limpar('validadeDias') }} aria-invalid={!!erros.validadeDias} />
              {erros.validadeDias && <span className="erro" role="alert">{erros.validadeDias}</span>}
            </label>
            <label className="f">Observações no PDF (opcional)
              <textarea rows={3} value={obs} onChange={(e) => setObs(e.target.value)} maxLength={500} placeholder="Forma de pagamento, prazo, cuidados…" />
              {erros.observacoes && <span className="erro" role="alert">{erros.observacoes}</span>}
            </label>
          </section>

          <section className="resumo" aria-live="polite">
            <div><span>Subtotal</span><b>{brl(t.subtotal)}</b></div>
            {t.desconto > 0 && <div><span>Desconto</span><b>− {brl(t.desconto)}</b></div>}
            <div className="total"><span>Total para o cliente</span><b>{brl(t.total)}</b></div>
            {previa.valor && <div className="interno"><span>Seu lucro previsto (só você vê)</span><b>{brl(t.lucroPrevisto)}</b></div>}
          </section>

          {erroGeral && <p className="erro" role="alert">{erroGeral}</p>}
          <button type="submit" className="b" disabled={salvando}>{salvando ? 'Salvando…' : 'Salvar orçamento'}</button>
        </form>
      )}

      {escolhendo && (
        <ServicoSeletor servicos={servicos.itens} porId={porId} config={config} aoEscolher={escolher} aoFechar={() => setEscolhendo(false)} />
      )}
    </>
  )
}
