import { RotateCcw, UserRoundMinus } from 'lucide-react'
import { useId, useRef } from 'react'
import type { Manager } from './managerTeamApi'

export type Confirmation = { kind: 'reset' } | { kind: 'remove'; manager: Manager }

export function ManagerConfirmation({ confirmation, busy, error, onCancel, onConfirm }: {
  confirmation: Confirmation
  busy: boolean
  error: string
  onCancel: () => void
  onConfirm: () => void
}) {
  const title = useId()
  const description = useId()
  const cancel = useRef<HTMLButtonElement>(null)
  const confirm = useRef<HTMLButtonElement>(null)
  const reset = confirmation.kind === 'reset'
  const Icon = reset ? RotateCcw : UserRoundMinus

  return (
    <div role="alertdialog" aria-modal="true" aria-labelledby={title} aria-describedby={description}
      className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-sidebar-black/55 p-4 backdrop-blur-sm"
      onKeyDown={(event) => {
        if (event.key === 'Escape' && !busy) onCancel()
        if (event.key === 'Tab' && !busy) {
          const first = cancel.current
          const last = confirm.current
          if (event.shiftKey && event.target === first) { event.preventDefault(); last?.focus() }
          if (!event.shiftKey && event.target === last) { event.preventDefault(); first?.focus() }
        }
      }}>
      <div className="w-full max-w-md space-y-4 rounded-2xl border border-hairline bg-white p-6">
        <div className="flex items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-surface-subtle text-danger-text"><Icon aria-hidden="true" className="size-5" /></span>
          <div className="min-w-0 space-y-1">
            <h2 id={title} className="font-display text-lg font-bold break-words">{reset ? 'Reset Manager invite link?' : `Remove ${confirmation.manager.name}?`}</h2>
            <p id={description} className="text-sm leading-relaxed text-ink-secondary">
              {reset
                ? 'The old invite link stops working immediately. Current Managers keep their access.'
                : 'This removes their ceremony assignments and revokes their active sessions. They can rejoin with the current invite link.'}
            </p>
          </div>
        </div>
        {error && <p role="alert" className="rounded-lg border border-hairline bg-surface-ivory p-3 text-sm text-danger-text">{error}</p>}
        {busy && <p role="status" className="text-sm text-ink-secondary">{reset ? 'Resetting link…' : 'Removing Manager…'}</p>}
        <div className="flex flex-wrap justify-end gap-3">
          <button ref={cancel} autoFocus type="button" className="auth-button px-4" onClick={onCancel} disabled={busy}>Cancel</button>
          <button ref={confirm} type="button" className="onboarding-submit w-auto! px-5" onClick={onConfirm} disabled={busy}>
            {reset ? 'Reset Link' : 'Remove Manager'}
          </button>
        </div>
      </div>
    </div>
  )
}
