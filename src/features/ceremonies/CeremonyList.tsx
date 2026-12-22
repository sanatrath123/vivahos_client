import { ArrowUpRight, CalendarDays, Clock3, Eye, MapPin, Pencil, Plus, UserRound } from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router'
import type { Ceremony, CeremonyDisplayStatus } from './ceremonyApi'
import { CeremonyCoverImage } from './CeremonyCoverImage'
import { displaySchedule } from './ceremonySchedule'
import { actionButton, primaryButton } from './CeremonyWorkspace'

const statusView: Record<CeremonyDisplayStatus, { label: string; colors: string }> = {
  UPCOMING: { label: 'Upcoming', colors: 'bg-[#fdeecc] text-[#854909]' },
  COMPLETED: { label: 'Completed', colors: 'bg-[#d9f2e1] text-[#1e7e45]' },
  CANCELED: { label: 'Canceled', colors: 'bg-[#fce0e0] text-danger-text' },
}
const statuses: CeremonyDisplayStatus[] = ['UPCOMING', 'COMPLETED', 'CANCELED']
type Filter = 'all' | 'assigned' | CeremonyDisplayStatus

export function CeremonyBadge({ status }: { status: CeremonyDisplayStatus }) {
  const { label, colors } = statusView[status]
  return <span className={`inline-flex w-fit shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold ${colors}`}>{label}</span>
}

function CeremonyCard({ item, admin, assigned, editable, root }: {
  item: Ceremony; admin: boolean; assigned: boolean; editable: boolean; root: string
}) {
  return (
    <article className={`flex min-w-0 flex-col overflow-hidden rounded-[20px] border border-hairline bg-surface-ivory ${admin ? '' : 'gap-5 p-4 sm:flex-row sm:p-6'}`}>
      <div className={`relative aspect-video shrink-0 overflow-hidden bg-surface-subtle ${admin ? 'w-full' : 'rounded-xl sm:aspect-auto sm:w-40 lg:w-52 xl:w-56'}`}>
        <CeremonyCoverImage key={item.coverImageUrl} url={item.coverImageUrl} />
        {admin && <div className="absolute top-3 right-3"><CeremonyBadge status={item.displayStatus} /></div>}
      </div>
      <div className={`flex min-w-0 flex-1 flex-col gap-3 ${admin ? 'p-5' : ''}`}>
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <h2 className="font-display text-lg font-bold break-words">{item.name}</h2>
            {assigned && <span className="rounded-full bg-[#fce4d9] px-2.5 py-1 text-xs font-semibold text-[#873616]">Assigned to You</span>}
          </div>
          {!admin && <CeremonyBadge status={item.displayStatus} />}
        </div>
        <p className="flex items-start gap-2 text-sm text-ink-secondary"><CalendarDays aria-hidden="true" className="mt-0.5 size-4 shrink-0" />{displaySchedule(item.startTime, item.endTime)}</p>
        <div className="flex items-start gap-2 text-sm">
          <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-ink-secondary" />
          <div className="min-w-0">
            <p className="break-words">{item.venueName}</p>
            <a href={item.googleMapsUrl} target="_blank" rel="noreferrer" className="mt-1 inline-flex items-center gap-1 font-medium text-[#983912] hover:underline">
              View on Maps <ArrowUpRight aria-hidden="true" className="size-3" />
            </a>
          </div>
        </div>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-hairline pt-3">
          <p className="flex min-w-0 items-start gap-2 text-sm break-words"><UserRound aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-ink-secondary" />
            <span>Manager: {item.assignedManager?.name ?? 'Unassigned'}</span>
          </p>
          {editable ? <Link to={`${root}/${item._id}/edit`} aria-label={`Edit Ceremony: ${item.name}`} className={actionButton}>
            <Pencil aria-hidden="true" className="size-3.5" /> Edit Ceremony
          </Link> : <span className="inline-flex items-center gap-1.5 text-xs text-ink-secondary"><Eye aria-hidden="true" className="size-4" /> View only</span>}
        </div>
      </div>
    </article>
  )
}

export function CeremonyList({ items, root, admin, manager, notice }: {
  items: Ceremony[]; root: string; admin: boolean; manager: boolean; notice?: string
}) {
  const [filter, setFilter] = useState<Filter>('all')
  const options: { value: Filter; label: string; count: number }[] = [
    { value: 'all', label: 'All', count: items.length },
    ...(manager ? [{ value: 'assigned' as const, label: 'Assigned to Me', count: items.filter(({ canManage }) => canManage).length }] : []),
    ...statuses.map((value) => ({ value, label: statusView[value].label, count: items.filter(({ displayStatus }) => displayStatus === value).length })),
  ]
  const visible = items.filter((item) => filter === 'all' || (filter === 'assigned' ? item.canManage : item.displayStatus === filter))
  return (
    <>
      {notice && <p role="status" className="rounded-xl border border-hairline bg-surface-ivory px-4 py-3 text-sm font-medium text-[#1e7e45]">{notice}</p>}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Filter ceremonies" className="flex flex-wrap gap-2">
          {options.map(({ value, label, count }) => (
            <button type="button" key={value} aria-pressed={filter === value} onClick={() => setFilter(value)}
              className={`rounded-full border px-3.5 py-2 text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 ${filter === value ? 'border-sidebar-black bg-sidebar-black text-white' : 'border-hairline bg-white hover:bg-surface-ivory'}`}>
              {label} ({count})
            </button>
          ))}
        </div>
        <p className="flex items-center gap-1.5 text-xs text-ink-secondary"><Clock3 aria-hidden="true" className="size-4" /> All times in IST</p>
      </div>
      {visible.length ? (
        <div className={admin ? 'grid gap-4 sm:grid-cols-2 2xl:grid-cols-3' : 'grid gap-4'}>
          {visible.map((item) => <CeremonyCard key={item._id} item={item} root={root} admin={admin}
            assigned={manager && item.canManage} editable={(admin || manager) && item.canManage} />)}
        </div>
      ) : (
        <section className="grid place-items-center gap-3 rounded-[20px] border border-hairline bg-surface-ivory px-5 py-12 text-center">
          <CalendarDays aria-hidden="true" className="size-8 text-ink-secondary" />
          <h2 className="font-display text-lg font-bold">{items.length ? 'No ceremonies match this filter' : 'No ceremonies scheduled'}</h2>
          {items.length ? <button type="button" className={actionButton} onClick={() => setFilter('all')}>Show all ceremonies</button>
            : admin && <Link to={`${root}/new`} className={primaryButton}><Plus aria-hidden="true" className="size-4" /> Add Ceremony</Link>}
        </section>
      )}
    </>
  )
}
