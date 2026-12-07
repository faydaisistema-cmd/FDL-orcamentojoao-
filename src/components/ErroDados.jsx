import { mensagemDados } from '../lib/erros'

export default function ErroDados({ erro }) {
  if (!erro) return null
  return (
    <div className="k" role="alert">
      <b>Não deu para carregar os dados</b>
      <span className="erro">{mensagemDados(erro)}</span>
    </div>
  )
}
