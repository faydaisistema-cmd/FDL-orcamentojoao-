// Traduz o código de erro do Firebase Auth para uma mensagem que o João entenda.
// Antes, qualquer erro virava "E-mail ou senha incorretos", escondendo problemas de
// configuração (login desativado no Firebase, domínio não autorizado, sem internet...).
export function mensagemLogin(erro) {
  const codigo = erro?.code || ''
  switch (codigo) {
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
    case 'auth/invalid-email':
      return 'E-mail ou senha incorretos.'
    case 'auth/too-many-requests':
      return 'Muitas tentativas. Aguarde alguns minutos e tente de novo.'
    case 'auth/network-request-failed':
      return 'Sem conexão com a internet. Verifique e tente de novo.'
    case 'auth/user-disabled':
      return 'Esta conta está desativada.'
    case 'auth/operation-not-allowed':
      return 'O login por e-mail e senha não está ativado no Firebase (Authentication > Método de login).'
    case 'auth/unauthorized-domain':
      return 'Este endereço do site não está autorizado no Firebase (Authentication > Configurações > Domínios autorizados).'
    case 'auth/api-key-not-valid.-please-pass-a-valid-api-key.':
    case 'auth/invalid-api-key':
      return 'A chave do Firebase configurada na Vercel está incorreta.'
    default:
      return `Não foi possível entrar${codigo ? ` (código: ${codigo})` : ''}.`
  }
}

// Erros ao ler ou gravar no Firestore
export function mensagemDados(erro) {
  switch (erro?.code) {
    case 'permission-denied':
      return 'Sem permissão para acessar os dados. Confira se você entrou com a conta do João e se as regras do Firestore (arquivo firestore.rules) foram publicadas no Firebase.'
    case 'unavailable':
      return 'Sem conexão com o servidor. O que você salvar fica no aparelho e envia quando a internet voltar.'
    case 'failed-precondition':
      return 'O banco de dados do Firestore ainda não foi criado neste projeto do Firebase.'
    case 'unauthenticated':
      return 'Sua sessão expirou. Saia e entre de novo.'
    default:
      return `Não foi possível concluir${erro?.code ? ` (código: ${erro.code})` : ''}. Tente de novo.`
  }
}
