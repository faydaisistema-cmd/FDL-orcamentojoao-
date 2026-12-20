import { jsPDF } from 'jspdf'
import { brl, paraMs } from './calculo'
import { dataBR, nomeArquivoPdf, numeroFmt, validadeAte } from './orcamento'
import { textoPdf as limpo } from './textoPdf'

// PDF do orçamento para o cliente: só o que ele precisa ver (sem custo nem lucro).
// Usa a fonte padrão do PDF (Helvetica), que cobre acentos do português.
// Este arquivo é carregado sob demanda (import()) para não pesar na abertura do app.

const GRAFITE = [13, 13, 15] // preto da marca
const VERMELHO = [212, 22, 28]
const VIVO = [255, 65, 71] // vermelho legível sobre o preto
const SUAVE = [85, 89, 95]
const LINHA = [207, 210, 214]
const CLARO = [238, 239, 241]

const L = 16 // margem esquerda (mm)
const R = 194 // borda direita do conteúdo
const FIM = 272 // até onde o conteúdo vai antes de quebrar a página
const COL = { qtd: 128, unit: 160, total: R - 3 } // bordas direitas das colunas
const LARGURA_NOME = 100

const dinheiro = (v) => brl(v).replace(/ /g, ' ')

// Busca o logo (public/logo.jpg) e devolve como data URL para o jsPDF. Se falhar, o PDF sai sem logo.
export async function carregarLogo() {
  try {
    const resp = await fetch('/logo.jpg')
    if (!resp.ok) return null
    const blob = await resp.blob()
    return await new Promise((ok, erro) => {
      const leitor = new FileReader()
      leitor.onload = () => ok(leitor.result)
      leitor.onerror = erro
      leitor.readAsDataURL(blob)
    })
  } catch {
    return null
  }
}

export function gerarPdf(orc, { empresa, logo } = {}) {
  const nomeEmpresa = limpo(empresa || orc.empresa) || 'Estética do João'
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const criadoMs = paraMs(orc.criadoEm) ?? Date.now()
  const validade = validadeAte(criadoMs, orc.validadeDias ?? 7)
  const numero = numeroFmt(orc.numero)

  doc.setProperties({ title: `Orçamento ${numero} - ${limpo(orc.cliente?.nome)}`, author: nomeEmpresa })

  // ----- Cabeçalho -----
  doc.setFillColor(...GRAFITE).rect(0, 0, 210, 36, 'F')
  doc.setFillColor(...VERMELHO).rect(0, 36, 210, 2, 'F')
  doc.setTextColor(255, 255, 255).setFont('helvetica', 'bold')
  // Logo à esquerda (quadrado de 30 mm); o nome da empresa começa depois dele
  let xNome = L
  let larguraNome = 100
  if (logo) {
    try {
      doc.addImage(logo, 'JPEG', L, 3, 30, 30)
      doc.setDrawColor(255, 255, 255).setLineWidth(0.3).rect(L, 3, 30, 30, 'S')
      xNome = L + 35
      larguraNome = 90
    } catch { /* sem logo, segue só com o nome */ }
  }
  // Nome da empresa: encolhe a letra até caber; só corta (com ...) se ainda assim não couber
  let tamanhoNome = 21
  doc.setFontSize(tamanhoNome)
  while (doc.getTextWidth(nomeEmpresa) > larguraNome && tamanhoNome > 13) doc.setFontSize((tamanhoNome -= 1))
  let nomeNoPdf = nomeEmpresa
  while (doc.getTextWidth(nomeNoPdf) > larguraNome && nomeNoPdf.length > 1) nomeNoPdf = nomeNoPdf.slice(0, -1)
  if (nomeNoPdf !== nomeEmpresa) nomeNoPdf = `${nomeNoPdf.trimEnd()}...`
  doc.text(nomeNoPdf, xNome, 21)
  doc.setFontSize(14).text(`Orçamento nº ${numero}`, R, 17, { align: 'right' })
  doc.setFont('helvetica', 'normal').setFontSize(9.5).setTextColor(190, 194, 200)
  doc.text(`Emitido em ${dataBR(criadoMs)}`, R, 24, { align: 'right' })

  // ----- Cliente e validade -----
  let y = 50
  doc.setTextColor(...SUAVE).setFontSize(9).text('Cliente', L, y)
  doc.text('Válido até', R, y, { align: 'right' })
  doc.setTextColor(...GRAFITE).setFont('helvetica', 'bold').setFontSize(13)
  doc.text(doc.splitTextToSize(limpo(orc.cliente?.nome), 110)[0], L, y + 6.5)
  doc.text(dataBR(validade), R, y + 6.5, { align: 'right' })
  if (orc.cliente?.telefone) {
    doc.setFont('helvetica', 'normal').setFontSize(10).setTextColor(...SUAVE)
    doc.text(limpo(orc.cliente.telefone), L, y + 12.5)
  }
  y += 24

  // ----- Tabela -----
  const cabecalhoTabela = () => {
    doc.setFillColor(...CLARO).roundedRect(L, y, R - L, 9, 1.5, 1.5, 'F')
    doc.setFont('helvetica', 'bold').setFontSize(9.5).setTextColor(...GRAFITE)
    doc.text('Serviço', L + 3, y + 6)
    doc.text('Qtd', COL.qtd, y + 6, { align: 'right' })
    doc.text('Valor unitário', COL.unit, y + 6, { align: 'right' })
    doc.text('Total', COL.total, y + 6, { align: 'right' })
    y += 12
  }
  const novaPagina = () => {
    doc.addPage()
    y = 20
  }

  cabecalhoTabela()
  doc.setFont('helvetica', 'normal').setFontSize(10.5)
  for (const item of orc.itens ?? []) {
    const linhas = doc.splitTextToSize(limpo(item.nome), LARGURA_NOME)
    const alturaLinha = Math.max(9, linhas.length * 5 + 4)
    if (y + alturaLinha > FIM) {
      novaPagina()
      cabecalhoTabela()
    }
    doc.setFont('helvetica', 'normal').setFontSize(10.5).setTextColor(...GRAFITE)
    doc.text(linhas, L + 3, y + 4.5)
    doc.text(String(item.quantidade), COL.qtd, y + 4.5, { align: 'right' })
    doc.text(dinheiro(item.precoUnitario), COL.unit, y + 4.5, { align: 'right' })
    doc.setFont('helvetica', 'bold').text(dinheiro(item.preco), COL.total, y + 4.5, { align: 'right' })
    y += alturaLinha
    doc.setDrawColor(...LINHA).setLineWidth(0.2).line(L, y - 1.5, R, y - 1.5)
  }

  // ----- Totais -----
  const t = orc.totais ?? {}
  if (y + 36 > FIM) novaPagina()
  y += 5
  const xRotulo = R - 76
  doc.setFont('helvetica', 'normal').setFontSize(10.5).setTextColor(...SUAVE)
  doc.text('Subtotal', xRotulo, y)
  doc.setTextColor(...GRAFITE).text(dinheiro(t.subtotal ?? t.total ?? 0), COL.total, y, { align: 'right' })
  y += 6.5
  if (t.desconto > 0) {
    doc.setTextColor(...SUAVE).text('Desconto', xRotulo, y)
    doc.setTextColor(...GRAFITE).text(`- ${dinheiro(t.desconto)}`, COL.total, y, { align: 'right' })
    y += 6.5
  }
  y += 1.5
  doc.setFillColor(...GRAFITE).roundedRect(xRotulo - 4, y - 1, R - xRotulo + 4, 13, 2, 2, 'F')
  doc.setFont('helvetica', 'bold').setFontSize(11).setTextColor(255, 255, 255).text('Total', xRotulo, y + 7.5)
  doc.setFontSize(15).setTextColor(...VIVO).text(dinheiro(t.total ?? 0), COL.total, y + 8, { align: 'right' })
  y += 22

  // ----- Observações -----
  const observacoes = limpo(orc.observacoes)
  if (observacoes) {
    const linhas = doc.splitTextToSize(observacoes, R - L)
    if (y + 12 > FIM) novaPagina()
    doc.setFont('helvetica', 'bold').setFontSize(9).setTextColor(...SUAVE).text('Observações', L, y)
    y += 5.5
    doc.setFont('helvetica', 'normal').setFontSize(10).setTextColor(...GRAFITE)
    for (const linha of linhas) {
      if (y > FIM) novaPagina()
      doc.text(linha, L, y)
      y += 5
    }
  }

  // ----- Rodapé de todas as páginas -----
  const paginas = doc.getNumberOfPages()
  for (let i = 1; i <= paginas; i++) {
    doc.setPage(i)
    doc.setFont('helvetica', 'normal').setFontSize(8.5).setTextColor(...SUAVE)
    doc.text(`Orçamento nº ${numero}  -  válido até ${dataBR(validade)}`, L, 288)
    doc.text(`Página ${i} de ${paginas}`, R, 288, { align: 'right' })
  }

  return {
    blob: new Blob([doc.output('arraybuffer')], { type: 'application/pdf' }),
    nome: nomeArquivoPdf(orc),
  }
}
