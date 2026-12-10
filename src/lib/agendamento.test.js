import { describe, it, expect } from 'vitest'
import {
  sugerirSlug, validarSlug, lerWhatsApp, idHorario, gerarHorarios, novosSemConflito, agruparHorarios,
  validarPedido, linkAgendamento, mensagemAvisoJoao, MAX_HORARIOS_POR_VEZ,
} from './agendamento'

const agora = new Date(2026, 11, 10, 7, 0).getTime() // 10/12/2026 07:00
const em = (d, h, m = 0) => new Date(2026, 11, d, h, m).getTime()

describe('slug', () => {
  it('transforma o nome em endereço', () => {
    expect(sugerirSlug('Estética do João!')).toBe('estetica-do-joao')
    expect(sugerirSlug('  --Lava & Polimento  Pro--  ')).toBe('lava-polimento-pro')
  })
  it('limita a 40 caracteres sem hífen sobrando no fim', () => {
    const s = sugerirSlug('a'.repeat(39) + ' b')
    expect(s.length).toBeLessThanOrEqual(40)
    expect(s.endsWith('-')).toBe(false)
  })
  it('valida tamanho e palavras reservadas', () => {
    expect(validarSlug('ab').erro).toBeTruthy()
    expect(validarSlug('Agenda').erro).toMatch(/reservado/)
    expect(validarSlug('Estética do João').valor).toBe('estetica-do-joao')
    expect(validarSlug('???').erro).toBeTruthy()
  })
  it('link completo', () => expect(linkAgendamento('joao', 'https://x.app')).toBe('https://x.app/agendar/joao'))
})

describe('whatsapp do João', () => {
  it('guarda só números com 55', () => {
    expect(lerWhatsApp('(47) 99999-0000').valor).toBe('5547999990000')
    expect(lerWhatsApp('+55 47 3333-0000').valor).toBe('554733330000')
  })
  it('vazio é permitido; curto é erro', () => {
    expect(lerWhatsApp('  ').valor).toBe('')
    expect(lerWhatsApp('123').erro).toBeTruthy()
  })
})

describe('gerarHorarios', () => {
  const base = { data: '2026-12-11', inicio: '08:00', fim: '12:00', duracaoMin: 120 }
  it('corta a faixa em horários iguais', () => {
    const r = gerarHorarios(base, agora)
    expect(r.erro).toBeNull()
    expect(r.horarios).toEqual([{ inicio: em(11, 8), fim: em(11, 10) }, { inicio: em(11, 10), fim: em(11, 12) }])
  })
  it('o que sobra no fim e não cabe é descartado', () => {
    expect(gerarHorarios({ ...base, fim: '11:00' }, agora).horarios).toHaveLength(1)
  })
  it('hoje só gera horários que ainda não passaram', () => {
    const r = gerarHorarios({ ...base, data: '2026-12-10', inicio: '06:00', fim: '12:00', duracaoMin: 60 }, agora)
    expect(r.horarios.map((h) => h.inicio)).toEqual([em(10, 8), em(10, 9), em(10, 10), em(10, 11)])
  })
  it('erros claros', () => {
    expect(gerarHorarios({ ...base, data: '2026-12-01' }, agora).erro).toMatch(/futuro/)
    expect(gerarHorarios({ ...base, fim: '07:00' }, agora).erro).toMatch(/depois do início/)
    expect(gerarHorarios({ ...base, duracaoMin: '5' }, agora).erro).toMatch(/Duração/)
    expect(gerarHorarios({ ...base, fim: '' }, agora).erro).toBeTruthy()
    expect(gerarHorarios({ ...base, fim: '08:30' }, agora).erro).toMatch(/Nenhum horário/)
  })
  it('limite por vez', () => {
    const r = gerarHorarios({ ...base, inicio: '00:00', fim: '23:59', duracaoMin: 15 }, agora)
    expect(r.erro).toMatch(String(MAX_HORARIOS_POR_VEZ))
  })
  it('id do horário é estável', () => expect(idHorario(em(11, 8))).toBe('202612110800'))
})

describe('novosSemConflito', () => {
  it('ignora repetidos e sobrepostos', () => {
    const existentes = [{ inicio: em(11, 8), fim: em(11, 10) }]
    const novos = [{ inicio: em(11, 8), fim: em(11, 10) }, { inicio: em(11, 9), fim: em(11, 11) }, { inicio: em(11, 10), fim: em(11, 12) }]
    const r = novosSemConflito(novos, existentes)
    expect(r.livres).toEqual([{ inicio: em(11, 10), fim: em(11, 12) }])
    expect(r.ignorados).toBe(2)
  })
})

describe('agruparHorarios', () => {
  it('só futuros, por dia, em ordem', () => {
    const g = agruparHorarios([
      { inicio: em(11, 14), fim: em(11, 16) }, { inicio: em(10, 6), fim: em(10, 7) }, { inicio: em(10, 9), fim: em(10, 10) }, { inicio: em(11, 8), fim: em(11, 10) },
    ], agora)
    expect(g.map((x) => x.rotulo)).toEqual(['Hoje', 'Amanhã'])
    expect(g[1].itens.map((i) => i.inicio)).toEqual([em(11, 8), em(11, 14)])
  })
})

describe('validarPedido', () => {
  const ok = { nome: ' Maria Souza ', telefone: '(47) 99999-0000', servico: 'Polimento', obs: '' }
  it('aceita e limpa', () => expect(validarPedido(ok).valor).toEqual({ nome: 'Maria Souza', telefone: '(47) 99999-0000', servico: 'Polimento', obs: '' }))
  it('exige nome, telefone com DDD e serviço', () => {
    const r = validarPedido({ nome: '', telefone: '123', servico: '', obs: 'a'.repeat(301) })
    expect(Object.keys(r.erros).sort()).toEqual(['nome', 'obs', 'servico', 'telefone'])
    expect(r.valor).toBeNull()
  })
})

describe('mensagem ao João', () => {
  it('leva o primeiro nome, o horário e o serviço', () => {
    const m = mensagemAvisoJoao({ nome: 'Maria Souza', inicio: em(11, 14), servico: 'Polimento' }, agora)
    expect(m).toMatch(/Maria/)
    expect(m).toMatch(/amanhã/i)
    expect(m).toMatch(/Polimento/)
  })
})
