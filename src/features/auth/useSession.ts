import { useCallback, useEffect, useRef, useState } from 'react'
import { useDispatch, useSelector } from 'react-redux'
import type { RootState } from '../../store/store'
import { ApiError } from '../../api/request'
import { getSession, logout, signInWithGoogle } from './authApi'
import { sessionChanged } from './sessionSlice'
import type { AuthUser } from './authContract'

const expiredMessage = 'Your session ended. Sign in again to continue.'
const rateLimitMessage = 'Too many requests. Wait a few minutes and try again.'

function statusIs(error: unknown, status: number) {
  return error instanceof ApiError && error.status === status
}

export function useSession() {
  const session = useSelector((state: RootState) => state.session)
  const dispatch = useDispatch()
  const activeRequest = useRef(false)
  const [revalidating, setRevalidating] = useState(false)

  const hydrate = useCallback(async (revalidate = false) => {
    if (activeRequest.current) return
    activeRequest.current = true
    if (revalidate) setRevalidating(true)
    else dispatch(sessionChanged({ status: 'checking' }))

    try {
      const { data: { user } } = await getSession()
      dispatch(sessionChanged({ status: 'authenticated', user, pendingLogout: false }))
    } catch (error) {
      if (statusIs(error, 401)) {
        dispatch(sessionChanged(revalidate
          ? { status: 'anonymous', message: expiredMessage }
          : { status: 'anonymous', showOneTap: true }))
      } else {
        const message = statusIs(error, 429) ? rateLimitMessage : 'We couldn’t check your session. Try again.'
        dispatch(sessionChanged({ status: 'unavailable', message }))
      }
    } finally {
      activeRequest.current = false
      if (revalidate) setRevalidating(false)
    }
  }, [dispatch])

  useEffect(() => { void hydrate() }, [hydrate])

  const authenticated = session.status === 'authenticated'
  useEffect(() => {
    if (!authenticated) return

    function onVisible() {
      if (document.visibilityState === 'visible') void hydrate(true)
    }

    function onPageShow(event: PageTransitionEvent) {
      if (event.persisted) void hydrate(true)
    }

    document.addEventListener('visibilitychange', onVisible)
    window.addEventListener('pageshow', onPageShow)
    return () => {
      document.removeEventListener('visibilitychange', onVisible)
      window.removeEventListener('pageshow', onPageShow)
    }
  }, [authenticated, hydrate])

  async function signIn(idToken: string) {
    if (activeRequest.current || session.status !== 'anonymous') return
    activeRequest.current = true
    dispatch(sessionChanged({ status: 'signing-in' }))

    let cookieIssued = false
    try {
      await signInWithGoogle({ idToken })
      cookieIssued = true
      const { data: { user } } = await getSession()
      dispatch(sessionChanged({ status: 'authenticated', user, pendingLogout: false }))
    } catch (error) {
      if (cookieIssued && !statusIs(error, 401)) {
        const message = statusIs(error, 429) ? rateLimitMessage : 'We couldn’t check your new session. Try again.'
        dispatch(sessionChanged({ status: 'unavailable', message }))
        return
      }
      let message = 'We couldn’t sign you in. Try again.'
      if (statusIs(error, 429)) message = rateLimitMessage
      else if (cookieIssued) message = 'Your browser couldn’t keep the sign-in session. Enable cookies for this site and try again.'
      else if (statusIs(error, 401)) message = 'Google sign-in couldn’t be verified. Try again with your Google account.'
      dispatch(sessionChanged({ status: 'anonymous', message }))
    } finally {
      activeRequest.current = false
    }
  }

  async function signOut() {
    if (activeRequest.current || session.status !== 'authenticated') return
    activeRequest.current = true
    dispatch(sessionChanged({ ...session, pendingLogout: true, message: undefined }))

    try {
      await logout()
      dispatch(sessionChanged({ status: 'anonymous' }))
    } catch (error) {
      if (statusIs(error, 401)) {
        dispatch(sessionChanged({ status: 'anonymous', message: expiredMessage }))
      } else {
        const message = statusIs(error, 429) ? rateLimitMessage : 'We couldn’t sign you out. Try again.'
        dispatch(sessionChanged({ ...session, pendingLogout: false, message }))
      }
    } finally {
      activeRequest.current = false
    }
  }

  async function refreshWorkspaceSession(isReady: (user: AuthUser) => boolean, operation?: () => Promise<void>) {
    if (activeRequest.current || session.status !== 'authenticated') return false
    activeRequest.current = true
    try {
      await operation?.()
      const { data: { user } } = await getSession()
      if (!isReady(user)) return false
      dispatch(sessionChanged({ status: 'authenticated', user, pendingLogout: false }))
      return true
    } catch (error) {
      if (statusIs(error, 401)) {
        dispatch(sessionChanged({ status: 'anonymous', message: expiredMessage }))
      }
      throw error
    } finally {
      activeRequest.current = false
    }
  }

  function refreshAfterOnboarding(createWorkspace?: () => Promise<void>) {
    return refreshWorkspaceSession((user) => user.isAdminOnboarded && user.memberships.some(({ weddingId, role }) => (
      weddingId === user.ownedWeddingId && role === 'ADMIN'
    )), createWorkspace)
  }

  function refreshAfterManagerClaim(id: string, claim?: () => Promise<void>) {
    return refreshWorkspaceSession((user) => user.memberships.some(({ weddingId, role }) => (
      weddingId === id && role === 'MANAGER'
    )), claim)
  }

  function refreshAfterGuestClaim(id: string, claim?: () => Promise<void>) {
    return refreshWorkspaceSession((user) => user.memberships.some(({ weddingId, role, isPhoneVerified }) => (
      weddingId === id && role === 'GUEST' && isPhoneVerified
    )), claim)
  }

  return { session, revalidating, hydrate, signIn, signOut, refreshAfterOnboarding, refreshAfterManagerClaim, refreshAfterGuestClaim }
}
