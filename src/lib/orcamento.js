import { calcularOrcamento, centavos } from './calculo'
import { lerNumero, resumoServico } from './catalogo'

// ---------- Itens ----------

// Monta uma linha do orçamento a partir de um serviço do catálogo, com os preços de AGORA.
// A linha guarda uma cópia dos valores: se o catálogo mudar depois, este orçamento não muda.
// O preço unitário é calculado uma vez e a linha é unitário x quantidade, para o total
// bater exatamente com o que aparece no PDF (3 x R$ 33,33 = R$ 99,99, sem centavo perdido).
export function montarItem(servico, quantidade, porId, config) {
  const q = Number(quantidade)
  if (!Number.isInteger(q) || q < 1 || q > 999) return { pendente: 'quantidade' }

  const r = resumoServico(
    {
      tempoMin: servico.tempoMin,
      margem: typeof servico.margem === 'number' ? servico.margem : null,
      insumos: servico.insumos ?? [],
    },
    porId,
    config
  )
  if (r.pendente) return r
  if (r.faltando.length > 0) return { pendente: 'produto' }

  return {
    servicoId: servico.id,
    nome: servico.nome,
    quantidade: q,
    tempoMin: servico.tempoMin,
    margem: r.margemUsada,
    insumos: (servico.insumos ?? []).map((i) => ({
      produtoId: i.produtoId,
      nome: porId[i.produtoId].nome,
      quantidade: i.quantidade,
      custoUnitario: porId[i.produtoId].custoUnitario,
    })),
    precoUnitario: r.preco,
    custoProdutos: centavos(r.custoProdutos * q),
    custoMaoDeObra: centavos(r.custoMaoDeObra * q),
    custoTotal: centavos(r.custoTotal * q),
    preco: centavos(r.preco * q),
  }
}

// ---------- Orçamento ----------

// Confere tudo que a pessoa preencheu. `desconto` e `validadeDias` chegam como texto do campo.
// Devolve { erros, valor } e o valor é exatamente o que vai para o Firestore (sem número nem datas).
export function montarOrcamento({ cliente = {}, itens = [], desconto = '', validadeDias = '7', observacoes = '' }) {
  const erros = {}

  const nome = String(cliente.nome ?? '').trim()
  const telefone = String(cliente.telefone ?? '').trim()
  if (!nome) erros.clienteNome = 'Informe o nome do cliente.'
  else if (nome.length > 120) erros.clienteNome = 'Use no máximo 120 letras.'
  if (telefone.length > 30) erros.clienteTelefone = 'Use no máximo 30 caracteres.'

  if (itens.length === 0) erros.itens = 'Adicione pelo menos um serviço.'
  else if (itens.length > 50) erros.itens = 'Use no máximo 50 serviços por orçamento.'

  const subtotal = centavos(itens.reduce((s, i) => s + i.preco, 0))
  let d = 0
  if (String(desconto).trim() !== '') {
    d = lerNumero(desconto)
    if (d === null) erros.desconto = 'Digite só o valor do desconto, por exemplo 20,00.'
    else if (d > subtotal) erros.desconto = 'O desconto não pode ser maior que o subtotal.'
  }

  const v = lerNumero(validadeDias)
  if (v === null || !Number.isInteger(v) || v < 1 || v > 365) erros.validadeDias = 'Informe de 1 a 365 dias.'

  const obs = String(observacoes ?? '').trim()
  if (obs.length > 500) erros.observacoes = 'Use no máximo 500 letras.'

  if (Object.keys(erros).length) return { erros, valor: null }
  return {
    erros,
    valor: {
      cliente: telefone ? { nome, telefone } : { nome },
      itens,
      totais: calcularOrcamento(itens, d),
      validadeDias: v,
      observacoes: obs,
    },
  }
}

// ---------- Situação do orçamento ----------

export const STATUS = {
  rascunho: 'Rascunho',
  enviado: 'Enviado',
  aprovado: 'Aprovado',
  agendado: 'Agendado',
  em_andamento: 'Em andamento',
  concluido: 'Concluído',
  recusado: 'Recusado',
  cancelado: 'Cancelado',
}

export const ACAO_STATUS = {
  enviado: 'Marcar como enviado',
  aprovado: 'O cliente aprovou',
  recusado: 'O cliente recusou',
  em_andamento: 'Iniciar serviço',
  concluido: 'Concluir serviço',
  cancelado: 'Cancelar serviço',
}

// Próximos passos por botão. Aprovado -> agendado pede dia e hora, então tem formulário próprio.
export const proximosStatus = (status) => ({
  rascunho: ['enviado'],
  enviado: ['aprovado', 'recusado'],
  aprovado: ['cancelado'],
  agendado: ['em_andamento', 'cancelado'],
  em_andamento: ['concluido'],
}[status] ?? [])

export const podeAgendar = (status) => status === 'aprovado' || status === 'agendado'

// ---------- Datas e nomes ----------

export const numeroFmt = (n) => (Number.isInteger(n) && n >= 0 ? String(n).padStart(4, '0') : '----')

export function validadeAte(criadoEmMs, dias) {
  const d = new Date(criadoEmMs)
  d.setDate(d.getDate() + dias)
  return d.getTime()
}

export const dataBR = (ms) => new Date(ms).toLocaleDateString('pt-BR')

export function nomeArquivoPdf(orc) {
  const cliente = String(orc.cliente?.nome ?? 'cliente')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
  return `orcamento-${numeroFmt(orc.numero)}-${cliente || 'cliente'}.pdf`
}
