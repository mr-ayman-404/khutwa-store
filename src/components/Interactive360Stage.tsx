import { useCallback, useEffect, useRef, useState } from 'react';
import type { PointerEvent as ReactPointerEvent, WheelEvent as ReactWheelEvent } from 'react';
import type { ShoeColour } from '../data/types';
import { useLang } from '../i18n/LangContext';

export type StudioView = 'profile' | 'front' | 'right' | 'top' | 'sole' | 'rear' | 'angle' | 'detail';

interface Interactive360StageProps {
  shoeName: string;
  activeColour: ShoeColour;
  activeView: StudioView;
  viewLabel: string;
  /** Incrementing counter triggers a one-shot 360° showcase sweep + activates zoom controls */
  sweepTrigger: number;
  /** External notice/activation callback when user triggers first interaction */
  onActivateFreeMode?: () => void;
}

const MIN_ZOOM = 1;
const MAX_ZOOM = 2.4;

function normalizeDeg(deg: number): number {
  return ((Math.round(deg) % 360) + 360) % 360;
}

function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function Interactive360Stage({
  shoeName,
  activeColour,
  activeView,
  viewLabel,
  sweepTrigger,
  onActivateFreeMode,
}: Interactive360StageProps) {
  const { lang, t } = useLang();
  const s360 = t.product.stage360;

  const [angleDeg, setAngleDeg] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [isDragging, setIsDragging] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [freeMode, setFreeMode] = useState(false);

  const stageRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    active: boolean;
    pointerId: number | null;
    lastX: number;
    lastTime: number;
    velocity: number;
  }>({
    active: false,
    pointerId: null,
    lastX: 0,
    lastTime: 0,
    velocity: 0,
  });

  const rafRef = useRef<number | null>(null);
  const angleRef = useRef(angleDeg);
  angleRef.current = angleDeg;

  const stopAnimations = useCallback(() => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  useEffect(() => {
    return () => stopAnimations();
  }, [stopAnimations]);

  // Reset stage angle smoothly when switching thumbnail view explicitly
  useEffect(() => {
    stopAnimations();
    setFreeMode(false);
    const hasRealPhoto =
      (activeView === 'front' && Boolean(activeColour.images.front))
      || (activeView === 'right' && Boolean(activeColour.images.right))
      || (activeView === 'top' && Boolean(activeColour.images.top))
      || (activeView === 'sole' && Boolean(activeColour.images.sole))
      || (activeView === 'rear' && Boolean(activeColour.images.rear));

    if (hasRealPhoto || activeView === 'profile') {
      setAngleDeg(0);
      setZoom(1);
    } else if (activeView === 'front') {
      setAngleDeg(18);
      setZoom(1.04);
    } else if (activeView === 'right') {
      setAngleDeg(0);
      setZoom(1);
    } else if (activeView === 'top') {
      setAngleDeg(16);
      setZoom(1.12);
    } else if (activeView === 'sole') {
      setAngleDeg(-16);
      setZoom(1.18);
    } else if (activeView === 'rear') {
      setAngleDeg(-18);
      setZoom(1.04);
    } else if (activeView === 'angle') {
      setAngleDeg(32);
      setZoom(1);
    } else if (activeView === 'detail') {
      setAngleDeg(16);
      setZoom(1.42);
    }
  }, [activeView, activeColour.id, activeColour.images, stopAnimations]);

  // One-shot showcase rotation triggered by "Rotate 360°" pill button
  useEffect(() => {
    if (sweepTrigger === 0) return;
    stopAnimations();
    setFreeMode(true);
    setHasInteracted(true);
    setZoom(1);

    const reducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion) {
      setAngleDeg(0);
      return;
    }

    const startAngle = angleRef.current;
    const duration = 1650;
    const startTime = performance.now();

    const step = (now: number) => {
      const elapsed = now - startTime;
      const progress = Math.min(elapsed / duration, 1);
      const nextAngle = startAngle + 360 * easeInOutCubic(progress);
      setAngleDeg(nextAngle);
      if (progress < 1) {
        rafRef.current = requestAnimationFrame(step);
      } else {
        setAngleDeg(startAngle);
        rafRef.current = null;
      }
    };

    rafRef.current = requestAnimationFrame(step);
  }, [sweepTrigger, stopAnimations]);

  const startInertia = useCallback(
    (initialVelocity: number) => {
      const reducedMotion =
        typeof window !== 'undefined' &&
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;

      if (reducedMotion || Math.abs(initialVelocity) < 0.08) return;

      let v = initialVelocity;
      const tick = () => {
        v *= 0.92;
        setAngleDeg((prev) => prev + v * 16);
        if (Math.abs(v) > 0.05) {
          rafRef.current = requestAnimationFrame(tick);
        } else {
          rafRef.current = null;
        }
      };
      rafRef.current = requestAnimationFrame(tick);
    },
    [],
  );

  const handlePointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button')) return;
    stopAnimations();
    setHasInteracted(true);
    setFreeMode(true);
    onActivateFreeMode?.();

    e.currentTarget.setPointerCapture(e.pointerId);
    dragRef.current = {
      active: true,
      pointerId: e.pointerId,
      lastX: e.clientX,
      lastTime: performance.now(),
      velocity: 0,
    };
    setIsDragging(true);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;

    const now = performance.now();
    const dx = e.clientX - drag.lastX;
    const dt = Math.max(now - drag.lastTime, 8);
    const deltaDeg = dx * 0.55;

    drag.velocity = deltaDeg / dt;
    drag.lastX = e.clientX;
    drag.lastTime = now;

    setAngleDeg((prev) => prev + deltaDeg);
  };

  const handlePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag.active || drag.pointerId !== e.pointerId) return;
    drag.active = false;
    drag.pointerId = null;
    setIsDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    startInertia(drag.velocity);
  };

  const handleWheel = (e: ReactWheelEvent<HTMLDivElement>) => {
    if (!freeMode) return;
    if (e.cancelable) e.preventDefault();
    const delta = e.deltaY < 0 ? 0.14 : -0.14;
    setZoom((z) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Number((z + delta).toFixed(2)))));
  };

  const adjustZoom = (delta: number) => {
    setHasInteracted(true);
    setFreeMode(true);
    setZoom((z) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Number((z + delta).toFixed(2)))));
  };

  const resetView = () => {
    stopAnimations();
    setAngleDeg(0);
    setZoom(1);
  };

  // Spatial turntable math: keeps shoe silhouette visible through 90°/270° crossings
  const rad = (angleDeg * Math.PI) / 180;
  const cosVal = Math.cos(rad);
  const sinVal = Math.sin(rad);
  const facingSign = cosVal >= 0 ? 1 : -1;
  const foreshorten = 0.42 + 0.58 * Math.abs(cosVal);
  const skewY = sinVal * 3.2;
  const liftY = -Math.abs(sinVal) * 6;
  const shadowScaleX = 0.54 + 0.46 * Math.abs(cosVal);

  const realAnglePhoto =
    activeView === 'front'
      ? activeColour.images.front
      : activeView === 'right'
        ? activeColour.images.right
        : activeView === 'top'
          ? activeColour.images.top
          : activeView === 'sole'
            ? activeColour.images.sole
            : activeView === 'rear'
              ? activeColour.images.rear
              : activeView === 'angle'
                ? activeColour.images.angle
                : undefined;

  const isUsingRealPhoto = Boolean(realAnglePhoto);
  const cropOffsetX =
    activeView === 'detail' && !freeMode ? 4 : activeView === 'sole' && !freeMode && !isUsingRealPhoto ? -8 : 0;
  const cropOffsetY =
    activeView === 'detail' && !freeMode ? -3 : activeView === 'sole' && !freeMode && !isUsingRealPhoto ? 7 : 0;

  const mainImageSrc = realAnglePhoto ?? activeColour.images.side;
  const displayDeg = normalizeDeg(angleDeg);

  return (
    <div
      ref={stageRef}
      className={`product-stage is-interactive${isDragging ? ' is-dragging' : ''}`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onWheel={handleWheel}
      role="region"
      aria-label={`${shoeName} — ${s360.angleLabel} ${displayDeg}°`}
    >
      {/* Subtle turntable floor ring + dynamic contact shadow */}
      <div className="turntable-floor" aria-hidden="true">
        <span
          className="turntable-shadow"
          style={{ transform: `scaleX(${shadowScaleX.toFixed(3)})` }}
        />
        <span className="turntable-arc" />
      </div>

      {/* Main studio shoe image transformed smoothly around 360° */}
      <img
        src={mainImageSrc}
        alt={`${shoeName} — ${activeColour.name[lang]}`}
        draggable={false}
        className="product-stage-img is-360-img"
        style={{
          transform: `translate(${cropOffsetX}%, ${cropOffsetY}%) translateY(${liftY.toFixed(1)}px) scale(${zoom.toFixed(2)}) scaleX(${(facingSign * foreshorten).toFixed(3)}) skewY(${skewY.toFixed(2)}deg)`,
          transition: isDragging ? 'none' : undefined,
        }}
      />

      {/* Quiet angle hint — disappears permanently after first interaction */}
      {!hasInteracted && (
        <div className="stage-drag-hint" aria-hidden="true">
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
            <path
              d="M3.5 9C3.5 6.8 6 5 9 5C12 5 14.5 6.8 14.5 9C14.5 10.6 13.1 12 11.2 12.6"
              stroke="currentColor"
              strokeWidth="1.25"
              strokeLinecap="round"
            />
            <path
              d="M7 13L9.2 13L8.2 11"
              stroke="currentColor"
              strokeWidth="1.25"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span>{s360.dragHint}</span>
        </div>
      )}

      {/* Top-corner degree badge + colour caption */}
      <div className="stage-caption" aria-live="polite">
        <span
          className="stage-colour-dot"
          style={{ background: activeColour.hex }}
          aria-hidden="true"
        />
        <span>{viewLabel}</span>
        <span className="stage-sep" aria-hidden="true">·</span>
        <span className="tnums" dir="ltr">{displayDeg}°</span>
      </div>

      {/* Zoom controls (revealed once interactive / free mode is active) */}
      <div className={`stage-zoom-controls${freeMode ? ' is-visible' : ''}`}>
        <button
          type="button"
          className="stage-zoom-btn"
          onClick={() => adjustZoom(-0.25)}
          disabled={zoom <= MIN_ZOOM}
          aria-label={s360.zoomOut}
          title={s360.zoomOut}
        >
          −
        </button>
        <span className="stage-zoom-val tnums" dir="ltr">
          {zoom.toFixed(1)}×
        </span>
        <button
          type="button"
          className="stage-zoom-btn"
          onClick={() => adjustZoom(0.25)}
          disabled={zoom >= MAX_ZOOM}
          aria-label={s360.zoomIn}
          title={s360.zoomIn}
        >
          +
        </button>
        {(zoom > 1 || displayDeg !== 0) && (
          <button
            type="button"
            className="stage-reset-btn"
            onClick={resetView}
            aria-label={s360.resetView}
          >
            {s360.resetView}
          </button>
        )}
      </div>
    </div>
  );
}
