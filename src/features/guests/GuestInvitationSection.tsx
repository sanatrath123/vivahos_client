import { Copy, MessageCircle } from 'lucide-react'
import { useCallback, useId, useState } from 'react'
import { alertClass, panel, pill, primary } from '../planning/PlanningWorkspace'
import { planningError, usePlanningRead } from '../planning/usePlanningRequest'
import { getGuestInvitation } from '../weddingSettings/weddingApi'

export function GuestInvitationSection({ weddingId, disabled, onSessionExpired }: {
  weddingId: string; disabled: boolean; onSessionExpired: () => void
}) {
  const headingId = useId()
  const [copyState, setCopyState] = useState<'idle' | 'copying' | 'copied' | 'failed'>('idle')
  const load = useCallback((signal: AbortSignal) => getGuestInvitation(weddingId, signal), [weddingId])
  const { reading, refresh } = usePlanningRead(load, onSessionExpired)
  const invitation = reading.state === 'ready' ? reading.data : undefined
  const url = invitation?.universalInviteUrl
  const shareUrl = invitation && url
    ? `https://wa.me/?text=${encodeURIComponent(`You're invited to ${invitation.title}!\n\nOpen your wedding invitation: ${url}`)}`
    : undefined

  async function copy() {
    if (!url || disabled || copyState === 'copying') return
    setCopyState('copying')
    try {
      await navigator.clipboard.writeText(url)
      setCopyState('copied')
    } catch {
      setCopyState('failed')
    }
  }

  function retry() {
    setCopyState('idle')
    refresh()
  }

  return (
    <section aria-labelledby={headingId} className={`${panel} space-y-3 p-4 sm:p-5`}>
      <h2 id={headingId} className="font-display text-lg font-bold">Guest Invitation</h2>
      {reading.state === 'loading' ? <p role="status" className="text-sm text-ink-secondary">Loading guest invitation link…</p>
        : reading.state === 'failed' || !url || !shareUrl ? (
          <div className="space-y-2">
            <p role="alert" className={alertClass}>
              {reading.state === 'failed'
                ? planningError(reading.error, 'The guest invitation link couldn’t be loaded.')
                : 'The guest invitation link is unavailable for this wedding.'}
            </p>
            <button type="button" className={pill} disabled={disabled} onClick={retry}>Retry invitation link</button>
          </div>
        ) : (
          <>
            <p className="text-sm text-ink-secondary">Share this link with invited households. Guests verify their invited phone number before opening the schedule.</p>
            <div className="flex flex-wrap items-center gap-2">
              <input aria-label="Guest invitation link" type="url" readOnly value={url}
                className="onboarding-input flex-1 basis-full sm:basis-48" />
              <button type="button" className={pill} disabled={disabled || copyState === 'copying'} onClick={() => { void copy() }}>
                <Copy aria-hidden="true" className="size-4" /> Copy invitation link
              </button>
              {disabled ? (
                <button type="button" className={primary} disabled>Share on WhatsApp</button>
              ) : (
                <a href={shareUrl} target="_blank" rel="noopener noreferrer" className={primary}>
                  <MessageCircle aria-hidden="true" className="size-4" /> Share on WhatsApp
                </a>
              )}
            </div>
            {copyState === 'copied' && <p role="status" className="text-sm font-medium text-[#196538]">Invitation link copied.</p>}
            {copyState === 'failed' && <p role="alert" className={alertClass}>Couldn’t copy the invitation link. Select the URL and copy it manually.</p>}
          </>
        )}
    </section>
  )
}

