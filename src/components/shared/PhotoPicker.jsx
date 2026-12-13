// Pick up to 3 photos (JPG / PNG / WEBP, max 5 MB each) with small previews.
// The parent owns the list: <PhotoPicker files={files} onChange={setFiles} />
// `alreadyCount` = photos the request already has (the limit is 3 in total).
// Browser checks are only for quick feedback; the server is the real check.
import { useEffect, useId, useRef, useState } from 'react'
import { Camera, X } from 'lucide-react'
import './PhotoPicker.css'

// Same limits as the backend (the server checks again)
const MAX_PHOTOS = 3
const MAX_BYTES = 5 * 1024 * 1024
const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const ALLOWED_EXTENSIONS = /\.(jpe?g|png|webp)$/i

// Some phones give an empty file type, so we also accept the file name ending
const isAllowedType = (file) =>
  ALLOWED_TYPES.includes(file.type) || (!file.type && ALLOWED_EXTENSIONS.test(file.name))

const sameFile = (a, b) => a.name === b.name && a.size === b.size && a.lastModified === b.lastModified
const fileKey = (file) => `${file.name}-${file.size}-${file.lastModified}`

// One preview. The temporary blob: link lives exactly as long as this component:
// it is revoked when the photo is removed or the picker disappears.
// (Created inside the effect so React StrictMode's mount → unmount → mount stays correct.)
function PreviewImage({ file, alt }) {
  const imgRef = useRef(null)
  useEffect(() => {
    const url = URL.createObjectURL(file)
    if (imgRef.current) imgRef.current.src = url
    return () => URL.revokeObjectURL(url)
  }, [file])
  return <img ref={imgRef} alt={alt} className="pp-thumb-img" />
}

export default function PhotoPicker({
  files,
  onChange,
  alreadyCount = 0,
  disabled = false,
  label = 'Add photos',
}) {
  const inputId = useId()
  const hintId = useId()
  const [message, setMessage] = useState('')

  const slotsLeft = Math.max(0, MAX_PHOTOS - alreadyCount - files.length)

  const handlePick = (e) => {
    const picked = Array.from(e.target.files || [])
    e.target.value = '' // so the same photo can be picked again after removing it
    if (picked.length === 0) return

    const next = [...files]
    const problems = []
    let tooMany = false

    for (const file of picked) {
      if (!isAllowedType(file)) {
        problems.push(`"${file.name}" is not a JPG, PNG or WEBP image.`)
      } else if (file.size > MAX_BYTES) {
        problems.push(`"${file.name}" is larger than 5 MB.`)
      } else if (next.some((f) => sameFile(f, file))) {
        // Already picked — skip quietly
      } else if (alreadyCount + next.length >= MAX_PHOTOS) {
        tooMany = true
      } else {
        next.push(file)
      }
    }
    if (tooMany) problems.push(`A request can have up to ${MAX_PHOTOS} photos. Extra photos were not added.`)

    setMessage(problems.join(' '))
    if (next.length !== files.length) onChange(next)
  }

  const handleRemove = (index) => {
    setMessage('')
    onChange(files.filter((_, i) => i !== index))
  }

  return (
    <div className="pp-root">
      {files.length > 0 && (
        <ul className="pp-list" aria-label="Photos you picked">
          {files.map((file, i) => (
            <li key={fileKey(file)} className="pp-item">
              <PreviewImage file={file} alt={`Picked photo ${i + 1}: ${file.name}`} />
              <button
                type="button"
                className="pp-remove"
                onClick={() => handleRemove(i)}
                disabled={disabled}
                aria-label={`Remove photo ${i + 1} (${file.name})`}
              >
                <X size={16} aria-hidden="true" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {slotsLeft > 0 ? (
        <>
          {/* The input is visually hidden but still focusable; the label is the visible button */}
          <input
            id={inputId}
            type="file"
            accept="image/jpeg,image/png,image/webp"
            multiple
            className="pp-input"
            onChange={handlePick}
            disabled={disabled}
            aria-describedby={hintId}
          />
          <label htmlFor={inputId} className={`pp-pick ${disabled ? 'is-disabled' : ''}`}>
            <Camera size={20} aria-hidden="true" />
            <span>{label}</span>
          </label>
        </>
      ) : null}

      <p id={hintId} className="pp-hint">
        {slotsLeft > 0
          ? `JPG, PNG or WEBP, up to 5 MB each. You can add ${slotsLeft} more.`
          : `Maximum of ${MAX_PHOTOS} photos reached.`}
      </p>

      <p className="pp-error" role="alert">
        {message}
      </p>
    </div>
  )
}
