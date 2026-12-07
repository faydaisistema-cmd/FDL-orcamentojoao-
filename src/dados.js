// Camada de dados: tudo que o app lê e grava no Firestore passa por aqui.
// Caminhos e campos seguem o firestore.rules (tudo dentro de /users/{uid}/...).
import { useEffect, useState } from 'react'
import { collection, doc, onSnapshot, serverTimestamp, setDoc, updateDoc } from 'firebase/firestore'
import { db } from './firebase'
import { useAuth } from './auth'

const porNome = (a, b) => String(a.nome ?? '').localeCompare(String(b.nome ?? ''), 'pt-BR')

// ---------- Leitura em tempo real ----------

function useColecao(nome) {
  const { user } = useAuth()
  const uid = user?.uid
  const [estado, setEstado] = useState({ itens: [], carregando: true, erro: null })

  useEffect(() => {
    if (!uid) return undefined
    setEstado({ itens: [], carregando: true, erro: null })
    return onSnapshot(
      collection(db, 'users', uid, nome),
      (snap) => {
        const itens = snap.docs.map((d) => ({ id: d.id, ...d.data() })).sort(porNome)
        setEstado({ itens, carregando: false, erro: null })
      },
      (erro) => setEstado({ itens: [], carregando: false, erro })
    )
  }, [uid, nome])

  return estado
}

export const useProdutos = () => useColecao('produtos')
export const useServicos = () => useColecao('servicos')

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
