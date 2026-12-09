import { describe, it, expect } from 'vitest'
import { gerarToken, tokenValido, primeiroNome, validarResposta, mediaNotas, resumoPesquisas, urlWhatsApp, mensagemPesquisa, linkPesquisa, origemDoLink, expirou, expiraEmMs, pesquisasVigentes, VALIDADE_DIAS } from './pesquisa'

describe('token', () => {
  it('32 caracteres hexadecimais, diferentes a cada vez', () => {
    const a = gerarToken(), b = gerarToken()
    expect(tokenValido(a)).toBe(true)
    expect(a).not.toBe(b)
  })
  it('rejeita o que não é um token', () => {
    for (const t of ['', 'abc', 'x'.repeat(32), null, 'A'.repeat(32)]) expect(tokenValido(t)).toBe(false)
  })
})

describe('validarResposta', () => {
  const ok = { notas: { qualidade: 5, pontualidade: 4, atendimento: 5 }, comentario: '  Ótimo!  ' }
  it('aceita e limpa o comentário', () => {
    const r = validarResposta(ok)
    expect(r.erros).toEqual({})
    expect(r.valor).toEqual({ notas: { qualidade: 5, pontualidade: 4, atendimento: 5 }, comentario: 'Ótimo!' })
  })
  it('exige as três notas, inteiras de 1 a 5', () => {
    expect(validarResposta({ notas: { qualidade: 5 } }).erros).toHaveProperty('pontualidade')
    for (const n of [0, 6, 3.5, '4', null]) expect(validarResposta({ notas: { ...ok.notas, qualidade: n } }).valor).toBeNull()
  })
  it('comentário é opcional, no máximo 500 letras', () => {
    expect(validarResposta({ notas: ok.notas }).valor.comentario).toBe('')
    expect(validarResposta({ ...ok, comentario: 'a'.repeat(501) }).erros.comentario).toBeTruthy()
  })
})

describe('médias e resumo', () => {
  it('média das três notas com uma casa', () => {
    expect(mediaNotas({ qualidade: 5, pontualidade: 4, atendimento: 4 })).toBe(4.3)
    expect(mediaNotas(null)).toBeNull()
  })
  const p = (id, n, extra = {}) => ({ id, clienteNome: id, notas: { qualidade: n, pontualidade: n, atendimento: n }, respondidaEm: 1000, comentario: '', ...extra })
  it('conta só as respondidas e calcula a taxa', () => {
    const r = resumoPesquisas([p('a', 5), p('b', 3), { id: 'c', clienteNome: 'c', respondidaEm: null }, { id: 'd', respondidaEm: null }])
    expect(r).toMatchObject({ enviadas: 4, respondidas: 2, taxa: 50, media: 4 })
    expect(r.porCriterio.qualidade).toBe(4)
  })
  it('comentários: os mais novos primeiro, só os preenchidos', () => {
    const r = resumoPesquisas([p('a', 5, { comentario: 'velho', respondidaEm: 1000 }), p('b', 4, { comentario: 'novo', respondidaEm: 2000 }), p('c', 5)])
    expect(r.comentarios.map((c) => c.texto)).toEqual(['novo', 'velho'])
  })
  it('sem nada não quebra', () => {
    expect(resumoPesquisas([])).toMatchObject({ enviadas: 0, respondidas: 0, taxa: null, media: null })
  })
})

describe('envio', () => {
  it('primeiro nome', () => {
    expect(primeiroNome('  José da Silva ')).toBe('José')
    expect(primeiroNome('')).toBe('cliente')
  })
  it('WhatsApp: telefone brasileiro vira 55 + DDD + número', () => {
    expect(urlWhatsApp('(47) 99999-0000', 'oi')).toBe('https://wa.me/5547999990000?text=oi')
    expect(urlWhatsApp('+55 47 3333-0000', 'oi')).toContain('wa.me/554733330000')
  })
  it('sem telefone válido abre o WhatsApp para escolher o contato', () => {
    expect(urlWhatsApp('', 'oi a b')).toBe('https://wa.me/?text=oi%20a%20b')
    expect(urlWhatsApp('123', 'x')).toBe('https://wa.me/?text=x')
  })
  it('mensagem leva o primeiro nome e o link', () => {
    const link = linkPesquisa('abc', 'https://app.vercel.app')
    expect(link).toBe('https://app.vercel.app/pesquisa/abc')
    expect(mensagemPesquisa({ nome: 'Maria Souza', empresa: 'Estética do João', link })).toMatch(/Maria.*https:\/\/app\.vercel\.app\/pesquisa\/abc/)
  })
  it('o endereço das Configurações vence o do aparelho', () => {
    expect(origemDoLink({ urlApp: 'https://oficial.app' }, 'https://preview.vercel.app')).toBe('https://oficial.app')
    expect(origemDoLink({}, 'https://preview.vercel.app')).toBe('https://preview.vercel.app')
    expect(origemDoLink(null, 'https://x.app')).toBe('https://x.app')
  })
})

describe('validade do link', () => {
  const agora = new Date(2026, 11, 8).getTime()
  it('vence depois de 30 dias', () => {
    expect(VALIDADE_DIAS).toBe(30)
    expect(expiraEmMs(agora) - agora).toBe(30 * 86400000)
  })
  it('expirou: só se passou da data e ainda não foi respondida', () => {
    expect(expirou({ expiraEm: agora - 1 }, agora)).toBe(true)
    expect(expirou({ expiraEm: agora + 1 }, agora)).toBe(false)
    expect(expirou({ expiraEm: agora - 1, respondidaEm: 5 }, agora)).toBe(false)
    expect(expirou({}, agora)).toBe(false) // pesquisa antiga, sem validade
  })
  it('link substituído não conta como enviado, resposta antiga continua contando', () => {
    const pesq = [{ id: 'velho', respondidaEm: null }, { id: 'atual', respondidaEm: null }, { id: 'respondida', respondidaEm: 5 }]
    const orcs = [{ pesquisaToken: 'atual' }, { pesquisaToken: 'respondida' }]
    expect(pesquisasVigentes(pesq, orcs).map((p) => p.id)).toEqual(['atual', 'respondida'])
  })
})
