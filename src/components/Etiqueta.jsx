import { Link } from 'react-router-dom'
import { brl } from '../lib/calculo'
import { pct } from '../lib/catalogo'

// Etiqueta de preço: mostra o preço sugerido e para onde o dinheiro vai.
// `resumo` vem de resumoServico(); sem ele (ou pendente) mostra o que falta.
export default function Etiqueta({ resumo }) {
  if (!resumo) {
    return (
      <div className="etq" aria-live="polite">
        <span className="rot">Preço sugerido</span>
        <span className="valor">R$ —</span>
        <span className="rot">Informe o nome e o tempo do serviço para calcular.</span>
      </div>
    )
  }
  if (resumo.pendente === 'valorHora') {
    return (
      <div className="etq" aria-live="polite">
        <span className="rot">Preço sugerido</span>
        <span className="valor">R$ —</span>
        <span className="aviso">
          Falta definir quanto vale a sua hora. <Link to="/mais/configuracoes">Abrir Configurações</Link>
        </span>
      </div>
    )
  }
  if (resumo.pendente) {
    return (
      <div className="etq" aria-live="polite">
        <span className="rot">Preço sugerido</span>
        <span className="valor">R$ —</span>
        <span className="aviso">Confira os números digitados.</span>
      </div>
    )
  }

  const { preco, custoProdutos, custoMaoDeObra, lucro, margemReal, margemUsada, faltando } = resumo
  const parte = (v) => (preco > 0 ? Math.max(0, (v / preco) * 100) : 0)
  return (
    <div className="etq" aria-live="polite">
      <span className="rot">Preço sugerido</span>
      <span className="valor">{brl(preco)}</span>
      <div className="barra" role="img"
        aria-label={`Do preço, ${brl(custoProdutos)} são produtos, ${brl(custoMaoDeObra)} é o seu tempo e ${brl(lucro)} é lucro.`}>
        <i className="b-prod" style={{ width: `${parte(custoProdutos)}%` }} />
        <i className="b-mao" style={{ width: `${parte(custoMaoDeObra)}%` }} />
        <i className="b-lucro" style={{ width: `${parte(lucro)}%` }} />
      </div>
      <ul className="leg">
        <li><i className="b-prod" />Produtos<b>{brl(custoProdutos)}</b></li>
        <li><i className="b-mao" />Seu tempo<b>{brl(custoMaoDeObra)}</b></li>
        <li><i className="b-lucro" />Lucro ({pct(margemReal)} do preço)<b>{brl(lucro)}</b></li>
      </ul>
      <span className="rot">Margem aplicada: {pct(margemUsada / 100)} sobre o custo.</span>
      {faltando.length > 0 && (
        <span className="aviso">
          {faltando.length === 1 ? 'Um produto deste serviço não foi encontrado' : `${faltando.length} produtos deste serviço não foram encontrados`}
          {' '}e ficou de fora da conta.
        </span>
      )}
    </div>
  )
}
