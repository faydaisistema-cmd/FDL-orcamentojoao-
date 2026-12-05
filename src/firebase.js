import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from 'firebase/firestore'

const env = import.meta.env

// O Vite grava estas variáveis no build. Se faltarem na Vercel, o Firebase lança
// auth/invalid-api-key ao carregar e a tela fica em branco. Por isso conferimos antes
// e deixamos o main.jsx mostrar uma mensagem em vez de quebrar.
const VARIAVEIS = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_AUTH_DOMAIN',
  'VITE_FIREBASE_PROJECT_ID',
  'VITE_FIREBASE_STORAGE_BUCKET',
  'VITE_FIREBASE_MESSAGING_SENDER_ID',
  'VITE_FIREBASE_APP_ID',
]
export const variaveisFaltando = VARIAVEIS.filter((nome) => !env[nome])
export const configurado = variaveisFaltando.length === 0

const app = configurado
  ? initializeApp({
      apiKey: env.VITE_FIREBASE_API_KEY,
      authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: env.VITE_FIREBASE_PROJECT_ID,
      storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
      appId: env.VITE_FIREBASE_APP_ID,
    })
  : null

// Sem configuração, auth e db ficam null; nada que os use é montado (ver main.jsx).
export const auth = app ? getAuth(app) : null
// Cache offline: o toque em Iniciar/Terminar funciona sem internet e sincroniza depois
export const db = app
  ? initializeFirestore(app, {
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
    })
  : null
