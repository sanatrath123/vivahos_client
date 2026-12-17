import { ArrowRight, CalendarCheck, Check, Image, ShieldCheck, Store, Users } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { ApiError } from '../../api/request'
import { VivahOSLogo } from '../../components/common/VivahOSLogo'
import { clientEnv } from '../../config/clientEnv'
import { GoogleSignIn } from '../auth/GoogleSignIn'
import type { SessionState } from '../auth/sessionSlice'
import { claimManagerInvite, managerToken, previewManagerInvite, type ManagerInvitePreview } from './managerInviteApi'

type Preview =
  | { status: 'loading' | 'invalid' }
  | { status: 'failed'; message: string }
  | { status: 'ready'; wedding: ManagerInvitePreview }

type Props = {
  token: string
  session: SessionState
  revalidating: boolean
  onSignIn: (credential: string) => void
  onSignOut: () => void
  onRetrySession: () => void
  onRefreshSession: (weddingId: string, claim?: () => Promise<void>) => Promise<boolean>
}

const highlights = [
  { icon: CalendarCheck, title: 'Ceremony Timelines & Rituals', description: 'Coordinate schedules and checklists for your ceremonies.', color: 'text-brand-coral' },
  { icon: Store, title: 'On-Ground Vendor Check-Ins', description: 'Coordinate vendor contacts and arrivals.', color: 'text-kpi-lavender' },
  { icon: Image, title: 'Shared Photo Vault', description: 'Organize photos from your assigned ceremonies.', color: 'text-kpi-marigold' },
]
const rateLimit = 'Too many requests. Wait a few minutes and try again.'

export default function ManagerInvitePage({
  token, session, revalidating, onSignIn, onSignOut, onRetrySession, onRefreshSession,
}: Props) {
  const [preview, setPreview] = useState<Preview>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const [claimError, setClaimError] = useState('')
  const [claimedAccount, setClaimedAccount] = useState<string>()
  const [joining, setJoining] = useState(false)
  const request = useRef<AbortController | null>(null)
  const navigate = useNavigate()
  const account = session.status === 'authenticated' ? session : undefined
  const claimed = account !== undefined && claimedAccount === account.user._id

  useEffect(() => {
    if (!managerToken.safeParse(token).success) {
      setPreview({ status: 'invalid' })
      return
    }
    const controller = new AbortController()
    setPreview({ status: 'loading' })
    void previewManagerInvite(token, controller.signal).then((wedding) => {
      if (!controller.signal.aborted) setPreview({ status: 'ready', wedding })
    }).catch((error: unknown) => {
      if (controller.signal.aborted) return
      const status = error instanceof ApiError ? error.status : undefined
      setPreview(status === 404 || status === 400 ? { status: 'invalid' } : {
        status: 'failed',
        message: !clientEnv.apiOrigin ? 'The VivahOS API address is missing or invalid.'
          : status === 429 ? rateLimit : 'We couldn’t load the invitation. Try again.',
      })
    })
    return () => controller.abort()
  }, [attempt, token])
  useEffect(() => () => request.current?.abort(), [])

  async function join(weddingId: string) {
    if (request.current || session.status !== 'authenticated' || revalidating || session.pendingLogout) return
    const accountId = session.user._id
    const controller = new AbortController()
    request.current = controller
    setJoining(true)
    setClaimError('')
    let confirmed = claimed
    try {
      const ready = await onRefreshSession(weddingId, confirmed ? undefined : async () => {
        const result = await claimManagerInvite(token, controller.signal)
        if (result.weddingId !== weddingId) throw new ApiError()
        confirmed = true
        if (!controller.signal.aborted) setClaimedAccount(accountId)
      })
      if (controller.signal.aborted) return
      if (ready) void navigate(`/workspace/${encodeURIComponent(weddingId)}`, { replace: true })
      else setClaimError(confirmed ? 'You joined the wedding. Retry the session check to open it.' : 'Your session is still updating. Try again.')
    } catch (error) {
      if (controller.signal.aborted) return
      const status = error instanceof ApiError ? error.status : undefined
      if (status === 401) return
      if (!confirmed && status === 404) {
        setPreview({ status: 'invalid' })
        return
      }
      setClaimError(status === 429 ? rateLimit
        : confirmed ? 'You joined the wedding. Retry the session check to open it.'
          : status === 400 ? 'The wedding Admin cannot join their own wedding as a Manager.'
            : status === 403 ? 'This account can’t join as a Manager. Switch to another Google account.'
              : 'We couldn’t confirm your Manager access. Try again.')
    } finally {
      request.current = null
      if (!controller.signal.aborted) setJoining(false)
    }
  }

  const busy = joining || revalidating || account?.pendingLogout
  const sessionMessage = 'message' in session ? session.message : undefined

  return (
    <div className="min-h-dvh lg:grid lg:grid-cols-[45%_55%]">
      <aside className="flex flex-col bg-sidebar-black px-5 py-5 text-white lg:p-12">
        <VivahOSLogo />
        <div className="my-auto hidden max-w-lg py-10 lg:block">
          <p className="mb-4 text-xs font-semibold uppercase tracking-wider text-brand-coral">Manager Invitation</p>
          <p className="font-display text-4xl font-bold tracking-tight text-balance">Coordinate every ceremony with calm precision.</p>
          <p className="mt-4 text-sm leading-relaxed text-ink-inverse-muted">Keep rituals, vendors, and memories running smoothly as a Ceremony Manager.</p>
          <ul className="mt-7 space-y-3">
            {highlights.map(({ icon: Icon, title, description, color }) => (
              <li key={title} className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-3.5">
                <Icon aria-hidden="true" className={`size-6 shrink-0 ${color}`} />
                <div><p className="text-sm font-semibold">{title}</p><p className="mt-0.5 text-xs text-ink-inverse-muted">{description}</p></div>
              </li>
            ))}
          </ul>
        </div>
      </aside>
      <main className="flex min-w-0 flex-col items-center justify-center p-4 py-8 sm:p-8">
        <section className="w-full max-w-md space-y-5 rounded-3xl border border-hairline bg-surface-ivory p-6 sm:p-9">
          <p className="inline-flex items-center gap-1.5 rounded-full border border-hairline bg-white px-3 py-1 text-xs font-medium">
            <ShieldCheck aria-hidden="true" className="size-4 text-brand-coral" /> Manager Invitation
          </p>
          {preview.status === 'loading' && <p role="status" className="text-sm text-ink-secondary">Verifying your invitation…</p>}
          {preview.status === 'invalid' && (
            <div className="space-y-3">
              <h1 className="font-display text-xl font-bold">Invitation link is invalid or expired</h1>
              <p className="text-sm text-ink-secondary">Ask the wedding host to share their current Manager invite link.</p>
              <Link to="/" className="auth-button">Go to VivahOS</Link>
            </div>
          )}
          {preview.status === 'failed' && (
            <div className="space-y-3">
              <p role="alert" className="text-sm text-danger-text">{preview.message}</p>
              {clientEnv.apiOrigin && <button type="button" className="auth-button w-full" onClick={() => setAttempt((n) => n + 1)}>Retry invitation preview</button>}
            </div>
          )}
          {preview.status === 'ready' && (
            <>
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-ink-secondary">You’re invited to help manage</p>
                <h1 className="mt-1 font-display text-2xl font-bold break-words">{preview.wedding.title}</h1>
                <p className="mt-2 inline-flex max-w-full items-center gap-1.5 rounded-lg border border-hairline bg-surface-subtle px-2.5 py-1 text-xs">
                  <Users aria-hidden="true" className="size-4 shrink-0 text-ink-secondary" />
                  <span className="break-words">{preview.wedding.brideName} and {preview.wedding.groomName}</span>
                </p>
              </div>
              <div className="rounded-xl border border-hairline bg-surface-subtle p-4">
                <h2 className="mb-2 text-sm font-semibold">What the Manager role includes</h2>
                <ul className="space-y-2 text-xs leading-relaxed text-ink-secondary">
                  {['Coordinate assigned ceremonies and vendor check-ins', 'Upload and organize ceremony photos', 'Host budgets and payments stay private'].map((item) => (
                    <li key={item} className="flex gap-2"><Check aria-hidden="true" className="size-4 shrink-0 text-brand-coral" />{item}</li>
                  ))}
                </ul>
              </div>
              {sessionMessage && <p role="alert" className="text-sm text-danger-text">{sessionMessage}</p>}
              {account ? (
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3 rounded-xl border border-hairline bg-white p-3">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold">{account.user.name}</p>
                      <p className="truncate text-xs text-ink-secondary">{account.user.email}</p>
                    </div>
                    <button type="button" aria-label="Switch Google Account" className="auth-button shrink-0" disabled={busy}
                      onClick={() => { setClaimError(''); setClaimedAccount(undefined); onSignOut() }}>
                      {account.pendingLogout ? 'Signing out…' : 'Switch'}
                    </button>
                  </div>
                  {claimError && <p role="alert" className="rounded-lg border border-danger-text bg-white p-3 text-sm text-danger-text">{claimError}</p>}
                  <button type="button" className="onboarding-submit" disabled={busy} onClick={() => { void join(preview.wedding.weddingId) }}>
                    {joining ? 'Checking Manager access…' : claimed ? 'Retry session check' : claimError ? 'Try Again' : 'Join as Manager'}
                    <ArrowRight aria-hidden="true" className="size-4" />
                  </button>
                </div>
              ) : session.status === 'anonymous' ? (
                clientEnv.googleClientId
                  ? <GoogleSignIn clientId={clientEnv.googleClientId} showOneTap={false} allowButtonAutoSelect={false} onCredential={onSignIn} />
                  : <p role="alert" className="text-sm text-danger-text">Google sign-in is missing its client ID.</p>
              ) : session.status === 'unavailable' ? (
                <button type="button" className="auth-button w-full" onClick={onRetrySession}>Retry session check</button>
              ) : <p role="status" className="text-sm text-ink-secondary">{session.status === 'signing-in' ? 'Signing in…' : 'Checking your session…'}</p>}
            </>
          )}
        </section>
        <p className="mt-4 text-center text-xs text-ink-secondary">Protected by Google OAuth</p>
      </main>
    </div>
  )
}
