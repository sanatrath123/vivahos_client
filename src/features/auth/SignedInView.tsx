import type { ReactNode } from 'react'
import { VivahOSLogo } from '../../components/common/VivahOSLogo'
import type { SessionState } from './sessionSlice'

type Props = {
  session: Extract<SessionState, { status: 'authenticated' }>
  revalidating: boolean
  onSignOut: () => void
  title: string
  children?: ReactNode
}

export function SignedInView({ session, revalidating, onSignOut, title, children }: Props) {
  return (
    <div className="min-h-dvh bg-canvas-sand">
      <header className="flex items-center justify-between gap-4 bg-sidebar-black px-5 py-4 sm:px-8">
        <VivahOSLogo />
        <button
          type="button"
          className="auth-button px-4"
          disabled={session.pendingLogout || revalidating}
          onClick={onSignOut}
        >
          {session.pendingLogout ? 'Signing out…' : 'Sign out'}
        </button>
      </header>
      <main className="mx-auto mt-8 max-w-2xl px-4 sm:mt-16">
        <section className="space-y-3 rounded-3xl border border-hairline bg-surface-ivory p-6 sm:p-10">
          <h1 className="font-display text-2xl font-bold break-words">{title}</h1>
          <p className="text-sm break-words text-ink-secondary">Signed in as {session.user.name}</p>
          {children}
          {session.message && <p role="alert" className="text-sm text-danger-text">{session.message}</p>}
        </section>
      </main>
    </div>
  )
}
