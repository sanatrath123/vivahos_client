import { zodResolver } from '@hookform/resolvers/zod'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router'
import { z } from 'zod'
import { ApiError } from '../../api/request'
import { getManagers, type Manager } from '../managerTeam/managerTeamApi'
import { createCeremony, mapsUrl, updateCeremony, type Ceremony, type UpdateCeremony } from './ceremonyApi'
import { CeremonyCoverPicker } from './CeremonyCoverPicker'
import { istInput, istToUtc, utcToIstInput } from './ceremonySchedule'
import { actionButton, primaryButton } from './CeremonyWorkspace'

const formSchema = z.object({
  name: z.string().trim().min(1, 'Enter the ceremony name.').max(100),
  startTime: istInput,
  endTime: istInput,
  venueName: z.string().trim().min(1, 'Enter the venue name.').max(250),
  googleMapsUrl: z.string().trim().pipe(mapsUrl),
  assignedManagerId: z.string(),
})
type Values = z.infer<typeof formSchema>

type Roster = { status: 'loading' } | { status: 'failed' } | { status: 'ready'; managers: Manager[] }

export function CeremonyForm({ weddingId, root, ceremony, admin, disabled, onSessionExpired }: {
  weddingId: string; root: string; ceremony?: Ceremony; admin: boolean; disabled: boolean; onSessionExpired: () => void
}) {
  const navigate = useNavigate()
  const [cover, setCover] = useState(ceremony?.coverImageUrl)
  const [coverError, setCoverError] = useState('')
  const [uploading, setUploading] = useState(false)
  const [roster, setRoster] = useState<Roster>({ status: 'loading' })
  const [rosterAttempt, setRosterAttempt] = useState(0)
  const [busy, setBusy] = useState(false)
  const [accessLost, setAccessLost] = useState(false)
  const [confirmCancel, setConfirmCancel] = useState(false)
  const [feedback, setFeedback] = useState('')
  const request = useRef<AbortController | null>(null)

  const baseline = {
    name: ceremony?.name ?? '',
    startTime: ceremony ? utcToIstInput(ceremony.startTime) : '',
    endTime: ceremony ? utcToIstInput(ceremony.endTime) : '',
    venueName: ceremony?.venueName ?? '',
    googleMapsUrl: ceremony?.googleMapsUrl ?? '',
    assignedManagerId: ceremony?.assignedManager?._id ?? '',
  }
  const { register, handleSubmit, setError, formState: { errors } } = useForm<Values>({
    resolver: zodResolver(formSchema),
    defaultValues: baseline,
  })

  useEffect(() => {
    if (!admin) return
    const controller = new AbortController()
    void getManagers(weddingId, controller.signal).then(({ managers }) => {
      if (!controller.signal.aborted) setRoster({ status: 'ready', managers })
    }).catch((error: unknown) => {
      if (controller.signal.aborted) return
      if (error instanceof ApiError && error.status === 401) onSessionExpired()
      setRoster({ status: 'failed' })
    })
    return () => controller.abort()
  }, [admin, onSessionExpired, rosterAttempt, weddingId])
  useEffect(() => () => request.current?.abort(), [])

  const unavailable = disabled || accessLost || busy
  const waitForCover = unavailable || uploading
  const options = roster.status === 'ready' ? roster.managers : []
  const current = ceremony?.assignedManager
  const currentMissing = current && !options.some(({ _id }) => _id === current._id)

  function report(error: unknown) {
    if (error instanceof ApiError) {
      if (error.status === 401 || error.status === 403 || error.status === 404) {
        if (error.status === 401) onSessionExpired()
        setAccessLost(true)
        setFeedback('Your account can no longer change this ceremony.')
        return
      }
      if (error.status === 400) {
        for (const entry of error.details ?? []) {
          const { field } = entry
          const parsed = formSchema.keyof().safeParse(field)
          if (field === 'coverImageUrl') setCoverError('The API rejected this cover. Choose an image and try again.')
          if (parsed.success) setError(parsed.data, { message: 'Check this value and try again.' })
        }
        setFeedback('Check the ceremony details and try again.')
        return
      }
      if (error.status === 429) {
        setFeedback('Too many requests. Wait a few minutes and try again.')
        return
      }
    }
    setFeedback(ceremony ? 'We couldn’t confirm the update. Your changes are still here.'
      : 'We couldn’t confirm creation. Check the ceremony list before retrying.')
  }

  async function save(values?: Values) {
    if (waitForCover || request.current || (values && confirmCancel) || (!values && !ceremony)) return
    setFeedback('')
    setCoverError('')
    let patch: UpdateCeremony = { status: 'CANCELED' }
    let startTime: string | undefined
    let endTime: string | undefined

    if (values) {
      if (!cover) {
        setCoverError('Upload a cover image before creating the ceremony.')
        return
      }
      startTime = ceremony && values.startTime === baseline.startTime ? ceremony.startTime : istToUtc(values.startTime)
      endTime = ceremony && values.endTime === baseline.endTime ? ceremony.endTime : istToUtc(values.endTime)
      if (Date.parse(endTime) <= Date.parse(startTime)) {
        setError('endTime', { message: 'End time must be after start time.' }, { shouldFocus: true })
        return
      }
      patch = {}
      for (const key of ['name', 'venueName', 'googleMapsUrl'] as const) {
        if (values[key] !== baseline[key]) patch[key] = values[key]
      }
      if (cover !== ceremony?.coverImageUrl) patch.coverImageUrl = cover
      if (startTime !== ceremony?.startTime) patch.startTime = startTime
      if (endTime !== ceremony?.endTime) patch.endTime = endTime
      if (admin && roster.status === 'ready' && values.assignedManagerId !== baseline.assignedManagerId) {
        patch.assignedManagerId = values.assignedManagerId || null
      }
      if (ceremony && !Object.keys(patch).length) {
        void navigate(root, { replace: true })
        return
      }
    }

    const controller = new AbortController()
    request.current = controller
    setBusy(true)
    try {
      if (ceremony) {
        await updateCeremony(weddingId, ceremony._id, patch, controller.signal)
      } else if (values && cover && startTime && endTime) {
        await createCeremony(weddingId, {
          name: values.name, coverImageUrl: cover, startTime, endTime,
          venueName: values.venueName, googleMapsUrl: values.googleMapsUrl,
          ...(patch.assignedManagerId ? { assignedManagerId: patch.assignedManagerId } : {}),
        }, controller.signal)
      }
      if (controller.signal.aborted) return
      void navigate(root, { replace: true, state: { ceremonyNotice: !values ? 'Ceremony canceled.' : ceremony ? 'Ceremony updated.' : 'Ceremony created.' } })
    } catch (error) {
      if (!controller.signal.aborted) report(error)
    } finally {
      request.current = null
      if (!controller.signal.aborted) setBusy(false)
    }
  }

  function field(name: keyof Values, label: string, render: (props: {
    id: string; className: string; 'aria-invalid': boolean; 'aria-describedby'?: string
  }) => ReactNode) {
    const id = `ceremony-${name}`
    const error = errors[name]
    return (
      <div className="min-w-0 space-y-1.5">
        <label htmlFor={id} className="block text-sm font-medium">{label}</label>
        {render({ id, className: 'onboarding-input', 'aria-invalid': Boolean(error), 'aria-describedby': error ? `${id}-error` : undefined })}
        {error && <p id={`${id}-error`} className="text-sm text-danger-text">{error.message}</p>}
      </div>
    )
  }

  return (
    <form className="mx-auto max-w-[49rem] space-y-5 rounded-[20px] border border-hairline bg-surface-ivory p-4 sm:p-8"
      noValidate aria-busy={busy || uploading} onSubmit={handleSubmit((values) => save(values))}>
      <fieldset disabled={unavailable || confirmCancel} className="min-w-0 space-y-5">
        <legend className="sr-only">{ceremony ? 'Edit ceremony details' : 'New ceremony details'}</legend>
        {field('name', 'Ceremony Name', (props) => <input {...register('name')} {...props} maxLength={100} required />)}
        <CeremonyCoverPicker weddingId={weddingId} savedCover={ceremony?.coverImageUrl} cover={cover}
          disabled={unavailable || confirmCancel} error={coverError} onCover={(url) => { setCover(url); setCoverError('') }}
          onUploading={setUploading} onSessionExpired={onSessionExpired} />
        <section className="space-y-3 border-t border-hairline pt-5" aria-labelledby="ceremony-schedule-title">
          <h2 id="ceremony-schedule-title" className="font-display text-base font-semibold">Schedule (IST)</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            {field('startTime', 'Start Date & Time (IST)', (props) => <input type="datetime-local" {...register('startTime')} {...props} required />)}
            {field('endTime', 'End Date & Time (IST)', (props) => <input type="datetime-local" {...register('endTime')} {...props} required />)}
          </div>
        </section>
        <section className="space-y-3 border-t border-hairline pt-5" aria-labelledby="ceremony-venue-title">
          <h2 id="ceremony-venue-title" className="font-display text-base font-semibold">Venue Details</h2>
          {field('venueName', 'Venue Name', (props) => <input {...register('venueName')} {...props} maxLength={250} required />)}
          {field('googleMapsUrl', 'Google Maps URL', (props) => <input type="url" {...register('googleMapsUrl')} {...props} maxLength={2048} required />)}
        </section>
        <div className="space-y-2 border-t border-hairline pt-5">
          {admin ? (
            <>
              {field('assignedManagerId', 'Assigned Manager (Optional)', (props) => (
                <select {...register('assignedManagerId')} {...props} disabled={roster.status !== 'ready'}>
                  <option value="">Unassigned</option>
                  {currentMissing && <option value={current._id}>{current.name}</option>}
                  {options.map((manager) => <option key={manager._id} value={manager._id}>{manager.name} ({manager.email})</option>)}
                </select>
              ))}
              {roster.status === 'loading' && <p role="status" className="text-xs text-ink-secondary">Loading Managers…</p>}
              {roster.status === 'failed' && (
                <div className="flex flex-wrap items-center gap-3">
                  <p role="alert" className="text-sm text-danger-text">Manager options could not be loaded.</p>
                  <button type="button" className={actionButton} onClick={() => {
                    setRoster({ status: 'loading' })
                    setRosterAttempt((attempt) => attempt + 1)
                  }}>Retry Managers</button>
                </div>
              )}
            </>
          ) : field('assignedManagerId', 'Assigned Manager', (props) => <input {...props} value={current?.name ?? 'Unassigned'} readOnly />)}
        </div>
      </fieldset>
      {feedback && <p role="alert" className="rounded-lg border border-hairline bg-white p-3 text-sm text-danger-text">{feedback}</p>}
      {confirmCancel && (
        <section className="space-y-2 rounded-xl border border-danger-text bg-white p-4" aria-labelledby="cancel-ceremony-title">
          <h2 id="cancel-ceremony-title" className="font-display font-semibold">Cancel this ceremony?</h2>
          <p className="text-sm text-ink-secondary">It will stay on the schedule with a Canceled status. Unsaved form changes will be discarded.</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={actionButton} autoFocus disabled={busy} onClick={() => setConfirmCancel(false)}>Keep ceremony</button>
            <button type="button" className={`${actionButton} text-danger-text`} disabled={waitForCover}
              onClick={() => { void save() }}>{busy ? 'Canceling…' : 'Confirm cancellation'}</button>
          </div>
        </section>
      )}
      <div className="flex flex-wrap items-center gap-3 border-t border-hairline pt-5">
        {ceremony?.status === 'UPCOMING' && !confirmCancel && (
          <button type="button" className={`${actionButton} border-danger-text text-danger-text`} disabled={waitForCover}
            onClick={() => { setFeedback(''); setConfirmCancel(true) }}>Cancel Ceremony</button>
        )}
        <div className="ml-auto flex flex-wrap justify-end gap-2">
          {busy ? <span className="self-center text-sm text-ink-secondary" role="status">Saving…</span>
            : <Link to={root} className={actionButton}>{ceremony ? 'Discard' : 'Cancel'}</Link>}
          <button type="submit" disabled={waitForCover || confirmCancel} className={primaryButton}>
            {ceremony ? 'Save Changes' : 'Create Ceremony'}
          </button>
        </div>
      </div>
    </form>
  )
}
