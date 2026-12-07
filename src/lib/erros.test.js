import { describe, it, expect } from 'vitest'
import { mensagemLogin } from './erros'

describe('mensagemLogin', () => {
  it('senha ou e-mail errados', () => {
    for (const code of ['auth/invalid-credential', 'auth/wrong-password', 'auth/user-not-found', 'auth/invalid-email']) {
      expect(mensagemLogin({ code })).toBe('E-mail ou senha incorretos.')
    }
  })

  it('mostra o motivo real de problemas de configuração', () => {
    expect(mensagemLogin({ code: 'auth/operation-not-allowed' })).toMatch(/Método de login/)
    expect(mensagemLogin({ code: 'auth/unauthorized-domain' })).toMatch(/Domínios autorizados/)
    expect(mensagemLogin({ code: 'auth/invalid-api-key' })).toMatch(/chave do Firebase/)
  })

  it('falta de internet, excesso de tentativas e conta desativada', () => {
    expect(mensagemLogin({ code: 'auth/network-request-failed' })).toMatch(/internet/)
    expect(mensagemLogin({ code: 'auth/too-many-requests' })).toMatch(/Muitas tentativas/)
    expect(mensagemLogin({ code: 'auth/user-disabled' })).toMatch(/desativada/)
  })

  it('código desconhecido aparece na mensagem para facilitar o suporte', () => {
    expect(mensagemLogin({ code: 'auth/algo-novo' })).toBe('Não foi possível entrar (código: auth/algo-novo).')
  })

  it('erro sem código não quebra', () => {
    expect(mensagemLogin(new Error('x'))).toBe('Não foi possível entrar.')
    expect(mensagemLogin(undefined)).toBe('Não foi possível entrar.')
  })
})

import { mensagemDados } from './erros'

describe('mensagemDados', () => {
  it('permissão negada aponta as regras do Firestore', () => {
    expect(mensagemDados({ code: 'permission-denied' })).toMatch(/firestore\.rules/)
  })
  it('sem conexão avisa que fica salvo no aparelho', () => {
    expect(mensagemDados({ code: 'unavailable' })).toMatch(/aparelho/)
  })
  it('banco não criado', () => {
    expect(mensagemDados({ code: 'failed-precondition' })).toMatch(/ainda não foi criado/)
  })
  it('código desconhecido aparece na mensagem; sem código não quebra', () => {
    expect(mensagemDados({ code: 'x' })).toMatch(/código: x/)
    expect(mensagemDados(undefined)).toBe('Não foi possível concluir. Tente de novo.')
  })
})
