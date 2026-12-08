import { describe, it, expect } from 'vitest'
import { resumoMes, somarMes, topServicos, rotuloMes, dataDoServico } from './painel'

const ms = (m, d) => new Date(2026, m, d, 10).getTime()
const dez = { ano: 2026, mes: 11 }
const orc = (id, status, extra = {}) => ({
  id, status, pagamentoStatus: 'pendente', concluidoEm: ms(11, 3),
  itens: [{ servicoId: 's1', nome: 'Lavagem', quantidade: 1, preco: 100, custoTotal: 60 }],
  totais: { total: 100, lucroPrevisto: 40 }, ...extra,
})

describe('resumoMes', () => {
  it('soma só concluídos do mês escolhido', () => {
    const r = resumoMes([
      orc('a', 'concluido'), orc('b', 'concluido', { totais: { total: 50.5, lucroPrevisto: 10.25 } }),
      orc('c', 'concluido', { concluidoEm: ms(10, 20) }), // novembro
      orc('d', 'agendado'), orc('e', 'recusado'),
    ], dez)
    expect(r.qtd).toBe(2)
    expect(r.faturamento).toBe(150.5)
    expect(r.lucro).toBe(50.25)
    expect(r.ticketMedio).toBe(75.25)
    expect(r.margemReal).toBeCloseTo(33.39, 1)
  })
  it('recebido x a receber (a receber olha todos os meses)', () => {
    const r = resumoMes([
      orc('a', 'concluido', { pagamentoStatus: 'pago' }),
      orc('b', 'concluido'),
      orc('c', 'concluido', { concluidoEm: ms(9, 1), totais: { total: 30, lucroPrevisto: 5 } }),
    ], dez)
    expect(r.recebido).toBe(100)
    expect(r.aReceber).toEqual({ qtd: 2, valor: 130 })
  })
  it('previsto e aguardando resposta', () => {
    const r = resumoMes([orc('a', 'aprovado'), orc('b', 'agendado'), orc('c', 'em_andamento'), orc('d', 'enviado'), orc('e', 'rascunho')], dez)
    expect(r.previsto).toEqual({ qtd: 3, valor: 300 })
    expect(r.aguardando).toEqual({ qtd: 1, valor: 100 })
  })
  it('mês vazio não quebra', () => {
    const r = resumoMes([], dez)
    expect(r.faturamento).toBe(0)
    expect(r.ticketMedio).toBeNull()
    expect(r.margemReal).toBeNull()
  })
  it('sem concluidoEm usa o dia agendado', () => {
    expect(dataDoServico({ agendadoPara: ms(11, 5), criadoEm: ms(10, 1) })).toBe(ms(11, 5))
    expect(resumoMes([orc('a', 'concluido', { concluidoEm: undefined, agendadoPara: ms(11, 5) })], dez).qtd).toBe(1)
  })
})

describe('meses', () => {
  it('somarMes atravessa o ano', () => {
    expect(somarMes({ ano: 2026, mes: 11 }, 1)).toEqual({ ano: 2027, mes: 0 })
    expect(somarMes({ ano: 2026, mes: 0 }, -1)).toEqual({ ano: 2025, mes: 11 })
  })
  it('rótulo', () => expect(rotuloMes(dez)).toMatch(/^Dezembro/))
})

describe('topServicos', () => {
  it('ordena por lucro e reparte o desconto', () => {
    const t = topServicos([
      orc('a', 'concluido', {
        itens: [
          { servicoId: 's1', nome: 'Lavagem', quantidade: 2, preco: 100, custoTotal: 60 },
          { servicoId: 's2', nome: 'Polimento', quantidade: 1, preco: 100, custoTotal: 20 },
        ],
        totais: { total: 180, lucroPrevisto: 100 }, // 10% de desconto
      }),
    ], dez)
    expect(t.map((x) => x.nome)).toEqual(['Polimento', 'Lavagem'])
    expect(t[0]).toMatchObject({ vezes: 1, faturamento: 90, lucro: 70 })
    expect(t[1]).toMatchObject({ vezes: 2, faturamento: 90, lucro: 30 })
  })
})
