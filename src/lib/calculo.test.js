import { describe, it, expect } from 'vitest'
import { Timestamp } from 'firebase/firestore'
import {
  centavos,
  custoUnitario,
  calcularItem,
  calcularOrcamento,
  paraMs,
  tempoTrabalhadoMin,
} from './calculo'

const T0 = 1700000000000
const MIN = 60000

describe('centavos', () => {
  it('arredonda para 2 casas', () => {
    expect(centavos(93.1399)).toBe(93.14)
    expect(centavos(12.8333333)).toBe(12.83)
  })
  it('não perde o meio centavo por erro de ponto flutuante', () => {
    expect(centavos(1.005)).toBe(1.01)
  })
})

describe('custoUnitario', () => {
  it('divide o preço da embalagem pelo rendimento', () => {
    expect(custoUnitario(48, 4)).toBe(12)
  })
  it('rendimento zero não gera Infinity', () => {
    expect(custoUnitario(48, 0)).toBe(0)
  })
})

describe('calcularItem', () => {
  it('aplica a margem como acréscimo sobre o custo (exemplo do comentário: 48 + 40% = 67,20)', () => {
    const r = calcularItem({ insumos: [{ quantidade: 1, custoUnitario: 48 }], margem: 40 }, 100)
    expect(r.custoTotal).toBe(48)
    expect(r.preco).toBe(67.2)
  })

  it('soma produtos e mão de obra', () => {
    const r = calcularItem(
      { insumos: [{ quantidade: 2, custoUnitario: 12.5 }], tempoMin: 60, margem: 0 },
      100
    )
    expect(r.custoProdutos).toBe(25)
    expect(r.custoMaoDeObra).toBe(100)
    expect(r.custoTotal).toBe(125)
    expect(r.preco).toBe(125)
  })

  it('multiplica produtos e tempo pela quantidade', () => {
    const r = calcularItem({ tempoMin: 30, quantidade: 3, margem: 0 }, 100)
    expect(r.custoMaoDeObra).toBe(150)
  })

  it('arredonda cada valor para centavos', () => {
    // 7 min a 50/h = 5,8333… ; com 10% = 6,413 → 6,41
    const r = calcularItem({ tempoMin: 7, margem: 10 }, 50)
    expect(r.custoMaoDeObra).toBe(5.83)
    expect(r.custoTotal).toBe(5.83)
    expect(r.preco).toBe(6.41)
  })

  it('falha com mensagem clara quando falta o valor da hora', () => {
    expect(() => calcularItem({ tempoMin: 60 }, undefined)).toThrow(/valorHora/)
  })

  it('falha quando um insumo está sem quantidade ou sem custo', () => {
    expect(() => calcularItem({ insumos: [{ custoUnitario: 5 }] }, 50)).toThrow(/insumo\.quantidade/)
    expect(() => calcularItem({ insumos: [{ quantidade: 1 }] }, 50)).toThrow(/insumo\.custoUnitario/)
  })

  it('rejeita valores negativos e NaN', () => {
    expect(() => calcularItem({ margem: -10 }, 50)).toThrow(/margem/)
    expect(() => calcularItem({ tempoMin: NaN }, 50)).toThrow(/tempoMin/)
    expect(() => calcularItem({}, -1)).toThrow(/valorHora/)
  })
})

describe('calcularOrcamento', () => {
  const item = (o, vh = 50) => calcularItem(o, vh)

  it('o total é exatamente a soma das linhas arredondadas', () => {
    const a = item({ tempoMin: 7, margem: 10 })
    const b = item({ tempoMin: 7, margem: 10 })
    const r = calcularOrcamento([a, b])
    expect(r.total).toBe(centavos(a.preco + b.preco))
    expect(r.total).toBe(12.82)
  })

  it('calcula lucro previsto', () => {
    const r = calcularOrcamento([item({ tempoMin: 60, margem: 50 }, 100)])
    expect(r.custoTotal).toBe(100)
    expect(r.total).toBe(150)
    expect(r.lucroPrevisto).toBe(50)
  })

  it('aplica desconto normal', () => {
    const r = calcularOrcamento([item({ tempoMin: 60, margem: 0 }, 100)], 20)
    expect(r.subtotal).toBe(100)
    expect(r.desconto).toBe(20)
    expect(r.total).toBe(80)
  })

  it('desconto maior que o subtotal é limitado ao subtotal', () => {
    const r = calcularOrcamento([item({ tempoMin: 60, margem: 0 }, 100)], 150)
    expect(r.desconto).toBe(100)
    expect(r.total).toBe(0)
    expect(r.lucroPrevisto).toBe(-100)
  })

  it('desconto negativo ou inválido é rejeitado (não aumenta o total)', () => {
    const itens = [item({ tempoMin: 60 }, 100)]
    expect(() => calcularOrcamento(itens, -50)).toThrow(/desconto/)
    expect(() => calcularOrcamento(itens, NaN)).toThrow(/desconto/)
  })

  it('orçamento vazio dá tudo zero', () => {
    const r = calcularOrcamento([])
    expect(r.total).toBe(0)
    expect(r.lucroPrevisto).toBe(0)
  })
})

describe('paraMs', () => {
  it('aceita número, Date, Timestamp e { seconds, nanoseconds }', () => {
    expect(paraMs(T0)).toBe(T0)
    expect(paraMs(new Date(T0))).toBe(T0)
    expect(paraMs(Timestamp.fromMillis(T0))).toBe(T0)
    expect(paraMs({ seconds: T0 / 1000, nanoseconds: 500e6 })).toBe(T0 + 500)
  })
  it('devolve null para valores inválidos', () => {
    expect(paraMs(null)).toBeNull()
    expect(paraMs(undefined)).toBeNull()
    expect(paraMs(NaN)).toBeNull()
    expect(paraMs(new Date('invalido'))).toBeNull()
    expect(paraMs('texto')).toBeNull()
  })
})

describe('tempoTrabalhadoMin', () => {
  it('soma intervalos em milissegundos', () => {
    expect(tempoTrabalhadoMin([{ inicio: T0, fim: T0 + 30 * MIN }])).toBe(30)
  })

  it('funciona com Date', () => {
    expect(tempoTrabalhadoMin([{ inicio: new Date(T0), fim: new Date(T0 + 30 * MIN) }])).toBe(30)
  })

  it('funciona com Timestamp do Firestore (antes dava 0,03)', () => {
    const r = tempoTrabalhadoMin([
      { inicio: Timestamp.fromMillis(T0), fim: Timestamp.fromMillis(T0 + 30 * MIN) },
    ])
    expect(r).toBe(30)
  })

  it('pausas ficam fora: soma só os intervalos', () => {
    const r = tempoTrabalhadoMin([
      { inicio: T0, fim: T0 + 20 * MIN },
      { inicio: T0 + 40 * MIN, fim: T0 + 50 * MIN },
    ])
    expect(r).toBe(30)
  })

  it('intervalo aberto é ignorado sem `agora` (antes dava -28 milhões)', () => {
    expect(tempoTrabalhadoMin([{ inicio: T0, fim: null }])).toBe(0)
    expect(tempoTrabalhadoMin([{ inicio: T0 }])).toBe(0)
  })

  it('intervalo aberto conta até `agora` quando informado', () => {
    const r = tempoTrabalhadoMin(
      [{ inicio: T0, fim: T0 + 10 * MIN }, { inicio: T0 + 20 * MIN }],
      T0 + 35 * MIN
    )
    expect(r).toBe(25)
  })

  it('intervalo com fim antes do início ou sem início conta 0', () => {
    expect(tempoTrabalhadoMin([{ inicio: T0 + 10 * MIN, fim: T0 }])).toBe(0)
    expect(tempoTrabalhadoMin([{ fim: T0 }])).toBe(0)
  })

  it('lista vazia dá 0', () => {
    expect(tempoTrabalhadoMin()).toBe(0)
  })
})
