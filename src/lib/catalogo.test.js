import { describe, it, expect } from 'vitest'
import {
  lerNumero, paraCampo, pct, formatarTempo, custoPorUso,
  validarConfig, lerEnderecoApp, validarProduto, validarServico, resumoServico, usosPorProduto,
} from './catalogo'

describe('lerNumero', () => {
  it('entende o formato brasileiro', () => {
    expect(lerNumero('12,5')).toBe(12.5)
    expect(lerNumero('48')).toBe(48)
    expect(lerNumero('1.234,56')).toBe(1234.56)
    expect(lerNumero('R$ 48,90')).toBe(48.9)
    expect(lerNumero(' 0,05 ')).toBe(0.05)
  })
  it('entende ponto decimal e milhar', () => {
    expect(lerNumero('12.5')).toBe(12.5)
    expect(lerNumero('1.234')).toBe(1234)
    expect(lerNumero('1.234.567')).toBe(1234567)
    expect(lerNumero('0.500')).toBe(0.5)
    expect(lerNumero('1,234.56')).toBe(1234.56)
  })
  it('rejeita o que não é número', () => {
    for (const v of ['', '   ', 'abc', '12a', '-5', '1,2,3', '1.2.3', ',', '.', null, undefined, NaN, -1]) {
      expect(lerNumero(v)).toBeNull()
    }
  })
  it('aceita número puro', () => {
    expect(lerNumero(7)).toBe(7)
    expect(lerNumero(0)).toBe(0)
  })
})

describe('formatação', () => {
  it('paraCampo usa vírgula e tira sobras de ponto flutuante', () => {
    expect(paraCampo(2.4)).toBe('2,4')
    expect(paraCampo(2.4000000000000004)).toBe('2,4')
    expect(paraCampo(70)).toBe('70')
    expect(paraCampo(undefined)).toBe('')
    expect(paraCampo(null)).toBe('')
  })
  it('formatarTempo', () => {
    expect(formatarTempo(45)).toBe('45 min')
    expect(formatarTempo(60)).toBe('1 h')
    expect(formatarTempo(90)).toBe('1 h 30')
    expect(formatarTempo(125)).toBe('2 h 05')
  })
  it('pct', () => {
    expect(pct(0.2857)).toBe('28,6%')
    expect(pct(0.4)).toBe('40%')
  })
})

describe('custoPorUso', () => {
  it('divide a embalagem pelos usos, com 4 casas', () => {
    expect(custoPorUso(48, 20)).toBe(2.4)
    expect(custoPorUso(5, 200)).toBe(0.025)
    expect(custoPorUso(10, 3)).toBe(3.3333)
  })
  it('rendimento zero não dá Infinity', () => {
    expect(custoPorUso(48, 0)).toBe(0)
  })
})

describe('validarProduto', () => {
  it('aceita um produto válido e calcula o custo por uso', () => {
    const r = validarProduto({ nome: '  Shampoo  ', preco: '48,00', rendimento: '20' })
    expect(r.erros).toEqual({})
    expect(r.valor).toEqual({ nome: 'Shampoo', precoEmbalagem: 48, rendimento: 20, custoUnitario: 2.4 })
  })
  it('explica cada campo com problema', () => {
    const r = validarProduto({ nome: ' ', preco: '', rendimento: '0' })
    expect(r.valor).toBeNull()
    expect(Object.keys(r.erros).sort()).toEqual(['nome', 'preco', 'rendimento'])
  })
  it('limita o tamanho do nome (regra do Firestore: 120)', () => {
    expect(validarProduto({ nome: 'a'.repeat(121), preco: '1', rendimento: '1' }).erros.nome).toMatch(/120/)
    expect(validarProduto({ nome: 'a'.repeat(120), preco: '1', rendimento: '1' }).valor).not.toBeNull()
  })
  it('preço zero é aceito (produto grátis), preço negativo não', () => {
    expect(validarProduto({ nome: 'x', preco: '0', rendimento: '1' }).valor.custoUnitario).toBe(0)
    expect(validarProduto({ nome: 'x', preco: '-3', rendimento: '1' }).erros.preco).toBeTruthy()
  })
})

describe('validarServico', () => {
  const base = { nome: 'Lavagem completa', tempo: '90', margem: '', insumos: [{ produtoId: 'p1', quantidade: '1' }] }

  it('aceita um serviço válido; margem vazia vira null (usa a padrão)', () => {
    const r = validarServico(base)
    expect(r.erros).toEqual({})
    expect(r.valor).toEqual({
      nome: 'Lavagem completa', tempoMin: 90, margem: null,
      insumos: [{ produtoId: 'p1', quantidade: 1 }],
    })
  })
  it('lê a margem própria', () => {
    expect(validarServico({ ...base, margem: '35,5' }).valor.margem).toBe(35.5)
  })
  it('serviço sem produtos é válido (só mão de obra)', () => {
    expect(validarServico({ ...base, insumos: [] }).valor.insumos).toEqual([])
  })
  it('exige nome e tempo', () => {
    const r = validarServico({ ...base, nome: '', tempo: '0' })
    expect(r.valor).toBeNull()
    expect(r.erros.nome).toBeTruthy()
    expect(r.erros.tempo).toBeTruthy()
  })
  it('margem inválida é erro, não vira zero em silêncio', () => {
    expect(validarServico({ ...base, margem: 'muita' }).erros.margem).toBeTruthy()
  })
  it('aponta a linha de produto com problema', () => {
    const r = validarServico({
      ...base,
      insumos: [{ produtoId: 'p1', quantidade: '1' }, { produtoId: '', quantidade: '0' }, { produtoId: 'p1', quantidade: '2' }],
    })
    expect(r.valor).toBeNull()
    expect(r.erros.linhas[0]).toBeNull()
    expect(r.erros.linhas[1]).toEqual({ produtoId: 'Escolha o produto.', quantidade: 'Informe quantos usos.' })
    expect(r.erros.linhas[2].produtoId).toMatch(/já está/)
  })
  it('limita a 30 produtos (regra do Firestore)', () => {
    const muitos = Array.from({ length: 31 }, (_, i) => ({ produtoId: `p${i}`, quantidade: '1' }))
    expect(validarServico({ ...base, insumos: muitos }).erros.insumos).toBeTruthy()
  })
})

describe('resumoServico', () => {
  const config = { valorHora: 60, margemPadrao: 40 }
  const produtos = { p1: { custoUnitario: 2.5 } }
  const servico = { tempoMin: 60, margem: null, insumos: [{ produtoId: 'p1', quantidade: 2 }] }

  it('calcula custo, preço e lucro com a margem padrão', () => {
    const r = resumoServico(servico, produtos, config)
    expect(r.custoProdutos).toBe(5)
    expect(r.custoMaoDeObra).toBe(60)
    expect(r.custoTotal).toBe(65)
    expect(r.preco).toBe(91)
    expect(r.lucro).toBe(26)
    expect(r.margemUsada).toBe(40)
    expect(r.margemReal).toBeCloseTo(26 / 91, 6)
    expect(r.faltando).toEqual([])
  })
  it('margem própria do serviço vence a padrão, inclusive zero', () => {
    expect(resumoServico({ ...servico, margem: 20 }, produtos, config).preco).toBe(78)
    expect(resumoServico({ ...servico, margem: 0 }, produtos, config).preco).toBe(65)
  })
  it('pede o valor da hora quando ele não foi definido', () => {
    expect(resumoServico(servico, produtos, null).pendente).toBe('valorHora')
    expect(resumoServico(servico, produtos, { valorHora: 0 }).pendente).toBe('valorHora')
    expect(resumoServico(servico, produtos, { margemPadrao: 40 }).pendente).toBe('valorHora')
  })
  it('sem margem padrão configurada, usa zero', () => {
    expect(resumoServico({ ...servico, margem: null }, produtos, { valorHora: 60 }).preco).toBe(65)
  })
  it('lista produtos que sumiram em vez de quebrar', () => {
    const r = resumoServico({ ...servico, insumos: [{ produtoId: 'x', quantidade: 1 }] }, produtos, config)
    expect(r.faltando).toEqual(['x'])
    expect(r.custoProdutos).toBe(0)
  })
  it('dado corrompido não derruba a tela', () => {
    expect(resumoServico({ tempoMin: 'abc', insumos: [] }, produtos, config).pendente).toBe('invalido')
  })
})

describe('usosPorProduto', () => {
  it('conta só serviços ativos', () => {
    const r = usosPorProduto([
      { insumos: [{ produtoId: 'a' }, { produtoId: 'b' }] },
      { ativo: true, insumos: [{ produtoId: 'a' }] },
      { ativo: false, insumos: [{ produtoId: 'a' }] },
      {},
    ])
    expect(r).toEqual({ a: 2, b: 1 })
  })
})

describe('validarConfig', () => {
  it('aceita valores válidos e não inclui empresa se não foi informada', () => {
    const r = validarConfig({ valorHora: '70', margem: '40' })
    expect(r.erros).toEqual({})
    expect(r.valor).toEqual({ valorHora: 70, margemPadrao: 40 })
  })
  it('inclui a empresa (sem espaços sobrando) quando informada', () => {
    expect(validarConfig({ valorHora: '70,5', margem: '0', empresa: '  Estética do João ' }).valor)
      .toEqual({ valorHora: 70.5, margemPadrao: 0, empresa: 'Estética do João' })
  })
  it('hora zero, vazia ou absurda é erro; margem zero é aceita', () => {
    expect(validarConfig({ valorHora: '0', margem: '40' }).erros.valorHora).toBeTruthy()
    expect(validarConfig({ valorHora: '', margem: '40' }).erros.valorHora).toBeTruthy()
    expect(validarConfig({ valorHora: '20000', margem: '40' }).erros.valorHora).toMatch(/alto/)
    expect(validarConfig({ valorHora: '70', margem: '0' }).valor.margemPadrao).toBe(0)
  })
  it('margem vazia, com letras ou acima de 1000 é erro', () => {
    expect(validarConfig({ valorHora: '70', margem: '' }).erros.margem).toBeTruthy()
    expect(validarConfig({ valorHora: '70', margem: 'alta' }).erros.margem).toBeTruthy()
    expect(validarConfig({ valorHora: '70', margem: '1001' }).erros.margem).toMatch(/1000/)
  })
  it('empresa com mais de 80 letras é erro', () => {
    expect(validarConfig({ valorHora: '70', margem: '40', empresa: 'a'.repeat(81) }).erros.empresa).toBeTruthy()
  })
})

describe('endereço do app', () => {
  it('aceita com ou sem https e guarda só a origem', () => {
    expect(lerEnderecoApp('meuapp.vercel.app').valor).toBe('https://meuapp.vercel.app')
    expect(lerEnderecoApp(' https://meuapp.vercel.app/orcar?x=1 ').valor).toBe('https://meuapp.vercel.app')
  })
  it('vazio limpa; http, sem domínio ou lixo é erro', () => {
    expect(lerEnderecoApp('  ').valor).toBe('')
    for (const t of ['http://meuapp.vercel.app', 'localhost', 'abc def', 'javascript:alert(1)']) expect(lerEnderecoApp(t).erro).toBeTruthy()
  })
  it('validarConfig leva o endereço junto e só grava se informado', () => {
    expect(validarConfig({ valorHora: '70', margem: '40' }).valor).not.toHaveProperty('urlApp')
    expect(validarConfig({ valorHora: '70', margem: '40', urlApp: 'meuapp.vercel.app' }).valor.urlApp).toBe('https://meuapp.vercel.app')
    expect(validarConfig({ valorHora: '70', margem: '40', urlApp: 'x y' }).erros.urlApp).toBeTruthy()
  })
})
