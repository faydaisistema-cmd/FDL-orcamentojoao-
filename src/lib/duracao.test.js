import { describe, it, expect } from 'vitest'
import { duracaoMs, previstoMin, formatarDuracao, relogio, resumoDuracao } from './duracao'

const h = (n) => n * 3600000
describe('duracao', () => {
  it('duracaoMs exige início e fim coerentes', () => {
    expect(duracaoMs({ iniciadoEm: 1000, concluidoEm: 61000 })).toBe(60000)
    expect(duracaoMs({ concluidoEm: 61000 })).toBeNull()
    expect(duracaoMs({ iniciadoEm: 5000, concluidoEm: 1000 })).toBeNull()
    expect(duracaoMs({ iniciadoEm: { toMillis: () => 0 }, concluidoEm: { toMillis: () => 120000 } })).toBe(120000)
  })
  it('previstoMin soma tempo x quantidade', () => {
    expect(previstoMin({ itens: [{ tempoMin: 60, quantidade: 1 }, { tempoMin: 30, quantidade: 2 }] })).toBe(120)
    expect(previstoMin({ itens: [{ nome: 'x' }] })).toBeNull()
  })
  it('formatarDuracao', () => {
    expect(formatarDuracao(h(1.5))).toBe('1h 30min')
    expect(formatarDuracao(h(2))).toBe('2h')
    expect(formatarDuracao(45 * 60000)).toBe('45min')
    expect(formatarDuracao(10000)).toBe('menos de 1min')
    expect(formatarDuracao(null)).toBe('—')
  })
  it('relogio', () => {
    expect(relogio(0)).toBe('00:00:00')
    expect(relogio(h(1) + 5 * 60000 + 7000)).toBe('01:05:07')
    expect(relogio(-5)).toBe('00:00:00')
  })
  it('resumoDuracao ignora serviços sem início', () => {
    const a = { iniciadoEm: 0, concluidoEm: h(1), itens: [{ tempoMin: 60, quantidade: 1 }] }
    const b = { iniciadoEm: 0, concluidoEm: h(2), itens: [{ tempoMin: 60, quantidade: 1 }] }
    const antigo = { concluidoEm: h(9) }
    const r = resumoDuracao([a, b, antigo])
    expect(r.qtd).toBe(2)
    expect(r.mediaMs).toBe(h(1.5))
    expect(r.prevMs).toBe(h(1))
    expect(resumoDuracao([antigo])).toBeNull()
  })
})
