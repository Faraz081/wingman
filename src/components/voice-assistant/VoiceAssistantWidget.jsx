import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import {
  sharedRequestStore,
  buildSharedRequestData,
} from '../../services/sharedRequestStore';
import {
  Mic,
  MicOff,
  Square,
  Send,
  X,
  Phone,
  MessageCircle,
  AlertTriangle,
  MapPin,
  Car,
  CheckCircle2,
  RefreshCw,
  Sparkles,
  Volume2,
  VolumeX,
  ShieldAlert,
  Edit3,
  ArrowRight,
  Info
} from 'lucide-react';
import {
  handleUserInput,
  INITIAL_STATE,
  getStepDefinition,
  assertStepChipsMatch,
  STEPS,
  SUBSTEPS,
  INTENTS,
  PLACEHOLDERS,
} from '../../services/aiAssistantService';
import './VoiceAssistantWidget.css';

export default function VoiceAssistantWidget() {
  const navigate = useNavigate();
  const location = useLocation();

  // Widget Open/Close
  const [isOpen, setIsOpen] = useState(false);
  const [language, setLanguage] = useState('en'); // 'en' | 'ur'

  // Detect whether live chat drawer is currently open on dashboard
  const [isChatOpen, setIsChatOpen] = useState(false);
  useEffect(() => {
    const checkChat = () => {
      setIsChatOpen(Boolean(document.querySelector('.gh-chat-drawer')));
    };
    const observer = new MutationObserver(checkChat);
    observer.observe(document.body, { childList: true, subtree: true });
    checkChat();
    return () => observer.disconnect();
  }, []);

  // Dispatch guard to prevent double-tap or repeated voice command
  const [isDispatching, setIsDispatching] = useState(false);
  const isDispatchingRef = useRef(false);

  // Voice & State Machine: 'idle' | 'listening' | 'thinking' | 'speaking' | 'error' | 'mic-denied'
  const [voiceState, setVoiceState] = useState('idle');
  const [errorMessage, setErrorMessage] = useState('');
  const [liveTranscript, setLiveTranscript] = useState('');
  const [textInput, setTextInput] = useState('');
  const [isMicSupported, setIsMicSupported] = useState(true);
  const [micExplanationShown, setMicExplanationShown] = useState(false);
  const [showMicPrompt, setShowMicPrompt] = useState(false);
  const [ttsEnabled, setTtsEnabled] = useState(true);

  // Unified State Machine State (Single Source of Truth)
  const [assistantState, setAssistantState] = useState(() => {
    const initDef = getStepDefinition(STEPS.PROBLEM, null, 'en', {});
    return {
      ...INITIAL_STATE,
      language: 'en',
      quickReplies: initDef.quickReplies,
      placeholder: initDef.placeholder,
    };
  });

  // Conversation & Flow State
  const [messages, setMessages] = useState([]);
  const [quickReplies, setQuickReplies] = useState(() => {
    return getStepDefinition(STEPS.PROBLEM, null, 'en', {}).quickReplies;
  });
  const [isLocating, setIsLocating] = useState(false);
  const [summaryData, setSummaryData] = useState(null);

  // References to guarantee zero stale state closures across async events
  const assistantStateRef = useRef(assistantState);
  assistantStateRef.current = assistantState;

  const isOpenRef = useRef(isOpen);
  isOpenRef.current = isOpen;

  const voiceStateRef = useRef(voiceState);
  voiceStateRef.current = voiceState;

  const isProcessingRef = useRef(false);
  const lastActionTimeRef = useRef(0);
  const micAllowedRef = useRef(false);
  const recognitionRef = useRef(null);
  const messagesEndRef = useRef(null);
  const widgetPanelRef = useRef(null);
  const messagesContainerRef = useRef(null);
  const textInputRef = useRef(null);
  const speechUtteranceRef = useRef(null);

  const isUrdu = language === 'ur';
  const currentStep = assistantState.currentStep;
  const collectedData = assistantState.collectedData;
  const [availableVoices, setAvailableVoices] = useState([]);

  // Single source of truth step definition for current step
  const currentStepDef = getStepDefinition(
    assistantState.currentStep,
    assistantState.currentSubStep,
    language,
    assistantState.collectedData
  );

  // Requirement 8: On every step change, assert that chips shown belong to the step whose question is displayed
  useEffect(() => {
    if (isOpen) {
      const lastBotMsg = [...messages].reverse().find((m) => m.role === 'assistant');
      assertStepChipsMatch(
        assistantState.currentStep,
        assistantState.currentSubStep,
        lastBotMsg?.content || '',
        quickReplies,
        language,
        assistantState.collectedData
      );
    }
  }, [
    assistantState.currentStep,
    assistantState.currentSubStep,
    quickReplies,
    language,
    messages,
    isOpen,
  ]);

  // Check Web Speech API support and preload available system voices
  useEffect(() => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setIsMicSupported(false);
    }

    if (typeof window !== 'undefined' && window.speechSynthesis) {
      const loadVoices = () => {
        const v = window.speechSynthesis.getVoices();
        if (v && v.length > 0) {
          setAvailableVoices(v);
        }
      };

      loadVoices();
      window.speechSynthesis.onvoiceschanged = loadVoices;

      return () => {
        if (window.speechSynthesis) {
          window.speechSynthesis.onvoiceschanged = null;
        }
      };
    }
  }, []);

  // Helper to find best matching voice for a given language
  const findBestVoice = (lang, voicesList) => {
    const voices =
      voicesList && voicesList.length > 0
        ? voicesList
        : (typeof window !== 'undefined' && window.speechSynthesis
          ? window.speechSynthesis.getVoices()
          : []);

    if (!voices || voices.length === 0) return null;

    if (lang === 'ur') {
      const exactUrdu = voices.find(
        (v) =>
          (v.lang && v.lang.toLowerCase().startsWith('ur')) ||
          (v.name && v.name.toLowerCase().includes('urdu')) ||
          (v.name && v.name.toLowerCase().includes('uzma')) ||
          (v.name && v.name.toLowerCase().includes('asad'))
      );
      if (exactUrdu) return { voice: exactUrdu, isNativeUrdu: true };

      const southAsianVoice = voices.find(
        (v) =>
          (v.lang &&
            (v.lang.toLowerCase().startsWith('hi') ||
              v.lang.toLowerCase().startsWith('pa'))) ||
          (v.name &&
            (v.name.toLowerCase().includes('hindi') ||
              v.name.toLowerCase().includes('punjabi') ||
              v.name.toLowerCase().includes('kalpana') ||
              v.name.toLowerCase().includes('hemant')))
      );
      if (southAsianVoice)
        return { voice: southAsianVoice, isNativeUrdu: false, isSouthAsian: true };

      const defaultVoice = voices.find((v) => v.default) || voices[0];
      return { voice: defaultVoice, isNativeUrdu: false, isSouthAsian: false };
    } else {
      const englishVoice =
        voices.find(
          (v) =>
            v.lang &&
            (v.lang.toLowerCase().startsWith('en-us') ||
              v.lang.toLowerCase().startsWith('en-gb') ||
              v.lang.toLowerCase().startsWith('en'))
        ) || voices[0];
      return { voice: englishVoice, isNativeUrdu: false };
    }
  };

  // Helper for Roman Urdu phonetic fallback for systems without Urdu TTS voice installed
  const getRomanUrduPhonetic = (text) => {
    if (!text) return '';
    if (text.includes('کیا مسئلہ پیش آیا ہے') || text.includes('کیا مسئلہ ہے') || text.includes('ونگ مین اسسٹنٹ')) {
      return 'Salam! Main aap ka Wingman assistant hoon. Aap ki gaari ke saath kya masla pesh aaya hai?';
    }
    if (text.includes('کس جگہ یا شاہراہ')) {
      return 'Samajh gaya. Aap is waqt kis jagah ya highway par mojood hain?';
    }
    if (text.includes('گاڑی کی قسم') || text.includes('گاڑی کا ماڈل')) {
      return 'Location noted. Aap ki gaari ki type kya hai? Jaise Car, Motorcycle, Rickshaw, Van ya Truck?';
    }
    if (text.includes('فون نمبر') || text.includes('رابطہ نمبر')) {
      return 'Shukriya! Dispatched mechanic aap se kis mobile number par fori raabta kar sakta hai? Jaise 0300-1234567';
    }
    if (text.includes('خلاصہ تیار ہے') || text.includes('تصدیق کریں')) {
      return 'Bohat shukriya! Aap ki request summary tayyar hai. Barah e karam tasdeeq karein taake verified mechanic dispatch kiya ja sake.';
    }
    if (text.includes('دوسرے طریقے سے') || text.includes('آپشن میں سے انتخاب')) {
      return 'Aayein ise doosray tareeqay se kartay hain. Option select karein ya call karein.';
    }
    if (text.includes('ہنگامی انتباہ')) {
      return 'Emergency Alert: Barah e karam mehfooz jagah par jaayein aur Rescue 1122 par call karein.';
    }
    if (text.includes('قیمت پہلے سے طے شدہ')) {
      return 'Wingman par rates upfront aur transparent hain. Aam visit 1,500 se 3,500 rupees tak hota hai.';
    }
    if (text.includes('18 منٹ کے اندر')) {
      return 'Wingman aap ko qareebi verified mechanic se 18 minute ke andar connect karta hai.';
    }
    if (text.includes('نادرا بائیو میٹرک')) {
      return 'Tamaam mechanics NADRA biometric aur police verified hain. Aap ki safety mehfooz hai.';
    }
    if (text.includes('دوبارہ شروع')) {
      return 'Hum dobara shuru kar rahe hain. Aap ki gaari ke saath kya masla hai?';
    }
    return text;
  };

  // Schedule mic restart safely after assistant speech or fallback appearance (Requirement 9)
  const scheduleMicRestart = (targetNextState) => {
    const stateToCheck = targetNextState || assistantStateRef.current;
    if (
      !isOpenRef.current ||
      !isMicSupported ||
      !micAllowedRef.current ||
      stateToCheck.currentStep === STEPS.SUMMARY ||
      stateToCheck.currentStep === STEPS.CANCEL ||
      stateToCheck.isEmergency
    ) {
      return;
    }

    setTimeout(() => {
      if (
        isOpenRef.current &&
        micAllowedRef.current &&
        voiceStateRef.current === 'idle'
      ) {
        executeSpeechRecognition();
      }
    }, 280);
  };

  // ── Speech Synthesis (TTS) ──
  const speakText = (text, lang, customPhonetic = null, targetNextState = null) => {
    if (typeof window === 'undefined') return;

    if (!ttsEnabled || !window.speechSynthesis) {
      scheduleMicRestart(targetNextState);
      return;
    }

    try {
      window.speechSynthesis.cancel();
    } catch { }

    setTimeout(() => {
      try {
        if (window.speechSynthesis.paused) {
          window.speechSynthesis.resume();
        }

        const isUrduLang = lang === 'ur';
        const bestVoiceObj = findBestVoice(lang, availableVoices);
        const selectedVoice = bestVoiceObj?.voice || null;
        const isNativeUrdu = bestVoiceObj?.isNativeUrdu;

        let textToSpeak = text;
        if (isUrduLang && !isNativeUrdu) {
          textToSpeak = customPhonetic || getRomanUrduPhonetic(text);
        } else if (!isUrduLang && customPhonetic) {
          textToSpeak = customPhonetic;
        }

        // Clean markdown and alert symbols for natural speech
        const cleanText = textToSpeak
          .replace(/[#*`_~]/g, '')
          .replace(/⚠️/g, 'Warning: ')
          .replace(/📍/g, '')
          .replace(/🔒/g, '')
          .replace(/\[.*?\]/g, (m) => m.replace(/[\[\]]/g, ''));

        const utterance = new SpeechSynthesisUtterance(cleanText);

        if (isUrduLang) {
          if (isNativeUrdu && selectedVoice) {
            utterance.voice = selectedVoice;
            utterance.lang = selectedVoice.lang || 'ur-PK';
          } else if (bestVoiceObj?.isSouthAsian && selectedVoice) {
            utterance.voice = selectedVoice;
            utterance.lang = selectedVoice.lang;
          } else {
            if (selectedVoice) utterance.voice = selectedVoice;
            utterance.lang = selectedVoice?.lang || 'en-US';
          }
        } else {
          if (selectedVoice) utterance.voice = selectedVoice;
          utterance.lang = selectedVoice?.lang || 'en-US';
        }

        utterance.rate = isUrduLang ? 0.95 : 1.0;
        utterance.pitch = 1.0;

        utterance.onstart = () => {
          setVoiceState('speaking');
        };

        utterance.onend = () => {
          setVoiceState('idle');
          scheduleMicRestart(targetNextState);
        };

        utterance.onerror = (e) => {
          console.warn('SpeechSynthesis error:', e);
          setVoiceState('idle');
          scheduleMicRestart(targetNextState);
        };

        speechUtteranceRef.current = utterance;
        window.speechSynthesis.speak(utterance);
      } catch (err) {
        console.warn('Speech synthesis exception:', err);
        setVoiceState('idle');
        scheduleMicRestart(targetNextState);
      }
    }, 60);
  };

  // Reset all conversational and collected state to a clean slate
  const resetToFreshStart = (targetLang = language) => {
    stopSpeaking();
    stopListening();

    const stepDef = getStepDefinition(STEPS.PROBLEM, null, targetLang, {});
    const freshState = {
      ...INITIAL_STATE,
      currentStep: STEPS.PROBLEM,
      currentSubStep: null,
      attempts: { problem: 0, location: 0, vehicle: 0, vehicleType: 0, vehicleModel: 0, phone: 0 },
      collectedData: { problem: '', problemKey: '', location: '', vehicle: '', vehicleType: '', vehicleModel: '', phone: '' },
      language: targetLang,
      showFallback: false,
      quickReplies: stepDef.quickReplies,
      placeholder: stepDef.placeholder,
    };
    assistantStateRef.current = freshState;
    setAssistantState(freshState);

    setSummaryData(null);
    setErrorMessage('');
    setTextInput('');
    setLiveTranscript('');
    setVoiceState('idle');

    setMessages([
      {
        id: `msg-${Date.now()}`,
        role: 'assistant',
        content: stepDef.replyText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
    setQuickReplies(stepDef.quickReplies);

    // Play greeting if TTS is enabled
    if (ttsEnabled && typeof window !== 'undefined' && window.speechSynthesis) {
      speakText(stepDef.replyText, targetLang, stepDef.phoneticText, freshState);
    }
  };

  // Ensure every time the panel opens, it always starts completely fresh
  useEffect(() => {
    if (isOpen) {
      resetToFreshStart(language);
    }
  }, [isOpen]);

  // Auto-scroll conversation to bottom smoothly
  useEffect(() => {
    const timer = setTimeout(() => {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }, 60);
    return () => clearTimeout(timer);
  }, [messages, liveTranscript, voiceState, currentStep]);

  // Keyboard navigation & accessibility (ESC to close)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        handleClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  // Clean up speech recognition & synthesis on unmount
  useEffect(() => {
    return () => {
      stopListening();
      stopSpeaking();
    };
  }, []);

  // Guarantee mouse-wheel and touchpad scrolling inside assistant panel on desktop/laptops
  useEffect(() => {
    const panel = widgetPanelRef.current;
    if (!panel || !isOpen) return;

    const handleWheel = (e) => {
      // 1. Isolate wheel event from bubbling to window (prevents external smooth scroll interference)
      e.stopPropagation();

      const messagesEl = messagesContainerRef.current;
      if (!messagesEl) return;

      // 2. If the user scrolls while hovering over header/footer/background,
      // direct the vertical scroll delta into the messages container
      if (!messagesEl.contains(e.target)) {
        messagesEl.scrollTop += e.deltaY;
      }
    };

    panel.addEventListener('wheel', handleWheel, { passive: true });
    return () => {
      panel.removeEventListener('wheel', handleWheel);
    };
  }, [isOpen]);

  const stopSpeaking = () => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
      } catch { }
    }
    if (voiceState === 'speaking') {
      setVoiceState('idle');
    }
  };

  // ── Speech Recognition (STT) ──
  const startListening = () => {
    stopSpeaking();

    if (!micExplanationShown) {
      setShowMicPrompt(true);
      return;
    }

    micAllowedRef.current = true;
    executeSpeechRecognition();
  };

  const confirmMicAccessAndListen = () => {
    micAllowedRef.current = true;
    setMicExplanationShown(true);
    setShowMicPrompt(false);
    executeSpeechRecognition();
  };

  const executeSpeechRecognition = () => {
    const SpeechRecognition =
      window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setIsMicSupported(false);
      setErrorMessage(
        isUrdu
          ? 'آپ کا براؤزر آواز کی شناخت کو سپورٹ نہیں کرتا۔ برائے مہربانی لکھ کر جواب دیں۔'
          : 'Speech recognition is not supported in this browser. Please type below.'
      );
      setVoiceState('error');
      return;
    }

    try {
      // Abort and unbind any existing recognition instance to prevent reusing stale transcripts
      if (recognitionRef.current) {
        try {
          recognitionRef.current.onresult = null;
          recognitionRef.current.onerror = null;
          recognitionRef.current.onend = null;
          recognitionRef.current.abort();
        } catch { }
        recognitionRef.current = null;
      }

      const recognition = new SpeechRecognition();
      recognition.lang = language === 'ur' ? 'ur-PK' : 'en-US';
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.maxAlternatives = 1;

      recognition.onstart = () => {
        setVoiceState('listening');
        setLiveTranscript('');
        setErrorMessage('');
      };

      recognition.onresult = (event) => {
        let interimTranscript = '';
        let finalTranscript = '';
        let confidence = 1.0;

        for (let i = event.resultIndex; i < event.results.length; ++i) {
          if (event.results[i].isFinal) {
            finalTranscript += event.results[i][0].transcript;
            if (typeof event.results[i][0].confidence === 'number') {
              confidence = event.results[i][0].confidence;
            }
          } else {
            interimTranscript += event.results[i][0].transcript;
          }
        }

        const currentSaid = finalTranscript || interimTranscript;
        setLiveTranscript(currentSaid);

        if (finalTranscript.trim()) {
          const spoken = finalTranscript.trim();
          // Immediately nullify listeners so this instance cannot emit duplicate events
          if (recognitionRef.current) {
            recognitionRef.current.onresult = null;
            recognitionRef.current.onerror = null;
            recognitionRef.current.onend = null;
            try {
              recognitionRef.current.abort();
            } catch { }
            recognitionRef.current = null;
          }
          setLiveTranscript('');
          handleSendMessage(spoken, confidence);
        }
      };

      recognition.onerror = (event) => {
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          micAllowedRef.current = false;
          setVoiceState('mic-denied');
          setErrorMessage(
            isUrdu
              ? 'مائیکروفون کی اجازت نہیں ملی۔ براؤزر کی سیٹنگز سے اجازت دیں یا لکھ کر جواب دیں۔'
              : 'Microphone permission denied. Please allow microphone access in your browser or type your issue.'
          );
        } else if (event.error === 'no-speech') {
          setVoiceState('idle');
          setLiveTranscript('');
        } else {
          setVoiceState('error');
          setErrorMessage(
            isUrdu
              ? `صوتی خرابی: ${event.error}۔ دوبارہ کوشش کریں۔`
              : `Speech error: ${event.error}. Please retry or type below.`
          );
        }
      };

      recognition.onend = () => {
        if (voiceStateRef.current === 'listening') {
          setVoiceState('idle');
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      setVoiceState('error');
      setErrorMessage(err.message || 'Microphone activation failed');
    }
  };

  const stopListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.onresult = null;
        recognitionRef.current.onerror = null;
        recognitionRef.current.onend = null;
        recognitionRef.current.abort();
      } catch { }
      recognitionRef.current = null;
    }
    if (voiceState === 'listening') {
      setVoiceState('idle');
    }
  };

  // Toggle mic action
  const handleMicToggle = () => {
    if (voiceState === 'speaking') {
      stopSpeaking();
      return;
    }

    if (voiceState === 'listening') {
      micAllowedRef.current = false;
      stopListening();
      return;
    }

    micAllowedRef.current = true;
    startListening();
  };

  // ── Edit Specific Step Handler (Requirement 6 & 1) ──
  const handleEditStep = (step) => {
    stopSpeaking();
    stopListening();

    const currentState = assistantStateRef.current;

    // Clear the specific field and reset attempts for that step
    // Requirement 6: If the user goes back and changes the type, clear the previously selected model
    const updatedCollected = {
      ...currentState.collectedData,
      [step]: '',
      ...(step === 'problem' ? { problemKey: '' } : {}),
      ...(step === 'vehicle' ? { vehicleType: '', vehicleModel: '', vehicle: '' } : {}),
    };
    const updatedAttempts = {
      ...currentState.attempts,
      [step]: 0,
      ...(step === 'vehicle' ? { vehicleType: 0, vehicleModel: 0 } : {}),
    };

    const targetSubStep = step === 'vehicle' ? SUBSTEPS.VEHICLE_TYPE : null;
    const stepDef = getStepDefinition(step, targetSubStep, language, updatedCollected);

    const nextState = {
      ...currentState,
      currentStep: step,
      currentSubStep: targetSubStep,
      collectedData: updatedCollected,
      attempts: updatedAttempts,
      showFallback: false,
      fallbackType: null,
      quickReplies: stepDef.quickReplies,
      placeholder: stepDef.placeholder,
    };

    assistantStateRef.current = nextState;
    setAssistantState(nextState);
    setQuickReplies(stepDef.quickReplies);

    const botEditMsg = {
      id: `bot-edit-${Date.now()}`,
      role: 'assistant',
      content: stepDef.replyText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      isLocationPrompt: step === 'location',
    };

    setMessages((prev) => [...prev, botEditMsg]);
    speakText(stepDef.replyText, language, stepDef.phoneticText, nextState);
  };

  // Debounced chip click handler to prevent fast double-tap from skipping steps
  const handleChipClick = (reply) => {
    const now = Date.now();
    if (isProcessingRef.current || now - lastActionTimeRef.current < 400) {
      return;
    }
    if (reply === 'Confirm & Dispatch' || reply === 'درخواست کی تصدیق کریں') {
      handleConfirmAndDispatch();
      return;
    }
    handleSendMessage(reply);
  };

  // ── Unified Send Message Handler (Requirements 1, 2, 3, 5, 8) ──
  // Voice, chips, and typed input all funnel through this identical handler and validator
  const handleSendMessage = (rawText, confidence = 1.0) => {
    const now = Date.now();
    if (isProcessingRef.current || now - lastActionTimeRef.current < 250) {
      return;
    }
    isProcessingRef.current = true;
    lastActionTimeRef.current = now;

    try {
      const text = (rawText !== undefined && rawText !== null ? rawText : textInput).trim();
      if (!text) {
        isProcessingRef.current = false;
        return;
      }

      // Check offline connectivity in browser
      if (typeof window !== 'undefined' && typeof navigator !== 'undefined' && navigator.onLine === false) {
        setErrorMessage(
          isUrdu
            ? 'انٹرنیٹ کنکشن دستیاب نہیں ہے۔ براہ کرم کنکشن چیک کریں یا براہ راست کال کریں۔'
            : 'No internet connection detected. Please check your network or call directly.'
        );
        setVoiceState('error');
        isProcessingRef.current = false;
        return;
      }

      // Requirement 3: Stop active speech and listening immediately so old prompt is not read
      stopSpeaking();
      stopListening();

      setTextInput('');
      setLiveTranscript('');
      setErrorMessage('');

      // Append user message immediately
      const userMsg = {
        id: `usr-${Date.now()}`,
        role: 'user',
        content: text,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };

      setMessages((prev) => [...prev, userMsg]);
      setVoiceState('thinking');

      // Run single state machine reducer handleUserInput synchronously (no stale state)
      const currentState = assistantStateRef.current;
      const nextState = handleUserInput(currentState, text, {
        confidence,
        language,
        debug: true,
      });

      // Synchronously commit updated atomic state
      assistantStateRef.current = nextState;
      setAssistantState(nextState);
      setQuickReplies(nextState.quickReplies || []);

      if (nextState.isSummary) {
        setSummaryData(nextState.collectedData);
      }

      // Voice or typed confirmation in summary step
      if (currentState.currentStep === STEPS.SUMMARY && nextState.extractedValue === 'confirmed') {
        handleConfirmAndDispatch();
        return;
      }

      const botMsg = {
        id: `bot-${Date.now()}`,
        role: 'assistant',
        content: nextState.replyText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isEmergency: nextState.isEmergency,
        isSummary: nextState.isSummary,
        isLocationPrompt: nextState.isLocationPrompt,
        showFallback: nextState.showFallback,
        fallbackType: nextState.fallbackType,
        isCancel: nextState.isCancel,
        isOffTopicLimit: nextState.isOffTopicLimit,
        editableChip: nextState.editableChip || null,
        summary: nextState.isSummary ? nextState.collectedData : null,
      };

      setMessages((prev) => [...prev, botMsg]);
      setVoiceState('idle');

      // Requirement 3: Speak reply and schedule mic restart when reply finishes
      speakText(nextState.replyText, language, nextState.phoneticText, nextState);
    } finally {
      setTimeout(() => {
        isProcessingRef.current = false;
      }, 350);
    }
  };

  // ── Geolocation Handler (Offer device location) ──
  const handleShareLocation = () => {
    if (!navigator.geolocation) {
      handleSendMessage(isUrdu ? 'لاہور رنگ روڈ' : 'Lahore Ring Road');
      return;
    }

    setIsLocating(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setIsLocating(false);
        const { latitude, longitude } = position.coords;
        const formattedLoc = `${latitude.toFixed(4)}° N, ${longitude.toFixed(4)}° E (GPS Location)`;
        handleSendMessage(formattedLoc);
      },
      () => {
        setIsLocating(false);
        // Fallback gracefully
        handleSendMessage(isUrdu ? 'لاہور رنگ روڈ' : 'Lahore Ring Road (GPS unavailable)');
      },
      { timeout: 8000, enableHighAccuracy: true }
    );
  };

  // ── Language Toggle Handler ──
  const toggleLanguage = () => {
    stopSpeaking();
    stopListening();
    const newLang = language === 'en' ? 'ur' : 'en';
    setLanguage(newLang);

    const currentState = assistantStateRef.current;
    const step = currentState.currentStep;
    const subStep = currentState.currentSubStep;
    const stepDef = getStepDefinition(step, subStep, newLang, currentState.collectedData);

    const nextState = {
      ...currentState,
      language: newLang,
      quickReplies: stepDef.quickReplies,
      placeholder: stepDef.placeholder,
    };
    assistantStateRef.current = nextState;
    setAssistantState(nextState);
    setQuickReplies(stepDef.quickReplies);

    setMessages((prev) => [
      ...prev,
      {
        id: `sys-${Date.now()}`,
        role: 'assistant',
        content: stepDef.replyText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        isLocationPrompt: step === STEPS.LOCATION,
      },
    ]);

    speakText(stepDef.replyText, newLang, stepDef.phoneticText, nextState);
  };

  // ── Reset & Restart Flow ──
  const handleRestart = () => {
    resetToFreshStart(language);
  };

  // ── Confirm & Transfer to GetHelp Request Form ──
  const handleConfirmAndDispatch = () => {
    if (isDispatchingRef.current) return;
    isDispatchingRef.current = true;
    setIsDispatching(true);

    const data = summaryData || collectedData;
    const sharedData = buildSharedRequestData(data);

    // Write confirmed answers to shared request state (shared store + sessionStorage with try/catch)
    sharedRequestStore.set(sharedData);

    const isAlreadyOnGetHelp = location.pathname === '/get-help';

    // Navigate using router if not already on /get-help (no full page reload)
    if (!isAlreadyOnGetHelp) {
      navigate(
        `/get-help?step=${sharedData.currentStep}&service=${encodeURIComponent(sharedData.selectedSlug)}`
      );
    }

    // Close assistant panel after navigation
    handleClose();

    // Move focus to step 5 heading for accessibility
    setTimeout(() => {
      const heading = document.getElementById('gh-step-5-heading');
      if (heading) {
        heading.focus();
      }
      isDispatchingRef.current = false;
      setIsDispatching(false);
    }, 350);
  };

  const handleClose = () => {
    stopSpeaking();
    stopListening();
    setIsOpen(false);

    // Clear all state so that opening again is always a 100% fresh start
    setMessages([]);
    const stepDef = getStepDefinition(STEPS.PROBLEM, null, language, {});
    const freshState = {
      ...INITIAL_STATE,
      currentStep: STEPS.PROBLEM,
      currentSubStep: null,
      attempts: { problem: 0, location: 0, vehicle: 0, vehicleType: 0, vehicleModel: 0, phone: 0 },
      collectedData: { problem: '', problemKey: '', location: '', vehicle: '', vehicleType: '', vehicleModel: '', phone: '' },
      language,
      showFallback: false,
      quickReplies: stepDef.quickReplies,
      placeholder: stepDef.placeholder,
    };
    assistantStateRef.current = freshState;
    setAssistantState(freshState);
    setQuickReplies(stepDef.quickReplies);
    setSummaryData(null);
    setErrorMessage('');
    setTextInput('');
    setLiveTranscript('');
    setVoiceState('idle');
  };

  const handleToggleLauncher = () => {
    if (isOpen) {
      handleClose();
    } else {
      setIsOpen(true);
    }
  };

  if (isChatOpen) {
    return null;
  }

  return (
    <>
      {/* ── 1. Floating Assistant Launcher Button (Fixed Bottom-Right on all pages) ── */}
      <div className="wm-voice-launcher-wrap">
        <button
          type="button"
          onClick={handleToggleLauncher}
          className={`wm-voice-launcher ${isOpen ? 'is-active' : ''}`}
          aria-label={isOpen ? "Close Wingman Assistant" : "Open Wingman Voice Assistant"}
          aria-expanded={isOpen}
        >
          {isOpen ? (
            <X size={24} className="wm-launcher-icon" />
          ) : (
            <>
              <div className="wm-launcher-pulse-ring" />
              <div className="wm-launcher-core">
                <Mic size={22} className="wm-launcher-mic-icon" />
              </div>
              <span className="wm-launcher-badge">AI</span>
            </>
          )}
        </button>

        {/* Subtle Tooltip Label */}
        {!isOpen && (
          <div className="wm-voice-launcher-tooltip" role="tooltip">
            <span className="wm-tooltip-dot" />
            <span>Voice Assistant</span>
          </div>
        )}
      </div>

      {/* ── 2. Assistant Panel (Mobile Full-Screen, Desktop ~380px Card) ── */}
      {isOpen && (
        <aside
          ref={widgetPanelRef}
          className="wm-voice-panel"
          dir={isUrdu ? 'rtl' : 'ltr'}
          aria-label="Wingman Voice Assistant"
          role="dialog"
          aria-modal="true"
          data-lenis-prevent="true"
          data-lenis-prevent-wheel="true"
          data-lenis-prevent-touch="true"
        >
          {/* Header */}
          <header className="wm-voice-header">
            <div className="wm-voice-header__info">
              <div className="wm-voice-avatar-wrap">
                <Sparkles size={16} className="wm-voice-avatar-icon" />
                <span className="wm-voice-online-dot" />
              </div>
              <div>
                <h2 className="wm-voice-title">
                  {isUrdu ? 'ونگ مین وائس اسسٹنٹ' : 'Wingman Assistant'}
                </h2>
                <div className="wm-voice-subtitle">
                  <span className="wm-status-indicator" />
                  <span>
                    {voiceState === 'listening'
                      ? (isUrdu ? 'سن رہا ہے...' : 'Listening...')
                      : voiceState === 'speaking'
                        ? (isUrdu ? 'بول رہا ہے...' : 'Speaking...')
                        : voiceState === 'thinking'
                          ? (isUrdu ? 'سوچ رہا ہے...' : 'Thinking...')
                          : (isUrdu ? 'آن لائن • آواز تیار' : 'Online • Voice Ready')}
                  </span>
                </div>
              </div>
            </div>

            <div className="wm-voice-header__actions">
              {/* TTS Mute/Unmute Toggle */}
              <button
                type="button"
                onClick={() => {
                  if (ttsEnabled) stopSpeaking();
                  setTtsEnabled(!ttsEnabled);
                }}
                className={`wm-voice-btn-icon ${!ttsEnabled ? 'is-muted' : ''}`}
                title={ttsEnabled ? "Mute Voice Replies" : "Enable Voice Replies"}
                aria-label={ttsEnabled ? "Mute Voice Replies" : "Enable Voice Replies"}
              >
                {ttsEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
              </button>

              {/* Language Switcher Pill */}
              <button
                type="button"
                onClick={toggleLanguage}
                className="wm-lang-switch-btn"
                aria-label="Switch Language between English and Urdu"
              >
                <span className={!isUrdu ? 'active-lang' : ''}>EN</span>
                <span className="wm-lang-sep">/</span>
                <span className={isUrdu ? 'active-lang' : ''}>اردو</span>
              </button>

              {/* Close Button */}
              <button
                type="button"
                onClick={handleClose}
                className="wm-voice-btn-icon wm-close-btn"
                aria-label="Close Assistant Panel"
              >
                <X size={18} />
              </button>
            </div>
          </header>




          {/* Microphone Access Explanation Dialog (Triggered on first tap) */}
          {showMicPrompt && (
            <div className="wm-mic-permission-prompt" role="alert">
              <div className="wm-prompt-content">
                <Info size={18} className="wm-prompt-icon" />
                <p>
                  {isUrdu
                    ? 'ہینڈز فری صوتی مدد کے لیے مائیکروفون کی اجازت درکار ہے۔'
                    : 'Microphone access is needed for hands-free roadside voice assistance.'}
                </p>
              </div>
              <div className="wm-prompt-actions">
                <button
                  type="button"
                  onClick={confirmMicAccessAndListen}
                  className="wm-prompt-btn wm-prompt-btn--confirm"
                >
                  {isUrdu ? 'اجازت دیں اور بولیں' : 'Allow & Speak'}
                </button>
                <button
                  type="button"
                  onClick={() => setShowMicPrompt(false)}
                  className="wm-prompt-btn wm-prompt-btn--cancel"
                >
                  {isUrdu ? 'منسوخ کریں' : 'Cancel'}
                </button>
              </div>
            </div>
          )}

          {/* Permission Denied Notice */}
          {voiceState === 'mic-denied' && (
            <div className="wm-voice-alert-box wm-alert-denied">
              <ShieldAlert size={16} className="wm-alert-icon" />
              <div className="wm-alert-text">
                <strong>{isUrdu ? 'مائیکروفون بند ہے' : 'Microphone Blocked'}</strong>
                <p>{errorMessage}</p>
                <button
                  type="button"
                  onClick={() => {
                    setVoiceState('idle');
                    textInputRef.current?.focus();
                  }}
                  className="wm-alert-action-btn"
                >
                  {isUrdu ? 'لکھ کر جواب دیں' : 'Switch to typing'}
                </button>
              </div>
            </div>
          )}

          {/* General Error Notice */}
          {voiceState === 'error' && (
            <div className="wm-voice-alert-box wm-alert-error">
              <AlertTriangle size={16} className="wm-alert-icon" />
              <div className="wm-alert-text">
                <p>{errorMessage}</p>
                <div className="wm-alert-btns-row">
                  <button
                    type="button"
                    onClick={() => {
                      setVoiceState('idle');
                      setErrorMessage('');
                    }}
                    className="wm-alert-retry-btn"
                  >
                    <RefreshCw size={13} />
                    <span>{isUrdu ? 'دوبارہ کوشش' : 'Retry'}</span>
                  </button>
                  <a href="tel:03009464626" className="wm-alert-call-btn">
                    <Phone size={13} />
                    <span>{isUrdu ? 'کال کریں' : 'Call Dispatch'}</span>
                  </a>
                </div>
              </div>
            </div>
          )}

          {/* ── Conversation Stream ── */}
          <div
            ref={messagesContainerRef}
            className="wm-voice-messages"
            role="log"
            aria-live="polite"
            data-lenis-prevent="true"
            data-lenis-prevent-wheel="true"
            data-lenis-prevent-touch="true"
          >
            {messages.map((msg) => {
              if (msg.isSummary && msg.summary) {
                return (
                  <div key={msg.id} className="wm-msg-row wm-msg-row--summary">
                    <div className="wm-summary-card">
                      <div className="wm-summary-card__header">
                        <div className="wm-summary-check-wrap">
                          <CheckCircle2 size={18} className="wm-summary-check-icon" />
                        </div>
                        <div>
                          <h4>{isUrdu ? 'امدادی درخواست کا خلاصہ' : 'Assistance Summary'}</h4>
                          <span className="wm-summary-card__subtitle">
                            {isUrdu ? 'روانگی سے پہلے تمام تفصیلات کی تصدیق کریں' : 'Review and confirm your dispatch request'}
                          </span>
                        </div>
                      </div>

                      <div className="wm-summary-details">
                        <div className="wm-summary-item">
                          <div className="wm-summary-item-left">
                            <AlertTriangle size={14} className="wm-summary-field-icon" />
                            <span className="wm-summary-lbl">{isUrdu ? 'مسئلہ:' : 'Problem:'}</span>
                          </div>
                          <span className="wm-summary-val">
                            <span>{msg.summary.problem || 'Roadside Assistance'}</span>
                            <button
                              type="button"
                              onClick={() => handleEditStep('problem')}
                              className="wm-summary-edit-btn"
                              title={isUrdu ? 'مسئلہ تبدیل کریں' : 'Edit Problem'}
                              aria-label="Edit Problem"
                            >
                              <Edit3 size={11} />
                            </button>
                          </span>
                        </div>

                        <div className="wm-summary-item">
                          <div className="wm-summary-item-left">
                            <MapPin size={14} className="wm-summary-field-icon" />
                            <span className="wm-summary-lbl">{isUrdu ? 'مقام:' : 'Location:'}</span>
                          </div>
                          <span className="wm-summary-val">
                            <span>{msg.summary.location || 'Pending location'}</span>
                            <button
                              type="button"
                              onClick={() => handleEditStep('location')}
                              className="wm-summary-edit-btn"
                              title={isUrdu ? 'مقام تبدیل کریں' : 'Edit Location'}
                              aria-label="Edit Location"
                            >
                              <Edit3 size={11} />
                            </button>
                          </span>
                        </div>

                        <div className="wm-summary-item">
                          <div className="wm-summary-item-left">
                            <Car size={14} className="wm-summary-field-icon" />
                            <span className="wm-summary-lbl">{isUrdu ? 'گاڑی:' : 'Vehicle:'}</span>
                          </div>
                          <span className="wm-summary-val">
                            <span>{msg.summary.vehicle || 'Standard Vehicle'}</span>
                            <button
                              type="button"
                              onClick={() => handleEditStep('vehicle')}
                              className="wm-summary-edit-btn"
                              title={isUrdu ? 'گاڑی تبدیل کریں' : 'Edit Vehicle'}
                              aria-label="Edit Vehicle"
                            >
                              <Edit3 size={11} />
                            </button>
                          </span>
                        </div>

                        <div className="wm-summary-item">
                          <div className="wm-summary-item-left">
                            <Phone size={14} className="wm-summary-field-icon" />
                            <span className="wm-summary-lbl">{isUrdu ? 'رابطہ نمبر:' : 'Contact Phone:'}</span>
                          </div>
                          <span className="wm-summary-val">
                            <span>{msg.summary.phone || PLACEHOLDERS.PHONE}</span>
                            <button
                              type="button"
                              onClick={() => handleEditStep('phone')}
                              className="wm-summary-edit-btn"
                              title={isUrdu ? 'فون تبدیل کریں' : 'Edit Phone'}
                              aria-label="Edit Phone"
                            >
                              <Edit3 size={11} />
                            </button>
                          </span>
                        </div>
                      </div>

                      <div className="wm-summary-actions">
                        <button
                          type="button"
                          onClick={handleConfirmAndDispatch}
                          disabled={isDispatching}
                          className={`wm-summary-btn wm-summary-btn--confirm ${isDispatching ? 'is-disabled' : ''}`}
                        >
                          <span>
                            {isDispatching
                              ? (isUrdu ? 'بھیجا جا رہا ہے...' : 'Dispatching...')
                              : (isUrdu ? 'تصدیق اور مکینک طلب کریں' : 'Confirm & Dispatch')}
                          </span>
                          <ArrowRight size={15} />
                        </button>
                        <button
                          type="button"
                          onClick={handleRestart}
                          className="wm-summary-btn wm-summary-btn--edit"
                        >
                          <Edit3 size={14} />
                          <span>{isUrdu ? 'تفصیلات تبدیل کریں' : 'Edit details / Restart'}</span>
                        </button>
                      </div>

                      <div className="wm-msg-time wm-summary-time">{msg.timestamp}</div>
                    </div>
                  </div>
                );
              }

              return (
                <div
                  key={msg.id}
                  className={`wm-msg-row ${msg.role === 'user' ? 'wm-msg-user' : 'wm-msg-assistant'}`}
                >
                  <div className="wm-msg-bubble">
                    {msg.isEmergency && (
                      <div className="wm-msg-emergency-badge">
                        <AlertTriangle size={14} />
                        <span>{isUrdu ? 'ہنگامی رہنمائی' : 'Emergency Priority'}</span>
                      </div>
                    )}

                    <div className="wm-msg-content">{msg.content}</div>

                    {/* Editable Chip for last valid answer (Requirement 9) */}
                    {msg.editableChip && (
                      <div className="wm-msg-chip-wrap">
                        <button
                          type="button"
                          onClick={() => handleEditStep(msg.editableChip.step)}
                          className="wm-editable-step-chip"
                          title={isUrdu ? 'تبدیل کرنے کے لیے کلک کریں' : 'Click to edit this detail'}
                          aria-label={`Edit ${msg.editableChip.label}`}
                        >
                          <span>{msg.editableChip.label}</span>
                          <Edit3 size={11} className="wm-chip-edit-icon" />
                        </button>
                      </div>
                    )}

                    {/* Location Share Action */}
                    {msg.isLocationPrompt && (
                      <div className="wm-msg-action-chip-wrap">
                        <button
                          type="button"
                          onClick={handleShareLocation}
                          disabled={isLocating}
                          className="wm-location-share-btn"
                        >
                          <MapPin size={14} />
                          <span>
                            {isLocating
                              ? (isUrdu ? 'لوکیشن حاصل ہو رہی ہے...' : 'Fetching GPS...')
                              : (isUrdu ? '📍 میری لائیو لوکیشن بھیجیں' : '📍 Share Current Location')}
                          </span>
                        </button>
                      </div>
                    )}

                    {/* Fallback Contact Action Buttons (Requirement 10 & 11) */}
                    {(msg.showFallback || msg.isCancel || msg.isOffTopicLimit) && (
                      <div className="wm-fallback-actions">
                        <a href="tel:03009464626" className="wm-fallback-btn wm-fallback-btn--call">
                          <Phone size={13} />
                          <span>{isUrdu ? 'کال کریں' : 'Call 0300-WINGMAN'}</span>
                        </a>
                        <a
                          href="https://wa.me/923009464626"
                          target="_blank"
                          rel="noopener noreferrer"
                          className="wm-fallback-btn wm-fallback-btn--whatsapp"
                        >
                          <MessageCircle size={13} />
                          <span>{isUrdu ? 'واٹس ایپ' : 'WhatsApp'}</span>
                        </a>
                      </div>
                    )}

                    {/* Emergency Safety Action Buttons (Requirement 4) */}
                    {msg.isEmergency && (
                      <div className="wm-fallback-actions wm-emergency-actions">
                        <a href="tel:1122" className="wm-fallback-btn wm-fallback-btn--emergency">
                          <Phone size={13} />
                          <span>{isUrdu ? '1122 ریسکیو کال کریں' : 'Call 1122 Rescue'}</span>
                        </a>
                        <a href="tel:130" className="wm-fallback-btn wm-fallback-btn--police">
                          <ShieldAlert size={13} />
                          <span>{isUrdu ? '130 موٹروے پولیس' : '130 Motorway Police'}</span>
                        </a>
                      </div>
                    )}

                    <div className="wm-msg-time">{msg.timestamp}</div>
                  </div>
                </div>
              );
            })}

            {/* Live Transcript Display While Speaking/Recognizing */}
            {voiceState === 'listening' && (
              <div className="wm-msg-row wm-msg-user wm-live-transcript-row">
                <div className="wm-msg-bubble wm-live-transcript-bubble">
                  <span className="wm-live-pulsing-dot" />
                  <span className="wm-live-text">
                    {liveTranscript || (isUrdu ? 'آپ کی آواز سن رہا ہے...' : 'Listening to you speak...')}
                  </span>
                </div>
              </div>
            )}

            {/* Thinking Indicator */}
            {voiceState === 'thinking' && (
              <div className="wm-msg-row wm-msg-assistant">
                <div className="wm-msg-bubble wm-thinking-bubble">
                  <span className="wm-thinking-dot" />
                  <span className="wm-thinking-dot" />
                  <span className="wm-thinking-dot" />
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Quick-Reply Chips (Hidden on summary step so they don't cover summary buttons) */}
          {quickReplies.length > 0 && voiceState !== 'thinking' && currentStep !== 'summary' && (
            <div
              className="wm-quick-replies-tray"
              aria-label="Quick reply options"
              data-lenis-prevent="true"
              data-lenis-prevent-wheel="true"
            >
              {quickReplies.map((reply, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => handleChipClick(reply)}
                  disabled={voiceState === 'thinking'}
                  className="wm-quick-reply-chip"
                >
                  {reply}
                </button>
              ))}
            </div>
          )}

          {/* ── Controls & Input Area ── */}
          <footer className="wm-voice-controls">
            {/* Live Audio Visualizer Waveform Bar (When listening) */}
            {voiceState === 'listening' && (
              <div className="wm-audio-visualizer-bar" aria-label="Listening audio waveform">
                <span className="wm-wave-bar" />
                <span className="wm-wave-bar" />
                <span className="wm-wave-bar" />
                <span className="wm-wave-bar" />
                <span className="wm-wave-bar" />
                <span className="wm-wave-status-text">
                  {isUrdu ? 'بولیں، میں سن رہا ہوں...' : 'Speak now, listening...'}
                </span>
              </div>
            )}

            {/* Large Microphone Center Action Bar */}
            <div className="wm-mic-control-bar">
              {/* If Speaking: Show Direct Stop Button */}
              {voiceState === 'speaking' ? (
                <button
                  type="button"
                  onClick={stopSpeaking}
                  className="wm-mic-button wm-mic-button--speaking"
                  aria-label="Stop Assistant Speaking"
                >
                  <Square size={20} fill="currentColor" />
                  <span>{isUrdu ? 'روکیں' : 'Stop Speaking'}</span>
                </button>
              ) : isMicSupported ? (
                /* Primary Large Microphone Button */
                <button
                  type="button"
                  onClick={handleMicToggle}
                  className={`wm-mic-button ${voiceState === 'listening' ? 'wm-mic-button--listening' : ''
                    }`}
                  aria-label={
                    voiceState === 'listening' ? 'Stop Listening' : 'Tap to Speak'
                  }
                >
                  {voiceState === 'listening' ? (
                    <MicOff size={22} className="wm-mic-icon-pulse" />
                  ) : (
                    <Mic size={22} />
                  )}
                  <span>
                    {voiceState === 'listening'
                      ? (isUrdu ? 'سننا بند کریں' : 'Tap to finish')
                      : (isUrdu ? 'بولنے کے لیے ٹیپ کریں' : 'Tap to Speak')}
                  </span>
                </button>
              ) : (
                /* Mic Unsupported Note */
                <div className="wm-mic-unsupported-note">
                  <MicOff size={16} />
                  <span>{isUrdu ? 'مائیک دستیاب نہیں — نیچے ٹائپ کریں' : 'Microphone unavailable — type below'}</span>
                </div>
              )}
            </div>

            {/* Fallback Text Input Form */}
            <form
              className="wm-text-input-form"
              onSubmit={(e) => {
                e.preventDefault();
                handleSendMessage();
              }}
            >
              <input
                ref={textInputRef}
                type="text"
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                placeholder={currentStepDef.placeholder}
                className="wm-text-input"
                aria-label={isUrdu ? 'مسئلہ لکھیں' : 'Type message'}
                disabled={voiceState === 'thinking'}
              />
              <button
                type="submit"
                disabled={!textInput.trim() || voiceState === 'thinking'}
                className="wm-send-btn"
                aria-label="Send message"
              >
                <Send size={16} />
              </button>
            </form>

            {/* Privacy Note */}
            <div className="wm-privacy-note">
              <span>
                {isUrdu
                  ? '🔒 آواز براہ راست آپ کے براؤزر میں پروسیس ہوتی ہے۔ کوئی ریکارڈنگ محفوظ یا منتقل نہیں کی جاتی۔'
                  : '🔒 Voice processed live in your browser. No voice recordings stored or transmitted.'}
              </span>
            </div>
          </footer>
        </aside>
      )}
    </>
  );
}
