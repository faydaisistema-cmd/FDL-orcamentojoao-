import { useState } from 'react'
import { useAuth } from '../auth'
import { alternarAtivo, salvarProduto } from '../dados'
import { brl } from '../lib/calculo'
import { custoPorUso, lerNumero, paraCampo, validarProduto } from '../lib/catalogo'
import { mensagemDados } from '../lib/erros'
import Folha from './Folha'

export default function ProdutoFolha({ produto, usos = 0, aoFechar }) {
  const { user } = useAuth()
  const [nome, setNome] = useState(produto?.nome ?? '')
  const [preco, setPreco] = useState(paraCampo(produto?.precoEmbalagem))
  const [rendimento, setRendimento] = useState(paraCampo(produto?.rendimento))
  const [erros, setErros] = useState({})
  const [erroGeral, setErroGeral] = useState('')
  const [salvando, setSalvando] = useState(false)
  const desativado = produto?.ativo === false

  const p = lerNumero(preco)
  const r = lerNumero(rendimento)
  const custo = p !== null && r > 0 ? custoPorUso(p, r) : null

  async function salvar(e) {
    e.preventDefault()
    const { erros: novos, valor } = validarProduto({ nome, preco, rendimento })
    setErros(novos)
    if (!valor) return
    setSalvando(true)
    setErroGeral('')
    try {
      await salvarProduto(user.uid, produto?.id, valor, produto)
      aoFechar()
    } catch (err) {
      setErroGeral(mensagemDados(err))
      setSalvando(false)
    }
  }

  async function alternar() {
    setSalvando(true)
    setErroGeral('')
    try {
      await alternarAtivo(user.uid, 'produtos', produto.id, desativado)
      aoFechar()
    } catch (err) {
      setErroGeral(mensagemDados(err))
      setSalvando(false)
    }
  }

  return (
    <Folha
      titulo={produto ? 'Editar produto' : 'Novo produto'}
      aoFechar={aoFechar}
      rodape={
        <>
          <button type="button" className="b g2" onClick={aoFechar}>Cancelar</button>
          <button type="submit" form="form-produto" className="b" disabled={salvando}>
            {salvando ? 'Salvando…' : 'Salvar produto'}
          </button>
        </>
      }
    >
      <form id="form-produto" className="folha-form" onSubmit={salvar} noValidate>
        <label className="f">Nome do produto
          <input value={nome} onChange={(e) => setNome(e.target.value)} aria-invalid={!!erros.nome}
            placeholder="Shampoo automotivo" maxLength={120} />
          {erros.nome && <span className="erro" role="alert">{erros.nome}</span>}
        </label>

        <label className="f">Preço da embalagem (R$)
          <input inputMode="decimal" value={preco} onChange={(e) => setPreco(e.target.value)}
            aria-invalid={!!erros.preco} placeholder="48,00" />
          {erros.preco && <span className="erro" role="alert">{erros.preco}</span>}
        </label>

        <label className="f">Quantos usos a embalagem rende
          <input inputMode="decimal" value={rendimento} onChange={(e) => setRendimento(e.target.value)}
            aria-invalid={!!erros.rendimento} aria-describedby="d-rend" placeholder="20" />
          <span className="m" id="d-rend">Um uso é o que você gasta em um serviço. Ex.: uma lavagem, uma dose.</span>
          {erros.rendimento && <span className="erro" role="alert">{erros.rendimento}</span>}
        </label>

        <p className="exemplo" aria-live="polite">
          {custo === null
            ? 'Informe o preço e o rendimento para ver quanto cada uso custa.'
            : <>Cada uso custa <b>{brl(custo)}</b>.</>}
        </p>

        {produto && (
          <div className="zona">
            {desativado ? (
              <span className="m">Este produto está desativado e não aparece ao montar serviços novos.</span>
            ) : (
              <span className="m">
                {usos > 0
                  ? `Está em ${usos === 1 ? '1 serviço' : `${usos} serviços`}. Desativar não apaga nada: os serviços e orçamentos antigos continuam iguais.`
                  : 'Desativar não apaga nada: o produto só deixa de aparecer para novos serviços.'}
              </span>
            )}
            <button type="button" className="b g2" onClick={alternar} disabled={salvando}>
              {desativado ? 'Reativar produto' : 'Desativar produto'}
            </button>
          </div>
        )}
        {erroGeral && <p className="erro" role="alert">{erroGeral}</p>}
      </form>
    </Folha>
  )
}
