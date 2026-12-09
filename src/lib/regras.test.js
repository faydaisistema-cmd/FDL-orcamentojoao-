import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { proximosStatus, STATUS } from './orcamento'

// Não dá para rodar as regras do Firestore aqui. Este teste lê o firestore.rules e confere
// que cada passo que o app oferece é permitido nele (e que o contrário não vale).
const regras = readFileSync(new URL('../../firestore.rules', import.meta.url), 'utf8')

function transicoesDasRegras() {
  const corpo = /function transicaoValida\(de, para\) \{([\s\S]*?)\n    \}/.exec(regras)[1]
  const pares = new Set()
  for (const m of corpo.matchAll(/de == '(\w+)' && para (?:== '(\w+)'|in \[([^\]]+)\])/g)) {
    const destinos = m[2] ? [m[2]] : m[3].split(',').map((x) => x.trim().replace(/'/g, ''))
    for (const d of destinos) pares.add(`${m[1]}>${d}`)
  }
  return pares
}

describe('regras x app', () => {
  const permitidas = transicoesDasRegras()

  it('toda ação de situação oferecida no app é permitida nas regras', () => {
    for (const de of Object.keys(STATUS)) {
      for (const para of proximosStatus(de)) expect(permitidas.has(`${de}>${para}`), `${de} > ${para}`).toBe(true)
    }
  })
  it('agendar (aprovado) é permitido, e as regras não permitem mais nada além do que o app faz', () => {
    expect(permitidas.has('aprovado>agendado')).toBe(true)
    const doApp = new Set(['aprovado>agendado'])
    for (const de of Object.keys(STATUS)) for (const para of proximosStatus(de)) doApp.add(`${de}>${para}`)
    expect([...permitidas].filter((p) => !doApp.has(p))).toEqual([])
  })
  it('situações finais não saem do lugar', () => {
    for (const final of ['recusado', 'cancelado', 'concluido']) {
      expect([...permitidas].some((p) => p.startsWith(`${final}>`))).toBe(false)
    }
  })
  it('campos que o app grava depois do rascunho estão liberados', () => {
    const lista = /function camposLiberadosAposRascunho\(\) \{\s*return \[([^\]]+)\]/.exec(regras)[1]
    for (const campo of ['status', 'pagamentoStatus', 'pagoEm', 'agendadoPara', 'concluidoEm', 'pesquisaToken', 'atualizadoEm']) {
      expect(lista).toContain(`'${campo}'`)
    }
    for (const travado of ['itens', 'totais', 'cliente', 'numero', 'criadoEm']) expect(lista).not.toContain(`'${travado}'`)
  })

  it('pesquisa pública: uma resposta, só nos campos da resposta, e o link vence', () => {
    const bloco = /match \/pesquisas\/\{token\} \{([\s\S]*?)\n    \}\n/.exec(regras)[1]
    const update = /allow update:([\s\S]*?);/.exec(bloco)[1]
    expect(update).toContain("resource.data.get('respondidaEm', null) == null")
    expect(update).toContain("hasOnly(['respondidaEm', 'notas', 'comentario'])")
    expect(update).toContain('dados().respondidaEm == request.time')
    expect(update).toContain('request.time < resource.data.expiraEm')
    expect(update).not.toMatch(/logado|usuarioAutorizado/) // sem login
    expect(bloco).toContain('allow delete: if false')
    expect(/allow create:([\s\S]*?);/.exec(bloco)[1]).toContain('dados().expiraEm is timestamp')
  })
})
