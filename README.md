# FDL-orcamentojoao

App web (PWA) de orçamentos para serviços de estética automotiva. React + Vite + Firebase (Auth e Firestore), hospedado na Vercel.

## Rodar no computador
1. `npm install`
2. Copie `.env.example` para `.env` e preencha com os dados do app web em Firebase Console > Configurações do projeto.
3. `npm run dev`
4. `npm test` roda os testes dos cálculos (orçamento, arredondamento e tempo trabalhado).

## Firebase
- Authentication: ative E-mail/senha, crie manualmente a conta do João e desative o cadastro público.
- Firestore: crie o banco e publique as regras de `firestore.rules` (Console > Regras, ou `firebase deploy --only firestore:rules`).
- Authentication > Configurações > Domínios autorizados: adicione o domínio da Vercel.

## Vercel
Importe este repositório e cadastre as 6 variáveis `VITE_FIREBASE_*` em Settings > Environment Variables.

## Dados (Firestore)
Tudo fica em `users/{uid}/...` e só a conta listada em `uidsPermitidos` (firestore.rules) acessa.
- `config/geral`: valor da hora, margem padrão e nome da empresa.
- `produtos`: preço da embalagem, rendimento e custo por uso. Subcoleção `historicoPrecos` guarda cada mudança de preço.
- `servicos`: tempo, margem própria (opcional) e a lista de produtos usados (`produtoId` + quantidade de usos).
Produtos e serviços não são apagados, só desativados (`ativo: false`), para os orçamentos antigos continuarem corretos.
O preço sugerido de um serviço é calculado na hora, com o preço atual dos produtos (`src/lib/catalogo.js`).

## Próximos passos
Novo orçamento + PDF > Hoje/Agenda com cronômetro > Painel > Notificações.
