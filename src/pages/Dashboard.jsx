import { useState, useEffect, useMemo, createElement, Fragment } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useLiveUpdates, usePollInterval } from '../hooks/useLiveUpdates';
import useCurrentUser, { logout } from '../hooks/useCurrentUser';
import useProfile from '../hooks/useProfile';
import { useRegion } from '../region/RegionContext';
import VehiclesCard from '../components/dashboard/VehiclesCard';
import useServices from '../hooks/useServices';
import { getServiceIcon } from '../utils/serviceIcons';
import { apiFetch } from '../api/client';
import RateJobPopup from '../components/dashboard/RateJobPopup';
import RequestPhotosCard from '../components/dashboard/RequestPhotosCard';
import MapView from '../components/shared/MapView';
import useMechanicTracking from '../hooks/useMechanicTracking';

import { useActiveRequest, useRequestHistory, useUserStats } from '../hooks/useRequests';
import { useJobChat } from '../chat/useJobChat';
import useWebRTCCall from '../chat/useWebRTCCall';
import IncomingCallDialog from '../chat/IncomingCallDialog';
import '../chat/IncomingCallDialog.css';
import IncomingMessageToast from '../chat/IncomingMessageToast';
import useVoiceRecorder from '../chat/useVoiceRecorder';
import VoicePlayer from '../chat/VoicePlayer';
import { formatPKR, formatDate, formatDateTime, STATUS_LABELS } from '../utils/format';
import {
  LayoutDashboard,
  ClipboardList,
  Car,
  User,
  Bell,
  HelpCircle,
  LogOut,
  Globe,
  ExternalLink,
  CheckCircle2,
  Phone,
  MessageSquare,
  Share2,
  MapPin,
  Clock,
  Disc,
  Truck,
  ChevronRight,
  ShieldCheck,
  Star,
  Send,
  X,
  Plus,
  Minus,
  Crosshair,
  Volume2,
  Mic,
  MicOff,
  PhoneOff,
  Check,
  CheckCheck,
  FileText,
  Headphones,
  Ban,
  Download,
  Sparkles,
  Shield,
  CreditCard,
  Mail,
  Edit3,
  ShieldAlert,
  PhoneCall,
  ArrowLeft,
  Trash2
} from 'lucide-react';
import './Dashboard.css';
import './GetHelp.css';

function parseMsgContent(text) {
  if (typeof text === 'string' && (text.includes('"voice"') || text.includes('"audioUrl"'))) {
    try {
      const p = JSON.parse(text);
      if (p && (p.type === 'voice' || p.audioUrl)) return p;
    } catch { }
  }
  return null;
}

const MECHANIC_FALLBACK_IMG =
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=200&q=80';

export default function Dashboard() {
  const navigate = useNavigate();
  const { isUS, link } = useRegion();

  const formatMoney = (amount) => {
    if (amount === null || amount === undefined) return '—';
    if (isUS) {
      return `$${Number(amount).toLocaleString('en-US')}`;
    }
    return formatPKR(amount);
  };

  // ── Real logged-in user ──
  const { user } = useCurrentUser({ requiredRole: 'customer' });

  const fullName = user?.full_name || '';
  const firstName = fullName.split(' ')[0] || 'there';
  const initials = fullName
    .split(' ')
    .filter(Boolean)
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  const memberSince = user?.created_at
    ? new Date(user.created_at).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
    : '—';

  // Active navigation tab
  const [activeTab, setActiveTab] = useState('overview');

  // Radar View toggle on My Requests
  const [radarViewOpen, setRadarViewOpen] = useState(false);

  const { profile, saving, saveProfile } = useProfile();
  const [saveResult, setSaveResult] = useState(null);

  // ── Services from the database (dashboard shows only the featured ones) ──
  const { services, loading: servicesLoading, error: servicesError } = useServices();
  const featuredServices = services.filter((service) => service.is_featured);


  // Live updates: refresh instantly when the mechanic changes the job step.
  // Polling stays as a backup: every 60 s while live, every 15 s if the live connection is down.
  const activePollMs = usePollInterval(60000, 15000);
  const { activeRequest, refresh: refreshActiveRequest } = useActiveRequest({ intervalMs: activePollMs });
  useLiveUpdates(['job:status'], refreshActiveRequest);
  const { stats } = useUserStats();
  const { requests: recentHistory } = useRequestHistory({ status: 'completed', limit: 3 });

  // My Requests tab: history filter ('' = all)
  const [historyFilter, setHistoryFilter] = useState('');
  const {
    requests: historyList,
    total: historyTotal,
    loading: historyLoading,
  } = useRequestHistory({ status: 'completed', service: historyFilter });

  const HISTORY_FILTERS = [
    { label: 'All Records', slug: '' },
    { label: 'Towing', slug: 'towing' },
    { label: 'Battery', slug: 'battery_jumpstart' },
    { label: 'Tire', slug: 'flat_tire' },
  ];

  const activeMechanic = activeRequest?.mechanic || null;
  // ── Live tracking (only while the mechanic is assigned / on the way) ──
  const isTracking = Boolean(activeRequest && ['accepted', 'en_route'].includes(activeRequest.status));
  const { tracking: liveTracking, isStale: trackingStale } = useMechanicTracking(
    activeRequest?.request_code,
    { enabled: isTracking }
  );
  const customerPos =
    activeRequest?.latitude != null && activeRequest?.longitude != null
      ? { lat: Number(activeRequest.latitude), lng: Number(activeRequest.longitude) }
      : null;
  const mechanicPos = liveTracking ? { lat: Number(liveTracking.lat), lng: Number(liveTracking.lng) } : null;
  const mapCenter = customerPos || mechanicPos;
  const trackMarkers = useMemo(() => {
    const pins = [];
    if (customerPos) pins.push({ ...customerPos, color: '#EF4444', label: 'You' });
    if (mechanicPos) {
      pins.push({ ...mechanicPos, color: '#38BDF8', label: activeMechanic?.full_name?.split(' ')[0] || 'Mechanic' });
    }
    return pins;
    // Re-draw only when a position actually changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [customerPos?.lat, customerPos?.lng, mechanicPos?.lat, mechanicPos?.lng, activeMechanic?.full_name]);
  // Live ETA while on the way; the agreed ETA until the first live position arrives
  const shownEta = isTracking ? (liveTracking?.etaMinutes ?? activeRequest?.eta_minutes ?? null) : null;
  // ── Track Mechanic screen helpers ──
  const TRACK_STEPS = [
    { key: 'created_at', title: 'Request Sent', icon: CheckCheck },
    { key: 'accepted_at', title: 'Provider Assigned', icon: CheckCheck },
    { key: 'en_route_at', title: 'En Route', icon: Truck },
    { key: 'arrived_at', title: 'On-Site', icon: MapPin },
    { key: 'completed_at', title: 'Completed', icon: CheckCheck },
  ];

  const TRACK_HEADLINES = {
    pending: { title: 'Finding a mechanic', text: 'Nearby mechanics are reviewing your request.' },
    accepted: { title: 'Mechanic assigned', text: 'Your mechanic has accepted and is getting ready.' },
    en_route: { title: 'Your mechanic is on the way', text: 'Keep your hazard lights on so they can spot you.' },
    arrived: { title: 'Your mechanic has arrived', text: 'Your mechanic is at your location.' },
    in_progress: { title: 'Repair in progress', text: 'Your mechanic is working on your vehicle.' },
  };

  const formatTime = (iso) =>
    iso ? new Date(iso).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }) : '-';

  // Index of the last finished step (e.g. 2 = "En Route" done)
  const trackDoneIndex = activeRequest
    ? TRACK_STEPS.reduce((last, step, i) => (activeRequest[step.key] ? i : last), -1)
    : -1;

  const trackHeadline = TRACK_HEADLINES[activeRequest?.status] || TRACK_HEADLINES.pending;
  const canCancelActive = ['pending', 'accepted'].includes(activeRequest?.status);

  const handleCancelActive = async () => {
    if (!activeRequest) return;
    if (!window.confirm(`Cancel request ${activeRequest.request_code}?`)) return;
    try {
      await apiFetch(`/api/requests/${activeRequest.request_code}/cancel`, {
        method: 'POST',
        body: { reason: 'Cancelled by customer' },
      });
      setRadarViewOpen(false);
      refreshActiveRequest();
    } catch (err) {
      alert(err.message);
    }
  };

  const handleCallMechanic = () => {
    const phone = activeMechanic?.phone;
    if (phone) {
      window.location.href = `tel:${phone.replace(/\s/g, '')}`;
    } else {
      alert('The mechanic has not added a phone number yet. Please use chat or call support.');
    }
  };

  const handleShareStatus = async () => {
    if (!activeRequest) return;
    const text =
      `Wingman request ${activeRequest.request_code}: ${trackHeadline.title}` +
      (activeMechanic ? ` — ${activeMechanic.full_name}` : '') +
      (activeRequest.eta_minutes ? `, ETA about ${activeRequest.eta_minutes} min` : '') +
      `. Location: ${activeRequest.location_text}`;
    try {
      await navigator.clipboard.writeText(text);
      alert('Status copied — paste it into WhatsApp or SMS to share.');
    } catch {
      alert(text);
    }
  };

  const completedCount = stats?.completed_requests || 0;
  const resolvedCount = completedCount + (stats?.cancelled_requests || 0);
  const successRate = resolvedCount ? Math.round((completedCount / resolvedCount) * 100) : null;

  // Communication Modals: 'call' | 'chat' | null
  const [commModal, setCommModal] = useState(null);

  // Real-time Chat via useJobChat
  const activeJobId = activeRequest?.id
    ? String(activeRequest.id)
    : activeRequest?.request_code
      ? String(activeRequest.request_code)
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
    jobId: activeJobId,
    currentUser: user,
  });

  const handleStartVoipCall = () => {
    setCommModal(null); // automatically close chat drawer
    startCall({
      recipientId: activeMechanic?.user_id || activeMechanic?.id || activeRequest?.mechanic_id,
      recipientName: activeMechanic?.full_name || (isUS ? "Marcus Vance" : "Ali Raza"),
      recipientAvatar: activeMechanic?.avatar_url,
      recipientRole: 'Mechanic',
      vehicleInfo: activeMechanic?.vehicle_info,
      phone: activeMechanic?.phone,
    });
  };

  // Automatically close chat drawer when a call begins or rings
  useEffect(() => {
    if (callStatus === 'calling' || callStatus === 'connected' || incomingCall) {
      setCommModal(null);
    }
  }, [callStatus, incomingCall]);
  const isRequestAccepted = Boolean(
    activeRequest &&
    ['accepted', 'en_route', 'arrived', 'in_progress'].includes(activeRequest.status)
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
    jobId: activeJobId,
    isChatOpen: commModal === 'chat',
    requestStatus: activeRequest?.status,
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

  // Auto mark as read when chat panel is open or new messages arrive
  useEffect(() => {
    if (commModal === 'chat') {
      markChatRead();
    }
  }, [commModal, liveChatMessages.length, markChatRead]);


  const handleSendChatMessage = (e) => {
    e.preventDefault();
    if (!chatInput.trim() || chatStatus === 'closed') return;
    sendChatMessage(chatInput.trim());
    setChatInput('');
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const result = await saveProfile({
      fullName: form.get('fullName'),
      phone: form.get('phone'),
      city: form.get('city'),
      iceContactName: form.get('iceContactName'),
      iceContactPhone: form.get('iceContactPhone'),
    });
    setSaveResult(result);
  };

  // Name shown in the Profile tab (updates right after saving)
  const profileName = profile?.full_name || fullName;

  // Clears token + user data and goes to /login
  const handleSignOut = () => logout(navigate, link);

  return (
    <div className="db-page">
      {/* Dynamic Background Glows */}
      <div className="db-mesh-glows">
        <div className="db-glow-top-orange" />
        <div className="db-glow-map-amber" />
        <div className="db-glow-bottom" />
      </div>

      <div className="db-layout-container">
        {/* ═════════════════════════════════════════════════════════════
            LEFT SIDEBAR: USER ACCOUNT & NAVIGATION
           ═════════════════════════════════════════════════════════════ */}
        <aside className="db-sidebar">
          {/* User Profile Capsule */}
          <div className="db-user-profile-card">
            <div className="db-user-avatar-wrap">
              {user?.avatar_url ? (
                <img src={user.avatar_url} alt={fullName} className="db-user-avatar" />
              ) : (
                <div className="db-user-avatar dashboard-avatar-initials">{initials}</div>
              )}
              <span className="db-user-online-badge" />
            </div>
            <div className="db-user-meta">
              <h3 className="db-user-name">{fullName}</h3>
              <span className="db-user-email">{user?.email}</span>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="db-nav-menu">
            <button
              type="button"
              className={`db-nav-item ${activeTab === 'overview' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('overview')}
            >
              <LayoutDashboard size={19} className="db-nav-icon" />
              <span>Overview</span>
            </button>

            <button
              type="button"
              className={`db-nav-item ${activeTab === 'requests' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('requests')}
            >
              <ClipboardList size={19} className="db-nav-icon" />
              <span>My Requests</span>
            </button>

            <button
              type="button"
              className={`db-nav-item ${activeTab === 'profile' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('profile')}
            >
              <User size={19} className="db-nav-icon" />
              <span>Profile</span>
            </button>

            <button
              type="button"
              className={`db-nav-item ${activeTab === 'notifications' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('notifications')}
            >
              <div className="db-nav-icon-wrap">
                <Bell size={19} className="db-nav-icon" />
                <span className="db-badge-count">2</span>
              </div>
              <span>Notifications</span>
            </button>

            <button
              type="button"
              className={`db-nav-item ${activeTab === 'support' ? 'is-active' : ''}`}
              onClick={() => setActiveTab('support')}
            >
              <HelpCircle size={19} className="db-nav-icon" />
              <span>Help & Support</span>
            </button>

            {/* Back to Public Website Option */}
            <button
              type="button"
              className="db-nav-item db-nav-website-btn"
              onClick={() => navigate(link('/'))}
              title="Return to Main Wingman Website"
            >
              <Globe size={19} className="db-nav-icon" />
              <span>Main Website</span>
              <ExternalLink size={13} className="db-website-ext-icon" />
            </button>
          </nav>

          {/* Sign Out Action at Bottom */}
          <div className="db-sidebar-footer">
            <button type="button" className="db-signout-btn" onClick={handleSignOut}>
              <LogOut size={18} />
              <span>Sign Out</span>
            </button>
          </div>
        </aside>

        {/* ═════════════════════════════════════════════════════════════
            MAIN DASHBOARD CONTENT
           ═════════════════════════════════════════════════════════════ */}
        <main className="db-main-area">
          {/* ═════════════════════════════════════════════════════════════
              TAB 1: OVERVIEW (CURRENT LIVE TRACKING CONSOLE)
             ═════════════════════════════════════════════════════════════ */}
          {activeTab === 'overview' && (
            <div className="db-tab-view db-overview-view">
              {/* 1. Welcome Hero Banner */}
              <div className="db-ov-hero">
                <div className="db-ov-hero-text">
                  <div className="db-ov-status-pill">
                    <span className="db-pulsing-dot-green" />
                    <span>{isUS ? 'Houston & Nashville Emergency Network • Active & Online' : 'Lahore Emergency Network • Active & Online'}</span>
                  </div>
                  <h2 className="db-ov-title">Welcome back, {firstName} 👋</h2>
                  <p className="db-ov-desc">
                    {isUS
                      ? 'Your Wingman Pro roadside coverage is fully active across all urban corridors, state highways, and interstate freeways.'
                      : 'Your Wingman Pro roadside coverage is fully active across all urban corridors, ring roads, and national motorways.'}
                  </p>
                </div>
                <div className="db-ov-hero-actions">
                  <button
                    type="button"
                    className="db-ov-sos-btn"
                    onClick={() => navigate(link('/get-help'))}
                  >
                    <ShieldAlert size={18} />
                    <span>Request Roadside SOS</span>
                  </button>
                </div>
              </div>

              {/* 2. Active Request Spotlight (real data) */}
              {activeRequest ? (
                <div className="db-ov-spotlight-card">
                  <div className="db-ov-sc-ambient" />
                  <div className="db-ov-sc-header">
                    <div className="db-ov-sc-badge">
                      <span className="db-pulsing-dot" />
                      <span>{(STATUS_LABELS[activeRequest.status] || 'Active request').toUpperCase()}</span>
                    </div>
                    <span className="db-ov-sc-id">{activeRequest.request_code}</span>
                  </div>

                  <div className="db-ov-sc-body">
                    <div className="db-ov-sc-icon">
                      {createElement(getServiceIcon(activeRequest.service.icon), { size: 26 })}
                    </div>
                    <div className="db-ov-sc-info">
                      <h4 className="db-ov-sc-title">{activeRequest.service.name}</h4>
                      <p className="db-ov-sc-sub">
                        {activeMechanic ? (
                          <>
                            Assigned Provider:{' '}
                            <strong>
                              {activeMechanic.full_name}
                              {activeMechanic.unit_label ? ` (${activeMechanic.unit_label})` : ''}
                            </strong>
                            {activeMechanic.vehicle_info ? ` • ${activeMechanic.vehicle_info}` : ''}
                            {activeMechanic.vehicle_plate ? ` (${activeMechanic.vehicle_plate})` : ''}
                          </>
                        ) : (
                          'Finding the nearest available mechanic for you...'
                        )}
                      </p>
                      <div className="db-ov-sc-meta-row">
                        {shownEta != null && (
                          <span className="db-ov-sc-chip db-text-orange">
                            <Clock size={13} />
                            <span>ETA: ~{shownEta} mins away</span>
                          </span>
                        )}
                        <span className="db-ov-sc-chip">
                          <MapPin size={13} />
                          <span>{activeRequest.location_text}</span>
                        </span>
                        <span className="db-ov-sc-chip db-text-white">
                          <span>
                            {activeRequest.quoted_price
                              ? `${formatMoney(activeRequest.quoted_price)} Quote`
                              : `${formatMoney(activeRequest.service.min_price)} – ${activeRequest.service.max_price.toLocaleString('en-US')} est.`}
                          </span>
                        </span>
                      </div>
                    </div>
                  </div>

                  {activeMechanic && (
                    <div className="db-ov-sc-actions">
                      <button
                        type="button"
                        className="db-ov-btn-radar"
                        onClick={() => {
                          setActiveTab('requests');
                          setRadarViewOpen(true);
                        }}
                      >
                        <Crosshair size={15} />
                        <span>Track Mechanic</span>
                        <ChevronRight size={15} />
                      </button>
                      <button
                        type="button"
                        className="db-ov-btn-chat"
                        onClick={() => setCommModal('chat')}
                      >
                        <MessageSquare size={15} />
                        <span>Message Mechanic</span>
                        {chatUnreadCount > 0 && (
                          <span className="wm-chat-unread-badge">{chatUnreadCount}</span>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <div className="db-ov-spotlight-card db-ov-spotlight-empty">
                  <div className="db-ov-sc-ambient" />
                  <div className="db-ov-sc-header">
                    <div className="db-ov-sc-badge">
                      <span className="db-pulsing-dot db-pulsing-dot-green" />
                      <span>NO ACTIVE REQUEST</span>

                    </div>
                  </div>
                  <div className="db-ov-sc-body">
                    <div className="db-ov-sc-left">
                      <div className="db-ov-sc-icon db-ov-sc-icon-success">
                        <ShieldCheck size={26} />
                      </div>
                      <div className="db-ov-sc-info">
                        <h4 className="db-ov-sc-title">You're all set, {firstName}</h4>
                        <p className="db-ov-sc-sub">
                          No roadside request in progress. If you ever get stuck, help is one tap away.
                        </p>
                      </div>
                    </div>
                    <div className="db-ov-sc-actions">
                      <button type="button" className="db-ov-btn-radar" onClick={() => navigate(link('/get-help'))}>
                        <ShieldAlert size={15} />
                        <span>Request Roadside Help</span>
                        <ChevronRight size={15} />
                      </button>
                    </div>
                  </div>
                </div>

              )}

              {/* 3. KPI Metrics (calculated from real requests) */}
              <div className="db-ov-metrics-grid">
                <div className="db-ov-metric-card">
                  <div className="db-ov-mc-icon-wrap db-ov-ic-gold">
                    <Car size={20} />
                  </div>
                  <div className="db-ov-mc-data">
                    <span className="db-ov-mc-label">SAVED VEHICLES</span>
                    <h3 className="db-ov-mc-value">
                      {stats ? `${stats.saved_vehicles} ${stats.saved_vehicles === 1 ? 'Vehicle' : 'Vehicles'}` : '—'}
                    </h3>
                    <span className="db-ov-mc-sub">Ready for 1-tap help requests</span>
                  </div>
                </div>

                <div className="db-ov-metric-card">
                  <div className="db-ov-mc-icon-wrap db-ov-ic-orange">
                    <Clock size={20} />
                  </div>
                  <div className="db-ov-mc-data">
                    <span className="db-ov-mc-label">AVG RESPONSE TIME</span>
                    <h3 className="db-ov-mc-value">
                      {stats?.avg_response_minutes != null ? `${stats.avg_response_minutes} Minutes` : '—'}
                    </h3>
                    <span className="db-ov-mc-sub">From request to mechanic arrival</span>
                  </div>
                </div>

                <div className="db-ov-metric-card">
                  <div className="db-ov-mc-icon-wrap db-ov-ic-blue">
                    <ShieldCheck size={20} />
                  </div>
                  <div className="db-ov-mc-data">
                    <span className="db-ov-mc-label">LIFETIME RESCUES</span>
                    <h3 className="db-ov-mc-value">
                      {completedCount} {completedCount === 1 ? 'Rescue' : 'Rescues'}
                    </h3>
                    <span className="db-ov-mc-sub db-text-green">
                      {successRate != null ? `${successRate}% Successful Resolution` : 'No rescues yet'}
                    </span>
                  </div>
                </div>

                <div className="db-ov-metric-card">
                  <div className="db-ov-mc-icon-wrap db-ov-ic-green">
                    <Check size={20} />
                  </div>
                  <div className="db-ov-mc-data">
                    <span className="db-ov-mc-label">SURGE PROTECTION</span>
                    <h3 className="db-ov-mc-value">0% Surge Fees</h3>
                    <span className="db-ov-mc-sub">Upfront Binding Guarantees</span>
                  </div>
                </div>
              </div>

              {/* 4. Instant Dispatch Services Grid (from the database) */}
              <div className="db-ov-section-card">
                <div className="db-ov-sc-header-row">
                  <div>
                    <h3 className="db-ov-sec-title">Quick Roadside Dispatch</h3>
                    <p className="db-ov-sec-sub">Select an emergency service for 1-click immediate mobile unit deployment.</p>
                  </div>
                  <button
                    type="button"
                    className="db-ov-sec-action-link"
                    onClick={() => navigate(link('/get-help'))}
                  >
                    <span>All Services</span>
                    <ChevronRight size={14} />
                  </button>
                </div>

                <div className="db-ov-services-grid">
                  {servicesLoading && <p className="db-ov-sec-sub">Loading services...</p>}
                  {servicesError && <p className="db-ov-sec-sub">Could not load services. Please refresh.</p>}

                  {featuredServices.map((service) => {
                    const Icon = getServiceIcon(service.icon);
                    return (
                      <div
                        key={service.id}
                        className="db-ov-service-item"
                        onClick={() => navigate(link(`/get-help?service=${service.slug}`))}
                      >
                        <div className="db-ov-si-icon"><Icon size={22} /></div>
                        <h4>{service.name}</h4>
                        <p>{service.short_description}</p>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* 5. Bottom Duo: Recent Completed Activity & 24/7 Hotline Strip */}
              <div className="db-ov-bottom-duo">
                {/* Left: Recent Activity Snapshot */}
                <div className="db-ov-recent-card">
                  <div className="db-ov-rc-header">
                    <h4 className="db-ov-rc-title">Recent Roadside History</h4>
                    <button
                      type="button"
                      className="db-ov-rc-view-btn"
                      onClick={() => setActiveTab('requests')}
                    >
                      <span>View All</span>
                      <ChevronRight size={14} />
                    </button>
                  </div>

                  <div className="db-ov-rc-list">
                    {recentHistory.length === 0 ? (
                      <p className="db-ov-sec-sub">No completed rescues yet.</p>
                    ) : (
                      recentHistory.map((req) => {
                        const Icon = getServiceIcon(req.service.icon);
                        return (
                          <div key={req.id} className="db-ov-rc-item">
                            <div className="db-ov-rc-ico"><Icon size={16} /></div>
                            <div className="db-ov-rc-info">
                              <strong>{req.service.name}</strong>
                              <span>{formatDate(req.completed_at || req.created_at)} • {req.location_text}</span>
                            </div>
                            <span className="db-ov-rc-badge-done">Completed</span>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>

                {/* Right: Emergency Hotline Strip */}
                <div className="db-ov-hotline-card">
                  <div className="db-ov-hc-glow" />
                  <div className="db-ov-hc-content">
                    <div className="db-ov-hc-pill">
                      <ShieldAlert size={14} />
                      <span>{isUS ? '24/7 DISPATCH COMMAND' : '24/7 EMERGENCY COMMAND'}</span>
                    </div>
                    <h3>Need Immediate Human Dispatch?</h3>
                    <p>{isUS ? 'Call our 24/7 central dispatch desk anytime for emergency priority assistance.' : 'Call our central motorway control room anytime for emergency priority assistance.'}</p>
                    <a href={isUS ? "tel:18009464626" : "tel:08009464626"} className="db-ov-hc-phone-btn">
                      <PhoneCall size={18} />
                      <span>{isUS ? '1-800-WINGMAN (946-4626)' : '0800-WINGMAN (9464626)'}</span>
                    </a>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ═════════════════════════════════════════════════════════════
              TAB 2: MY REQUESTS (INCLUDES LIVE RADAR TRACKING VIEW)
             ═════════════════════════════════════════════════════════════ */}
          {activeTab === 'requests' && (
            <div className="db-tab-view db-requests-view">
              {radarViewOpen && activeRequest ? (
                /* ── RADAR VIEW: TRACK MY MECHANIC (real data) ── */
                <div className="db-radar-sub-console">
                  <div className="db-radar-sub-header">
                    <button
                      type="button"
                      className="db-radar-back-btn"
                      onClick={() => setRadarViewOpen(false)}
                    >
                      <ArrowLeft size={16} />
                      <span>Back to Requests List</span>
                    </button>
                    <div className="db-radar-live-indicator">
                      <span className="db-pulsing-dot" />
                      <span>Live Tracking: <strong>{activeRequest.request_code}</strong></span>
                    </div>
                  </div>

                  {/* Status banner */}
                  <div className="db-active-banner">
                    <div className="db-banner-left">
                      <div className="db-banner-icon-circle">
                        <CheckCircle2 size={20} />
                      </div>
                      <div className="db-banner-text">
                        <h4>{trackHeadline.title}</h4>
                        <p>{trackHeadline.text}</p>
                      </div>
                    </div>
                    <div className="db-banner-right">
                      <span className="db-banner-req-id">
                        Request ID: <strong>{activeRequest.request_code}</strong>
                      </span>
                    </div>
                  </div>

                  <div className="db-grid-content">
                    {/* ── LEFT: TRACK YOUR MECHANIC ── */}
                    <div className="db-track-main-card">
                      <div className="db-track-header">
                        <div className="db-active-pill">
                          <span className="db-pulsing-dot" />
                          <span>{STATUS_LABELS[activeRequest.status]}</span>
                        </div>
                        <h2 className="db-track-title">Track Your Mechanic</h2>
                        <p className="db-track-subtitle">
                          {activeMechanic ? (
                            <>
                              <strong>{activeMechanic.full_name}</strong>{' '}
                              {activeRequest.status === 'en_route' || activeRequest.status === 'accepted'
                                ? 'is on the way to your location.'
                                : activeRequest.status === 'arrived'
                                  ? 'has arrived at your location.'
                                  : 'is working on your vehicle.'}
                              {shownEta != null && (
                                <> ETA: <span className="db-eta-orange">about {shownEta} minutes</span></>
                              )}
                            </>
                          ) : (
                            'Waiting for a mechanic to accept your request.'
                          )}
                        </p>
                      </div>

                      <div className="db-map-details-split">
                        {/* Live map: your pin + your mechanic's moving pin */}
                        <div className="db-map-frame" style={{ padding: 0, overflow: 'hidden' }}>
                          {mapCenter ? (
                            <MapView center={mapCenter} zoom={14} markers={trackMarkers} height={320} />
                          ) : (
                            <p style={{ padding: 24, color: 'rgba(255,255,255,0.7)', fontSize: 13.5 }}>
                              Your GPS location wasn't shared, so the map can't be shown. Your mechanic has your address.
                            </p>
                          )}
                          {isTracking && (
                            <p style={{ margin: 0, padding: '10px 14px', fontSize: 13, color: trackingStale ? '#F59E0B' : '#7DD3FC' }}>
                              {!liveTracking
                                ? "Waiting for your mechanic's live location…"
                                : trackingStale
                                  ? "⚠️ Signal lost: showing your mechanic's last known position"
                                  : `📍 Live: about ${liveTracking.etaMinutes ?? '—'} min away` +
                                    (liveTracking.distanceKm != null ? ` (${liveTracking.distanceKm} km by road, estimated)` : '')}
                            </p>
                          )}
                        </div>

                        {/* Mechanic details & actions */}
                        <div className="db-mechanic-side-details">
                          {activeMechanic && (
                            <>
                              <div className="db-mech-bio-card">
                                {activeMechanic.avatar_url ? (
                                  <img
                                    src={activeMechanic.avatar_url}
                                    alt={activeMechanic.full_name}
                                    className="db-mechanic-avatar-img"
                                    referrerPolicy="no-referrer"
                                  />
                                ) : (
                                  <div className="db-mechanic-avatar-img dashboard-avatar-initials">
                                    {activeMechanic.full_name
                                      .split(' ')
                                      .filter(Boolean)
                                      .map((p) => p[0])
                                      .join('')
                                      .slice(0, 2)
                                      .toUpperCase()}
                                  </div>
                                )}
                                <div className="db-mech-bio-info">
                                  <div className="db-mech-title-line">
                                    <h4 className="db-mech-name">{activeMechanic.full_name}</h4>
                                    <span className="db-verified-badge">
                                      <ShieldCheck size={11} />
                                      <span>Verified</span>
                                    </span>
                                  </div>
                                  <div className="db-mech-rating-row">
                                    <Star size={12} fill="#FFB800" color="#FFB800" />
                                    {activeMechanic.rating_count > 0 ? (
                                      <>
                                        <strong>{activeMechanic.rating}</strong>
                                        <span>({activeMechanic.rating_count} reviews)</span>
                                      </>
                                    ) : (
                                      <span>New on Wingman</span>
                                    )}
                                  </div>
                                </div>
                              </div>

                              <div className="db-vehicle-capsule">
                                <div className="db-v-icon-wrap">
                                  <Truck size={17} />
                                </div>
                                <div className="db-v-info">
                                  <span className="db-v-name">{activeMechanic.vehicle_info || 'Mobile mechanic'}</span>
                                  <span className="db-v-color">{activeMechanic.unit_label || 'Wingman partner'}</span>
                                </div>
                                {activeMechanic.vehicle_plate && (
                                  <span className="db-v-plate">{activeMechanic.vehicle_plate}</span>
                                )}
                              </div>
                            </>
                          )}

                          <div className="db-telemetry-row">
                            <div className="db-telem-box">
                              <Clock size={15} className="db-telem-icon" />
                              <div className="db-telem-data">
                                <span className="db-telem-k">ESTIMATED ETA</span>
                                <strong className="db-telem-v db-text-orange">
                                  {shownEta != null ? `~${shownEta} Mins` : '—'}
                                </strong>
                              </div>
                            </div>
                            <div className="db-telem-box">
                              <ShieldCheck size={15} className="db-telem-icon" />
                              <div className="db-telem-data">
                                <span className="db-telem-k">AGREED PRICE</span>
                                <strong className="db-telem-v">
                                  {activeRequest.quoted_price ? formatMoney(activeRequest.quoted_price) : '—'}
                                </strong>
                              </div>
                            </div>
                          </div>

                          <div className="db-actions-group">
                            <button type="button" className="db-btn-call" onClick={handleStartVoipCall}>
                              <Phone size={15} />
                              <span>Call Provider</span>
                            </button>
                            <button type="button" className="db-btn-chat" onClick={() => setCommModal('chat')}>
                              <MessageSquare size={15} />
                              <span>Send Message</span>
                              {chatUnreadCount > 0 && (
                                <span className="wm-chat-unread-badge">{chatUnreadCount}</span>
                              )}
                            </button>
                            <button type="button" className="db-btn-share" onClick={handleShareStatus}>
                              <Share2 size={15} />
                              <span>Share Status</span>
                            </button>
                          </div>
                        </div>
                      </div>

                      {/* Progress stepper (real times) */}
                      <div className="db-status-stepper-wrap">
                        <div className="db-stepper-container">
                          <div className="db-stepper-track">
                            {TRACK_STEPS.map((step, i) => {
                              const isDone = i <= trackDoneIndex;
                              const isCurrent = i === trackDoneIndex + 1;
                              const sub = activeRequest[step.key]
                                ? formatTime(activeRequest[step.key])
                                : isCurrent && step.key === 'en_route_at' && activeRequest.eta_minutes
                                  ? `ETA ${activeRequest.eta_minutes} min`
                                  : isCurrent && activeRequest.status === 'in_progress'
                                    ? 'In progress'
                                    : isCurrent
                                      ? 'Waiting'
                                      : '-';
                              return (
                                <Fragment key={step.key}>
                                  {i > 0 && (
                                    <div className={`db-step-connector ${i <= trackDoneIndex ? 'is-active' : ''}`} />
                                  )}
                                  <div className={`db-step-item ${isDone ? 'is-done' : isCurrent ? 'is-current' : 'is-pending'}`}>
                                    <div className={`db-step-node ${isCurrent ? 'is-pulse' : ''}`}>
                                      {createElement(step.icon, { size: 18 })}
                                    </div>
                                    <div className="db-step-label-group">
                                      <span className="db-step-title">{step.title}</span>
                                      <span className="db-step-sub">{sub}</span>
                                    </div>
                                  </div>
                                </Fragment>
                              );
                            })}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* ── RIGHT: DETAILS & QUICK ACTIONS ── */}
                    <div className="db-right-column">
                      <div className="db-card db-card-request">
                        <h3 className="db-card-title">Request Details</h3>
                        <div className="db-data-rows">
                          <div className="db-data-row"><span className="db-data-k">Request ID</span><strong className="db-data-v">{activeRequest.request_code}</strong></div>
                          <div className="db-data-row"><span className="db-data-k">Service</span><strong className="db-data-v">{activeRequest.service.name}</strong></div>
                          <div className="db-data-row"><span className="db-data-k">Location</span><span className="db-data-v-sub">{activeRequest.location_text}</span></div>
                          <div className="db-data-row"><span className="db-data-k">Vehicle</span><span className="db-data-v-sub">{activeRequest.vehicle_label || '—'}</span></div>
                          <div className="db-data-row"><span className="db-data-k">Urgency</span><span className="db-urgency-pill">{activeRequest.urgency === 'high' ? 'High' : 'Normal'}</span></div>
                          <div className="db-data-row"><span className="db-data-k">Created At</span><span className="db-data-v-sub">{formatDateTime(activeRequest.created_at)}</span></div>
                        </div>
                      </div>

                      <div className="db-card db-card-service">
                        <h3 className="db-card-title">Service Details</h3>
                        <div className="db-service-icon-heading">
                          <div className="db-service-ico-box">
                            {createElement(getServiceIcon(activeRequest.service.icon), { size: 20 })}
                          </div>
                          <div>
                            <h4 className="db-service-name">{activeRequest.service.name}</h4>
                            <p className="db-service-desc">{activeRequest.service.short_description}</p>
                          </div>
                        </div>
                        <div className="db-service-spec-lines">
                          <div className="db-spec-line">
                            <span className="db-spec-k">Agreed Price</span>
                            <strong className="db-spec-v db-price-highlight">
                              {activeRequest.quoted_price ? formatMoney(activeRequest.quoted_price) : 'Awaiting offers'}
                            </strong>
                          </div>
                          <div className="db-spec-line">
                            <span className="db-spec-k">Estimated Range</span>
                            <span className="db-spec-v">
                              {formatMoney(activeRequest.service.min_price)} – {activeRequest.service.max_price.toLocaleString('en-US')}
                            </span>
                          </div>
                          <div className="db-spec-line">
                            <span className="db-spec-k">Typical Response Time</span>
                            <span className="db-spec-v">
                              {activeRequest.service.eta_min_minutes} – {activeRequest.service.eta_max_minutes} minutes
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="db-card db-card-actions">
                        <h3 className="db-card-title">Quick Actions</h3>
                        <div className="db-actions-list">
                          {canCancelActive && (
                            <button type="button" className="db-action-item db-action-danger" onClick={handleCancelActive}>
                              <Ban size={17} />
                              <span>Cancel Request</span>
                            </button>
                          )}
                          <a href={isUS ? "tel:18009464626" : "tel:08009464626"} className="db-action-item">
                            <Headphones size={17} />
                            <span>Contact Support</span>
                          </a>
                          <button
                            type="button"
                            className="db-action-item"
                            onClick={() => alert('Invoices will be available once the job is completed.')}
                          >
                            <Download size={17} />
                            <span>Download Invoice</span>
                          </button>
                        </div>
                        {!canCancelActive && (
                          <p className="db-service-desc" style={{ marginTop: 10 }}>
                            Your mechanic is already on the way, so the request can't be cancelled here. Please call support if needed.
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ) : (
                /* ── NORMAL REQUESTS LIST & HISTORY ── */
                <>
                  <div className="db-subview-hero">
                    <div className="db-subview-hero-text">
                      <div className="db-subview-pill">
                        <ClipboardList size={14} />
                        <span>Dispatch Activity</span>
                      </div>
                      <h2 className="db-subview-title">My Service Requests</h2>
                      <p className="db-subview-desc">Monitor live deployments, review past roadside calls, and retrieve tax invoices.</p>
                    </div>
                    <div className="db-subview-hero-actions">
                      <button type="button" className="db-hero-create-btn" onClick={() => navigate(link('/get-help'))}>
                        <Plus size={16} />
                        <span>New Request</span>
                      </button>
                    </div>
                  </div>

                  {/* Active Ticket Highlight Card (real data) */}
                  {activeRequest ? (
                    <div className="db-ticket-live-card">
                      <div className="db-tl-ambient-glow" />
                      <div className="db-tl-header">
                        <div className="db-tl-badge-row">
                          <span className="db-live-pulsing-badge">
                            <span className="db-lpb-dot" />
                            <span>LIVE DISPATCH</span>
                          </span>
                          <span className="db-tl-code">{activeRequest.request_code}</span>
                        </div>
                        <span className="db-tl-time">Created {formatDateTime(activeRequest.created_at)}</span>
                      </div>

                      <div className="db-tl-main-body">
                        <div className="db-tl-service-item">
                          <div className="db-tl-icon-box">
                            {createElement(getServiceIcon(activeRequest.service.icon), { size: 24 })}
                          </div>
                          <div>
                            <span className="db-tl-meta-label">Selected Emergency Service</span>
                            <h4 className="db-tl-service-name">{activeRequest.service.name}</h4>
                            <p className="db-tl-vehicle-sub">{activeRequest.vehicle_label || 'Vehicle not specified'}</p>
                          </div>
                        </div>

                        <div className="db-tl-metric-pills">
                          <div className="db-tl-metric">
                            <span className="db-tl-m-label">PROVIDER ASSIGNED</span>
                            <strong className="db-tl-m-val">
                              {activeMechanic
                                ? `${activeMechanic.full_name}${activeMechanic.unit_label ? ` (${activeMechanic.unit_label})` : ''}`
                                : 'Not yet assigned'}
                            </strong>
                          </div>
                          <div className="db-tl-metric">
                            <span className="db-tl-m-label">CURRENT STATUS</span>
                            <strong className="db-tl-m-val db-text-orange">
                              {STATUS_LABELS[activeRequest.status]}
                              {activeRequest.eta_minutes ? ` (${activeRequest.eta_minutes} mins away)` : ''}
                            </strong>
                          </div>
                          <div className="db-tl-metric">
                            <span className="db-tl-m-label">ESTIMATED FARE</span>
                            <strong className="db-tl-m-val db-text-white">
                              {activeRequest.quoted_price ? formatMoney(activeRequest.quoted_price) : 'Awaiting quote'}
                            </strong>
                          </div>
                        </div>
                      </div>

                      <RequestPhotosCard
                        key={activeRequest.request_code}
                        code={activeRequest.request_code}
                        status={activeRequest.status}
                      />

                      <div className="db-tl-footer">
                        <div className="db-tl-loc-chip">
                          <MapPin size={14} className="db-text-orange" />
                          <span>{activeRequest.location_text}</span>
                        </div>
                        {activeMechanic && (
                          <div className="db-tl-actions">
                            <button
                              type="button"
                              className="db-tl-btn-primary"
                              onClick={() => setRadarViewOpen(true)}
                            >
                              <Crosshair size={14} />
                              <span>Track Mechanic</span>
                            </button>
                            <button type="button" className="db-tl-btn-secondary" onClick={() => setCommModal('chat')}>
                              <MessageSquare size={14} />
                              <span>Message Mechanic</span>
                              {chatUnreadCount > 0 && (
                                <span className="wm-chat-unread-badge">{chatUnreadCount}</span>
                              )}
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="db-ticket-live-card db-ticket-empty-card">
                      <div className="db-tl-empty-content">
                        <div className="db-tl-empty-left">
                          <div className="db-tl-empty-icon">
                            <ShieldCheck size={24} />
                          </div>
                          <div className="db-tl-empty-text">
                            <div className="db-tl-empty-badge">
                              <span className="db-pulsing-dot db-pulsing-dot-green" />
                              <span>NO ACTIVE REQUEST</span>
                            </div>
                            <h4 className="db-tl-empty-title">All systems clear</h4>
                            <p className="db-tl-vehicle-sub">
                              You don't have an emergency dispatch in progress. Tap "New Request" anytime you need immediate roadside assistance.
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          className="db-tl-btn-primary"
                          onClick={() => navigate(link('/get-help'))}
                        >
                          <Plus size={16} />
                          <span>New Request</span>
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Service History Log (real data + filters) */}
                  <div className="db-history-block">
                    <div className="db-hb-header">
                      <div className="db-hb-title-group">
                        <h3 className="db-hb-title">Completed Request History</h3>
                        <span className="db-hb-count">
                          {historyTotal} Past Completed {historyTotal === 1 ? 'Job' : 'Jobs'}
                        </span>
                      </div>
                      <div className="db-hb-filters">
                        {HISTORY_FILTERS.map((f) => (
                          <span
                            key={f.label}
                            role="button"
                            tabIndex={0}
                            className={`db-filter-tag ${historyFilter === f.slug ? 'is-active' : ''}`}
                            onClick={() => setHistoryFilter(f.slug)}
                            onKeyDown={(e) => e.key === 'Enter' && setHistoryFilter(f.slug)}
                          >
                            {f.label}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="db-history-cards-grid" style={{ opacity: historyLoading ? 0.6 : 1 }}>
                      {historyList.length === 0 && !historyLoading ? (
                        <div className="db-hb-empty-state">
                          No completed requests{historyFilter ? ' for this service' : ''} yet.
                        </div>
                      ) : (
                        historyList.map((req) => {
                          const Icon = getServiceIcon(req.service.icon);
                          return (
                            <div key={req.id} className="db-history-card">
                              <div className="db-hc-top">
                                <div className="db-hc-code-wrap">
                                  <span className="db-hc-code">{req.request_code}</span>
                                  <span className="db-hc-badge-done">
                                    <CheckCircle2 size={12} />
                                    <span>Completed</span>
                                  </span>
                                </div>
                                <span className="db-hc-date">{formatDateTime(req.completed_at || req.created_at)}</span>
                              </div>

                              <div className="db-hc-center">
                                <div className="db-hc-icon-ring">
                                  <Icon size={18} />
                                </div>
                                <div className="db-hc-info">
                                  <h4 className="db-hc-service">{req.service.name}</h4>
                                  <p className="db-hc-car">
                                    {req.vehicle_label || 'Vehicle'}
                                    {req.mechanic ? ` • ${req.mechanic.full_name}` : ''}
                                  </p>
                                </div>
                                <div className="db-hc-cost">
                                  <span className="db-hc-cost-label">Total Paid</span>
                                  <strong className="db-hc-amount">{formatMoney(req.final_price)}</strong>
                                </div>
                              </div>

                              <div className="db-hc-bottom">
                                <span className="db-hc-loc">{req.location_text}</span>
                                <button
                                  type="button"
                                  className="db-hc-btn-inv"
                                  onClick={() => alert(`Invoices for ${req.request_code} are coming soon.`)}
                                >
                                  <Download size={13} />
                                  <span>Download Invoice</span>
                                </button>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* ═════════════════════════════════════════════════════════════
              TAB 3: PROFILE
             ═════════════════════════════════════════════════════════════ */}
          {activeTab === 'profile' && (
            <div className="db-tab-view db-profile-view">
              <div className="db-subview-hero">
                <div className="db-subview-hero-text">
                  <div className="db-subview-pill">
                    <User size={14} />
                    <span>Account Command</span>
                  </div>
                  <h2 className="db-subview-title">Driver Profile & Emergency ICE</h2>
                  <p className="db-subview-desc">Maintain your driver credentials, emergency notification contacts, and active subscriptions.</p>
                </div>
              </div>

              <div className="db-profile-mosaic">
                {/* Left Big Card: Details Form */}
                <div className="db-pro-card db-pro-main-card">
                  <div className="db-pm-header">
                    <div className="db-pm-avatar-box">
                      {(profile?.avatar_url || user?.avatar_url) ? (
                        <img
                          src={profile?.avatar_url || user?.avatar_url}
                          alt={profileName}
                          className="db-pm-avatar-img"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="db-pm-avatar-img dashboard-avatar-initials db-pm-initials-lg">{initials}</div>
                      )}
                      <button type="button" className="db-pm-avatar-badge" title="Change Photo">
                        <Edit3 size={12} />
                      </button>
                    </div>

                    <div className="db-pm-identity">
                      <div className="db-pm-name-row">
                        <h3 className="db-pm-name">{profileName}</h3>
                        <span className="db-pm-pro-badge">WINGMAN PRO</span>
                      </div>
                      <p className="db-pm-sub">Certified Motorist • Member since {memberSince}</p>
                      <div className="db-pm-stats-row">
                        <span className="db-pm-stat-pill"><strong>12</strong> Successful Dispatches</span>
                        <span className="db-pm-stat-pill"><strong>5.0 ★</strong> User Rating</span>
                        <span className="db-pm-stat-pill db-text-green">● Verified Identity</span>
                      </div>
                    </div>
                  </div>

                  <form
                    key={profile?.updated_at || 'loading'}
                    className="db-pro-form"
                    onSubmit={handleProfileSave}
                  >
                    <div className="db-form-section-label">PERSONAL CONTACT CREDENTIALS</div>
                    <div className="db-pro-grid-row">
                      <div className="db-field-wrap">
                        <label className="db-field-label">FULL LEGAL NAME</label>
                        <input
                          type="text"
                          name="fullName"
                          className="db-field-input"
                          defaultValue={profileName}
                          required
                        />
                      </div>
                      <div className="db-field-wrap">
                        <label className="db-field-label">MOBILE PHONE NUMBER</label>
                        <input
                          type="tel"
                          name="phone"
                          className="db-field-input"
                          defaultValue={profile?.phone || ''}
                          placeholder={isUS ? "(555) 234-5678" : "+92 300 1234567"}
                        />
                      </div>
                    </div>

                    <div className="db-pro-grid-row">
                      <div className="db-field-wrap">
                        <label className="db-field-label">PRIMARY EMAIL ADDRESS</label>
                        <input
                          type="email"
                          className="db-field-input"
                          defaultValue={profile?.email || user?.email || ''}
                          readOnly
                        />
                      </div>
                      <div className="db-field-wrap">
                        <label className="db-field-label">PRIMARY CITY & OPERATING ZONE</label>
                        <input
                          type="text"
                          name="city"
                          className="db-field-input"
                          defaultValue={profile?.city || ''}
                          placeholder={isUS ? "Houston, TX (Downtown / Galleria / Heights)" : "Lahore (Gulberg / DHA / Cantt)"}
                        />
                      </div>
                    </div>

                    <div className="db-form-section-label db-emergency-sec-label">
                      <Shield size={14} className="db-text-orange" />
                      <span>IN CASE OF EMERGENCY (I.C.E.) CONTACT</span>
                    </div>
                    <div className="db-pro-grid-row">
                      <div className="db-field-wrap">
                        <label className="db-field-label">ICE EMERGENCY CONTACT NAME</label>
                        <input
                          type="text"
                          name="iceContactName"
                          className="db-field-input"
                          defaultValue={profile?.ice_contact_name || ''}
                          placeholder={isUS ? "e.g. John Miller (Brother)" : "e.g. Farhan Khan (Brother)"}
                        />
                      </div>
                      <div className="db-field-wrap">
                        <label className="db-field-label">ICE CONTACT PHONE NUMBER</label>
                        <input
                          type="tel"
                          name="iceContactPhone"
                          className="db-field-input"
                          defaultValue={profile?.ice_contact_phone || ''}
                          placeholder={isUS ? "(555) 987-6543" : "+92 321 9876543"}
                        />
                      </div>
                    </div>

                    {saveResult && (
                      <p className={saveResult.ok ? 'login-success' : 'login-error'}>
                        {saveResult.message}
                      </p>
                    )}

                    <div className="db-pro-form-footer">
                      <button type="submit" className="db-pro-save-btn" disabled={saving}>
                        <Check size={16} />
                        <span>{saving ? 'Saving...' : 'Save Profile Changes'}</span>
                      </button>
                    </div>
                  </form>
                </div>

                {/* Right Column: Membership & Payment Cards */}
                <div className="db-pro-side-col">
                  {/* Membership Card */}
                  <div className="db-pro-card db-membership-lux-card">
                    <div className="db-lux-glow" />
                    <div className="db-lux-header">
                      <div className="db-lux-crown">
                        <Sparkles size={20} />
                      </div>
                      <span className="db-lux-status-tag">ACTIVE PLAN</span>
                    </div>

                    <h4 className="db-lux-title">Wingman Pro Motorist</h4>
                    <p className="db-lux-expiry">Renews Jan 15, 2026 • Annual Fleet Pass</p>

                    <div className="db-lux-perks-list">
                      <div className="db-lux-perk-item">
                        <div className="db-lux-check"><Check size={12} /></div>
                        <span>Under 15-Minute Priority Response</span>
                      </div>
                      <div className="db-lux-perk-item">
                        <div className="db-lux-check"><Check size={12} /></div>
                        <span>{isUS ? 'Free Highway Towing up to 15 miles' : 'Free Highway Towing up to 25 km'}</span>
                      </div>
                      <div className="db-lux-perk-item">
                        <div className="db-lux-check"><Check size={12} /></div>
                        <span>0% Roadside Surge Fees Anytime</span>
                      </div>
                      <div className="db-lux-perk-item">
                        <div className="db-lux-check"><Check size={12} /></div>
                        <span>Direct 24/7 Hotline VoIP Routing</span>
                      </div>
                    </div>
                  </div>

                  {/* Payment Method Card */}
                  <div className="db-pro-card db-payment-lux-card">
                    <div className="db-plc-header">
                      <CreditCard size={20} className="db-text-orange" />
                      <h4 className="db-plc-title">Saved Payment Method</h4>
                    </div>

                    <div className="db-credit-chip-display">
                      <div className="db-ccd-brand">VISA PREMIUM</div>
                      <div className="db-ccd-number">•••• •••• •••• 8829</div>
                      <div className="db-ccd-footer">
                        <span>{profileName.toUpperCase()}</span>
                        <span>EXP 09/28</span>
                      </div>
                    </div>

                    <button type="button" className="db-plc-manage-btn" onClick={() => alert('Manage billing and card methods')}>
                      <span>Manage Payment Vault</span>
                    </button>
                  </div>
                </div>
              </div>

              <VehiclesCard />
            </div>
          )}

          {/* ═════════════════════════════════════════════════════════════
              TAB 5: NOTIFICATIONS (COUNT: 2)
             ═════════════════════════════════════════════════════════════ */}
          {activeTab === 'notifications' && (
            <div className="db-tab-view db-notifications-view">
              <div className="db-subview-hero">
                <div className="db-subview-hero-text">
                  <div className="db-subview-pill">
                    <Bell size={14} />
                    <span>Real-Time Transmissions</span>
                  </div>
                  <h2 className="db-subview-title">Notifications & Alerts</h2>
                  <p className="db-subview-desc">Real-time status updates, mechanic arrivals, and emergency dispatch communications.</p>
                </div>
                <div className="db-subview-hero-actions">
                  <button type="button" className="db-hero-secondary-btn" onClick={() => alert('All notifications marked as read')}>
                    <CheckCheck size={15} />
                    <span>Mark All Read</span>
                  </button>
                </div>
              </div>

              <div className="db-notifs-stream">
                {/* Item 1 - Unread Mechanic En Route */}
                <div className="db-stream-card is-unread">
                  <div className="db-stream-side-accent" />
                  <div className="db-stream-icon-box db-sib-green">
                    <Truck size={22} />
                  </div>
                  <div className="db-stream-body">
                    <div className="db-stream-top">
                      <div className="db-stream-title-row">
                        <h4 className="db-stream-title">Mechanic Dispatched to Your Location</h4>
                        <span className="db-stream-badge-new">NEW</span>
                      </div>
                      <span className="db-stream-time">Just Now • 2:16 PM</span>
                    </div>
                    <p className="db-stream-desc">
                      {isUS
                        ? 'Mobile unit #4 (Marcus Vance in Ford F-150) is en route to Westheimer Rd, Houston. Estimated arrival is currently 12 minutes.'
                        : 'Mobile unit #4 (Ali Raza in Toyota Hilux) is en route to Gulberg III, Main Boulevard. Estimated arrival is currently 12 minutes.'}
                    </p>
                    <div className="db-stream-actions">
                      <button
                        type="button"
                        className="db-stream-btn-track"
                        onClick={() => {
                          setActiveTab('requests');
                          setRadarViewOpen(true);
                        }}
                      >
                        <Crosshair size={13} />
                        <span>Track Mechanic</span>
                      </button>
                      <button type="button" className="db-stream-btn-chat" onClick={() => setCommModal('chat')}>
                        <MessageSquare size={13} />
                        <span>Send Message</span>
                        {chatUnreadCount > 0 && (
                          <span className="wm-chat-unread-badge">{chatUnreadCount}</span>
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {/* Item 2 - Unread Service Confirmed */}
                <div className="db-stream-card is-unread">
                  <div className="db-stream-side-accent" />
                  <div className="db-stream-icon-box db-sib-orange">
                    <CheckCircle2 size={22} />
                  </div>
                  <div className="db-stream-body">
                    <div className="db-stream-top">
                      <div className="db-stream-title-row">
                        <h4 className="db-stream-title">Request #RQ-3920 Confirmed</h4>
                        <span className="db-stream-badge-new">NEW</span>
                      </div>
                      <span className="db-stream-time">10 mins ago • 2:12 PM</span>
                    </div>
                    <p className="db-stream-desc">
                      {isUS
                        ? 'Flat Tire Assistance service was accepted by certified roadside specialist Marcus Vance. Guaranteed fixed price: $65.'
                        : 'Flat Tire Assistance service was accepted by certified roadside specialist Ali Raza. Guaranteed fixed price: PKR 1,800.'}
                    </p>
                    <div className="db-stream-actions">
                      <button type="button" className="db-stream-btn-track" onClick={() => setActiveTab('overview')}>
                        <Crosshair size={13} />
                        <span>View Details</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Item 3 - Read Invoice Ready */}
                <div className="db-stream-card">
                  <div className="db-stream-icon-box db-sib-blue">
                    <FileText size={22} />
                  </div>
                  <div className="db-stream-body">
                    <div className="db-stream-top">
                      <div className="db-stream-title-row">
                        <h4 className="db-stream-title">Invoice #INV-3814 Ready for Download</h4>
                      </div>
                      <span className="db-stream-time">Apr 14, 2025</span>
                    </div>
                    <p className="db-stream-desc">
                      {isUS
                        ? 'Your receipt for Battery Jumpstart service on vehicle Honda Civic (TX-7829) has been filed and archived.'
                        : 'Your receipt for Battery Jumpstart service on vehicle Honda Civic (LEC-4421) has been filed and archived.'}
                    </p>
                    <div className="db-stream-actions">
                      <button type="button" className="db-stream-btn-generic" onClick={() => alert('Downloading invoice #INV-3814...')}>
                        <Download size={13} />
                        <span>Download PDF Receipt</span>
                      </button>
                    </div>
                  </div>
                </div>

                {/* Item 4 - Read Security Pass */}
                <div className="db-stream-card">
                  <div className="db-stream-icon-box db-sib-purple">
                    <ShieldCheck size={22} />
                  </div>
                  <div className="db-stream-body">
                    <div className="db-stream-top">
                      <div className="db-stream-title-row">
                        <h4 className="db-stream-title">Two-Factor Authentication Confirmed</h4>
                      </div>
                      <span className="db-stream-time">Apr 10, 2025</span>
                    </div>
                    <p className="db-stream-desc">
                      A successful login was registered from Chrome on Windows 11 with your biometric 2FA passcode.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ═════════════════════════════════════════════════════════════
              TAB 6: HELP & SUPPORT
             ═════════════════════════════════════════════════════════════ */}
          {activeTab === 'support' && (
            <div className="db-tab-view db-support-view">
              <div className="db-subview-hero">
                <div className="db-subview-hero-text">
                  <div className="db-subview-pill">
                    <Headphones size={14} />
                    <span>24/7 Roadside Assistance</span>
                  </div>
                  <h2 className="db-subview-title">Emergency Helpline & FAQ</h2>
                  <p className="db-subview-desc">Reach our 24/7 National Emergency Command Center or review instant self-help guides.</p>
                </div>
              </div>

              <div className="db-support-duo-grid">
                {/* Emergency Hotline Box */}
                <div className="db-hotline-command-card">
                  <div className="db-hcc-glow" />
                  <div className="db-hcc-badge">
                    <ShieldAlert size={14} />
                    <span>PRIORITY DISPATCH HOTLINE</span>
                  </div>

                  <h3 className="db-hcc-title">Stranded on the Highway?</h3>
                  <p className="db-hcc-sub">
                    {isUS
                      ? 'Our central dispatcher will immediately route the nearest heavy flatbed tow truck, mobile tire unit, or gas delivery courier to your live GPS coordinates.'
                      : 'Our central dispatcher will immediately route the nearest heavy flatbed tow truck, mobile puncture van, or fuel courier to your live GPS coordinates.'}
                  </p>

                  <div className="db-hcc-dial-box">
                    <span className="db-hcc-dial-label">TOLL-FREE EMERGENCY DISPATCH</span>
                    <a href={isUS ? "tel:18009464626" : "tel:08009464626"} className="db-hcc-phone-btn">
                      <PhoneCall size={22} />
                      <span>{isUS ? '1-800-WINGMAN (946-4626)' : '0800-WINGMAN (9464626)'}</span>
                    </a>
                  </div>

                  <div className="db-hcc-channels-list">
                    <div className="db-hcc-channel">
                      <Phone size={16} className="db-text-orange" />
                      <div>
                        <strong>{isUS ? 'Direct Support Line' : 'Direct Mobile Helpline'}</strong>
                        <span>{isUS ? '1-800-WINGMAN' : '+92 311 1946462'}</span>
                      </div>
                    </div>
                    <div className="db-hcc-channel">
                      <Mail size={16} className="db-text-orange" />
                      <div>
                        <strong>Emergency Dispatch Email</strong>
                        <span>{isUS ? 'dispatch@wingman.com' : 'dispatch@wingman.pk'}</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* FAQ Block */}
                <div className="db-faq-lux-card">
                  <h3 className="db-flc-title">Frequently Asked Roadside Questions</h3>

                  <div className="db-flc-items">
                    <div className="db-flc-item">
                      <h4 className="db-flc-q">How fast does a Wingman mobile unit arrive?</h4>
                      <p className="db-flc-a">
                        {isUS
                          ? 'In major metropolitan service areas (Houston, Nashville, Dallas), our average response time is between 15 and 30 minutes. For interstate highways and outer loops, units are deployed from the nearest highway staging base.'
                          : 'In major metropolitan corridors (Lahore, Karachi, Islamabad), our average response time is between 12 and 18 minutes. For motorways and bypasses, units are deployed from the nearest toll plaza base.'}
                      </p>
                    </div>

                    <div className="db-flc-item">
                      <h4 className="db-flc-q">Are prices guaranteed or do they surge at night?</h4>
                      <p className="db-flc-a">
                        Wingman enforces zero surge pricing. What you see on your dispatch screen is an upfront binding quote. You never pay extra for late-night or rainy weather roadside assistance.
                      </p>
                    </div>

                    <div className="db-flc-item">
                      <h4 className="db-flc-q">What should I do while waiting for my tow truck?</h4>
                      <p className="db-flc-a">
                        {isUS
                          ? 'Turn on your hazard lights immediately, place the reflective triangle 100 feet behind your car, and step behind the roadside safety barrier while keeping your live radar tracking open.'
                          : 'Turn on your hazard lights immediately, place the reflective triangle 30 meters behind your car, and step behind the roadside safety barrier while keeping your live radar tracking open.'}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* ═════════════════════════════════════════════════════════════
          COMMUNICATION SCREENS (CALL MODAL & CHAT SLIDE DRAWER)
         ═════════════════════════════════════════════════════════════ */}

      {/* Screen 1: Incoming Call Notification */}
      <IncomingCallDialog
        incomingCall={incomingCall}
        onAccept={() => {
          setCommModal(null);
          acceptCall();
        }}
        onDecline={() => rejectCall('declined')}
      />

      {/* Screen 1: Call with Mechanic Modal */}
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
                  {(activeCallMeta?.avatar || activeMechanic?.avatar_url || user?.avatar_url) ? (
                    <img
                      src={activeCallMeta?.avatar || activeMechanic?.avatar_url || user?.avatar_url}
                      alt={activeCallMeta?.name || activeMechanic?.full_name || (isUS ? "Marcus Vance" : "Ali Raza")}
                      className="gh-call-avatar-img"
                      referrerPolicy="no-referrer"
                    />
                  ) : (
                    <div className="gh-call-avatar-img dashboard-avatar-initials" style={{ width: '100%', height: '100%', fontSize: '28px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      {initials}
                    </div>
                  )}
                </div>
              </div>

              <div className="gh-call-info-wrap">
                <h3 className="gh-call-name">{activeCallMeta?.name || activeMechanic?.full_name || (isUS ? "Marcus Vance" : "Ali Raza")}</h3>
                <div className="gh-call-role-badge">
                  <span>
                    {callStatus === 'calling'
                      ? 'Calling assigned provider via HD Voice...'
                      : callStatus === 'ended'
                        ? (callError || 'Call ended')
                        : (activeMechanic?.vehicle_info ? `Assigned Provider • ${activeMechanic.vehicle_info}` : (isUS ? "Assigned Provider • Ford F-150 (White)" : "Assigned Provider • Toyota Hilux (White)"))}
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

              {activeMechanic?.phone && (
                <div style={{ margin: '0 0 16px 0', textAlign: 'center' }}>
                  <button
                    type="button"
                    onClick={() => {
                      endCall();
                      window.location.href = `tel:${activeMechanic.phone.replace(/\s/g, '')}`;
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

      {/* Screen 2: Chat Slide-Out Drawer */}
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
                        alt={fullName}
                        className="gh-chat-drawer-avatar"
                        referrerPolicy="no-referrer"
                      />
                    ) : activeMechanic?.avatar_url ? (
                      <img
                        src={activeMechanic.avatar_url}
                        alt={activeMechanic.full_name}
                        className="gh-chat-drawer-avatar"
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div className="gh-chat-drawer-avatar dashboard-avatar-initials">
                        {initials}
                      </div>
                    )}
                    <span className="gh-chat-drawer-status-dot" />
                  </div>
                  <div className="gh-chat-drawer-provider-info">
                    <div className="gh-chat-drawer-name-line">
                      <h3>{activeMechanic?.full_name || (isUS ? "Marcus Vance" : "Ali Raza")}</h3>
                      <CheckCircle2 size={16} className="gh-chat-verified" />
                    </div>
                    <p className="gh-chat-drawer-sub">
                      <span>{activeMechanic?.vehicle_info || (isUS ? "Ford F-150 (White)" : "Toyota Hilux (White)")}</span>
                      <span className="gh-chat-sep">•</span>
                      <span className="gh-chat-eta-highlight">
                        {activeRequest?.eta_minutes ? `ETA ${activeRequest.eta_minutes} mins` : 'ETA 14 mins'}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="gh-chat-ticket-bar">
                  <div className="gh-chat-ticket-item">
                    <span className="gh-chat-ticket-k">Job Ticket:</span>
                    <strong>{activeRequest?.request_code ? `#${activeRequest.request_code}` : '#RQ3920'}</strong>
                  </div>
                  <div className="gh-chat-ticket-item">
                    <span className="gh-chat-ticket-k">Service:</span>
                    <strong>{activeRequest?.service?.name || 'Roadside Help'}</strong>
                  </div>
                  <div className="gh-chat-ticket-item">
                    <span className="gh-chat-ticket-k">Vehicle:</span>
                    <strong>{activeRequest?.vehicle_label || (isUS ? "TX-7829" : "ABC-1234")}</strong>
                  </div>
                </div>
              </div>

              <div className="gh-chat-quick-chips">
                <button
                  type="button"
                  className="gh-chat-chip"
                  disabled={chatStatus === 'closed' || (chatStatus === 'unavailable' && !isRequestAccepted)}
                  onClick={() => sendChatMessage(isUS ? "I'm parked near the highway exit with hazard lights on." : "I'm parked near the roundabout with hazard lights on.")}
                >
                  Location Clue
                </button>
                <button
                  type="button"
                  className="gh-chat-chip"
                  disabled={chatStatus === 'closed' || (chatStatus === 'unavailable' && !isRequestAccepted)}
                  onClick={() => sendChatMessage("Hazard lights active, safe on shoulder.")}
                >
                  Hazards On
                </button>
                <button
                  type="button"
                  className="gh-chat-chip"
                  disabled={chatStatus === 'closed' || (chatStatus === 'unavailable' && !isRequestAccepted)}
                  onClick={() => sendChatMessage("Do you need any tools or keys ready?")}
                >
                  Keys Ready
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

                {(chatStatus === 'unavailable' || chatStatus === 'loading') && !isRequestAccepted ? (
                  <div style={{ textAlign: 'center', padding: '36px 16px', color: 'rgba(255, 255, 255, 0.65)', fontSize: '13.5px', lineHeight: 1.5 }}>
                    Chat opens once a mechanic accepts your request
                  </div>
                ) : liveChatMessages.length === 0 ? (
                  <div style={{ textAlign: 'center', padding: '36px 16px', color: 'rgba(255, 255, 255, 0.45)', fontSize: '13px' }}>
                    No messages yet. Send a message to your mechanic.
                  </div>
                ) : (
                  liveChatMessages.map((msg) => {
                    const isMine = (msg.sender_id && currentChatUser?.id)
                      ? Number(msg.sender_id) === Number(currentChatUser.id)
                      : msg.sender === 'user';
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
                          <div className="gh-msg-sender-pic" title={activeMechanic?.full_name || 'Mechanic'}>
                            {activeMechanic?.avatar_url ? (
                              <img
                                src={activeMechanic.avatar_url}
                                alt={activeMechanic.full_name}
                                referrerPolicy="no-referrer"
                              />
                            ) : (
                              <div className="dashboard-avatar-initials" style={{ width: '100%', height: '100%', fontSize: '11px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                {(activeMechanic?.full_name || (isUS ? 'Marcus Vance' : 'Ali Raza'))
                                  .split(' ')
                                  .filter(Boolean)
                                  .map((p) => p[0])
                                  .join('')}
                              </div>
                            )}
                          </div>
                        )}
                        {isMine && (
                          <div className="gh-msg-sender-pic" title={fullName}>
                            {user?.avatar_url ? (
                              <img src={user.avatar_url} alt={fullName} referrerPolicy="no-referrer" />
                            ) : (
                              <div className="dashboard-avatar-initials" style={{ width: '100%', height: '100%', fontSize: '11px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                {initials}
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
                      {activeMechanic?.avatar_url ? (
                        <img
                          src={activeMechanic.avatar_url}
                          alt="Typing..."
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="dashboard-avatar-initials" style={{ width: '100%', height: '100%', fontSize: '11px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                          {(activeMechanic?.full_name || (isUS ? 'Marcus Vance' : 'Ali Raza'))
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
                        <span style={{ fontSize: '12px', color: 'rgba(255,255,255,0.75)' }}>Mechanic is typing...</span>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <form className="gh-chat-drawer-footer" onSubmit={handleSendChatMessage}>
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
                          : (!isRequestAccepted && chatStatus !== 'open')
                            ? "Chat opens once a mechanic accepts your request"
                            : (activeMechanic?.full_name
                              ? `Message ${activeMechanic.full_name} directly...`
                              : (isUS ? "Message Marcus Vance directly..." : "Message Ali Raza directly..."))
                      }
                      value={chatInput}
                      disabled={chatStatus === 'closed' || (!isRequestAccepted && chatStatus !== 'open')}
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
                      disabled={chatStatus === 'closed' || (!isRequestAccepted && chatStatus !== 'open')}
                    >
                      <Mic size={17} />
                    </button>
                    <button
                      type="submit"
                      className={`gh-chat-submit-btn ${chatInput.trim() && chatStatus !== 'closed' ? 'is-ready' : ''}`}
                      disabled={!chatInput.trim() || chatStatus === 'closed' || (!isRequestAccepted && chatStatus !== 'open')}
                      title="Send transmission"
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

      {/* Real-time Incoming Message Alert Toast */}
      {chatLastIncoming && commModal !== 'chat' && (
        <IncomingMessageToast
          message={chatLastIncoming}
          senderName={activeMechanic?.full_name || (isUS ? 'Marcus Vance' : 'Ali Raza')}
          senderRole="mechanic"
          senderAvatar={activeMechanic?.avatar_url}
          onReply={() => {
            clearChatAlert();
            setCommModal('chat');
          }}
          onClose={clearChatAlert}
        />
      )}

      <RateJobPopup />
    </div>
  );
}