import { useEffect, useRef, useState } from 'react'
import { ApiError } from '../../api/request'

type ReadState<T> = { state: 'loading' } | { state: 'ready'; data: T } | { state: 'failed'; error: unknown }

export function planningError(error: unknown, fallback: string) {
  if (!(error instanceof ApiError)) return fallback
  if (error.status === 401) return 'Your session ended. Sign in again.'
  if (error.status === 403) return 'This action is unavailable to your account.'
  if (error.status === 404) return 'This record is no longer available.'
  if (error.status === 429) return 'Too many requests. Wait a few minutes and try again.'
  return fallback
}

export function usePlanningRead<T>(load: (signal: AbortSignal) => Promise<T>, onSessionExpired: () => void) {
  const [reading, setReading] = useState<ReadState<T>>({ state: 'loading' })
  const [version, setVersion] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    setReading({ state: 'loading' })
    void load(controller.signal).then((data) => {
      if (!controller.signal.aborted) setReading({ state: 'ready', data })
    }).catch((error: unknown) => {
      if (controller.signal.aborted) return
      if (error instanceof ApiError && error.status === 401) onSessionExpired()
      setReading({ state: 'failed', error })
    })
    return () => controller.abort()
  }, [load, onSessionExpired, version])

  function refresh() {
    setReading({ state: 'loading' })
    setVersion((value) => value + 1)
  }
  return { reading, refresh }
}

export function usePlanningMutation(onSessionExpired: () => void) {
  const active = useRef<AbortController | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => () => active.current?.abort(), [])

  async function run<T>(request: (signal: AbortSignal) => Promise<T>, onSuccess: (value: T) => void, onError: (error: unknown) => void) {
    if (active.current) return
    const controller = new AbortController()
    active.current = controller
    setBusy(true)
    try {
      const value = await request(controller.signal)
      if (!controller.signal.aborted) onSuccess(value)
    } catch (error) {
      if (controller.signal.aborted) return
      if (error instanceof ApiError && error.status === 401) onSessionExpired()
      onError(error)
    } finally {
      active.current = null
      if (!controller.signal.aborted) setBusy(false)
    }
  }
  return { run, busy }
}
