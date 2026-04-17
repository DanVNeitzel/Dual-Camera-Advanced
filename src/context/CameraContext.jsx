import { createContext, useContext, useEffect, useState } from 'react';

/**
 * Fase 1: pede permissão com uma stream temporária, depois descarta.
 * Fase 2: enumera dispositivos (labels só ficam disponíveis após permissão).
 * Fornece { backId, frontId, ready, error, singleCamera } para toda a árvore.
 */

const CameraContext = createContext({
  backId: null,
  frontId: null,
  ready: false,
  singleCamera: false,
  error: null,
});

export function CameraProvider({ children }) {
  const [state, setState] = useState({
    backId: null,
    frontId: null,
    ready: false,
    singleCamera: false,
    error: null,
  });

  useEffect(() => {
    let cancelled = false;

    async function init() {
      try {
        // ── Fase 1: stream temporária apenas para desbloquear labels ──────────
        const probe = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false,
        });
        probe.getTracks().forEach((t) => t.stop());

        // ── Fase 2: enumerar dispositivos de vídeo ────────────────────────────
        const all = await navigator.mediaDevices.enumerateDevices();
        const cams = all.filter((d) => d.kind === 'videoinput');

        let backId = null;
        let frontId = null;

        // Tentativa por label (Android retorna labels previsíveis)
        for (const d of cams) {
          const lbl = d.label.toLowerCase();
          if (!backId && /back|rear|environment|traseira|posterior/i.test(lbl)) {
            backId = d.deviceId;
          }
          if (!frontId && /front|user|selfie|frontal|anterior/i.test(lbl)) {
            frontId = d.deviceId;
          }
        }

        // Fallback por posição: primeiro = traseira, último = frontal
        if (cams.length >= 2) {
          if (!backId)  backId  = cams[0].deviceId;
          if (!frontId) frontId = cams[cams.length - 1].deviceId;
        } else if (cams.length === 1) {
          backId  = cams[0].deviceId;
          frontId = null; // só uma câmera disponível
        }

        if (!cancelled) {
          setState({ backId, frontId, ready: true, singleCamera: !frontId, error: null });
        }
      } catch (err) {
        if (!cancelled) {
          setState({ backId: null, frontId: null, ready: false, singleCamera: false, error: err.message });
        }
      }
    }

    init();
    return () => { cancelled = true; };
  }, []);

  return <CameraContext.Provider value={state}>{children}</CameraContext.Provider>;
}

export function useCameraDevices() {
  return useContext(CameraContext);
}
