/**
 * Сховище токена доступу.
 *
 * sessionStorage, а не localStorage: токен живе лише у вкладці, тож у двох вікнах можна
 * залогінитися різними користувачами (localStorage спільний на всі вкладки одного origin).
 * Це НЕ захист від XSS: будь-який скрипт на сторінці читає sessionStorage так само, як
 * localStorage. Надійніше було б httpOnly cookie, але це потребує змін на бекенді.
 */

const KEY = 'access_token'

function storage(): Storage | null {
  try {
    return typeof sessionStorage === 'undefined' ? null : sessionStorage
  } catch {
    return null // доступ до сховища заборонено (наприклад, режим приватності)
  }
}

// Кеш у пам'яті: працює і там, де сховища нема (тести в Node)
let token: string | null = storage()?.getItem(KEY) ?? null

export const tokenStore = {
  get(): string | null {
    return token
  },
  set(value: string): void {
    token = value
    storage()?.setItem(KEY, value)
  },
  clear(): void {
    token = null
    storage()?.removeItem(KEY)
  },
}
