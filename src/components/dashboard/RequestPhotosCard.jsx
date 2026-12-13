// Customer: photos of my active request.
// Add more / delete while the request is pending or accepted; read-only afterwards.
// The server checks the same rules again (PHOTO_DELETE_STATUSES in server/config/uploads.js).
import { useState } from 'react'
import { apiFetch, apiUpload } from '../../api/client'
import useRequestPhotos from '../../hooks/useRequestPhotos'
import PhotoGallery from '../shared/PhotoGallery'
import PhotoPicker from '../shared/PhotoPicker'
import './RequestPhotosCard.css'

const EDIT_STATUSES = ['pending', 'accepted']

export default function RequestPhotosCard({ code, status }) {
  const { photos, loading, error, refresh } = useRequestPhotos(code, 'customer')
  const [picked, setPicked] = useState([])
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  const canEdit = EDIT_STATUSES.includes(status)

  const handleUpload = async () => {
    setBusy(true)
    setMessage('')
    try {
      const formData = new FormData()
      picked.forEach((file) => formData.append('photos', file))
      await apiUpload(`/api/requests/${encodeURIComponent(code)}/photos`, { formData })
      setPicked([])
      refresh()
    } catch (err) {
      setMessage(err.message) // e.g. too many uploads, storage unavailable
    } finally {
      setBusy(false)
    }
  }

  const handleDelete = async (photo) => {
    setMessage('')
    try {
      await apiFetch(`/api/requests/${encodeURIComponent(code)}/photos/${photo.id}`, { method: 'DELETE' })
      refresh()
    } catch (err) {
      setMessage(err.message)
      throw err // keeps the gallery's confirm step open
    }
  }

  // Read-only and nothing to show → no card at all
  if (!canEdit && !loading && photos.length === 0 && !error) return null

  return (
    <section className="rpc-root" aria-labelledby={`rpc-title-${code}`}>
      <h5 id={`rpc-title-${code}`} className="rpc-title">
        Photos {photos.length > 0 && <span className="rpc-count">({photos.length} of 3)</span>}
      </h5>

      {loading && photos.length === 0 && (
        <p className="rpc-muted" role="status">
          Loading photos…
        </p>
      )}
      {error && (
        <p className="rpc-error" role="alert">
          {error}
        </p>
      )}

      <PhotoGallery
        photos={photos}
        label="Photos of your request"
        onExpired={refresh}
        onDelete={canEdit ? handleDelete : undefined}
      />

      {canEdit && (
        <>
          <PhotoPicker
            files={picked}
            onChange={setPicked}
            alreadyCount={photos.length}
            disabled={busy || loading}
            label={photos.length ? 'Add more photos' : 'Add photos'}
          />
          {picked.length > 0 && (
            <button type="button" className="rpc-upload" onClick={handleUpload} disabled={busy}>
              {busy ? 'Uploading…' : `Upload ${picked.length} photo${picked.length > 1 ? 's' : ''}`}
            </button>
          )}
        </>
      )}

      {!canEdit && photos.length > 0 && (
        <p className="rpc-muted">Photos can&apos;t be changed after the mechanic is on the way.</p>
      )}

      {message && (
        <p className="rpc-error" role="alert">
          {message}
        </p>
      )}
    </section>
  )
}
