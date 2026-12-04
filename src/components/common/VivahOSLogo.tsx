export function VivahOSLogo() {
  return (
    <div className="flex items-center gap-2.5 font-display text-2xl tracking-tight text-white">
      <svg aria-hidden="true" className="size-8 shrink-0 text-brand-coral" viewBox="0 0 32 32" fill="none">
        <circle cx="12" cy="16" r="7" stroke="currentColor" strokeWidth="2.5" />
        <circle cx="20" cy="16" r="7" stroke="currentColor" strokeWidth="2.5" strokeDasharray="28 8" />
        <circle cx="16" cy="16" r="2.2" fill="currentColor" />
      </svg>
      <span className="font-bold">Vivah<span className="font-medium text-brand-coral">OS</span></span>
    </div>
  )
}
