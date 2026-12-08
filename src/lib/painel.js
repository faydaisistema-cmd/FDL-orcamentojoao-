import { centavos, paraMs } from './calculo'

// Quando o serviço "aconteceu": conclusão; se faltar (dado antigo), o dia marcado ou a criação.
export const dataDoServico = (o) => paraMs(o.concluidoEm) ?? paraMs(o.agendadoPara) ?? paraMs(o.criadoEm)

export const mesDe = (ms) => { const d = new Date(ms); return { ano: d.getFullYear(), mes: d.getMonth() } }
export const somarMes = ({ ano, mes }, n) => { const d = new Date(ano, mes + n, 1); return { ano: d.getFullYear(), mes: d.getMonth() } }
export const mesIgual = (a, b) => a.ano === b.ano && a.mes === b.mes
export const rotuloMes = ({ ano, mes }) => {
  const t = new Date(ano, mes, 1).toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' })
  return t.charAt(0).toUpperCase() + t.slice(1)
}

const soma = (lista, f) => centavos(lista.reduce((s, o) => s + (Number(f(o)) || 0), 0))
const total = (o) => o.totais?.total ?? 0

// Números do mês escolhido. Faturamento e lucro contam só serviços concluídos naquele mês.
// "A receber" e "previsto" são a situação de agora, não dependem do mês.
export function resumoMes(orcamentos, { ano, mes }) {
  const concluidos = orcamentos.filter((o) => {
    if (o.status !== 'concluido') return false
    const ms = dataDoServico(o)
    return ms != null && mesIgual(mesDe(ms), { ano, mes })
  })
  const faturamento = soma(concluidos, total)
  const lucro = soma(concluidos, (o) => o.totais?.lucroPrevisto)
  const pagos = concluidos.filter((o) => o.pagamentoStatus === 'pago')
  const aReceber = orcamentos.filter((o) => o.status === 'concluido' && o.pagamentoStatus !== 'pago')
  const previstos = orcamentos.filter((o) => ['aprovado', 'agendado', 'em_andamento'].includes(o.status))
  const aguardando = orcamentos.filter((o) => o.status === 'enviado')
  return {
    qtd: concluidos.length,
    faturamento,
    lucro,
    margemReal: faturamento > 0 ? (lucro / faturamento) * 100 : null,
    ticketMedio: concluidos.length ? centavos(faturamento / concluidos.length) : null,
    recebido: soma(pagos, total),
    aReceber: { qtd: aReceber.length, valor: soma(aReceber, total) },
    previsto: { qtd: previstos.length, valor: soma(previstos, total) },
    aguardando: { qtd: aguardando.length, valor: soma(aguardando, total) },
  }
}

// Serviços que mais deram lucro no mês: [{ nome, vezes, faturamento, lucro }]
export function topServicos(orcamentos, mes, limite = 5) {
  const por = new Map()
  for (const o of orcamentos) {
    if (o.status !== 'concluido') continue
    const ms = dataDoServico(o)
    if (ms == null || !mesIgual(mesDe(ms), mes)) continue
    const bruto = (o.itens ?? []).reduce((s, i) => s + i.preco, 0)
    const fator = bruto > 0 ? total(o) / bruto : 1 // reparte o desconto entre os itens
    for (const i of o.itens ?? []) {
      const v = por.get(i.servicoId ?? i.nome) ?? { nome: i.nome, vezes: 0, faturamento: 0, lucro: 0 }
      v.vezes += i.quantidade
      v.faturamento += i.preco * fator
      v.lucro += i.preco * fator - i.custoTotal
      por.set(i.servicoId ?? i.nome, v)
    }
  }
  return [...por.values()]
    .map((v) => ({ ...v, faturamento: centavos(v.faturamento), lucro: centavos(v.lucro) }))
    .sort((a, b) => b.lucro - a.lucro)
    .slice(0, limite)
}
