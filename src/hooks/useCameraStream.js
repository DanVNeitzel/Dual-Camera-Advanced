import { useEffect, useRef, useState, useCallback } from 'react';

function getSupportedMimeType() {
  const types = [
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm',
    'video/mp4',
  ];
  return types.find((t) => MediaRecorder.isTypeSupported(t)) || '';
}

/**
 * @param {'user'|'environment'} facingMode
 * @param {boolean}  canStart   - só abre quando true (permite init sequencial)
 * @param {function} onActive   - chamado quando o stream ficar ativo
 * @param {string|null} deviceId - deviceId específico (preferido sobre facingMode)
 * @param {{camW:number, camH:number}} quality - preset de qualidade
 */
export function useCameraStream(facingMode, canStart, onActive, deviceId = null, quality = null) {
  const videoRef       = useRef(null);
  const streamRef      = useRef(null);
  const recorderRef    = useRef(null);
  const chunksRef      = useRef([]);
  const onActiveRef    = useRef(onActive);
  onActiveRef.current  = onActive;

  const [error,       setError]       = useState(null);
  const [isLoading,   setIsLoading]   = useState(true);
  const [isActive,    setIsActive]    = useState(false);
  const [isRecording, setIsRecording] = useState(false);

  // ── Parar stream ────────────────────────────────────────────────────────────
  const stopStream = useCallback(() => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    if (videoRef.current) videoRef.current.srcObject = null;
    setIsActive(false);
    setIsRecording(false);
  }, []);

  // ── Iniciar stream ──────────────────────────────────────────────────────────
  const startStream = useCallback(async () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
    }
    setIsLoading(true);
    setError(null);

    // deviceId específico → mais confiável que facingMode (evita ambiguidade)
    // Fallback para facingMode se não houver deviceId
    const w = quality?.camW ?? 960;
    const h = quality?.camH ?? 720;
    const VIDEO_CONSTRAINTS = { width: { ideal: w }, height: { ideal: h }, aspectRatio: { ideal: 4 / 3 } };
    const attempts = deviceId
      ? [
          { video: { deviceId: { exact: deviceId }, ...VIDEO_CONSTRAINTS }, audio: false },
          { video: { deviceId }, audio: false },
          { video: true, audio: false },
        ]
      : [
          { video: { facingMode: { exact: facingMode }, ...VIDEO_CONSTRAINTS }, audio: false },
          { video: { facingMode: { ideal: facingMode }, ...VIDEO_CONSTRAINTS }, audio: false },
          { video: true, audio: false },
        ];

    let stream = null;
    let lastErr = null;

    for (const constraints of attempts) {
      try {
        stream = await navigator.mediaDevices.getUserMedia(constraints);
        break;
      } catch (err) {
        lastErr = err;
      }
    }

    if (stream) {
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setIsActive(true);
        onActiveRef.current?.();
      }
    } else {
      setError(lastErr?.message || 'Câmera não disponível');
      setIsActive(false);
    }

    setIsLoading(false);
  }, [facingMode, deviceId, quality]);

  // ── Efeito: inicia quando canStart ficar true ───────────────────────────────
  useEffect(() => {
    if (canStart) {
      startStream();
    } else {
      setIsLoading(true); // mostra spinner enquanto aguarda liberação
    }
    return () => stopStream();
  }, [canStart]); // eslint-disable-line react-hooks/exhaustive-deps

  // ── Capturar foto ───────────────────────────────────────────────────────────
  const capturePhoto = useCallback(() => {
    if (!videoRef.current || !isActive) return null;
    const canvas = document.createElement('canvas');
    canvas.width  = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    canvas.getContext('2d').drawImage(videoRef.current, 0, 0);
    return canvas.toDataURL('image/jpeg', 0.9);
  }, [isActive]);

  // ── Gravar vídeo ────────────────────────────────────────────────────────────
  const startRecording = useCallback((onComplete) => {
    if (!streamRef.current || !isActive || isRecording) return;

    const mimeType = getSupportedMimeType();
    chunksRef.current = [];

    const record = (recordStream) => {
      const rec = new MediaRecorder(recordStream, mimeType ? { mimeType } : {});
      rec.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: rec.mimeType });
        onComplete?.({ blob, url: URL.createObjectURL(blob), mimeType: rec.mimeType });
        setIsRecording(false);
      };
      rec.start(100);
      recorderRef.current = rec;
      setIsRecording(true);
    };

    // Tenta adicionar áudio; se falhar, grava só vídeo
    navigator.mediaDevices.getUserMedia({ audio: true, video: false })
      .then((audioStream) => {
        const combined = new MediaStream([
          ...streamRef.current.getVideoTracks(),
          ...audioStream.getAudioTracks(),
        ]);
        const rec = new MediaRecorder(combined, mimeType ? { mimeType } : {});
        rec.ondataavailable = (e) => { if (e.data.size > 0) chunksRef.current.push(e.data); };
        rec.onstop = () => {
          audioStream.getTracks().forEach((t) => t.stop());
          const blob = new Blob(chunksRef.current, { type: rec.mimeType });
          onComplete?.({ blob, url: URL.createObjectURL(blob), mimeType: rec.mimeType });
          setIsRecording(false);
        };
        rec.start(100);
        recorderRef.current = rec;
        setIsRecording(true);
      })
      .catch(() => record(streamRef.current));
  }, [isActive, isRecording]);

  const stopRecording = useCallback(() => {
    if (recorderRef.current && recorderRef.current.state !== 'inactive') {
      recorderRef.current.stop();
    }
  }, []);

  return {
    videoRef, error, isLoading, isActive, isRecording,
    capturePhoto, startRecording, stopRecording, restart: startStream,
  };
}