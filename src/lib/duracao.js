import { paraMs } from './calculo'

// Tempo real do serviço: do toque em "Iniciar" até "Concluir".
// Os dois horários vêm do servidor (iniciadoEm e concluidoEm).
export function duracaoMs(o) {
  const ini = paraMs(o?.iniciadoEm)
  const fim = paraMs(o?.concluidoEm)
  if (ini == null || fim == null || fim < ini) return null
  return fim - ini
}

// Minutos que o serviço deveria levar, somando os itens do orçamento.
export function previstoMin(o) {
  const total = (o?.itens ?? []).reduce((s, i) => s + (Number(i.tempoMin) || 0) * (Number(i.quantidade) || 1), 0)
  return total > 0 ? total : null
}

// "1h 25min", "45min", "menos de 1min"
export function formatarDuracao(ms) {
  if (ms == null || !Number.isFinite(ms) || ms < 0) return '—'
  const min = Math.round(ms / 60000)
  if (min < 1) return 'menos de 1min'
  const h = Math.floor(min / 60)
  const m = min % 60
  if (h === 0) return `${m}min`
  return m === 0 ? `${h}h` : `${h}h ${m}min`
}

// Relógio do cronômetro: "00:45:07"
export function relogio(ms) {
  const s = Math.max(0, Math.floor((Number(ms) || 0) / 1000))
  const p = (n) => String(n).padStart(2, '0')
  return `${p(Math.floor(s / 3600))}:${p(Math.floor((s % 3600) / 60))}:${p(s % 60)}`
}

// Média de duração e comparação com o previsto, só entre serviços que têm os dois horários.
export function resumoDuracao(concluidos) {
  const medidos = concluidos.map((o) => ({ real: duracaoMs(o), prev: previstoMin(o) })).filter((x) => x.real != null)
  if (!medidos.length) return null
  const mediaMs = medidos.reduce((s, x) => s + x.real, 0) / medidos.length
  const comPrev = medidos.filter((x) => x.prev != null)
  const prevMs = comPrev.length ? (comPrev.reduce((s, x) => s + x.prev, 0) / comPrev.length) * 60000 : null
  const realComPrevMs = comPrev.length ? comPrev.reduce((s, x) => s + x.real, 0) / comPrev.length : null
  return { qtd: medidos.length, mediaMs, prevMs, realComPrevMs }
}
