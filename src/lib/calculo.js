// Margem = acréscimo sobre o custo. Ex.: custo 48 com margem 40% => preço 67,20
export const custoUnitario = (precoEmbalagem, rendimento) =>
  rendimento > 0 ? precoEmbalagem / rendimento : 0

export function calcularItem({ insumos = [], tempoMin = 0, quantidade = 1, margem = 0 }, valorHora) {
  const custoProdutos = insumos.reduce((s, i) => s + i.quantidade * i.custoUnitario, 0) * quantidade
  const custoMaoDeObra = (tempoMin / 60) * valorHora * quantidade
  const custoTotal = custoProdutos + custoMaoDeObra
  const preco = custoTotal * (1 + margem / 100)
  return { custoProdutos, custoMaoDeObra, custoTotal, margem, preco }
}

export function calcularOrcamento(itens, desconto = 0) {
  const soma = (campo) => itens.reduce((s, i) => s + i[campo], 0)
  const custoTotal = soma('custoTotal')
  const total = Math.max(0, soma('preco') - desconto)
  return {
    custoProdutos: soma('custoProdutos'),
    custoMaoDeObra: soma('custoMaoDeObra'),
    custoTotal,
    desconto,
    total,
    lucroPrevisto: total - custoTotal,
  }
}

// intervalos = [{ inicio: Date|ms, fim: Date|ms }]; pausas ficam fora dos intervalos
export const tempoTrabalhadoMin = (intervalos = []) =>
  intervalos.reduce((s, i) => s + (Number(i.fim) - Number(i.inicio)) / 60000, 0)

export const brl = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
