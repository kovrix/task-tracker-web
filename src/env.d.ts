/// <reference types="vite/client" />

declare global {
  interface ImportMetaEnv {
    /** Адреса API. За замовчуванням http://127.0.0.1:8000. */
    readonly VITE_API_URL?: string
  }
}

export {}
