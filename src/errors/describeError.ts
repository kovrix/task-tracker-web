import { ApiError } from '../api/client'
import type { FieldError } from '../api/types'

/** Те, що показуємо людині: загальне повідомлення, помилки по полях і час до повтору (429). */
export interface ErrorView {
  message: string | null
  /** Ключ: ім'я поля форми (email, password), значення: що сказати користувачеві. */
  fields: Record<string, string>
  /** Секунди до повтору. Не null лише для 429. */
  retryAfter: number | null
}

/** Де сталася помилка: 401 на логіні означає хибний пароль, а деінде завершену сесію. */
export type ErrorContext = 'login' | 'register' | 'default'

const GENERIC = 'Щось пішло не так. Спробуйте ще раз.'

function view(partial: Partial<ErrorView>): ErrorView {
  return { message: null, fields: {}, retryAfter: null, ...partial }
}

function fieldName(error: FieldError, context: ErrorContext): string | null {
  // loc виглядає як ["body", "email"]: поле це останній елемент-рядок
  const last = error.loc[error.loc.length - 1]
  if (typeof last !== 'string' || last === 'body') return null
  // Форма логіну OAuth2 називає email полем username
  return context === 'login' && last === 'username' ? 'email' : last
}

function fieldMessage(error: FieldError, field: string): string {
  const { min_length: min, max_length: max } = error.ctx ?? {}
  switch (error.type) {
    case 'missing':
      return "Обов'язкове поле"
    case 'too_short':
    case 'string_too_short':
      return typeof min === 'number' ? `Мінімум ${min} символів` : 'Занадто коротке значення'
    case 'too_long':
    case 'string_too_long':
      return typeof max === 'number' ? `Максимум ${max} символів` : 'Занадто довге значення'
    default:
      return field === 'email' ? 'Некоректна адреса email' : 'Некоректне значення'
  }
}

function validationView(error: ApiError, context: ErrorContext): ErrorView {
  const fields: Record<string, string> = {}
  if (Array.isArray(error.detail)) {
    for (const item of error.detail) {
      const field = fieldName(item, context)
      if (field !== null && !(field in fields)) fields[field] = fieldMessage(item, field)
    }
  }
  // Помилку без прив'язки до поля теж не губимо
  return Object.keys(fields).length > 0
    ? view({ fields })
    : view({ message: 'Перевірте введені дані.' })
}

export function describeError(error: unknown, context: ErrorContext = 'default'): ErrorView {
  if (!(error instanceof ApiError)) return view({ message: GENERIC })

  switch (error.status) {
    case 0:
      return view({ message: "Немає зв'язку з сервером. Перевірте з'єднання й спробуйте ще раз." })
    case 401:
      return view({
        message:
          context === 'login' ? 'Невірний email або пароль.' : 'Сесія завершилась. Увійдіть знову.',
      })
    case 403:
      return view({ message: 'Недостатньо прав для цієї дії.' })
    case 404:
      return view({ message: 'Не знайдено: можливо, це вже видалено.' })
    case 409:
      return context === 'register'
        ? view({ fields: { email: 'Цей email уже зареєстровано. Спробуйте увійти.' } })
        : view({ message: 'Конфлікт даних. Оновіть сторінку й спробуйте ще раз.' })
    case 422:
      return validationView(error, context)
    case 429:
      return view({ message: 'Забагато спроб.', retryAfter: error.retryAfter ?? 60 })
    default:
      return view({
        message:
          error.status >= 500 ? 'Помилка на сервері. Спробуйте пізніше.' : `${GENERIC} (код ${error.status})`,
      })
  }
}
