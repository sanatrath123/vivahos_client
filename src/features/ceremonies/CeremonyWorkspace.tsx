import { ArrowLeft, Plus } from 'lucide-react'
import { type ReactNode } from 'react'
import { Link } from 'react-router'
import { WeddingWorkspaceSidebar, weddingWorkspaceLayout } from '../../components/common/WeddingWorkspaceSidebar'
import type { Membership } from '../auth/authContract'
import type { SessionState } from '../auth/sessionSlice'

export type CeremonyWorkspaceProps = {
  membership: Membership
  session: Extract<SessionState, { status: 'authenticated' }>
  revalidating: boolean
  onSignOut: () => void
  onSessionExpired: () => void
}

export const actionButton = 'auth-button inline-flex w-fit gap-2 px-4 font-medium'
export const primaryButton = 'onboarding-submit inline-flex w-auto! gap-2 px-5'

export function CeremonyWorkspace({
  membership, session, revalidating, onSignOut, title, form, status, children,
}: CeremonyWorkspaceProps & { title: string; form?: boolean; status?: ReactNode; children: ReactNode }) {
  const root = `/workspace/${encodeURIComponent(membership.weddingId)}`
  const schedule = `${root}/ceremonies`
  const admin = membership.role === 'ADMIN'
  return (
    <div className={weddingWorkspaceLayout}>
      <WeddingWorkspaceSidebar workspace={root} admin={admin} />
      <div className="min-w-0">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline bg-surface-ivory px-4 py-4 sm:px-8">
          <div className="flex min-w-0 flex-wrap items-center gap-3">
            {form && <Link to={schedule} className="flex items-center gap-1.5 text-sm text-ink-secondary hover:underline"><ArrowLeft aria-hidden="true" className="size-4" />Ceremonies</Link>}
            <h1 className="font-display text-2xl font-bold tracking-tight">{title}</h1>
            {status}
            {!form && <p className="text-sm break-words text-ink-secondary">{membership.weddingTitle}</p>}
          </div>
          <div className="flex max-w-full flex-wrap items-center gap-2">
            {!form && admin && <Link to={`${schedule}/new`} className={primaryButton}><Plus aria-hidden="true" className="size-4" /> Add Ceremony</Link>}
            <span className="max-w-52 truncate text-sm text-ink-secondary">{session.user.name} · {admin ? 'Host Admin' : membership.role === 'MANAGER' ? 'Ceremony Manager' : 'Guest'}</span>
            <button type="button" className={actionButton} disabled={revalidating || session.pendingLogout} onClick={onSignOut}>
              {session.pendingLogout ? 'Signing out…' : 'Sign out'}
            </button>
          </div>
        </header>
        <main className="mx-auto max-w-[76rem] space-y-5 px-4 py-5 sm:px-8 sm:py-7">
          {session.message && <p role="alert" className="text-sm text-danger-text">{session.message}</p>}
          {children}
        </main>
      </div>
    </div>
  )
}
