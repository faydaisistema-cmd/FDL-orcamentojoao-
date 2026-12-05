import { useState } from 'react'
import { useAuth } from '../auth'
import Tutorial, { tutorialJaVisto, marcarTutorialVisto } from '../components/Tutorial'
import { mensagemLogin } from '../lib/erros'

export default function Login() {
  const { login } = useAuth()
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)
  // Na primeira visita o tutorial aparece antes do login; depois dá para reabrir pelo botão
  const [verTutorial, setVerTutorial] = useState(() => !tutorialJaVisto())

  function terminarTutorial() {
    marcarTutorialVisto()
    setVerTutorial(false)
  }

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

  if (verTutorial) return <Tutorial aoTerminar={terminarTutorial} />

  return (
    <div className="login">
      <h1 className="lg">Estética do João</h1>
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
      <button type="button" className="b g2" onClick={() => setVerTutorial(true)}>
        Como funciona o app
      </button>
    </div>
  )
}
