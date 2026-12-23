import { AlertTriangle, ChevronDown, Pencil, Plus, Trash2, Wallet } from 'lucide-react'
import { Fragment, useCallback, useState } from 'react'
import { Link } from 'react-router'
import { ApiError } from '../../api/request'
import { displayBudget } from '../../utils/weddingFields'
import { PlanningDialog } from '../planning/PlanningDialog'
import { alertClass, amber, formatIst, green, panel, pill, PlanningWorkspace, primary, tag, type PlanningWorkspaceProps } from '../planning/PlanningWorkspace'
import { planningError, usePlanningMutation, usePlanningRead } from '../planning/usePlanningRequest'
import { categoryLabel, VendorForm, vendorPatch } from './VendorForm'
import { addVendor, categories, deleteVendor, editVendor, getBudget, getVendors, setStage, type BudgetAlert, type Vendor, type VendorCategory, type VendorInput, type VendorStage } from './vendorApi'

const rupees = (amount: number) => `${amount < 0 ? '−' : ''}₹${displayBudget(Math.abs(amount))}`
type Dialog = { kind: 'add' } | { kind: 'edit'; vendor: Vendor } | { kind: 'delete'; vendor: Vendor } | { kind: 'stage'; vendor: Vendor; stage: VendorStage }
  | { kind: 'over-budget'; exceededAmount: number }

export default function BudgetPage(props: PlanningWorkspaceProps) {
  const { membership: { weddingId }, onSessionExpired } = props
  const [filter, setFilter] = useState<VendorCategory>()
  const [expanded, setExpanded] = useState<string[]>([])
  const [dialog, setDialog] = useState<Dialog>()
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [warning, setWarning] = useState<BudgetAlert>()
  const load = useCallback(async (signal: AbortSignal) => {
    const [summary, vendors] = await Promise.all([getBudget(weddingId, signal), getVendors(weddingId, signal)])
    return { summary, vendors }
  }, [weddingId])
  const { reading, refresh } = usePlanningRead(load, onSessionExpired)
  const { run, busy } = usePlanningMutation(onSessionExpired)
  const inactive = busy || props.revalidating || props.session.pendingLogout
  const settings = `/workspace/${encodeURIComponent(weddingId)}/settings`

  function open(next: Dialog) { setError(''); setDialog(next) }
  function done(message: string, options?: { dialog?: Dialog; editAlert?: BudgetAlert }) {
    setDialog(options?.dialog)
    setNotice(message)
    const alert = options?.editAlert
    setWarning(alert?.isOverBudget ? alert : undefined)
    refresh()
  }
  function failed(reason: unknown) {
    setError(planningError(reason, reason instanceof ApiError && reason.status === 400
      ? 'Check the vendor details and payment amounts.' : 'We couldn’t confirm the change. Refresh the ledger before retrying.'))
  }
  function save(input: VendorInput) {
    if (dialog?.kind === 'add') {
      void run((signal) => addVendor(weddingId, signal, input), ({ budgetAlert }) => {
        done('Vendor added.', budgetAlert.isOverBudget ? {
          dialog: { kind: 'over-budget', exceededAmount: budgetAlert.exceededAmount },
        } : undefined)
      }, failed)
    } else if (dialog?.kind === 'edit') {
      const patch = vendorPatch(input, dialog.vendor)
      if (!Object.keys(patch).length) { setDialog(undefined); return }
      void run((signal) => editVendor(weddingId, dialog.vendor._id, signal, patch), (result) => done('Vendor updated.', { editAlert: result.budgetAlert }), failed)
    }
  }
  function confirm() {
    if (dialog?.kind === 'delete') {
      void run((signal) => deleteVendor(weddingId, dialog.vendor._id, signal), () => done('Vendor deleted.'), failed)
    } else if (dialog?.kind === 'stage') {
      const status = dialog.stage.status === 'PAID' ? 'PENDING' : 'PAID'
      void run((signal) => setStage(weddingId, dialog.vendor._id, dialog.stage._id, signal, status),
        () => done(status === 'PAID' ? 'Payment marked paid.' : 'Payment returned to pending.'), failed)
    }
  }

  return (
    <>
      <PlanningWorkspace {...props} title="Budget & Vendors" inert={Boolean(dialog)} actions={
        <>
          <Link to={settings} className={pill}><Pencil aria-hidden="true" className="size-4" />Edit Master Budget</Link>
          <button type="button" className={primary} disabled={inactive} onClick={() => open({ kind: 'add' })}><Plus aria-hidden="true" className="size-4" />Add Vendor</button>
        </>
      }>
        {warning && <div role="alert" className={`${alertClass} flex flex-wrap items-center justify-between gap-2`}>
          <p><strong>Over budget by {rupees(warning.exceededAmount)} after saving.</strong> Increase the Master Budget or reduce vendor costs.</p>
          <button type="button" className={pill} onClick={() => setWarning(undefined)}>Dismiss</button>
        </div>}
        {notice && <p role="status" className={`${panel} px-4 py-3 text-sm`}>{notice}</p>}
        {reading.state === 'loading' ? <p role="status">Loading budget and vendors…</p>
          : reading.state === 'failed' ? <div className="space-y-2"><p role="alert" className={alertClass}>{planningError(reading.error, 'Budget and vendors could not be loaded.')}</p>
            <button type="button" className={pill} onClick={refresh}>Retry</button></div>
          : (() => {
            const { summary, vendors } = reading.data
            const visible = filter ? vendors.filter(({ category }) => category === filter) : vendors
            const tiles = [
              ['Master Budget', summary.masterBudget], ['Total Vendor Cost', summary.totalVendorCost],
              ['Total Paid', summary.totalPaid], ['Total Pending', summary.totalPending],
            ] as const
            return (
              <>
                {summary.isOverBudget && <div className={`${alertClass} flex flex-wrap items-center justify-between gap-2`}>
                  <p className="flex items-center gap-2"><AlertTriangle aria-hidden="true" className="size-4 shrink-0" />
                    <strong>Over budget by {rupees(summary.exceededAmount)}</strong></p>
                  <Link to={settings} className={pill}>Increase Budget</Link>
                </div>}
                <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
                  {tiles.map(([label, value]) => <section key={label} className={`${panel} p-4 sm:p-5`}>
                    <h2 className="flex items-center gap-2 text-sm font-medium text-ink-secondary"><Wallet aria-hidden="true" className="size-4" />{label}</h2>
                    <p className="mt-2 font-display text-xl font-bold whitespace-nowrap tabular-nums md:text-2xl">{rupees(value)}</p>
                  </section>)}
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div role="group" aria-label="Vendor category" className="flex flex-wrap gap-2">
                    {[undefined, ...categories].map((category) => (
                      <button type="button" key={category ?? 'all'} className={`${pill} ${filter === category ? 'bg-sidebar-black! text-white!' : ''}`}
                        aria-pressed={filter === category} onClick={() => setFilter(category)}>
                        {category ? categoryLabel[category] : 'All'} ({category ? vendors.filter((vendor) => vendor.category === category).length : vendors.length})
                      </button>
                    ))}
                  </div>
                  <p className="text-xs text-ink-secondary">Remaining {rupees(summary.remainingBudget)} · INR · IST</p>
                </div>
                {visible.length ? (
                  <div className={`${panel} overflow-x-auto`}>
                    <table className="w-full min-w-[54rem] text-left text-sm">
                      <caption className="sr-only">Vendor ledger</caption>
                      <thead className="text-xs text-ink-secondary"><tr>{['Vendor & contact', 'Category', 'Agreed price', 'Paid / Pending', 'Payment plan', 'Actions'].map((label) => <th key={label} scope="col" className="px-4 py-3">{label}</th>)}</tr></thead>
                      <tbody>
                        {visible.map((vendor) => {
                          const openStages = expanded.includes(vendor._id)
                          return (
                            <Fragment key={vendor._id}>
                              <tr className="border-t border-hairline">
                                <th scope="row" className="px-4 py-3 font-semibold">{vendor.name}<span className="block font-normal text-ink-secondary">+91 {vendor.phone}</span></th>
                                <td className="px-4 py-3"><span className={`${tag} bg-surface-subtle`}>{categoryLabel[vendor.category]}</span></td>
                                <td className="px-4 py-3 text-right font-semibold whitespace-nowrap tabular-nums">{rupees(vendor.agreedPrice)}</td>
                                <td className="px-4 py-3 whitespace-nowrap tabular-nums">{rupees(vendor.totalPaidForVendor)} / {rupees(vendor.totalPendingForVendor)}</td>
                                <td className="px-4 py-3">{vendor.paymentModeType === 'SINGLE' ? 'Single payment' : '2 installments'}</td>
                                <td className="px-4 py-3"><div className="flex gap-1.5">
                                  <button type="button" className={pill} aria-label={`Payment stages for ${vendor.name}`} aria-expanded={openStages}
                                    onClick={() => setExpanded((items) => openStages ? items.filter((id) => id !== vendor._id) : [...items, vendor._id])}>
                                    <ChevronDown aria-hidden="true" className={`size-4 ${openStages ? 'rotate-180' : ''}`} /></button>
                                  <button type="button" className={pill} disabled={inactive} aria-label={`Edit ${vendor.name}`} onClick={() => open({ kind: 'edit', vendor })}><Pencil aria-hidden="true" className="size-4" /></button>
                                  <button type="button" className={pill} disabled={inactive} aria-label={`Delete ${vendor.name}`} onClick={() => open({ kind: 'delete', vendor })}><Trash2 aria-hidden="true" className="size-4" /></button>
                                </div></td>
                              </tr>
                              {openStages && <tr><td colSpan={6} className="px-4 pb-3"><section className="space-y-2 rounded-xl border border-hairline bg-white p-3">
                                <h3 className="text-xs font-bold tracking-wide uppercase">Payment schedule</h3>
                                {vendor.paymentStages.map((stage) => <div key={stage._id} className="flex flex-wrap items-center gap-3 rounded-lg bg-surface-ivory p-2.5">
                                  <span className="font-semibold">Stage {stage.stageNumber} · {stage.stageLabel}</span>
                                  <span className="text-ink-secondary">{formatIst(stage.scheduledAt)}</span>
                                  <span className="ml-auto font-semibold tabular-nums">{rupees(stage.amount)}</span>
                                  <span className={`${tag} ${stage.status === 'PAID' ? green : amber}`}>{stage.status === 'PAID' ? 'Paid' : 'Pending'}</span>
                                  {stage.paidAt && <span className="text-xs text-ink-secondary">Paid {formatIst(stage.paidAt)}</span>}
                                  <button type="button" className={pill} disabled={inactive} onClick={() => open({ kind: 'stage', vendor, stage })}>{stage.status === 'PAID' ? 'Mark Pending' : 'Mark Paid'}</button>
                                </div>)}
                              </section></td></tr>}
                            </Fragment>
                          )
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : <p className={`${panel} p-6 text-center text-sm`}>{vendors.length ? 'No vendors in this category.' : 'No vendors yet. Add a vendor to start tracking payments.'}</p>}
              </>
            )
          })()}
      </PlanningWorkspace>
      {dialog?.kind === 'over-budget' ? (
        <PlanningDialog key={dialog.kind} title="Over Budget" busy={false} onClose={() => setDialog(undefined)}>
          <div className="space-y-4 p-5">
            <div className={alertClass}>
              <p className="flex items-center gap-2 font-semibold">
                <AlertTriangle aria-hidden="true" className="size-4 shrink-0" />
                Over budget by {rupees(dialog.exceededAmount)}
              </p>
              <p className="mt-2">The vendor was saved. Increase the Master Budget or reduce vendor costs.</p>
            </div>
            <div className="flex flex-wrap justify-end gap-2">
              <button type="button" className={pill} onClick={() => setDialog(undefined)}>Dismiss</button>
              <Link to={settings} className={primary}>Edit Master Budget</Link>
            </div>
          </div>
        </PlanningDialog>
      ) : dialog && <PlanningDialog key={dialog.kind}
        title={dialog.kind === 'add' ? 'Add Vendor' : dialog.kind === 'edit' ? 'Edit Vendor' : dialog.kind === 'delete' ? 'Delete Vendor?' : dialog.stage.status === 'PAID' ? 'Mark Payment Pending?' : 'Mark Payment Paid?'}
        busy={busy} onClose={() => setDialog(undefined)}>
        {dialog.kind === 'add' || dialog.kind === 'edit' ? <VendorForm key={dialog.kind === 'add' ? 'new' : dialog.vendor._id}
          vendor={dialog.kind === 'edit' ? dialog.vendor : undefined} busy={inactive} error={error} onSave={save} onClose={() => setDialog(undefined)}
          onDelete={dialog.kind === 'edit' ? () => open({ kind: 'delete', vendor: dialog.vendor }) : undefined} />
          : <div className="space-y-4 p-5">
              <p className="text-sm">{dialog.kind === 'delete' ? `Delete ${dialog.vendor.name} and its payment stages from the budget?` : `Update the ${dialog.stage.stageLabel} stage for ${dialog.vendor.name}?`}</p>
              {error && <p role="alert" className={alertClass}>{error}</p>}
              <div className="flex justify-end gap-2">
                <button type="button" className={pill} disabled={busy} onClick={() => setDialog(undefined)}>Cancel</button>
                <button type="button" className={primary} disabled={inactive} onClick={confirm}>{busy ? 'Saving…' : dialog.kind === 'delete' ? 'Delete Vendor' : 'Confirm'}</button>
              </div>
            </div>}
      </PlanningDialog>}
    </>
  )
}
