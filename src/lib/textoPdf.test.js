import { describe, it, expect } from 'vitest'
import { textoPdf } from './textoPdf'

describe('textoPdf', () => {
  it('mantém português, aspas e travessões da fonte', () => {
    const t = 'Ação, coração, pé-de-moleque – “ok” — R$ 91,00 ©'
    expect(textoPdf(t)).toBe(t)
  })
  it('tira emoji e junta os espaços que sobram', () => {
    expect(textoPdf('Zoë 😀 Müller')).toBe('Zoë Müller')
    expect(textoPdf('Pagamento ✅ no PIX')).toBe('Pagamento no PIX')
    expect(textoPdf('Lavagem 🚗')).toBe('Lavagem')
  })
  it('sequências de emoji com marcadores invisíveis não deixam sobra', () => {
    expect(textoPdf('Oi 👨‍👩‍👧 tudo bem ❤️')).toBe('Oi tudo bem')
  })
  it('letras fora da fonte perdem o acento ou são trocadas', () => {
    expect(textoPdf('Łukasz Şahin')).toBe('Lukasz Sahin')
  })
  it('alfabetos que a fonte não tem são descartados', () => {
    expect(textoPdf('João 田中')).toBe('João')
  })
  it('mantém quebras de linha e aceita vazio', () => {
    expect(textoPdf('linha 1 \n linha 2')).toBe('linha 1\nlinha 2')
    expect(textoPdf(null)).toBe('')
    expect(textoPdf(undefined)).toBe('')
  })
  it('espaço sem quebra vira espaço normal', () => {
    expect(textoPdf('R$ 91,00')).toBe('R$ 91,00')
  })
})
