import { useRef, useState } from 'react'
import { SpinnerGap, UploadSimple, WarningCircle } from '@phosphor-icons/react'
import { api } from '../../data'
import { cn } from '../../lib/utils'
import { IMAGE_INPUT_ACCEPT } from '../../lib/imageUpload'

/**
 * Device file picker + drag-and-drop zone for images. Files are uploaded via
 * the active backend (`api.admin.uploadImage`) and returned to the caller as
 * `{ url, alt, name }` items.
 */
export function ImageDropzone({
  onUploaded,
  multiple = true,
  label = 'Upload images from your device',
  buttonLabel = 'Choose from device',
  hint,
  compact = false,
  className,
}) {
  const inputRef = useRef(null)
  const [busy, setBusy] = useState(false)
  const [dragging, setDragging] = useState(false)
  const [error, setError] = useState('')

  const handleFiles = async (fileList) => {
    const files = Array.from(fileList || [])
    if (!files.length || busy) return
    setError('')
    setBusy(true)
    const uploaded = []
    const problems = []
    for (const file of files) {
      try {
        const result = await api.admin.uploadImage(file)
        uploaded.push({ url: result.url, alt: '', name: file.name })
      } catch (uploadError) {
        problems.push(uploadError.message || `${file.name || 'The image'} could not be uploaded.`)
      }
    }
    setBusy(false)
    if (uploaded.length) onUploaded?.(uploaded)
    if (problems.length) setError(problems[0])
  }

  const onDrop = (event) => {
    event.preventDefault()
    setDragging(false)
    if (!busy) handleFiles(event.dataTransfer?.files)
  }

  return (
    <div className={className}>
      <div
        onDragOver={(event) => {
          event.preventDefault()
          if (!busy) setDragging(true)
        }}
        onDragLeave={(event) => {
          event.preventDefault()
          setDragging(false)
        }}
        onDrop={onDrop}
        className={cn(
          'flex flex-col items-center justify-center gap-2 rounded-card border border-dashed px-4 text-center transition-colors',
          compact ? 'py-3' : 'py-5',
          dragging ? 'border-brand bg-mint' : 'border-line bg-surface/60 hover:border-brand/50',
        )}
      >
        <input
          ref={inputRef}
          type="file"
          accept={IMAGE_INPUT_ACCEPT}
          multiple={multiple}
          className="sr-only"
          aria-label={label}
          onChange={(event) => {
            const files = event.target.files
            handleFiles(files)
            event.target.value = ''
          }}
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={busy}
          className="inline-flex h-10 items-center gap-1.5 rounded-btn border border-line bg-white px-4 text-small font-semibold text-ink transition-[background-color,border-color,transform] hover:border-ink active:scale-[0.98] disabled:cursor-wait disabled:opacity-60"
        >
          {busy ? (
            <SpinnerGap size={16} className="animate-spin" aria-hidden="true" />
          ) : (
            <UploadSimple size={16} aria-hidden="true" />
          )}
          {busy ? 'Uploading…' : buttonLabel}
        </button>
        <p className="text-caption text-muted">
          {hint ||
            `JPG, PNG or WebP · up to 20 MB${multiple ? ' each' : ''} · or drag and drop ${multiple ? 'photos' : 'a photo'} here`}
        </p>
      </div>
      {error && (
        <p role="alert" className="mt-2 flex items-start gap-1.5 text-caption font-medium text-danger">
          <WarningCircle size={14} className="mt-0.5 shrink-0" aria-hidden="true" />
          {error}
        </p>
      )}
    </div>
  )
}
