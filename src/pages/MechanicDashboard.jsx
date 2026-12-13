import { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import useCurrentUser, { logout } from '../hooks/useCurrentUser';
import useMechanicProfile from '../hooks/useMechanicProfile';
import useServices from '../hooks/useServices';
import useMechanicLocation from '../hooks/useMechanicLocation';
import { useRegion } from '../region/RegionContext';
import { useJobChat } from '../chat/useJobChat';
import useWebRTCCall from '../chat/useWebRTCCall';
import IncomingCallDialog from '../chat/IncomingCallDialog';
import '../chat/IncomingCallDialog.css';
import IncomingMessageToast from '../chat/IncomingMessageToast';
import useVoiceRecorder from '../chat/useVoiceRecorder';
import VoicePlayer from '../chat/VoicePlayer';
import MapView from '../components/shared/MapView';
import JobPhotos from '../components/mechanic/JobPhotos';
import { useLiveUpdates, usePollInterval } from '../hooks/useLiveUpdates';
import {
  Wrench,
  Activity,
  DollarSign,
  Star,
  MapPin,
  Clock,
  Phone,
  MessageSquare,
  CheckCircle,
  AlertCircle,
  Truck,
  Disc,
  BatteryCharging,
  Fuel,
  Compass,
  Radio,
  Power,
  ChevronRight,
  ShieldCheck,
  User,
  Settings,
  Bell,
  LogOut,
  Globe,
  ExternalLink,
  Plus,
  X,
  CreditCard,
  ArrowUpRight,
  Sliders,
  Send,
  Navigation,
  FileCheck,
  Check,
  Zap,
  ArrowLeft,
  AlertTriangle,
  History,
  TrendingUp,
  Download,
  Filter,
  Search,
  Award,
  Briefcase,
  Camera,
  CheckCircle2,
  HelpCircle,
  FileText,
  Moon,
  WifiOff,
  Coffee,
  Mic,
  MicOff,
  Volume2,
  PhoneOff,
  CheckCheck,
  Trash2
} from 'lucide-react';
import './MechanicDashboard.css';
import '../pages/Dashboard.css';
import '../pages/GetHelp.css';
import logoImg from '../assets/w-logo.png';
import { apiFetch } from '../api/client';
import useMyDocuments from '../hooks/useMyDocuments';
import DocumentsCard from '../components/mechanic/DocumentsCard';

function parseMsgContent(text) {
  if (typeof text === 'string' && (text.includes('"voice"') || text.includes('"audioUrl"'))) {
    try {
      const p = JSON.parse(text);
      if (p && (p.type === 'voice' || p.audioUrl)) return p;
    } catch {}
  }
  return null;
}

// ── Helpers for the real open-jobs queue ──
function iconForService(slug = '') {
  const s = slug.toLowerCase();
  if (s.includes('tyre') || s.includes('tire')) return Disc;
  if (s.includes('battery')) return BatteryCharging;
  if (s.includes('fuel')) return Fuel;
  if (s.includes('tow')) return Truck;
  return Wrench;
}

function timeAgo(dateString) {
  const mins = Math.max(0, Math.round((Date.now() - new Date(dateString).getTime()) / 60000));
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hr ago`;
  return `${Math.floor(hrs / 24)} day(s) ago`;
}

// Turns one job from the API into the shape the existing cards already use
function toQueueJob(job, isUS = false) {
  const min = Number(job.service?.min_price) || 0;
  const max = Number(job.service?.max_price) || 0;
  const hasRange = min > 0 && max > 0;
  return {
    id: job.request_code,
    type: job.urgency === 'high' ? 'emergency' : 'standard',
    service: job.service?.name || 'Roadside help',
    icon: iconForService(job.service?.slug),
    customer: job.customer_first_name,
    vehicle: job.vehicle_label || 'Vehicle',
    location: job.location_text || 'Location shared by customer',
    fullAddress: job.location_text,
    notes: job.notes,
    bidEstimate: hasRange
      ? isUS
        ? `$${min.toLocaleString()} – $${max.toLocaleString()}`
        : `Rs. ${min.toLocaleString()} – ${max.toLocaleString()}`
      : 'Make an offer',
    recommendedPrices: hasRange
      ? [min, Math.round((min + max) / 2), max]
      : isUS
        ? [65, 85, 110]
        : [2000, 3000, 4000],
    timeAgo: timeAgo(job.created_at),
    offersCount: job.offers_count,
    myOffer: job.my_offer,
    vehicleInfo: asObject(job.vehicle_details),
    serviceInfo: asObject(job.service_details),
    latitude: job.latitude,
    longitude: job.longitude,
    distanceKm: job.distance_km ?? null,
    raw: job,
  };
}

// ── Helpers for the real job flow ──
const NEXT_STATUS = {
  accepted: 'en_route',
  en_route: 'arrived',
  arrived: 'in_progress',
  in_progress: 'completed',
};

const ADVANCE_LABEL = {
  accepted: 'Start Driving',
  en_route: 'Mark Arrived',
  arrived: 'Start Repair',
  in_progress: 'Mark Complete',
};

// The existing screens: 1 = heading to customer, 2 = repair, 3 = receipt
const stepForStatus = (status) =>
  status === 'arrived' || status === 'in_progress' ? 'in_progress' : 'en_route';

// Turns the API job into the shape the flow screens already use
function toActiveJob(job, isUS = false) {
  const price = Number(job.quoted_price) || 0;
  const net = Math.round(price * 0.95); // same 5% fee rule as the backend
  return {
    id: job.request_code,
    jobId: job.id,
    raw: job,
    status: job.status,
    customerName: job.customer?.full_name || 'Customer',
    customerAvatar: job.customer?.avatar_url || null,
    phone: job.customer?.phone || '',
    service: job.service?.name || 'Roadside help',
    vehicle: job.vehicle_label || 'Vehicle',
    location: job.location_text || 'Location shared by customer',
    etaMinutes: job.eta_minutes,
    price: isUS ? `$${price.toLocaleString()}` : `Rs. ${price.toLocaleString()}`,
    depositFee: price - net,
    netEarned: net,
    isEmergency: job.urgency === 'high',
    notes: job.notes,
    latitude: job.latitude != null ? Number(job.latitude) : null,
    longitude: job.longitude != null ? Number(job.longitude) : null,
  };
}

// JSON columns can arrive as an object or as text, so handle both
function asObject(value) {
  if (!value) return {};
  if (typeof value === 'object') return value;
  try {
    return JSON.parse(value) || {};
  } catch {
    return {};
  }
}

// "affectedTire" -> "Affected tire", "yes-trunk" -> "Yes trunk"
function prettyKey(key) {
  const spaced = key.replace(/([A-Z])/g, ' $1').replace(/[_-]/g, ' ').trim().toLowerCase();
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}
function prettyValue(value) {
  const text = String(value).replace(/[_-]/g, ' ').trim();
  return text.charAt(0).toUpperCase() + text.slice(1);
}

// Turns a finished job from the API into the shape the history cards use
function toHistoryJob(job) {
  const end = new Date(job.completed_at || job.created_at);
  const mins =
    job.accepted_at && job.completed_at
      ? Math.max(1, Math.round((new Date(job.completed_at) - new Date(job.accepted_at)) / 60000))
      : null;
  return {
    id: job.request_code,
    type: job.urgency === 'high' ? 'emergency' : 'standard',
    service: job.service?.name || 'Roadside help',
    customerName: job.customer?.full_name || 'Customer',
    vehicle: job.vehicle_label || 'Vehicle',
    location: job.location_text || '—',
    date: end.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
    time: end.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    duration: mins ? `${mins} mins` : null,
    earned: job.net_earned || 0,
    grossPrice: job.final_price || 0,
    depositFee: job.platform_fee || 0,
    review: job.review?.comment || null,
    rating: job.review?.rating ?? null,
  };
}

// Turns the API profile into the values the profile form uses
function toProfileForm(p = {}) {
  return {
    name: p.full_name || '',
    phone: p.phone || '',
    email: p.email || '',
    experienceYears: p.experience_years ?? '',
    serviceRadiusKm: p.service_radius_km ?? 10,
    workshopName: p.workshop_name || '',
    workshopAddress: p.workshop_address || '',
    vehiclePlate: p.vehicle_plate || '',
    vehicleModel: p.vehicle_info || '',
    services: p.services || [],
  };
}


export default function MechanicDashboard() {
  const navigate = useNavigate();
  const { isUS, link } = useRegion();

  const currencySymbol = isUS ? '$' : 'Rs.';
  const formatPrice = (amt) => {
    if (amt === null || amt === undefined) return '—';
    const num = Number(amt);
    return isUS ? `$${num.toLocaleString('en-US')}` : `Rs. ${num.toLocaleString('en-US')}`;
  };

  // ── Real logged-in mechanic (customers are redirected to /dashboard) ──
  const { user, refresh: refreshUser } = useCurrentUser({ requiredRole: 'mechanic' });
  const { profile, saveProfile, saveTools } = useMechanicProfile();
  const { services: allServices } = useServices();
  const mechanicName = profile?.full_name || user?.full_name || '';
  const mechanicInitials = mechanicName
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  const mechanicInfo = user?.mechanic; // { verification_status, is_available, tools }
  const verificationStatus = mechanicInfo?.verification_status || 'pending';
  const isApproved = verificationStatus === 'approved';
  const myDocuments = useMyDocuments(); // shared by the banner card and the Profile tab

  // Mechanic Online/Offline Toggle State
  const [isOnDuty, setIsOnDuty] = useState(false);
  const [dutyBusy, setDutyBusy] = useState(false);
  const [dutyError, setDutyError] = useState('');

  // Load the saved On Duty status from the database (survives refresh)
  useEffect(() => {
    apiFetch('/api/mechanics/me')
      .then((data) => setIsOnDuty(Boolean(data.mechanic?.is_available)))
      .catch(() => {
        // Network problem: stay offline
      });
  }, []);

  // Save On Duty / Offline to the database, then update the screen
  const changeDuty = async (wantOnDuty) => {
    if (dutyBusy) return;
    if (!isApproved) {
      setDutyError('Available after your account is verified');
      return;
    }
    setDutyBusy(true);
    setDutyError('');
    try {
      const data = await apiFetch('/api/mechanics/me/availability', {
        method: 'PATCH',
        body: { isAvailable: wantOnDuty },
      });
      setIsOnDuty(data.isAvailable);
      if (!data.isAvailable) setIncomingJobs([]);
    } catch (err) {
      setDutyError(err.message);
    } finally {
      setDutyBusy(false);
    }
  };

  // Active Tab: 'overview' | 'jobs' | 'wallet' | 'equipment' | 'profile'
  const [activeTab, setActiveTab] = useState('overview');

  // Filled from /me/stats (see the effect in the history section)
  const [mechanicData, setMechanicData] = useState({
    name: '',
    email: '',
    rating: '–',
    jobsCompleted: 0,
    walletBalance: 0,
    vehicle: '',
    verified: true,
  });
  const [stats, setStats] = useState(null);

  // Old demo value, still read by the call/chat modals. Removed in the cleanup step.
  const [activeJob] = useState(null);
  const hiddenRef = useRef(new Set()); // requests I declined (cleared on page reload)

  // ── Live updates ──
  // Events make the loaders below run again immediately.
  // Polling stays as a backup: every 60 s while live, every 10 s if the live connection is down.
  const pollMs = usePollInterval(60000, 10000);
  const [queueTick, setQueueTick] = useState(0);
  const [currentJobTick, setCurrentJobTick] = useState(0);
  useLiveUpdates(
    ['request:new', 'request:closed', 'request:cancelled', 'offer:accepted', 'offer:rejected'],
    () => setQueueTick((t) => t + 1)
  );
  useLiveUpdates(['offer:accepted', 'request:cancelled'], () => setCurrentJobTick((t) => t + 1));
  const [reviewTick, setReviewTick] = useState(0);
  useLiveUpdates(['review:new'], () => setReviewTick((t) => t + 1));
  // Admin decisions: a document was approved/rejected → reload my documents;
  // I was approved/rejected → reload my user (verification_status lives on user.mechanic)
  useLiveUpdates(['document:reviewed'], myDocuments.refresh);
  useLiveUpdates(['mechanic:verification'], refreshUser);
  // Open requests from the database (only while approved and On Duty)
  const [incomingJobs, setIncomingJobs] = useState([]);
  const [jobsLoaded, setJobsLoaded] = useState(false);
  const [jobsError, setJobsError] = useState('');

  useEffect(() => {
    if (!isApproved || !isOnDuty) return;
    let cancelled = false;

    const load = () =>
      apiFetch('/api/mechanics/jobs/open')
        .then((data) => {
          if (cancelled) return;
          setIncomingJobs(data.jobs.filter((j) => !hiddenRef.current.has(j.request_code)).map((j) => toQueueJob(j, isUS)));
          setJobsError('');
          setJobsLoaded(true);
        })
        .catch((err) => {
          if (!cancelled) setJobsError(err.message);
        });

    load();
    const id = setInterval(load, pollMs);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [isApproved, isOnDuty, isUS, pollMs, queueTick]);
  // Request view modal / detail screen state (as shown in user's screenshot)
  const [viewingRequest, setViewingRequest] = useState(null);
  const [selectedOfferPrice, setSelectedOfferPrice] = useState(isUS ? 85 : 3000);
  const [customPriceInput, setCustomPriceInput] = useState('');
  const [offerEta, setOfferEta] = useState('10 minutes');
  const [offerMessage, setOfferMessage] = useState('On my way with jumper cables');
  const [requestFilter, setRequestFilter] = useState('all'); // 'all' | 'emergency' | 'standard'
  const [offerBusy, setOfferBusy] = useState(false);
  const [offerError, setOfferError] = useState('');


  // Open the view request screen (from screenshot)
  const handleOpenViewRequest = (job) => {
    setViewingRequest(job);
    const defaultPrice = job.fixedEmergencyPrice || (job.recommendedPrices ? job.recommendedPrices[1] : (isUS ? 85 : 3000));
    setSelectedOfferPrice(defaultPrice);
    setCustomPriceInput('');
    setOfferEta('15');
    setOfferMessage('');
    setOfferError('');
  };

  // Decline an incoming request (removes from queue and closes detail panel)
  const handleDeclineRequest = (jobId) => {
    hiddenRef.current.add(jobId);
    setIncomingJobs((prev) => prev.filter((j) => j.id !== jobId));
    if (viewingRequest?.id === jobId) {
      setViewingRequest(null);
    }
  };



  // Interactive Post-Submit Dispatch Flow State (Matches user's 3 screenshots)
  // Step: null | 'en_route' (Screen 1) | 'in_progress' (Screen 2) | 'completed' (Screen 3)
  const [activeFlowJob, setActiveFlowJob] = useState(null);
  const [flowStep, setFlowStep] = useState('en_route');

  const [flowBusy, setFlowBusy] = useState(false);
  const [flowError, setFlowError] = useState('');

  // Share my GPS with the backend while approved + On Duty.
  // Faster updates while a customer is waiting for me (job accepted / on the way).
  const isDrivingToCustomer = Boolean(activeFlowJob && ['accepted', 'en_route'].includes(activeFlowJob.status));
  const { status: locationStatus, position: myPosition } = useMechanicLocation({
    enabled: isApproved && isOnDuty,
    fast: isDrivingToCustomer,
  });
  // Pins for the job-flow map: customer (red) + me (green)
  const flowMarkers = useMemo(() => {
    const pins = [];
    if (activeFlowJob?.latitude != null && activeFlowJob?.longitude != null) {
      pins.push({ lat: activeFlowJob.latitude, lng: activeFlowJob.longitude, color: '#EF4444', label: activeFlowJob.customerName?.split(' ')[0] || 'Customer' });
    }
    if (myPosition) pins.push({ lat: myPosition.lat, lng: myPosition.lng, color: '#10B981', label: 'You' });
    return pins;
    // Re-draw only when a position actually changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeFlowJob?.latitude, activeFlowJob?.longitude, activeFlowJob?.customerName, myPosition?.lat, myPosition?.lng]);
  const flowCenter = activeFlowJob?.latitude != null
    ? { lat: activeFlowJob.latitude, lng: activeFlowJob.longitude }
    : myPosition ? { lat: myPosition.lat, lng: myPosition.lng } : null;

  // Check the server for my current job (stops while the receipt is showing)
  useEffect(() => {
    if (!isApproved || flowStep === 'completed') return;
    let cancelled = false;

    const load = () =>
      apiFetch('/api/mechanics/jobs/current')
        .then((data) => {
          if (cancelled) return;
          if (data.job) {
            setActiveFlowJob(toActiveJob(data.job, isUS));
            setFlowStep(stepForStatus(data.job.status));
          } else {
            setActiveFlowJob(null);
          }
        })
        .catch(() => {
          // Network problem: keep what is on screen
        });

    load();
    const id = setInterval(load, pollMs);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [isApproved, flowStep, isUS, pollMs, currentJobTick]);

  // Move the job to its next step (saved in the database)
  const handleAdvanceJob = async () => {
    if (!activeFlowJob || flowBusy) return;
    const next = NEXT_STATUS[activeFlowJob.status];
    if (!next) return;

    setFlowBusy(true);
    setFlowError('');
    try {
      const data = await apiFetch(`/api/mechanics/jobs/${activeFlowJob.id}/status`, {
        method: 'PATCH',
        body: { status: next },
      });
      setActiveFlowJob(toActiveJob(data.job, isUS));
      setFlowStep(next === 'completed' ? 'completed' : stepForStatus(next));
    } catch (err) {
      setFlowError(err.message);
    } finally {
      setFlowBusy(false);
    }
  };

  // Submit Offer from the detail screen -> Launches the post-submit dispatch workflow
  const reloadOpenJobs = () =>
    apiFetch('/api/mechanics/jobs/open').then((data) => setIncomingJobs(data.jobs.filter((j) => !hiddenRef.current.has(j.request_code)).map((j) => toQueueJob(j, isUS))));

  // Send a real offer to the customer
  const handleSubmitOffer = async () => {
    if (!viewingRequest || offerBusy) return;
    const price = customPriceInput ? Number(customPriceInput) : selectedOfferPrice;
    const eta = Number(offerEta);

    const minPriceReq = isUS ? 10 : 100;
    if (!Number.isInteger(price) || price < minPriceReq) {
      setOfferError(isUS ? 'Enter a price of at least $10 (whole number)' : 'Enter a price of at least Rs. 100 (whole number)');
      return;
    }
    if (!Number.isInteger(eta) || eta < 1 || eta > 240) {
      setOfferError('Enter your ETA in minutes (1 to 240)');
      return;
    }

    setOfferBusy(true);
    setOfferError('');
    try {
      await apiFetch(`/api/mechanics/jobs/${viewingRequest.id}/offers`, {
        method: 'POST',
        body: { price, etaMinutes: eta, message: offerMessage.trim() || undefined },
      });
      await reloadOpenJobs();
      setViewingRequest(null);
    } catch (err) {
      setOfferError(err.message);
    } finally {
      setOfferBusy(false);
    }
  };

  // Withdraw my pending offer
  const handleWithdrawOffer = async (code) => {
    try {
      await apiFetch(`/api/mechanics/jobs/${code}/offers`, { method: 'DELETE' });
      await reloadOpenJobs();
    } catch (err) {
      setJobsError(err.message);
    }
  };





  // Flow Step 3 -> Back to Dashboard: closes the flow modal
  const handleFlowBackToDashboard = () => {
    setActiveFlowJob(null);
    setFlowStep('en_route');
  };

  // Mechanic Tools & Gear Inventory (saved at signup)
  const toolsList = profile?.tools || mechanicInfo?.tools || [];
  const [newToolName, setNewToolName] = useState('');

  // ─────────────────────────────────────────────────────────────
  // 1. WALLET & EARNINGS SCREEN STATES & DATA
  // ─────────────────────────────────────────────────────────────
  const [walletFilter, setWalletFilter] = useState('all'); // 'all' | 'earnings' | 'withdrawals'
  const [withdrawAmount, setWithdrawAmount] = useState('');
  const [withdrawMethod, setWithdrawMethod] = useState(isUS ? 'DirectDeposit' : 'JazzCash'); // 'JazzCash' | 'Easypaisa' | 'Bank' / 'DirectDeposit' | 'Stripe' | 'DebitCard'
  const [withdrawAccountNo, setWithdrawAccountNo] = useState(isUS ? '•••• 4829' : '0300 4829102');
  const [withdrawAccountTitle, setWithdrawAccountTitle] = useState(user?.full_name || '');
  const [withdrawSuccessMsg, setWithdrawSuccessMsg] = useState('');


  // Withdrawals need the payments module (not built yet)
  const handleWithdrawSubmit = (e) => {
    e.preventDefault();
  };

  // ─────────────────────────────────────────────────────────────
  // 2. JOB HISTORY SCREEN STATES & DATA
  // ─────────────────────────────────────────────────────────────
  const [historySearchQuery, setHistorySearchQuery] = useState('');
  const [historyFilterType, setHistoryFilterType] = useState('all'); // 'all' | 'emergency' | 'standard'
  const [selectedHistoryJob, setSelectedHistoryJob] = useState(null);

  const [jobHistoryList, setJobHistoryList] = useState([]);
  const [historyLoaded, setHistoryLoaded] = useState(false);

  // Load my numbers and finished jobs. Reloads when a job is completed
  // and when I switch tabs.
  useEffect(() => {
    let cancelled = false;

    apiFetch('/api/mechanics/me/stats')
      .then((data) => {
        if (cancelled) return;
        const s = data.stats;
        setStats(s);
        setMechanicData((prev) => ({
          ...prev,
          rating: s.rating_count > 0 && s.rating ? s.rating.toFixed(1) : '–',
          jobsCompleted: s.jobs_completed,
          walletBalance: s.net_earnings,
        }));
      })
      .catch(() => { });

    if (isApproved) {
      apiFetch('/api/mechanics/jobs/history?limit=50')
        .then((data) => {
          if (cancelled) return;
          setJobHistoryList(
            data.jobs.filter((j) => j.status === 'completed').map(toHistoryJob)
          );
          setHistoryLoaded(true);
        })
        .catch(() => { });
    }

    return () => {
      cancelled = true;
    };
  }, [isApproved, flowStep, activeTab, reviewTick]);

  // Earnings list for the wallet screen (built from the finished jobs)
  const walletTransactions = jobHistoryList.map((job) => ({
    id: job.id,
    type: 'credit',
    title: `${job.service} payout`,
    customer: job.customerName,
    grossAmount: job.grossPrice,
    fee: job.depositFee,
    netAmount: job.earned,
    method: `${job.date}, ${job.time}`,
    status: 'Completed',
  }));

  // ─────────────────────────────────────────────────────────────
  // 3. MECHANIC PROFILE SCREEN STATES
  // ─────────────────────────────────────────────────────────────
  const [profileForm, setProfileForm] = useState(() => toProfileForm());
  const [profileSavedMsg, setProfileSavedMsg] = useState('');
  const [profileError, setProfileError] = useState('');
  const [profileSaving, setProfileSaving] = useState(false);

  // Fill the form when the profile loads, and again after each save
  // (done during render, as React recommends, instead of in an effect)
  const [profileFormVersion, setProfileFormVersion] = useState(null);
  const loadedVersion = profile ? profile.updated_at || 'loaded' : null;
  if (loadedVersion && profileFormVersion !== loadedVersion) {
    setProfileFormVersion(loadedVersion);
    setProfileForm(toProfileForm(profile));
  }

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setProfileSaving(true);
    setProfileError('');
    setProfileSavedMsg('');
    try {
      await saveProfile({
        fullName: profileForm.name.trim(),
        phone: profileForm.phone.trim(),
        workshopName: profileForm.workshopName,
        workshopAddress: profileForm.workshopAddress,
        experienceYears: profileForm.experienceYears === '' ? null : Number(profileForm.experienceYears),
        serviceRadiusKm: Number(profileForm.serviceRadiusKm),
        vehicleInfo: profileForm.vehicleModel,
        vehiclePlate: profileForm.vehiclePlate,
        services: profileForm.services,
      });
      setProfileSavedMsg('Profile changes saved successfully!');
      setTimeout(() => setProfileSavedMsg(''), 4000);
    } catch (err) {
      setProfileError(err.message);
    } finally {
      setProfileSaving(false);
    }
  };

  // Tick / untick a service the mechanic offers
  const toggleService = (slug) =>
    setProfileForm((prev) => ({
      ...prev,
      services: prev.services.includes(slug)
        ? prev.services.filter((s) => s !== slug)
        : [...prev.services, slug],
    }));
  // Communication Modals: 'call' | 'chat' | null
  const [commModal, setCommModal] = useState(null);

  // Real-time Chat via useJobChat
  const activeMechanicJobId = activeFlowJob?.jobId
    ? String(activeFlowJob.jobId)
    : activeFlowJob?.raw?.id
    ? String(activeFlowJob.raw.id)
    : activeJob?.raw?.id
    ? String(activeJob.raw.id)
    : activeJob?.id
    ? String(activeJob.id)
    : activeFlowJob?.id
    ? String(activeFlowJob.id)
    : null;

  // Real-time WebRTC Live Audio VoIP Calling
  const {
    callStatus,
    callDuration: rtcCallDuration,
    isMuted: isCallMuted,
    isSpeaker: isSpeakerOn,
    incomingCall,
    activeCallMeta,
    callError,
    startCall,
    acceptCall,
    rejectCall,
    endCall,
    toggleMute,
    toggleSpeaker,
  } = useWebRTCCall({
    jobId: activeMechanicJobId,
    currentUser: user,
  });

  const handleStartVoipCall = () => {
    setCommModal(null); // automatically close chat drawer
    startCall({
      recipientId: activeFlowJob?.raw?.user_id || activeFlowJob?.raw?.customer?.id || activeJob?.raw?.user_id,
      recipientName: activeFlowJob?.customerName || activeJob?.customerName || (isUS ? 'David Miller' : 'Ali Khan'),
      recipientAvatar: activeFlowJob?.customerAvatar || activeFlowJob?.raw?.customer?.avatar_url,
      recipientRole: 'Customer',
      vehicleInfo: activeFlowJob?.vehicle || activeJob?.vehicle,
      phone: activeFlowJob?.phone || activeJob?.phone,
    });
  };

  // Automatically close chat drawer when a call begins or rings
  useEffect(() => {
    if (callStatus === 'calling' || callStatus === 'connected' || incomingCall) {
      setCommModal(null);
    }
  }, [callStatus, incomingCall]);
  const isJobAccepted = Boolean(
    activeFlowJob &&
    ['accepted', 'en_route', 'arrived', 'in_progress'].includes(activeFlowJob.status)
  );
  const {
    messages: liveChatMessages,
    status: chatStatus,
    otherTyping,
    otherReadUpTo,
    hasMore: chatHasMore,
    send: sendChatMessage,
    sendVoice: sendChatVoice,
    retry: retryChatMessage,
    notifyTyping: notifyChatTyping,
    markRead: markChatRead,
    loadOlder: loadOlderChat,
    me: currentChatUser,
    unreadCount: chatUnreadCount,
    lastIncomingMessage: chatLastIncoming,
    clearIncomingAlert: clearChatAlert,
  } = useJobChat({
    jobId: activeMechanicJobId,
    isChatOpen: commModal === 'chat',
    requestStatus: activeFlowJob?.status || activeJob?.status,
  });

  const [chatInput, setChatInput] = useState('');

  const {
    isRecording: isVoiceRecording,
    recordingDuration: voiceDuration,
    error: voiceRecordError,
    startRecording: startVoiceRecording,
    stopRecording: stopVoiceRecording,
    cancelRecording: cancelVoiceRecording,
  } = useVoiceRecorder();

  const handleSendVoiceMessage = async () => {
    const result = await stopVoiceRecording();
    if (result && result.audioUrl) {
      sendChatVoice({ audio: result.audioUrl, duration: result.duration });
    }
  };

  // Auto mark as read when chat is open or new messages arrive
  useEffect(() => {
    if (commModal === 'chat') {
      markChatRead();
    }
  }, [commModal, liveChatMessages.length, markChatRead]);


  // Send chat message (mechanic to customer)
  const handleSendMessage = (e) => {
    if (e) e.preventDefault();
    if (!chatInput.trim() || chatStatus === 'closed') return;
    sendChatMessage(chatInput.trim());
    setChatInput('');
  };

  // Add a tool (saved to the database)
  const handleAddTool = async (e) => {
    e.preventDefault();
    const name = newToolName.trim();
    if (!name) return;
    if (toolsList.some((t) => t.toLowerCase() === name.toLowerCase())) {
      setNewToolName('');
      return;
    }
    try {
      await saveTools([...toolsList, name]);
      setNewToolName('');
    } catch (err) {
      alert(err.message);
    }
  };

  // Remove a tool (at least one must stay)
  const handleRemoveTool = async (tool) => {
    if (toolsList.length <= 1) {
      alert('Please keep at least one tool');
      return;
    }
    try {
      await saveTools(toolsList.filter((t) => t !== tool));
    } catch (err) {
      alert(err.message);
    }
  };

  // Clears token + user data and goes to /login
  const handleSignOut = () => logout(navigate, link);

  return (
    <div className="mech-page">
      {/* Atmosphere Glows */}
      <div className="mech-mesh-glows">
        <div className="mech-glow-top-green" />
        <div className="mech-glow-orange" />
        <div className="mech-glow-bottom-blue" />
      </div>

      <div className="mech-layout-container">
        {/* ─────────────────────────────────────────────────────────────
            SIDEBAR
            ───────────────────────────────────────────────────────────── */}
        <aside className="mech-sidebar">
          {/* Mechanic Profile Capsule */}
          <div className="mech-profile-card">
            <div className="mech-avatar-wrap">
              {user?.avatar_url ? (
                <img src={user.avatar_url} alt={mechanicName} className="mech-avatar" referrerPolicy="no-referrer" />
              ) : (
                <div className="mech-avatar dashboard-avatar-initials">{mechanicInitials}</div>
              )}
              <span className={`mech-online-dot ${isOnDuty ? 'online' : 'offline'}`} />
            </div>
            <div className="mech-meta">
              <h3 className="mech-name">{mechanicName}</h3>
              <div className="mech-badge-wrap">
                {isApproved ? (
                  <>
                    <ShieldCheck size={13} color="#10B981" />
                    <span>Verified Specialist</span>
                  </>
                ) : verificationStatus === 'rejected' ? (
                  <>
                    <AlertCircle size={13} color="#EF4444" />
                    <span style={{ color: '#EF4444' }}>Rejected</span>
                  </>
                ) : (
                  <>
                    <Clock size={13} color="#F59E0B" />
                    <span style={{ color: '#F59E0B' }}>Pending</span>
                  </>
                )}
              </div>
              <div className="mech-rating-star">
                <Star size={12} fill="#FBBF24" color="#FBBF24" />
                <span>{mechanicData.rating} ({stats?.rating_count || 0} review{stats?.rating_count === 1 ? '' : 's'})</span>
              </div>
            </div>
          </div>

          {/* Online / Offline Switch */}
          <div className={`mech-duty-toggle-box ${isOnDuty ? 'is-on' : 'is-off'}`}>
            <div className="mech-duty-label-group">
              <span className={`mech-pulse-circle ${isOnDuty ? '' : 'off'}`} />
              <span className="mech-duty-text">
                {isOnDuty ? 'ON DUTY • DISPATCHABLE' : 'OFFLINE • RESTING'}
              </span>
            </div>
            <button
              type="button"
              className="mech-switch-btn"
              onClick={() => changeDuty(!isOnDuty)}
              disabled={dutyBusy}
              title={isApproved ? 'Toggle duty status' : 'Available after your account is verified'}
            >
              <Power size={18} color={isOnDuty ? '#10B981' : '#EF4444'} />
            </button>
          </div>
          {dutyError && (
            <p style={{ color: '#EF4444', fontSize: 12, margin: '6px 4px 0' }}>{dutyError}</p>
          )}
          {isOnDuty && locationStatus !== 'off' && (
            <p
              style={{
                fontSize: 12,
                margin: '6px 4px 0',
                color: locationStatus === 'sharing' ? '#10B981' :~ locationStatus === 'waiting' ? '#94A3B8' : '#F59E0B',
              }}
            >
              {locationStatus === 'sharing' && '📍 Location shared — showing jobs near you'}
              {locationStatus === 'waiting' && 'Getting your location…'}
              {locationStatus === 'denied' && 'Location blocked — allow location in your browser to see nearby jobs'}
              {(locationStatus === 'error' || locationStatus === 'unsupported') && 'Location unavailable — showing all requests'}
            </p>
          )}
          {isDrivingToCustomer && locationStatus === 'sharing' && (
            <p style={{ fontSize: 12, margin: '6px 4px 0', color: '#38BDF8' }}>
               Your customer can see you on the map. Keep this page open while driving.
            </p>
          )}
          {/* Navigation Links */}
          <nav className="mech-nav-menu">
            <button
              type="button"
              className={`mech-nav-item ${activeTab === 'overview' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('overview')}
            >
              <Activity size={18} />
              <span>Job Dispatch Console</span>
            </button>

            <button
              type="button"
              className={`mech-nav-item ${activeTab === 'wallet' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('wallet')}
            >
              <div className="mech-nav-icon-wrap">
                <DollarSign size={18} />
                <span className="mech-badge-pill">Daily</span>
              </div>
              <span>Wallet & Earnings</span>
            </button>

            <button
              type="button"
              className={`mech-nav-item ${activeTab === 'history' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('history')}
            >
              <History size={18} />
              <span>Job History</span>
            </button>

            <button
              type="button"
              className={`mech-nav-item ${activeTab === 'profile' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('profile')}
            >
              <User size={18} />
              <span>Mechanic Profile</span>
            </button>

            <button
              type="button"
              className="mech-nav-item"
              onClick={() => navigate(link('/'))}
            >
              <Globe size={18} />
              <span>Public Website</span>
              <ExternalLink size={12} style={{ marginLeft: 'auto', opacity: 0.5 }} />
            </button>
          </nav>

          {/* Bottom Logout */}
          <div className="mech-sidebar-footer">
            <button type="button" className="mech-signout-btn" onClick={handleSignOut}>
              <LogOut size={16} />
              <span>Sign Out</span>
            </button>
          </div>
        </aside>

        {/* ─────────────────────────────────────────────────────────────
            MAIN DASHBOARD CONTENT
            ───────────────────────────────────────────────────────────── */}
        <main className="mech-main-area">

          {/* Verification Pending / Rejected Banner */}
          {user && !isApproved && (
            <>
            <div className="mech-offline-status-banner">
              <div className="mech-offline-banner-left">
                <div className="mech-offline-icon-pulse">
                  {verificationStatus === 'rejected'
                    ? <AlertCircle size={22} color="#EF4444" />
                    : <Clock size={22} color="#F59E0B" />}
                </div>
                <div>
                  <h3 className="mech-offline-banner-title">
                    {verificationStatus === 'rejected'
                      ? 'Your verification was not approved'
                      : 'Your account is under review'}
                  </h3>
                  <p className="mech-offline-banner-desc">
                    {verificationStatus === 'rejected'
                      ? 'Please contact Wingman support to resolve your registration.'
                      : 'Our team is verifying your details. You can go On Duty and receive jobs once you are approved.'}
                  </p>
                </div>
              </div>
            </div>
            <DocumentsCard docs={myDocuments} onUploaded={refreshUser} />
            </>
          )}

          {/* Offline Mode Banner */}
          {isApproved && !isOnDuty && (
            <div className="mech-offline-status-banner">
              <div className="mech-offline-banner-left">
                <div className="mech-offline-icon-pulse">
                  <Moon size={22} color="#F59E0B" />
                </div>
                <div>
                  <h3 className="mech-offline-banner-title">You are Currently Offline</h3>
                  <p className="mech-offline-banner-desc">
                    Your GPS radar is paused. You will not receive distress calls or standard repair dispatches until you go back On Duty.
                  </p>
                </div>
              </div>
              <button
                type="button"
                className="mech-go-online-btn"
                onClick={() => changeDuty(true)}
                disabled={dutyBusy}
              >
                <Power size={16} />
                <span>Go On Duty Now</span>
              </button>
            </div>
          )}

          {/* ─────────────────────────────────────────────────────────────
              VIEW 1: OVERVIEW / JOB DISPATCH CONSOLE
              ───────────────────────────────────────────────────────────── */}
          {activeTab === 'overview' && (
            <>
              {/* 1. Metric Stat Bar */}
              <section className="mech-stats-strip">
                <div className="mech-stat-card">
                  <div className="mech-stat-icon-wrap" style={{ background: 'rgba(16, 185, 129, 0.15)', color: '#10B981' }}>
                    <DollarSign size={24} />
                  </div>
                  <div className="mech-stat-content">
                    <span className="mech-stat-label">Available Balance</span>
                    <span className="mech-stat-value">{formatPrice(mechanicData.walletBalance)}</span>
                    <span className="mech-stat-sub">
                      <ArrowUpRight size={13} /> +{formatPrice(stats?.net_today ?? 0)} today
                    </span>
                  </div>
                </div>

                <div className="mech-stat-card">
                  <div className="mech-stat-icon-wrap" style={{ background: 'rgba(2, 132, 199, 0.15)', color: '#38BDF8' }}>
                    <CheckCircle size={24} />
                  </div>
                  <div className="mech-stat-content">
                    <span className="mech-stat-label">Jobs Completed</span>
                    <span className="mech-stat-value">{mechanicData.jobsCompleted}</span>
                    <span className="mech-stat-sub" style={{ color: '#38BDF8' }}>
                      {stats?.acceptance_rate != null ? `${stats.acceptance_rate.toFixed(0)}% acceptance` : '—'}
                    </span>
                  </div>
                </div>



                <div className="mech-stat-card">
                  <div className="mech-stat-icon-wrap" style={{ background: 'rgba(234, 179, 8, 0.15)', color: '#EAB308' }}>
                    <Star size={24} />
                  </div>
                  <div className="mech-stat-content">
                    <span className="mech-stat-label">Customer Rating</span>
                    <span className="mech-stat-value">{mechanicData.rating} / 5.0</span>
                    <span style={{ display: 'flex', gap: 2, margin: '2px 0' }} aria-hidden="true">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <Star
                          key={n}
                          size={13}
                          color="#EAB308"
                          fill={stats?.rating_count > 0 && n <= Math.round(stats.rating) ? '#EAB308' : 'none'}
                        />
                      ))}
                    </span>
                    <span className="mech-stat-sub" style={{ color: '#EAB308' }}>
                      {stats?.rating_count || 0} review{stats?.rating_count === 1 ? '' : 's'}
                    </span>
                  </div>
                </div>
              </section>



              {/* 3. Main Split Section: Available Nearby Requests & Side Widgets */}
              <section className="mech-dashboard-grid">

                {/* Left: Live Nearby Requests Queue */}
                <div className="mech-card-container">
                  <div className="mech-card-title-bar">
                    <div>
                      <h3 className="mech-card-title">
                        <Compass size={18} color="#0284C7" />
                        Nearby Distress Calls in Queue
                      </h3>
                      <span style={{ fontSize: 12, color: '#94A3B8', marginTop: 2, display: 'block' }}>
                        Showing both active emergency distress calls and standard repair requests
                      </span>
                    </div>
                    <span className="mech-live-radar-tag">
                      {incomingJobs.length} Available
                    </span>
                  </div>

                  {/* Filter Tabs for Emergency & Standard */}
                  <div className="mech-queue-filter-row">
                    <button
                      type="button"
                      className={`mech-filter-tab ${requestFilter === 'all' ? 'active' : ''}`}
                      onClick={() => setRequestFilter('all')}
                    >
                      All Requests ({incomingJobs.length})
                    </button>
                    <button
                      type="button"
                      className={`mech-filter-tab emergency ${requestFilter === 'emergency' ? 'active' : ''}`}
                      onClick={() => setRequestFilter('emergency')}
                    >
                      <AlertTriangle size={13} />
                      Emergency Calls ({incomingJobs.filter(j => j.type === 'emergency').length})
                    </button>
                    <button
                      type="button"
                      className={`mech-filter-tab standard ${requestFilter === 'standard' ? 'active' : ''}`}
                      onClick={() => setRequestFilter('standard')}
                    >
                      <Wrench size={13} />
                      Standard Requests ({incomingJobs.filter(j => j.type === 'standard').length})
                    </button>
                  </div>

                  <div className="mech-jobs-list">
                    {!isOnDuty ? (
                      <div className="mech-offline-queue-placeholder">
                        <div className="mech-offline-radar-icon">
                          <WifiOff size={36} color="#F59E0B" />
                        </div>
                        <h4 className="mech-offline-queue-title">Dispatch Radar is Paused</h4>
                        <p className="mech-offline-queue-desc">
                          You are marked as <strong>Offline</strong>. Customers nearby cannot discover your workshop unit on the Wingman live map, and incoming distress broadcasts are held.
                        </p>
                        <div className="mech-offline-tips-box">
                          <Coffee size={18} color="#0284C7" />
                          <span>Take a break, replenish your mobile workshop supplies, or switch On Duty when ready to earn.</span>
                        </div>
                        <button
                          type="button"
                          className="mech-primary-orange-action-btn"
                          onClick={() => changeDuty(true)}
                          disabled={dutyBusy}
                          style={{ maxWidth: 260, marginTop: 12 }}
                        >
                          <Power size={16} />
                          Turn Radar On Duty
                        </button>
                      </div>
                    ) : incomingJobs.filter(j => requestFilter === 'all' || j.type === requestFilter).length === 0 ? (
                      <p style={{ color: '#94A3B8', fontSize: 14, textAlign: 'center', padding: '30px 0' }}>
                        {jobsError
                          ? `Could not load requests: ${jobsError}`
                          : !jobsLoaded
                            ? 'Loading requests…'
                            : `No pending ${requestFilter !== 'all' ? requestFilter : ''} requests right now. New ones appear automatically.`}
                      </p>
                    ) : (
                      incomingJobs
                        .filter(j => requestFilter === 'all' || j.type === requestFilter)
                        .map((job) => (
                          <div key={job.id} className={`mech-job-item ${job.type === 'emergency' ? 'is-emergency' : 'is-standard'}`}>
                            <div className="mech-job-item-top">
                              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                                <span className={`mech-request-type-badge ${job.type === 'emergency' ? 'emergency' : 'standard'}`}>
                                  {job.type === 'emergency' ? (
                                    <>
                                      <span className="mech-pulse-dot red" />
                                      Emergency
                                    </>
                                  ) : (
                                    <>
                                      <span className="mech-pulse-dot blue" />
                                      Standard
                                    </>
                                  )}
                                </span>
                                <div className="mech-job-badge-service">
                                  <job.icon size={15} />
                                  <span>{job.service}</span>
                                </div>
                              </div>
                              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                                {job.distanceKm != null && (
                                  <span className="mech-job-dist-tag" style={{ color: '#38BDF8' }}>
                                    <MapPin size={13} /> {job.distanceKm} {isUS ? 'mi away' : 'km away'}
                                  </span>
                                )}
                                <span className="mech-job-dist-tag">
                                  <Clock size={13} /> {job.timeAgo}
                                </span>
                              </div>
                            </div>

                            <p className="mech-job-desc-text">
                              <strong>{job.customer}</strong> ({job.vehicle}) • {job.location}
                            </p>

                            <div className="mech-job-meta-row">
                              <div>
                                <span style={{ fontSize: 11, color: '#64748B', display: 'block' }}>Typical price range</span>
                                <span className="mech-job-price-est" style={{ color: job.type === 'emergency' ? '#EF4444' : '#38BDF8' }}>
                                  {job.bidEstimate}
                                </span>
                                <span style={{ fontSize: 11, color: '#94A3B8', display: 'block', marginTop: 2 }}>
                                  {job.offersCount} offer{job.offersCount === 1 ? '' : 's'} so far
                                  {job.myOffer ? ` • Your offer: ${formatPrice(job.myOffer.price)}` : ''}
                                  {job.myOffer?.status === 'pending' && (
                                    <button
                                      type="button"
                                      className="mech-job-view-btn"
                                      style={{ marginTop: 6 }}
                                      onClick={() => handleWithdrawOffer(job.id)}
                                    >
                                      Withdraw my offer
                                    </button>
                                  )}
                                </span>
                              </div>
                              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                                {job.type === 'emergency' ? (
                                  <>
                                    <button
                                      type="button"
                                      className="mech-job-view-btn emergency-glow"
                                      onClick={() => handleOpenViewRequest(job)}
                                      title="View distress details & accept"
                                    >
                                      <AlertTriangle size={14} />
                                      <span>View Distress</span>
                                    </button>
                                  </>
                                ) : (
                                  <button
                                    type="button"
                                    className="mech-job-view-btn"
                                    onClick={() => handleOpenViewRequest(job)}
                                  >
                                    View Request
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        ))
                    )}
                  </div>
                </div>

                {/* Right: Quick Wallet & Tool Bag View */}
                <div className="mech-right-column">

                  {/* Instant Wallet Withdrawal */}
                  <div className="mech-wallet-card">
                    <div className="mech-card-title-bar">
                      <h4 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#FFFFFF', display: 'flex', alignItems: 'center', gap: 8 }}>
                        <CreditCard size={17} color="#10B981" />
                        Quick Wallet Cashout
                      </h4>
                    </div>

                    <div className="mech-wallet-balance-box">
                      <div className="mech-wallet-label">Available for Direct Withdrawal</div>
                      <div className="mech-wallet-amount">{formatPrice(mechanicData.walletBalance)}</div>
                      <div style={{ fontSize: 11, color: '#94A3B8', marginTop: 4 }}>
                        Your total earnings after the 5% platform fee
                      </div>
                    </div>

                    <button type="button" className="mech-payout-btn" disabled>
                      <ArrowUpRight size={16} />
                      <span>Withdrawals coming soon</span>
                    </button>
                  </div>

                  {/* Tools Inventory Manager */}
                  <div className="mech-tools-manager-card">
                    <div className="mech-card-title-bar">
                      <h4 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: '#FFFFFF', display: 'flex', alignItems: 'center', gap: 8 }}>
                        <Wrench size={17} color="#38BDF8" />
                        Your Registered Tool Bag
                      </h4>
                      <span style={{ fontSize: 11, color: '#94A3B8' }}>{toolsList.length} items</span>
                    </div>

                    <div className="mech-tool-chip-list">
                      {toolsList.map((tool, idx) => (
                        <div key={idx} className="mech-tool-badge">
                          <Check size={13} color="#10B981" />
                          <span>{tool}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveTool(tool)}
                            title="Remove tool"
                            style={{ background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer', padding: 0, marginLeft: 4, display: 'flex' }}
                          >
                            <X size={12} />
                          </button>
                        </div>
                      ))}
                    </div>

                    <form onSubmit={handleAddTool} style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                      <input
                        type="text"
                        placeholder="Add tool (e.g. Flare Nut Wrench)..."
                        value={newToolName}
                        onChange={(e) => setNewToolName(e.target.value)}
                        maxLength={60}
                        style={{
                          flex: 1,
                          background: 'rgba(255, 255, 255, 0.04)',
                          border: '1px solid rgba(255, 255, 255, 0.12)',
                          borderRadius: 8,
                          padding: '8px 12px',
                          color: '#FFF',
                          fontSize: 12.5,
                          outline: 'none'
                        }}
                      />
                      <button
                        type="submit"
                        style={{
                          background: 'linear-gradient(135deg, #0284C7 0%, #0369A1 100%)',
                          border: 'none',
                          borderRadius: 8,
                          padding: '0 12px',
                          color: '#FFF',
                          fontSize: 12,
                          fontWeight: 600,
                          cursor: 'pointer'
                        }}
                      >
                        Add
                      </button>
                    </form>
                  </div>

                </div>
              </section>
            </>
          )}

          {/* ─────────────────────────────────────────────────────────────
          VIEW 2: DEDICATED WALLET & EARNINGS SCREEN
          ───────────────────────────────────────────────────────────── */}
          {activeTab === 'wallet' && (
            <section className="mech-screen-view mech-wallet-screen">
              {/* Header Title & Status */}
              <div className="mech-screen-header">
                <div>
                  <h2 className="mech-screen-title">
                    <DollarSign size={24} color="#0284C7" />
                    Wallet & Earnings Hub
                  </h2>
                  <p className="mech-screen-subtitle">
                    {isUS
                      ? 'Real-time escrow payouts, direct ACH / Stripe transfers, and complete ledger records.'
                      : 'Real-time escrow payouts, direct withdrawals to JazzCash / EasyPaisa / Bank, and complete ledger records.'}
                  </p>
                </div>
                <div className="mech-screen-header-badge">
                  <ShieldCheck size={16} color="#10B981" />
                  <span>{isUS ? 'FDIC-Insured Payout Escrow Verified' : 'State Bank Escrow Verified'}</span>
                </div>
              </div>

              {withdrawSuccessMsg && (
                <div className="mech-screen-alert-success">
                  <CheckCircle2 size={18} />
                  <span>{withdrawSuccessMsg}</span>
                </div>
              )}

              {/* 3 Metric Cards for Wallet */}
              <div className="mech-wallet-metrics-grid">
                <div className="mech-wallet-metric-card primary-accent">
                  <div className="mech-wallet-metric-top">
                    <span className="mech-wallet-metric-label">Available Balance</span>
                    <span className="mech-metric-chip active">Ready to Cashout</span>
                  </div>
                  <div className="mech-wallet-metric-value">
                    {formatPrice(mechanicData.walletBalance)}
                  </div>
                  <div className="mech-wallet-metric-footer">
                    <span>Total earnings after the 5% fee from completed jobs</span>
                  </div>
                </div>

                <div className="mech-wallet-metric-card">
                  <div className="mech-wallet-metric-top">
                    <span className="mech-wallet-metric-label">Today's Net Earnings</span>
                    <TrendingUp size={16} color="#10B981" />
                  </div>
                  <div className="mech-wallet-metric-value" style={{ color: '#10B981' }}>
                    {formatPrice(stats?.net_today ?? 0)}
                  </div>
                  <div className="mech-wallet-metric-footer">
                    <span>Completed since midnight</span>
                  </div>
                </div>

                <div className="mech-wallet-metric-card">
                  <div className="mech-wallet-metric-top">
                    <span className="mech-wallet-metric-label">Wingman Platform Fee</span>
                    <span className="mech-metric-chip fee">5% Flat</span>
                  </div>
                  <div className="mech-wallet-metric-value" style={{ color: '#F1F5F9' }}>
                    {formatPrice(stats?.platform_fee ?? 0)}
                  </div>
                  <div className="mech-wallet-metric-footer">
                    <span>Total fee taken from your completed jobs</span>
                  </div>
                </div>
              </div>

              {/* Main Content Split: Withdrawal Form (Left) & Ledger Records (Right) */}
              <div className="mech-wallet-split-layout">
                {/* Withdrawal Form Card */}
                <div className="mech-wallet-withdraw-card">
                  <div className="mech-card-title-bar">
                    <h3 className="mech-card-title">
                      <CreditCard size={18} color="#0284C7" />
                      Instant Payout Request
                    </h3>
                  </div>

                  <form onSubmit={handleWithdrawSubmit} className="mech-withdraw-form">
                    <div className="mech-form-group">
                      <label className="mech-form-label">Withdrawal Method</label>
                      <div className="mech-payout-methods-toggle">
                        {isUS ? (
                          <>
                            <button
                              type="button"
                              className={`mech-method-tab ${withdrawMethod === 'DirectDeposit' ? 'is-selected' : ''}`}
                              onClick={() => { setWithdrawMethod('DirectDeposit'); setWithdrawAccountNo('•••• 4829'); }}
                            >
                              <strong>Direct Deposit</strong>
                              <span>ACH Transfer</span>
                            </button>
                            <button
                              type="button"
                              className={`mech-method-tab ${withdrawMethod === 'Stripe' ? 'is-selected' : ''}`}
                              onClick={() => { setWithdrawMethod('Stripe'); setWithdrawAccountNo('•••• 8821'); }}
                            >
                              <strong>Stripe Payout</strong>
                              <span>Instant Payout</span>
                            </button>
                            <button
                              type="button"
                              className={`mech-method-tab ${withdrawMethod === 'DebitCard' ? 'is-selected' : ''}`}
                              onClick={() => { setWithdrawMethod('DebitCard'); setWithdrawAccountNo('•••• 1920'); }}
                            >
                              <strong>Debit Card</strong>
                              <span>Visa / MC Direct</span>
                            </button>
                          </>
                        ) : (
                          <>
                            <button
                              type="button"
                              className={`mech-method-tab ${withdrawMethod === 'JazzCash' ? 'is-selected' : ''}`}
                              onClick={() => { setWithdrawMethod('JazzCash'); setWithdrawAccountNo('0300 4829102'); }}
                            >
                              <strong>JazzCash</strong>
                              <span>Direct Mobile</span>
                            </button>
                            <button
                              type="button"
                              className={`mech-method-tab ${withdrawMethod === 'Easypaisa' ? 'is-selected' : ''}`}
                              onClick={() => { setWithdrawMethod('Easypaisa'); setWithdrawAccountNo('0300 4829102'); }}
                            >
                              <strong>Easypaisa</strong>
                              <span>Direct Mobile</span>
                            </button>
                            <button
                              type="button"
                              className={`mech-method-tab ${withdrawMethod === 'Bank' ? 'is-selected' : ''}`}
                              onClick={() => { setWithdrawMethod('Bank'); setWithdrawAccountNo('PK82MEZN0012345678901'); }}
                            >
                              <strong>Bank Transfer</strong>
                              <span>IBFT 1-hr</span>
                            </button>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="mech-form-group">
                      <label className="mech-form-label">{isUS ? 'Account / Routing / Card Number' : 'Account / Mobile Number'}</label>
                      <input
                        type="text"
                        className="mech-form-input"
                        value={withdrawAccountNo}
                        onChange={(e) => setWithdrawAccountNo(e.target.value)}
                        placeholder={isUS ? "Account # or Card #" : "e.g. 0300 1234567"}
                        required
                      />
                    </div>

                    <div className="mech-form-group">
                      <label className="mech-form-label">{isUS ? 'Account Legal Title / SSN or EIN' : 'Account Title / Full Name'}</label>
                      <input
                        type="text"
                        className="mech-form-input"
                        value={withdrawAccountTitle}
                        onChange={(e) => setWithdrawAccountTitle(e.target.value)}
                        placeholder={isUS ? "Legal account holder or business name" : "Account title as per CNIC"}
                        required
                      />
                    </div>

                    <div className="mech-form-group">
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                        <label className="mech-form-label" style={{ margin: 0 }}>{isUS ? 'Amount (USD)' : 'Amount (PKR)'}</label>
                        <button
                          type="button"
                          onClick={() => setWithdrawAmount(String(mechanicData.walletBalance))}
                          className="mech-quick-all-btn"
                        >
                          Withdraw All ({formatPrice(mechanicData.walletBalance)})
                        </button>
                      </div>
                      <input
                        type="number"
                        className="mech-form-input highlight"
                        value={withdrawAmount}
                        onChange={(e) => setWithdrawAmount(e.target.value)}
                        placeholder={isUS ? "e.g. 250" : "e.g. 5000"}
                        required
                      />
                      <span className="mech-input-hint">
                        {isUS
                          ? 'Minimum cashout $20 • Zero withdrawal transfer fees'
                          : 'Minimum cashout Rs. 500 • Zero withdrawal transfer fees'}
                      </span>
                    </div>

                    <button type="submit" className="mech-primary-orange-action-btn" disabled>
                      <ArrowUpRight size={18} />
                      Withdrawals coming soon
                    </button>
                  </form>
                </div>

                {/* Ledger / Transaction History */}
                <div className="mech-wallet-ledger-card">
                  <div className="mech-card-title-bar">
                    <div>
                      <h3 className="mech-card-title">
                        <History size={18} color="#0284C7" />
                        Payout & Earnings History
                      </h3>
                      <span style={{ fontSize: 12, color: '#94A3B8' }}>Every escrow settlement and withdrawal logged</span>
                    </div>

                    {/* Filter buttons */}
                    <div className="mech-tx-filter-pills">
                      <button
                        type="button"
                        className={`mech-tx-pill ${walletFilter === 'all' ? 'active' : ''}`}
                        onClick={() => setWalletFilter('all')}
                      >
                        All ({walletTransactions.length})
                      </button>
                      <button
                        type="button"
                        className={`mech-tx-pill ${walletFilter === 'earnings' ? 'active' : ''}`}
                        onClick={() => setWalletFilter('earnings')}
                      >
                        Earnings
                      </button>
                    </div>
                  </div>

                  <div className="mech-tx-table-wrap">
                    <table className="mech-dark-table">
                      <thead>
                        <tr>
                          <th>Transaction</th>
                          <th>Channel</th>
                          <th>Status</th>
                          <th style={{ textAlign: 'right' }}>Net Amount</th>
                        </tr>
                      </thead>
                      <tbody>
                        {walletTransactions
                          .filter((tx) => {
                            if (walletFilter === 'all') return true;
                            if (walletFilter === 'earnings') return tx.type === 'credit';
                            if (walletFilter === 'withdrawals') return tx.type === 'debit';
                            return true;
                          })
                          .map((tx) => (
                            <tr key={tx.id}>
                              <td>
                                <div className="mech-tx-title-col">
                                  <span className={`mech-tx-icon-dot ${tx.type === 'credit' ? 'credit' : 'debit'}`}>
                                    {tx.type === 'credit' ? '+' : '–'}
                                  </span>
                                  <div>
                                    <div className="mech-tx-title">{tx.title}</div>
                                    <div className="mech-tx-id">{tx.id} • {tx.customer}</div>
                                  </div>
                                </div>
                              </td>
                              <td className="mech-tx-method">{tx.method}</td>
                              <td>
                                <span className={`mech-tx-status-badge ${tx.status.toLowerCase().replace(' ', '-')}`}>
                                  {tx.status}
                                </span>
                              </td>
                              <td style={{ textAlign: 'right' }}>
                                <span className={`mech-tx-amount ${tx.type === 'credit' ? 'credit' : 'debit'}`}>
                                  {tx.type === 'credit' ? '+' : '–'}{formatPrice(tx.netAmount)}
                                </span>
                                {tx.fee > 0 && (
                                  <div style={{ fontSize: 11, color: '#94A3B8' }}>Fee: {formatPrice(tx.fee)}</div>
                                )}
                              </td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                    {walletTransactions.length === 0 && (
                      <p style={{ color: '#94A3B8', fontSize: 14, textAlign: 'center', padding: '24px 0' }}>
                        No earnings yet. Completed jobs appear here.
                      </p>
                    )}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* ─────────────────────────────────────────────────────────────
          VIEW 3: DEDICATED JOB HISTORY SCREEN (REPLACES TOOLS & INVENTORY)
          ───────────────────────────────────────────────────────────── */}
          {activeTab === 'history' && (
            <section className="mech-screen-view mech-history-screen">
              {/* Header */}
              <div className="mech-screen-header">
                <div>
                  <h2 className="mech-screen-title">
                    <History size={24} color="#0284C7" />
                    Job Dispatch History
                  </h2>
                  <p className="mech-screen-subtitle">
                    Complete record of all roadside distress dispatches, customer reviews, and payout statements.
                  </p>
                </div>
                <div className="mech-history-stats-pill">
                  <CheckCircle size={16} color="#10B981" />
                  <span>{mechanicData.jobsCompleted} Completed Dispatches</span>
                </div>
              </div>

              {/* Search & Filter Toolbar */}
              <div className="mech-history-toolbar">
                <div className="mech-history-search-box">
                  <Search size={16} color="#94A3B8" />
                  <input
                    type="text"
                    placeholder="Search by customer name, vehicle, or service..."
                    value={historySearchQuery}
                    onChange={(e) => setHistorySearchQuery(e.target.value)}
                  />
                  {historySearchQuery && (
                    <button type="button" onClick={() => setHistorySearchQuery('')} style={{ background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer' }}>
                      <X size={15} />
                    </button>
                  )}
                </div>

                <div className="mech-queue-filter-row" style={{ margin: 0 }}>
                  <button
                    type="button"
                    className={`mech-filter-tab ${historyFilterType === 'all' ? 'active' : ''}`}
                    onClick={() => setHistoryFilterType('all')}
                  >
                    All Completed ({jobHistoryList.length})
                  </button>
                  <button
                    type="button"
                    className={`mech-filter-tab emergency ${historyFilterType === 'emergency' ? 'active' : ''}`}
                    onClick={() => setHistoryFilterType('emergency')}
                  >
                    <Zap size={13} />
                    Emergency ({jobHistoryList.filter(j => j.type === 'emergency').length})
                  </button>
                  <button
                    type="button"
                    className={`mech-filter-tab standard ${historyFilterType === 'standard' ? 'active' : ''}`}
                    onClick={() => setHistoryFilterType('standard')}
                  >
                    <Wrench size={13} />
                    Standard ({jobHistoryList.filter(j => j.type === 'standard').length})
                  </button>
                </div>
              </div>

              {/* History Cards Grid */}
              <div className="mech-history-grid">
                {jobHistoryList
                  .filter((job) => {
                    const matchesFilter =
                      historyFilterType === 'all' ||
                      (historyFilterType === 'emergency' && job.type === 'emergency') ||
                      (historyFilterType === 'standard' && job.type === 'standard');
                    const matchesSearch =
                      !historySearchQuery ||
                      job.customerName.toLowerCase().includes(historySearchQuery.toLowerCase()) ||
                      job.service.toLowerCase().includes(historySearchQuery.toLowerCase()) ||
                      job.vehicle.toLowerCase().includes(historySearchQuery.toLowerCase()) ||
                      job.id.toLowerCase().includes(historySearchQuery.toLowerCase());
                    return matchesFilter && matchesSearch;
                  })
                  .map((job) => (
                    <div key={job.id} className="mech-history-card">
                      <div className="mech-history-card-top">
                        <div className="mech-history-id-block">
                          <span className="mech-history-id">{job.id}</span>
                          <span className={`mech-history-type-chip ${job.type}`}>
                            {job.type === 'emergency' ? 'Emergency Distress' : 'Standard Fix'}
                          </span>
                        </div>
                        <div className="mech-history-payout">
                          <span className="mech-history-payout-label">Net Earned</span>
                          <span className="mech-history-payout-amount">{formatPrice(job.earned)}</span>
                        </div>
                      </div>

                      <h4 className="mech-history-service">{job.service}</h4>

                      <div className="mech-history-meta-details">
                        <div className="mech-history-meta-row">
                          <User size={14} color="#94A3B8" />
                          <span className="bold">{job.customerName}</span>

                        </div>
                        <div className="mech-history-meta-row">
                          <Truck size={14} color="#94A3B8" />
                          <span>{job.vehicle}</span>
                        </div>
                        <div className="mech-history-meta-row">
                          <MapPin size={14} color="#94A3B8" />
                          <span className="truncate">{job.location}</span>
                        </div>
                        <div className="mech-history-meta-row">
                          <Clock size={14} color="#94A3B8" />
                          <span>{job.date} at {job.time}</span>
                          {job.duration && (
                            <>
                              <span className="sep">•</span>
                              <span style={{ color: '#10B981' }}>{job.duration} resolved</span>
                            </>
                          )}
                        </div>
                      </div>

                      {/* Customer Review Quote */}
                      {job.rating && (
                        <div className="mech-history-review-box">
                          <div className="mech-history-review-header">
                            <div className="mech-history-stars">
                              {[...Array(5)].map((_, i) => (
                                <Star key={i} size={13} fill={i < job.rating ? '#EAB308' : 'none'} color="#EAB308" />
                              ))}
                              <span className="mech-history-rating-num">{job.rating}</span>
                            </div>
                            <span className="mech-history-verified-tag">Verified Driver</span>
                          </div>
                          {job.review && <p className="mech-history-review-text">"{job.review}"</p>}
                        </div>
                      )}

                      <div className="mech-history-card-footer">
                        <div className="mech-history-fee-breakdown">
                          <span>Gross: {formatPrice(job.grossPrice)}</span>
                          <span>Fee: -{formatPrice(job.depositFee)}</span>
                        </div>
                        <button
                          type="button"
                          className="mech-history-invoice-btn"
                          onClick={() => setSelectedHistoryJob(job)}
                        >
                          <FileText size={14} />
                          View Receipt
                        </button>
                      </div>
                    </div>
                  ))}
              </div>
              {historyLoaded && jobHistoryList.length === 0 && (
                <p style={{ color: '#94A3B8', fontSize: 14, textAlign: 'center', padding: '30px 0' }}>
                  You have no completed jobs yet.
                </p>
              )}

              {/* History Job Receipt Modal */}
              {selectedHistoryJob && (
                <div className="mech-dark-page-overlay" onClick={() => setSelectedHistoryJob(null)}>
                  <div className="mech-dark-detail-panel" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 520 }}>
                    <div className="mech-dark-panel-topbar">
                      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                        <FileCheck size={22} color="#10B981" />
                        <div>
                          <h3 style={{ margin: 0, fontSize: 18, color: '#FFFFFF' }}>Dispatch Receipt</h3>
                          <span style={{ fontSize: 12, color: '#94A3B8' }}>{selectedHistoryJob.id} • {selectedHistoryJob.date}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setSelectedHistoryJob(null)}
                        style={{ background: 'none', border: 'none', color: '#94A3B8', cursor: 'pointer' }}
                      >
                        <X size={20} />
                      </button>
                    </div>

                    <div style={{ padding: '24px 28px' }}>
                      <div className="mech-dark-receipt-card" style={{ marginTop: 0 }}>
                        <div className="mech-dark-receipt-row">
                          <span className="mech-dark-receipt-label">Customer</span>
                          <span className="mech-dark-receipt-val bold">{selectedHistoryJob.customerName}</span>
                        </div>
                        <div className="mech-dark-receipt-row">
                          <span className="mech-dark-receipt-label">Vehicle</span>
                          <span className="mech-dark-receipt-val">{selectedHistoryJob.vehicle}</span>
                        </div>
                        <div className="mech-dark-receipt-row">
                          <span className="mech-dark-receipt-label">Service</span>
                          <span className="mech-dark-receipt-val bold">{selectedHistoryJob.service}</span>
                        </div>
                        <div className="mech-dark-receipt-row">
                          <span className="mech-dark-receipt-label">Gross Agreed Price</span>
                          <span className="mech-dark-receipt-val bold">{formatPrice(selectedHistoryJob.grossPrice)}</span>
                        </div>
                        <div className="mech-dark-receipt-row">
                          <span className="mech-dark-receipt-label">Platform Deposit Fee (5%)</span>
                          <span className="mech-dark-receipt-val fee">- {formatPrice(selectedHistoryJob.depositFee)}</span>
                        </div>
                        <div className="mech-dark-receipt-row total-row">
                          <span className="mech-dark-receipt-label earned-label">Net Earned</span>
                          <span className="mech-dark-receipt-val green-earned">
                            {formatPrice(selectedHistoryJob.earned)}
                          </span>
                        </div>
                      </div>

                      <button
                        type="button"
                        className="mech-dark-primary-flow-btn"
                        onClick={() => setSelectedHistoryJob(null)}
                        style={{ marginTop: 20 }}
                      >
                        Done
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </section>
          )}

          {/* ─────────────────────────────────────────────────────────────
          VIEW 4: DEDICATED MECHANIC PROFILE SCREEN
          ───────────────────────────────────────────────────────────── */}
          {activeTab === 'profile' && (
            <section className="mech-screen-view mech-profile-screen">
              {/* Header */}
              <div className="mech-screen-header">
                <div>
                  <h2 className="mech-screen-title">
                    <User size={24} color="#0284C7" />
                    Mechanic Partner Profile
                  </h2>
                  <p className="mech-screen-subtitle">
                    Manage your identity verification, registered mobile workshop vehicle, operational coverage, and certified specialties.
                  </p>
                </div>
                <div className="mech-verified-partner-badge">
                  <ShieldCheck size={18} color="#10B981" />
                  <div>
                    <strong>
                      {isApproved ? 'Verified by Wingman' : verificationStatus === 'rejected' ? 'Not approved' : 'Verification pending'}
                    </strong>
                    <span>
                      {isApproved && profile?.verified_at
                        ? `Since ${new Date(profile.verified_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}`
                        : 'Documents reviewed by our team'}
                    </span>
                  </div>
                </div>
              </div>

              {profileSavedMsg && (
                <div className="mech-screen-alert-success">
                  <CheckCircle2 size={18} />
                  <span>{profileSavedMsg}</span>
                </div>
              )}
              {profileError && (
                <p style={{ color: '#EF4444', fontSize: 14, margin: '0 0 12px' }}>{profileError}</p>
              )}

              <DocumentsCard docs={myDocuments} approved={isApproved} readOnly />

              {/* Profile Split: Avatar & Stats Summary (Left) + Editable Form & Specs (Right) */}
              <div className="mech-profile-split-layout">
                {/* Left Card: Identity & Rating Card */}
                <div className="mech-profile-identity-card">
                  <div className="mech-profile-avatar-wrap">
                    {user?.avatar_url ? (
                      <img src={user.avatar_url} alt={mechanicName} className="mech-profile-avatar-img" referrerPolicy="no-referrer" />
                    ) : (
                      <div className="mech-profile-avatar-img dashboard-avatar-initials db-pm-initials-lg">{mechanicInitials}</div>
                    )}
                    <div className="mech-avatar-verified-tick">
                      <Check size={14} />
                    </div>
                  </div>

                  <h3 className="mech-profile-name">{mechanicName}</h3>
                  <p className="mech-profile-subtag">
                    {profile?.workshop_name || 'Wingman Roadside Partner'}
                    {profile?.experience_years ? ` • ${profile.experience_years} years experience` : ''}
                  </p>

                  <div className="mech-profile-stats-row">
                    <div className="mech-profile-stat-box">
                      <Star size={16} fill="#EAB308" color="#EAB308" />
                      <span className="mech-stat-val">{mechanicData.rating}</span>
                      <span className="mech-stat-subtext"> Rating</span>
                    </div>
                    <div className="mech-profile-stat-box">
                      <CheckCircle size={16} color="#0284C7" />
                      <span className="mech-stat-val">{mechanicData.jobsCompleted}</span>
                      <span className="mech-stat-subtext">Dispatches</span>
                    </div>
                    <div className="mech-profile-stat-box">
                      <Award size={16} color="#10B981" />
                      <span className="mech-stat-val">
                        {stats?.acceptance_rate != null ? `${stats.acceptance_rate}%` : '–'}
                      </span>
                      <span className="mech-stat-subtext">Offers Accepted</span>
                    </div>
                  </div>

                  {/* Registered Vehicle Spec Box */}
                  <div className="mech-profile-vehicle-box">
                    <div className="mech-vehicle-box-header">
                      <Truck size={17} color="#38BDF8" />
                      <strong>Registered Mobile Unit</strong>
                    </div>
                    <div className="mech-vehicle-spec-title">{profile?.vehicle_info || 'Add your service vehicle'}</div>
                    <div className="mech-vehicle-number-plate">
                      <span className="plate-flag">{isUS ? 'USA' : 'PAK'}</span>
                      <span className="plate-num">{profile?.vehicle_plate || '—'}</span>
                    </div>
                    <div className="mech-vehicle-equip-list">
                      {toolsList.slice(0, 4).map((tool) => (
                        <span key={tool}>• {tool}</span>
                      ))}
                    </div>
                  </div>

                  {/* Registered Workshop Info */}
                  <div className="mech-profile-base-box">
                    <MapPin size={15} color="#94A3B8" />
                    <div>
                      <div className="mech-base-title">Operating Base / Hub</div>
                      <div className="mech-base-desc">{profile?.workshop_address || 'Add your workshop address'}</div>
                      <div className="mech-base-radius">Radius: within {profile?.service_radius_km ?? (isUS ? 15 : 10)} {isUS ? 'miles' : 'km'} of your base</div>
                    </div>
                  </div>
                </div>

                {/* Right Card: Editable Profile Details */}
                <div className="mech-profile-form-card">
                  <div className="mech-card-title-bar">
                    <h3 className="mech-card-title">
                      <Briefcase size={18} color="#0284C7" />
                      Account & Professional Credentials
                    </h3>
                  </div>

                  <form onSubmit={handleProfileSave} className="mech-profile-form">
                    <div className="mech-form-grid-2">
                      <div className="mech-form-group">
                        <label className="mech-form-label">Full Name</label>
                        <input
                          type="text"
                          className="mech-form-input"
                          value={profileForm.name}
                          onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                          required
                        />
                      </div>

                      <div className="mech-form-group">
                        <label className="mech-form-label">Phone Number (Linked to WhatsApp & Calls)</label>
                        <input
                          type="text"
                          className="mech-form-input"
                          value={profileForm.phone}
                          onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                          placeholder={isUS ? "e.g. (555) 234-5678" : "e.g. +92 300 1234567"}
                        />
                      </div>
                    </div>

                    <div className="mech-form-grid-2">
                      <div className="mech-form-group">
                        <label className="mech-form-label">Email Address</label>
                        <input
                          type="email"
                          className="mech-form-input"
                          value={profileForm.email}
                          readOnly
                          style={{ opacity: 0.7, cursor: 'not-allowed' }}
                        />
                      </div>

                      <div className="mech-form-group">
                        <label className="mech-form-label">{isUS ? 'Tax ID / Social Security (W-9)' : 'National ID (CNIC)'}</label>
                        <input
                          type="text"
                          className="mech-form-input"
                          value="Checked during document verification"
                          disabled
                          style={{ opacity: 0.7, cursor: 'not-allowed' }}
                        />
                        <span className="mech-input-hint">Submitted with your verification documents</span>
                      </div>
                    </div>

                    <div className="mech-form-grid-2">
                      <div className="mech-form-group">
                        <label className="mech-form-label">Years of Experience</label>
                        <input
                          type="number"
                          min="0"
                          max="60"
                          className="mech-form-input"
                          value={profileForm.experienceYears}
                          onChange={(e) => setProfileForm({ ...profileForm, experienceYears: e.target.value })}
                          placeholder="e.g. 8"
                        />
                      </div>

                      <div className="mech-form-group">
                        <label className="mech-form-label">{isUS ? 'Dispatch Operating Radius (miles)' : 'Dispatch Operating Radius (km)'}</label>
                        <input
                          type="number"
                          min="1"
                          max="100"
                          className="mech-form-input"
                          value={profileForm.serviceRadiusKm}
                          onChange={(e) => setProfileForm({ ...profileForm, serviceRadiusKm: e.target.value })}
                          required
                        />
                      </div>
                    </div>

                    <div className="mech-form-group">
                      <label className="mech-form-label">Workshop / Business Name</label>
                      <input
                        type="text"
                        className="mech-form-input"
                        value={profileForm.workshopName}
                        onChange={(e) => setProfileForm({ ...profileForm, workshopName: e.target.value })}
                        placeholder={isUS ? "e.g. Miller Roadside Fleet & Recovery" : "e.g. Ali Auto Rescue"}
                        maxLength={100}
                      />
                    </div>

                    <div className="mech-form-group">
                      <label className="mech-form-label">Base Workshop Address</label>
                      <input
                        type="text"
                        className="mech-form-input"
                        value={profileForm.workshopAddress}
                        onChange={(e) => setProfileForm({ ...profileForm, workshopAddress: e.target.value })}
                        placeholder={isUS ? "e.g. Suite 200, 1040 Industrial Pkwy, Houston, TX" : "e.g. Shop 14, Auto Market, Badami Bagh, Lahore"}
                        maxLength={200}
                      />
                    </div>

                    <div className="mech-form-grid-2">
                      <div className="mech-form-group">
                        <label className="mech-form-label">Mobile Workshop Registration Plate</label>
                        <input
                          type="text"
                          className="mech-form-input"
                          value={profileForm.vehiclePlate}
                          onChange={(e) => setProfileForm({ ...profileForm, vehiclePlate: e.target.value })}
                          placeholder={isUS ? "e.g. TX-8921" : "e.g. LEA-4821"}
                          maxLength={20}
                        />
                      </div>

                      <div className="mech-form-group">
                        <label className="mech-form-label">Mobile Workshop Vehicle Model</label>
                        <input
                          type="text"
                          className="mech-form-input"
                          value={profileForm.vehicleModel}
                          onChange={(e) => setProfileForm({ ...profileForm, vehicleModel: e.target.value })}
                          placeholder={isUS ? "e.g. Ford Transit 250 Mobile Workshop" : "e.g. Suzuki Bolan Mobile Workshop"}
                          maxLength={100}
                        />
                      </div>
                    </div>

                    {/* Services this mechanic offers (tap to add / remove) */}
                    <div className="mech-form-group">
                      <label className="mech-form-label">Services You Offer</label>
                      <div className="mech-specialties-wrap">
                        {allServices.map((service) => {
                          const isOn = profileForm.services.includes(service.slug);
                          return (
                            <button
                              key={service.slug}
                              type="button"
                              className="mech-specialty-chip"
                              onClick={() => toggleService(service.slug)}
                              style={{ cursor: 'pointer', opacity: isOn ? 1 : 0.45 }}
                            >
                              {isOn ? <CheckCircle2 size={13} color="#38BDF8" /> : <Plus size={13} color="#94A3B8" />}
                              <span>{service.name}</span>
                            </button>
                          );
                        })}
                      </div>
                      <span className="mech-input-hint">Tap to add or remove. This helps match you with the right requests.</span>
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 16 }}>
                      <button
                        type="submit"
                        className="mech-primary-orange-action-btn"
                        style={{ maxWidth: 220 }}
                        disabled={profileSaving}
                      >
                        <Check size={16} />
                        {profileSaving ? 'Saving…' : 'Save Profile Changes'}
                      </button>
                    </div>
                  </form>
                </div>
              </div>
            </section>
          )}

        </main>
      </div>

      {/* ─────────────────────────────────────────────────────────────
          CALL & CHAT COMMUNICATION MODALS (SAME AS DASHBOARD)
          ───────────────────────────────────────────────────────────── */}
      {/* Screen 1: Incoming Call Notification */}
      <IncomingCallDialog
        incomingCall={incomingCall}
        onAccept={() => {
          setCommModal(null);
          acceptCall();
        }}
        onDecline={() => rejectCall('declined')}
      />

      {/* Screen 1: Call with Customer Modal */}
      <AnimatePresence>
        {(callStatus === 'calling' || callStatus === 'connected' || callStatus === 'ended') && (
          <motion.div
            className="gh-comm-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={endCall}
          >
            <motion.div
              className="gh-call-card"
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="gh-call-topbar">
                <div className="gh-call-secure-pill">
                  <ShieldCheck size={13} />
                  <span>Wingman Encrypted VoIP</span>
                </div>
                <button type="button" className="gh-call-close-x" onClick={endCall}>
                  <X size={18} />
                </button>
              </div>

              <div className="gh-call-avatar-stage">
                <div className="gh-call-ripple-ring gh-call-ripple-1" />
                <div className="gh-call-ripple-ring gh-call-ripple-2" />
                <div className="gh-call-ripple-ring gh-call-ripple-3" />
                <div className="gh-call-avatar-frame">
                  {(activeCallMeta?.avatar || activeFlowJob?.customerAvatar || activeFlowJob?.raw?.customer?.avatar_url) ? (
                    <img
                      src={activeCallMeta?.avatar || activeFlowJob?.customerAvatar || activeFlowJob?.raw?.customer?.avatar_url}
                      alt={activeCallMeta?.name || activeFlowJob?.customerName || activeJob?.customerName || 'Customer'}
                      className="gh-call-avatar-img"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="gh-call-avatar-img dashboard-avatar-initials" style={{ width: '100%', height: '100%', fontSize: '28px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      {mechanicInitials}
                    </div>
                  )}
                </div>
              </div>

              <div className="gh-call-info-wrap">
                <h3 className="gh-call-name">
                  {activeCallMeta?.name || activeFlowJob?.customerName || activeJob?.customerName || (isUS ? 'David Miller' : 'Ali Khan')}
                </h3>
                <div className="gh-call-role-badge">
                  <span>
                    {callStatus === 'calling'
                      ? 'Calling customer via HD Voice...'
                      : callStatus === 'ended'
                      ? (callError || 'Call ended')
                      : `Customer • ${activeFlowJob?.vehicle || activeJob?.vehicle || (isUS ? 'Ford F-150 (Silver)' : 'Honda Civic (Black)')}`}
                  </span>
                </div>
                <div className="gh-call-timer-badge">
                  <span className={`gh-call-live-dot ${callStatus === 'ended' ? 'is-ended' : ''}`} style={callStatus === 'ended' ? { background: '#ef4444', boxShadow: '0 0 8px #ef4444' } : {}} />
                  <span>
                    {callStatus === 'calling'
                      ? 'Ringing...'
                      : callStatus === 'ended'
                      ? 'Ended'
                      : `${String(Math.floor(rtcCallDuration / 60)).padStart(2, '0')}:${String(rtcCallDuration % 60).padStart(2, '0')}`}
                  </span>
                </div>
              </div>

              <div className="gh-call-waveform-box">
                {callStatus === 'connected' ? (
                  <>
                    <div className="gh-call-equalizer-bars">
                      <span className="gh-call-eq-bar" />
                      <span className="gh-call-eq-bar" />
                      <span className="gh-call-eq-bar" />
                      <span className="gh-call-eq-bar" />
                      <span className="gh-call-eq-bar" />
                      <span className="gh-call-eq-bar" />
                      <span className="gh-call-eq-bar" />
                    </div>
                    <span className="gh-call-eq-status">Duplex Audio Active • HD Voice</span>
                  </>
                ) : callStatus === 'calling' ? (
                  <span className="gh-call-eq-status" style={{ color: 'rgba(255,255,255,0.7)' }}>
                    Connecting encrypted peer-to-peer audio...
                  </span>
                ) : (
                  <span className="gh-call-eq-status" style={{ color: '#f87171' }}>
                    {callError || 'Call ended'}
                  </span>
                )}
              </div>

              <div className="gh-call-v-chip">
                <Truck size={14} />
                <span>{activeFlowJob?.vehicle || activeJob?.vehicle || 'Customer Vehicle'} • {activeFlowJob?.location || activeJob?.location || (isUS ? 'Houston, TX' : 'Lahore')}</span>
              </div>

              {(activeFlowJob?.phone || activeCallMeta?.phone) && (
                <div style={{ margin: '0 0 16px 0', textAlign: 'center' }}>
                  <button
                    type="button"
                    onClick={() => {
                      endCall();
                      window.location.href = `tel:${(activeFlowJob?.phone || activeCallMeta?.phone).replace(/\s/g, '')}`;
                    }}
                    style={{
                      background: 'rgba(255, 255, 255, 0.08)',
                      border: '1px solid rgba(255, 255, 255, 0.18)',
                      color: '#38bdf8',
                      fontSize: '11.5px',
                      fontWeight: 600,
                      borderRadius: '16px',
                      padding: '4px 12px',
                      cursor: 'pointer',
                    }}
                  >
                    Switch to Cellular Phone Call
                  </button>
                </div>
              )}

              <div className="gh-call-controls-row">
                <button
                  type="button"
                  className={`gh-call-ctrl-btn ${isCallMuted ? 'is-active-ctrl' : ''}`}
                  onClick={toggleMute}
                  disabled={callStatus !== 'connected'}
                >
                  {isCallMuted ? <MicOff size={20} /> : <Mic size={20} />}
                  <span>{isCallMuted ? 'Unmute' : 'Mute'}</span>
                </button>

                <button
                  type="button"
                  className={`gh-call-ctrl-btn ${isSpeakerOn ? 'is-active-ctrl' : ''}`}
                  onClick={toggleSpeaker}
                  disabled={callStatus !== 'connected'}
                >
                  <Volume2 size={20} />
                  <span>{isSpeakerOn ? 'Speaker' : 'Earpiece'}</span>
                </button>

                <button
                  type="button"
                  className="gh-call-hangup-btn"
                  onClick={endCall}
                >
                  <PhoneOff size={20} />
                  <span>End Call</span>
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Screen 2: Chat Slide-Out Drawer (Identical to Dashboard) */}
      <AnimatePresence>
        {commModal === 'chat' && (
          <motion.div
            className="gh-chat-drawer-backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            onClick={() => setCommModal(null)}
          >
            <motion.div
              className="gh-chat-drawer"
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 260 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="gh-chat-drawer-header">
                <div className="gh-chat-drawer-toprow">
                  <div className="gh-chat-drawer-badge">
                    <span className="gh-chat-radar-ping" />
                    <span>LIVE DISPATCH CHANNEL</span>
                  </div>

                  <div className="gh-chat-drawer-actions">
                    <button
                      type="button"
                      className="gh-chat-action-call"
                      onClick={handleStartVoipCall}
                      title="Start VoIP Audio Call"
                    >
                      <Phone size={15} />
                      <span>Voice Call</span>
                    </button>
                    <button
                      type="button"
                      className="gh-chat-drawer-close"
                      onClick={() => setCommModal(null)}
                      title="Close Chat"
                    >
                      <X size={18} />
                    </button>
                  </div>
                </div>

                <div className="gh-chat-drawer-profile">
                  <div className="gh-chat-drawer-avatar-wrap">
                    {user?.avatar_url ? (
                      <img
                        src={user.avatar_url}
                        alt={mechanicName}
                        className="gh-chat-drawer-avatar"
                        referrerPolicy="no-referrer"
                      />
                    ) : (activeFlowJob?.customerAvatar || activeFlowJob?.raw?.customer?.avatar_url) ? (
                      <img
                        src={activeFlowJob.customerAvatar || activeFlowJob.raw.customer.avatar_url}
                        alt={activeFlowJob.customerName || 'Customer'}
                        className="gh-chat-drawer-avatar"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="gh-chat-drawer-avatar dashboard-avatar-initials">
                        {mechanicInitials}
                      </div>
                    )}
                    <span className="gh-chat-drawer-status-dot" />
                  </div>
                  <div className="gh-chat-drawer-provider-info">
                    <div className="gh-chat-drawer-name-line">
                      <h3>{activeFlowJob?.customerName || activeJob?.customerName || (isUS ? 'David Miller' : 'Ali Khan')}</h3>
                      <CheckCircle2 size={16} className="gh-chat-verified" />
                    </div>
                    <p className="gh-chat-drawer-sub">
                      <span>{activeFlowJob?.vehicle || activeJob?.vehicle || (isUS ? 'Ford F-150 (Silver)' : 'Honda Civic (Black)')}</span>
                      <span className="gh-chat-sep">•</span>
                      <span className="gh-chat-eta-highlight">
                        {activeFlowJob?.phone || activeJob?.phone || (isUS ? '(555) 234-5678' : '+92 321 0000000')}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="gh-chat-ticket-bar">
                  <div className="gh-chat-ticket-item">
                    <span className="gh-chat-ticket-k">Job Ticket:</span>
                    <strong>#{activeFlowJob?.id || activeJob?.id || 'RQ3920'}</strong>
                  </div>
                  <div className="gh-chat-ticket-item">
                    <span className="gh-chat-ticket-k">Service:</span>
                    <strong>{activeFlowJob?.service || activeJob?.service || 'Roadside Repair'}</strong>
                  </div>
                  <div className="gh-chat-ticket-item">
                    <span className="gh-chat-ticket-k">Payout:</span>
                    <strong>{activeFlowJob?.price || activeJob?.price || (isUS ? '$85' : 'PKR 2,800')}</strong>
                  </div>
                </div>
              </div>

              <div className="gh-chat-quick-chips">
                <button
                  type="button"
                  className="gh-chat-chip"
                  disabled={chatStatus === 'closed' || (chatStatus === 'unavailable' && !isJobAccepted)}
                  onClick={() => sendChatMessage("I'm approaching your location now. Keep hazard lights blinking.")}
                >
                  📍 Approaching Now
                </button>
                <button
                  type="button"
                  className="gh-chat-chip"
                  disabled={chatStatus === 'closed' || (chatStatus === 'unavailable' && !isJobAccepted)}
                  onClick={() => sendChatMessage("Arrived at the spot! Are you near the vehicle?")}
                >
                  🚗 Arrived at Spot
                </button>
                <button
                  type="button"
                  className="gh-chat-chip"
                  disabled={chatStatus === 'closed' || (chatStatus === 'unavailable' && !isJobAccepted)}
                  onClick={() => sendChatMessage("Inspection complete. Commencing repair.")}
                >
                  🔧 Starting Repair
                </button>
              </div>

              <div className="gh-chat-drawer-messages">
                <div className="gh-chat-date-divider">
                  <span>PRIVATE CHAT • TODAY</span>
                </div>

                {chatHasMore && (
                  <div style={{ textAlign: 'center', margin: '4px 0 12px' }}>
                    <button
                      type="button"
                      className="gh-chat-chip"
                      onClick={loadOlderChat}
                      style={{ fontSize: '11px', padding: '4px 12px' }}
                    >
                      Load earlier messages
                    </button>
                  </div>
                )}

                {(chatStatus === 'unavailable' || chatStatus === 'loading') && !isJobAccepted ? (
                  <div style={{ textAlign: 'center', padding: '36px 16px', color: 'rgba(255, 255, 255, 0.65)', fontSize: '13.5px', lineHeight: 1.5 }}>
                    Chat opens once this job is accepted
                  </div>
                ) : liveChatMessages.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '36px 16px', color: 'rgba(255, 255, 255, 0.45)', fontSize: '13px' }}>
                    No messages yet. Send a transmission to the customer.
                  </div>
                ) : (
                  liveChatMessages.map((msg) => {
                    const isMine = (msg.sender_id && currentChatUser?.id)
                      ? Number(msg.sender_id) === Number(currentChatUser.id)
                      : msg.sender === 'mechanic';
                    const isPending = msg.status === 'pending';
                    const isFailed = msg.status === 'failed';
                    const isRead = Boolean(msg.id && otherReadUpTo && Number(msg.id) <= Number(otherReadUpTo));
                    const timeStr = msg.created_at
                      ? new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                      : msg.time || '';
                    const voiceData = parseMsgContent(msg.text);

                    return (
                      <div
                        key={msg.id || msg.client_id}
                        className={`gh-msg-bubble-wrap ${isMine ? 'is-user' : 'is-mechanic'}`}
                      >
                        {!isMine && (
                          <div className="gh-msg-sender-pic" title={activeFlowJob?.customerName || 'Customer'}>
                            {(activeFlowJob?.customerAvatar || activeFlowJob?.raw?.customer?.avatar_url) ? (
                              <img
                                src={activeFlowJob?.customerAvatar || activeFlowJob?.raw?.customer?.avatar_url}
                                alt={activeFlowJob?.customerName || 'Customer'}
                                referrerPolicy="no-referrer"
                              />
                            ) : (
                              <div className="dashboard-avatar-initials" style={{ width: '100%', height: '100%', fontSize: '11px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                {(activeFlowJob?.customerName || (isUS ? 'David Miller' : 'Ali Khan'))
                                  .split(' ')
                                  .filter(Boolean)
                                  .map((p) => p[0])
                                  .join('')}
                              </div>
                            )}
                          </div>
                        )}
                        {isMine && (
                          <div className="gh-msg-sender-pic" title={mechanicName}>
                            {user?.avatar_url ? (
                              <img src={user.avatar_url} alt={mechanicName} referrerPolicy="no-referrer" />
                            ) : (
                              <div className="dashboard-avatar-initials" style={{ width: '100%', height: '100%', fontSize: '11px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                {mechanicInitials}
                              </div>
                            )}
                          </div>
                        )}
                        <div className="gh-msg-box">
                          {voiceData ? (
                            <VoicePlayer
                              audioUrl={voiceData.audioUrl}
                              duration={voiceData.duration}
                              isMine={isMine}
                            />
                          ) : (
                            <div className="gh-msg-text">{msg.text}</div>
                          )}
                          <div className="gh-msg-stamp">
                            <span>{timeStr}</span>
                            {isMine && (
                              <>
                                {isPending && (
                                  <span style={{ fontSize: '10px', color: 'rgba(255,255,255,0.6)', marginLeft: '4px' }}>
                                    Sending...
                                  </span>
                                )}
                                {isFailed && (
                                  <button
                                    type="button"
                                    onClick={() => retryChatMessage(msg.client_id)}
                                    style={{
                                      background: 'none',
                                      border: 'none',
                                      color: '#f87171',
                                      fontSize: '11px',
                                      cursor: 'pointer',
                                      marginLeft: '6px',
                                      textDecoration: 'underline',
                                    }}
                                  >
                                    Retry
                                  </button>
                                )}
                                {!isPending && !isFailed && (
                                  isRead ? (
                                    <CheckCheck size={13} className="gh-msg-checks" style={{ color: '#38bdf8' }} title="Seen" />
                                  ) : (
                                    <Check size={13} className="gh-msg-checks" title="Sent" />
                                  )
                                )}
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}

                {otherTyping && (
                  <div className="gh-msg-bubble-wrap is-mechanic">
                    <div className="gh-msg-sender-pic">
                      {(activeFlowJob?.customerAvatar || activeFlowJob?.raw?.customer?.avatar_url) ? (
                        <img
                          src={activeFlowJob?.customerAvatar || activeFlowJob?.raw?.customer?.avatar_url}
                          alt="Customer typing..."
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="dashboard-avatar-initials" style={{ width: '100%', height: '100%', fontSize: '11px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          {(activeFlowJob?.customerName || (isUS ? 'David Miller' : 'Ali Khan'))
                            .split(' ')
                            .filter(Boolean)
                            .map((p) => p[0])
                            .join('')}
                        </div>
                      )}
                    </div>
                    <div className="gh-msg-box" style={{ padding: '8px 14px' }}>
                      <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                        <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: '#38bdf8', animation: 'pulse 1s infinite' }} />
                        <span style={{ fontSize: '12px', color: 'rgba(255,255,255,0.75)' }}>Customer is typing...</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <form className="gh-chat-drawer-footer" onSubmit={handleSendMessage}>
                {isVoiceRecording ? (
                  <div className="wm-voice-record-bar">
                    <div className="wm-record-status">
                      <span className="wm-record-dot" />
                      <span className="wm-record-timer">
                        {Math.floor(voiceDuration / 60)}:{voiceDuration % 60 < 10 ? '0' : ''}{voiceDuration % 60}
                      </span>
                    </div>
                    <div className="wm-record-waves">
                      <span className="wm-record-wave-bar" style={{ animationDelay: '0.1s' }} />
                      <span className="wm-record-wave-bar" style={{ animationDelay: '0.3s' }} />
                      <span className="wm-record-wave-bar" style={{ animationDelay: '0.5s' }} />
                      <span className="wm-record-wave-bar" style={{ animationDelay: '0.2s' }} />
                      <span className="wm-record-wave-bar" style={{ animationDelay: '0.4s' }} />
                    </div>
                    <div className="wm-record-actions">
                      <button
                        type="button"
                        className="wm-record-cancel-btn"
                        onClick={cancelVoiceRecording}
                        title="Cancel recording"
                      >
                        <Trash2 size={16} />
                      </button>
                      <button
                        type="button"
                        className="wm-record-send-btn"
                        onClick={handleSendVoiceMessage}
                        title="Send voice message"
                      >
                        <Send size={15} />
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="gh-chat-input-wrapper">
                    <input
                      type="text"
                      className="gh-chat-real-input"
                      placeholder={
                        chatStatus === 'closed'
                          ? "This job has ended"
                          : (!isJobAccepted && chatStatus !== 'open')
                            ? "Chat opens once this job is active"
                            : `Message ${activeFlowJob?.customerName || activeJob?.customerName || 'customer'} directly...`
                      }
                      value={chatInput}
                      disabled={chatStatus === 'closed' || (!isJobAccepted && chatStatus !== 'open')}
                      onChange={(e) => {
                        setChatInput(e.target.value);
                        notifyChatTyping();
                      }}
                      autoFocus
                    />
                    <button
                      type="button"
                      className="gh-chat-mic-btn"
                      onClick={startVoiceRecording}
                      title="Record voice message"
                      disabled={chatStatus === 'closed' || (!isJobAccepted && chatStatus !== 'open')}
                    >
                      <Mic size={17} />
                    </button>
                    <button
                      type="submit"
                      className={`gh-chat-submit-btn ${chatInput.trim() && chatStatus !== 'closed' ? 'is-ready' : ''}`}
                      disabled={!chatInput.trim() || chatStatus === 'closed' || (!isJobAccepted && chatStatus !== 'open')}
                      title="Send message"
                    >
                      <Send size={16} />
                    </button>
                  </div>
                )}
                {voiceRecordError && (
                  <p style={{ color: '#ef4444', fontSize: '12px', margin: '6px 0 0', textAlign: 'center' }}>
                    {voiceRecordError}
                  </p>
                )}
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ─────────────────────────────────────────────────────────────
          REQUEST DETAILS & SUBMIT OFFER (DESKTOP DARK THEME DRAWER/VIEW)
          ───────────────────────────────────────────────────────────── */}
      {viewingRequest && (
        <div className="mech-dark-page-overlay" onClick={() => setViewingRequest(null)}>
          <div className="mech-dark-detail-panel" onClick={(e) => e.stopPropagation()}>
            {/* Top Navigation Header: Back Arrow + Title + Close */}
            <div className="mech-dark-panel-topbar">
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, flex: 1, minWidth: 0 }}>
                <button
                  type="button"
                  className="mech-dark-back-btn"
                  onClick={() => setViewingRequest(null)}
                  title="Go back to queue"
                >
                  <ArrowLeft size={20} />
                </button>
                <div style={{ minWidth: 0 }}>
                  <h2 className="mech-dark-panel-title">
                    {viewingRequest.service}
                  </h2>
                  <span className="mech-dark-panel-subtitle">
                    {viewingRequest.timeAgo} • {viewingRequest.fullAddress || viewingRequest.location}
                  </span>
                </div>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span className={`mech-request-type-badge ${viewingRequest.type}`}>
                  {viewingRequest.type === 'emergency' ? (
                    <>
                      <span className="mech-pulse-dot red" />
                      Emergency
                    </>
                  ) : (
                    <>
                      <span className="mech-pulse-dot blue" />
                      Standard
                    </>
                  )}
                </span>
                <button
                  type="button"
                  className="mech-dark-close-btn"
                  onClick={() => setViewingRequest(null)}
                  title="Close"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            <div className="mech-dark-panel-body">
              {/* Left Column: Vehicle Specs, Problem Photo, Map Preview */}
              <div className="mech-dark-panel-col-left">
                {/* Emergency Urgent Alert Card (if emergency request) */}
                {viewingRequest.type === 'emergency' && (
                  <div className="mech-dark-emergency-banner">
                    <div className="mech-dark-emergency-banner-top">
                      <div className="mech-dark-emergency-icon-ring">
                        <AlertTriangle size={20} color="#EF4444" />
                      </div>
                      <div>
                        <h4 className="mech-dark-emergency-banner-title">
                          Immediate Roadside Distress Signal
                        </h4>
                        <span className="mech-dark-emergency-badge-tag">
                          URGENT REQUEST
                        </span>
                      </div>
                    </div>
                    <p className="mech-dark-emergency-reason">
                      <strong>Distress Note:</strong> {viewingRequest.notes || 'The customer marked this request as urgent.'}
                    </p>
                    <div className="mech-dark-emergency-contact-pill">
                      <span>Customer: <strong>{viewingRequest.customer}</strong></span>
                    </div>
                  </div>
                )}

                {/* Vehicle Info Card */}
                <div className="mech-dark-card">
                  <div className="mech-dark-card-header">
                    <span className="mech-dark-card-title">Vehicle Specifications</span>
                  </div>
                  <div className="mech-dark-spec-grid">
                    {[
                      ['Vehicle Type', prettyValue(viewingRequest.vehicleInfo?.vehicle_type || '—')],
                      ['Make', viewingRequest.vehicleInfo?.make || '—'],
                      ['Model', viewingRequest.vehicleInfo?.model || '—'],
                      ['Year', viewingRequest.vehicleInfo?.year || '—'],
                      ['Color', viewingRequest.vehicleInfo?.color || '—'],
                      ['Plate', viewingRequest.vehicleInfo?.plate_number || '—'],
                    ].map(([label, value]) => (
                      <div key={label} className="mech-dark-spec-item">
                        <span className="mech-dark-spec-label">{label}</span>
                        <span className="mech-dark-spec-value">{value}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Problem details from the customer */}
                <div className="mech-dark-card">
                  <div className="mech-dark-card-header">
                    <span className="mech-dark-card-title">Problem Details</span>
                  </div>
                  {Object.keys(viewingRequest.serviceInfo || {}).length > 0 && (
                    <div className="mech-dark-spec-grid">
                      {Object.entries(viewingRequest.serviceInfo).map(([key, value]) => (
                        <div key={key} className="mech-dark-spec-item">
                          <span className="mech-dark-spec-label">{prettyKey(key)}</span>
                          <span className="mech-dark-spec-value">{prettyValue(value)}</span>
                        </div>
                      ))}
                    </div>
                  )}
                  <p style={{ color: '#CBD5E1', fontSize: 13.5, margin: '10px 0 0' }}>
                    {viewingRequest.notes
                      ? <><strong>Customer note:</strong> {viewingRequest.notes}</>
                      : Object.keys(viewingRequest.serviceInfo || {}).length === 0 && 'The customer added no extra details.'}
                  </p>
                </div>

                <JobPhotos key={viewingRequest.id} code={viewingRequest.id} />

                {/* Map Preview Card */}
                <div className="mech-dark-card mech-dark-map-card">
                  {viewingRequest.latitude && viewingRequest.longitude ? (
                    <MapView
                      center={{ lat: Number(viewingRequest.latitude), lng: Number(viewingRequest.longitude) }}
                      zoom={14}
                      height={200}
                      markers={[
                        {
                          lat: Number(viewingRequest.latitude),
                          lng: Number(viewingRequest.longitude),
                          color: viewingRequest.type === 'emergency' ? '#EF4444' : '#0284C7',
                          label: viewingRequest.customer || 'Customer',
                        },
                        ...(myPosition ? [{ lat: myPosition.lat, lng: myPosition.lng, color: '#10B981', label: 'You' }] : []),
                      ]}
                    />
                  ) : (
                    <div className="mech-dark-map-graphic" style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <span style={{ color: '#94A3B8', fontSize: 13 }}>The customer didn't share GPS — use the address below.</span>
                    </div>
                  )}
                  <div className="mech-dark-map-footer">
                    <MapPin size={14} color={viewingRequest.type === 'emergency' ? '#EF4444' : '#38BDF8'} />
                    <span>{viewingRequest.fullAddress || viewingRequest.location}</span>
                    {viewingRequest.latitude && viewingRequest.longitude && (
                      <a
                        href={`https://www.google.com/maps?q=${viewingRequest.latitude},${viewingRequest.longitude}`}
                        target="_blank"
                        rel="noreferrer"
                        style={{ marginLeft: 'auto', color: '#38BDF8', fontSize: 12.5 }}
                      >
                        Open in Maps
                      </a>
                    )}
                  </div>
                </div>
              </div>

              {/* Right Column: Pricing, ETA, Message & Actions */}
              <div className="mech-dark-panel-col-right">
                {viewingRequest.type === 'emergency' ? (
                  /* Emergency Quick Action Console with Decline & Immediate Accept */
                  <div className="mech-dark-card mech-dark-offer-form-card emergency-border">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <AlertTriangle size={20} color="#EF4444" />
                      <h3 className="mech-dark-form-heading" style={{ color: '#F87171' }}>
                        Emergency Dispatch Console
                      </h3>
                    </div>

                    <div className="mech-dark-emergency-rate-box">
                      <span className="mech-dark-field-label">Pre-Authorized Emergency Payout</span>
                      <div className="mech-dark-emergency-rate-val">
                        {formatPrice(selectedOfferPrice)}
                      </div>
                      <span style={{ fontSize: 11.5, color: '#94A3B8' }}>
                        Your offer price • 5% platform fee applies
                      </span>
                    </div>

                    {/* Quick Response ETA */}
                    <div className="mech-dark-form-group">
                      <label className="mech-dark-field-label">Rapid Response ETA</label>
                      <div className="mech-dark-input-wrap">
                        <Clock size={16} color="#EF4444" className="mech-dark-input-icon" />
                        <input
                          type="number"
                          value={offerEta}
                          onChange={(e) => setOfferEta(e.target.value)}
                          placeholder="e.g. 8 minutes"
                          className="mech-dark-input with-icon emergency-focus"
                        />
                      </div>
                    </div>

                    {/* Dispatch Note */}
                    <div className="mech-dark-form-group">
                      <label className="mech-dark-field-label">Priority Dispatch Broadcast Note</label>
                      <textarea
                        rows={3}
                        value={offerMessage}
                        onChange={(e) => setOfferMessage(e.target.value)}
                        placeholder="Urgent assistance vehicle en route with required equipment."
                        className="mech-dark-textarea emergency-focus"
                      />
                    </div>
                    {viewingRequest.myOffer && (
                      <p style={{ color: '#F59E0B', fontSize: 13, margin: '0 0 8px' }}>
                        You already offered {formatPrice(Number(viewingRequest.myOffer.price))}. Withdraw it from the queue to send a new one.
                      </p>
                    )}
                    {/* Submit Offer Button */}
                    {offerError && (
                      <p style={{ color: '#EF4444', fontSize: 13, margin: '0 0 8px' }}>{offerError}</p>
                    )}
                    {/* Dual Action Buttons: Decline Call & Accept Emergency */}
                    <div className="mech-dark-emergency-action-row">
                      <button
                        type="button"
                        className="mech-dark-decline-action-btn"
                        onClick={() => handleDeclineRequest(viewingRequest.id)}
                      >
                        Decline
                      </button>
                      <button
                        type="button"
                        className="mech-dark-accept-emergency-btn"
                        onClick={handleSubmitOffer}
                        disabled={offerBusy || Boolean(viewingRequest.myOffer)}
                      >
                        <Zap size={16} />
                        <span>{offerBusy ? 'Sending…' : 'Send Offer'}</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  /* Standard Request Custom Bid Form */
                  <div className="mech-dark-card mech-dark-offer-form-card">
                    <h3 className="mech-dark-form-heading">Submit Your Dispatch Offer</h3>

                    {/* Price Section */}
                    <div className="mech-dark-form-group">
                      <label className="mech-dark-field-label">Your price</label>
                      <div className="mech-dark-price-pills">
                        {(viewingRequest.recommendedPrices || (isUS ? [65, 85, 110] : [2800, 3000, 3500])).map((priceVal) => (
                          <button
                            key={priceVal}
                            type="button"
                            className={`mech-dark-price-pill ${selectedOfferPrice === priceVal && !customPriceInput ? 'is-selected' : ''}`}
                            onClick={() => {
                              setSelectedOfferPrice(priceVal);
                              setCustomPriceInput('');
                            }}
                          >
                            {formatPrice(priceVal)}
                          </button>
                        ))}
                      </div>

                      <div className="mech-dark-custom-price-wrap">
                        <span className="mech-dark-currency-tag">{currencySymbol}</span>
                        <input
                          type="number"
                          placeholder={isUS ? "Or custom amount (e.g. 75)" : "Or custom amount (e.g. 3200)"}
                          value={customPriceInput}
                          onChange={(e) => {
                            setCustomPriceInput(e.target.value);
                            if (e.target.value) {
                              setSelectedOfferPrice(parseInt(e.target.value) || 0);
                            }
                          }}
                          className="mech-dark-input with-prefix"
                        />
                      </div>
                    </div>

                    {/* ETA Section */}
                    <div className="mech-dark-form-group">
                      <label className="mech-dark-field-label">ETA (Estimated Time of Arrival)</label>
                      <div className="mech-dark-input-wrap">
                        <Clock size={16} color="#94A3B8" className="mech-dark-input-icon" />
                        <input
                          type="number"
                          value={offerEta}
                          onChange={(e) => setOfferEta(e.target.value)}
                          placeholder="e.g. 10 minutes"
                          className="mech-dark-input with-icon"
                        />
                      </div>
                    </div>

                    {/* Message Section */}
                    <div className="mech-dark-form-group">
                      <label className="mech-dark-field-label">Message (optional)</label>
                      <textarea
                        rows={3}
                        value={offerMessage}
                        onChange={(e) => setOfferMessage(e.target.value)}
                        placeholder="On my way with jumper cables & diagnostic equipment"
                        className="mech-dark-textarea"
                      />
                    </div>

                    {viewingRequest.myOffer && (
                      <p style={{ color: '#F59E0B', fontSize: 13, margin: '0 0 8px' }}>
                        You already offered {formatPrice(Number(viewingRequest.myOffer.price))}. Withdraw it from the queue to send a new one.
                      </p>
                    )}
                    {/* Submit Offer Button */}
                    {offerError && (
                      <p style={{ color: '#EF4444', fontSize: 13, margin: '0 0 8px' }}>{offerError}</p>
                    )}
                    <button
                      type="button"
                      className="mech-dark-primary-submit-btn"
                      onClick={handleSubmitOffer}
                      disabled={offerBusy || Boolean(viewingRequest.myOffer)}
                    >
                      {offerBusy ? 'Sending…' : 'Submit Offer'}
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ─────────────────────────────────────────────────────────────
          POST-SUBMIT DISPATCH WORKFLOW (DESKTOP DARK THEME CONSOLE)
          Screen 1: Heading to customer / En route -> Arrived
          Screen 2: In progress / Ali Khan Honda Civic / Mark Complete
          Screen 3: Job Completed! / Earnings Receipt / Back to Dashboard
          ───────────────────────────────────────────────────────────── */}
      {activeFlowJob && (
        <div className="mech-dark-page-overlay">
          <div className="mech-dark-workflow-panel">

            {/* SCREEN 1: HEADING TO CUSTOMER / EN ROUTE */}
            {flowStep === 'en_route' && (
              <div className="mech-dark-flow-container">
                {/* Header bar */}
                <div className="mech-dark-flow-header">
                  <div>
                    {activeFlowJob.isEmergency ? (
                      <span className="mech-dark-flow-badge-step emergency">
                        <span className="mech-pulse-dot red" /> EMERGENCY DISPATCH • STEP 1 OF 3
                      </span>
                    ) : (
                      <span className="mech-dark-flow-badge-step">
                        <span className="mech-pulse-dot blue" /> Dispatch Step 1 of 3
                      </span>
                    )}
                    <h2 className="mech-dark-flow-title">
                      {activeFlowJob.isEmergency ? 'Urgent Distress Response: Heading to Driver' : 'Heading to customer'}
                    </h2>
                    <span className="mech-dark-flow-sub">
                      {activeFlowJob.isEmergency
                        ? `Emergency call accepted (${activeFlowJob.service}). Proceed to site immediately.`
                        : 'Customer has accepted your offer. Head to location.'}
                    </span>
                  </div>
                  <div className={`mech-dark-eta-badge ${activeFlowJob.isEmergency ? 'emergency-eta' : ''}`}>
                    <Clock size={18} color={activeFlowJob.isEmergency ? '#EF4444' : '#0284C7'} />
                    <span>{activeFlowJob.etaMinutes || 8} min</span>
                  </div>
                </div>

                {/* 2-Column Desktop Layout: Map on Left, Progress Tracker on Right */}
                <div className="mech-dark-flow-grid">
                  {/* Left: Vector Map */}
                  <div className="mech-dark-flow-map-card">
                    <div className="mech-dark-flow-map-box" style={{ padding: 0, overflow: 'hidden' }}>
                      {flowCenter ? (
                        <MapView center={flowCenter} zoom={14} markers={flowMarkers} height={280} />
                      ) : (
                        <p style={{ padding: 20, color: '#94A3B8', fontSize: 13 }}>
                          The customer didn't share GPS — use the address below.
                        </p>
                      )}
                    </div>
                    <div className="mech-dark-flow-location-bar">
                      <MapPin size={16} color="#38BDF8" />
                      <span>{activeFlowJob.location}</span>
                      {activeFlowJob.latitude != null && (
                        <a
                          href={`https://www.google.com/maps/dir/?api=1&destination=${activeFlowJob.latitude},${activeFlowJob.longitude}`}
                          target="_blank"
                          rel="noreferrer"
                          style={{ marginLeft: 'auto', color: '#38BDF8', fontSize: 12.5, whiteSpace: 'nowrap' }}
                        >
                          Open in Google Maps
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Right: Timeline Stepper & Action */}
                  <div className="mech-dark-flow-status-card">
                    <h3 className="mech-dark-stepper-title">Dispatch Progression</h3>

                    <div className="mech-dark-stepper-list">
                      {/* Step 1: En route (Completed/Active) */}
                      <div className="mech-dark-step-row is-active">
                        <div className="mech-dark-step-circle-check">
                          <Check size={14} strokeWidth={3} />
                        </div>
                        <div className="mech-dark-step-info">
                          <span className="mech-dark-step-name is-active">En route</span>
                          <span className="mech-dark-step-desc">Mechanic is driving towards customer location</span>
                        </div>
                      </div>

                      {/* Step 2: Arrived */}
                      <div className="mech-dark-step-row">
                        <div className="mech-dark-step-circle-pending" />
                        <div className="mech-dark-step-info">
                          <span className="mech-dark-step-name">Arrived</span>
                          <span className="mech-dark-step-desc">Parked at customer vehicle location</span>
                        </div>
                      </div>

                      {/* Step 3: In progress */}
                      <div className="mech-dark-step-row">
                        <div className="mech-dark-step-circle-pending" />
                        <div className="mech-dark-step-info">
                          <span className="mech-dark-step-name">In progress</span>
                          <span className="mech-dark-step-desc">Inspection and roadside repair under execution</span>
                        </div>
                      </div>

                      {/* Step 4: Completed */}
                      <div className="mech-dark-step-row">
                        <div className="mech-dark-step-circle-pending" />
                        <div className="mech-dark-step-info">
                          <span className="mech-dark-step-name">Completed</span>
                          <span className="mech-dark-step-desc">Job resolved & direct payout released</span>
                        </div>
                      </div>
                    </div>

                    {/* Call & Chat Quick Access Buttons */}
                    <div className="mech-dark-comm-row" style={{ marginTop: 16, marginBottom: 16 }}>
                      <button
                        type="button"
                        className="mech-dark-comm-btn"
                        onClick={handleStartVoipCall}
                      >
                        <Phone size={16} color="#0284C7" />
                        <span>Call Driver</span>
                      </button>
                      <button
                        type="button"
                        className="mech-dark-comm-btn"
                        onClick={() => setCommModal('chat')}
                      >
                        <MessageSquare size={16} color="#0284C7" />
                        <span>Chat Driver</span>
                        {chatUnreadCount > 0 && (
                          <span className="wm-chat-unread-badge">{chatUnreadCount}</span>
                        )}
                      </button>
                    </div>

                    {flowError && (
                      <p style={{ color: '#EF4444', fontSize: 13, margin: '0 0 8px' }}>{flowError}</p>
                    )}
                    <button
                      type="button"
                      className="mech-dark-primary-flow-btn"
                      onClick={handleAdvanceJob}
                      disabled={flowBusy}
                    >
                      {flowBusy ? 'Saving…' : ADVANCE_LABEL[activeFlowJob.status]}
                    </button>
                  </div>
                </div>

                <JobPhotos key={activeFlowJob.id} code={activeFlowJob.id} />
              </div>
            )}

            {/* SCREEN 2: IN PROGRESS / CALL & CHAT / MARK COMPLETE */}
            {flowStep === 'in_progress' && (
              <div className="mech-dark-flow-container">
                {/* Header bar */}
                <div className="mech-dark-flow-header">
                  <div>
                    <div className="mech-dark-inprogress-badge">
                      <span className="mech-pulse-dot blue" />
                      <span>{activeFlowJob.status === 'arrived' ? 'Arrived' : 'In progress'}</span>
                    </div>
                    <h2 className="mech-dark-flow-title" style={{ marginTop: 8 }}>
                      Repair & Service Underway
                    </h2>
                    <span className="mech-dark-flow-sub">
                      Service: {activeFlowJob.service} • Keep in contact with the driver
                    </span>
                  </div>
                </div>

                <div className="mech-dark-flow-grid">
                  {/* Left: Map Preview */}
                  <div className="mech-dark-flow-map-card">
                    <div className="mech-dark-flow-map-box" style={{ padding: 0, overflow: 'hidden' }}>
                      {flowCenter ? (
                        <MapView center={flowCenter} zoom={14} markers={flowMarkers} height={280} />
                      ) : (
                        <p style={{ padding: 20, color: '#94A3B8', fontSize: 13 }}>
                          The customer didn't share GPS — use the address below.
                        </p>
                      )}
                    </div>
                    <div className="mech-dark-flow-location-bar">
                      <MapPin size={16} color="#38BDF8" />
                      <span>{activeFlowJob.location}</span>
                      {activeFlowJob.latitude != null && (
                        <a
                          href={`https://www.google.com/maps/dir/?api=1&destination=${activeFlowJob.latitude},${activeFlowJob.longitude}`}
                          target="_blank"
                          rel="noreferrer"
                          style={{ marginLeft: 'auto', color: '#38BDF8', fontSize: 12.5, whiteSpace: 'nowrap' }}
                        >
                          Open in Google Maps
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Right: Customer Card & Mark Complete Action */}
                  <div className="mech-dark-flow-status-card">
                    {/* Customer Card (Ali Khan, Honda Civic, Agreed payout) */}
                    <div className="mech-dark-customer-box">
                      <div className="mech-dark-cust-header">
                        <div>
                          <h3 className="mech-dark-cust-name">{activeFlowJob.customerName || (isUS ? 'David Miller' : 'Ali Khan')}</h3>
                          <p className="mech-dark-cust-vehicle">{activeFlowJob.vehicle || (isUS ? 'Ford F-150 • Silver' : 'Honda Civic • Black')}</p>
                        </div>
                      </div>

                      <div className="mech-dark-cust-divider" />

                      <div className="mech-dark-payout-row">
                        <span className="mech-dark-payout-label">Agreed payout</span>
                        <span className="mech-dark-payout-amount">{activeFlowJob.price || (isUS ? '$85' : 'PKR 2,800')}</span>
                      </div>

                      {/* Call & Chat Buttons */}
                      <div className="mech-dark-comm-row">
                        <a
                          className="mech-dark-comm-btn"
                          href={activeFlowJob.phone ? `tel:${activeFlowJob.phone}` : undefined}
                          style={{ textDecoration: 'none' }}
                        >
                          <Phone size={16} color="#0284C7" />
                          <span>Call Driver</span>
                        </a>
                        <button
                          type="button"
                          className="mech-dark-comm-btn"
                          onClick={() => setCommModal('chat')}
                        >
                          <MessageSquare size={16} color="#0284C7" />
                          <span>Chat</span>
                          {chatUnreadCount > 0 && (
                            <span className="wm-chat-unread-badge">{chatUnreadCount}</span>
                          )}
                        </button>
                      </div>
                    </div>

                    {flowError && (
                      <p style={{ color: '#EF4444', fontSize: 13, margin: '0 0 8px' }}>{flowError}</p>
                    )}
                    <button
                      type="button"
                      className="mech-dark-primary-flow-btn"
                      onClick={handleAdvanceJob}
                      disabled={flowBusy}
                    >
                      {flowBusy ? 'Saving…' : ADVANCE_LABEL[activeFlowJob.status]}
                    </button>
                  </div>
                </div>

                <JobPhotos key={activeFlowJob.id} code={activeFlowJob.id} />
              </div>
            )}

            {/* SCREEN 3: JOB COMPLETED! / BREAKDOWN / BACK TO DASHBOARD */}
            {flowStep === 'completed' && (
              <div className="mech-dark-completed-view">
                <div className="mech-dark-success-ring">
                  <div className="mech-dark-success-inner">
                    <Check size={44} strokeWidth={3.5} color="#FFFFFF" />
                  </div>
                </div>

                <h2 className="mech-dark-completed-title">Job Completed!</h2>
                <p className="mech-dark-completed-subtitle">
                  Great job! Customer payment has been verified and deposited into your Wingman wallet.
                </p>

                {/* Receipt Card */}
                <div className="mech-dark-receipt-card">
                  <div className="mech-dark-receipt-row">
                    <span className="mech-dark-receipt-label">Service</span>
                    <span className="mech-dark-receipt-val bold">{activeFlowJob.service || 'Battery Jump'}</span>
                  </div>

                  <div className="mech-dark-receipt-row">
                    <span className="mech-dark-receipt-label">Payout</span>
                    <span className="mech-dark-receipt-val bold">{activeFlowJob.price || (isUS ? '$85' : 'PKR 2,800')}</span>
                  </div>

                  <div className="mech-dark-receipt-row">
                    <span className="mech-dark-receipt-label">Deposit (5%)</span>
                    <span className="mech-dark-receipt-val fee">- {formatPrice(activeFlowJob.depositFee || (isUS ? 4 : 140))}</span>
                  </div>

                  <div className="mech-dark-receipt-row total-row">
                    <span className="mech-dark-receipt-label earned-label">You earned</span>
                    <span className="mech-dark-receipt-val green-earned">
                      {formatPrice(activeFlowJob.netEarned || (isUS ? 81 : 2660))}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  className="mech-dark-primary-flow-btn"
                  onClick={handleFlowBackToDashboard}
                  style={{ maxWidth: 440 }}
                >
                  Back to Dashboard
                </button>
              </div>
            )}

          </div>
        </div>
      )}

      {/* Real-time Incoming Message Alert Toast */}
      {chatLastIncoming && commModal !== 'chat' && (
        <IncomingMessageToast
          message={chatLastIncoming}
          senderName={activeFlowJob?.customerName || (isUS ? 'David Miller' : 'Ali Khan')}
          senderRole="customer"
          senderAvatar={activeFlowJob?.customerAvatar || activeFlowJob?.raw?.customer?.avatar_url}
          onReply={() => {
            clearChatAlert();
            setCommModal('chat');
          }}
          onClose={clearChatAlert}
        />
      )}
    </div>
  );
}