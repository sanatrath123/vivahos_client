import { CalendarCheck, CreditCard, Image, Info, LockKeyhole, Shield } from 'lucide-react'
import { VivahOSLogo } from '../../components/common/VivahOSLogo'
import { clientEnv } from '../../config/clientEnv'
import { GoogleSignIn } from './GoogleSignIn'
import type { SessionState } from './sessionSlice'

const highlights = [
  {
    icon: CreditCard,
    title: 'Private Master Budget',
    description: '1–2 stage offline vendor ledger with rupee milestone tracking',
    tone: 'border-kpi-lavender/30 bg-kpi-lavender/15 text-kpi-lavender',
  },
  {
    icon: CalendarCheck,
    title: 'Ceremony Delegation',
    description: 'Scoped access for family managers to keep rituals on time',
    tone: 'border-brand-coral/30 bg-brand-coral/15 text-brand-coral',
  },
  {
    icon: Image,
    title: 'Shared Photo Vault',
    description: 'Full-resolution ceremony galleries organized by event',
    tone: 'border-kpi-marigold/30 bg-kpi-marigold/15 text-kpi-marigold',
  },
]

type Props = {
  session: Exclude<SessionState, { status: 'authenticated' }>
  invitation?: 'guest' | 'manager'
  onSignIn: (idToken: string) => void
  onRetry: () => void
}

export function LoginPage({ session, invitation, onSignIn, onRetry }: Props) {
  const busy = session.status === 'checking' || session.status === 'signing-in'
  let message = 'message' in session ? session.message : undefined
  if (session.status === 'unavailable' && !clientEnv.apiOrigin) {
    message = 'The VivahOS API address is missing or invalid. Check VITE_API_ORIGIN and restart the client.'
  } else if (session.status === 'anonymous' && !clientEnv.googleClientId) {
    message = 'The Google client ID is missing or invalid. Check VITE_GOOGLE_CLIENT_ID and restart the client.'
  }

  return (
    <div className="flex min-h-dvh flex-col bg-canvas-sand lg:grid lg:grid-cols-[45%_55%]">
      <aside className="flex flex-col bg-sidebar-black px-6 py-5 text-white lg:justify-between lg:p-[clamp(2rem,3.9vw,3.5rem)]">
        <VivahOSLogo />
        <div className="hidden max-w-120 py-16 lg:block">
          <p className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-xs font-semibold uppercase text-neutral-300">
            <span className="size-2 rounded-full bg-brand-coral" />
            Indian Wedding Operating System
          </p>
          <p className="font-display text-[clamp(1.875rem,3vw,2.5rem)] leading-[1.18] font-bold tracking-tight">
            Every ceremony, budget, and memory. One calm system.
          </p>
          <p className="mt-4 mb-10 text-[0.9375rem] leading-relaxed text-ink-inverse-muted">
            Private financial control for hosts. Scoped execution for ceremony managers.
          </p>
          <ul className="space-y-4">
            {highlights.map(({ icon: Icon, title, description, tone }) => (
              <li key={title} className="flex items-center gap-4 rounded-2xl border border-white/8 bg-white/2 p-3.5">
                <span className={`grid size-10 shrink-0 place-items-center rounded-full border ${tone}`}>
                  <Icon aria-hidden="true" className="size-5" />
                </span>
                <div>
                  <p className="font-display text-sm font-semibold">{title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-ink-inverse-muted">{description}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <p className="hidden text-xs text-ink-inverse-muted lg:block">VivahOS · Private Wedding Workspace · IST Timezone</p>
      </aside>

      <main id="main" className="flex flex-1 items-center justify-center px-4 py-8 sm:p-8">
        <div className="w-full max-w-110">
          <section aria-labelledby="login-heading" className="rounded-3xl border border-hairline bg-surface-ivory p-6 sm:p-10">
            <p className="mb-6 inline-flex items-center gap-1.5 rounded-full border border-hairline bg-white px-3 py-1 text-xs font-medium">
              <LockKeyhole aria-hidden="true" className="size-3.5 text-ink-secondary" />
              {invitation === 'guest' ? 'Guest Access' : invitation === 'manager' ? 'Manager Access' : 'Host & Manager Access'}
            </p>
            <h1 id="login-heading" className="font-display text-[1.625rem] leading-tight font-bold tracking-tight">Sign in to VivahOS</h1>
            <p className="mt-2 mb-8 text-sm leading-relaxed text-ink-secondary">
              {invitation
                ? `Use your Google account to continue with your ${invitation} invitation.`
                : 'Use your Google account to open your wedding workspace or start a new one.'}
            </p>
            {busy && (
              <p role="status" className="auth-button w-full text-ink-secondary">
                {session.status === 'checking' ? 'Checking your session…' : 'Signing in…'}
              </p>
            )}
            {session.status === 'unavailable' && clientEnv.apiOrigin && (
              <button type="button" className="auth-button w-full" onClick={onRetry}>
                Retry session check
              </button>
            )}
            {session.status === 'anonymous' && clientEnv.googleClientId && (
              <GoogleSignIn
                clientId={clientEnv.googleClientId}
                showOneTap={session.showOneTap === true && !invitation}
                onCredential={onSignIn}
              />
            )}
            {message && <p role="alert" className="mt-3 text-sm text-danger-text">{message}</p>}
            {!invitation && (
              <>
              
                <p className="mt-3.5 text-center text-xs leading-relaxed text-ink-secondary">
                  New host? Sign in to start setting up your wedding workspace.
                </p>
                <div className="my-6 h-px bg-hairline" />
                <div className="flex gap-3 rounded-[0.875rem] border border-hairline/75 bg-surface-subtle p-3.5">
                  <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-ink-secondary" />
                  <p className="text-[0.8125rem] leading-snug text-ink-secondary">
                    <strong className="font-medium text-ink-primary">Invited as a Guest?</strong> Open the WhatsApp invite link shared by your host.
                  </p>
                </div>
              </>
            )}
          </section>
          <p className="mt-4 flex items-center justify-center gap-1.5 text-center text-xs text-ink-secondary">
            <Shield aria-hidden="true" className="size-3.5 shrink-0" />
            Protected by Google OAuth · VivahOS stores zero passwords
          </p>
        </div>
      </main>
    </div>
  )
}
