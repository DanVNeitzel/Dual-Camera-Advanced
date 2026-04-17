import { useEffect, useState } from 'react';

/**
 * Abre um stream temporário para obter permissão, enumera dispositivos de vídeo
 * e tenta identificar a câmera traseira e frontal pelo rótulo do sistema.
 *
 * Retorna: { backId, frontId, allDevices, loading, error }
 */
export function useDeviceList() {
  const [state, setState] = useState({
    backId: null,
    frontId: null,
    allDevices: [],
    loading: true,
    error: null,
  });

  useEffect(() => {
    let cancelled = false;

    async function init() {
      if (!navigator?.mediaDevices?.getUserMedia) {
        if (!cancelled) {
          setState((s) => ({
            ...s,
            loading: false,
            error: 'API de câmera não suportada neste navegador.',
          }));
        }
        return;
      }

      try {
        // 1. Pede permissão com um stream temporário (sem permissão, labels ficam vazios)
        const tempStream = await navigator.mediaDevices.getUserMedia({
          video: true,
          audio: false,
        });
        tempStream.getTracks().forEach((t) => t.stop()); // libera imediatamente

        // 2. Enumera dispositivos após permissão concedida
        const all = await navigator.mediaDevices.enumerateDevices();
        const videos = all.filter((d) => d.kind === 'videoinput');

        if (videos.length === 0) {
          if (!cancelled) {
            setState((s) => ({
              ...s,
              loading: false,
              error: 'Nenhuma câmera encontrada no dispositivo.',
            }));
          }
          return;
        }

        // 3. Identifica câmera traseira (environment) e frontal (user) pelo label
        const backDev =
          videos.find((d) => /back|rear|environment|traseira|camera2 \d, facing back/i.test(d.label)) ??
          videos[0];

        // Frontal deve ser diferente da traseira
        const frontDev =
          videos.find(
            (d) =>
              d.deviceId !== backDev.deviceId &&
              /front|user|selfie|frontal|camera2 \d, facing front/i.test(d.label),
          ) ??
          (videos.length > 1
            ? videos.find((d) => d.deviceId !== backDev.deviceId) ?? null
            : null);

        if (!cancelled) {
          setState({
            backId: backDev?.deviceId ?? null,
            frontId: frontDev?.deviceId ?? null,
            allDevices: videos,
            loading: false,
            error: null,
          });
        }
      } catch (err) {
        if (!cancelled) {
          setState((s) => ({
            ...s,
            loading: false,
            error:
              err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError'
                ? 'Permissão de câmera negada. Habilite nas configurações do navegador.'
                : err.message ?? 'Erro ao acessar câmera.',
          }));
        }
      }
    }

    init();
    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}
