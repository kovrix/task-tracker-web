import { describe, expect, it } from 'vitest'
import { ApiError } from '../api/client'
import { describeError } from './describeError'

describe('describeError', () => {
  it('401 на логіні: хибний пароль, а деінде завершена сесія', () => {
    const error = new ApiError(401, 'Invalid credentials')

    expect(describeError(error, 'login').message).toBe('Невірний email або пароль.')
    expect(describeError(error).message).toBe('Сесія завершилась. Увійдіть знову.')
  })

  it('409 при реєстрації стає помилкою поля email', () => {
    const view = describeError(new ApiError(409, 'Email already registered'), 'register')

    expect(view.fields.email).toContain('уже зареєстровано')
    expect(view.message).toBeNull()
  })

  it('422 розкладається по полях людською мовою', () => {
    const error = new ApiError(422, [
      { type: 'too_short', loc: ['body', 'password'], msg: 'x', ctx: { min_length: 8 } },
      { type: 'value_error', loc: ['body', 'email'], msg: 'x' },
    ])

    const view = describeError(error, 'register')

    expect(view.fields).toEqual({
      password: 'Мінімум 8 символів',
      email: 'Некоректна адреса email',
    })
  })

  it('форма логіну називає email полем username: показуємо під email', () => {
    const error = new ApiError(422, [{ type: 'missing', loc: ['body', 'username'], msg: 'x' }])

    expect(describeError(error, 'login').fields).toEqual({ email: "Обов'язкове поле" })
  })

  it('429 віддає retryAfter для відліку', () => {
    const view = describeError(new ApiError(429, 'Too many requests', 42))

    expect(view.retryAfter).toBe(42)
    expect(view.message).toContain('Забагато')
  })

  it('мережева помилка і 5xx мають свої повідомлення', () => {
    expect(describeError(new ApiError(0)).message).toContain("зв'язку")
    expect(describeError(new ApiError(503)).message).toContain('сервері')
  })
})
