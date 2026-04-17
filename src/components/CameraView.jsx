import { forwardRef, useImperativeHandle } from 'react';
import { useCameraStream } from '../hooks/useCameraStream';
import styles from './CameraView.module.css';

export const CameraView = forwardRef(function CameraView(
  { facingMode, label, isRecordingActive, canStart, onActive, deviceId, quality },
  ref
) {
  const {
    videoRef, error, isLoading, isActive,
    capturePhoto, startRecording, stopRecording,
  } = useCameraStream(facingMode, canStart, onActive, deviceId, quality);

  useImperativeHandle(ref, () => ({
    capturePhoto,
    startRecording,
    stopRecording,
    getVideo: () => videoRef.current,
  }), [capturePhoto, startRecording, stopRecording]);

  return (
    <div className={`${styles.cameraWrapper} ${isRecordingActive ? styles.recording : ''}`}>
      <div className={styles.labelBadge}>{label}</div>

      {isRecordingActive && (
        <div className={styles.recIndicator}>
          <span className={styles.recDot} />
          REC
        </div>
      )}

      {isLoading && !error && (
        <div className={styles.overlay}>
          <div className={styles.spinner} />
          <span>{canStart ? 'Iniciando câmera…' : 'Aguardando…'}</span>
        </div>
      )}

      {error && (
        <div className={`${styles.overlay} ${styles.errorOverlay}`}>
          <span className={styles.errorIcon}>⚠</span>
          <span>{error}</span>
        </div>
      )}

      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className={`${styles.video} ${facingMode === 'user' ? styles.mirrored : ''}`}
      />

      <div className={`${styles.statusDot} ${isActive ? styles.active : ''}`} />
    </div>
  );
});
