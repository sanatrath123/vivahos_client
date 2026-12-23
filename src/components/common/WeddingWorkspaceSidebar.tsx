import { CalendarDays, LayoutDashboard, Menu, Settings, UsersRound, Wallet, X } from 'lucide-react'
import { useId } from 'react'
import { NavLink } from 'react-router'
import { VivahOSLogo } from './VivahOSLogo'

export const weddingWorkspaceLayout = 'min-h-dvh bg-canvas-sand md:grid md:grid-cols-[64px_minmax(0,1fr)] xl:grid-cols-[236px_minmax(0,1fr)]'

export function WeddingWorkspaceSidebar({ workspace, admin }: { workspace: string; admin: boolean }) {
  const drawer = useId()
  const links = [
    { path: workspace, label: 'Overview', icon: LayoutDashboard, end: true },
    { path: `${workspace}/ceremonies`, label: 'Ceremonies', icon: CalendarDays, end: false },
    { path: `${workspace}/guests`, label: 'Guest List', icon: UsersRound, end: true },
    ...(admin ? [
      { path: `${workspace}/budget`, label: 'Budget & Vendors', icon: Wallet, end: true },
      { path: `${workspace}/managers`, label: 'Managers', icon: UsersRound, end: true },
      { path: `${workspace}/settings`, label: 'Settings', icon: Settings, end: true },
    ] : []),
  ]
  const navigation = (
    <nav aria-label="Workspace navigation" className="flex flex-col gap-2">
      {links.map(({ path, label, icon: Icon, end }) => (
        <NavLink key={path} to={path} end={end} aria-label={label} title={label} className={({ isActive }) => (
          `flex min-h-10 items-center gap-2 rounded-full px-2.5 text-sm focus-visible:outline-2 focus-visible:outline-white md:justify-center xl:justify-start xl:px-3 ${isActive ? 'bg-white font-semibold text-ink-primary' : 'text-neutral-200 hover:bg-white/10'}`
        )}>
          <Icon aria-hidden="true" className="size-4 shrink-0" />
          <span className="md:sr-only xl:not-sr-only">{label}</span>
        </NavLink>
      ))}
    </nav>
  )
  return (
    <aside className="bg-sidebar-black p-3 text-white md:sticky md:top-0 md:h-dvh xl:p-4">
      <div className="flex items-center justify-between gap-2 md:hidden">
        <VivahOSLogo />
        <button type="button" aria-label="Open workspace navigation" popoverTarget={drawer}
          className="grid size-10 place-items-center rounded-lg hover:bg-white/10 focus-visible:outline-2">
          <Menu aria-hidden="true" className="size-5" />
        </button>
      </div>
      <div id={drawer} popover="auto" aria-label="Wedding workspace" className="fixed inset-y-0 inset-s-0 inset-e-auto m-0 h-dvh w-64 max-w-[85vw] bg-sidebar-black p-4 text-white backdrop:bg-black/45 md:hidden">
        <div className="mb-8 flex items-center justify-between">
          <VivahOSLogo />
          <button type="button" aria-label="Close workspace navigation" popoverTarget={drawer} popoverTargetAction="hide"
            className="grid size-10 place-items-center rounded-lg hover:bg-white/10 focus-visible:outline-2">
            <X aria-hidden="true" className="size-5" />
          </button>
        </div>
        {navigation}
      </div>
      <div className="hidden md:block">
        <div className="mb-8 hidden xl:block"><VivahOSLogo /></div>
        {navigation}
      </div>
    </aside>
  )
}
