import { useEffect, useState } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import { ApiError } from '../../api/request'
import { getCeremonies, type Ceremony } from './ceremonyApi'
import { CeremonyForm } from './CeremonyForm'
import { CeremonyBadge, CeremonyList } from './CeremonyList'
import { actionButton, CeremonyWorkspace, type CeremonyWorkspaceProps } from './CeremonyWorkspace'

type Schedule = { status: 'loading' } | { status: 'ready'; items: Ceremony[] } | { status: 'failed'; code?: number }
type Mode = 'list' | 'add' | 'edit'
const notices = new Set(['Ceremony created.', 'Ceremony updated.', 'Ceremony canceled.'])

export default function CeremonyPage(props: CeremonyWorkspaceProps & { mode: Mode }) {
  const { membership, onSessionExpired, mode, revalidating, session } = props
  const { ceremonyId } = useParams()
  const location = useLocation()
  const [schedule, setSchedule] = useState<Schedule>({ status: 'loading' })
  const [attempt, setAttempt] = useState(0)
  const root = `/workspace/${encodeURIComponent(membership.weddingId)}/ceremonies`
  const admin = membership.role === 'ADMIN'
  const manager = membership.role === 'MANAGER'
  const showSchedule = mode === 'list' || (mode === 'edit' && (admin || manager))

  useEffect(() => {
    if (!showSchedule) return
    const controller = new AbortController()
    void getCeremonies(membership.weddingId, controller.signal).then((items) => {
      if (!controller.signal.aborted) setSchedule({ status: 'ready', items })
    }).catch((error: unknown) => {
      if (controller.signal.aborted) return
      const code = error instanceof ApiError ? error.status : undefined
      if (code === 401) onSessionExpired()
      setSchedule({ status: 'failed', code })
    })
    return () => controller.abort()
  }, [attempt, membership.weddingId, onSessionExpired, showSchedule])

  const selected = mode === 'edit' && schedule.status === 'ready' ? schedule.items.find(({ _id }) => _id === ceremonyId) : undefined
  const allowed = mode === 'add' && admin || mode === 'edit' && (admin || manager) && selected?.canManage
  const title = mode === 'list' ? 'Ceremonies' : mode === 'add' ? 'Add Ceremony' : 'Edit Ceremony'
  const notice: unknown = location.state?.ceremonyNotice
  const confirmedNotice = typeof notice === 'string' && notices.has(notice) ? notice : undefined

  return (
    <CeremonyWorkspace {...props} title={title} form={mode !== 'list'}
      status={selected ? <CeremonyBadge status={selected.displayStatus} /> : undefined}>
      {allowed ? (
        <CeremonyForm weddingId={membership.weddingId} root={root} ceremony={selected} admin={admin}
          disabled={revalidating || session.pendingLogout} onSessionExpired={onSessionExpired} />
      ) : !showSchedule ? (
        <p role="alert" className="text-sm text-danger-text">Your account cannot {mode === 'add' ? 'create' : 'edit'} ceremonies.</p>
      ) : schedule.status === 'loading' ? (
        <p role="status" className="text-sm text-ink-secondary">Loading ceremonies…</p>
      ) : schedule.status === 'failed' ? (
        <div className="space-y-3">
          <p role="alert" className="text-sm text-danger-text">
            {schedule.code === 429 ? 'Too many requests. Wait a few minutes and try again.'
              : schedule.code === 403 || schedule.code === 404 ? 'Ceremonies are unavailable for this wedding.'
                : 'We couldn’t load the ceremonies. Try again.'}
          </p>
          <button type="button" className={actionButton} onClick={() => {
            setSchedule({ status: 'loading' })
            setAttempt((value) => value + 1)
          }}>Retry</button>
        </div>
      ) : mode === 'list' ? (
        <CeremonyList items={schedule.items} root={root} admin={admin} manager={manager} notice={confirmedNotice} />
      ) : (
        <div className="space-y-3">
          <p role="alert" className="text-sm text-danger-text">{selected ? 'Your account cannot edit this ceremony.' : 'This ceremony is unavailable.'}</p>
          <Link to={root} className={actionButton}>Back to ceremonies</Link>
        </div>
      )}
    </CeremonyWorkspace>
  )
}
