import { lerDataHora, paraCampos, horaBR, rotuloDia } from './agenda'

// ---------- Nome do link (slug) ----------

// Palavras que não podem ser o nome do link, para não confundir com as telas do app.
const RESERVADOS = ['agendar', 'agendamento', 'agenda', 'admin', 'app', 'api', 'login', 'pesquisa', 'orcar', 'painel', 'mais', 'novo', 'clientes', 'catalogo', 'configuracoes']

// Transforma um nome em algo que serve de endereço: "Estética do João!" -> "estetica-do-joao"
export function sugerirSlug(texto) {
  return String(texto ?? '')
    .normalize('NFD').replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 40)
    .replace(/-+$/g, '')
}

export const SLUG_REGEX = /^[a-z0-9]+(-[a-z0-9]+)*$/

export function validarSlug(texto) {
  const s = sugerirSlug(texto)
  if (s.length < 3) return { erro: 'Use pelo menos 3 letras ou números.', valor: null }
  if (!SLUG_REGEX.test(s)) return { erro: 'Use só letras, números e hífen.', valor: null }
  if (RESERVADOS.includes(s)) return { erro: 'Esse nome é reservado. Escolha outro.', valor: null }
  return { erro: null, valor: s }
}

export const linkAgendamento = (slug, origem) => `${origem}/agendar/${slug}`

// WhatsApp do João: só números, com DDD (e opcionalmente 55). Vazio é permitido.
export function lerWhatsApp(texto) {
  const t = String(texto ?? '').trim()
  if (!t) return { valor: '' }
  let n = t.replace(/\D/g, '')
  if (n.length === 10 || n.length === 11) n = `55${n}`
  if (n.length < 12 || n.length > 13) return { erro: 'Informe o WhatsApp com DDD, por exemplo (47) 99999-0000.' }
  return { valor: n }
}

// ---------- Horários que o João oferece ----------

// Um horário é identificado pela data e hora de início: o mesmo horário nunca é criado duas vezes.
export function idHorario(ms) {
  const { data, hora } = paraCampos(ms)
  return `${data.replace(/-/g, '')}${hora.replace(':', '')}`
}

const MIN_DURACAO = 15
const MAX_DURACAO = 480
export const MAX_HORARIOS_POR_VEZ = 24

// Corta uma faixa (ex.: 08:00 às 17:00) em horários de mesma duração.
export function gerarHorarios({ data, inicio, fim, duracaoMin }, agora = Date.now()) {
  const ini = lerDataHora(data, inicio, agora)
  if (ini.erro) return { erro: ini.erro, horarios: [] }
  const fi = lerDataHora(data, fim, 0)
  if (fi.erro) return { erro: 'Informe a hora em que termina.', horarios: [] }
  const dur = Number(duracaoMin)
  if (!Number.isInteger(dur) || dur < MIN_DURACAO || dur > MAX_DURACAO) return { erro: 'Duração de 15 minutos a 8 horas.', horarios: [] }
  if (fi.ms <= ini.ms) return { erro: 'O fim precisa ser depois do início.', horarios: [] }

  const horarios = []
  for (let t = ini.ms; t + dur * 60000 <= fi.ms; t += dur * 60000) {
    if (t > agora) horarios.push({ inicio: t, fim: t + dur * 60000 })
  }
  if (horarios.length === 0) return { erro: 'Nenhum horário cabe nessa faixa. Aumente o fim ou diminua a duração.', horarios }
  if (horarios.length > MAX_HORARIOS_POR_VEZ) return { erro: `Isso geraria ${horarios.length} horários. Crie até ${MAX_HORARIOS_POR_VEZ} por vez.`, horarios: [] }
  return { erro: null, horarios }
}

// Tira os que já existem ou se sobrepõem a outro horário já criado.
export function novosSemConflito(novos, existentes) {
  const livres = []
  let ignorados = 0
  for (const n of novos) {
    const conflita = [...existentes, ...livres].some((e) => n.inicio < e.fim && e.inicio < n.fim)
    if (conflita) ignorados += 1
    else livres.push(n)
  }
  return { livres, ignorados }
}

// Horários futuros e livres, agrupados por dia, para mostrar ao cliente e ao João.
export function agruparHorarios(horarios, agora = Date.now()) {
  const grupos = []
  for (const h of [...horarios].sort((a, b) => a.inicio - b.inicio)) {
    if (h.inicio <= agora) continue
    const chave = paraCampos(h.inicio).data
    const g = grupos.find((x) => x.chave === chave)
    if (g) g.itens.push(h)
    else grupos.push({ chave, rotulo: rotuloDia(h.inicio, agora), itens: [h] })
  }
  return grupos
}

export const faixaHorario = (h) => `${horaBR(h.inicio)} às ${horaBR(h.fim)}`

// ---------- Pedido do cliente ----------

export function validarPedido({ nome, telefone, servico, obs }) {
  const erros = {}
  const n = String(nome ?? '').trim()
  const t = String(telefone ?? '').trim()
  const s = String(servico ?? '').trim()
  const o = String(obs ?? '').trim()
  if (!n) erros.nome = 'Informe seu nome.'
  else if (n.length > 120) erros.nome = 'Use no máximo 120 letras.'
  const digitos = t.replace(/\D/g, '')
  if (digitos.length < 10 || digitos.length > 13) erros.telefone = 'Informe o telefone com DDD, por exemplo (47) 99999-0000.'
  else if (t.length > 30) erros.telefone = 'Use no máximo 30 caracteres.'
  if (!s) erros.servico = 'Conte qual serviço você quer.'
  else if (s.length > 120) erros.servico = 'Use no máximo 120 letras.'
  if (o.length > 300) erros.obs = 'Use no máximo 300 letras.'
  if (Object.keys(erros).length) return { erros, valor: null }
  return { erros, valor: { nome: n, telefone: t, servico: s, obs: o } }
}

export const STATUS_PEDIDO = { pendente: 'Aguardando você', confirmado: 'Confirmado' }

// Mensagem que o cliente manda ao João pelo WhatsApp depois de reservar.
export function mensagemAvisoJoao({ nome, inicio, servico }, agora = Date.now()) {
  const dia = rotuloDia(inicio, agora)
  const quando = `${dia === 'Hoje' || dia === 'Amanhã' ? dia.toLowerCase() : `dia ${new Date(inicio).toLocaleDateString('pt-BR')}`} às ${horaBR(inicio)}`
  return `Olá! Sou ${String(nome).trim().split(/\s+/)[0]} e acabei de reservar um horário pelo app: ${quando} (${servico}).`
}

// Mensagem do João ao cliente ao confirmar.
export function mensagemConfirmacao({ nome, inicio, empresa }) {
  const d = new Date(inicio)
  return `Olá, ${String(nome).trim().split(/\s+/)[0]}! Seu horário na ${empresa || 'Estética do João'} está confirmado: ${d.toLocaleDateString('pt-BR')} às ${horaBR(inicio)}. Até lá!`
}
