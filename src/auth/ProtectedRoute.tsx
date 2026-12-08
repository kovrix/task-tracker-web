import { Navigate, Outlet, useLocation } from 'react-router'
import { useAuth } from './context'

/**
 * Зручність інтерфейсу, а не захист: справжній захист даних на сервері (401/403/404).
 * Тут лише не показуємо сторінку, яка однаково нічого б не отримала.
 */
export function ProtectedRoute() {
  const { status, retry } = useAuth()
  const location = useLocation()

  if (status === 'loading') return <p className="center muted">Завантаження…</p>

  if (status === 'unavailable') {
    return (
      <div className="center">
        <p>Не вдалося зв'язатися з сервером.</p>
        <button type="button" onClick={retry}>
          Спробувати ще раз
        </button>
      </div>
    )
  }

  if (status === 'anonymous') {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  return <Outlet />
}
