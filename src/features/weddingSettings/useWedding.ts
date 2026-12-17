import { useEffect, useState } from 'react'
import { ApiError } from '../../api/request'
import { getWedding } from './weddingApi'
import type { WeddingDetails } from './weddingContract'

type ReadState =
  | { status: 'loading' }
  | { status: 'ready'; wedding: WeddingDetails }
  | { status: 'error'; message: string; retryable: boolean }

export function useWedding(id: string, role: WeddingDetails['myRole'], onSessionExpired: () => void) {
  const [state, setState] = useState<ReadState>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    setState({ status: 'loading' })

    void getWedding(id, role, controller.signal).then((wedding) => {
      if (!controller.signal.aborted) setState({ status: 'ready', wedding })
    }).catch((error: unknown) => {
      if (controller.signal.aborted) return
      const status = error instanceof ApiError ? error.status : undefined
      if (status === 401) onSessionExpired()
      const unavailable = status === 401 || status === 403 || status === 404
      setState({
        status: 'error',
        retryable: !unavailable,
        message: unavailable ? 'This wedding workspace is unavailable.'
          : status === 429 ? 'Too many requests. Wait a few minutes and try again.'
            : 'We couldn’t load the wedding details. Try again.',
      })
    })
    return () => controller.abort()
  }, [attempt, id, role, onSessionExpired])
  return { state, retry: () => setAttempt((previous) => previous + 1) }
}
