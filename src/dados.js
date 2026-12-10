// Camada de dados: tudo que o app lê e grava no Firestore passa por aqui.
// Caminhos e campos seguem o firestore.rules (tudo dentro de /users/{uid}/...).
import { useEffect, useState } from 'react'
import { Timestamp, collection, deleteDoc, doc, getDoc, getDocs, onSnapshot, query, runTransaction, serverTimestamp, setDoc, updateDoc, where, writeBatch } from 'firebase/firestore'
import { db } from './firebase'
import { useAuth } from './auth'
import { expiraEmMs, gerarToken, primeiroNome } from './lib/pesquisa'
import { idHorario } from './lib/agendamento'

const porNome = (a, b) => String(a.nome ?? '').localeCompare(String(b.nome ?? ''), 'pt-BR')

// ---------- Leitura em tempo real ----------

function useColecao(nome, ordem = porNome) {
  const { user } = useAuth()
  const uid = user?.uid
  const [estado, setEstado] = useState({ itens: [], carregando: true, erro: null })

  useEffect(() => {
    if (!uid) return undefined
    setEstado({ itens: [], carregando: true, erro: null })
    return onSnapshot(
      collection(db, 'users', uid, nome),
      (snap) => {
        const itens = snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort(ordem)
        setEstado({ itens, carregando: false, erro: null })
      },
      (erro) => setEstado({ itens: [], carregando: false, erro })
    )
  }, [uid, nome, ordem])

  return estado
}

// Mais novos primeiro. Um orçamento recém-criado pode ainda não ter data/número do servidor.
const maisNovoPrimeiro = (a, b) => {
  const na = a.numero ?? Infinity
  const nb = b.numero ?? Infinity
  return na === nb ? 0 : nb - na // dois sem número ainda (Infinity - Infinity daria NaN)
}

export const useProdutos = () => useColecao('produtos')
export const useServicos = () => useColecao('servicos')
export const useClientes = () => useColecao('clientes')
export const useOrcamentos = () => useColecao('orcamentos', maisNovoPrimeiro)

export function useConfig() {
  const { user } = useAuth()
  const uid = user?.uid
  const [estado, setEstado] = useState({ config: null, carregando: true, erro: null })

  useEffect(() => {
    if (!uid) return undefined
    setEstado({ config: null, carregando: true, erro: null })
    return onSnapshot(
      doc(db, 'users', uid, 'config', 'geral'),
      (snap) => setEstado({ config: snap.exists() ? snap.data() : null, carregando: false, erro: null }),
      (erro) => setEstado({ config: null, carregando: false, erro })
    )
  }, [uid])

  return estado
}

// ---------- Gravação ----------

// Com o cache offline ligado, a gravação aparece na tela na hora, mas a promessa só
// termina quando o servidor confirma. Sem internet isso demoraria para sempre, então
// esperamos pouco: erros de permissão ou de regra chegam rápido e ainda são mostrados;
// se só estiver lento ou offline, seguimos e o Firestore sincroniza depois.
const PRAZO_MS = 4000
function comPrazo(promessa) {
  return Promise.race([promessa, new Promise((resolve) => setTimeout(resolve, PRAZO_MS))])
}

export function salvarConfig(uid, dados) {
  return comPrazo(
    setDoc(doc(db, 'users', uid, 'config', 'geral'), { ...dados, atualizadoEm: serverTimestamp() }, { merge: true })
  )
}

// anterior = produto antes da edição (ou undefined se é novo). O histórico de preços
// só ganha uma linha quando o preço da embalagem, o rendimento ou o custo mudam.
export function salvarProduto(uid, id, valor, anterior) {
  const col = collection(db, 'users', uid, 'produtos')
  const ref = id ? doc(col, id) : doc(col)
  const agora = serverTimestamp()

  const gravar = id
    ? updateDoc(ref, { ...valor, atualizadoEm: agora })
    : setDoc(ref, { ...valor, ativo: true, criadoEm: agora, atualizadoEm: agora })

  const mudou =
    !anterior ||
    anterior.custoUnitario !== valor.custoUnitario ||
    anterior.precoEmbalagem !== valor.precoEmbalagem ||
    anterior.rendimento !== valor.rendimento

  const historico = mudou
    ? setDoc(doc(collection(ref, 'historicoPrecos')), {
        custoUnitario: valor.custoUnitario,
        precoEmbalagem: valor.precoEmbalagem,
        rendimento: valor.rendimento,
        em: agora,
      })
    : Promise.resolve()

  return comPrazo(Promise.all([gravar, historico]))
}

export function salvarServico(uid, id, valor) {
  const col = collection(db, 'users', uid, 'servicos')
  const agora = serverTimestamp()
  if (id) return comPrazo(updateDoc(doc(col, id), { ...valor, atualizadoEm: agora }))
  return comPrazo(setDoc(doc(col), { ...valor, ativo: true, criadoEm: agora, atualizadoEm: agora }))
}

// Produtos e serviços nunca são apagados (as regras não deixam): só desativados,
// para os orçamentos antigos continuarem corretos.
export function alternarAtivo(uid, colecao, id, ativo) {
  return comPrazo(updateDoc(doc(db, 'users', uid, colecao, id), { ativo, atualizadoEm: serverTimestamp() }))
}

// ---------- Orçamentos ----------

// Cria o orçamento já numerado. O número vem de um contador em config/geral e é
// reservado dentro de uma transação, então dois orçamentos nunca ficam com o mesmo número.
// Por isso precisa de internet: sem conexão devolve erro 'unavailable'.
//
// Os ids são gerados UMA vez por formulário (novosIds) e reaproveitados nas tentativas.
// Se uma tentativa "demorou demais" mas acabou gravando, a próxima encontra o orçamento
// já criado e só o devolve, em vez de criar outro e pular um número.
const PRAZO_TRANSACAO_MS = 10000

export function novosIds(uid) {
  return {
    orcamento: doc(collection(db, 'users', uid, 'orcamentos')).id,
    cliente: doc(collection(db, 'users', uid, 'clientes')).id,
  }
}

export async function criarOrcamento(uid, valor, { ids, clienteId, empresa }) {
  const configRef = doc(db, 'users', uid, 'config', 'geral')
  const orcRef = doc(db, 'users', uid, 'orcamentos', ids.orcamento)
  const novoClienteRef = clienteId ? null : doc(db, 'users', uid, 'clientes', ids.cliente)

  const transacao = runTransaction(db, async (t) => {
    const [config, existente] = await Promise.all([t.get(configRef), t.get(orcRef)])
    if (existente.exists()) return { id: orcRef.id, numero: existente.data().numero, jaExistia: true }

    const numero = Number.isInteger(config.data()?.proximoNumero) ? config.data().proximoNumero : 1
    const agora = serverTimestamp()

    if (novoClienteRef) {
      t.set(novoClienteRef, { ...valor.cliente, criadoEm: agora, atualizadoEm: agora })
    }
    t.set(orcRef, {
      ...valor,
      clienteId: clienteId ?? novoClienteRef.id,
      empresa: empresa || '',
      numero,
      status: 'rascunho',
      pagamentoStatus: 'pendente',
      criadoEm: agora,
      atualizadoEm: agora,
    })
    t.set(configRef, { proximoNumero: numero + 1, atualizadoEm: agora }, { merge: true })
    return { id: orcRef.id, numero }
  })

  const prazo = new Promise((_, rejeitar) =>
    setTimeout(() => rejeitar(Object.assign(new Error('sem conexão'), { code: 'unavailable' })), PRAZO_TRANSACAO_MS)
  )
  return Promise.race([transacao, prazo])
}

export function atualizarStatus(uid, id, status) {
  const extra = status === 'concluido' ? { concluidoEm: serverTimestamp() }
    : status === 'em_andamento' ? { iniciadoEm: serverTimestamp() } : {}
  return comPrazo(updateDoc(doc(db, 'users', uid, 'orcamentos', id), { status, ...extra, atualizadoEm: serverTimestamp() }))
}

// pago = true marca como pago; false volta para pendente.
export function atualizarPagamento(uid, id, pago) {
  return comPrazo(updateDoc(doc(db, 'users', uid, 'orcamentos', id), {
    pagamentoStatus: pago ? 'pago' : 'pendente',
    pagoEm: pago ? serverTimestamp() : null,
    atualizadoEm: serverTimestamp(),
  }))
}

// As regras só deixam apagar rascunho.
export function excluirOrcamento(uid, id) {
  return comPrazo(deleteDoc(doc(db, 'users', uid, 'orcamentos', id)))
}

// Marca (ou remarca) o dia e a hora do serviço. Só vale para orçamento aprovado ou já agendado.
export function agendarOrcamento(uid, id, quandoMs) {
  return comPrazo(updateDoc(doc(db, 'users', uid, 'orcamentos', id), {
    status: 'agendado',
    agendadoPara: Timestamp.fromMillis(quandoMs),
    atualizadoEm: serverTimestamp(),
  }))
}

// ---------- Pesquisa de satisfação ----------
// Fica em /pesquisas/{token} (fora de /users) porque o cliente responde sem login.
// O token é o código do link. O João lê tudo que é dele pelo campo donoUid.

export function usePesquisas() {
  const { user } = useAuth()
  const uid = user?.uid
  const [estado, setEstado] = useState({ itens: [], carregando: true, erro: null })
  useEffect(() => {
    if (!uid) return undefined
    setEstado({ itens: [], carregando: true, erro: null })
    return onSnapshot(
      query(collection(db, 'pesquisas'), where('donoUid', '==', uid)),
      { includeMetadataChanges: true },
      // sincronizada = já gravada no servidor. Enquanto não for, o link cairia em "inválido" para o cliente.
      (snap) => setEstado({
        itens: snap.docs.map((d) => ({ id: d.id, sincronizada: !d.metadata.hasPendingWrites, ...d.data() })),
        carregando: false,
        erro: null,
      }),
      (erro) => setEstado({ itens: [], carregando: false, erro })
    )
  }, [uid])
  return estado
}

// Monta os dois documentos: a pesquisa e o vínculo no orçamento (pesquisaToken).
// O link mostra só o primeiro nome do cliente e os nomes dos serviços.
function gravarPesquisa(lote, uid, orc, empresa, camposOrcamento = {}) {
  const token = gerarToken()
  lote.set(doc(db, 'pesquisas', token), {
    donoUid: uid,
    orcamentoId: orc.id,
    clienteId: orc.clienteId ?? null,
    clienteNome: primeiroNome(orc.cliente?.nome),
    servicos: (orc.itens ?? []).slice(0, 50).map((i) => String(i.nome).slice(0, 120)),
    empresa: String(empresa || orc.empresa || '').slice(0, 120),
    criadoEm: serverTimestamp(),
    expiraEm: Timestamp.fromMillis(expiraEmMs()),
    respondidaEm: null,
    notas: null,
    comentario: null,
  })
  lote.update(doc(db, 'users', uid, 'orcamentos', orc.id), { ...camposOrcamento, pesquisaToken: token, atualizadoEm: serverTimestamp() })
  return token
}

// Conclui o serviço e já cria o link da pesquisa, tudo de uma vez.
export function concluirServico(uid, orc, empresa) {
  const lote = writeBatch(db)
  // um único update no orçamento: status, data de conclusão e vínculo com a pesquisa
  const token = gravarPesquisa(lote, uid, orc, empresa, { status: 'concluido', concluidoEm: serverTimestamp() })
  return comPrazo(lote.commit()).then(() => token)
}

// Para serviço concluído antes de existir a pesquisa.
export function criarPesquisa(uid, orc, empresa) {
  const lote = writeBatch(db)
  const token = gravarPesquisa(lote, uid, orc, empresa)
  return comPrazo(lote.commit()).then(() => token)
}

// ----- Parte pública (sem login) -----

export async function getPesquisa(token) {
  const snap = await getDoc(doc(db, 'pesquisas', token))
  return snap.exists() ? { id: snap.id, ...snap.data() } : null
}

// As regras só aceitam a primeira resposta; qualquer outra é negada (permission-denied).
export function responderPesquisa(token, { notas, comentario }) {
  const envio = updateDoc(doc(db, 'pesquisas', token), { respondidaEm: serverTimestamp(), notas, comentario })
  const prazo = new Promise((_, rejeitar) =>
    setTimeout(() => rejeitar(Object.assign(new Error('sem conexão'), { code: 'unavailable' })), 15000)
  )
  return Promise.race([envio, prazo])
}

// ---------- Agendamento pelo cliente ----------
// Coleções de topo (fora de /users) porque o cliente usa sem login. Ver firestore.rules.
//   paginas/{nome-do-link}  nome do negócio e dono
//   horarios/{uid_AAAAMMDDHHMM}  horários que o João oferece
//   pedidos/{mesmo id}  dados do cliente (só o João lê)

const ms = (t) => (typeof t?.toMillis === 'function' ? t.toMillis() : t ?? null)
const comMs = (d) => ({ id: d.id, ...d.data(), inicio: ms(d.data().inicio), fim: ms(d.data().fim), criadoEm: ms(d.data().criadoEm), inicioTs: d.data().inicio })

function useDoDono(colecao) {
  const { user } = useAuth()
  const uid = user?.uid
  const [estado, setEstado] = useState({ itens: [], carregando: true, erro: null })
  useEffect(() => {
    if (!uid) return undefined
    setEstado({ itens: [], carregando: true, erro: null })
    return onSnapshot(
      query(collection(db, colecao), where('donoUid', '==', uid)),
      { includeMetadataChanges: true },
      (snap) => setEstado({ itens: snap.docs.map(comMs).sort((a, b) => a.inicio - b.inicio), carregando: false, erro: null }),
      (erro) => setEstado({ itens: [], carregando: false, erro })
    )
  }, [uid, colecao])
  return estado
}

export const useHorarios = () => useDoDono('horarios')
export const usePedidos = () => useDoDono('pedidos')

// Salva o nome do negócio, o WhatsApp e o nome do link. O nome do link é único no app inteiro.
export async function salvarPagina(uid, { slug, slugAnterior, nome, whatsapp, ativa }) {
  const ref = doc(db, 'paginas', slug)
  if (slug !== slugAnterior) {
    const atual = await getDoc(ref)
    if (atual.exists() && atual.data().donoUid !== uid) throw Object.assign(new Error('em uso'), { code: 'slug-em-uso' })
  }
  const lote = writeBatch(db)
  lote.set(ref, { donoUid: uid, nome, whatsapp, ativa, atualizadoEm: serverTimestamp() })
  if (slugAnterior && slugAnterior !== slug) lote.delete(doc(db, 'paginas', slugAnterior))
  lote.set(doc(db, 'users', uid, 'config', 'geral'), { paginaSlug: slug, paginaAtiva: ativa, whatsapp, empresa: nome, atualizadoEm: serverTimestamp() }, { merge: true })
  return comPrazo(lote.commit())
}

// novos = [{ inicio, fim }] em milissegundos
export function criarHorarios(uid, novos) {
  const lote = writeBatch(db)
  for (const h of novos) {
    lote.set(doc(db, 'horarios', `${uid}_${idHorario(h.inicio)}`), {
      donoUid: uid, inicio: Timestamp.fromMillis(h.inicio), fim: Timestamp.fromMillis(h.fim), reservado: false, criadoEm: serverTimestamp(),
    })
  }
  return comPrazo(lote.commit())
}

export const apagarHorario = (id) => comPrazo(deleteDoc(doc(db, 'horarios', id)))

// O João libera um horário reservado: apaga o pedido e volta o horário para livre, juntos.
export function liberarHorario(id) {
  const lote = writeBatch(db)
  lote.delete(doc(db, 'pedidos', id))
  lote.update(doc(db, 'horarios', id), { reservado: false })
  return comPrazo(lote.commit())
}

export const confirmarPedido = (id) => comPrazo(updateDoc(doc(db, 'pedidos', id), { status: 'confirmado' }))

// ----- Parte pública (sem login) -----

export async function getPagina(slug) {
  const snap = await getDoc(doc(db, 'paginas', slug))
  return snap.exists() ? { slug: snap.id, ...snap.data() } : null
}

export async function listarHorariosLivres(donoUid) {
  const snap = await getDocs(query(collection(db, 'horarios'), where('donoUid', '==', donoUid), where('reservado', '==', false)))
  return snap.docs.map(comMs)
}

// Cria o pedido e reserva o horário no mesmo lote. Se outra pessoa reservou antes, as regras negam tudo.
export function reservarHorario(horario, dadosCliente) {
  const lote = writeBatch(db)
  lote.set(doc(db, 'pedidos', horario.id), {
    donoUid: horario.donoUid,
    inicio: horario.inicioTs,
    nome: dadosCliente.nome,
    telefone: dadosCliente.telefone,
    servico: dadosCliente.servico,
    obs: dadosCliente.obs,
    status: 'pendente',
    criadoEm: serverTimestamp(),
  })
  lote.update(doc(db, 'horarios', horario.id), { reservado: true })
  const prazo = new Promise((_, rejeitar) =>
    setTimeout(() => rejeitar(Object.assign(new Error('sem conexão'), { code: 'unavailable' })), 15000)
  )
  return Promise.race([lote.commit(), prazo])
}
