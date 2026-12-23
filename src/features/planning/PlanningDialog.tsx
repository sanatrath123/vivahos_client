import { X } from 'lucide-react'
import { useEffect, useId, useRef, type ReactNode } from 'react'
import { pill } from './PlanningWorkspace'

export function PlanningDialog({ title, onClose, busy, children }: {
  title: string; onClose: () => void; busy: boolean; children: ReactNode
}) {
  const titleId = useId()
  const dialog = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const previous = document.activeElement
    dialog.current?.focus()
    return () => {
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus()
    }
  }, [])
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-sidebar-black/50 p-4 backdrop-blur-sm">
      <div ref={dialog} role="dialog" tabIndex={-1} aria-modal="true" aria-labelledby={titleId}
        className="max-h-[calc(100dvh-2rem)] w-full max-w-xl overflow-y-auto rounded-3xl border border-hairline bg-surface-ivory outline-none"
        onKeyDown={(event) => {
          if (event.key === 'Escape' && !busy) onClose()
          if (event.key !== 'Tab') return
          const controls = [...event.currentTarget.querySelectorAll<HTMLElement>('button:not(:disabled), input:not(:disabled), select:not(:disabled), a[href]')]
          const first = controls[0]
          const last = controls.at(-1)
          if (!first) { event.preventDefault(); return }
          if (event.shiftKey && (event.target === first || event.target === event.currentTarget)) {
            event.preventDefault()
            last?.focus()
          } else if (!event.shiftKey && event.target === last) {
            event.preventDefault()
            first.focus()
          }
        }}>
        <header className="flex items-center justify-between gap-3 border-b border-hairline px-5 py-4">
          <h2 id={titleId} className="font-display text-xl font-bold break-words">{title}</h2>
          <button type="button" className={pill} aria-label="Close dialog" disabled={busy} onClick={onClose}><X aria-hidden="true" className="size-4" /></button>
        </header>
        {children}
      </div>
    </div>
  )
}
