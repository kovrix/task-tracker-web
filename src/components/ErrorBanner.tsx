import type { ErrorView } from '../errors/describeError'

interface Props {
  view: ErrorView | null
  /** Секунди, що лишилися до повтору (для 429). */
  remaining: number
}

export function ErrorBanner({ view, remaining }: Props) {
  if (view === null || view.message === null) return null

  let text = view.message
  if (view.retryAfter !== null) {
    text = remaining > 0 ? `${view.message} Спробуйте знову через ${remaining} с.` : 'Можна спробувати ще раз.'
  }

  return (
    <p className={remaining > 0 ? 'banner banner-warn' : 'banner'} role="alert">
      {text}
    </p>
  )
}
