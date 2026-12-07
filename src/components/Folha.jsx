import { useEffect, useId, useRef } from 'react'
import { Icone } from './Icone'

const FOCAVEIS = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled])'

// Folha que sobe de baixo para cadastrar ou editar. Foco preso dentro dela,
// Esc fecha, e o foco volta ao botão que abriu quando ela fecha.
export default function Folha({ titulo, aoFechar, children, rodape }) {
  const raiz = useRef(null)
  const idTitulo = useId()
  const fechar = useRef(aoFechar)
  fechar.current = aoFechar

  useEffect(() => {
    const quemAbriu = document.activeElement
    const sobrou = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    raiz.current?.querySelector('input, select, textarea')?.focus()

    function teclas(e) {
      if (e.key === 'Escape') {
        fechar.current()
        return
      }
      if (e.key !== 'Tab' || !raiz.current) return
      const itens = [...raiz.current.querySelectorAll(FOCAVEIS)]
      if (!itens.length) return
      const primeiro = itens[0]
      const ultimo = itens[itens.length - 1]
      if (e.shiftKey && document.activeElement === primeiro) {
        e.preventDefault()
        ultimo.focus()
      } else if (!e.shiftKey && document.activeElement === ultimo) {
        e.preventDefault()
        primeiro.focus()
      }
    }
    document.addEventListener('keydown', teclas)
    return () => {
      document.removeEventListener('keydown', teclas)
      document.body.style.overflow = sobrou
      quemAbriu?.focus?.()
    }
  }, [])

  return (
    <div className="fundo">
      <div className="folha" role="dialog" aria-modal="true" aria-labelledby={idTitulo} ref={raiz}>
        <div className="folha-topo">
          <h2 id={idTitulo}>{titulo}</h2>
          <button type="button" className="ib" onClick={aoFechar} aria-label="Fechar">
            <Icone nome="fechar" />
          </button>
        </div>
        <div className="folha-corpo">{children}</div>
        {rodape && <div className="folha-rodape">{rodape}</div>}
      </div>
    </div>
  )
}
