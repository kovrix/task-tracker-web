import type { InputHTMLAttributes } from 'react'

interface Props extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  error?: string
}

/** Поле форми з підписом і повідомленням про помилку під ним. */
export function Field({ label, error, id, ...input }: Props) {
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <input id={id} aria-invalid={error ? true : undefined} {...input} />
      {error && <p className="field-error">{error}</p>}
    </div>
  )
}
