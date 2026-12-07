import { Link } from 'react-router-dom'

export default function EmBreve({ titulo, texto, acao }) {
  return (
    <>
      <h1 className="tit">{titulo}</h1>
      <div className="k">
        <span className="chip am" style={{ alignSelf: 'flex-start' }}>Em breve</span>
        <p>{texto}</p>
        {acao && <Link className="b g2" to={acao.para}>{acao.rotulo}</Link>}
      </div>
    </>
  )
}
