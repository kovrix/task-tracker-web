import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { getMe, login as apiLogin } from '../api/endpoints'
import { ApiError, setUnauthorizedHandler } from '../api/client'
import { tokenStore } from '../api/token'
import type { User } from '../api/types'
import { AuthContext, type AuthContextValue, type AuthStatus } from './context'

export function AuthProvider({ children }: { children: ReactNode }) {
  // Є токен із попереднього візиту: спершу перевіряємо його на сервері
  const [status, setStatus] = useState<AuthStatus>(() =>
    tokenStore.get() === null ? 'anonymous' : 'loading',
  )
  const [user, setUser] = useState<User | null>(null)
  const [sessionExpired, setSessionExpired] = useState(false)
  const [attempt, setAttempt] = useState(0)

  // 401 під час роботи: токен стираємо, користувача перекидає ProtectedRoute
  useEffect(() => {
    setUnauthorizedHandler(() => {
      tokenStore.clear()
      setUser(null)
      setStatus('anonymous')
      setSessionExpired(true)
    })
    return () => setUnauthorizedHandler(null)
  }, [])

  // Відновлення сесії при завантаженні (і при «Спробувати ще раз»)
  useEffect(() => {
    if (tokenStore.get() === null) return
    let cancelled = false
    getMe()
      .then((me) => {
        if (cancelled) return
        setUser(me)
        setStatus('authenticated')
      })
      .catch((error: unknown) => {
        if (cancelled) return
        // 401: обробник уже перевів у anonymous. Інше (мережа, 5xx): токен не чіпаємо
        if (!(error instanceof ApiError && error.status === 401)) setStatus('unavailable')
      })
    return () => {
      cancelled = true
    }
  }, [attempt])

  const login = useCallback(async (email: string, password: string) => {
    const { access_token } = await apiLogin(email, password)
    tokenStore.set(access_token)
    try {
      const me = await getMe()
      setUser(me)
      setSessionExpired(false)
      setStatus('authenticated')
    } catch (error) {
      tokenStore.clear()
      throw error
    }
  }, [])

  const logout = useCallback(() => {
    // Токен без стану: сервер його не відкликає, він просто перестає лежати в браузері
    tokenStore.clear()
    setUser(null)
    setSessionExpired(false)
    setStatus('anonymous')
  }, [])

  const retry = useCallback(() => {
    setStatus('loading')
    setAttempt((n) => n + 1)
  }, [])

  const value = useMemo<AuthContextValue>(
    () => ({ status, user, sessionExpired, login, logout, retry }),
    [status, user, sessionExpired, login, logout, retry],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
