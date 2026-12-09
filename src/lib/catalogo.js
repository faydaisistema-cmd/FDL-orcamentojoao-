import { calcularItem, centavos } from './calculo'

// ---------- Números no formato brasileiro ----------

// Lê o que a pessoa digitou: "12,5", "1.234,56", "R$ 48", "12.5".
// Devolve um número >= 0 ou null se não der para entender (campo vazio, letras, negativo).
export function lerNumero(texto) {
  if (typeof texto === 'number') return Number.isFinite(texto) && texto >= 0 ? texto : null
  if (typeof texto !== 'string') return null
  const t = texto.replace(/R\$|\s/g, '')
  if (!/^[\d.,]+$/.test(t) || !/\d/.test(t)) return null

  const temVirgula = t.includes(',')
  const temPonto = t.includes('.')
  let normal
  if (temVirgula && temPonto) {
    // O último separador é o decimal: "1.234,56" (BR) ou "1,234.56" (US)
    normal = t.lastIndexOf(',') > t.lastIndexOf('.')
      ? t.replace(/\./g, '').replace(',', '.')
      : t.replace(/,/g, '')
  } else if (temVirgula) {
    if (t.split(',').length > 2) return null
    normal = t.replace(',', '.')
  } else if (temPonto) {
    const partes = t.split('.')
    const milhar = partes.slice(1).every((p) => p.length === 3) && !t.startsWith('0.')
    if (partes.length > 2 && !milhar) return null
    normal = milhar ? partes.join('') : t // "1.234" = mil duzentos e trinta e quatro; "12.5" = doze e meio
  } else {
    normal = t
  }
  const n = Number(normal)
  return Number.isFinite(n) && n >= 0 ? n : null
}

// Número -> texto para campo de digitação (vírgula decimal)
export const paraCampo = (n) =>
  typeof n === 'number' && Number.isFinite(n) ? String(Number(n.toFixed(4))).replace('.', ',') : ''

export const pct = (v) =>
  `${(v * 100).toLocaleString('pt-BR', { maximumFractionDigits: 1 })}%`

export function formatarTempo(min) {
  const m = Math.round(Number(min) || 0)
  if (m < 60) return `${m} min`
  const h = Math.floor(m / 60)
  const r = m % 60
  return r ? `${h} h ${String(r).padStart(2, '0')}` : `${h} h`
}

// ---------- Configurações ----------

// Valida valor da hora e margem padrão (usado em Configurações e no guia de primeiros passos).
// `empresa` é opcional: só entra no resultado quando for informada.
// Endereço do app para montar o link da pesquisa. Aceita "app.vercel.app" ou "https://app.vercel.app/".
// Guarda só a origem (https://dominio). Vazio apaga e volta a usar o endereço aberto no aparelho.
export function lerEnderecoApp(texto) {
  const t = String(texto ?? '').trim()
  if (!t) return { valor: '' }
  try {
    const u = new URL(/^https?:\/\//i.test(t) ? t : `https://${t}`)
    if (u.protocol !== 'https:' || !u.hostname.includes('.')) return { erro: 'Use o endereço completo do app, por exemplo https://meuapp.vercel.app.' }
    return { valor: u.origin }
  } catch {
    return { erro: 'Use o endereço completo do app, por exemplo https://meuapp.vercel.app.' }
  }
}

export function validarConfig({ valorHora, margem, empresa, urlApp }) {
  const erros = {}
  const h = lerNumero(valorHora)
  if (h === null || h <= 0) erros.valorHora = 'Informe quanto vale uma hora do seu trabalho, por exemplo 70.'
  else if (h > 10000) erros.valorHora = 'Esse valor parece alto demais. Confira.'

  const m = lerNumero(margem)
  if (m === null) erros.margem = 'Informe a margem em %, por exemplo 40.'
  else if (m > 1000) erros.margem = 'A margem passa de 1000%. Confira.'

  const e = empresa === undefined ? undefined : String(empresa).trim()
  if (e !== undefined && e.length > 80) erros.empresa = 'Use no máximo 80 letras.'

  const end = urlApp === undefined ? undefined : lerEnderecoApp(urlApp)
  if (end?.erro) erros.urlApp = end.erro

  if (Object.keys(erros).length) return { erros, valor: null }
  const valor = { valorHora: h, margemPadrao: m }
  if (e !== undefined) valor.empresa = e
  if (end !== undefined) valor.urlApp = end.valor
  return { erros, valor }
}

// ---------- Produtos ----------

// Custo de cada uso com 4 casas: um produto barato que rende muito (R$ 5 / 200 usos)
// custa R$ 0,025 por uso, e arredondar em centavos distorceria o serviço.
export const custoPorUso = (precoEmbalagem, rendimento) =>
  rendimento > 0 ? Math.round((precoEmbalagem / rendimento) * 10000) / 10000 : 0

export function validarProduto({ nome, preco, rendimento }) {
  const erros = {}
  const n = String(nome ?? '').trim()
  if (!n) erros.nome = 'Informe o nome do produto.'
  else if (n.length > 120) erros.nome = 'Use no máximo 120 letras.'

  const p = lerNumero(preco)
  if (p === null) erros.preco = 'Informe o preço da embalagem, por exemplo 48,00.'
  else if (p > 1000000) erros.preco = 'Esse valor parece alto demais. Confira.'

  const r = lerNumero(rendimento)
  if (r === null || r <= 0) erros.rendimento = 'Informe quantos usos a embalagem rende, por exemplo 20.'
  else if (r > 1000000) erros.rendimento = 'Esse valor parece alto demais. Confira.'

  if (Object.keys(erros).length) return { erros, valor: null }
  return {
    erros,
    valor: { nome: n, precoEmbalagem: p, rendimento: r, custoUnitario: custoPorUso(p, r) },
  }
}

// ---------- Serviços ----------

export function validarServico({ nome, tempo, margem, insumos = [] }) {
  const erros = {}
  const n = String(nome ?? '').trim()
  if (!n) erros.nome = 'Informe o nome do serviço.'
  else if (n.length > 120) erros.nome = 'Use no máximo 120 letras.'

  const t = lerNumero(tempo)
  if (t === null || t <= 0) erros.tempo = 'Informe o tempo em minutos, por exemplo 90.'
  else if (t > 24 * 60) erros.tempo = 'O tempo passa de 24 horas. Confira.'

  let m = null
  if (String(margem ?? '').trim() !== '') {
    m = lerNumero(margem)
    if (m === null) erros.margem = 'Digite só o número, por exemplo 40. Deixe vazio para usar a margem padrão.'
    else if (m > 1000) erros.margem = 'A margem passa de 1000%. Confira.'
  }

  const linhas = []
  const vistos = new Set()
  insumos.forEach((linha, i) => {
    const q = lerNumero(linha.quantidade)
    const erro = {}
    if (!linha.produtoId) erro.produtoId = 'Escolha o produto.'
    else if (vistos.has(linha.produtoId)) erro.produtoId = 'Esse produto já está na lista. Some as quantidades numa linha só.'
    if (q === null || q <= 0) erro.quantidade = 'Informe quantos usos.'
    if (linha.produtoId) vistos.add(linha.produtoId)
    if (Object.keys(erro).length) linhas[i] = erro
    else linhas[i] = null
  })
  if (insumos.length > 30) erros.insumos = 'Use no máximo 30 produtos por serviço.'
  if (linhas.some(Boolean)) erros.linhas = linhas

  if (Object.keys(erros).length) return { erros, valor: null }
  return {
    erros,
    valor: {
      nome: n,
      tempoMin: t,
      margem: m,
      insumos: insumos.map((l) => ({ produtoId: l.produtoId, quantidade: lerNumero(l.quantidade) })),
    },
  }
}

// Preço sugerido de um serviço com os preços ATUAIS dos produtos.
// Devolve { pendente } quando falta o valor da hora, ou o cálculo completo.
export function resumoServico({ tempoMin, margem, insumos = [] }, produtosPorId, config) {
  const valorHora = config?.valorHora
  if (typeof valorHora !== 'number' || !(valorHora > 0)) return { pendente: 'valorHora' }

  const faltando = []
  const lista = []
  for (const i of insumos) {
    const p = produtosPorId[i.produtoId]
    if (!p) faltando.push(i.produtoId)
    else lista.push({ quantidade: i.quantidade, custoUnitario: p.custoUnitario })
  }
  const margemUsada = typeof margem === 'number' ? margem : (config.margemPadrao ?? 0)
  try {
    const item = calcularItem({ insumos: lista, tempoMin, quantidade: 1, margem: margemUsada }, valorHora)
    const lucro = centavos(item.preco - item.custoTotal)
    return {
      ...item,
      lucro,
      margemReal: item.preco > 0 ? lucro / item.preco : 0,
      margemUsada,
      faltando,
    }
  } catch {
    return { pendente: 'invalido' }
  }
}

// Quantos serviços ativos usam cada produto: { produtoId: n }
export function usosPorProduto(servicos) {
  const mapa = {}
  for (const s of servicos) {
    if (s.ativo === false) continue
    for (const i of s.insumos ?? []) mapa[i.produtoId] = (mapa[i.produtoId] ?? 0) + 1
  }
  return mapa
}
