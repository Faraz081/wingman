import { useState } from 'react'
import { Car, Truck, Bus, Bike, Plus, Pencil, Trash2, Star, X, Check } from 'lucide-react'
import useVehicles from '../../hooks/useVehicles'
import { useRegion } from '../../region/RegionContext'
import './VehiclesCard.css'

const MAX_VEHICLES = 10
const MAX_YEAR = new Date().getFullYear() + 1

const VEHICLE_TYPES = [
  { value: 'car', label: 'Car' },
  { value: 'suv', label: 'SUV' },
  { value: 'pickup', label: 'Pickup' },
  { value: 'van', label: 'Van' },
  { value: 'motorcycle', label: 'Motorcycle' },
  { value: 'truck', label: 'Truck' },
]

function VehicleIcon({ type, size = 20 }) {
  if (type === 'pickup' || type === 'truck') return <Truck size={size} />
  if (type === 'van') return <Bus size={size} />
  if (type === 'motorcycle') return <Bike size={size} />
  return <Car size={size} />
}

const typeLabel = (type) => VEHICLE_TYPES.find((t) => t.value === type)?.label || 'Car'

export default function VehiclesCard() {
  const { isUS } = useRegion()
  const {
    vehicles,
    loading,
    error,
    addVehicle,
    updateVehicle,
    deleteVehicle,
    setDefaultVehicle,
  } = useVehicles()

  // null = form closed, 'add' = adding, vehicle object = editing that vehicle
  const [formMode, setFormMode] = useState(null)
  const [saving, setSaving] = useState(false)
  const [busyId, setBusyId] = useState(null)
  const [notice, setNotice] = useState(null) // { ok, message }

  const editing = formMode && formMode !== 'add' ? formMode : null
  const canAddMore = vehicles.length < MAX_VEHICLES

  const openAdd = () => {
    setNotice(null)
    setFormMode('add')
  }

  const openEdit = (vehicle) => {
    setNotice(null)
    setFormMode(vehicle)
  }

  const closeForm = () => setFormMode(null)

  const handleSubmit = async (e) => {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    const yearValue = form.get('year')

    const fields = {
      make: form.get('make'),
      model: form.get('model'),
      year: yearValue ? Number(yearValue) : null,
      color: form.get('color'),
      plateNumber: form.get('plateNumber'),
      vehicleType: form.get('vehicleType'),
    }
    if (!editing && form.get('isDefault') === 'on') fields.isDefault = true

    setSaving(true)
    const result = editing
      ? await updateVehicle(editing.id, fields)
      : await addVehicle(fields)
    setSaving(false)

    setNotice(result)
    if (result.ok) closeForm()
  }

  const handleSetDefault = async (vehicle) => {
    setBusyId(vehicle.id)
    setNotice(await setDefaultVehicle(vehicle.id))
    setBusyId(null)
  }

  const handleDelete = async (vehicle) => {
    const name = `${vehicle.make} ${vehicle.model} (${vehicle.plate_number})`
    if (!window.confirm(`Delete ${name}? This cannot be undone.`)) return
    setBusyId(vehicle.id)
    setNotice(await deleteVehicle(vehicle.id))
    setBusyId(null)
    if (editing?.id === vehicle.id) closeForm()
  }

  return (
    <section className="vh-card">
      {/* Header */}
      <div className="vh-header">
        <div className="vh-header-text">
          <div className="vh-title-row">
            <span className="vh-title-icon"><Car size={18} /></span>
            <h3 className="vh-title">My Vehicles</h3>
            {!loading && <span className="vh-count">{vehicles.length}/{MAX_VEHICLES}</span>}
          </div>
          <p className="vh-subtitle">
            Save your cars once, then pick one in seconds when you need roadside help.
          </p>
        </div>

        {!formMode && canAddMore && (
          <button type="button" className="vh-btn-primary" onClick={openAdd}>
            <Plus size={16} />
            <span>Add Vehicle</span>
          </button>
        )}
      </div>

      {/* Success / error message */}
      {notice && (
        <p className={`vh-notice ${notice.ok ? 'is-ok' : 'is-error'}`}>{notice.message}</p>
      )}

      {/* Add / Edit form */}
      {formMode && (
        <form key={editing?.id || 'new'} className="vh-form" onSubmit={handleSubmit}>
          <div className="vh-form-head">
            <h4>{editing ? 'Edit Vehicle' : 'Add a Vehicle'}</h4>
            <button type="button" className="vh-icon-btn" onClick={closeForm} title="Close">
              <X size={16} />
            </button>
          </div>

          <div className="vh-form-grid">
            <label className="vh-field">
              <span>MAKE *</span>
              <input name="make" defaultValue={editing?.make || ''} placeholder="Toyota" maxLength={50} required />
            </label>

            <label className="vh-field">
              <span>MODEL *</span>
              <input name="model" defaultValue={editing?.model || ''} placeholder="Corolla" maxLength={50} required />
            </label>

            <label className="vh-field">
              <span>PLATE NUMBER *</span>
              <input
                name="plateNumber"
                defaultValue={editing?.plate_number || ''}
                placeholder={isUS ? "TX-7829" : "LEC-4421"}
                maxLength={20}
                className="vh-plate-input"
                required
              />
            </label>

            <label className="vh-field">
              <span>VEHICLE TYPE</span>
              <select name="vehicleType" defaultValue={editing?.vehicle_type || 'car'}>
                {VEHICLE_TYPES.map((t) => (
                  <option key={t.value} value={t.value}>{t.label}</option>
                ))}
              </select>
            </label>

            <label className="vh-field">
              <span>YEAR</span>
              <input
                name="year"
                type="number"
                min="1950"
                max={MAX_YEAR}
                defaultValue={editing?.year || ''}
                placeholder="2019"
              />
            </label>

            <label className="vh-field">
              <span>COLOR</span>
              <input name="color" defaultValue={editing?.color || ''} placeholder="White" maxLength={30} />
            </label>
          </div>

          {!editing && vehicles.length > 0 && (
            <label className="vh-checkbox">
              <input type="checkbox" name="isDefault" />
              <span>Make this my default vehicle</span>
            </label>
          )}

          <div className="vh-form-actions">
            <button type="button" className="vh-btn-ghost" onClick={closeForm}>Cancel</button>
            <button type="submit" className="vh-btn-primary" disabled={saving}>
              <Check size={16} />
              <span>{saving ? 'Saving...' : editing ? 'Save Changes' : 'Add Vehicle'}</span>
            </button>
          </div>
        </form>
      )}

      {/* List */}
      {loading ? (
        <p className="vh-muted">Loading your vehicles...</p>
      ) : error ? (
        <p className="vh-notice is-error">{error}</p>
      ) : vehicles.length === 0 ? (
        !formMode && (
          <div className="vh-empty">
            <div className="vh-empty-icon"><Car size={26} /></div>
            <h4>No vehicles saved yet</h4>
            <p>Add your car so mechanics know exactly what to look for and which tools to bring.</p>
            <button type="button" className="vh-btn-primary" onClick={openAdd}>
              <Plus size={16} />
              <span>Add Your First Vehicle</span>
            </button>
          </div>
        )
      ) : (
        <div className="vh-list">
          {vehicles.map((v) => (
            <div key={v.id} className={`vh-item ${v.is_default ? 'is-default' : ''}`}>
              <div className="vh-item-icon">
                <VehicleIcon type={v.vehicle_type} />
              </div>

              <div className="vh-item-info">
                <div className="vh-item-title-row">
                  <h4 className="vh-item-name">
                    {v.make} {v.model}
                    {v.year ? <span className="vh-item-year"> {v.year}</span> : null}
                  </h4>
                  {v.is_default && (
                    <span className="vh-default-badge">
                      <Star size={11} fill="currentColor" />
                      <span>Default</span>
                    </span>
                  )}
                </div>
                <p className="vh-item-meta">
                  {typeLabel(v.vehicle_type)}
                  {v.color ? ` • ${v.color}` : ''}
                </p>
              </div>

              <span className="vh-plate">{v.plate_number}</span>

              <div className="vh-item-actions">
                {!v.is_default && (
                  <button
                    type="button"
                    className="vh-btn-small"
                    onClick={() => handleSetDefault(v)}
                    disabled={busyId === v.id}
                    title="Make default"
                  >
                    <Star size={14} />
                    <span>Set default</span>
                  </button>
                )}
                <button
                  type="button"
                  className="vh-icon-btn"
                  onClick={() => openEdit(v)}
                  disabled={busyId === v.id}
                  title="Edit"
                >
                  <Pencil size={15} />
                </button>
                <button
                  type="button"
                  className="vh-icon-btn is-danger"
                  onClick={() => handleDelete(v)}
                  disabled={busyId === v.id}
                  title="Delete"
                >
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {!loading && !canAddMore && (
        <p className="vh-muted">You've reached the limit of {MAX_VEHICLES} saved vehicles.</p>
      )}
    </section>
  )
}