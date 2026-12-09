import { paraMs } from './calculo'

// Pesquisa de satisfação: três notas de 1 a 5 e um comentário opcional.
export const CRITERIOS = [
  { id: 'qualidade', rotulo: 'Qualidade do serviço' },
  { id: 'pontualidade', rotulo: 'Pontualidade' },
  { id: 'atendimento', rotulo: 'Atendimento' },
]
export const VALIDADE_DIAS = 30 // o link deixa de aceitar resposta depois disso
export const NOTA_MIN = 1
export const NOTA_MAX = 5

// Código do link: 128 bits aleatórios (32 letras/números). Não dá para adivinhar.
export function gerarToken(cripto = globalThis.crypto) {
  const bytes = new Uint8Array(16)
  cripto.getRandomValues(bytes)
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('')
}

export const tokenValido = (t) => typeof t === 'string' && /^[a-f0-9]{32}$/.test(t)

export const primeiroNome = (nome) => String(nome ?? '').trim().split(/\s+/)[0] || 'cliente'

// Confere a resposta do cliente. Devolve { erros, valor } e o valor é o que vai para o Firestore.
export function validarResposta({ notas = {}, comentario = '' } = {}) {
  const erros = {}
  const limpas = {}
  for (const c of CRITERIOS) {
    const n = notas[c.id]
    if (!Number.isInteger(n) || n < NOTA_MIN || n > NOTA_MAX) erros[c.id] = 'Escolha de 1 a 5 estrelas.'
    else limpas[c.id] = n
  }
  const texto = String(comentario ?? '').trim()
  if (texto.length > 500) erros.comentario = 'Use no máximo 500 letras.'
  if (Object.keys(erros).length) return { erros, valor: null }
  return { erros, valor: { notas: limpas, comentario: texto } }
}

const um = (n) => Math.round(n * 10) / 10

export const mediaNotas = (notas) => {
  const v = CRITERIOS.map((c) => notas?.[c.id]).filter((n) => Number.isInteger(n))
  return v.length ? um(v.reduce((s, n) => s + n, 0) / v.length) : null
}

export const foiRespondida = (p) => p?.respondidaEm != null

export const expiraEmMs = (agora = Date.now()) => agora + VALIDADE_DIAS * 86400000

// Link vencido e sem resposta. Pesquisas antigas, sem data de validade, nunca vencem.
export const expirou = (p, agora = Date.now()) => {
  const ms = paraMs(p?.expiraEm)
  return !foiRespondida(p) && ms != null && agora >= ms
}

// Depois de gerar um link novo, o antigo fica para trás. Só contam as respondidas e o link atual de cada orçamento.
export function pesquisasVigentes(pesquisas, orcamentos) {
  const atuais = new Set(orcamentos.map((o) => o.pesquisaToken).filter(Boolean))
  return pesquisas.filter((p) => foiRespondida(p) || atuais.has(p.id))
}

// Números gerais: quantas foram enviadas e respondidas, média, média por critério e últimos comentários.
export function resumoPesquisas(pesquisas, limiteComentarios = 5) {
  const respondidas = pesquisas.filter(foiRespondida)
  const porCriterio = Object.fromEntries(CRITERIOS.map((c) => {
    const v = respondidas.map((p) => p.notas?.[c.id]).filter((n) => Number.isInteger(n))
    return [c.id, v.length ? um(v.reduce((s, n) => s + n, 0) / v.length) : null]
  }))
  const medias = respondidas.map((p) => mediaNotas(p.notas)).filter((m) => m != null)
  return {
    enviadas: pesquisas.length,
    respondidas: respondidas.length,
    taxa: pesquisas.length ? Math.round((respondidas.length / pesquisas.length) * 100) : null,
    media: medias.length ? um(medias.reduce((s, m) => s + m, 0) / medias.length) : null,
    porCriterio,
    comentarios: respondidas
      .filter((p) => p.comentario)
      .sort((a, b) => (paraMs(b.respondidaEm) ?? 0) - (paraMs(a.respondidaEm) ?? 0))
      .slice(0, limiteComentarios)
      .map((p) => ({ cliente: p.clienteNome, texto: p.comentario, media: mediaNotas(p.notas), quando: paraMs(p.respondidaEm) })),
  }
}

// ---------- Envio ----------

export const linkPesquisa = (token, origem) => `${origem}/pesquisa/${token}`

// Endereço salvo nas Configurações vence o que está aberto no aparelho (que pode ser um endereço de teste).
export const origemDoLink = (config, atual) => (typeof config?.urlApp === 'string' && config.urlApp ? config.urlApp : atual)

export const mensagemPesquisa = ({ nome, empresa, link }) =>
  `Olá, ${primeiroNome(nome)}! Aqui é da ${empresa || 'Estética do João'}. Obrigado pela confiança! ` +
  `Pode responder uma pesquisa rapidinha (leva 1 minuto)? ${link}`

// Link do WhatsApp com a mensagem pronta. Com telefone abre a conversa; sem, a pessoa escolhe o contato.
export function urlWhatsApp(telefone, mensagem) {
  let n = String(telefone ?? '').replace(/\D/g, '')
  if (n.length === 10 || n.length === 11) n = '55' + n // DDD + número, sem o código do Brasil
  const texto = encodeURIComponent(mensagem)
  return n.length >= 12 ? `https://wa.me/${n}?text=${texto}` : `https://wa.me/?text=${texto}`
}
