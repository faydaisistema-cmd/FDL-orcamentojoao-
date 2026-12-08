// A fonte padrão do PDF (Helvetica) só tem as letras do alfabeto latino ocidental (WinAnsi).
// O que estiver fora disso (emoji, letras de outros alfabetos) sairia como lixo no papel.
// Aqui mantemos o que a fonte desenha, tiramos o acento de letras que ela não tem
// (Ł vira L) e descartamos o resto.

const EXTRAS = new Set('–—‘’‚“”„•…€™‰‹›ˆ˜ŠšŽžŒœŸƒ†‡'.split(''))
const SUBSTITUTOS = { 'Ł': 'L', 'ł': 'l', 'Đ': 'D', 'đ': 'd', 'Ħ': 'H', 'ħ': 'h', 'ı': 'i', 'Ø': 'Ø' }

const desenhavel = (c) => {
  const n = c.codePointAt(0)
  return c === '\n' || (n >= 0x20 && n <= 0x7e) || (n >= 0xa0 && n <= 0xff) || EXTRAS.has(c)
}

export function textoPdf(texto) {
  const original = String(texto ?? '').normalize('NFC')
  let saida = ''
  for (const c of original) {
    if (desenhavel(c)) { saida += c; continue }
    if (SUBSTITUTOS[c]) { saida += SUBSTITUTOS[c]; continue }
    // letra acentuada que a fonte não tem (ă, ş, ń...): usa a letra sem o acento
    const base = c.normalize('NFD').replace(/[̀-ͯ]/g, '')
    if (base !== c && [...base].every(desenhavel)) saida += base
    // senão (emoji, símbolos, outros alfabetos): descarta
  }
  return saida
    .replace(/ /g, ' ')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/ ?\n ?/g, '\n')
    .trim()
}
