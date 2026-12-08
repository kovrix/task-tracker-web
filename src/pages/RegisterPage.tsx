import { useState, type SubmitEvent } from 'react'
import { Link, Navigate } from 'react-router'
import { register } from '../api/endpoints'
import { useAuth } from '../auth/context'
import { ErrorBanner } from '../components/ErrorBanner'
import { Field } from '../components/Field'
import { useActionError } from '../hooks/useActionError'

export function RegisterPage() {
  const { status, login } = useAuth()
  const errors = useActionError('register')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)

  if (status === 'authenticated') return <Navigate to="/" replace />

  async function onSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    errors.clear()
    setSubmitting(true)
    try {
      await register(email, password)
      await login(email, password) // одразу входимо: окремий логін після реєстрації зайвий
    } catch (error) {
      errors.report(error)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="card">
      <h1>Реєстрація</h1>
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
          label="Пароль (8–128 символів)"
          type="password"
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          error={errors.view?.fields.password}
        />
        <ErrorBanner view={errors.view} remaining={errors.remaining} />
        <button type="submit" disabled={submitting || errors.locked}>
          {errors.locked ? `Зачекайте ${errors.remaining} с` : 'Створити акаунт'}
        </button>
      </form>
      <p className="muted">
        Уже є акаунт? <Link to="/login">Увійти</Link>
      </p>
    </main>
  )
}
