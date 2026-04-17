import styles from './PhotoGallery.module.css';

export function PhotoGallery({ items, onClose, onDelete }) {
  if (!items.length) return null;

  const photos = items.filter((i) => i.type === 'photo');
  const videos = items.filter((i) => i.type === 'video');

  const renderItem = (item) => (
    <div key={item.timestamp} className={styles.photoCard}>
      {item.type === 'video' ? (
        <video
          src={item.url}
          controls
          playsInline
          className={styles.videoPreview}
        />
      ) : (
        <img src={item.dataUrl} alt={`Foto ${item.label}`} />
      )}
      <div className={styles.photoMeta}>
        <span>{item.label}</span>
        <button
          className={styles.deleteBtn}
          onClick={() => onDelete(item.timestamp)}
          aria-label="Excluir"
        >
          🗑
        </button>
        {item.type === 'photo' ? (
          <a
            href={item.dataUrl}
            download={`${item.label.replace(/\s/g, '-')}-${item.timestamp}.jpg`}
            className={styles.downloadBtn}
            aria-label="Baixar foto"
          >
            ⬇
          </a>
        ) : (
          <a
            href={item.url}
            download={`${item.label.replace(/\s/g, '-')}-${item.timestamp}.webm`}
            className={styles.downloadBtn}
            aria-label="Baixar vídeo"
          >
            ⬇
          </a>
        )}
      </div>
    </div>
  );

  return (
    <div className={styles.backdrop} onClick={onClose}>
      <div className={styles.panel} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <span>
            Galeria · {photos.length} foto{photos.length !== 1 ? 's' : ''} · {videos.length} vídeo{videos.length !== 1 ? 's' : ''}
          </span>
          <button className={styles.closeBtn} onClick={onClose}>✕</button>
        </div>
        <div className={styles.grid}>
          {items.map(renderItem)}
        </div>
      </div>
    </div>
  );
}
