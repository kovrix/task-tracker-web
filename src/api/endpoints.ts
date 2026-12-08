import { request } from './client'
import type { Task, Token, User } from './types'

export function login(email: string, password: string): Promise<Token> {
  // Стандартна форма OAuth2: поле username містить email
  const form = new URLSearchParams({ username: email, password })
  return request<Token>('/auth/token', { method: 'POST', body: form, auth: false })
}

export function register(email: string, password: string): Promise<User> {
  return request<User>('/users', { method: 'POST', body: { email, password }, auth: false })
}

export function getMe(): Promise<User> {
  return request<User>('/users/me')
}

// Сторінкування в інтерфейсі нема: беремо максимум, який дозволяє бекенд (limit ≤ 100)
export function listTasks(): Promise<Task[]> {
  return request<Task[]>('/tasks?limit=100')
}

export function createTask(title: string): Promise<Task> {
  return request<Task>('/tasks', { method: 'POST', body: { title } })
}

export function setTaskDone(id: number, done: boolean): Promise<Task> {
  return request<Task>(`/tasks/${id}`, { method: 'PATCH', body: { done } })
}

export function deleteTask(id: number): Promise<void> {
  return request<void>(`/tasks/${id}`, { method: 'DELETE' })
}
