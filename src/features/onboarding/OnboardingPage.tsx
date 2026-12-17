import { zodResolver } from '@hookform/resolvers/zod'
import { ArrowRight, LockKeyhole, LogOut } from 'lucide-react'
import { useRef, useState, type ReactNode } from 'react'
import { useForm } from 'react-hook-form'
import { ApiError } from '../../api/request'
import { VivahOSLogo } from '../../components/common/VivahOSLogo'
import { formatBudgetInput } from '../../utils/weddingFields'
import type { SessionState } from '../auth/sessionSlice'
import { createWeddingWorkspace } from './onboardingApi'
import { hostSides, hostingSideLabels, type OnboardingRequest } from './onboardingContract'
import {
  onboardingFormField,
  onboardingFormSchema,
  type OnboardingFormValues,
} from './onboardingForm'

type Props = {
  session: Extract<SessionState, { status: 'authenticated' }>
  revalidating: boolean
  onSignOut: () => void
  onRefreshSession: (createWorkspace?: () => Promise<void>) => Promise<boolean>
}

function Field({ name, label, error, hint, children }: {
  name: keyof OnboardingFormValues
  label: string
  error?: string
  hint?: ReactNode
  children: ReactNode
}) {
  return (
    <div className="min-w-0">
      <label htmlFor={name} className="onboarding-label">{label}</label>
      {children}
      {hint && <p id={`${name}-hint`} className="mt-1.5 text-xs leading-relaxed text-ink-secondary">{hint}</p>}
      {error && <p id={`${name}-error`} className="mt-1.5 text-sm text-danger-text">{error}</p>}
    </div>
  )
}

export function OnboardingPage({ session, revalidating, onSignOut, onRefreshSession }: Props) {
  const busy = useRef(false)
  const [working, setWorking] = useState(false)
  const [created, setCreated] = useState(false)
  const { register, handleSubmit, setError, clearErrors, setValue, formState: { errors } } =
    useForm<OnboardingFormValues, unknown, OnboardingRequest>({
      resolver: zodResolver(onboardingFormSchema),
      defaultValues: { brideName: '', groomName: '', title: '', primaryDate: '', masterBudget: '', adminPhone: '' },
    })
  const budget = register('masterBudget')
  const initials = session.user.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()

  function fieldProps(name: keyof OnboardingFormValues, hasHint = false) {
    const description = [hasHint && `${name}-hint`, errors[name] && `${name}-error`].filter(Boolean).join(' ')
    return { id: name, 'aria-invalid': Boolean(errors[name]), 'aria-describedby': description || undefined }
  }

  async function finishSetup(values?: OnboardingRequest) {
    if (busy.current || revalidating || session.pendingLogout) return
    busy.current = true
    setWorking(true)
    clearErrors()

    let confirmed = created
    let duplicate = false
    try {
      const ready = await onRefreshSession(values && !confirmed ? async () => {
        try {
          await createWeddingWorkspace(values)
          confirmed = true
          setCreated(true)
        } catch (error) {
          if (!(error instanceof ApiError && error.status === 409 && error.code === 'ALREADY_EXISTS')) throw error
          duplicate = true
        }
      } : undefined)

      if (!ready) {
        const message = confirmed ? 'Your workspace was created. Retry the session check to open it.'
          : duplicate ? 'You already have a wedding workspace. Retry setup to reconnect to it.'
            : 'The session is still updating. Try again.'
        setError('root', { message })
      }
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) return
      if (error instanceof ApiError && error.status === 400 && error.code === 'VALIDATION_ERROR') {
        for (const detail of error.details ?? []) {
          const field = onboardingFormField.safeParse(detail.field)
          if (field.success) setError(field.data, { type: 'server', message: 'Check this value and try again.' })
        }
        setError('root', { message: 'Check your details and try again.' })
      } else {
        const message = error instanceof ApiError && error.status === 429
          ? 'Too many requests. Wait a few minutes and try again.'
          : confirmed ? 'Your workspace was created. Retry the session check to open it.'
            : 'We couldn’t confirm setup. Your entries are still here. Try again.'
        setError('root', { message })
      }
    } finally {
      busy.current = false
      setWorking(false)
    }
  }

  const disabled = working || session.pendingLogout || revalidating

  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex flex-wrap items-center justify-between gap-3 bg-sidebar-black px-4 py-3 sm:px-8">
        <VivahOSLogo />
        <div className="flex max-w-full items-center gap-2 rounded-full border border-white/10 bg-white/5 py-1 pl-2 pr-3">
          <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-full bg-[#ac3617] text-xs font-semibold text-white">{initials}</span>
          <span className="min-w-0 truncate text-xs font-medium text-neutral-200 sm:text-sm">{session.user.email}</span>
          <button
            type="button"
            disabled={disabled}
            onClick={onSignOut}
            className="flex shrink-0 items-center gap-1 whitespace-nowrap border-l border-white/10 pl-2 text-xs text-neutral-200 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60"
          >
            {session.pendingLogout ? 'Signing out…' : 'Sign out'}
            <LogOut aria-hidden="true" className="size-3" />
          </button>
        </div>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center px-4 py-8 sm:px-6 sm:py-12">
        <section aria-labelledby="onboarding-heading" className="w-full max-w-155 rounded-3xl border border-hairline bg-surface-ivory p-5 sm:p-8">
          <h1 id="onboarding-heading" className="font-display text-2xl leading-tight font-bold tracking-tight">Create your wedding workspace</h1>
          <p className="mt-1 text-sm leading-relaxed text-ink-secondary">Enter your wedding details and private Master Budget to get started.</p>
          {session.message && <p role="alert" className="mt-3 text-sm text-danger-text">{session.message}</p>}

          <form noValidate onSubmit={handleSubmit((values) => finishSetup(values))} className="mt-5 space-y-5" aria-busy={working}>
            <fieldset disabled={disabled || created} className="m-0 min-w-0 space-y-4 border-0 p-0">
              <div className="grid gap-4 sm:grid-cols-2">
                <Field name="brideName" label="Bride’s name" error={errors.brideName?.message}>
                  <input {...register('brideName')} {...fieldProps('brideName')} className="onboarding-input" maxLength={80} required />
                </Field>
                <Field name="groomName" label="Groom’s name" error={errors.groomName?.message}>
                  <input {...register('groomName')} {...fieldProps('groomName')} className="onboarding-input" maxLength={80} required />
                </Field>
              </div>
              <Field name="title" label="Wedding title" error={errors.title?.message}>
                <input {...register('title')} {...fieldProps('title')} className="onboarding-input" maxLength={150} required />
              </Field>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field name="primaryDate" label="Primary wedding date (IST)" error={errors.primaryDate?.message}>
                  <input type="date" {...register('primaryDate')} {...fieldProps('primaryDate')} className="onboarding-input" required />
                </Field>
                <Field name="masterBudget" label="Master Budget (INR)" error={errors.masterBudget?.message} hint={
                  <span className="flex gap-1.5"><LockKeyhole aria-hidden="true" className="mt-0.5 size-3 shrink-0" />Visible only to you.</span>
                }>
                  <div className="relative">
                    <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm font-semibold">₹</span>
                    <input
                      {...budget}
                      {...fieldProps('masterBudget', true)}
                      className="onboarding-input pl-8 tabular-nums"
                      inputMode="decimal"
                      required
                      onBlur={(event) => {
                        setValue('masterBudget', formatBudgetInput(event.currentTarget.value))
                        void budget.onBlur(event)
                      }}
                    />
                  </div>
                </Field>
              </div>
              <div className="grid gap-4 border-t border-hairline pt-4 sm:grid-cols-2">
                <Field name="adminPhone" label="Host mobile number" error={errors.adminPhone?.message}>
                  <div className="relative">
                    <span aria-hidden="true" className="pointer-events-none absolute inset-y-px left-px flex items-center rounded-l-lg border-r border-hairline px-3 text-xs font-medium text-ink-secondary">+91</span>
                    <input type="tel" autoComplete="tel-national" {...register('adminPhone')} {...fieldProps('adminPhone')} className="onboarding-input pl-14" required />
                  </div>
                </Field>
                <fieldset className="m-0 min-w-0 border-0 p-0" aria-describedby={errors.hostSide ? 'hostSide-error' : undefined}>
                  <legend className="onboarding-label">Hosting side</legend>
                  <div className="grid min-h-11 grid-cols-3 gap-1 rounded-lg border border-hairline bg-white p-1">
                    {hostSides.map((side) => (
                      <label key={side} className="relative grid cursor-pointer place-items-stretch">
                        <input
                          type="radio"
                          value={side}
                          {...register('hostSide')}
                          aria-invalid={Boolean(errors.hostSide)}
                          aria-describedby={errors.hostSide ? 'hostSide-error' : undefined}
                          className="peer sr-only"
                          required
                        />
                        <span className="grid place-items-center rounded-md px-1.5 py-1 text-center text-xs leading-tight text-ink-secondary peer-checked:bg-sidebar-black peer-checked:font-semibold peer-checked:text-white peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ink-primary">{hostingSideLabels[side]}</span>
                      </label>
                    ))}
                  </div>
                  {errors.hostSide && <p id="hostSide-error" className="mt-1.5 text-sm text-danger-text">{errors.hostSide.message}</p>}
                </fieldset>
              </div>
            </fieldset>
            {errors.root?.message && <p role="alert" className="text-sm text-danger-text">{errors.root.message}</p>}
            {working && <p role="status" className="sr-only">{created ? 'Checking your session…' : 'Launching your wedding workspace…'}</p>}
            {created ? (
              <button type="button" disabled={disabled} className="onboarding-submit" onClick={() => { void finishSetup() }}>
                {working ? 'Checking your session…' : 'Retry session check'}
              </button>
            ) : (
              <button type="submit" disabled={disabled} className="onboarding-submit">
                {working ? 'Launching your wedding workspace…' : 'Launch Wedding Workspace'}
                <ArrowRight aria-hidden="true" className="size-4" />
              </button>
            )}
          </form>
        </section>
        <p className="mt-4 text-center text-xs leading-relaxed text-ink-secondary">One private workspace per host · Dates displayed in IST</p>
      </main>
    </div>
  )
}
