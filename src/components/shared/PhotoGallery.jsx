// Thumbnails of request photos; tap one to see it bigger.
//   <PhotoGallery photos={[{ id, url }]} onExpired={refresh} onDelete={async (photo) => …} />
// onDelete is optional (no delete buttons without it) and asks "Are you sure?" first.
// The links expire after 5 minutes: when an image fails to load we call onExpired()
// so the parent can load fresh links. To avoid an endless reload loop (e.g. a link that
// fails for another reason) we give up after 2 tries in a row and show a "Try again" button.
import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Trash2, X } from 'lucide-react'
import './PhotoGallery.css'

const MAX_AUTO_REFRESH = 2

export default function PhotoGallery({ photos, onDelete, onExpired, label = 'Photos' }) {
  const [openId, setOpenId] = useState(null)
  const [confirmId, setConfirmId] = useState(null)
  const [deletingId, setDeletingId] = useState(null)
  const [gaveUp, setGaveUp] = useState(false)

  const triggerRef = useRef(null) // the thumbnail that opened the overlay (focus goes back to it)
  const reportedForRef = useRef(null) // which photo list we already reported as expired
  const failuresRef = useRef(0) // expired reports in a row without any image loading

  const openIndex = photos.findIndex((p) => p.id === openId)
  const openPhoto = openIndex >= 0 ? photos[openIndex] : null

  // ── Expired links ──
  const handleImageError = () => {
    if (reportedForRef.current === photos) return // already asked for fresh links for this list
    reportedForRef.current = photos
    failuresRef.current += 1
    if (failuresRef.current > MAX_AUTO_REFRESH) {
      setGaveUp(true)
      return
    }
    onExpired?.()
  }

  const handleImageLoad = () => {
    failuresRef.current = 0
  }

  const handleTryAgain = () => {
    failuresRef.current = 0
    reportedForRef.current = null
    setGaveUp(false)
    onExpired?.()
  }

  // ── Overlay ──
  const openOverlay = (photo, e) => {
    triggerRef.current = e.currentTarget
    setOpenId(photo.id)
  }

  // Stable function, so the overlay's keyboard effect runs only once while it is open
  const closeOverlay = useCallback(() => {
    setOpenId(null)
    triggerRef.current?.focus() // focus goes back to the thumbnail
  }, [])

  // ── Delete (with confirm step) ──
  const handleConfirmDelete = async (photo) => {
    setDeletingId(photo.id)
    try {
      await onDelete(photo)
      setConfirmId(null)
    } catch {
      // The parent shows the error message; keep the confirm step open so the user can retry
    } finally {
      setDeletingId(null)
    }
  }

  if (photos.length === 0) return null

  return (
    <div className="pg-root">
      <ul className="pg-list" aria-label={label}>
        {photos.map((photo, i) => (
          <li key={photo.id} className="pg-item">
            <button
              type="button"
              className="pg-thumb"
              onClick={(e) => openOverlay(photo, e)}
              aria-label={`Open photo ${i + 1} of ${photos.length}`}
            >
              <img
                src={photo.url}
                alt=""
                loading="lazy"
                onError={handleImageError}
                onLoad={handleImageLoad}
              />
            </button>

            {onDelete &&
              (confirmId === photo.id ? (
                <div className="pg-confirm" role="group" aria-label={`Delete photo ${i + 1}?`}>
                  <span className="pg-confirm-text">Delete?</span>
                  <button
                    type="button"
                    className="pg-btn pg-btn-danger"
                    onClick={() => handleConfirmDelete(photo)}
                    disabled={deletingId === photo.id}
                  >
                    {deletingId === photo.id ? 'Deleting…' : 'Yes'}
                  </button>
                  <button
                    type="button"
                    className="pg-btn"
                    onClick={() => setConfirmId(null)}
                    disabled={deletingId === photo.id}
                  >
                    No
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  className="pg-btn pg-delete"
                  onClick={() => setConfirmId(photo.id)}
                  aria-label={`Delete photo ${i + 1}`}
                >
                  <Trash2 size={15} aria-hidden="true" />
                  <span>Delete</span>
                </button>
              ))}
          </li>
        ))}
      </ul>

      {gaveUp && (
        <p className="pg-gave-up" role="alert">
          <span>The photos couldn&apos;t be shown.</span>
          <button type="button" className="pg-btn" onClick={handleTryAgain}>
            Try again
          </button>
        </p>
      )}

      {openPhoto && (
        <PhotoOverlay
          photo={openPhoto}
          index={openIndex}
          total={photos.length}
          onClose={closeOverlay}
          onError={handleImageError}
          onLoad={handleImageLoad}
        />
      )}
    </div>
  )
}

// The large view. Rendered into <body> so it covers the whole page.
function PhotoOverlay({ photo, index, total, onClose, onError, onLoad }) {
  const closeRef = useRef(null)

  useEffect(() => {
    closeRef.current?.focus() // focus moves into the overlay

    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose()
      // Only one button inside, so Tab simply stays on it (simple focus trap)
      if (e.key === 'Tab') {
        e.preventDefault()
        closeRef.current?.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)

    const oldOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden' // the page behind doesn't scroll

    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = oldOverflow
    }
  }, [onClose])

  return createPortal(
    <div className="pg-overlay" onClick={onClose}>
      <div
        className="pg-dialog"
        role="dialog"
        aria-modal="true"
        aria-label={`Photo ${index + 1} of ${total}`}
        onClick={(e) => e.stopPropagation()}
      >
        <button ref={closeRef} type="button" className="pg-close" onClick={onClose} aria-label="Close photo">
          <X size={22} aria-hidden="true" />
        </button>
        <img
          className="pg-large"
          src={photo.url}
          alt={`Photo ${index + 1} of ${total}`}
          onError={onError}
          onLoad={onLoad}
        />
        <p className="pg-counter">
          Photo {index + 1} of {total}
        </p>
      </div>
    </div>,
    document.body
  )
}
