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

## Próximos passos
Catálogo (produtos e serviços) > Novo orçamento + PDF > Hoje/Agenda com cronômetro > Painel > Configurações e notificações.
