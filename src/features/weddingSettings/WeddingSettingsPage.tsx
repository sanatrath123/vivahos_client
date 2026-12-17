import { zodResolver } from '@hookform/resolvers/zod'
import { LayoutDashboard, LockKeyhole, Settings } from 'lucide-react'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router'
import { ApiError } from '../../api/request'
import { VivahOSLogo } from '../../components/common/VivahOSLogo'
import { displayBudget, formatBudgetInput, weddingDateInput, weddingDatePickerValue } from '../../utils/weddingFields'
import type { SessionState } from '../auth/sessionSlice'
import { useWedding } from './useWedding'
import { patchWedding } from './weddingApi'
import { settingsField, settingsFormSchema, type AdminWedding, type SettingsInput, type SettingsOutput, type WeddingPatch } from './weddingContract'
import { WeddingReadStatus } from './WeddingReadStatus'

type Props = {
  weddingId: string
  session: Extract<SessionState, { status: 'authenticated' }>
  revalidating: boolean
  onSignOut: () => void
  onSessionExpired: () => void
}

function formValues(wedding: AdminWedding): SettingsInput {
  return { title: wedding.title, brideName: wedding.brideName, groomName: wedding.groomName,
    primaryDate: weddingDatePickerValue(wedding.primaryDate), masterBudget: displayBudget(wedding.masterBudget) }
}

function getChanges(values: SettingsOutput, saved: AdminWedding): WeddingPatch {
  const changes: WeddingPatch = {}
  for (const field of ['title', 'brideName', 'groomName'] as const) {
    if (values[field] !== saved[field]) changes[field] = values[field]
  }
  if (values.masterBudget !== saved.masterBudget) changes.masterBudget = values.masterBudget
  if (values.primaryDate !== weddingDateInput.safeParse(weddingDatePickerValue(saved.primaryDate)).data) {
    changes.primaryDate = values.primaryDate
  }
  return changes
}

function Section({ title, description, children }: { title: string; description: string; children: ReactNode }) {
  return (
    <section className="space-y-5 rounded-[20px] border border-hairline bg-surface-ivory p-4 sm:p-6">
      <div className="border-b border-hairline pb-4">
        <h2 className="font-display text-base font-semibold">{title}</h2>
        <p className="mt-1 text-sm text-ink-secondary">{description}</p>
      </div>
      {children}
    </section>
  )
}

function SettingsForm({ initial, disabled, onAccessLost }: {
  initial: AdminWedding
  disabled: boolean
  onAccessLost: (status: number) => void
}) {
  const [saved, setSaved] = useState(initial)
  const [feedback, setFeedback] = useState('')
  const [saving, setSaving] = useState(false)
  const request = useRef<AbortController | null>(null)
  useEffect(() => () => request.current?.abort(), [])
  const { register, handleSubmit, reset, setError, setValue, formState: { errors, isDirty } } =
    useForm<SettingsInput, unknown, SettingsOutput>({
      resolver: zodResolver(settingsFormSchema),
      defaultValues: formValues(initial),
    })
  const budget = register('masterBudget')

  async function save(values: SettingsOutput) {
    if (request.current || disabled) return
    setFeedback('')
    const changes = getChanges(values, saved)
    if (!Object.keys(changes).length) {
      reset(formValues(saved))
      setFeedback('No changes to save.')
      return
    }

    const controller = new AbortController()
    request.current = controller
    setSaving(true)
    try {
      const updated = await patchWedding(saved._id, changes, controller.signal)
      if (controller.signal.aborted) return
      setSaved(updated)
      reset(formValues(updated))
      setFeedback('Wedding settings saved.')
    } catch (error) {
      if (controller.signal.aborted) return
      if (error instanceof ApiError) {
        if (error.status === 401 || error.status === 403 || error.status === 404) {
          onAccessLost(error.status)
          return
        }
        if (error.status === 400 && error.code === 'VALIDATION_ERROR') {
          for (const detail of error.details ?? []) {
            const field = settingsField.safeParse(detail.field)
            if (field.success) setError(field.data, { type: 'server', message: 'Check this value and try again.' })
          }
          setError('root', { message: 'Check your settings and try again.' })
          return
        }
      }
      setError('root', { message: error instanceof ApiError && error.status === 429
        ? 'Too many requests. Wait a few minutes and try again.'
        : 'We couldn’t confirm the save. Your changes are still here.' })
    } finally {
      request.current = null
      if (!controller.signal.aborted) setSaving(false)
    }
  }

  function inputProps(field: keyof SettingsInput) {
    return {
      id: field,
      'aria-invalid': Boolean(errors[field]),
      'aria-describedby': [field === 'masterBudget' && 'budget-hint', errors[field] && `${field}-error`]
        .filter(Boolean).join(' ') || undefined,
    }
  }

  function field(label: string, name: keyof SettingsInput, input: ReactNode) {
    return (
      <div className="min-w-0 space-y-1.5">
        <label htmlFor={name} className="block text-sm font-medium">{label}</label>
        {input}
        {errors[name] && <p id={`${name}-error`} className="text-sm text-danger-text">{errors[name]?.message}</p>}
      </div>
    )
  }

  return (
    <form className="space-y-6" noValidate onSubmit={handleSubmit(save)} aria-busy={saving}
      onChange={() => { if (feedback) setFeedback('') }}>
      <fieldset className="min-w-0 space-y-6" disabled={saving || disabled}>
        <legend className="sr-only">Edit wedding settings</legend>
        <Section title="Wedding Details" description="The names and primary date for your wedding workspace.">
          {field('Wedding Title', 'title', <input {...register('title')} {...inputProps('title')} className="onboarding-input" maxLength={150} required />)}
          <div className="grid gap-5 sm:grid-cols-2">
            {field('Bride’s Name', 'brideName', <input {...register('brideName')} {...inputProps('brideName')} className="onboarding-input" maxLength={80} required />)}
            {field('Groom’s Name', 'groomName', <input {...register('groomName')} {...inputProps('groomName')} className="onboarding-input" maxLength={80} required />)}
            {field('Primary Wedding Date (IST)', 'primaryDate', <input type="date" {...register('primaryDate')} {...inputProps('primaryDate')} className="onboarding-input" required />)}
          </div>
        </Section>
        <Section title="Budget Settings" description="Set the total spending limit for your wedding.">
          <div className="sm:w-1/2">
            {field('Master Wedding Budget (INR)', 'masterBudget', (
              <div className="relative">
                <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm font-semibold">₹</span>
                <input {...budget} {...inputProps('masterBudget')} className="onboarding-input pl-8 tabular-nums" inputMode="decimal" required
                  onBlur={(event) => {
                    setValue('masterBudget', formatBudgetInput(event.currentTarget.value), { shouldDirty: true })
                    void budget.onBlur(event)
                  }} />
              </div>
            ))}
          </div>
          <p id="budget-hint" className="flex items-center gap-2 text-xs text-ink-secondary">
            <LockKeyhole aria-hidden="true" className="size-3 shrink-0" /> Visible only to you.
          </p>
        </Section>
      </fieldset>
      {errors.root?.message && <p role="alert" className="rounded-xl border border-danger-text bg-white p-3 text-sm text-danger-text">{errors.root.message}</p>}
      {feedback && <p role="status" className="rounded-xl border border-hairline bg-surface-ivory p-3 text-sm text-ink-primary">{feedback}</p>}
      <div className="flex flex-wrap justify-end gap-3">
        <button type="button" className="auth-button px-5" disabled={!isDirty || saving || disabled}
          onClick={() => { reset(formValues(saved)); setFeedback('') }}>Cancel Changes</button>
        <button type="submit" className="onboarding-submit w-auto! px-6" disabled={!isDirty || saving || disabled}>
          {saving ? 'Saving…' : 'Save Changes'}
        </button>
      </div>
    </form>
  )
}

export default function WeddingSettingsPage({ weddingId, session, revalidating, onSignOut, onSessionExpired }: Props) {
  const { state, retry } = useWedding(weddingId, 'ADMIN', onSessionExpired)
  const [accessLost, setAccessLost] = useState(false)
  const workspace = `/workspace/${encodeURIComponent(weddingId)}`
  return (
    <div className="flex min-h-dvh flex-col md:grid md:grid-cols-[64px_minmax(0,1fr)] xl:grid-cols-[236px_minmax(0,1fr)]">
      <aside className="bg-sidebar-black p-3 text-white xl:p-4">
        <div className="hidden xl:block"><VivahOSLogo /></div>
        <nav aria-label="Workspace navigation" className="flex gap-2 md:flex-col xl:mt-8">
          <Link to={workspace} aria-label="Overview" title="Overview" className="flex min-h-10 items-center gap-3 rounded-full px-3 text-sm text-neutral-200 hover:bg-white/10 focus-visible:outline-2">
            <LayoutDashboard aria-hidden="true" className="size-4 shrink-0" /><span className="md:hidden xl:inline">Overview</span>
          </Link>
          <Link to={`${workspace}/settings`} aria-label="Settings" title="Settings" aria-current="page" className="flex min-h-10 items-center gap-3 rounded-full bg-white/15 px-3 text-sm font-semibold focus-visible:outline-2">
            <Settings aria-hidden="true" className="size-4 shrink-0 text-brand-coral" /><span className="md:hidden xl:inline">Settings</span>
          </Link>
        </nav>
      </aside>
      <div className="min-w-0">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline bg-surface-ivory px-4 py-4 sm:px-7">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-xl font-bold">Settings</h1>
            <span className="flex items-center gap-1 rounded-full border border-hairline bg-white px-2.5 py-1 text-xs font-medium text-ink-secondary"><LockKeyhole aria-hidden="true" className="size-3" /> Private Host Only</span>
          </div>
          <div className="flex max-w-full items-center gap-2">
            <span className="truncate text-sm text-ink-secondary">{session.user.name}</span>
            <button type="button" className="auth-button shrink-0" onClick={onSignOut} disabled={session.pendingLogout || revalidating}>
              {session.pendingLogout ? 'Signing out…' : 'Sign out'}
            </button>
          </div>
        </header>
        <main className="mx-auto max-w-[53rem] space-y-4 px-4 py-6 sm:px-6 sm:py-8">
          {session.message && <p role="alert" className="text-sm text-danger-text">{session.message}</p>}
          {accessLost ? <WeddingReadStatus error="Wedding settings are unavailable." />
            : state.status === 'ready' && state.wedding.myRole === 'ADMIN' ? (
              <SettingsForm initial={state.wedding} disabled={revalidating || session.pendingLogout} onAccessLost={(status) => {
                setAccessLost(true)
                if (status === 401) onSessionExpired()
              }} />
            ) : state.status === 'error' ? <WeddingReadStatus error={state.message} onRetry={state.retryable ? retry : undefined} />
              : <WeddingReadStatus />}
        </main>
      </div>
    </div>
  )
}
