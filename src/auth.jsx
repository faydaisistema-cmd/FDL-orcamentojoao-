import { createContext, useContext, useEffect, useState } from 'react'
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth'
import { auth } from './firebase'

const Ctx = createContext(null)
export const useAuth = () => useContext(Ctx)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(undefined) // undefined = carregando, null = deslogado
  useEffect(() => onAuthStateChanged(auth, setUser), [])
  const login = (email, senha) => signInWithEmailAndPassword(auth, email, senha)
  const logout = () => signOut(auth)
  return <Ctx.Provider value={{ user, login, logout }}>{children}</Ctx.Provider>
}
