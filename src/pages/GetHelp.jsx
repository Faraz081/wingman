import { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import MapView from '../components/shared/MapView';
import PhotoPicker from '../components/shared/PhotoPicker';
import { useLiveUpdates, usePollInterval } from '../hooks/useLiveUpdates';
import useNearbyMechanics from '../hooks/useNearbyMechanics';
import { searchPlaces, reverseGeocode } from '../utils/geocode';
import {
  Disc,
  Truck,
  AlertTriangle,
  MapPin,
  Car,
  FileText,
  BadgePercent,
  CheckCircle2,
  Clock,
  ArrowRight,
  ArrowLeft,
  ShieldCheck,
  Sparkles,
  Zap,
  X,
  Navigation,
  Check,
  Radio,
  Plus,
  Users,
  RefreshCw,
  Headphones,
  Star,
  Wrench,
  Search,
} from 'lucide-react';
import './GetHelp.css';
import logoImg from '../assets/Glossy-Chrome Blue-Winged- Emblem.png';
import useCurrentUser from '../hooks/useCurrentUser';
import useServices from '../hooks/useServices';
import useVehicles from '../hooks/useVehicles';
import { useActiveRequest, useRequestOffers } from '../hooks/useRequests';
import { getServiceIcon } from '../utils/serviceIcons';
import { formatPKR, STATUS_LABELS } from '../utils/format';
import { apiFetch, apiUpload } from '../api/client';
import { sharedRequestStore } from '../services/sharedRequestStore';
import { useRegion } from '../region/RegionContext';

const QUICK_LOCATIONS_PK = [
  { label: 'M2 Motorway, Exit 12 (Bhera)', area: 'Motorway M2' },
  { label: 'Lahore Ring Road, DHA Phase 5', area: 'Ring Road / DHA' },
  { label: 'Main Boulevard, Gulberg III', area: 'Central City' },
  { label: 'Islamabad Highway, Faizabad Junction', area: 'Twin Cities' },
  { label: 'Shahrah-e-Faisal, Near Airport', area: 'Karachi Metro' },
];

const QUICK_LOCATIONS_US = [
  { label: 'I-10 West at Loop 610, Houston', area: 'Houston Metro' },
  { label: 'Westheimer Rd & Post Oak (Galleria)', area: 'Galleria Area' },
  { label: 'I-40 East & Briley Pkwy, Nashville', area: 'Nashville Metro' },
  { label: 'I-45 North at FM 1960, Spring', area: 'North Freeway' },
  { label: 'Broadway & 4th Ave, Downtown Nashville', area: 'Downtown Core' },
];

// Only asked for the Flat Tire service
const SPARE_TIRE_OPTIONS = [
  {
    id: 'yes-trunk',
    label: 'Yes, in trunk',
    tag: 'Recommended',
    desc: 'Mechanic will assist in swapping onto axle',
    icon: Disc,
  },
  {
    id: 'no-spare',
    label: 'No spare tire',
    tag: 'Puncture Kit',
    desc: 'Need on-site puncture kit & air inflation',
    icon: AlertTriangle,
  },
  {
    id: 'completely-shredded',
    label: 'Tire completely shredded',
    tag: 'Tow / Replace',
    desc: 'Require delivery of new tire or tow truck',
    icon: Truck,
  },
];

const TIRE_POSITIONS = [
  'Front Left',
  'Front Right',
  'Rear Left',
  'Rear Right',
  'Multiple Wheels Affected',
];

const VEHICLE_TYPES = [
  { value: 'car', label: 'Car' },
  { value: 'suv', label: 'SUV' },
  { value: 'pickup', label: 'Pickup' },
  { value: 'van', label: 'Van' },
  { value: 'motorcycle', label: 'Motorcycle' },
  { value: 'truck', label: 'Truck' },
];

const URGENCY_OPTIONS = [
  { value: 'normal', label: "Normal — I'm parked safely" },
  { value: 'high', label: "Emergency — I'm in an unsafe spot" },
];

const STEPS = [
  { num: 1, label: 'What happened?', icon: Disc, title: 'Vehicle Issue' },
  { num: 2, label: 'Where are you?', icon: MapPin, title: 'Breakdown Coordinates' },
  { num: 3, label: 'Your Vehicle', icon: Car, title: 'Vehicle Specs' },
  { num: 4, label: 'Service Details', icon: FileText, title: 'Incident Details' },
  { num: 5, label: 'Live Quotes', icon: BadgePercent, title: 'Mechanic Offers' },
];

const CANCELLABLE_STATUSES = ['pending', 'accepted'];

// Last step the user fills in. Step 5 (offers) only appears once a real request exists.
const LAST_FORM_STEP = 4;

// "AR" from "Ali Raza"
const initialsOf = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();


// Map starts here until the customer shares GPS or drags the pin (Lahore for PK, Houston for US)
const DEFAULT_CENTER_PK = { lat: 31.5204, lng: 74.3587 };
const DEFAULT_CENTER_US = { lat: 29.7604, lng: -95.3698 };

export default function GetHelp() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isUS, link } = useRegion();

  const defaultCenter = isUS ? DEFAULT_CENTER_US : DEFAULT_CENTER_PK;
  const quickLocations = isUS ? QUICK_LOCATIONS_US : QUICK_LOCATIONS_PK;

  const formatMoney = (amt) => {
    if (amt === null || amt === undefined) return '—';
    const num = Number(amt);
    return isUS ? `$${num.toLocaleString('en-US')}` : formatPKR(num);
  };

  // Only logged-in customers can request help (others are redirected)
  useCurrentUser({ requiredRole: 'customer' });

  // Real data
  const { services, loading: servicesLoading, error: servicesError } = useServices();
  const { vehicles, loading: vehiclesLoading } = useVehicles();
  const { activeRequest, loading: activeLoading } = useActiveRequest();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  // Read shared assistant request store
  const initialAssistantData = sharedRequestStore.get();
  const queryParams = new URLSearchParams(location.search);
  const queryStep = queryParams.get('step');

  // Determine initial step with safety checks
  const getInitialStep = () => {
    const targetStep = queryStep ? parseInt(queryStep, 10) : initialAssistantData?.currentStep;
    const savedActiveStep = typeof window !== 'undefined' && window.sessionStorage
      ? window.sessionStorage.getItem('wingman_active_step')
      : null;

    const stepToTest = targetStep || (savedActiveStep ? parseInt(savedActiveStep, 10) : 1);

    // Step 5 requested: open the first step with a missing value,
    // or the review step (4) if everything is filled in but nothing has been sent yet.
    if (stepToTest >= 5) {
      const slug = initialAssistantData?.selectedSlug || queryParams.get('service');
      if (!slug) return 1;

      const loc = initialAssistantData?.locationText || '';
      const c = initialAssistantData?.coords;
      if (!loc || loc.trim().length < 3 || !c) {
        return 2; // Missing location or coordinates -> open step 2
      }

      const veh = initialAssistantData?.manualVehicle;
      if (!veh?.make?.trim() || !veh?.model?.trim()) {
        return 3; // Missing vehicle specs -> open step 3
      }

      return LAST_FORM_STEP;
    }

    if (stepToTest >= 1 && stepToTest <= LAST_FORM_STEP) {
      return stepToTest;
    }

    return 1;
  };

  const [currentStep, setCurrentStep] = useState(getInitialStep);

  // ── Step 1: service (pre-selected from assistant data or ?service=<slug>) ──
  const [selectedSlug, setSelectedSlug] = useState(
    () => initialAssistantData?.selectedSlug || queryParams.get('service') || ''
  );
  const selectedService = services.find((s) => s.slug === selectedSlug) || services[0] || null;
  const isFlatTire = selectedService?.slug === 'flat_tire';

  // ── Step 2: location ──
  const [locationText, setLocationText] = useState(
    () => initialAssistantData?.locationText || ''
  );
  const [coords, setCoords] = useState(
    () => initialAssistantData?.coords || null
  ); // { lat, lng }
  const [isLocating, setIsLocating] = useState(false);
  const [locationError, setLocationError] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [searchResults, setSearchResults] = useState([]); // several matches → customer picks one
  const [pinnedPlace, setPinnedPlace] = useState('');     // name of the place the pin moved to

  // Move the pin to a found place. The customer's own text (landmarks!) is kept.
  const goToPlace = (place) => {
    setCoords({ lat: place.lat, lng: place.lng });
    setPinnedPlace(place.label);
    setSearchResults([]);
    setLocationError('');
  };

  // Search what the customer typed (Enter, the Search button, or a quick-location chip)
  const handleSearchLocation = async (text = locationText) => {
    const query = text.trim();
    if (query.length < 3) {
      setLocationError('Type at least 3 characters to search, or use GPS.');
      return;
    }
    setIsSearching(true);
    setLocationError('');
    setSearchResults([]);
    try {
      const places = await searchPlaces(query, {
        near: coords || defaultCenter,
        // US customers search the US; Pakistan region searches Pakistan + Saudi Arabia
        countries: isUS ? ['us'] : ['pk', 'sa'],
      });
      if (places.length === 0) {
        setLocationError(
          `No place found. Try adding the city, e.g. ${isUS ? '"Westheimer Rd, Houston"' : '"Liberty Market, Lahore"'}.`
        );
      } else if (places.length === 1) {
        goToPlace(places[0]);
      } else {
        setSearchResults(places);
      }
    } catch (err) {
      setLocationError(err.message || 'Search failed. Please try again.');
    } finally {
      setIsSearching(false);
    }
  };

  // After GPS / dragging: replace "Near 33.6, 73.1" with a real address.
  // Only the latest pin wins (older, slower answers are ignored),
  // and text the customer typed themselves is never overwritten.
  const addressRequestRef = useRef(0);
  const fillAddress = async (pos) => {
    const requestNo = ++addressRequestRef.current;
    try {
      const label = await reverseGeocode(pos);
      if (!label || requestNo !== addressRequestRef.current) return;
      setLocationText((current) =>
        !current.trim() || current.startsWith('Near ') ? label.slice(0, 200) : current
      );
    } catch {
      // Keep the "Near …" text if the lookup fails
    }
  };
  // Mechanics available near the pin (count + rough dots only — privacy)
  const { nearby } = useNearbyMechanics(coords, selectedService?.slug);
  const nearbyMarkers = useMemo(
    () => (nearby?.mechanics || []).map((m) => ({ lat: m.approxLat, lng: m.approxLng, color: '#38BDF8' })),
    [nearby]
  );

  // Customer dragged the pin to their exact spot
  const handlePinMoved = (pos) => {
    setCoords(pos);
    setLocationError('');
    setPinnedPlace('');
    setSearchResults([]);
    if (!locationText.trim() || locationText.startsWith('Near ')) {
      setLocationText(`Near ${pos.lat}, ${pos.lng}`);
    }
    fillAddress(pos);
  };

  // ── Step 3: vehicle (saved one, or typed in) ──
  const defaultVehicle = vehicles.find((v) => v.is_default) || vehicles[0] || null;
  const [vehicleChoice, setVehicleChoice] = useState(
    () => (initialAssistantData?.vehicleChoice || null)
  ); // vehicle id | 'manual' | null (= default)
  const effectiveChoice = vehicleChoice ?? (defaultVehicle ? defaultVehicle.id : 'manual');
  const chosenVehicle =
    effectiveChoice === 'manual' ? null : vehicles.find((v) => v.id === effectiveChoice) || null;
  const usingManual = !chosenVehicle;
  const [manualVehicle, setManualVehicle] = useState(
    () => initialAssistantData?.manualVehicle || {
      make: '',
      model: '',
      year: '',
      color: '',
      plateNumber: '',
      vehicleType: 'car',
    }
  );

  // ── Step 4: details ──
  const [urgency, setUrgency] = useState(
    () => initialAssistantData?.urgency || 'normal'
  );
  const [spareTire, setSpareTire] = useState(
    () => initialAssistantData?.spareTire || 'yes-trunk'
  );
  const [affectedTire, setAffectedTire] = useState(
    () => initialAssistantData?.affectedTire || 'Front Right'
  );
  const [notes, setNotes] = useState(
    () => initialAssistantData?.notes || ''
  );

  // ── Submit / result ──
  const [stepError, setStepError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [createdRequest, setCreatedRequest] = useState(null);
  const [isCancelling, setIsCancelling] = useState(false);
  // Optional photos (sent only AFTER the request exists): null | 'uploading' | 'done' | 'failed'
  const [photos, setPhotos] = useState([]);
  const [photoUpload, setPhotoUpload] = useState(null);

  // Consume and clear the starting step flag after load to prevent repeat skips on refresh
  useEffect(() => {
    try {
      sessionStorage.setItem('wingman_active_step', String(currentStep));
    } catch (e) { }

    if (initialAssistantData?.currentStep) {
      sharedRequestStore.clearStep();
    }

    const params = new URLSearchParams(location.search);
    if (params.has('step')) {
      params.delete('step');
      const newSearch = params.toString();
      window.history.replaceState({}, '', location.pathname + (newSearch ? `?${newSearch}` : ''));
    }
  }, []);

  // Remember the active step for refreshes
  useEffect(() => {
    try {
      sessionStorage.setItem('wingman_active_step', String(currentStep));
    } catch (e) { }
  }, [currentStep]);

  // Listen for in-page updates when user is already on /get-help
  useEffect(() => {
    const handleAssistantUpdate = (e) => {
      const data = e.detail || sharedRequestStore.get();
      if (!data) return;

      if (data.selectedSlug) setSelectedSlug(data.selectedSlug);
      if (data.locationText) setLocationText(data.locationText);
      if (data.coords) setCoords(data.coords);
      if (data.manualVehicle) {
        setManualVehicle(data.manualVehicle);
        setVehicleChoice('manual');
      }
      if (data.urgency) setUrgency(data.urgency);
      if (data.notes) setNotes(data.notes);
      if (data.spareTire) setSpareTire(data.spareTire);
      if (data.affectedTire) setAffectedTire(data.affectedTire);

      let target = data.currentStep || 5;
      if (target >= 5) {
        if (!data.selectedSlug) {
          target = 1;
        } else if (!data.locationText || data.locationText.trim().length < 3 || !data.coords) {
          target = 2;
        } else if (!data.manualVehicle?.make?.trim() || !data.manualVehicle?.model?.trim()) {
          target = 3;
        } else {
          target = LAST_FORM_STEP; // all filled in → review & send
        }
      }

      setCurrentStep(target);
      sharedRequestStore.clearStep();
      try {
        sessionStorage.setItem('wingman_active_step', String(target));
      } catch (err) { }
    };

    window.addEventListener('wingman:assistant-request-updated', handleAssistantUpdate);
    return () => {
      window.removeEventListener('wingman:assistant-request-updated', handleAssistantUpdate);
    };
  }, []);

  // ── Step 5: offers ──
  // Show offers for the request just sent, or for an existing request still waiting for offers
  const offersRequest =
    createdRequest || (activeRequest?.status === 'pending' ? activeRequest : null);
  const offersPollMs = usePollInterval(60000, 10000);
  const {
    offers,
    requestStatus,
    error: offersError,
    refresh: refreshOffers,
  } = useRequestOffers(offersRequest?.request_code, { intervalMs: offersPollMs });

  // Show new or withdrawn offers instantly, but only for THIS request
  useLiveUpdates(['offer:new', 'offer:withdrawn'], refreshOffers, {
    match: (data) => data.code === offersRequest?.request_code,
  });

  // Accept / decline buttons: which offer is being accepted, and any error to show
  const [acceptingId, setAcceptingId] = useState(null);
  const [offerActionError, setOfferActionError] = useState('');

  const bestPrice = offers.length ? Math.min(...offers.map((o) => o.price)) : null;
  const fastestEta = offers.length ? Math.min(...offers.map((o) => o.eta_minutes)) : null;

  // Which step is on screen: always the offers step once a request exists
  const displayStep = offersRequest ? 5 : currentStep;

  // Move keyboard focus to the offers heading when step 5 appears (accessibility)
  useEffect(() => {
    if (displayStep !== 5) return undefined;
    const timer = setTimeout(() => {
      const heading = document.getElementById('gh-step-5-heading');
      if (heading) heading.focus();
    }, 50);
    return () => clearTimeout(timer);
  }, [displayStep]);

  // Request no longer waiting (accepted / cancelled elsewhere) → dashboard
  useEffect(() => {
    if (offersRequest && requestStatus && requestStatus !== 'pending') {
      navigate(link('/dashboard'));
    }
  }, [offersRequest, requestStatus, navigate, link]);

  const vehicleSummary = chosenVehicle
    ? `${chosenVehicle.make} ${chosenVehicle.model}${chosenVehicle.plate_number ? ` • ${chosenVehicle.plate_number}` : ''}`
    : `${manualVehicle.make} ${manualVehicle.model}`.trim();

  const coordsText = coords ? `${coords.lat}° N, ${coords.lng}° E` : 'GPS not shared yet';

  // ── Navigation ──
  const goToStep = (step) => {
    setStepError('');
    setCurrentStep(step);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const validateStep = (step) => {
    if (step === 1 && !selectedService) return 'Please choose what happened to your vehicle';
    if (step === 2 && locationText.trim().length < 3) return 'Please enter your location or use GPS';
    if (step === 3 && usingManual && (!manualVehicle.make.trim() || !manualVehicle.model.trim())) {
      return 'Please enter your vehicle make and model';
    }
    return '';
  };

  const handleNext = () => {
    const error = validateStep(currentStep);
    if (error) {
      setStepError(error);
      return;
    }
    if (currentStep < LAST_FORM_STEP) {
      goToStep(currentStep + 1);
    } else {
      submitRequest();
    }
  };

  const handleBack = () => {
    if (currentStep > 1 && !offersRequest) {
      goToStep(currentStep - 1);
    } else {
      navigate(-1);
    }
  };

  // ── Real GPS from the browser ──
  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      setLocationError('GPS is not available on this device. Please type your address.');
      return;
    }
    setIsLocating(true);
    setLocationError('');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const found = {
          lat: Number(position.coords.latitude.toFixed(6)),
          lng: Number(position.coords.longitude.toFixed(6)),
        };
        setCoords(found);
        if (!locationText.trim()) setLocationText(`Near ${found.lat}, ${found.lng}`);
        setPinnedPlace('');
        fillAddress(found);
        setIsLocating(false);
      },
      (error) => {
        setIsLocating(false);
        setLocationError(
          error.code === 1
            ? 'Location permission was denied. Please allow location access or type your address.'
            : 'Could not get your location. Please type your address.'
        );
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 }
    );
  };

  // Photos go up only after the request exists. A failure here never
  // turns the request into a failure: it was already sent.
  const uploadPickedPhotos = async (code) => {
    setPhotoUpload('uploading');
    try {
      const formData = new FormData();
      photos.forEach((file) => formData.append('photos', file));
      await apiUpload(`/api/requests/${encodeURIComponent(code)}/photos`, { formData });
      setPhotoUpload('done');
      setPhotos([]);
    } catch (err) {
      console.warn('Photo upload failed:', err.message);
      setPhotoUpload('failed');
    }
  };

  // ── Send the request to the backend ──
  const submitRequest = async () => {
    setIsSubmitting(true);
    setStepError('');

    const body = {
      serviceSlug: selectedService.slug,
      locationText: locationText.trim(),
      urgency,
      notes: notes.trim(),
      ...(coords && { latitude: coords.lat, longitude: coords.lng }),
      ...(usingManual
        ? {
          vehicle: {
            make: manualVehicle.make,
            model: manualVehicle.model,
            year: manualVehicle.year || null,
            color: manualVehicle.color,
            plateNumber: manualVehicle.plateNumber,
            vehicleType: manualVehicle.vehicleType,
          },
        }
        : { vehicleId: chosenVehicle.id }),
      ...(isFlatTire && { serviceDetails: { spareTire, affectedTire } }),
    };

    try {
      const data = await apiFetch('/api/requests', { method: 'POST', body });
      setCreatedRequest(data.request);
      // The draft has been sent — don't pre-fill it again next time
      sharedRequestStore.clear();
      try {
        sessionStorage.removeItem('wingman_active_step');
      } catch (e) { }
      window.scrollTo({ top: 0, behavior: 'smooth' });
      if (photos.length > 0) uploadPickedPhotos(data.request.request_code);
    } catch (err) {
      setStepError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // ── Cancel a request ──
  const handleCancelRequest = async (code) => {
    if (!window.confirm(`Cancel request ${code}?`)) return;
    setIsCancelling(true);
    try {
      await apiFetch(`/api/requests/${code}/cancel`, {
        method: 'POST',
        body: { reason: 'Cancelled by customer' },
      });
      setCreatedRequest(null);
      sharedRequestStore.clear();
      try {
        sessionStorage.removeItem('wingman_active_step');
      } catch (e) { }
      navigate(link('/dashboard'));
    } catch (err) {
      alert(err.message);
    } finally {
      setIsCancelling(false);
    }
  };

  const handleExitConsole = () => {
    sharedRequestStore.clear();
    try {
      sessionStorage.removeItem('wingman_active_step');
    } catch (e) { }
    navigate(link('/dashboard'));
  };

  // ── Accept / decline an offer ──
  const handleAcceptOffer = async (offer) => {
    const ok = window.confirm(
      `Accept ${offer.mechanic.full_name}'s offer of ${formatMoney(offer.price)} (about ${offer.eta_minutes} min)?`
    );
    if (!ok) return;
    setAcceptingId(offer.id);
    setOfferActionError('');
    try {
      await apiFetch(`/api/requests/${offersRequest.request_code}/offers/${offer.id}/accept`, {
        method: 'POST',
      });
      navigate(link('/dashboard'));
    } catch (err) {
      setOfferActionError(err.message);
      refreshOffers();
    } finally {
      setAcceptingId(null);
    }
  };

  const handleDeclineOffer = async (offer) => {
    setOfferActionError('');
    try {
      await apiFetch(`/api/requests/${offersRequest.request_code}/offers/${offer.id}/reject`, {
        method: 'POST',
      });
      refreshOffers();
    } catch (err) {
      setOfferActionError(err.message);
    }
  };

  // ── Shared page shell (background + top bar) ──
  const renderShell = (centerText, content) => (
    <div className="gh-page">
      <div className="gh-mesh-glows">
        <div className="gh-glow-mesh-1" />
        <div className="gh-glow-mesh-2" />
        <div className="gh-glow-center" />
      </div>
      <div className="gh-bg-noise" />

      <header className="gh-topbar">
        <div className="gh-topbar-inner">
          <div className="gh-brand" onClick={() => navigate(link('/'))} role="button" tabIndex={0} aria-label="Wingman Home">
            <div className="gh-brand-logo-wrap">
              <img src={logoImg} alt="Wingman Logo" className="gh-brand-logo-img" />
            </div>
            <div className="gh-brand-text">
              <span className="gh-brand-name">
                <span className="gh-brand-wing">WING</span>
                <span className="gh-brand-man">MAN</span>
              </span>
              <span className="gh-brand-tagline-text">ROADSIDE CONSOLE</span>
            </div>
          </div>

          <div className="gh-topbar-center">
            <div className="gh-live-radar-pill">
              <span className="gh-live-dot" />
              <span>{centerText}</span>
            </div>
          </div>

          <div className="gh-topbar-right">
            <button type="button" className="gh-topbar-exit" onClick={handleExitConsole}>
              <span>Exit Console</span>
              <X size={16} />
            </button>
          </div>
        </div>
      </header>

      <main className="gh-container">{content}</main>
    </div>
  );

  // ── Loading ──
  if (servicesLoading || activeLoading) {
    return renderShell(
      'CONNECTING TO DISPATCH NETWORK',
      <div className="gh-console-card">
        <div className="gh-card-body">
          <p className="gh-view-desc">Loading...</p>
        </div>
      </div>
    );
  }

  // ── Services failed to load ──
  if (servicesError || services.length === 0) {
    return renderShell(
      'DISPATCH NETWORK UNAVAILABLE',
      <div className="gh-console-card">
        <div className="gh-card-body">
          <h2 className="gh-view-title">We couldn't load our services</h2>
          <p className="gh-view-desc">Please check your connection and refresh the page.</p>
        </div>
      </div>
    );
  }

  // ── A mechanic is already assigned to the customer's request ──
  if (activeRequest && !createdRequest && activeRequest.status !== 'pending') {
    const canCancel = CANCELLABLE_STATUSES.includes(activeRequest.status);
    return renderShell(
      <>
        YOUR REQUEST: <strong>{(STATUS_LABELS[activeRequest.status] || '').toUpperCase()}</strong>
      </>,
      <div className="gh-console-card">
        <div className="gh-card-laser-rim" />
        <div className="gh-card-body">
          <div className="gh-view-header">
            <div className="gh-view-number-chip">
              <Clock size={14} />
              <span>{activeRequest.request_code}</span>
            </div>
            <h2 className="gh-view-title">You already have an active request</h2>
            <p className="gh-view-desc">
              {activeRequest.service.name} at {activeRequest.location_text} — {STATUS_LABELS[activeRequest.status]}.
              You can send a new request once this one is completed or cancelled.
            </p>
          </div>

          <div className="gh-quotes-bottom-bar">
            {canCancel ? (
              <button
                type="button"
                className="gh-quotes-cancel-request-btn"
                onClick={() => handleCancelRequest(activeRequest.request_code)}
                disabled={isCancelling}
              >
                <X size={15} />
                <span>{isCancelling ? 'Cancelling...' : 'Cancel Request'}</span>
              </button>
            ) : (
              <span />
            )}
            <button type="button" className="gh-nav-next-btn" onClick={() => navigate(link('/dashboard'))}>
              <span>View on Dashboard</span>
              <ArrowRight size={17} />
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ── The wizard ──
  return renderShell(
    offersRequest ? (
      <>
        REQUEST <strong>{offersRequest.request_code}</strong>:{' '}
        <strong>{offers.length ? `${offers.length} OFFER${offers.length > 1 ? 'S' : ''} RECEIVED` : 'FINDING A MECHANIC'}</strong>
      </>
    ) : (
      <>
        LIVE DISPATCH NETWORK: <strong>ONLINE</strong>
      </>
    ),
    <>
      {/* Top Header Intro */}
      <div className="gh-hero-header">
        <div className="gh-eyebrow">
          <Sparkles size={13} />
          <span>INSTANT ROADSIDE DISPATCH • 5-STEP PROTOCOL</span>
        </div>
        <h1 className="gh-hero-title">Get Roadside Help Now</h1>
        <p className="gh-hero-subtitle">
          Tell us what happened and where you are. Nearby certified mechanics will send you offers.
        </p>
      </div>

      {/* Stepper */}
      <div className="gh-stepper-panel">
        <div className="gh-stepper-track">
          {STEPS.map((step, idx) => {
            const isCompleted = displayStep > step.num;
            const isCurrent = displayStep === step.num;

            return (
              <div
                key={step.num}
                className={`gh-step-node ${isCurrent ? 'is-active' : ''} ${isCompleted ? 'is-completed' : ''}`}
                onClick={() => isCompleted && !offersRequest && goToStep(step.num)}
              >
                <div className="gh-step-node-bubble">
                  {isCompleted ? (
                    <Check size={16} className="gh-check-icon" />
                  ) : (
                    <span className="gh-node-number">{step.num}</span>
                  )}
                  <div className="gh-bubble-pulse" />
                </div>

                <div className="gh-step-node-meta">
                  <span className="gh-node-title">{step.label}</span>
                  <span className="gh-node-hint">{step.title}</span>
                </div>

                {idx < STEPS.length - 1 && (
                  <div className={`gh-node-connector ${displayStep > idx + 1 ? 'is-filled' : ''}`}>
                    <div className="gh-connector-beam" />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Master Stage Card */}
      <div className="gh-console-card">
        <div className="gh-card-laser-rim" />
        <div className="gh-corner-accent gh-corner-tl" />
        <div className="gh-corner-accent gh-corner-br" />

        <div className="gh-card-body">
          <AnimatePresence mode="wait">
            {/* ───────────────── STEP 1: WHAT HAPPENED ───────────────── */}
            {displayStep === 1 && (
              <motion.div
                key="step-1"
                className="gh-step-view"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.3 }}
              >
                <div className="gh-view-header">
                  <div className="gh-view-number-chip">
                    <Clock size={14} />
                    <span>STEP 01</span>
                  </div>
                  <h2 className="gh-view-title">What happened to your vehicle?</h2>
                  <p className="gh-view-desc">
                    Tap the breakdown category below so nearby mechanics dispatch the right equipment.
                  </p>
                </div>

                <div className="gh-grid-matrix">
                  {services.map((service) => {
                    const Icon = getServiceIcon(service.icon);
                    const isSelected = selectedService?.slug === service.slug;
                    return (
                      <div
                        key={service.slug}
                        className={`gh-matrix-card ${isSelected ? 'is-selected' : ''}`}
                        onClick={() => setSelectedSlug(service.slug)}
                        role="button"
                        tabIndex={0}
                      >
                        {service.badge && <div className="gh-matrix-corner-tag">{service.badge}</div>}

                        <div className="gh-matrix-icon-housing">
                          <Icon size={28} />
                          <div className="gh-icon-glow-ring" />
                        </div>

                        <div className="gh-matrix-content">
                          <h3 className="gh-matrix-title">{service.name}</h3>
                          <p className="gh-matrix-desc">{service.short_description}</p>
                        </div>

                        <div className="gh-matrix-radio">
                          <div className="gh-radio-inner" />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </motion.div>
            )}

            {/* ───────────────── STEP 2: WHERE ARE YOU ───────────────── */}
            {displayStep === 2 && (
              <motion.div
                key="step-2"
                className="gh-step-view"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.3 }}
              >
                <div className="gh-view-header">
                  <div className="gh-view-number-chip">
                    <MapPin size={14} />
                    <span>STEP 02</span>
                  </div>
                  <h2 className="gh-view-title">Where are you stranded?</h2>
                  <p className="gh-view-desc">
                    Share your GPS location and describe where you are, so the mechanic can find you quickly.
                  </p>
                </div>

                <div className="gh-location-terminal">
                  <div className="gh-location-form-col">
                    <div className="gh-field-group">
                      <label className="gh-field-label">
                        <span>Current Breakdown Address or Highway Mile Marker</span>
                        <span className="gh-field-req">Required</span>
                      </label>
                      <div className="gh-input-container">
                        <MapPin size={20} className="gh-input-glyph" />
                        <input
                          type="text"
                          value={locationText}
                          onChange={(e) => {
                            setLocationText(e.target.value);
                            setSearchResults([]);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleSearchLocation();
                            }
                          }}
                          className="gh-cosmic-input"
                          maxLength={200}
                          placeholder="Type an address or landmark and press Enter..."
                          aria-label="Your location"
                        />
                        <div className="gh-input-actions">
                          <button
                            type="button"
                            className={`gh-gps-action-btn ${isSearching ? 'is-busy' : ''}`}
                            onClick={() => handleSearchLocation()}
                            disabled={isSearching}
                            title="Find this place on the map"
                          >
                            <Search size={15} />
                            <span>{isSearching ? 'Searching...' : 'Search'}</span>
                          </button>
                          <button
                            type="button"
                            className={`gh-gps-action-btn ${isLocating ? 'is-busy' : ''}`}
                            onClick={handleLocateMe}
                            disabled={isLocating}
                            title="Use my current location"
                          >
                            <Navigation size={15} />
                            <span>{isLocating ? 'Locating...' : 'Use GPS'}</span>
                          </button>
                        </div>
                      </div>


                      {searchResults.length > 0 && (
                        <ul className="gh-search-results" aria-label="Matching places">
                          {searchResults.map((place) => (
                            <li key={place.id}>
                              <button type="button" className="gh-search-result" onClick={() => goToPlace(place)}>
                                <MapPin size={14} />
                                <span>{place.label}</span>
                              </button>
                            </li>
                          ))}
                        </ul>
                      )}

                      {coords && (
                        <p className="gh-gps-status is-ok">
                          ✓ Location pinned{pinnedPlace ? `: ${pinnedPlace}` : ` (${coordsText})`}. Drag the red pin to adjust.
                        </p>
                      )}
                      {locationError && <p className="gh-gps-status is-error">{locationError}</p>}
                    </div>

                    <div className="gh-chips-bar">
                      <span className="gh-chips-label">Frequent Breakdown Zones:</span>
                      <div className="gh-chips-list">
                        {quickLocations.map((loc) => (
                          <button
                            key={loc.label}
                            type="button"
                            className="gh-zone-chip"
                            onClick={() => {
                              setLocationText(loc.label);
                              handleSearchLocation(loc.label);
                            }}
                          >
                            <MapPin size={12} />
                            <span>{loc.label}</span>
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="gh-verified-hardware-strip">
                      <ShieldCheck size={22} className="gh-verified-shield" />
                      <div>
                        <strong>Tip: use GPS and a landmark</strong>
                        <p>GPS gives the exact spot; a landmark (e.g. {isUS ? '"near Shell station"' : '"near Shell pump"'}) helps the mechanic spot you faster.</p>
                      </div>
                    </div>
                  </div>

                  {/* Real map: drag the pin to your exact spot */}
                  <div className="gh-map-panel">
                    <MapView
                      center={coords || defaultCenter}
                      zoom={coords ? 16 : 12}
                      draggable
                      onPinMoved={handlePinMoved}
                      markers={nearbyMarkers}
                      height={380}
                    />
                    <div className="gh-map-panel-footer">
                      {!coords ? (
                        <span>Tap <strong>Use GPS</strong> or drag the red pin to your exact location.</span>
                      ) : nearby?.count ? (
                        <span>
                          <strong>{nearby.count} mechanic{nearby.count === 1 ? '' : 's'}</strong> available near you
                          {nearby.nearestKm != null && <> • nearest ~{isUS ? (nearby.nearestKm * 0.621371).toFixed(1) : nearby.nearestKm} {isUS ? 'mi' : 'km'}</>}
                        </span>
                      ) : nearby ? (
                        <span>No mechanics online near you right now. Your request will still be sent to nearby mechanics as they come online.</span>
                      ) : (
                        <span>Checking for mechanics near you…</span>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {/* ───────────────── STEP 3: YOUR VEHICLE ───────────────── */}
            {displayStep === 3 && (
              <motion.div
                key="step-3"
                className="gh-step-view"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.3 }}
              >
                <div className="gh-view-header">
                  <div className="gh-view-number-chip">
                    <Car size={14} />
                    <span>STEP 03</span>
                  </div>
                  <h2 className="gh-view-title">Which vehicle needs help?</h2>
                  <p className="gh-view-desc">
                    Helps mechanics bring the correct jacks, socket sizes or battery voltage — and spot your car.
                  </p>
                </div>

                {vehiclesLoading ? (
                  <p className="gh-view-desc">Loading your vehicles...</p>
                ) : (
                  vehicles.length > 0 && (
                    <div className="gh-grid-matrix" style={{ marginBottom: 24 }}>
                      {vehicles.map((v) => {
                        const isSelected = chosenVehicle?.id === v.id;
                        return (
                          <div
                            key={v.id}
                            className={`gh-matrix-card ${isSelected ? 'is-selected' : ''}`}
                            onClick={() => setVehicleChoice(v.id)}
                            role="button"
                            tabIndex={0}
                          >
                            <div className="gh-matrix-corner-tag">{v.is_default ? 'Default' : 'Saved'}</div>
                            <div className="gh-matrix-icon-housing">
                              {v.vehicle_type === 'pickup' || v.vehicle_type === 'truck' ? <Truck size={28} /> : <Car size={28} />}
                              <div className="gh-icon-glow-ring" />
                            </div>
                            <div className="gh-matrix-content">
                              <h3 className="gh-matrix-title">{v.make} {v.model}</h3>
                              <p className="gh-matrix-desc">
                                {[v.year, v.color].filter(Boolean).join(' • ')}
                                {v.plate_number ? `${v.year || v.color ? ' • ' : ''}${v.plate_number}` : ''}
                              </p>
                            </div>
                            <div className="gh-matrix-radio">
                              <div className="gh-radio-inner" />
                            </div>
                          </div>
                        );
                      })}

                      <div
                        className={`gh-matrix-card ${usingManual ? 'is-selected' : ''}`}
                        onClick={() => setVehicleChoice('manual')}
                        role="button"
                        tabIndex={0}
                      >
                        <div className="gh-matrix-corner-tag">Manual</div>
                        <div className="gh-matrix-icon-housing">
                          <Plus size={28} />
                          <div className="gh-icon-glow-ring" />
                        </div>
                        <div className="gh-matrix-content">
                          <h3 className="gh-matrix-title">Different vehicle</h3>
                          <p className="gh-matrix-desc">Enter make, model and plate</p>
                        </div>
                        <div className="gh-matrix-radio">
                          <div className="gh-radio-inner" />
                        </div>
                      </div>
                    </div>
                  )
                )}

                {!vehiclesLoading && usingManual && (
                  <div className="gh-vehicle-form">
                    <div className="gh-dual-row">
                      <div className="gh-field-group">
                        <label className="gh-field-label">Vehicle Make / Brand *</label>
                        <input
                          type="text"
                          value={manualVehicle.make}
                          onChange={(e) => setManualVehicle({ ...manualVehicle, make: e.target.value })}
                          className="gh-cosmic-input"
                          maxLength={50}
                          placeholder={isUS ? "e.g. Ford, Chevrolet, Toyota..." : "e.g. Honda, Toyota, Suzuki..."}
                        />
                      </div>
                      <div className="gh-field-group">
                        <label className="gh-field-label">Model Name *</label>
                        <input
                          type="text"
                          value={manualVehicle.model}
                          onChange={(e) => setManualVehicle({ ...manualVehicle, model: e.target.value })}
                          className="gh-cosmic-input"
                          maxLength={50}
                          placeholder={isUS ? "e.g. F-150, Camry, Explorer..." : "e.g. Civic, Corolla, Alto..."}
                        />
                      </div>
                    </div>

                    <div className="gh-triple-row">
                      <div className="gh-field-group">
                        <label className="gh-field-label">Model Year</label>
                        <input
                          type="number"
                          value={manualVehicle.year}
                          onChange={(e) => setManualVehicle({ ...manualVehicle, year: e.target.value })}
                          className="gh-cosmic-input"
                          min="1950"
                          max={new Date().getFullYear() + 1}
                          placeholder="e.g. 2019"
                        />
                      </div>
                      <div className="gh-field-group">
                        <label className="gh-field-label">Color</label>
                        <input
                          type="text"
                          value={manualVehicle.color}
                          onChange={(e) => setManualVehicle({ ...manualVehicle, color: e.target.value })}
                          className="gh-cosmic-input"
                          maxLength={30}
                          placeholder="e.g. White"
                        />
                      </div>
                      <div className="gh-field-group">
                        <label className="gh-field-label">License Plate</label>
                        <input
                          type="text"
                          value={manualVehicle.plateNumber}
                          onChange={(e) => setManualVehicle({ ...manualVehicle, plateNumber: e.target.value })}
                          className="gh-cosmic-input"
                          maxLength={20}
                          placeholder={isUS ? "e.g. TX-4920" : "e.g. LEA-4920"}
                        />
                      </div>
                    </div>

                    <div className="gh-field-group">
                      <label className="gh-field-label">Vehicle Type</label>
                      <select
                        value={manualVehicle.vehicleType}
                        onChange={(e) => setManualVehicle({ ...manualVehicle, vehicleType: e.target.value })}
                        className="gh-cosmic-input gh-cosmic-select"
                      >
                        {VEHICLE_TYPES.map((t) => (
                          <option key={t.value} value={t.value}>{t.label}</option>
                        ))}
                      </select>
                    </div>

                    {vehicles.length === 0 && (
                      <p className="gh-gps-status">
                        Tip: save your cars in Dashboard → Profile → My Vehicles to skip this step next time.
                      </p>
                    )}
                  </div>
                )}

                {vehicleSummary && (
                  <div className="gh-verified-hardware-strip" style={{ marginTop: 20 }}>
                    <ShieldCheck size={20} className="gh-verified-shield" />
                    <div>
                      <strong>Smart Tool Matching</strong>
                      <p>Mechanics will see your {vehicleSummary} and bring the right equipment.</p>
                    </div>
                  </div>
                )}
              </motion.div>
            )}

            {/* ───────────────── STEP 4: SERVICE DETAILS ───────────────── */}
            {displayStep === 4 && (
              <motion.div
                key="step-4"
                className="gh-step-view"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.3 }}
              >
                <div className="gh-view-header">
                  <div className="gh-view-number-chip">
                    <FileText size={14} />
                    <span>STEP 04</span>
                  </div>
                  <h2 className="gh-view-title">Service Details</h2>
                  <p className="gh-view-desc">
                    A few details about your {selectedService?.name || 'issue'} help mechanics send accurate offers.
                  </p>
                </div>

                <div className="gh-details-layout">
                  <div className="gh-field-group">
                    <div className="gh-field-label">
                      <span>How urgent is it?</span>
                      <span className="gh-field-req">Required</span>
                    </div>
                    <div className="gh-tire-chips-row">
                      {URGENCY_OPTIONS.map((opt) => {
                        const isSelected = urgency === opt.value;
                        return (
                          <button
                            key={opt.value}
                            type="button"
                            className={`gh-tire-chip ${isSelected ? 'is-selected' : ''}`}
                            onClick={() => setUrgency(opt.value)}
                          >
                            {isSelected ? (
                              <Check size={14} className="gh-tire-check-mark" />
                            ) : opt.value === 'high' ? (
                              <AlertTriangle size={14} className="gh-tire-chip-icon" />
                            ) : (
                              <ShieldCheck size={14} className="gh-tire-chip-icon" />
                            )}
                            <span>{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {isFlatTire && (
                    <>
                      <div className="gh-field-group">
                        <div className="gh-field-label">
                          <span>{isUS ? 'Do you have a working spare tire?' : 'Do you have a working spare tire (Stepney)?'}</span>
                        </div>
                        <div className="gh-grid-matrix gh-spare-grid-matrix">
                          {SPARE_TIRE_OPTIONS.map((opt) => {
                            const Icon = opt.icon;
                            const isSelected = spareTire === opt.id;
                            return (
                              <div
                                key={opt.id}
                                className={`gh-matrix-card ${isSelected ? 'is-selected' : ''}`}
                                onClick={() => setSpareTire(opt.id)}
                                role="button"
                                tabIndex={0}
                              >
                                <div className="gh-matrix-corner-tag">{opt.tag}</div>
                                <div className="gh-matrix-icon-housing">
                                  <Icon size={26} />
                                  <div className="gh-icon-glow-ring" />
                                </div>
                                <div className="gh-matrix-content">
                                  <h3 className="gh-matrix-title">{opt.label}</h3>
                                  <p className="gh-matrix-desc">{opt.desc}</p>
                                </div>
                                <div className="gh-matrix-radio">
                                  <div className="gh-radio-inner" />
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>

                      <div className="gh-field-group">
                        <div className="gh-field-label">
                          <span>Which tire is affected?</span>
                        </div>
                        <div className="gh-tire-chips-row">
                          {TIRE_POSITIONS.map((tire) => {
                            const isSelected = affectedTire === tire;
                            return (
                              <button
                                key={tire}
                                type="button"
                                className={`gh-tire-chip ${isSelected ? 'is-selected' : ''}`}
                                onClick={() => setAffectedTire(tire)}
                              >
                                {isSelected ? (
                                  <Check size={14} className="gh-tire-check-mark" />
                                ) : (
                                  <Disc size={14} className="gh-tire-chip-icon" />
                                )}
                                <span>{tire}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </>
                  )}

                  <div className="gh-field-group">
                    <div className="gh-field-label">
                      <span>Additional Situation Notes / Symptoms</span>
                      <span className="gh-field-req" style={{ color: 'rgba(255, 255, 255, 0.45)', textTransform: 'none', letterSpacing: 'normal' }}>
                        Optional
                      </span>
                    </div>
                    <textarea
                      rows={3}
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      className="gh-cosmic-input gh-cosmic-textarea"
                      maxLength={1000}
                      placeholder={isUS ? "e.g. Parked safely on the shoulder with hazard lights on, near I-10 exit ramp." : "e.g. Parked safely on the shoulder with hazard lights on, near the Kalma flyover."}
                    />
                  </div>

                  <div className="gh-field-group">
                    <div className="gh-field-label">
                      <span>Upload Photos</span>
                      <span className="gh-field-req" style={{ color: 'rgba(255, 255, 255, 0.45)', textTransform: 'none', letterSpacing: 'normal' }}>
                        Optional
                      </span>
                    </div>
                    <PhotoPicker files={photos} onChange={setPhotos} disabled={isSubmitting} label="Add photos of the problem" />
                  </div>

                  {selectedService && (
                    <div className="gh-verified-hardware-strip">
                      <ShieldCheck size={24} className="gh-verified-shield" />
                      <div>
                        <strong>
                          Estimated price: {formatMoney(selectedService.min_price)} – {formatMoney(selectedService.max_price)}
                        </strong>
                        <p>Mechanics will send you fixed offers. You choose — no surprise charges on the spot.</p>
                      </div>
                    </div>
                  )}
                </div>
              </motion.div>
            )}

            {/* ───────────────── STEP 5: OFFERS ───────────────── */}
            {displayStep === 5 && offersRequest && (
              <motion.div
                key="step-5"
                className="gh-step-view gh-quotes-step-view"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.3 }}
              >
                <div className="gh-view-header">
                  <div className="gh-view-number-chip">
                    <CheckCircle2 size={14} />
                    <span>REQUEST SENT</span>
                  </div>
                  <h2 className="gh-view-title" id="gh-step-5-heading" tabIndex={-1}>
                    {offers.length ? 'Choose your mechanic' : 'Your request has been broadcast'}
                  </h2>
                  <p className="gh-view-desc">
                    {offers.length
                      ? 'Compare the offers below and accept the one you prefer. New offers appear automatically.'
                      : 'Nearby certified mechanics are reviewing your request. Their offers will appear here automatically.'}
                  </p>
                </div>

                {photoUpload === 'uploading' && (
                  <p role="status" style={{ color: '#CBD5E1', fontSize: 14, margin: '0 0 20px' }}>
                    Uploading your photos…
                  </p>
                )}
                {photoUpload === 'done' && (
                  <p role="status" style={{ color: '#CBD5E1', fontSize: 14, margin: '0 0 20px' }}>
                    Photos added to your request.
                  </p>
                )}
                {photoUpload === 'failed' && (
                  <p className="gh-step-error" role="alert" style={{ margin: '0 0 20px' }}>
                    Your request was sent, but the photos couldn&apos;t be uploaded. You can add them from My Requests.
                  </p>
                )}

                {/* Request summary */}
                <div className="gh-review-cockpit" style={{ marginBottom: '28px' }}>
                  <div className="gh-dossier-card">
                    <div className="gh-dossier-header">
                      <span className="gh-dossier-tag">REQUEST {offersRequest.request_code}</span>
                      <span className="gh-dossier-status">
                        {offers.length ? 'OFFERS RECEIVED' : 'FINDING A MECHANIC'}
                      </span>
                    </div>

                    <div className="gh-dossier-grid">
                      <div className="gh-dossier-cell">
                        <span className="gh-cell-k">Requested Service</span>
                        <div className="gh-cell-v-pill">
                          {(() => {
                            const Icon = getServiceIcon(offersRequest.service?.icon);
                            return <Icon size={16} />;
                          })()}
                          <strong>{offersRequest.service?.name}</strong>
                        </div>
                      </div>

                      <div className="gh-dossier-cell">
                        <span className="gh-cell-k">Breakdown Location</span>
                        <strong className="gh-cell-v">{offersRequest.location_text}</strong>
                      </div>

                      <div className="gh-dossier-cell">
                        <span className="gh-cell-k">Vehicle</span>
                        <strong className="gh-cell-v">{offersRequest.vehicle_label || '—'}</strong>
                      </div>

                      <div className="gh-dossier-cell">
                        <span className="gh-cell-k">Urgency</span>
                        <strong className="gh-cell-v">
                          {offersRequest.urgency === 'high' ? 'Emergency' : 'Normal'}
                        </strong>
                      </div>
                    </div>
                  </div>

                  <div className="gh-stats-cluster">
                    <div className="gh-stat-box">
                      <div className="gh-stat-icon-wrap">
                        <Users size={18} />
                      </div>
                      <div>
                        <div className="gh-stat-val">
                          {offers.length} {offers.length === 1 ? 'Offer' : 'Offers'}
                        </div>
                        <div className="gh-stat-lbl">
                          {offers.length ? 'From nearby mechanics' : 'Waiting for mechanics'}
                        </div>
                      </div>
                    </div>

                    <div className="gh-stat-box">
                      <div className="gh-stat-icon-wrap glow-orange">
                        <Zap size={18} />
                      </div>
                      <div>
                        <div className="gh-stat-val">
                          {fastestEta != null
                            ? `${fastestEta} Mins`
                            : `${offersRequest.service?.eta_min_minutes ?? 15}–${offersRequest.service?.eta_max_minutes ?? 30} Mins`}
                        </div>
                        <div className="gh-stat-lbl">
                          {fastestEta != null ? 'Fastest offered arrival' : 'Typical arrival time'}
                        </div>
                      </div>
                    </div>

                    <div className="gh-stat-box">
                      <div className="gh-stat-icon-wrap">
                        <BadgePercent size={18} />
                      </div>
                      <div>
                        <div className="gh-stat-val">
                          {bestPrice != null
                            ? formatMoney(bestPrice)
                            : `${formatMoney(offersRequest.service?.min_price ?? (isUS ? 45 : 1500))} – ${formatMoney(offersRequest.service?.max_price ?? (isUS ? 120 : 3500))}`}
                        </div>
                        <div className="gh-stat-lbl">
                          {bestPrice != null ? 'Best offered price' : 'Estimated price range'}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Offers */}
                <div className="gh-quotes-header">
                  <h2 className="gh-quotes-title">Mechanic Offers ({offers.length})</h2>
                  <div className="gh-auction-pill">
                    <RefreshCw size={14} className="gh-spin-slow" />
                    <span>Updates live</span>
                  </div>
                </div>

                {(offerActionError || offersError) && (
                  <p className="gh-step-error" style={{ margin: '0 0 16px' }}>
                    {offerActionError || offersError}
                  </p>
                )}

                {offers.length === 0 ? (
                  <div className="gh-empty-offers">
                    <Clock size={28} />
                    <h3>No offers yet</h3>
                    <p>
                      Mechanics near you have been notified. Offers usually arrive within a few minutes —
                      keep this page open or check back from your dashboard.
                    </p>
                  </div>
                ) : (
                  <div className="gh-quotes-container">
                    {offers.map((offer) => {
                      const mech = offer.mechanic;
                      const isBest = offer.price === bestPrice;
                      const isFastest = offer.eta_minutes === fastestEta && !isBest;
                      const isAccepting = acceptingId === offer.id;

                      return (
                        <div key={offer.id} className="gh-quote-card">
                          {(isBest || isFastest) && (
                            <div className={`gh-quote-corner-badge ${isBest ? 'is-best-value' : 'is-fastest'}`}>
                              {isBest ? <Check size={13} strokeWidth={3} /> : <Zap size={13} fill="currentColor" />}
                              <span>{isBest ? 'Best Price' : 'Fastest Arrival'}</span>
                            </div>
                          )}

                          <div className="gh-quote-card-main">
                            {/* Mechanic */}
                            <div className="gh-quote-provider-col">
                              <div className="gh-quote-avatar-wrapper">
                                {mech.avatar_url ? (
                                  <img
                                    src={mech.avatar_url}
                                    alt={mech.full_name}
                                    className="gh-quote-avatar"
                                    referrerPolicy="no-referrer"
                                  />
                                ) : (
                                  <div className="gh-quote-avatar gh-quote-avatar-initials">
                                    {initialsOf(mech.full_name)}
                                  </div>
                                )}
                              </div>
                              <div className="gh-quote-provider-info">
                                <div className="gh-quote-provider-name-row">
                                  <h3 className="gh-quote-provider-name">{mech.full_name}</h3>
                                  <span className="gh-blue-check-badge" title="Verified by Wingman">
                                    <CheckCircle2 size={16} className="gh-blue-check" />
                                  </span>
                                </div>
                                <div className="gh-quote-rating-row">
                                  <Star size={13} className="gh-star-icon" fill="#EAB308" color="#EAB308" />
                                  {mech.rating_count > 0 ? (
                                    <>
                                      <span className="gh-rating-num">{mech.rating}</span>
                                      <span className="gh-jobs-count">({mech.completed_jobs} completed jobs)</span>
                                    </>
                                  ) : (
                                    <span className="gh-jobs-count">
                                      New on Wingman • {mech.completed_jobs} completed jobs
                                    </span>
                                  )}
                                </div>
                                {mech.tools?.length > 0 && (
                                  <div className="gh-quote-equipment-row">
                                    <Wrench size={14} className="gh-equip-icon" />
                                    <span>{mech.tools.slice(0, 2).join(' & ')}</span>
                                  </div>
                                )}
                              </div>
                            </div>

                            {/* Unit + ETA */}
                            <div className="gh-quote-unit-col">
                              <div className="gh-unit-section">
                                <span className="gh-quote-sublabel">Dispatched Unit</span>
                                <strong className="gh-unit-name">{mech.vehicle_info || 'Mobile mechanic'}</strong>
                              </div>
                              <div className="gh-eta-section">
                                <span className="gh-quote-sublabel">Est. Arrival</span>
                                <div className={`gh-arrival-pill ${offer.eta_minutes === fastestEta ? 'is-fast' : 'is-normal'}`}>
                                  <Clock size={12} />
                                  <span>{offer.eta_minutes} mins</span>
                                </div>
                              </div>
                            </div>

                            {/* Price */}
                            <div className="gh-quote-bid-col">
                              <div className="gh-bid-labels">
                                <span className="gh-quote-sublabel">Fixed</span>
                                <span className="gh-quote-sublabel">Offer</span>
                              </div>
                              <div className="gh-price-display">
                                <span className="gh-currency">{isUS ? '$' : 'PKR'}</span>
                                <span className="gh-amount">{offer.price.toLocaleString('en-US')}</span>
                              </div>
                            </div>

                            {/* Actions */}
                            <div className="gh-quote-actions-col">
                              <button
                                type="button"
                                className="gh-quote-counter-btn"
                                onClick={() => handleDeclineOffer(offer)}
                                disabled={acceptingId !== null}
                              >
                                Decline
                              </button>
                              <button
                                type="button"
                                className="gh-quote-accept-btn"
                                onClick={() => handleAcceptOffer(offer)}
                                disabled={acceptingId !== null}
                              >
                                <span>{isAccepting ? 'Accepting...' : 'Accept & Dispatch'}</span>
                              </button>
                            </div>
                          </div>

                          {offer.message && (
                            <p className="gh-offer-message">"{offer.message}"</p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                <div className="gh-quotes-bottom-bar">
                  <button
                    type="button"
                    className="gh-quotes-cancel-request-btn"
                    onClick={() => handleCancelRequest(offersRequest.request_code)}
                    disabled={isCancelling || acceptingId !== null}
                  >
                    <X size={15} />
                    <span>{isCancelling ? 'Cancelling...' : 'Cancel Request'}</span>
                  </button>

                  <div className="gh-quotes-helpline-pill">
                    <Headphones size={16} className="gh-helpline-icon" />
                    <span>
                      Emergency 24/7 Helpline: <strong>{isUS ? '1-800-WINGMAN' : '0800-WINGMAN'}</strong>
                    </span>
                  </div>

                  <button type="button" className="gh-nav-next-btn" onClick={handleExitConsole}>
                    <span>Go to Dashboard</span>
                    <ArrowRight size={17} />
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Footer: steps 1–4 */}
        {displayStep < 5 && (
          <>
            {stepError && <p className="gh-step-error">{stepError}</p>}

            <div className="gh-console-footer">
              <button type="button" className="gh-nav-back-btn" onClick={handleBack}>
                {currentStep === 1 ? (
                  <span>Cancel</span>
                ) : (
                  <>
                    <ArrowLeft size={17} />
                    <span>Previous Step</span>
                  </>
                )}
              </button>

              <div className="gh-step-tracker-label">
                <span>PROGRESS: </span>
                <strong>{currentStep * 20}% COMPLETE</strong>
              </div>

              <button
                type="button"
                className="gh-nav-next-btn"
                onClick={handleNext}
                disabled={isSubmitting}
              >
                <span>
                  {currentStep === LAST_FORM_STEP ? (isSubmitting ? 'Sending...' : 'Send Request') : 'Continue'}
                </span>
                <ArrowRight size={17} />
              </button>
            </div>
          </>
        )}
      </div>
    </>
  );
}