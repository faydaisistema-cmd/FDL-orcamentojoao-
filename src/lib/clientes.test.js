import { describe, it, expect } from 'vitest'
import { filtrarClientes, resumoCliente } from './clientes'

const ms = (d) => new Date(2026, 11, d, 10).getTime()
const orc = (id, clienteId, status, total, extra = {}) => ({ id, clienteId, status, totais: { total }, concluidoEm: ms(3), ...extra })

describe('resumoCliente', () => {
  it('soma só o que foi concluído e conta o que está em aberto', () => {
    const r = resumoCliente('c1', [
      orc('1', 'c1', 'concluido', 100.5), orc('2', 'c1', 'concluido', 50, { concluidoEm: ms(9) }),
      orc('3', 'c1', 'agendado', 80), orc('4', 'c1', 'recusado', 999), orc('5', 'c2', 'concluido', 500),
    ], [])
    expect(r).toMatchObject({ concluidos: 2, emAberto: 1, totalGasto: 150.5, ultimaVisita: ms(9) })
    expect(r.orcamentos).toHaveLength(4)
  })
  it('cliente novo, sem nada', () => {
    const r = resumoCliente('c1', [], [])
    expect(r).toMatchObject({ concluidos: 0, totalGasto: 0, ultimaVisita: null })
    expect(r.satisfacao.media).toBeNull()
  })
  it('satisfação usa só as pesquisas dele', () => {
    const n = { qualidade: 5, pontualidade: 5, atendimento: 5 }
    const r = resumoCliente('c1', [], [
      { clienteId: 'c1', respondidaEm: 1, notas: n }, { clienteId: 'c1', respondidaEm: null }, { clienteId: 'c2', respondidaEm: 1, notas: { ...n, qualidade: 1 } },
    ])
    expect(r.satisfacao).toMatchObject({ enviadas: 2, respondidas: 1, media: 5 })
  })
})

describe('filtrarClientes', () => {
  const lista = [{ id: 'a', nome: 'José Conceição', telefone: '(47) 99999-0000' }, { id: 'b', nome: 'Maria', telefone: '' }]
  it('por nome sem acento, por telefone, e vazio devolve todos', () => {
    expect(filtrarClientes(lista, 'jose').map((c) => c.id)).toEqual(['a'])
    expect(filtrarClientes(lista, '99999').map((c) => c.id)).toEqual(['a'])
    expect(filtrarClientes(lista, '  ')).toHaveLength(2)
    expect(filtrarClientes(lista, 'zzz')).toHaveLength(0)
  })
})
