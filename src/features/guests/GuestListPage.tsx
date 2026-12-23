import { FileUp, Plus, Search, Trash2 } from 'lucide-react'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { ApiError } from '../../api/request'
import { PlanningDialog } from '../planning/PlanningDialog'
import { alertClass, amber, green, panel, pill, PlanningWorkspace, primary, red, tag, type PlanningWorkspaceProps } from '../planning/PlanningWorkspace'
import { planningError, usePlanningMutation, usePlanningRead } from '../planning/usePlanningRequest'
import { addGuest, deleteGuest, getGuestList, getGuestSummary, guestInput, importGuests, normalizePhone, rsvpStatuses, type Guest, type RsvpStatus } from './guestApi'
import { GuestInvitationSection } from './GuestInvitationSection'
import type { ParsedGuests } from './parseGuestFile'

const labels = { ATTENDING: 'Attending', PENDING: 'Pending', DECLINED: 'Declined' }
const statusColors = { ATTENDING: green, PENDING: amber, DECLINED: red }
type Dialog = { kind: 'add' | 'import' } | { kind: 'remove'; guest: Guest }

function ImportForm({ busy, onImport }: { busy: boolean; onImport: (parsed: ParsedGuests) => void }) {
  const [file, setFile] = useState<File>()
  const [parsed, setParsed] = useState<ParsedGuests>()
  const [error, setError] = useState('')
  const [parsing, setParsing] = useState(false)
  async function choose(next?: File) {
    setFile(next)
    setParsed(undefined)
    setError('')
    if (!next) return
    setParsing(true)
    try {
      const { parseGuestFile } = await import('./parseGuestFile')
      setParsed(await parseGuestFile(next))
    } catch (error) {
      setError(error instanceof Error ? error.message : 'The spreadsheet could not be read.')
    } finally {
      setParsing(false)
    }
  }
  return (
    <form className="space-y-4" onSubmit={(event) => { event.preventDefault(); if (parsed?.guests.length && !parsing && !busy) onImport(parsed) }}>
      <label className="block space-y-2 text-sm font-medium">Guest spreadsheet
        <input type="file" accept=".csv,.xlsx" className="onboarding-input" disabled={busy || parsing} onChange={(event) => { void choose(event.currentTarget.files?.[0]) }} />
      </label>
      <p className="text-sm text-ink-secondary">Use a CSV or .xlsx file with name and phone columns. Excel imports use the first worksheet.</p>
      {parsing && <p role="status" className="text-sm">Reading spreadsheet…</p>}
      {error && <p role="alert" className={alertClass}>{error}</p>}
      {parsed && <p role="status" className="text-sm break-words">{file?.name} · {parsed.guests.length} ready to import · {parsed.skippedBeforeUpload} skipped during file validation.</p>}
      {parsed && !parsed.guests.length && <p className="text-sm">Choose a file with at least one valid household.</p>}
      <button type="submit" className={primary} disabled={busy || parsing || !parsed?.guests.length}>{busy ? 'Importing…' : 'Import Guests'}</button>
    </form>
  )
}

export default function GuestListPage(props: PlanningWorkspaceProps) {
  const { membership: { role, weddingId }, onSessionExpired } = props
  const admin = role === 'ADMIN'
  const [query, setQuery] = useState<{ page: number; search: string; rsvpStatus?: RsvpStatus }>({ page: 1, search: '' })
  const [draft, setDraft] = useState('')
  const [dialog, setDialog] = useState<Dialog>()
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const loadRows = useCallback((signal: AbortSignal) => getGuestList(weddingId, signal, query), [weddingId, query])
  const loadSummary = useCallback((signal: AbortSignal) => getGuestSummary(weddingId, signal), [weddingId])
  const { reading: result, refresh: refreshRows } = usePlanningRead(loadRows, onSessionExpired)
  const { reading: counts, refresh: refreshSummary } = usePlanningRead(loadSummary, onSessionExpired)
  const { run, busy } = usePlanningMutation(onSessionExpired)
  const inactive = busy || props.revalidating || props.session.pendingLogout
  const lastPage = result.state === 'ready' ? Math.max(1, result.data.meta.totalPages) : undefined

  useEffect(() => {
    const delay = window.setTimeout(() => {
      const search = draft.trim()
      setQuery((previous) => search === previous.search ? previous : { ...previous, page: 1, search })
    }, 300)
    return () => window.clearTimeout(delay)
  }, [draft])

  useEffect(() => {
    if (lastPage !== undefined && query.page > lastPage) setQuery((previous) => ({ ...previous, page: lastPage }))
  }, [lastPage, query.page])

  function open(next: Dialog) { setError(''); setDialog(next) }
  function done(message: string) {
    setNotice(message)
    setDialog(undefined)
    refreshRows()
    refreshSummary()
  }
  function failed(cause: unknown) {
    setError(cause instanceof ApiError && cause.code === 'ALREADY_EXISTS' ? 'A household with that phone number is already on the guest list.'
      : planningError(cause, 'We couldn’t confirm this change. Refresh the guest list before retrying.'))
  }
  function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (inactive) return
    const fields = new FormData(event.currentTarget)
    const value = guestInput.safeParse({ name: fields.get('name'), phone: normalizePhone(String(fields.get('phone') ?? '')) })
    if (!value.success) { setError(value.error.issues[0].message); return }
    setError('')
    void run((signal) => addGuest(weddingId, signal, value.data), () => done('Guest added.'), failed)
  }

  return (
    <>
      <PlanningWorkspace {...props} title="Guest List" inert={Boolean(dialog)} actions={admin && <>
        <button type="button" className={pill} disabled={inactive} onClick={() => open({ kind: 'import' })}><FileUp aria-hidden="true" className="size-4" />Import CSV / Excel</button>
        <button type="button" className={primary} disabled={inactive} onClick={() => open({ kind: 'add' })}><Plus aria-hidden="true" className="size-4" />Add Guest</button>
      </>}>
        {admin && <GuestInvitationSection weddingId={weddingId} disabled={inactive} onSessionExpired={onSessionExpired} />}
        {counts.state === 'ready' ? <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 2xl:grid-cols-6">
          {([
            ['Invited Households', counts.data.totalInvitedFamilies], ['Verified Households', counts.data.verifiedCount],
            ['Attending', counts.data.attendingFamilies], ['Declined', counts.data.declinedFamilies],
            ['Pending', counts.data.pendingFamilies], ['Confirmed Guests', counts.data.totalConfirmedHeadcount],
          ] as const).map(([label, count]) => <section key={label} className={`${panel} p-4`}>
            <h2 className="text-sm text-ink-secondary">{label}</h2><p className="mt-2 font-display text-2xl font-bold tabular-nums">{count.toLocaleString('en-IN')}</p>
          </section>)}
        </div> : counts.state === 'failed' ? <div className="space-y-2"><p role="alert" className={alertClass}>{planningError(counts.error, 'Guest totals couldn’t be loaded.')}</p>
          <button type="button" className={pill} onClick={refreshSummary}>Retry totals</button></div> : <p role="status">Loading guest totals…</p>}
        {notice && <div className={`${panel} flex items-center justify-between gap-2 p-3.5`}>
          <p role="status" className="text-sm">{notice}</p><button type="button" className={pill} onClick={() => setNotice('')}>Dismiss</button>
        </div>}
        <div className="flex flex-wrap items-center gap-3">
          <label className="relative min-w-48 flex-1 sm:max-w-sm"><span className="sr-only">Search guest list</span>
            <Search aria-hidden="true" className="absolute top-3.5 left-3 size-4 text-ink-secondary" />
            <input type="search" maxLength={120} className="onboarding-input pl-9" value={draft} placeholder="Search by household name or phone"
              onChange={(event) => setDraft(event.currentTarget.value)} />
          </label>
          <div role="group" aria-label="Filter by RSVP" className="flex flex-wrap gap-2">
            {[undefined, ...rsvpStatuses].map((status) => {
              const summary = counts.state === 'ready' ? counts.data : undefined
              const tally = status === 'ATTENDING' ? summary?.attendingFamilies : status === 'PENDING' ? summary?.pendingFamilies
                : status === 'DECLINED' ? summary?.declinedFamilies : summary?.totalInvitedFamilies
              return <button type="button" key={status ?? 'all'} className={`${pill} ${status === query.rsvpStatus ? 'bg-sidebar-black! text-white!' : ''}`}
                aria-pressed={status === query.rsvpStatus} onClick={() => setQuery((previous) => ({ ...previous, page: 1, rsvpStatus: status }))}>
                {status ? labels[status] : 'All'}{tally !== undefined ? ` (${tally})` : ''}
              </button>
            })}
          </div>
        </div>
        {result.state === 'loading' ? <p role="status">Loading guest list…</p>
          : result.state === 'failed' ? <div className="space-y-2"><p role="alert" className={alertClass}>{planningError(result.error, 'Guest list couldn’t be loaded.')}</p>
            <button type="button" className={pill} onClick={refreshRows}>Retry guest list</button></div>
          : result.data.data.length ? (
            <div className={panel}>
              <div className="overflow-x-auto">
                <table className="w-full min-w-[42rem] text-left text-sm">
                  <caption className="sr-only">Guest households</caption>
                  <thead className="bg-surface-subtle text-xs text-ink-secondary"><tr>
                    {['Household name', 'Phone (+91)', 'Verification', 'RSVP status', 'Headcount', ...(admin ? ['Actions'] : [])]
                      .map((title) => <th key={title} scope="col" className="px-4 py-3">{title}</th>)}
                  </tr></thead>
                  <tbody>
                    {result.data.data.map((guest) => <tr key={guest._id} className="border-t border-hairline">
                      <th scope="row" className="px-4 py-3 font-semibold">{guest.name}</th>
                      <td className="px-4 py-3 whitespace-nowrap">+91 {guest.phone}</td>
                      <td className="px-4 py-3"><span className={`${tag} ${guest.isVerified ? green : amber}`}>{guest.isVerified ? 'Verified' : 'Unverified'}</span></td>
                      <td className="px-4 py-3"><span className={`${tag} ${statusColors[guest.rsvpStatus]}`}>{labels[guest.rsvpStatus]}</span></td>
                      <td className="px-4 py-3 tabular-nums">{guest.headcount}</td>
                      {admin && <td className="px-4 py-3"><button type="button" disabled={inactive} className={pill} aria-label={`Remove ${guest.name}`}
                        onClick={() => open({ kind: 'remove', guest })}><Trash2 aria-hidden="true" className="size-4" /></button></td>}
                    </tr>)}
                  </tbody>
                </table>
              </div>
              <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-hairline p-4 text-sm">
                <p>Showing {(result.data.meta.page - 1) * 30 + 1}–{Math.min(result.data.meta.page * 30, result.data.meta.total)} of {result.data.meta.total} households</p>
                <nav aria-label="Guest list pagination" className="flex flex-wrap items-center gap-2">
                  <button type="button" className={pill} disabled={query.page <= 1} onClick={() => setQuery((previous) => ({ ...previous, page: previous.page - 1 }))}>Previous</button>
                  <span className="text-ink-secondary">Page {result.data.meta.page} of {result.data.meta.totalPages}</span>
                  <button type="button" className={pill} disabled={query.page >= result.data.meta.totalPages} onClick={() => setQuery((previous) => ({ ...previous, page: previous.page + 1 }))}>Next</button>
                </nav>
              </footer>
            </div>
          ) : <section className={`${panel} p-8 text-center`}><h2 className="font-display text-lg font-bold">
              {query.search || query.rsvpStatus ? 'No households match your search' : 'No guests yet'}
            </h2>{admin && !query.search && !query.rsvpStatus && <p className="mt-2 text-sm text-ink-secondary">Add a household or import a guest spreadsheet.</p>}</section>}
      </PlanningWorkspace>
      {dialog && <PlanningDialog title={dialog.kind === 'add' ? 'Add Guest' : dialog.kind === 'import' ? 'Import CSV / Excel' : 'Remove Guest Household?'}
        busy={busy} onClose={() => setDialog(undefined)}>
        <div className="space-y-4 p-5">
          {error && <p role="alert" className={alertClass}>{error}</p>}
          {dialog.kind === 'add' ? <form className="space-y-3" onSubmit={add}>
            <label className="block text-sm font-medium">Household name<input className="onboarding-input mt-1" name="name" maxLength={120} disabled={inactive} required /></label>
            <label className="block text-sm font-medium">Mobile number (+91)<input className="onboarding-input mt-1" name="phone" type="tel" disabled={inactive} required /></label>
            <button type="submit" className={primary} disabled={inactive}>{busy ? 'Adding…' : 'Add Guest'}</button>
          </form> : dialog.kind === 'import' ? <ImportForm busy={inactive} onImport={({ guests, skippedBeforeUpload }) => {
            setError('')
            void run((signal) => importGuests(weddingId, signal, guests), (response) => done(
              `Import complete · ${response.totalReceived} received by the server · ${response.insertedCount} added · ${response.skippedDuplicatesOrInvalid} skipped by the server (duplicates or invalid)${skippedBeforeUpload ? ` · ${skippedBeforeUpload} skipped during file validation` : ''}.`,
            ), failed)
          }} /> : dialog.kind === 'remove' && <>
            <p className="text-sm">Remove {dialog.guest.name} from the guest list? Verified invitation access for this household will be removed.</p>
            <div className="flex gap-2">
              <button type="button" className={pill} disabled={busy} onClick={() => setDialog(undefined)}>Cancel</button>
              <button type="button" className={primary} disabled={inactive} onClick={() => {
                setError('')
                void run((signal) => deleteGuest(weddingId, signal, dialog.guest._id), () => done('Guest removed.'), failed)
              }}>{busy ? 'Removing…' : 'Remove Guest'}</button>
            </div>
          </>}
        </div>
      </PlanningDialog>}
    </>
  )
}
