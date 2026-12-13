import { useState, useRef, useCallback, useEffect } from 'react';

export function useVoiceRecorder({ maxDuration = 60 } = {}) {
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  const [error, setError] = useState(null);

  const mediaRecorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const startTimeRef = useRef(0);
  const chosenMimeTypeRef = useRef('');

  // Clean up stream & timer on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
    };
  }, []);

  const getSupportedMimeType = () => {
    if (typeof window === 'undefined' || !window.MediaRecorder) return '';
    const types = [
      'audio/webm;codecs=opus',
      'audio/webm',
      'audio/mp4',
      'audio/aac',
      'audio/ogg;codecs=opus',
    ];
    for (const type of types) {
      if (MediaRecorder.isTypeSupported(type)) {
        return type;
      }
    }
    return '';
  };

  const startRecording = useCallback(async () => {
    setError(null);
    setRecordingDuration(0);
    chunksRef.current = [];

    if (!navigator?.mediaDevices?.getUserMedia) {
      setError('Audio recording is not supported in this browser.');
      return false;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
      streamRef.current = stream;

      const mimeType = getSupportedMimeType();
      chosenMimeTypeRef.current = mimeType || '';
      const options = mimeType ? { mimeType } : undefined;
      const mediaRecorder = new MediaRecorder(stream, options);
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      // Do not pass timeslice (e.g. 250ms); timeslicing breaks MP4/AAC container headers on mobile
      mediaRecorder.start();
      startTimeRef.current = Date.now();
      setIsRecording(true);

      timerRef.current = setInterval(() => {
        const elapsed = Math.round((Date.now() - startTimeRef.current) / 1000);
        setRecordingDuration(elapsed);

        // Auto-stop at max duration
        if (elapsed >= maxDuration) {
          if (timerRef.current) clearInterval(timerRef.current);
        }
      }, 500);

      return true;
    } catch (err) {
      console.warn('Microphone access denied or error:', err);
      let errMsg = 'Could not access microphone.';
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        errMsg = 'Microphone permission denied. Please allow microphone access.';
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        errMsg = 'No microphone device found on your device.';
      }
      setError(errMsg);
      setIsRecording(false);
      return false;
    }
  }, [maxDuration]);

  const stopRecording = useCallback(() => {
    return new Promise((resolve) => {
      const mediaRecorder = mediaRecorderRef.current;
      if (!mediaRecorder || mediaRecorder.state === 'inactive') {
        setIsRecording(false);
        resolve(null);
        return;
      }

      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }

      const totalDuration = Math.max(1, Math.round((Date.now() - startTimeRef.current) / 1000));

      mediaRecorder.onstop = () => {
        const rawMime = chosenMimeTypeRef.current || mediaRecorder.mimeType || 'audio/webm';
        const cleanMime = rawMime.split(';')[0].trim() || 'audio/webm';
        const blob = new Blob(chunksRef.current, { type: cleanMime });

        // Release mic hardware
        if (streamRef.current) {
          streamRef.current.getTracks().forEach((track) => track.stop());
          streamRef.current = null;
        }

        setIsRecording(false);
        setRecordingDuration(0);

        // Convert blob to clean base64 Data URL for real-time Socket.IO transmission
        const reader = new FileReader();
        reader.onloadend = () => {
          let base64Audio = reader.result;
          if (typeof base64Audio === 'string' && base64Audio.startsWith('data:')) {
            const commaIdx = base64Audio.indexOf(',');
            if (commaIdx !== -1) {
              const b64Data = base64Audio.slice(commaIdx + 1);
              const b64Prefix = b64Data.slice(0, 30);

              // Auto-detect magic bytes in base64:
              // MP4 starts with "AAAA" or has "ZnR5cA" ('ftyp')
              // WebM starts with "GkXfo" (\x1A\x45\xDF\xA3)
              // Ogg starts with "T2dnUw" ('OggS')
              let detectedMime = cleanMime;
              if (b64Prefix.startsWith('GkXfo')) {
                detectedMime = 'audio/webm';
              } else if (b64Prefix.includes('ZnR5cA') || b64Prefix.startsWith('AAAA')) {
                detectedMime = 'audio/mp4';
              } else if (b64Prefix.startsWith('T2dnUw')) {
                detectedMime = 'audio/ogg';
              }

              base64Audio = `data:${detectedMime};base64,${b64Data}`;
            }
          }
          resolve({
            audioUrl: base64Audio,
            duration: totalDuration,
            blob,
          });
        };
        reader.onerror = () => {
          resolve(null);
        };
        reader.readAsDataURL(blob);
      };

      try {
        mediaRecorder.stop();
      } catch (err) {
        setIsRecording(false);
        resolve(null);
      }
    });
  }, []);

  const cancelRecording = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    const mediaRecorder = mediaRecorderRef.current;
    if (mediaRecorder && mediaRecorder.state !== 'inactive') {
      try {
        mediaRecorder.onstop = null;
        mediaRecorder.stop();
      } catch (e) {}
    }

    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }

    chunksRef.current = [];
    setIsRecording(false);
    setRecordingDuration(0);
    setError(null);
  }, []);

  return {
    isRecording,
    recordingDuration,
    error,
    startRecording,
    stopRecording,
    cancelRecording,
  };
}

export default useVoiceRecorder;

