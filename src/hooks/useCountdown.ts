import { useCallback, useEffect, useState } from 'react'

/**
 * Відлік до моменту повтору (для 429). start(секунди) запускає його, remaining спадає до 0.
 *
 * Час читається лише в колбеках і таймері, а не під час рендеру, тож рендер лишається чистим.
 */
export function useCountdown(): { remaining: number; start: (seconds: number) => void } {
  const [deadline, setDeadline] = useState<number | null>(null)
  const [now, setNow] = useState(0)

  const start = useCallback((seconds: number) => {
    const current = Date.now()
    setNow(current)
    setDeadline(current + seconds * 1000)
  }, [])

  useEffect(() => {
    if (deadline === null) return
    const id = setInterval(() => {
      const current = Date.now()
      setNow(current)
      if (current >= deadline) clearInterval(id)
    }, 250)
    return () => clearInterval(id)
  }, [deadline])

  const remaining = deadline === null ? 0 : Math.max(0, Math.ceil((deadline - now) / 1000))
  return { remaining, start }
}
