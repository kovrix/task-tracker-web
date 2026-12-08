import { tokenStore } from './token'
import type { FieldError } from './types'

export const API_URL: string = import.meta.env.VITE_API_URL ?? 'http://127.0.0.1:8000'

export type ErrorDetail = string | FieldError[] | null

/** Помилка API. status 0 означає, що відповіді не було зовсім (мережа, CORS, сервер вимкнений). */
export class ApiError extends Error {
  readonly status: number
  readonly detail: ErrorDetail
  /** Через скільки секунд повторити (заголовок Retry-After, лише для 429). */
  readonly retryAfter: number | null

  constructor(status: number, detail: ErrorDetail = null, retryAfter: number | null = null) {
    super(typeof detail === 'string' ? detail : `HTTP ${status}`)
    this.name = 'ApiError'
    this.status = status
    this.detail = detail
    this.retryAfter = retryAfter
  }
}

type UnauthorizedHandler = () => void

let onUnauthorized: UnauthorizedHandler | null = null

/** Хто слухає «токен більше не дійсний»: AuthProvider стирає токен і перекидає на логін. */
export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  onUnauthorized = handler
}

export interface RequestOptions {
  method?: string
  /** JSON-об'єкт або URLSearchParams (форма, як вимагає /auth/token). */
  body?: unknown
  /**
   * false для логіну й реєстрації: токена ще нема, а 401 там означає «хибний пароль», а не
   * «сесія завершилась», тому обробник 401 не викликається.
   */
  auth?: boolean
}

function isFieldError(value: unknown): value is FieldError {
  if (typeof value !== 'object' || value === null) return false
  const item = value as Record<string, unknown>
  return typeof item.type === 'string' && Array.isArray(item.loc) && typeof item.msg === 'string'
}

function extractDetail(body: unknown): ErrorDetail {
  if (typeof body !== 'object' || body === null || !('detail' in body)) return null
  const { detail } = body
  if (typeof detail === 'string') return detail
  if (Array.isArray(detail)) return detail.filter(isFieldError)
  return null
}

function parseRetryAfter(header: string | null): number | null {
  if (header === null) return null
  const seconds = Number(header)
  return Number.isFinite(seconds) && seconds > 0 ? Math.ceil(seconds) : null
}

async function toApiError(response: Response): Promise<ApiError> {
  const retryAfter = parseRetryAfter(response.headers.get('Retry-After'))
  let detail: ErrorDetail = null
  try {
    detail = extractDetail(await response.json())
  } catch {
    // Тіло не JSON (наприклад, 502 від проксі): лишається лише статус
  }
  return new ApiError(response.status, detail, retryAfter)
}

export async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, auth = true } = options

  const headers = new Headers({ Accept: 'application/json' })
  let payload: BodyInit | undefined
  if (body instanceof URLSearchParams) {
    payload = body // Content-Type: application/x-www-form-urlencoded виставить сам fetch
  } else if (body !== undefined) {
    headers.set('Content-Type', 'application/json')
    payload = JSON.stringify(body)
  }

  const token = auth ? tokenStore.get() : null
  if (token !== null) headers.set('Authorization', `Bearer ${token}`)

  let response: Response
  try {
    response = await fetch(`${API_URL}${path}`, { method, headers, body: payload })
  } catch {
    throw new ApiError(0)
  }

  if (response.ok) {
    if (response.status === 204) return undefined as T
    return (await response.json()) as T
  }

  const error = await toApiError(response)
  // Лише для запитів, що несли токен: 401 на них означає, що токен більше не дійсний
  if (error.status === 401 && token !== null) onUnauthorized?.()
  throw error
}
