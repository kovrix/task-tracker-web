import { useState, type SubmitEvent } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import { useAuth } from '../auth/context'
import { ErrorBanner } from '../components/ErrorBanner'
import { Field } from '../components/Field'
import { useActionError } from '../hooks/useActionError'

function redirectTarget(state: unknown): string {
  if (typeof state === 'object' && state !== null && 'from' in state) {
    const { from } = state
    if (typeof from === 'string' && from.startsWith('/')) return from
  }
  return '/'
}

export function LoginPage() {
  const { status, sessionExpired, login } = useAuth()
  const location = useLocation()
  const errors = useActionError('login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)

  // Після успішного входу status стає authenticated, і тут же йде перехід
  if (status === 'authenticated') return <Navigate to={redirectTarget(location.state)} replace />

  async function onSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    errors.clear()
    setSubmitting(true)
    try {
      await login(email, password)
    } catch (error) {
      errors.report(error)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="card">
      <h1>Вхід</h1>
      {sessionExpired && (
        <p className="banner banner-warn" role="status">
          Сесія завершилась. Увійдіть знову.
        </p>
      )}
      <form onSubmit={onSubmit} noValidate>
        <Field
          id="email"
          label="Email"
          type="email"
          autoComplete="username"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={errors.view?.fields.email}
        />
        <Field
          id="password"
          label="Пароль"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.view?.fields.password}
        />
        <ErrorBanner view={errors.view} remaining={errors.remaining} />
        <button type="submit" disabled={submitting || errors.locked}>
          {errors.locked ? `Зачекайте ${errors.remaining} с` : 'Увійти'}
        </button>
      </form>
      <p className="muted">
        Немає акаунта? <Link to="/register">Зареєструватися</Link>
      </p>
    </main>
  )
}
