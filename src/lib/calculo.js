// Margem = acréscimo sobre o custo (markup). Ex.: custo 48 com margem 40% => preço 67,20
// Atenção: isso NÃO é a margem sobre o preço de venda (lucro / preço).

// Arredonda para centavos. O EPSILON evita casos como 1.005 virar 1.00.
export const centavos = (v) => Math.round((v + Number.EPSILON) * 100) / 100

// Garante número finito e não negativo; senão falha com mensagem clara
// (melhor do que gravar NaN no Firestore sem ninguém perceber).
function numero(valor, nome) {
  if (typeof valor !== 'number' || !Number.isFinite(valor) || valor < 0) {
    throw new TypeError(`${nome} deve ser um número maior ou igual a zero (recebido: ${String(valor)})`)
  }
  return valor
}

export const custoUnitario = (precoEmbalagem, rendimento) =>
  rendimento > 0 ? precoEmbalagem / rendimento : 0

export function calcularItem({ insumos = [], tempoMin = 0, quantidade = 1, margem = 0 }, valorHora) {
  numero(valorHora, 'valorHora')
  numero(tempoMin, 'tempoMin')
  numero(quantidade, 'quantidade')
  numero(margem, 'margem')
  const bruto = insumos.reduce(
    (s, i) => s + numero(i.quantidade, 'insumo.quantidade') * numero(i.custoUnitario, 'insumo.custoUnitario'),
    0
  )
  // Cada valor é arredondado aqui, para que o total do orçamento seja
  // exatamente a soma das linhas que aparecem na tela e no PDF.
  const custoProdutos = centavos(bruto * quantidade)
  const custoMaoDeObra = centavos((tempoMin / 60) * valorHora * quantidade)
  const custoTotal = centavos(custoProdutos + custoMaoDeObra)
  const preco = centavos(custoTotal * (1 + margem / 100))
  return { custoProdutos, custoMaoDeObra, custoTotal, margem, preco }
}

// O desconto fica entre 0 e a soma dos preços: nunca aumenta o total
// nem gera total negativo. O campo `desconto` devolvido é o valor realmente aplicado.
export function calcularOrcamento(itens, desconto = 0) {
  numero(desconto, 'desconto')
  const soma = (campo) => centavos(itens.reduce((s, i) => s + i[campo], 0))
  const custoTotal = soma('custoTotal')
  const subtotal = soma('preco')
  const descontoAplicado = Math.min(desconto, subtotal)
  const total = centavos(subtotal - descontoAplicado)
  return {
    custoProdutos: soma('custoProdutos'),
    custoMaoDeObra: soma('custoMaoDeObra'),
    custoTotal,
    subtotal,
    desconto: descontoAplicado,
    total,
    lucroPrevisto: centavos(total - custoTotal),
  }
}

// Converte Date, número (ms), Timestamp do Firestore ({ toMillis }) ou
// { seconds, nanoseconds } para milissegundos. Devolve null se não der.
// Não usamos Number(timestamp): o valueOf() do Timestamp devolve segundos em texto.
export function paraMs(v) {
  if (v == null) return null
  if (typeof v === 'number') return Number.isFinite(v) ? v : null
  if (v instanceof Date) {
    const ms = v.getTime()
    return Number.isFinite(ms) ? ms : null
  }
  if (typeof v.toMillis === 'function') return paraMs(v.toMillis())
  if (typeof v.seconds === 'number') return v.seconds * 1000 + Math.floor((v.nanoseconds || 0) / 1e6)
  return null
}

// intervalos = [{ inicio, fim }] (cada ponta aceita o que paraMs aceita); pausas ficam fora dos intervalos.
// Intervalo ainda aberto (sem `fim`): só conta se `agora` for informado, até esse instante;
// sem `agora` é ignorado. Intervalo sem `inicio` válido, ou com fim antes do início, conta 0.
export function tempoTrabalhadoMin(intervalos = [], agora = null) {
  const limite = paraMs(agora)
  return intervalos.reduce((s, i) => {
    const inicio = paraMs(i.inicio)
    if (inicio === null) return s
    const fim = paraMs(i.fim) ?? limite
    if (fim === null) return s
    return s + Math.max(0, fim - inicio) / 60000
  }, 0)
}

export const brl = (v) => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
