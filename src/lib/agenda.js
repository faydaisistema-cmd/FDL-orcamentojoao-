import { paraMs } from './calculo'

const doisDigitos = (n) => String(n).padStart(2, '0')
const inicioDoDia = (ms) => { const d = new Date(ms); d.setHours(0, 0, 0, 0); return d.getTime() }

// Campos de data (AAAA-MM-DD) e hora (HH:MM) no horário local, como os <input> usam.
export function paraCampos(ms) {
  const d = new Date(ms)
  return {
    data: `${d.getFullYear()}-${doisDigitos(d.getMonth() + 1)}-${doisDigitos(d.getDate())}`,
    hora: `${doisDigitos(d.getHours())}:${doisDigitos(d.getMinutes())}`,
  }
}

// Junta os dois campos em um instante. Não aceita dia que já passou (hoje vale em qualquer hora).
export function lerDataHora(data, hora, agora = Date.now()) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(data ?? ''))
  const h = /^(\d{2}):(\d{2})$/.exec(String(hora ?? ''))
  if (!m || !h) return { erro: 'Informe o dia e a hora.', ms: null }
  const [ano, mes, dia] = [Number(m[1]), Number(m[2]), Number(m[3])]
  const [hh, mm] = [Number(h[1]), Number(h[2])]
  const d = new Date(ano, mes - 1, dia, hh, mm)
  const igual = d.getFullYear() === ano && d.getMonth() === mes - 1 && d.getDate() === dia && d.getHours() === hh && d.getMinutes() === mm
  if (!igual) return { erro: 'Essa data ou hora não existe.', ms: null }
  if (d.getTime() < inicioDoDia(agora)) return { erro: 'Escolha hoje ou um dia futuro.', ms: null }
  return { erro: null, ms: d.getTime() }
}

export const horaBR = (ms) => new Date(ms).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })

export function rotuloDia(ms, agora = Date.now()) {
  const dias = Math.round((inicioDoDia(ms) - inicioDoDia(agora)) / 86400000)
  if (dias === 0) return 'Hoje'
  if (dias === 1) return 'Amanhã'
  if (dias === -1) return 'Ontem'
  const d = new Date(ms)
  const sem = d.toLocaleDateString('pt-BR', { weekday: 'short' }).replace('.', '')
  return `${sem}, ${doisDigitos(d.getDate())}/${doisDigitos(d.getMonth() + 1)}`
}

// Serviços marcados (agendado ou em andamento) agrupados por dia, em ordem de data e hora.
// Atrasados (dia que passou e ainda não concluídos) ficam num grupo no começo.
export function agruparAgenda(orcamentos, agora = Date.now()) {
  const hoje = inicioDoDia(agora)
  const marcados = orcamentos
    .filter((o) => (o.status === 'agendado' || o.status === 'em_andamento') && paraMs(o.agendadoPara) != null)
    .map((o) => ({ ...o, quando: paraMs(o.agendadoPara) }))
    .sort((a, b) => a.quando - b.quando)
  const grupos = []
  const atrasados = marcados.filter((o) => inicioDoDia(o.quando) < hoje && o.status !== 'em_andamento')
  if (atrasados.length) grupos.push({ chave: 'atrasados', rotulo: 'Atrasados', itens: atrasados })
  for (const o of marcados) {
    if (atrasados.includes(o)) continue
    const chave = paraCampos(o.quando).data
    const g = grupos.find((x) => x.chave === chave)
    if (g) g.itens.push(o)
    else grupos.push({ chave, rotulo: rotuloDia(o.quando, agora), itens: [o] })
  }
  return grupos
}

export const semData = (orcamentos) => orcamentos.filter((o) => o.status === 'aprovado')
