import { ImageOff } from 'lucide-react'
import { useState } from 'react'

export function CeremonyCoverImage({ url, preview = false }: { url: string; preview?: boolean }) {
  const [failed, setFailed] = useState(false)
  return failed ? (
    <div role="img" aria-label="Cover image unavailable" className="grid size-full place-items-center text-ink-secondary">
      <ImageOff aria-hidden="true" className="size-7" />
    </div>
  ) : (
    <img src={url} alt={preview ? 'Ceremony cover preview' : ''} loading={preview ? 'eager' : 'lazy'}
      className="size-full object-cover" onError={() => setFailed(true)} />
  )
}
