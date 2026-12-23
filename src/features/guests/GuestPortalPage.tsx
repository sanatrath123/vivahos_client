import { ArrowUpRight, CalendarDays, LockKeyhole, MapPin, ShieldCheck } from 'lucide-react'
import { useCallback, useState, type FormEvent } from 'react'
import { ApiError } from '../../api/request'
import { displayWeddingDate } from '../../utils/weddingFields'
import { CeremonyCoverImage } from '../ceremonies/CeremonyCoverImage'
import { getCeremonies } from '../ceremonies/ceremonyApi'
import { CeremonyBadge } from '../ceremonies/CeremonyList'
import { displaySchedule } from '../ceremonies/ceremonySchedule'
import { getWedding } from '../weddingSettings/weddingApi'
import { PlanningDialog } from '../planning/PlanningDialog'
import { alertClass, formatIst, green, panel, pill, primary, red, tag, type PlanningWorkspaceProps } from '../planning/PlanningWorkspace'
import { planningError, usePlanningMutation, usePlanningRead } from '../planning/usePlanningRequest'
import { getOwnRsvp, submitOwnRsvp, type Rsvp, type RsvpInput } from './guestApi'
import { GuestFrame } from './GuestFrame'

function HouseholdRsvp({ weddingId, current, disabled, onSessionExpired, reload, onLocked }: {
  weddingId: string; current: Rsvp; disabled: boolean; onSessionExpired: () => void; reload: (indeterminate: boolean) => void; onLocked: (rsvp: Rsvp) => void
}) {
  const [choice, setChoice] = useState<'ATTENDING' | 'DECLINED'>('ATTENDING')
  const [headcount, setHeadcount] = useState('1')
  const [confirm, setConfirm] = useState<RsvpInput>()
  const [error, setError] = useState('')
  const { run, busy } = usePlanningMutation(onSessionExpired)
  function review(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (disabled || busy) return
    const count = Number(headcount)
    if (choice === 'ATTENDING' && (!/^\d+$/.test(headcount) || !Number.isInteger(count) || count < 1 || count > 50)) {
      setError('Enter a household headcount from 1 to 50.')
      return
    }
    setError('')
    setConfirm(choice === 'ATTENDING' ? { rsvpStatus: choice, headcount: count } : { rsvpStatus: choice, headcount: 0 })
  }
  return (
    <>
      <section inert={Boolean(confirm)} className={`${panel} space-y-4 p-5 sm:p-7`} aria-labelledby="household-rsvp">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="household-rsvp" className="font-display text-xl font-bold">Household RSVP</h2>
          {current.isRsvpLocked && <span className={`${tag} bg-white`}><LockKeyhole aria-hidden="true" className="mr-1 size-4" /> Locked</span>}
        </div>
        {current.isRsvpLocked ? <div className="space-y-2 rounded-xl border border-hairline bg-white p-4">
          <p className={`${tag} ${current.rsvpStatus === 'ATTENDING' ? green : red}`}>{current.rsvpStatus === 'ATTENDING' ? 'Attending' : 'Declined'}</p>
          <p className="text-sm">Response received for {current.name}. Confirmed headcount: {current.headcount}.</p>
          {current.rsvpSubmittedAt && <p className="text-xs text-ink-secondary">Submitted {formatIst(current.rsvpSubmittedAt)}</p>}
        </div> : (
          <form className="space-y-4" noValidate onSubmit={review}>
            <fieldset className="grid grid-cols-2 gap-3" disabled={disabled || busy}>
              <legend className="sr-only">Will your household attend?</legend>
              {(['ATTENDING', 'DECLINED'] as const).map((status) => (
                <label key={status} className={`flex cursor-pointer items-center gap-2 rounded-lg border bg-white p-3 text-sm ${choice === status ? 'border-brand-coral' : 'border-hairline'}`}>
                  <input type="radio" name="household-response" checked={choice === status} onChange={() => { setChoice(status); setError('') }} />
                  {status === 'ATTENDING' ? 'Attending' : 'Declining'}
                </label>
              ))}
            </fieldset>
            {choice === 'ATTENDING' && <label className="block space-y-2 text-sm font-medium">Household Headcount
              <input type="number" min={1} max={50} step={1} inputMode="numeric" className="onboarding-input" value={headcount}
                disabled={disabled || busy} onChange={(event) => setHeadcount(event.currentTarget.value)} />
              <span className="block text-xs font-normal text-ink-secondary">Enter the total number of people attending, including you (1–50).</span>
            </label>}
            <p className="rounded-lg border border-hairline bg-surface-subtle p-3 text-sm text-ink-secondary">Your response is final after submission.</p>
            {error && <p role="alert" className={alertClass}>{error}</p>}
            <button type="submit" className="onboarding-submit" disabled={disabled || busy}>Submit RSVP</button>
          </form>
        )}
      </section>
      {confirm && <PlanningDialog title="Confirm household RSVP" busy={busy} onClose={() => setConfirm(undefined)}>
        <div className="space-y-4 p-5">
          <p className="text-sm">{confirm.rsvpStatus === 'ATTENDING' ? `Submit Attending for ${confirm.headcount} guest(s)?` : 'Submit Declining for your household?'}</p>
          <p className="text-sm text-ink-secondary">This response will be locked.</p>
          {error && <p role="alert" className={alertClass}>{error}</p>}
          <div className="flex flex-wrap justify-end gap-2">
            <button type="button" className={pill} disabled={busy} onClick={() => setConfirm(undefined)}>Back</button>
            <button type="button" className={primary} disabled={disabled || busy} onClick={() => {
              setError('')
              void run((signal) => submitOwnRsvp(weddingId, signal, confirm), (locked) => {
                setConfirm(undefined)
                onLocked({ ...current, ...locked })
              }, (reason) => {
                if (reason instanceof ApiError && (reason.status === 403 || reason.status === 404)) onSessionExpired()
                if ((reason instanceof ApiError && reason.code === 'RSVP_ALREADY_LOCKED') ||
                  !(reason instanceof ApiError) || !reason.status || reason.status >= 500) {
                  setConfirm(undefined)
                  reload(!(reason instanceof ApiError && reason.code === 'RSVP_ALREADY_LOCKED'))
                  return
                }
                setError(planningError(reason, 'The RSVP wasn’t accepted. Check your selection and try again.'))
              })
            }}>{busy ? 'Submitting…' : 'Confirm RSVP'}</button>
          </div>
        </div>
      </PlanningDialog>}
    </>
  )
}

export default function GuestPortalPage({ membership: { weddingId }, session, onSessionExpired, revalidating, onSignOut }: PlanningWorkspaceProps) {
  const [confirmed, setConfirmed] = useState<Rsvp>()
  const [verifySave, setVerifySave] = useState(false)
  const loadInvitation = useCallback(async (signal: AbortSignal) => {
    const [wedding, schedule] = await Promise.all([getWedding(weddingId, 'GUEST', signal), getCeremonies(weddingId, signal)])
    return { wedding, schedule }
  }, [weddingId])
  const loadRsvp = useCallback((signal: AbortSignal) => getOwnRsvp(weddingId, signal), [weddingId])
  const invitation = usePlanningRead(loadInvitation, onSessionExpired)
  const rsvp = usePlanningRead(loadRsvp, onSessionExpired)
  const liveRsvp = confirmed ?? (rsvp.reading.state === 'ready' ? rsvp.reading.data : undefined)
  const disabled = revalidating || session.pendingLogout

  return (
    <GuestFrame onSignOut={onSignOut} disabled={disabled}>
      {session.message && <p role="alert" className={alertClass}>{session.message}</p>}
      {invitation.reading.state === 'loading' ? <p role="status">Loading your wedding invitation…</p>
        : invitation.reading.state === 'failed' ? <div className="space-y-3">
          <p role="alert" className={alertClass}>{planningError(invitation.reading.error, 'We couldn’t load the verified invitation.')}</p>
          <button type="button" className={pill} onClick={invitation.refresh}>Retry invitation</button>
        </div> : <>
          <section className={`${panel} space-y-3 p-5 sm:p-7`}>
            <p className={`${tag} ${green} gap-1.5`}><ShieldCheck aria-hidden="true" className="size-4" /> Verified household{liveRsvp ? ` · ${liveRsvp.name}` : ''}</p>
            <h1 className="font-display text-3xl font-bold break-words sm:text-4xl">{invitation.reading.data.wedding.title}</h1>
            <p>{invitation.reading.data.wedding.brideName} &amp; {invitation.reading.data.wedding.groomName}</p>
            <p className="flex items-center gap-2 border-t border-hairline pt-3 text-sm text-ink-secondary">
              <CalendarDays aria-hidden="true" className="size-4" />{displayWeddingDate(invitation.reading.data.wedding.primaryDate)}
            </p>
          </section>
          {verifySave && !liveRsvp?.isRsvpLocked && <p role="status" className={`${panel} p-3 text-sm text-ink-secondary`}>
            {liveRsvp ? 'We couldn’t confirm the submission. Your household response is still open.' : 'Checking whether your response was saved…'}
          </p>}
          {liveRsvp ? <HouseholdRsvp current={liveRsvp} weddingId={weddingId} disabled={disabled} onSessionExpired={onSessionExpired}
            onLocked={setConfirmed} reload={(indeterminate) => {
              setVerifySave(indeterminate)
              setConfirmed(undefined)
              rsvp.refresh()
            }} />
            : rsvp.reading.state === 'failed' ? <section className={`${panel} space-y-3 p-5`}><h2 className="font-display text-xl font-bold">Household RSVP</h2>
              <p className={alertClass} role="alert">{planningError(rsvp.reading.error, 'We couldn’t load your current RSVP.')}</p>
              <button type="button" className={pill} onClick={rsvp.refresh}>Retry RSVP</button>
            </section> : <p role="status">Checking household RSVP…</p>}
          <section aria-labelledby="guest-schedule" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="guest-schedule" className="font-display text-xl font-bold">Ceremony Schedule</h2>
              <p className="text-xs text-ink-secondary">All times in IST</p>
            </div>
            {invitation.reading.data.schedule.length ? invitation.reading.data.schedule.map((item) => (
              <article key={item._id} className={`${panel} overflow-hidden`}>
                <div className="aspect-21/9 bg-surface-subtle"><CeremonyCoverImage url={item.coverImageUrl} /></div>
                <div className="space-y-2 p-4">
                  <div className="flex flex-wrap justify-between gap-2"><h3 className="font-display text-lg font-bold break-words">{item.name}</h3><CeremonyBadge status={item.displayStatus} /></div>
                  <p className="flex items-center gap-2 text-sm text-ink-secondary"><CalendarDays aria-hidden="true" className="size-4 shrink-0" />{displaySchedule(item.startTime, item.endTime)}</p>
                  <p className="flex items-center gap-2 text-sm text-ink-secondary"><MapPin aria-hidden="true" className="size-4 shrink-0" />{item.venueName}</p>
                  <div className="flex justify-end border-t border-hairline pt-2"><a href={item.googleMapsUrl} target="_blank" rel="noreferrer"
                    className="inline-flex items-center gap-1 text-sm font-semibold text-[#983912] hover:underline">View on Maps <ArrowUpRight aria-hidden="true" className="size-4" /></a></div>
                </div>
              </article>
            )) : <p className={`${panel} p-5 text-sm`}>No ceremonies scheduled yet.</p>}
          </section>
        </>}
    </GuestFrame>
  )
}
