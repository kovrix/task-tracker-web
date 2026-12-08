import { createContext, useContext } from 'react'
import type { User } from '../api/types'

/**
 * loading: відновлюємо сесію через /users/me;
 * unavailable: сервер не відповів (токен лишається, можна повторити).
 */
export type AuthStatus = 'loading' | 'authenticated' | 'anonymous' | 'unavailable'

export interface AuthContextValue {
  status: AuthStatus
  user: User | null
  /** true, якщо нас викинуло на логін через 401 (токен спливув, користувача видалили). */
  sessionExpired: boolean
  login: (email: string, password: string) => Promise<void>
  logout: () => void
  retry: () => void
}

export const AuthContext = createContext<AuthContextValue | null>(null)

export function useAuth(): AuthContextValue {
  const value = useContext(AuthContext)
  if (value === null) throw new Error('useAuth викликано поза AuthProvider')
  return value
}
