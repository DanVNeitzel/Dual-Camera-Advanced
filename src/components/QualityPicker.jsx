import { useState, useEffect, useCallback } from 'react';
import { createPortal } from 'react-dom';
import { QUALITY_PRESETS, PRESETS_BY_MODE } from '../config/qualityPresets';
import styles from './QualityPicker.module.css';

const ALL_KEYS = ['low', 'medium', 'high'];

/**
 * Botão ⚙ que abre uma modal central para selecionar a qualidade de foto/vídeo.
 */
export function QualityPicker({ quality, cameraMode, onChange, disabled }) {
  const [open, setOpen] = useState(false);
  const available = PRESETS_BY_MODE[cameraMode] ?? ALL_KEYS;
  const current   = QUALITY_PRESETS[quality];

  // Fecha com Escape
  const handleKey = useCallback((e) => {
    if (e.key === 'Escape') setOpen(false);
  }, []);

  useEffect(() => {
    if (!open) return;
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [open, handleKey]);

  const select = (key) => {
    onChange(key);
    setOpen(false);
  };

  return (
    <>
      <button
        className={styles.trigger}
        onClick={() => !disabled && setOpen(true)}
        disabled={disabled}
        aria-label={`Configurações — qualidade atual: ${current.label}`}
      >
        <span className={styles.triggerIcon}>⚙</span>
      </button>

      {open && createPortal(
        <div
          className={styles.backdrop}
          onPointerDown={(e) => { if (e.target === e.currentTarget) setOpen(false); }}
          aria-modal="true"
          role="dialog"
          aria-label="Configurações de qualidade"
        >
          <div className={styles.modal}>
            {/* Cabeçalho */}
            <div className={styles.header}>
              <span className={styles.headerIcon}>⚙</span>
              <h2 className={styles.headerTitle}>Configurações</h2>
              <button
                className={styles.closeBtn}
                onClick={() => setOpen(false)}
                aria-label="Fechar"
              >
                ✕
              </button>
            </div>

            {/* Seção: Qualidade */}
            <section className={styles.section}>
              <p className={styles.sectionLabel}>QUALIDADE DE FOTO E VÍDEO</p>
              <div className={styles.cards}>
                {ALL_KEYS.map((key) => {
                  const preset    = QUALITY_PRESETS[key];
                  const isActive  = key === quality;
                  const isLocked  = !available.includes(key);
                  return (
                    <button
                      key={key}
                      className={`${styles.card} ${isActive ? styles.cardActive : ''} ${isLocked ? styles.cardLocked : ''}`}
                      onClick={() => !isLocked && select(key)}
                      disabled={isLocked}
                      aria-pressed={isActive}
                      aria-label={`${preset.label} — ${preset.hint}${isLocked ? ' (indisponível)' : ''}`}
                    >
                      <span className={styles.cardLabel}>{preset.label}</span>
                      <span className={styles.cardHint}>{preset.hint}</span>
                      <span className={styles.cardDetail}>
                        {preset.fps} fps · {(preset.videoBitrate / 1_000_000).toFixed(1)} Mbps
                      </span>
                      {isLocked && (
                        <span className={styles.cardLockBadge}>🔒 Somente single</span>
                      )}
                      {isActive && !isLocked && (
                        <span className={styles.cardCheck}>✓</span>
                      )}
                    </button>
                  );
                })}
              </div>

              {cameraMode === 'dual' && (
                <p className={styles.hint}>
                  No modo Dual, qualidade Alta fica bloqueada para evitar travamentos.
                </p>
              )}
            </section>

            {/* Informações do preset atual */}
            <section className={styles.section}>
              <p className={styles.sectionLabel}>PRESET ATIVO</p>
              <div className={styles.infoGrid}>
                <div className={styles.infoItem}>
                  <span className={styles.infoKey}>Resolução</span>
                  <span className={styles.infoVal}>{current.camW}×{current.camH}</span>
                </div>
                <div className={styles.infoItem}>
                  <span className={styles.infoKey}>Taxa de quadros</span>
                  <span className={styles.infoVal}>{current.fps} fps</span>
                </div>
                <div className={styles.infoItem}>
                  <span className={styles.infoKey}>Bitrate vídeo</span>
                  <span className={styles.infoVal}>{(current.videoBitrate / 1_000_000).toFixed(1)} Mbps</span>
                </div>
                <div className={styles.infoItem}>
                  <span className={styles.infoKey}>Qualidade foto</span>
                  <span className={styles.infoVal}>{Math.round(current.photoQuality * 100)}%</span>
                </div>
              </div>
            </section>

            <button className={styles.confirmBtn} onClick={() => setOpen(false)}>
              Confirmar
            </button>
          </div>
        </div>,
        document.body,
      )}
    </>
  );
}

