import type { ReactNode } from 'react'
import { VivahOSLogo } from '../../components/common/VivahOSLogo'
import { pill } from '../planning/PlanningWorkspace'

export function GuestFrame({ children, onSignOut, disabled }: { children: ReactNode; onSignOut?: () => void; disabled?: boolean }) {
  return (
    <div className="min-h-dvh bg-canvas-sand">
      <header className="flex flex-wrap items-center justify-between gap-3 bg-sidebar-black px-4 py-4 sm:px-8">
        <VivahOSLogo />
        {onSignOut && <button type="button" className={pill} disabled={disabled} onClick={onSignOut}>Sign out</button>}
      </header>
      <main className="mx-auto max-w-3xl space-y-5 px-4 py-6 sm:py-9">{children}</main>
    </div>
  )
}
