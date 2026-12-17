import { GoogleOAuthProvider, type GoogleCredentialResponse } from '@react-oauth/google'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'

type Props = {
  clientId: string
  showOneTap: boolean
  allowButtonAutoSelect?: boolean
  onCredential: (idToken: string) => void
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (options: {
            client_id: string
            callback: (response: GoogleCredentialResponse) => void
            auto_select: boolean
            use_fedcm_for_button: boolean
            button_auto_select: boolean
          }) => void
          renderButton: (element: HTMLElement, options: {
            text: 'continue_with'
            shape: 'pill'
            theme: 'outline'
            size: 'large'
            width: number
            logo_alignment: 'center'
            locale: string
            click_listener: () => void
          }) => void
          prompt: () => void
          cancel: () => void
        }
      }
    }
  }
}

export function GoogleSignIn({ clientId, showOneTap, allowButtonAutoSelect = true, onCredential }: Props) {
  const container = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLDivElement>(null)
  const credentialHandler = useRef(onCredential)
  const [width, setWidth] = useState(0)
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState<'loading' | 'ready' | 'failed'>('loading')
  const [credentialError, setCredentialError] = useState(false)

  useLayoutEffect(() => { credentialHandler.current = onCredential }, [onCredential])

  useLayoutEffect(() => {
    const element = container.current
    if (!element) return

    function measure(size: number) {
      setWidth(Math.min(400, Math.floor(size)))
    }

    measure(element.clientWidth)
    const observer = new ResizeObserver(([entry]) => measure(entry.contentRect.width))
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (state !== 'ready') return
    window.google?.accounts?.id?.initialize({
      client_id: clientId,
      auto_select: false,
      use_fedcm_for_button: true,
      button_auto_select: allowButtonAutoSelect,
      callback: ({ credential }) => {
        if (credential) credentialHandler.current(credential)
        else setCredentialError(true)
      },
    })
  }, [allowButtonAutoSelect, clientId, state])

  useEffect(() => {
    const element = button.current
    const google = window.google?.accounts?.id
    if (state !== 'ready' || !element || !google || width === 0) return

    google.renderButton(element, {
      text: 'continue_with',
      shape: 'pill',
      theme: 'outline',
      size: 'large',
      width,
      logo_alignment: 'center',
      locale: 'en',
      click_listener: () => {
        google.cancel()
        setCredentialError(false)
      },
    })
    return () => element.replaceChildren()
  }, [state, width])

  useEffect(() => {
    const google = window.google?.accounts?.id
    if (state !== 'ready' || !showOneTap || !google) return
    google.prompt()
    return () => google.cancel()
  }, [showOneTap, state])

  return (
    <div ref={container} className="w-full">
      {state === 'failed' ? (
        <>
          <p role="alert" className="mb-3 text-sm text-danger-text">Google sign-in couldn’t load.</p>
          <button
            type="button"
            className="auth-button w-full"
            onClick={() => {
              setState('loading')
              setAttempt((previous) => previous + 1)
            }}
          >
            Retry Google sign-in
          </button>
        </>
      ) : (
        <GoogleOAuthProvider
          key={attempt}
          clientId={clientId}
          locale="en"
          onScriptLoadSuccess={() => setState(window.google?.accounts?.id ? 'ready' : 'failed')}
          onScriptLoadError={() => setState('failed')}
        >
          {state === 'loading' && <p role="status" className="auth-button w-full text-ink-secondary">Loading Google sign-in…</p>}
          {state === 'ready' && <div ref={button} className="min-h-10" />}
        </GoogleOAuthProvider>
      )}
      {credentialError && (
        <p role="alert" className="mt-3 text-sm text-danger-text">Google sign-in didn’t finish. Try again.</p>
      )}
    </div>
  )
}
