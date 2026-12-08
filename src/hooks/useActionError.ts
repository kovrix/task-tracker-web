import { useCallback, useState } from 'react'
import { describeError, type ErrorContext, type ErrorView } from '../errors/describeError'
import { useCountdown } from './useCountdown'

/** Помилка дії для форми чи сторінки: людське повідомлення, поля й відлік для 429. */
export function useActionError(context: ErrorContext = 'default') {
  const { remaining, start } = useCountdown()
  const [view, setView] = useState<ErrorView | null>(null)

  const report = useCallback(
    (error: unknown) => {
      const next = describeError(error, context)
      setView(next)
      if (next.retryAfter !== null) start(next.retryAfter)
    },
    [context, start],
  )
  const clear = useCallback(() => setView(null), [])

  /** true, поки триває відлік після 429: кнопку відправки варто вимкнути. */
  const locked = view?.retryAfter != null && remaining > 0

  return { view, remaining, locked, report, clear }
}
