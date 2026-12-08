import { describe, it, expect } from 'vitest'
import {
  montarItem, montarOrcamento, proximosStatus, podeAgendar, numeroFmt, validadeAte, nomeArquivoPdf, STATUS,
} from './orcamento'

const config = { valorHora: 60, margemPadrao: 40 }
const porId = { p1: { id: 'p1', nome: 'Shampoo', custoUnitario: 2.5 } }
const servico = {
  id: 's1', nome: 'Lavagem', tempoMin: 60, margem: null,
  insumos: [{ produtoId: 'p1', quantidade: 2 }],
}

describe('montarItem', () => {
  it('monta a linha com preço unitário e total (60 + 5 = 65, +40% = 91)', () => {
    const i = montarItem(servico, 1, porId, config)
    expect(i.nome).toBe('Lavagem')
    expect(i.precoUnitario).toBe(91)
    expect(i.preco).toBe(91)
    expect(i.custoTotal).toBe(65)
    expect(i.custoProdutos).toBe(5)
    expect(i.custoMaoDeObra).toBe(60)
    expect(i.margem).toBe(40)
  })
  it('guarda uma cópia dos produtos com nome e custo da hora', () => {
    expect(montarItem(servico, 1, porId, config).insumos).toEqual([
      { produtoId: 'p1', nome: 'Shampoo', quantidade: 2, custoUnitario: 2.5 },
    ])
  })
  it('quantidade multiplica o unitário (o total sempre bate com o PDF)', () => {
    const i = montarItem(servico, 3, porId, config)
    expect(i.precoUnitario).toBe(91)
    expect(i.preco).toBe(273)
    expect(i.custoTotal).toBe(195)
  })
  it('sem centavo perdido: 3 x preço com dízima', () => {
    // 20 min a R$ 50/h = 16,67 -> unitário 16,67 -> 3 x = 50,01 (e não 50,00)
    const s = { id: 'x', nome: 'Rápido', tempoMin: 20, margem: 0, insumos: [] }
    const i = montarItem(s, 3, {}, { valorHora: 50, margemPadrao: 0 })
    expect(i.precoUnitario).toBe(16.67)
    expect(i.preco).toBe(50.01)
  })
  it('margem própria do serviço vence a padrão', () => {
    expect(montarItem({ ...servico, margem: 20 }, 1, porId, config).preco).toBe(78)
  })
  it('quantidade inválida ou valor da hora ausente viram pendências, não erro', () => {
    for (const q of [0, -1, 1.5, 1000, 'a', NaN]) expect(montarItem(servico, q, porId, config).pendente).toBe('quantidade')
    expect(montarItem(servico, 1, porId, null).pendente).toBe('valorHora')
  })
  it('produto que sumiu do catálogo é pendência', () => {
    expect(montarItem(servico, 1, {}, config).pendente).toBe('produto')
  })
})

describe('montarOrcamento', () => {
  const item = (preco, extra = {}) => ({
    nome: 'x', quantidade: 1, precoUnitario: preco, preco,
    custoProdutos: 0, custoMaoDeObra: preco / 2, custoTotal: preco / 2, ...extra,
  })
  const base = { cliente: { nome: 'Maria', telefone: '(47) 99999-0000' }, itens: [item(100)], desconto: '', validadeDias: '7', observacoes: '' }

  it('monta o valor final com totais', () => {
    const r = montarOrcamento({ ...base, itens: [item(100), item(50)] })
    expect(r.erros).toEqual({})
    expect(r.valor.totais.subtotal).toBe(150)
    expect(r.valor.totais.total).toBe(150)
    expect(r.valor.totais.lucroPrevisto).toBe(75)
    expect(r.valor.validadeDias).toBe(7)
    expect(r.valor.cliente).toEqual({ nome: 'Maria', telefone: '(47) 99999-0000' })
  })
  it('desconto reduz o total e o lucro', () => {
    const r = montarOrcamento({ ...base, desconto: '20,00' })
    expect(r.valor.totais.desconto).toBe(20)
    expect(r.valor.totais.total).toBe(80)
    expect(r.valor.totais.lucroPrevisto).toBe(30)
  })
  it('desconto maior que o subtotal ou inválido é erro, não é cortado em silêncio', () => {
    expect(montarOrcamento({ ...base, desconto: '150' }).erros.desconto).toMatch(/maior que o subtotal/)
    expect(montarOrcamento({ ...base, desconto: 'abc' }).erros.desconto).toBeTruthy()
    expect(montarOrcamento({ ...base, desconto: '-5' }).erros.desconto).toBeTruthy()
  })
  it('desconto igual ao subtotal é aceito (cortesia)', () => {
    expect(montarOrcamento({ ...base, desconto: '100' }).valor.totais.total).toBe(0)
  })
  it('cliente sem telefone não grava a chave telefone', () => {
    const r = montarOrcamento({ ...base, cliente: { nome: '  João  ', telefone: ' ' } })
    expect(r.valor.cliente).toEqual({ nome: 'João' })
  })
  it('exige nome do cliente e pelo menos um serviço', () => {
    const r = montarOrcamento({ ...base, cliente: { nome: ' ' }, itens: [] })
    expect(r.valor).toBeNull()
    expect(r.erros.clienteNome).toBeTruthy()
    expect(r.erros.itens).toBeTruthy()
  })
  it('limites das regras do Firestore: 120 letras no nome, 50 itens', () => {
    expect(montarOrcamento({ ...base, cliente: { nome: 'a'.repeat(121) } }).erros.clienteNome).toMatch(/120/)
    expect(montarOrcamento({ ...base, itens: Array.from({ length: 51 }, () => item(1)) }).erros.itens).toMatch(/50/)
    expect(montarOrcamento({ ...base, itens: Array.from({ length: 50 }, () => item(1)) }).valor).not.toBeNull()
  })
  it('validade: de 1 a 365 dias inteiros', () => {
    for (const v of ['0', '366', '', 'x', '7,5']) expect(montarOrcamento({ ...base, validadeDias: v }).erros.validadeDias).toBeTruthy()
    expect(montarOrcamento({ ...base, validadeDias: '30' }).valor.validadeDias).toBe(30)
  })
  it('observações: no máximo 500 letras', () => {
    expect(montarOrcamento({ ...base, observacoes: 'a'.repeat(501) }).erros.observacoes).toBeTruthy()
    expect(montarOrcamento({ ...base, observacoes: '  Pagamento no PIX  ' }).valor.observacoes).toBe('Pagamento no PIX')
  })
})

describe('situação e datas', () => {
  it('próximos status', () => {
    expect(proximosStatus('rascunho')).toEqual(['enviado'])
    expect(proximosStatus('enviado')).toEqual(['aprovado', 'recusado'])
    expect(proximosStatus('aprovado')).toEqual(['cancelado'])
    expect(proximosStatus('agendado')).toEqual(['em_andamento', 'cancelado'])
    expect(proximosStatus('em_andamento')).toEqual(['concluido'])
    expect(proximosStatus('concluido')).toEqual([])
    expect(podeAgendar('aprovado')).toBe(true)
    expect(podeAgendar('enviado')).toBe(false)
    expect(proximosStatus('qualquer')).toEqual([])
  })
  it('nunca volta para rascunho (as regras do Firestore também barram)', () => {
    for (const s of Object.keys(STATUS)) expect(proximosStatus(s)).not.toContain('rascunho')
  })
  it('numeroFmt', () => {
    expect(numeroFmt(12)).toBe('0012')
    expect(numeroFmt(12345)).toBe('12345')
    expect(numeroFmt(undefined)).toBe('----')
  })
  it('validadeAte soma dias de calendário', () => {
    const ini = new Date(2026, 11, 28, 10, 0).getTime() // 28/12/2026
    expect(new Date(validadeAte(ini, 7)).getDate()).toBe(4) // 4/1/2027
    expect(new Date(validadeAte(ini, 7)).getMonth()).toBe(0)
  })
  it('nome do arquivo sem acento nem símbolo', () => {
    expect(nomeArquivoPdf({ numero: 7, cliente: { nome: 'José da Conceição & Filhos!' } })).toBe('orcamento-0007-jose-da-conceicao-filhos.pdf')
    expect(nomeArquivoPdf({ numero: 7, cliente: { nome: '???' } })).toBe('orcamento-0007-cliente.pdf')
  })
})
