import { Component } from 'react'

// Tela mostrada quando faltam variáveis VITE_FIREBASE_* no build
export function ConfigFaltando({ faltando }) {
  return (
    <div className="login-pag"><div className="login">
      <div className="login-marca"><div className="placa"><h1 className="lg lg-cromo">J.H.F</h1></div></div>
      <div className="k">
        <b>Configuração do Firebase incompleta</b>
        <span className="m">Faltam estas variáveis de ambiente neste build:</span>
        <ul className="m" style={{ margin: 0, paddingLeft: 20 }}>
          {faltando.map((nome) => <li key={nome}><code>{nome}</code></li>)}
        </ul>
        <span className="m">
          Na Vercel: Settings &gt; Environment Variables, cadastre as 6 variáveis e faça um novo
          deploy (Deployments &gt; Redeploy). Elas só entram no app a cada build novo.
        </span>
      </div>
    </div></div>
  )
}

// Se algum componente quebrar ao desenhar, mostra o erro em vez de tela em branco
export class CapturaErros extends Component {
  state = { erro: null }

  static getDerivedStateFromError(erro) {
    return { erro }
  }

  componentDidCatch(erro, info) {
    console.error('Erro na tela:', erro, info?.componentStack)
  }

  render() {
    if (!this.state.erro) return this.props.children
    return (
      <div className="login-pag"><div className="login">
        <div className="login-marca"><div className="placa"><h1 className="lg lg-cromo">J.H.F</h1></div></div>
        <div className="k">
          <b>Algo deu errado</b>
          <span className="erro" role="alert">{String(this.state.erro?.message || this.state.erro)}</span>
          <button className="b" onClick={() => window.location.reload()}>Recarregar</button>
        </div>
      </div></div>
    )
  }
}
