import { useState } from 'react'

const CHAVE = 'tutorialVisto'

// localStorage pode falhar (aba privada, dados bloqueados). Nesse caso lembramos só
// durante esta visita (variável abaixo), para o tutorial não reaparecer em loop.
let vistoNestaVisita = false

export function tutorialJaVisto() {
  if (vistoNestaVisita) return true
  try {
    return localStorage.getItem(CHAVE) === '1'
  } catch {
    return false
  }
}

export function marcarTutorialVisto() {
  vistoNestaVisita = true
  try {
    localStorage.setItem(CHAVE, '1')
  } catch {
    /* sem armazenamento: ignora */
  }
}

const PASSOS = [
  {
    titulo: 'Para que serve este app',
    conteudo: (
      <>
        <p>
          O <b>Estética do João</b> calcula quanto custa de verdade cada serviço (produtos gastos
          mais o seu tempo), soma o lucro que você quer ter e monta o orçamento para o cliente.
        </p>
        <ul>
          <li>Chega de chutar preço: cada orçamento cobre os seus custos e deixa lucro.</li>
          <li>Orçamento rápido e com aparência profissional para mostrar ao cliente.</li>
          <li>Clientes, serviços e preços ficam guardados para consultar quando precisar.</li>
          <li>Agenda e cronômetro mostram quanto tempo cada serviço realmente levou.</li>
        </ul>
      </>
    ),
  },
  {
    titulo: 'Por que os dados importam',
    conteudo: (
      <>
        <p>
          O app é uma calculadora: ele só acerta se os números que você salvar estiverem certos.
        </p>
        <p>
          Se um produto ou o tempo de um serviço ficar de fora da conta, o orçamento sai barato
          demais, e quem paga a diferença é você.
        </p>
        <p>
          Quanto mais exatos forem os preços e os tempos, mais confiável é o preço final que o
          app sugere.
        </p>
      </>
    ),
  },
  {
    titulo: 'Os 4 dados para salvar primeiro',
    conteudo: (
      <>
        <ol>
          <li>
            <b>Valor da hora.</b> Quanto vale 1 hora do seu trabalho. Pense no que você precisa
            ganhar por hora, contando também as despesas do dia a dia.
          </li>
          <li>
            <b>Produtos.</b> O preço da embalagem e quanto ela rende. Ex.: um shampoo de
            R$&nbsp;48 que rende 20 lavagens custa R$&nbsp;2,40 por lavagem.
          </li>
          <li>
            <b>Serviços.</b> Para cada serviço, o tempo que leva e os produtos que gasta. Ex.:
            lavagem completa, 90 minutos, 1 dose de shampoo.
          </li>
          <li>
            <b>Margem.</b> Quanto você soma em cima do custo para ter lucro. Ex.: custo de
            R$&nbsp;48 com margem de 40% vira R$&nbsp;67,20.
          </li>
        </ol>
        <p className="dica">
          Dica: separe as notas de compra dos produtos e anote o tempo médio de cada serviço.
          Com isso em mãos, o cadastro é rápido.
        </p>
      </>
    ),
  },
  {
    titulo: 'Como manter tudo certo',
    conteudo: (
      <ul>
        <li>Mudou o preço de um produto? Atualize no catálogo. O app vai guardar o histórico.</li>
        <li>
          Produtos e serviços não são apagados, só desativados. Assim os orçamentos antigos
          continuam corretos.
        </li>
        <li>Revise os valores uma vez por mês, principalmente o valor da hora.</li>
        <li>Só você entra no app, com e-mail e senha. Guarde a senha e não compartilhe.</li>
      </ul>
    ),
  },
  {
    titulo: 'O que já está pronto',
    conteudo: (
      <>
        <p>
          Já dá para usar <b>Mais &gt; Configurações</b> (valor da hora e margem) e{' '}
          <b>Mais &gt; Catálogo</b> (produtos e serviços, com o preço sugerido de cada um).
        </p>
        <p>As outras telas estão sendo liberadas aos poucos, nesta ordem:</p>
        <ol>
          <li>Novo orçamento, com PDF</li>
          <li>Hoje e Agenda, com cronômetro</li>
          <li>Painel com indicadores</li>
          <li>Notificações</li>
        </ol>
        <p>Comece pela tela Hoje: ela mostra o que falta para o app ficar pronto.</p>
      </>
    ),
  },
]

// embutido = aparece dentro do app (menu Mais), sem o título grande e sem centralizar na tela
export default function Tutorial({
  aoTerminar,
  rotuloFinal = 'Entendi, ir para o login',
  rotuloPular = 'Pular e ir para o login',
  embutido = false,
}) {
  const [i, setI] = useState(0)
  const passo = PASSOS[i]
  const ultimo = i === PASSOS.length - 1

  return (
    <div className={embutido ? 'tut-emb' : 'login'}>
      {!embutido && <h1 className="lg">Estética do João</h1>}
      <section className="k tut" aria-labelledby="tut-titulo">
        <span className="m">Passo {i + 1} de {PASSOS.length}</span>
        <h2 id="tut-titulo" className="tut-t">{passo.titulo}</h2>
        <div className="tut-c">{passo.conteudo}</div>

        <div className="pontos" aria-hidden="true">
          {PASSOS.map((_, n) => <span key={n} className={n === i ? 'on' : ''} />)}
        </div>

        <div className="linha-botoes">
          {i > 0 && (
            <button type="button" className="b g2" onClick={() => setI(i - 1)}>Voltar</button>
          )}
          {ultimo ? (
            <button type="button" className="b" onClick={aoTerminar}>{rotuloFinal}</button>
          ) : (
            <button type="button" className="b" onClick={() => setI(i + 1)}>Próximo</button>
          )}
        </div>
        {!ultimo && (
          <button type="button" className="b g2" onClick={aoTerminar}>{rotuloPular}</button>
        )}
      </section>
    </div>
  )
}
