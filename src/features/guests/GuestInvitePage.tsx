import { CalendarDays, Heart, ShieldCheck } from 'lucide-react'
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router'
import { indianPhone } from '../../api/planningHttp'
import { ApiError } from '../../api/request'
import { clientEnv } from '../../config/clientEnv'
import { displayWeddingDate } from '../../utils/weddingFields'
import { getWorkspaceMembership } from '../auth/authRouting'
import { GoogleSignIn } from '../auth/GoogleSignIn'
import type { SessionState } from '../auth/sessionSlice'
import { alertClass, panel, pill, tag, green } from '../planning/PlanningWorkspace'
import { planningError, usePlanningRead } from '../planning/usePlanningRequest'
import { claimGuestPhone, getGuestPreview, inviteCode, normalizePhone } from './guestApi'
import { GuestFrame } from './GuestFrame'

type Props = {
  code: string; session: SessionState; revalidating: boolean
  onSignIn: (credential: string) => void; onSignOut: () => void; onRetry: () => void
  onRefresh: (weddingId: string, claim?: () => Promise<void>) => Promise<boolean>
}
const steps = ['Welcome', 'Phone Verification', 'Verified Schedule']
const ignorePublicAuthError = () => {}

export default function GuestInvitePage({ code, session, revalidating, onSignIn, onSignOut, onRetry, onRefresh }: Props) {
  const navigate = useNavigate()
  const [phone, setPhone] = useState('')
  const [error, setError] = useState('')
  const [invalid, setInvalid] = useState(false)
  const [verifiedBy, setVerifiedBy] = useState<string>()
  const [checking, setChecking] = useState(false)
  const active = useRef<AbortController | null>(null)
  const load = useCallback((signal: AbortSignal) => inviteCode.safeParse(code).success
    ? getGuestPreview(code, signal) : Promise.reject(new ApiError(404)), [code])
  const { reading, refresh } = usePlanningRead(load, ignorePublicAuthError)
  useEffect(() => () => active.current?.abort(), [])

  const account = session.status === 'authenticated' ? session : undefined
  const preview = reading.state === 'ready' ? reading.data : undefined
  const lookedUp = account && preview ? getWorkspaceMembership(account.user, preview.weddingId) : undefined
  const attemptedAccount = Boolean(account && account.user._id === verifiedBy)
  const disabled = checking || revalidating || Boolean(account?.pendingLogout)

  async function verify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!account || !preview || active.current || disabled) return
    const value = indianPhone.safeParse(normalizePhone(phone))
    if (!attemptedAccount && !value.success) { setError('Enter the invited 10-digit mobile number.'); return }
    setError('')
    setChecking(true)
    const controller = new AbortController()
    active.current = controller
    let claimed = attemptedAccount
    try {
      const ready = await onRefresh(preview.weddingId, claimed ? undefined : async () => {
        if (!value.success) return
        const result = await claimGuestPhone(code, controller.signal, value.data)
        if (result.weddingId !== preview.weddingId) throw new ApiError()
        claimed = true
        if (!controller.signal.aborted) setVerifiedBy(account.user._id)
      })
      if (controller.signal.aborted) return
      if (ready) void navigate(`/workspace/${encodeURIComponent(preview.weddingId)}`, { replace: true })
      else setError(claimed ? 'Your number was verified. Retry the session check to open your invitation.' : 'Your session is updating. Try again.')
    } catch (reason) {
      if (controller.signal.aborted) return
      if (reason instanceof ApiError) {
        if (reason.status === 401) return
        if (!claimed && reason.status === 404) { setInvalid(true); return }
        if (reason.code === 'PHONE_NOT_INVITED') { setError('This phone number is not on the guest list. Check the number on your invitation.'); return }
        if (reason.code === 'PHONE_ALREADY_CLAIMED') { setError('This number has already been claimed. Sign in with the Google account used to verify it.'); return }
        if (reason.code === 'FORBIDDEN_ROLE') { setError('This Google account cannot claim the invitation. Switch to the account you use as a guest.'); return }
      }
      setError(planningError(reason, claimed ? 'Your number was verified. Retry the session check.' : 'We couldn’t verify your number. Try again.'))
    } finally {
      if (active.current === controller) active.current = null
      if (!controller.signal.aborted) setChecking(false)
    }
  }

  if (preview && lookedUp?.role === 'GUEST' && !checking) {
    return <Navigate to={`/workspace/${encodeURIComponent(preview.weddingId)}`} replace />
  }
  const failed = reading.state === 'failed' && reading.error instanceof ApiError && reading.error.status === 404
  return (
    <GuestFrame>
      <ol aria-label="Invitation steps" className="grid grid-cols-3 gap-1 rounded-full border border-hairline bg-surface-subtle p-1.5 text-center text-xs sm:text-sm">
        {steps.map((step, i) => <li key={step} aria-current={i === (account ? 1 : 0) ? 'step' : undefined}
          className={`grid place-items-center rounded-full px-1 py-2 ${i === (account ? 1 : 0) ? 'bg-white font-semibold' : 'text-ink-secondary'}`}>{step}</li>)}
      </ol>
      <section className={`${panel} space-y-5 p-5 sm:p-8`}>
        {reading.state === 'loading' ? <p role="status">Loading wedding invitation…</p>
          : failed || invalid ? <>
            <h1 className="font-display text-3xl font-bold">Invalid invitation</h1>
            <p className={alertClass} role="alert">This invitation is unavailable. Ask the host to share the current link.</p>
            <Link to="/" className={pill}>Return to your account</Link>
          </> : reading.state === 'failed' ? <>
            <h1 className="font-display text-3xl font-bold">Invitation unavailable</h1>
            <p role="alert" className={alertClass}>{planningError(reading.error, 'We couldn’t load this invitation.')}</p>
            <button type="button" className={pill} onClick={refresh}>Retry invitation</button>
          </> : preview && account ? <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className={`${tag} ${green} max-w-full gap-1.5 break-all`}><ShieldCheck aria-hidden="true" className="size-4 shrink-0" /> Signed in as {account.user.email}</p>
              <button type="button" className={pill} disabled={disabled} onClick={() => { setError(''); setPhone(''); setVerifiedBy(undefined); onSignOut() }}>Switch Google Account</button>
            </div>
            <h1 className="font-display text-3xl font-bold">Verify Invitation</h1>
            <p className="text-sm text-ink-secondary">Confirm the mobile number on your invitation to open the ceremony schedule.</p>
            <form className="space-y-4" noValidate onSubmit={verify}>
              {!attemptedAccount && <div className="space-y-2">
                <label htmlFor="invited-phone" className="text-sm font-semibold">Mobile number on your invitation</label>
                <div className="flex items-center gap-2"><span className="rounded-lg border border-hairline bg-surface-subtle px-3 py-2 text-sm">+91</span>
                  <input id="invited-phone" type="tel" inputMode="tel" autoComplete="tel-national" value={phone} onChange={(event) => setPhone(event.currentTarget.value)}
                    className="onboarding-input" disabled={disabled} required /></div>
              </div>}
              <button type="submit" className="onboarding-submit" disabled={disabled}>
                {checking ? 'Checking invitation…' : attemptedAccount ? 'Retry session check' : 'Verify Number'}
              </button>
            </form>
            {error && <p role="alert" className={alertClass}>{error}</p>}
          </> : preview && <>
            <div className="grid min-h-32 place-items-center rounded-2xl border border-hairline bg-surface-subtle">
              <Heart aria-hidden="true" className="size-12 text-brand-coral" strokeWidth={1.25} />
            </div>
            <p className="text-sm font-semibold text-ink-secondary">You’re invited</p>
            <h1 className="font-display text-3xl font-bold break-words">{preview.title}</h1>
            <p className="text-sm">{preview.brideName} &amp; {preview.groomName}</p>
            <p className="flex items-center gap-2 text-sm text-ink-secondary"><CalendarDays aria-hidden="true" className="size-4" />{displayWeddingDate(preview.primaryDate)}</p>
            {session.status === 'anonymous' && clientEnv.googleClientId
              ? <GoogleSignIn clientId={clientEnv.googleClientId} onCredential={onSignIn} showOneTap={false} allowButtonAutoSelect={false} />
              : session.status === 'checking' || session.status === 'signing-in'
                ? <p role="status">{session.status === 'checking' ? 'Checking your session…' : 'Signing in…'}</p>
                : session.status === 'unavailable' ? <button type="button" className={pill} onClick={onRetry}>Retry session check</button>
                  : <p role="alert" className={alertClass}>Google sign-in is unavailable.</p>}
          </>}
        {'message' in session && session.message && <p role="alert" className={alertClass}>{session.message}</p>}
      </section>
    </GuestFrame>
  )
}
