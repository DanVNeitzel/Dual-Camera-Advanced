/**
 * Presets de qualidade para foto e vídeo.
 * Cada preset define a resolução por câmera (W×H), fps do canvas e
 * bitrate alvo do MediaRecorder (vídeo).
 *
 * Modo dual: o canvas combina 2 câmeras → resolução total = W×(H*2) ou (W*2)×H
 */

export const QUALITY_PRESETS = {
  // ── Disponíveis em todos os modos ──────────────────────────────────────
  low: {
    label: 'Baixa',
    hint: '480p 4:3',
    camW: 640,
    camH: 480,
    fps: 24,
    videoBitrate: 800_000,  // 800 kbps
    photoQuality: 0.75,
  },
  medium: {
    label: 'Média',
    hint: '720p 4:3',
    camW: 960,
    camH: 720,
    fps: 30,
    videoBitrate: 2_000_000, // 2 Mbps
    photoQuality: 0.88,
  },
  high: {
    label: 'Alta',
    hint: '1080p 4:3',
    camW: 1440,
    camH: 1080,
    fps: 30,
    videoBitrate: 4_000_000, // 4 Mbps
    photoQuality: 0.95,
  },
};

/**
 * Quais presets estão disponíveis conforme o modo de câmera.
 * Dual em alta consome muito CPU/memória, então limita a médio.
 */
export const PRESETS_BY_MODE = {
  dual:  ['low', 'medium'],
  back:  ['low', 'medium', 'high'],
  front: ['low', 'medium', 'high'],
};

export const DEFAULT_QUALITY = 'medium';
