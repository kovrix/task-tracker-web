import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ApiError, request, setUnauthorizedHandler } from './client'
import { tokenStore } from './token'

/** Підміняє fetch відповіддю з потрібним статусом, тілом і заголовками. */
function mockFetch(status: number, body?: unknown, headers: Record<string, string> = {}) {
  const response = new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers,
  })
  const fetchMock = vi.fn().mockResolvedValue(response)
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

async function catchError(promise: Promise<unknown>): Promise<ApiError> {
  try {
    await promise
  } catch (error) {
    if (error instanceof ApiError) return error
    throw error
  }
  throw new Error('очікувалась ApiError, а запит вдався')
}

beforeEach(() => {
  tokenStore.clear()
  setUnauthorizedHandler(null)
})

afterEach(() => {
  setUnauthorizedHandler(null)
})

describe('request: заголовок Authorization', () => {
  it('додає Bearer-токен, якщо він є', async () => {
    tokenStore.set('abc123')
    const fetchMock = mockFetch(200, { ok: true })

    await request('/users/me')

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect((init.headers as Headers).get('Authorization')).toBe('Bearer abc123')
  })

  it('не надсилає токен, коли auth: false (логін, реєстрація)', async () => {
    tokenStore.set('abc123')
    const fetchMock = mockFetch(200, { ok: true })

    await request('/auth/token', { method: 'POST', auth: false })

    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit]
    expect((init.headers as Headers).has('Authorization')).toBe(false)
  })
})

describe('request: 401', () => {
  it('повідомляє обробник і кидає ApiError, якщо запит ніс токен', async () => {
    tokenStore.set('expired')
    const onUnauthorized = vi.fn()
    setUnauthorizedHandler(onUnauthorized)
    mockFetch(401, { detail: 'Invalid credentials' })

    const error = await catchError(request('/tasks'))

    expect(error.status).toBe(401)
    expect(error.detail).toBe('Invalid credentials')
    expect(onUnauthorized).toHaveBeenCalledOnce()
  })

  it('не вважає 401 завершенням сесії на логіні (хибний пароль)', async () => {
    const onUnauthorized = vi.fn()
    setUnauthorizedHandler(onUnauthorized)
    mockFetch(401, { detail: 'Invalid credentials' })

    const error = await catchError(request('/auth/token', { method: 'POST', auth: false }))

    expect(error.status).toBe(401)
    expect(onUnauthorized).not.toHaveBeenCalled()
  })
})

describe('request: 429', () => {
  it('зберігає Retry-After у retryAfter', async () => {
    mockFetch(429, { detail: 'Too many requests' }, { 'Retry-After': '42' })

    const error = await catchError(request('/auth/token', { method: 'POST', auth: false }))

    expect(error.status).toBe(429)
    expect(error.retryAfter).toBe(42)
  })

  it('має retryAfter null, якщо заголовка нема або він некоректний', async () => {
    mockFetch(429, { detail: 'Too many requests' }, { 'Retry-After': 'soon' })

    const error = await catchError(request('/tasks'))

    expect(error.retryAfter).toBeNull()
  })
})

describe('request: інші відповіді', () => {
  it('розбирає 422 у список помилок по полях', async () => {
    const fieldErrors = [
      { type: 'too_short', loc: ['body', 'password'], msg: 'short', ctx: { min_length: 8 } },
    ]
    mockFetch(422, { detail: fieldErrors })

    const error = await catchError(request('/users', { method: 'POST', auth: false }))

    expect(error.status).toBe(422)
    expect(error.detail).toEqual(fieldErrors)
  })

  it('кидає ApiError зі статусом 0, коли відповіді нема (мережа, CORS)', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))

    const error = await catchError(request('/tasks'))

    expect(error.status).toBe(0)
  })

  it('повертає undefined на 204 (видалення)', async () => {
    mockFetch(204)

    await expect(request<void>('/tasks/1', { method: 'DELETE' })).resolves.toBeUndefined()
  })

  it('переживає відповідь помилки, що не є JSON (наприклад, 502 від проксі)', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(new Response('<html>Bad gateway</html>', { status: 502 })),
    )

    const error = await catchError(request('/tasks'))

    expect(error.status).toBe(502)
    expect(error.detail).toBeNull()
  })
})
