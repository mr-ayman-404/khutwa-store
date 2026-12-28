import { useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';

interface ImageCropModalProps {
  src: string;
  label: string;
  isAr: boolean;
  onClose: () => void;
  onApply: (file: File) => Promise<void>;
}

const FRAME_W = 320;
const FRAME_H = 336; // matches ShoeCard aspect-ratio: 4 / 4.2
const EXPORT_W = 1000;
const EXPORT_H = 1050;

/**
 * Lightweight card-framing cropper modal for AddProduct Step 3.
 * Lets the store owner pan, zoom, and switch Cover/Contain against the exact
 * ShoeCard frame before saving as WebP to Supabase Storage.
 */
export function ImageCropModal({ src, label, isAr, onClose, onApply }: ImageCropModalProps) {
  const [mode, setMode] = useState<'cover' | 'contain'>('cover');
  const [zoom, setZoom] = useState(1);
  const [offset, setOffset] = useState({ x: 0, y: 0 });
  const [nat, setNat] = useState<{ w: number; h: number } | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const dragRef = useRef<{ startX: number; startY: number; ox: number; oy: number } | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const baseScale = nat
    ? mode === 'cover'
      ? Math.max(FRAME_W / nat.w, FRAME_H / nat.h)
      : Math.min(FRAME_W / nat.w, FRAME_H / nat.h)
    : 1;
  const drawW = nat ? nat.w * baseScale * zoom : FRAME_W;
  const drawH = nat ? nat.h * baseScale * zoom : FRAME_H;

  const clampOffset = (nx: number, ny: number, w: number, h: number) => {
    if (mode === 'contain') return { x: nx, y: ny };
    const maxX = Math.max(0, (w - FRAME_W) / 2);
    const maxY = Math.max(0, (h - FRAME_H) / 2);
    return {
      x: Math.max(-maxX, Math.min(maxX, nx)),
      y: Math.max(-maxY, Math.min(maxY, ny)),
    };
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = { startX: e.clientX, startY: e.clientY, ox: offset.x, oy: offset.y };
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = dragRef.current;
    if (!d) return;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    setOffset(clampOffset(d.ox + dx, d.oy + dy, drawW, drawH));
  };

  const handlePointerUp = () => {
    dragRef.current = null;
  };

  const handleReset = () => {
    setZoom(1);
    setOffset({ x: 0, y: 0 });
  };

  const handleSave = async () => {
    if (!nat) return;
    setBusy(true);
    setErr(null);
    try {
      const img = new Image();
      if (/^https?:\/\//i.test(src)) img.crossOrigin = 'anonymous';
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => reject(new Error('load-failed'));
        img.src = src;
      });

      const canvas = document.createElement('canvas');
      canvas.width = EXPORT_W;
      canvas.height = EXPORT_H;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('no-canvas');
      ctx.clearRect(0, 0, EXPORT_W, EXPORT_H);

      const ratioX = EXPORT_W / FRAME_W;
      const ratioY = EXPORT_H / FRAME_H;
      const outW = drawW * ratioX;
      const outH = drawH * ratioY;
      const outX = (EXPORT_W - outW) / 2 + offset.x * ratioX;
      const outY = (EXPORT_H - outH) / 2 + offset.y * ratioY;
      ctx.drawImage(img, outX, outY, outW, outH);

      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (b) => (b ? resolve(b) : reject(new Error('blob-failed'))),
          'image/webp',
          0.9,
        );
      });
      const file = new File([blob], `crop-${Date.now()}.webp`, { type: 'image/webp' });
      await onApply(file);
      onClose();
    } catch {
      setErr(
        isAr
          ? 'تعذّر قص الرابط الخارجي بسبب قيود الموقع المصدر — حمّل الصورة وارفعها من جهازك.'
          : 'Could not crop this external URL (CORS). Download and upload the image from your device.',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="ap-crop-backdrop" role="dialog" aria-modal="true" onClick={onClose}>
      <div className="ap-crop-modal" onClick={(e) => e.stopPropagation()}>
        <div className="ap-crop-head">
          <h3 className="ap-crop-title">
            {isAr ? `معاينة وتعديل — ${label}` : `Preview & Crop — ${label}`}
          </h3>
          <button type="button" className="ap-crop-close" onClick={onClose} aria-label={isAr ? 'إغلاق' : 'Close'}>
            ×
          </button>
        </div>

        <div className="ap-crop-modes" role="group">
          <button
            type="button"
            className={`ap-crop-mode${mode === 'cover' ? ' is-active' : ''}`}
            onClick={() => {
              setMode('cover');
              setZoom(1);
              setOffset({ x: 0, y: 0 });
            }}
          >
            {isAr ? 'ملء الكارد' : 'Fill card'}
          </button>
          <button
            type="button"
            className={`ap-crop-mode${mode === 'contain' ? ' is-active' : ''}`}
            onClick={() => {
              setMode('contain');
              setZoom(1);
              setOffset({ x: 0, y: 0 });
            }}
          >
            {isAr ? 'احتواء كامل' : 'Fit inside'}
          </button>
        </div>

        <div
          className="ap-crop-stage"
          style={{ width: FRAME_W, height: FRAME_H }}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        >
          <img
            src={src}
            alt={label}
            draggable={false}
            onLoad={(e) => {
              const el = e.currentTarget;
              if (el.naturalWidth && el.naturalHeight) {
                setNat({ w: el.naturalWidth, h: el.naturalHeight });
              }
            }}
            style={{
              width: drawW,
              height: drawH,
              transform: `translate(${offset.x}px, ${offset.y}px)`,
            }}
          />
          <div className="ap-crop-dock-guide" aria-hidden="true">
            <span>{isAr ? 'منطقة الاسم والسعر' : 'Title & price dock'}</span>
          </div>
        </div>

        <div className="ap-crop-controls">
          <label className="ap-crop-zoom-row">
            <span>{isAr ? 'تكبير' : 'Zoom'}</span>
            <input
              type="range"
              min="1"
              max="2.6"
              step="0.02"
              value={zoom}
              onChange={(e) => {
                const nextZoom = Number(e.target.value);
                setZoom(nextZoom);
                if (nat) {
                  setOffset((prev) =>
                    clampOffset(prev.x, prev.y, nat.w * baseScale * nextZoom, nat.h * baseScale * nextZoom),
                  );
                }
              }}
            />
            <span className="tnums">{zoom.toFixed(1)}×</span>
          </label>
          <p className="ap-card-hint" style={{ margin: 0, textAlign: 'center' }}>
            {isAr ? 'اسحب الصورة لتحريكها داخل إطار البطاقة' : 'Drag image to frame inside the card'}
          </p>
        </div>

        {err && <p className="ap-msg is-error">{err}</p>}

        <div className="ap-crop-actions">
          <button type="button" className="ap-btn-secondary" onClick={handleReset} disabled={busy}>
            {isAr ? 'إعادة ضبط' : 'Reset'}
          </button>
          <button type="button" className="ap-btn-primary" onClick={handleSave} disabled={busy || !nat}>
            {busy ? (isAr ? 'جارٍ الحفظ…' : 'Saving…') : isAr ? 'اعتماد وحفظ' : 'Apply & save'}
          </button>
        </div>
      </div>
    </div>
  );
}
