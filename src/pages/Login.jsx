import { useState } from 'react'
import { useAuth } from '../auth'
import { mensagemLogin } from '../lib/erros'
import { Marca } from '../components/Icone'

export default function Login() {
  const { login } = useAuth()
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function entrar(e) {
    e.preventDefault()
    setErro('')
    setEnviando(true)
    try {
      await login(email, senha)
    } catch (e) {
      setErro(mensagemLogin(e))
    }
    setEnviando(false)
  }

  return (
    <div className="login-pag">
     <div className="login">
      <div className="login-marca">
        <Marca tamanho={72} />
        <div className="placa"><h1 className="lg lg-cromo">J.H.F</h1></div>
        <div className="faixa">Estética automotiva</div>
      </div>
      <form className="k" onSubmit={entrar}>
        <label className="f">E-mail
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="username" />
        </label>
        <label className="f">Senha
          <input type="password" value={senha} onChange={(e) => setSenha(e.target.value)} required autoComplete="current-password" />
        </label>
        {erro && <p className="erro" role="alert">{erro}</p>}
        <button className="b" disabled={enviando}>{enviando ? 'Entrando…' : 'Entrar'}</button>
      </form>
     </div>
    </div>
  )
}
