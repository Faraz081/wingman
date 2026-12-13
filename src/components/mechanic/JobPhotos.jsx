// Mechanic: read-only photos of one job (View Request panel and the accepted-job screens).
// Rendered only where it is needed, so photos load only for the job being viewed,
// never for every job in the queue list.
// The server decides who may see them (any approved mechanic while pending,
// only the assigned mechanic after acceptance).
import { Camera } from 'lucide-react'
import useRequestPhotos from '../../hooks/useRequestPhotos'
import PhotoGallery from '../shared/PhotoGallery'
import './JobPhotos.css'

export default function JobPhotos({ code }) {
  const { photos, loading, error, refresh } = useRequestPhotos(code, 'mechanic')

  let body
  if (loading && photos.length === 0) {
    body = (
      <p className="jp-muted" role="status">
        Loading photos…
      </p>
    )
  } else if (error) {
    body = (
      <p className="jp-error" role="alert">
        {error}
      </p>
    )
  } else if (photos.length === 0) {
    body = <p className="jp-muted">The customer added no photos.</p>
  } else {
    body = <PhotoGallery photos={photos} label="Customer photos" onExpired={refresh} />
  }

  return (
    <section className="mech-dark-card jp-root" aria-label="Customer photos">
      <h4 className="jp-title">
        <Camera size={16} aria-hidden="true" />
        <span>Customer photos</span>
      </h4>
      {body}
    </section>
  )
}
