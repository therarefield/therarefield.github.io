import { useSyncExternalStore } from 'react'

export interface Store<T> {
  get: () => T
  set: (value: T) => void
  use: () => T
}

/** A value kept in localStorage and shared between tabs. */
export function createStore<T>(key: string, parse: (data: unknown) => T): Store<T> {
  const listeners = new Set<() => void>()
  /** Used alone when storage is blocked, as in some private windows. */
  let memory: string | null = null
  let cached: { raw: string | null; value: T } | null = null

  const readRaw = () => {
    try {
      return localStorage.getItem(key) ?? memory
    } catch {
      return memory
    }
  }
  const read = (raw: string | null): T => {
    try {
      return parse(JSON.parse(raw ?? 'null'))
    } catch {
      return parse(null)
    }
  }
  /** Always reads storage, so a second tab cannot replay a finished flight. */
  const get = () => {
    const raw = readRaw()
    if (!cached || raw !== cached.raw) cached = { raw, value: read(raw) }
    return cached.value
  }
  const subscribe = (notify: () => void) => {
    listeners.add(notify)
    window.addEventListener('storage', notify)
    return () => {
      listeners.delete(notify)
      window.removeEventListener('storage', notify)
    }
  }
  return {
    get,
    set(value) {
      const raw = JSON.stringify(value)
      memory = raw
      try {
        localStorage.setItem(key, raw)
      } catch {
        // Storage is full or blocked: this visit still works from memory.
      }
      for (const notify of listeners) notify()
    },
    use: () => useSyncExternalStore(subscribe, get),
  }
}

export const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
