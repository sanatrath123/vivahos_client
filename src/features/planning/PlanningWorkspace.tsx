import type { ReactNode } from 'react'
import { WeddingWorkspaceSidebar, weddingWorkspaceLayout } from '../../components/common/WeddingWorkspaceSidebar'
import type { CeremonyWorkspaceProps } from '../ceremonies/CeremonyWorkspace'

export type PlanningWorkspaceProps = CeremonyWorkspaceProps
export const panel = 'rounded-[20px] border border-hairline bg-surface-ivory'
export const pill = 'auth-button inline-flex w-fit gap-2 px-4 font-medium'
export const primary = 'onboarding-submit inline-flex w-auto! px-5'
export const tag = 'inline-flex w-fit rounded-full px-2.5 py-1 text-xs font-semibold'
export const green = 'bg-[#d9f2e1] text-[#196538]'
export const amber = 'bg-[#fdeecc] text-[#854909]'
export const red = 'bg-[#fce0e0] text-danger-text'
export const alertClass = 'rounded-xl border border-danger-text/50 bg-[#fef2f2] p-3 text-sm text-danger-text'
export const indiaTime = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' })
export const formatIst = (instant: string) => `${indiaTime.format(new Date(instant))} IST`

export function PlanningWorkspace({ membership, session, revalidating, onSignOut, title, actions, inert, children }: PlanningWorkspaceProps & {
  title: string; actions?: ReactNode; inert?: boolean; children: ReactNode
}) {
  const admin = membership.role === 'ADMIN'
  return (
    <div inert={inert} className={weddingWorkspaceLayout}>
      <WeddingWorkspaceSidebar workspace={`/workspace/${encodeURIComponent(membership.weddingId)}`} admin={admin} />
      <div className="min-w-0">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline bg-surface-ivory px-4 py-4 sm:px-8">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-display text-2xl font-bold tracking-tight">{title}</h1>
            {!admin && <span className={`${tag} bg-white text-ink-secondary`}>View only</span>}
          </div>
          <div className="flex max-w-full flex-wrap items-center gap-2">
            {actions}
            <span className="max-w-44 truncate text-sm text-ink-secondary">{session.user.name}</span>
            <button type="button" className={pill} onClick={onSignOut} disabled={revalidating || session.pendingLogout}>
              {session.pendingLogout ? 'Signing out…' : 'Sign out'}
            </button>
          </div>
        </header>
        <main className="mx-auto max-w-[82rem] space-y-5 px-4 py-5 sm:px-8 sm:py-7">
          {session.message && <p role="alert" className={alertClass}>{session.message}</p>}
          {children}
        </main>
      </div>
    </div>
  )
}
