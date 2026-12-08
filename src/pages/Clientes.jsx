import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useClientes, useOrcamentos } from '../dados'
import { filtrarClientes } from '../lib/clientes'
import { Icone } from '../components/Icone'
import ErroDados from '../components/ErroDados'

export default function Clientes() {
  const clientes = useClientes()
  const orcs = useOrcamentos()
  const [busca, setBusca] = useState('')
  const lista = useMemo(() => filtrarClientes(clientes.itens, busca), [clientes.itens, busca])
  const qtd = useMemo(() => {
    const m = {}
    for (const o of orcs.itens) if (o.clienteId) m[o.clienteId] = (m[o.clienteId] ?? 0) + 1
    return m
  }, [orcs.itens])
  const erro = clientes.erro || orcs.erro

  return (
    <>
      <Link to="/mais" className="voltar"><Icone nome="voltar" tamanho={20} />Mais</Link>
      <h1 className="tit">Clientes</h1>
      <ErroDados erro={erro} />
      {!erro && clientes.carregando && <p className="m">Carregando…</p>}
      {!erro && !clientes.carregando && clientes.itens.length === 0 && (
        <div className="vazio">
          <b>Nenhum cliente ainda</b>
          <span className="m">O cliente é salvo automaticamente quando você cria um orçamento.</span>
          <Link className="b" to="/orcar/novo">Novo orçamento</Link>
        </div>
      )}
      {!erro && clientes.itens.length > 0 && (
        <>
          <label className="f">Buscar cliente
            <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Nome ou telefone" />
          </label>
          {lista.length === 0 && <p className="m">Nenhum cliente encontrado.</p>}
          <ul className="lista">
            {lista.map((c) => (
              <li key={c.id}>
                <Link to={`/mais/clientes/${c.id}`} className="item">
                  <span className="item-texto">
                    <span className="nome">{c.nome}</span>
                    <span className="m">{c.telefone || 'Sem telefone'}</span>
                  </span>
                  <span className="m">{qtd[c.id] ?? 0} {(qtd[c.id] ?? 0) === 1 ? 'orçamento' : 'orçamentos'}</span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </>
  )
}
