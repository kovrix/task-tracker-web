/** Типи відповідей API (поля як у бекенді, snake_case). */

export type Role = 'user' | 'admin'

export interface User {
  id: number
  email: string
  is_active: boolean
  role: Role
  created_at: string
}

export interface Task {
  id: number
  title: string
  done: boolean
}

export interface Token {
  access_token: string
  token_type: 'bearer'
}

/** Один елемент відповіді 422 (поле input бекенд навмисно прибирає: там міг бути пароль). */
export interface FieldError {
  type: string
  loc: (string | number)[]
  msg: string
  ctx?: Record<string, unknown>
}
