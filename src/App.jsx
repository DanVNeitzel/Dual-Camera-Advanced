import { useState, useRef, useCallback, useEffect } from 'react';
import { CameraView } from './components/CameraView';
import { PhotoGallery } from './components/PhotoGallery';
import { QualityPicker } from './components/QualityPicker';
import { useDeviceList } from './hooks/useDeviceList';
import { QUALITY_PRESETS, DEFAULT_QUALITY, PRESETS_BY_MODE } from './config/qualityPresets';
import './App.css';

function getSupportedMimeType() {
  const types = [
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm',
    'video/mp4',
  ];
  return types.find((t) => MediaRecorder.isTypeSupported(t)) || '';
}

/** Resolução do canvas conforme preset */
function buildComboCanvas(layout, preset) {
  const W = preset.camW;
  const H = preset.camH;
  const ctx = canvas.getContext('2d', { alpha: false });
  let positions;
  if (layout === 'vertical') {
    canvas.width  = W;
    canvas.height = H * 2;
    positions = { bx: 0, by: 0, bw: W, bh: H, fx: 0, fy: H, fw: W, fh: H };
  } else {
    canvas.width  = W * 2;
    canvas.height = H;
    positions = { bx: 0, by: 0, bw: W, bh: H, fx: W, fy: 0, fw: W, fh: H };
  }
  return { canvas, ctx, positions };
}

function DualCameraApp() {
  const backRef  = useRef(null);
  const frontRef  = useRef(null);
  const comboRecorderRef = useRef(null);
  const drawIntervalRef   = useRef(null);
  const comboAudioRef    = useRef(null);
  const comboCancelRef   = useRef(false);

  /** Para o loop de desenho do canvas */
  const stopDrawLoop = useCallback(() => {
    if (drawIntervalRef.current) {
      clearInterval(drawIntervalRef.current);
      drawIntervalRef.current = null;
    }
  }, []);

  const deviceList = useDeviceList();

  const [mediaItems, setMediaItems] = useState([]);
  const [showGallery, setShowGallery] = useState(false);
  const [layout, setLayout] = useState('vertical');
  const [mode, setMode] = useState('photo'); // 'photo' | 'video'
  const [isRecording, setIsRecording] = useState(false);
  const [backReady, setBackReady] = useState(false);
  const [cameraMode, setCameraMode] = useState('dual');
  const [quality, setQuality] = useState(DEFAULT_QUALITY);

  const preset = QUALITY_PRESETS[quality];

  // Quando troca de cameraMode, garante que o quality escolhido é válido no novo modo
  const handleCameraMode = useCallback((newMode) => {
    if (isRecording) return;
    setBackReady(false);
    setCameraMode(newMode);
    const allowed = PRESETS_BY_MODE[newMode];
    if (!allowed.includes(quality)) setQuality(allowed[allowed.length - 1]);
  }, [isRecording, quality]);

  // ── FOTO: imagem única combinada das duas câmeras ─────────────────────────
  const handleCaptureAll = useCallback(() => {
    if (cameraMode !== 'dual') {
      const ref   = cameraMode === 'back' ? backRef : frontRef;
      const label = cameraMode === 'back' ? 'Câmera Traseira' : 'Câmera Frontal';
      const dataUrl = ref.current?.capturePhoto();
      if (dataUrl) setMediaItems((prev) => [{ type: 'photo', label, dataUrl, timestamp: Date.now() }, ...prev]);
      return;
    }

    const backVid  = backRef.current?.getVideo();
    const frontVid = frontRef.current?.getVideo();
    if (!backVid || !frontVid) return;

    const { canvas, ctx, positions: p } = buildComboCanvas(layout, preset);
    ctx.drawImage(backVid,  p.bx, p.by, p.bw, p.bh);
    ctx.drawImage(frontVid, p.fx, p.fy, p.fw, p.fh);
    const dataUrl = canvas.toDataURL('image/jpeg', preset.photoQuality);
    setMediaItems((prev) => [{ type: 'photo', label: 'Dual Camera', dataUrl, timestamp: Date.now() }, ...prev]);
  }, [cameraMode, layout, preset]);

  // ── VÍDEO: vídeo único combinado das duas câmeras (canvas stream) ──────────
  const handleRecordToggle = useCallback(() => {
    if (!isRecording) {
      if (cameraMode !== 'dual') {
        // câmera única → grava diretamente via hook
        const ref   = cameraMode === 'back' ? backRef : frontRef;
        const label = cameraMode === 'back' ? 'Câmera Traseira' : 'Câmera Frontal';
        ref.current?.startRecording((result) => {
          setMediaItems((prev) => [{ type: 'video', label, url: result.url, mimeType: result.mimeType, timestamp: Date.now() }, ...prev]);
        });
        setIsRecording(true);
        return;
      }

      // dual → desenha os dois frames num canvas e grava esse canvas
      const backVid  = backRef.current?.getVideo();
      const frontVid = frontRef.current?.getVideo();
      if (!backVid || !frontVid) return;

      const { canvas, ctx, positions: p } = buildComboCanvas(layout, preset);
      comboCancelRef.current = false;

      // setInterval a fps configurado pelo preset
      drawIntervalRef.current = setInterval(() => {
        ctx.drawImage(backVid,  p.bx, p.by, p.bw, p.bh);
        ctx.drawImage(frontVid, p.fx, p.fy, p.fw, p.fh);
      }, 1000 / preset.fps);

      const canvasStream = canvas.captureStream(preset.fps);
      const mimeType = getSupportedMimeType();
      const chunks = [];

      const startRec = (extraTracks) => {
        extraTracks.forEach((t) => canvasStream.addTrack(t));
        const opts = { ...(mimeType ? { mimeType } : {}), ...(preset.videoBitrate ? { videoBitsPerSecond: preset.videoBitrate } : {}) };
        const rec = new MediaRecorder(canvasStream, opts);
        rec.ondataavailable = (e) => { if (e.data.size > 0) chunks.push(e.data); };
        rec.onstop = () => {
          stopDrawLoop();
          comboAudioRef.current?.getTracks().forEach((t) => t.stop());
          comboAudioRef.current = null;
          const blob = new Blob(chunks, { type: rec.mimeType });
          setMediaItems((prev) => [{ type: 'video', label: 'Dual Camera', url: URL.createObjectURL(blob), mimeType: rec.mimeType, timestamp: Date.now() }, ...prev]);
          setIsRecording(false);
        };
        rec.start(100);
        comboRecorderRef.current = rec;
        setIsRecording(true);
      };

      navigator.mediaDevices.getUserMedia({ audio: true, video: false })
        .then((audioStream) => {
          comboAudioRef.current = audioStream;
          startRec(audioStream.getAudioTracks());
        })
        .catch(() => startRec([]));
    } else {
      if (cameraMode !== 'dual') {
        const ref = cameraMode === 'back' ? backRef : frontRef;
        ref.current?.stopRecording();
        setIsRecording(false);
      } else {
        if (comboRecorderRef.current?.state !== 'inactive') {
          comboRecorderRef.current.stop();
        }
      }
    }
  }, [isRecording, cameraMode, layout, preset]);

  const handleDelete = useCallback((timestamp) => {
    setMediaItems((prev) => prev.filter((item) => item.timestamp !== timestamp));
  }, []);

  // limpeza ao desmontar
  useEffect(() => {
    return () => {
      stopDrawLoop();
      if (comboRecorderRef.current?.state !== 'inactive') comboRecorderRef.current?.stop();
      comboAudioRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, [stopDrawLoop]);

  // ── Tela de permissão / erro ─────────────────────────────────────────────
  if (deviceList.loading) {
    return (
      <div className="app app-splash">
        <div className="splash-spinner" />
        <p className="splash-text">Solicitando permissão de câmera…</p>
      </div>
    );
  }

  if (deviceList.error) {
    return (
      <div className="app app-splash">
        <span className="splash-icon">⚠️</span>
        <p className="splash-text">{deviceList.error}</p>
        <p className="splash-hint">Verifique as permissões do navegador e recarregue a página.</p>
      </div>
    );
  }

  const { backId, frontId } = deviceList;

  return (
    <div className="app">
      {/* Header */}
      <header className="app-header">
        <h1 className="app-title">Dual Camera</h1>
        <div className="header-actions">
          <button
            className="icon-btn"
            onClick={() => setLayout((l) => (l === 'vertical' ? 'horizontal' : 'vertical'))}
            aria-label="Alternar layout"
            title="Alternar layout"
            disabled={isRecording}
          >
            {layout === 'vertical' ? '⊟' : '⊞'}
          </button>
          <button
            className="icon-btn"
            onClick={() => setShowGallery(true)}
            aria-label="Abrir galeria"
            disabled={!mediaItems.length}
          >
            <span>🖼</span>
            {mediaItems.length > 0 && <span className="badge">{mediaItems.length}</span>}
          </button>
        </div>
      </header>

      {/* Câmeras */}
      <main className={`cameras-container ${layout}`}>
        {cameraMode !== 'front' && (
          <CameraView
            ref={backRef}
            facingMode="environment"
            deviceId={backId}
            quality={preset}
            label="Câmera Traseira"
            isRecordingActive={isRecording}
            canStart={true}
            onActive={() => setBackReady(true)}
          />
        )}
        {cameraMode === 'dual' && <div className="divider" />}
        {cameraMode !== 'back' && (
          <CameraView
            ref={frontRef}
            facingMode="user"
            deviceId={frontId}
            quality={preset}
            label="Câmera Frontal"
            isRecordingActive={isRecording}
            canStart={cameraMode === 'front' ? true : backReady}
          />
        )}
      </main>

      {/* Barra de controle única */}
      <footer className="control-bar">
        {/* Seletor de câmera + qualidade */}
        <div className="cam-quality-row">
          <div className="cam-selector" role="group" aria-label="Câmera ativa">
          <button
            className={`cam-btn ${cameraMode === 'dual' ? 'cam-active' : ''}`}
            onClick={() => handleCameraMode('dual')}
            disabled={isRecording}
            aria-label="Ambas as câmeras"
          >
            ⊞ Dual
          </button>
          <button
            className={`cam-btn ${cameraMode === 'back' ? 'cam-active' : ''}`}
            onClick={() => handleCameraMode('back')}
            disabled={isRecording}
            aria-label="Câmera traseira"
          >
            📷 Traseira
          </button>
          <button
            className={`cam-btn ${cameraMode === 'front' ? 'cam-active' : ''}`}
            onClick={() => handleCameraMode('front')}
            disabled={isRecording}
            aria-label="Câmera frontal"
          >
            🤳 Frontal
          </button>
        </div>
          <QualityPicker
            quality={quality}
            cameraMode={cameraMode}
            onChange={setQuality}
            disabled={isRecording}
          />
        </div>

        {/* Controles */}
        <div className="control-row">
          {/* Toggle de modo */}
          <div className="mode-toggle" role="group" aria-label="Modo">
            <button
              className={`mode-btn ${mode === 'photo' ? 'mode-active' : ''}`}
              onClick={() => !isRecording && setMode('photo')}
              disabled={isRecording}
              aria-label="Modo foto"
            >
              📷 Foto
            </button>
            <button
              className={`mode-btn ${mode === 'video' ? 'mode-active' : ''}`}
              onClick={() => !isRecording && setMode('video')}
              disabled={isRecording && mode !== 'video'}
              aria-label="Modo vídeo"
            >
              🎥 Vídeo
            </button>
          </div>

          {/* Botão de ação central */}
          {mode === 'photo' ? (
            <button
              className="action-btn photo-btn"
              onClick={handleCaptureAll}
              aria-label="Capturar foto"
            >
              <span className="action-inner" />
            </button>
          ) : (
            <button
              className={`action-btn video-btn ${isRecording ? 'recording' : ''}`}
              onClick={handleRecordToggle}
              aria-label={isRecording ? 'Parar gravação' : 'Iniciar gravação'}
            >
              <span className="action-inner" />
            </button>
          )}

          {/* Espaço direito balanceado */}
          <div className="control-spacer" />
        </div>
      </footer>

      {/* Galeria */}
      {showGallery && (
        <PhotoGallery
          items={mediaItems}
          onClose={() => setShowGallery(false)}
          onDelete={handleDelete}
        />
      )}
    </div>
  );
}

export default DualCameraApp;
