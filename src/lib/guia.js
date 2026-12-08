// Lembra se a pessoa escolheu "Fazer depois" no guia de primeiros passos.
// Se o armazenamento do navegador estiver bloqueado, lembra só nesta visita.
const CHAVE = 'guiaDispensado'
let dispensadoNestaVisita = false

export function guiaDispensado() {
  if (dispensadoNestaVisita) return true
  try {
    return localStorage.getItem(CHAVE) === '1'
  } catch {
    return false
  }
}

export function dispensarGuia() {
  dispensadoNestaVisita = true
  try {
    localStorage.setItem(CHAVE, '1')
  } catch {
    /* sem armazenamento: ignora */
  }
}

export function reabrirGuia() {
  dispensadoNestaVisita = false
  try {
    localStorage.removeItem(CHAVE)
  } catch {
    /* sem armazenamento: ignora */
  }
}
