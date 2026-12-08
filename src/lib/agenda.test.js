import { describe, it, expect } from 'vitest'
import { agruparAgenda, lerDataHora, paraCampos, rotuloDia, semData } from './agenda'

const agora = new Date(2026, 11, 8, 12, 0).getTime() // 08/12/2026 12:00 (terça)
const em = (dia, h = 9, m = 0) => new Date(2026, 11, dia, h, m).getTime()

describe('lerDataHora', () => {
  it('lê data e hora locais', () => {
    expect(lerDataHora('2026-12-10', '14:30', agora).ms).toBe(em(10, 14, 30))
  })
  it('hoje vale mesmo em hora que já passou', () => {
    expect(lerDataHora('2026-12-08', '08:00', agora).erro).toBeNull()
  })
  it('dia passado, vazio e inexistente são erros', () => {
    expect(lerDataHora('2026-12-07', '10:00', agora).erro).toMatch(/futuro/)
    expect(lerDataHora('', '10:00', agora).erro).toBeTruthy()
    expect(lerDataHora('2026-12-10', '', agora).erro).toBeTruthy()
    expect(lerDataHora('2026-02-30', '10:00', agora).erro).toMatch(/não existe/)
    expect(lerDataHora('2026-12-10', '25:00', agora).erro).toMatch(/não existe/)
  })
  it('paraCampos é o inverso', () => {
    expect(paraCampos(em(10, 14, 5))).toEqual({ data: '2026-12-10', hora: '14:05' })
  })
})

describe('rotuloDia', () => {
  it('hoje, amanhã e data', () => {
    expect(rotuloDia(em(8, 18), agora)).toBe('Hoje')
    expect(rotuloDia(em(9), agora)).toBe('Amanhã')
    expect(rotuloDia(em(11), agora)).toMatch(/11\/12/)
  })
})

describe('agruparAgenda', () => {
  const o = (id, status, quando) => ({ id, status, agendadoPara: quando })
  it('agrupa por dia, ordena por hora e ignora quem não está marcado', () => {
    const g = agruparAgenda([
      o('c', 'agendado', em(9, 8)), o('a', 'agendado', em(8, 15)), o('b', 'agendado', em(8, 9)),
      o('x', 'concluido', em(8, 10)), o('y', 'aprovado', null), o('z', 'cancelado', em(9)),
    ], agora)
    expect(g.map((x) => x.rotulo)).toEqual(['Hoje', 'Amanhã'])
    expect(g[0].itens.map((i) => i.id)).toEqual(['b', 'a'])
    expect(g[1].itens.map((i) => i.id)).toEqual(['c'])
  })
  it('dia que passou sem concluir vira "Atrasados"; em andamento fica no dia', () => {
    const g = agruparAgenda([o('velho', 'agendado', em(5)), o('rodando', 'em_andamento', em(6))], agora)
    expect(g[0].rotulo).toBe('Atrasados')
    expect(g[0].itens.map((i) => i.id)).toEqual(['velho'])
    expect(g[1].itens[0].id).toBe('rodando')
  })
  it('semData lista os aprovados', () => {
    expect(semData([o('1', 'aprovado'), o('2', 'agendado', em(9))]).map((i) => i.id)).toEqual(['1'])
  })
})
