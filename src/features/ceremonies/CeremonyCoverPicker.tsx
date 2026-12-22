import { ImagePlus, Upload } from 'lucide-react'
import { useEffect, useId, useRef, useState } from 'react'
import { ApiError } from '../../api/request'
import { CeremonyCoverImage } from './CeremonyCoverImage'
import { uploadCeremonyCover } from './ceremonyApi'

const formats = ['image/jpeg', 'image/png', 'image/webp']
const maxBytes = 5 * 1024 * 1024

type Props = {
  weddingId: string
  savedCover?: string
  cover?: string
  disabled: boolean
  error?: string
  onCover: (url?: string) => void
  onUploading: (uploading: boolean) => void
  onSessionExpired: () => void
}

type Selection = { file: File; phase: 'uploading' | 'ready' | 'failed'; progress?: number }

export function CeremonyCoverPicker({ weddingId, savedCover, cover, disabled, error, onCover, onUploading, onSessionExpired }: Props) {
  const input = useId()
  const hint = useId()
  const [selection, setSelection] = useState<Selection>()
  const [message, setMessage] = useState('')
  const [blobUrl, setBlobUrl] = useState<string>()
  const [inputVersion, setInputVersion] = useState(0)
  const [dragging, setDragging] = useState(false)
  const active = useRef<AbortController | null>(null)
  const previewFile = selection?.phase !== 'failed' ? selection?.file : undefined

  useEffect(() => {
    if (!previewFile) {
      setBlobUrl(undefined)
      return
    }
    const url = URL.createObjectURL(previewFile)
    setBlobUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [previewFile])
  useEffect(() => () => active.current?.abort(), [])

  async function pick(file: File) {
    if (disabled || active.current) return
    onCover(savedCover)
    setSelection(undefined)
    setMessage('')
    if (!formats.includes(file.type) || file.size < 1 || file.size > maxBytes) {
      setMessage('Choose a JPEG, PNG, or WebP image up to 5 MB.')
      return
    }

    const controller = new AbortController()
    active.current = controller
    onUploading(true)
    setSelection({ file, phase: 'uploading' })
    try {
      const url = await uploadCeremonyCover(weddingId, file, controller.signal, (progress) => {
        if (!controller.signal.aborted && active.current === controller) setSelection({ file, phase: 'uploading', progress })
      })
      if (controller.signal.aborted) return
      onCover(url)
      setSelection({ file, phase: 'ready', progress: 100 })
    } catch (failure) {
      if (controller.signal.aborted) return
      const status = failure instanceof ApiError ? failure.status : undefined
      setSelection({ file, phase: 'failed' })
      if (status === 401) onSessionExpired()
      if (status === 401 || status === 403 || status === 404) {
        setMessage('Your account cannot upload a cover for this wedding.')
      } else if (status === 400) {
        setMessage('This file could not be validated. Choose a valid JPEG, PNG, or WebP up to 5 MB.')
      } else if (status === 429) {
        setMessage('Too many upload attempts. Wait a few minutes and try again.')
      } else {
        setMessage(savedCover ? 'The replacement upload failed. Your saved cover is still in use.' : 'The upload failed. Try uploading again.')
      }
    } finally {
      active.current = null
      if (!controller.signal.aborted) onUploading(false)
    }
  }

  const uploading = selection?.phase === 'uploading'
  const preview = previewFile ? blobUrl : cover
  return (
    <section className="space-y-3 border-t border-hairline pt-5" aria-labelledby={`${input}-title`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id={`${input}-title`} className="font-display text-base font-semibold">Cover Image</h2>
        <p id={hint} className="text-xs text-ink-secondary">JPEG, PNG, or WebP · Max 5 MB</p>
      </div>
      <div className={`grid gap-4 rounded-xl border bg-white p-4 sm:grid-cols-[10rem_minmax(0,1fr)] sm:items-center ${dragging ? 'border-brand-coral' : 'border-hairline'}`}
        onDragOver={(event) => { event.preventDefault(); if (!uploading && !disabled) setDragging(true) }}
        onDragLeave={() => setDragging(false)}
        onDrop={(event) => {
          event.preventDefault()
          setDragging(false)
          if (event.dataTransfer.files.length === 1) void pick(event.dataTransfer.files[0])
          else if (event.dataTransfer.files.length > 1 && !uploading && !disabled) setMessage('Choose one cover image at a time.')
        }}>
        <div className="grid aspect-video place-items-center overflow-hidden rounded-lg bg-surface-subtle text-ink-secondary sm:aspect-4/3">
          {preview ? <CeremonyCoverImage key={preview} url={preview} preview /> : <ImagePlus aria-hidden="true" className="size-7" />}
        </div>
        <div className="min-w-0 space-y-2">
          <p className="text-sm font-medium break-words">{previewFile?.name ?? (cover ? 'Saved cover' : 'Drop an image here or choose a file')}</p>
          <div className="flex flex-wrap items-center gap-2">
            <input key={inputVersion} id={input} type="file" accept={formats.join(',')} disabled={disabled || uploading}
              aria-describedby={hint} className="peer sr-only"
              onChange={(event) => {
                const file = event.currentTarget.files?.[0]
                setInputVersion((version) => version + 1)
                if (file) void pick(file)
              }} />
            <label htmlFor={input} className={`auth-button inline-flex w-fit gap-2 px-4 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-3 ${disabled || uploading ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'}`}>
              <Upload aria-hidden="true" className="size-4" /> {cover || uploading ? 'Replace Cover Image' : 'Choose Cover Image'}
            </label>
            {selection?.phase === 'failed' && (
              <button type="button" className="auth-button px-4" disabled={disabled} onClick={() => { void pick(selection.file) }}>Retry upload</button>
            )}
            {selection?.phase === 'ready' && (
              <button type="button" className="auth-button px-4" disabled={disabled} onClick={() => {
                setSelection(undefined)
                setMessage('')
                onCover(savedCover)
              }}>{savedCover ? 'Keep saved cover' : 'Remove image'}</button>
            )}
          </div>
          {uploading && (
            <div className="space-y-1">
              <progress aria-label="Cover upload progress" className="block h-2 w-full accent-brand-coral" max={100} value={selection.progress} />
              <p role="status" className="text-xs text-ink-secondary">
                {selection.progress === 100 ? 'Image sent. Waiting for the server…'
                  : selection.progress === undefined ? 'Uploading cover…' : `Uploading cover… ${selection.progress}%`}
              </p>
            </div>
          )}
          {selection?.phase === 'ready' && <p role="status" className="text-xs font-medium text-[#1e7e45]">Upload complete · Ready to save</p>}
          {message && <p role="alert" className="text-sm text-danger-text">{message}</p>}
          {error && <p role="alert" className="text-sm text-danger-text">{error}</p>}
        </div>
      </div>
    </section>
  )
}
