export function WeddingReadStatus({ error, onRetry }: { error?: string; onRetry?: () => void }) {
  if (!error) return <p role="status" className="text-sm text-ink-secondary">Loading wedding details…</p>

  return (
    <div className="space-y-3">
      <p role="alert" className="text-sm text-danger-text">{error}</p>
      {onRetry && <button type="button" className="auth-button" onClick={onRetry}>Retry</button>}
    </div>
  )
}
