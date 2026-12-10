import { useState } from 'react'
import { useAuth } from '../auth'
import { criarHorarios } from '../dados'
import { paraCampos } from '../lib/agenda'
import { faixaHorario, gerarHorarios, novosSemConflito } from '../lib/agendamento'
import { mensagemDados } from '../lib/erros'
import Folha from './Folha'

const DURACOES = [
  [30, '30 minutos'], [60, '1 hora'], [90, '1 hora e meia'], [120, '2 horas'],
  [180, '3 horas'], [240, '4 horas'], [480, 'Dia todo (8 horas)'],
]

// Formulário para abrir horários para os clientes: dia, faixa e duração de cada horário.
export default function HorariosFolha({ existentes, aoFechar }) {
  const { user } = useAuth()
  const amanha = paraCampos(Date.now() + 86400000).data
  const [campos, setCampos] = useState({ data: amanha, inicio: '08:00', fim: '17:00', duracaoMin: '120' })
  const [erro, setErro] = useState('')
  const [salvando, setSalvando] = useState(false)
  const muda = (k) => (e) => { setCampos((c) => ({ ...c, [k]: e.target.value })); setErro('') }

  const gerado = gerarHorarios(campos)
  const { livres, ignorados } = novosSemConflito(gerado.horarios, existentes)

  async function criar(e) {
    e.preventDefault()
    if (gerado.erro) { setErro(gerado.erro); return }
    if (livres.length === 0) { setErro('Esses horários já existem.'); return }
    setSalvando(true)
    try {
      await criarHorarios(user.uid, livres)
      aoFechar()
    } catch (err) {
      setErro(mensagemDados(err))
      setSalvando(false)
    }
  }

  return (
    <Folha titulo="Abrir horários para clientes" aoFechar={aoFechar}>
      <form className="orc-form" onSubmit={criar} noValidate>
        <label className="f">Dia
          <input type="date" value={campos.data} onChange={muda('data')} />
        </label>
        <div className="g-dh">
          <label className="f">Das
            <input type="time" value={campos.inicio} onChange={muda('inicio')} />
          </label>
          <label className="f">Até
            <input type="time" value={campos.fim} onChange={muda('fim')} />
          </label>
        </div>
        <label className="f">Duração de cada serviço
          <select value={campos.duracaoMin} onChange={muda('duracaoMin')}>
            {DURACOES.map(([v, r]) => <option key={v} value={v}>{r}</option>)}
          </select>
        </label>

        {!gerado.erro && (
          <div className="k">
            <b>{livres.length === 1 ? '1 horário será criado' : `${livres.length} horários serão criados`}</b>
            <span className="m">{livres.map(faixaHorario).join(' · ') || 'Todos já existem.'}</span>
            {ignorados > 0 && <span className="m">{ignorados} {ignorados === 1 ? 'horário foi ignorado' : 'horários foram ignorados'} por já existir ou cruzar com outro.</span>}
          </div>
        )}
        {(erro || gerado.erro) && <p className="erro" role="alert">{erro || gerado.erro}</p>}
        <button type="submit" className="b" disabled={salvando || !!gerado.erro || livres.length === 0}>
          {salvando ? 'Criando…' : 'Criar horários'}
        </button>
      </form>
    </Folha>
  )
}
