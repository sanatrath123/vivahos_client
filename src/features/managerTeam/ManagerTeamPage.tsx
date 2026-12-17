import { Copy, LayoutDashboard, Link as LinkIcon, RotateCcw, Settings, ShieldCheck, UserRoundMinus, UsersRound } from 'lucide-react'
import { useEffect, useRef, useState, type MouseEvent } from 'react'
import { Link } from 'react-router'
import { ApiError } from '../../api/request'
import { VivahOSLogo } from '../../components/common/VivahOSLogo'
import type { SessionState } from '../auth/sessionSlice'
import { ManagerConfirmation, type Confirmation } from './ManagerConfirmation'
import { getManagers, removeManager, resetManagerInvite, type Manager, type ManagerTeam } from './managerTeamApi'

type Props = {
  weddingId: string
  session: Extract<SessionState, { status: 'authenticated' }>
  revalidating: boolean
  onSignOut: () => void
  onSessionExpired: () => void
}

const limitMessage = 'Too many requests. Wait a few minutes and try again.'
const pill = 'auth-button gap-1.5 px-4'
const primary = 'onboarding-submit w-auto! gap-1.5 px-4'

function ManagerRow({ manager, disabled, onRemove }: {
  manager: Manager
  disabled: boolean
  onRemove: (event: MouseEvent<HTMLButtonElement>) => void
}) {
  const initials = manager.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join('').toUpperCase()
  return (
    <li className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-hairline bg-white p-3.5 sm:items-center">
      <div className="flex min-w-0 items-center gap-3">
        <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-surface-subtle text-xs font-bold">{initials}</span>
        <div className="min-w-0">
          <p className="text-sm font-semibold break-words">{manager.name}</p>
          <p className="text-xs break-words text-ink-secondary">{manager.email}</p>
        </div>
      </div>
      <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:flex-1">
        <span className="text-xs text-ink-secondary">Assigned:</span>
        {manager.assignedCeremonies.length ? manager.assignedCeremonies.map((ceremony) => (
          <span key={ceremony._id} className="max-w-full rounded-full border border-hairline bg-surface-subtle px-2.5 py-1 text-xs break-words">{ceremony.name}</span>
        )) : <span className="text-xs text-ink-secondary">No ceremonies</span>}
      </div>
      <button type="button" aria-label={`Remove ${manager.name}`} disabled={disabled} onClick={onRemove} className={`${pill} text-danger-text`}>
        <UserRoundMinus aria-hidden="true" className="size-4" /> Remove
      </button>
    </li>
  )
}

export default function ManagerTeamPage({ weddingId, session, revalidating, onSignOut, onSessionExpired }: Props) {
  const [team, setTeam] = useState<ManagerTeam | null>(null)
  const [loadError, setLoadError] = useState('')
  const [notice, setNotice] = useState<{ text: string; failed?: boolean }>()
  const [accessLost, setAccessLost] = useState(false)
  const [attempt, setAttempt] = useState(0)
  const [confirmation, setConfirmation] = useState<Confirmation | null>(null)
  const [actionError, setActionError] = useState('')
  const [linkUnconfirmed, setLinkUnconfirmed] = useState(false)
  const [busy, setBusy] = useState(false)
  const [copying, setCopying] = useState(false)
  const [copied, setCopied] = useState(false)
  const mutation = useRef<AbortController | null>(null)
  const copyPending = useRef(false)
  const trigger = useRef<HTMLButtonElement | null>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const workspace = `/workspace/${encodeURIComponent(weddingId)}`
  const disabled = busy || copying || revalidating || session.pendingLogout

  useEffect(() => {
    const controller = new AbortController()
    setLoadError('')
    void getManagers(weddingId, controller.signal).then((data) => {
      if (controller.signal.aborted) return
      setTeam(data)
      setLinkUnconfirmed(false)
      setCopied(false)
    }).catch((error: unknown) => {
      if (controller.signal.aborted) return
      const status = error instanceof ApiError ? error.status : undefined
      if (status === 401) onSessionExpired()
      if (status === 401 || status === 403 || status === 404) setAccessLost(true)
      else setLoadError(status === 429 ? limitMessage : 'We couldn’t load the Manager team. Try again.')
    })
    return () => controller.abort()
  }, [attempt, onSessionExpired, weddingId])
  useEffect(() => () => mutation.current?.abort(), [])

  useEffect(() => {
    if (confirmation || !trigger.current) return
    if (trigger.current.isConnected && !trigger.current.disabled) trigger.current.focus()
    else heading.current?.focus()
    trigger.current = null
  }, [confirmation])

  function open(event: MouseEvent<HTMLButtonElement>, next: Confirmation) {
    trigger.current = event.currentTarget
    setActionError('')
    setNotice(undefined)
    setConfirmation(next)
  }

  async function copy() {
    if (!team || linkUnconfirmed || disabled || copyPending.current) return
    copyPending.current = true
    setCopying(true)
    try {
      await navigator.clipboard.writeText(team.managerInviteUrl)
      setCopied(true)
      setNotice({ text: 'Manager invite link copied.' })
    } catch {
      setCopied(false)
      setNotice({ text: 'We couldn’t copy the link. Select and copy the address directly.', failed: true })
    } finally {
      copyPending.current = false
      setCopying(false)
    }
  }

  async function confirm() {
    if (!confirmation || mutation.current || disabled) return
    const controller = new AbortController()
    mutation.current = controller
    setBusy(true)
    setActionError('')
    try {
      if (confirmation.kind === 'reset') {
        const data = await resetManagerInvite(weddingId, controller.signal)
        if (controller.signal.aborted) return
        setTeam((current) => current && { ...current, ...data })
        setLinkUnconfirmed(false)
        setCopied(false)
        setNotice({ text: 'Invite link reset. The previous link is invalid.' })
      } else {
        const { removedManagerId } = await removeManager(weddingId, confirmation.manager._id, controller.signal)
        if (controller.signal.aborted) return
        setTeam((current) => current && { ...current, managers: current.managers.filter(({ _id }) => _id !== removedManagerId) })
        setNotice({ text: 'Manager removed and active sessions revoked.' })
      }
      setConfirmation(null)
    } catch (error) {
      if (controller.signal.aborted) return
      const status = error instanceof ApiError ? error.status : undefined
      if (status === 401 || status === 403) {
        setAccessLost(true)
        setTeam(null)
        setConfirmation(null)
        if (status === 401) onSessionExpired()
        return
      }
      if (confirmation.kind === 'reset' && (status === undefined || status >= 500 || status === 200)) {
        setLinkUnconfirmed(true)
        setCopied(false)
      }
      setActionError(status === 429 ? limitMessage : confirmation.kind === 'reset'
        ? 'We couldn’t confirm the reset. Try again or refresh the invite link before sharing it.'
        : 'We couldn’t confirm removal. Retry to finish revoking this Manager’s access.')
    } finally {
      mutation.current = null
      if (!controller.signal.aborted) setBusy(false)
    }
  }

  return (
    <>
      <div inert={Boolean(confirmation)} className="flex min-h-dvh flex-col md:grid md:grid-cols-[64px_minmax(0,1fr)] xl:grid-cols-[236px_minmax(0,1fr)]">
        <aside className="bg-sidebar-black p-3 text-white xl:p-4">
          <div className="hidden xl:block"><VivahOSLogo /></div>
          <nav aria-label="Workspace navigation" className="flex flex-wrap gap-2 md:flex-col xl:mt-8">
            {[
              { to: workspace, name: 'Overview', icon: LayoutDashboard },
              { to: `${workspace}/managers`, name: 'Managers', icon: UsersRound },
              { to: `${workspace}/settings`, name: 'Settings', icon: Settings },
            ].map(({ to, name, icon: Icon }) => (
              <Link key={name} to={to} aria-label={name} title={name} aria-current={name === 'Managers' ? 'page' : undefined}
                className={`flex min-h-10 items-center gap-3 rounded-full px-3 text-sm text-white hover:bg-white/10 focus-visible:outline-2 ${name === 'Managers' ? 'bg-white/15 font-semibold' : ''}`}>
                <Icon aria-hidden="true" className={`size-4 shrink-0 ${name === 'Managers' ? 'text-brand-coral' : ''}`} />
                <span className="md:hidden xl:inline">{name}</span>
              </Link>
            ))}
          </nav>
        </aside>
        <div className="min-w-0">
          <header className="flex flex-wrap items-center justify-between gap-3 border-b border-hairline bg-surface-ivory px-4 py-4 sm:px-7">
            <div className="flex flex-wrap items-center gap-3">
              <h1 ref={heading} tabIndex={-1} className="font-display text-xl font-bold">Managers</h1>
              <span className="rounded-full border border-hairline bg-white px-2.5 py-1 text-xs text-ink-secondary">Private · Host Only</span>
            </div>
            <div className="flex max-w-full items-center gap-3">
              <span className="truncate text-sm text-ink-secondary">{session.user.name}</span>
              <button type="button" className={`${pill} shrink-0`} onClick={onSignOut} disabled={disabled}>{session.pendingLogout ? 'Signing out…' : 'Sign out'}</button>
            </div>
          </header>
          <main className="mx-auto max-w-[57rem] space-y-5 px-4 py-6 sm:px-6 sm:py-8">
            {session.message && <p role="alert" className="text-sm text-danger-text">{session.message}</p>}
            {notice && !accessLost && (
              <div className="flex items-center justify-between gap-3 rounded-xl border border-hairline bg-surface-ivory p-3 text-sm">
                <p role={notice.failed ? 'alert' : 'status'} className={notice.failed ? 'text-danger-text' : 'text-ink-primary'}>{notice.text}</p>
                <button type="button" className={pill} onClick={() => setNotice(undefined)}>Dismiss</button>
              </div>
            )}
            {accessLost ? <p role="alert" className="text-sm text-danger-text">Manager settings are unavailable.</p>
              : loadError ? (
                <div className="space-y-3">
                  <p role="alert" className="text-sm text-danger-text">{loadError}</p>
                  <button type="button" className={pill} onClick={() => setAttempt((n) => n + 1)}>Retry</button>
                </div>
              ) : team ? (
                <>
                  <section className="space-y-4 rounded-[20px] border border-hairline bg-surface-ivory p-4 sm:p-6">
                    <div className="flex flex-wrap items-start justify-between gap-3 border-b border-hairline pb-4">
                      <div><h2 className="font-display text-base font-semibold">Shared Manager Invite Link</h2><p className="mt-1 text-sm text-ink-secondary">Share this link with the people coordinating your ceremonies.</p></div>
                      {!linkUnconfirmed && <span className="rounded-full border border-hairline bg-white px-2.5 py-1 text-xs font-medium">Active Link</span>}
                    </div>
                    {linkUnconfirmed ? (
                      <div className="space-y-2"><p role="alert" className="text-sm text-danger-text">Refresh the invite link before sharing it.</p>
                        <button type="button" className={pill} disabled={disabled}
                          onClick={() => { setTeam(null); setAttempt((n) => n + 1) }}>Refresh invite link</button>
                      </div>
                    ) : (
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="flex min-w-0 basis-full items-center gap-2 rounded-lg border border-hairline bg-white px-3 sm:min-w-52 sm:flex-1">
                          <LinkIcon aria-hidden="true" className="size-4 shrink-0 text-ink-secondary" />
                          <input aria-label="Shared Manager invite link" readOnly value={team.managerInviteUrl} className="h-11 w-full min-w-0 text-sm focus-visible:outline-2 focus-visible:outline-brand-coral" />
                        </div>
                        <button type="button" className={primary} disabled={disabled} onClick={() => { void copy() }}>
                          <Copy aria-hidden="true" className="size-4" /> {copying ? 'Copying…' : copied ? 'Copied' : 'Copy Link'}
                        </button>
                        <button type="button" className={pill} disabled={disabled} onClick={(event) => open(event, { kind: 'reset' })}>
                          <RotateCcw aria-hidden="true" className="size-4" /> Reset Link
                        </button>
                      </div>
                    )}
                    <p className="text-xs leading-relaxed text-ink-secondary">Resetting the link invalidates the previous one immediately.</p>
                  </section>
                  <section className="space-y-4 rounded-[20px] border border-hairline bg-surface-ivory p-4 sm:p-6">
                    <div className="border-b border-hairline pb-4">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h2 className="font-display text-base font-semibold">Ceremony Managers</h2>
                        <span className="rounded-full border border-hairline bg-white px-2.5 py-1 text-xs tabular-nums">{team.managers.length} Active</span>
                      </div>
                      <p className="mt-1 text-sm text-ink-secondary">Ceremony assignments are read-only here.</p>
                    </div>
                    {team.managers.length ? (
                      <ul className="space-y-2.5">{team.managers.map((manager) => (
                        <ManagerRow key={manager._id} manager={manager} disabled={disabled} onRemove={(event) => open(event, { kind: 'remove', manager })} />
                      ))}</ul>
                    ) : (
                      <div className="grid justify-items-center gap-3 rounded-xl border border-hairline bg-white p-6 text-center">
                        <UsersRound aria-hidden="true" className="size-7 text-brand-coral" />
                        <h3 className="font-display text-sm font-semibold">No Managers added yet</h3>
                        <p className="text-sm text-ink-secondary">Share the invite link to add your first Manager.</p>
                        <button type="button" className={primary} disabled={disabled || linkUnconfirmed} onClick={() => { void copy() }}>Copy Invite Link</button>
                      </div>
                    )}
                    <p className="flex items-start gap-2 text-xs text-ink-secondary"><ShieldCheck aria-hidden="true" className="size-4 shrink-0" /> Removing a Manager revokes their access and active sessions.</p>
                  </section>
                </>
              ) : <p role="status" className="text-sm text-ink-secondary">Loading Manager team…</p>}
          </main>
        </div>
      </div>
      {confirmation && <ManagerConfirmation confirmation={confirmation} busy={busy} error={actionError}
        onCancel={() => setConfirmation(null)} onConfirm={() => { void confirm() }} />}
    </>
  )
}
