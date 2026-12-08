import { centavos } from './calculo'
import { dataDoServico } from './painel'
import { resumoPesquisas } from './pesquisa'

const EM_ABERTO = ['aprovado', 'agendado', 'em_andamento']

// Tudo o que o perfil de um cliente mostra, a partir dos orçamentos e pesquisas dele.
export function resumoCliente(clienteId, orcamentos, pesquisas) {
  const dele = orcamentos.filter((o) => o.clienteId === clienteId)
  const concluidos = dele.filter((o) => o.status === 'concluido')
  const datas = concluidos.map(dataDoServico).filter((d) => d != null)
  return {
    orcamentos: dele,
    concluidos: concluidos.length,
    emAberto: dele.filter((o) => EM_ABERTO.includes(o.status)).length,
    totalGasto: centavos(concluidos.reduce((s, o) => s + (o.totais?.total ?? 0), 0)),
    ultimaVisita: datas.length ? Math.max(...datas) : null,
    satisfacao: resumoPesquisas(pesquisas.filter((p) => p.clienteId === clienteId)),
  }
}

// Busca por nome ou telefone, sem diferenciar acento nem maiúscula.
const limpar = (t) => String(t ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
export function filtrarClientes(clientes, busca) {
  const b = limpar(busca).trim()
  if (!b) return clientes
  const digitos = b.replace(/\D/g, '')
  return clientes.filter((c) => limpar(c.nome).includes(b) || (digitos && String(c.telefone ?? '').replace(/\D/g, '').includes(digitos)))
}
