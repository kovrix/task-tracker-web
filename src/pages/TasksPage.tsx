import { useEffect, useState, type SubmitEvent } from 'react'
import { createTask, deleteTask, listTasks, setTaskDone } from '../api/endpoints'
import { ApiError } from '../api/client'
import type { Task } from '../api/types'
import { useAuth } from '../auth/context'
import { ErrorBanner } from '../components/ErrorBanner'
import { useActionError } from '../hooks/useActionError'

export function TasksPage() {
  const { user, logout } = useAuth()
  const errors = useActionError()
  const { report, clear } = errors
  const [tasks, setTasks] = useState<Task[] | null>(null)
  const [title, setTitle] = useState('')
  const [adding, setAdding] = useState(false)

  useEffect(() => {
    let cancelled = false
    listTasks()
      .then((loaded) => {
        if (!cancelled) setTasks(loaded)
      })
      .catch((error: unknown) => {
        if (!cancelled) report(error)
      })
    return () => {
      cancelled = true
    }
  }, [report])

  async function onAdd(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    clear()
    setAdding(true)
    try {
      const created = await createTask(title)
      setTasks((current) => [...(current ?? []), created])
      setTitle('')
    } catch (error) {
      report(error)
    } finally {
      setAdding(false)
    }
  }

  async function onToggle(task: Task) {
    clear()
    try {
      const updated = await setTaskDone(task.id, !task.done)
      setTasks((current) => current?.map((t) => (t.id === updated.id ? updated : t)) ?? null)
    } catch (error) {
      report(error)
    }
  }

  async function onDelete(task: Task) {
    clear()
    try {
      await deleteTask(task.id)
      setTasks((current) => current?.filter((t) => t.id !== task.id) ?? null)
    } catch (error) {
      // Уже видалено в іншому вікні: з екрана прибираємо, але кажемо про це
      if (error instanceof ApiError && error.status === 404) {
        setTasks((current) => current?.filter((t) => t.id !== task.id) ?? null)
      }
      report(error)
    }
  }

  return (
    <main className="card card-wide">
      <header className="bar">
        <h1>Мої задачі</h1>
        <div className="bar-user">
          <span className="muted">{user?.email}</span>
          <button type="button" className="secondary" onClick={logout}>
            Вийти
          </button>
        </div>
      </header>

      <form onSubmit={onAdd} className="add" noValidate>
        <input
          aria-label="Нова задача"
          placeholder="Що потрібно зробити?"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />
        <button type="submit" disabled={adding || errors.locked || title.trim() === ''}>
          {errors.locked ? `Зачекайте ${errors.remaining} с` : 'Додати'}
        </button>
      </form>

      <ErrorBanner view={errors.view} remaining={errors.remaining} />
      {errors.view !== null && Object.keys(errors.view.fields).length > 0 && (
        <p className="banner">{Object.values(errors.view.fields).join('. ')}</p>
      )}

      {tasks === null ? (
        errors.view === null && <p className="muted">Завантаження…</p>
      ) : tasks.length === 0 ? (
        <p className="muted">Задач ще немає. Додайте першу.</p>
      ) : (
        <ul className="tasks">
          {tasks.map((task) => (
            <li key={task.id} className={task.done ? 'done' : undefined}>
              <label>
                <input type="checkbox" checked={task.done} onChange={() => void onToggle(task)} />
                <span>{task.title}</span>
              </label>
              <button type="button" className="danger" onClick={() => void onDelete(task)}>
                Видалити
              </button>
            </li>
          ))}
        </ul>
      )}
    </main>
  )
}
