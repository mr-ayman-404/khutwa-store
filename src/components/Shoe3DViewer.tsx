import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import type { ShoeProduct } from '../data/types';
import { useLang } from '../i18n/LangContext';
import { applyUpperTexture, buildShoeMesh } from '../three/buildShoeMesh';
import '../styles/viewer3d.css';

interface Shoe3DViewerProps {
  open: boolean;
  shoe: ShoeProduct;
  activeColourIdx: number;
  onSelectColour: (idx: number) => void;
  onClose: () => void;
}

type PresetKey = 'profile' | 'quarter' | 'sole' | 'top';

const CAMERA_PRESETS: Record<PresetKey, { pos: [number, number, number]; target: [number, number, number] }> = {
  profile: { pos: [0, 0.45, 3.1], target: [0, 0, 0] },
  quarter: { pos: [-2.15, 1.05, 2.35], target: [0, 0, 0] },
  sole: { pos: [-0.45, -2.55, 1.55], target: [0, -0.1, 0] },
  top: { pos: [-0.8, 2.65, 1.3], target: [0, 0, 0] },
};

/** Default tiling for the local image experiment (reset restores this). */
const DEFAULT_TEXTURE_REPEAT = 2;
const DEFAULT_TEXTURE_OFFSET = 0;

export function Shoe3DViewer({
  open,
  shoe,
  activeColourIdx,
  onSelectColour,
  onClose,
}: Shoe3DViewerProps) {
  const { lang, t } = useLang();
  const v3d = t.product.viewer3d;
  const activeColour = shoe.colours[activeColourIdx] ?? shoe.colours[0];

  const mountRef = useRef<HTMLDivElement>(null);
  const sceneRef = useRef<{
    scene: THREE.Scene;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    shoeGroup: THREE.Group;
  } | null>(null);

  const [status, setStatus] = useState<'loading' | 'ready' | 'fallback'>('loading');
  const [activePreset, setActivePreset] = useState<PresetKey>('quarter');

  // Local image experiment on the upper leather (no upload, no external GLB/API)
  const [hasCustomTexture, setHasCustomTexture] = useState(false);
  const [textureFileName, setTextureFileName] = useState<string | null>(null);
  const [textureRepeat, setTextureRepeat] = useState(DEFAULT_TEXTURE_REPEAT);
  const [textureOffset, setTextureOffset] = useState(DEFAULT_TEXTURE_OFFSET);
  const customTextureRef = useRef<{ map: THREE.Texture; bump: THREE.Texture; objectUrl: string } | null>(null);
  const textureRepeatRef = useRef(DEFAULT_TEXTURE_REPEAT);
  const textureOffsetRef = useRef(DEFAULT_TEXTURE_OFFSET);
  const textureInputRef = useRef<HTMLInputElement>(null);

  /** Keep map + bump transforms in sync with the two slider values. */
  const syncTextureTransform = useCallback(() => {
    const entry = customTextureRef.current;
    if (!entry) return;
    const repeat = textureRepeatRef.current;
    const offset = textureOffsetRef.current;
    entry.map.repeat.set(repeat, repeat);
    entry.map.offset.set(offset, offset);
    entry.bump.repeat.set(repeat, repeat);
    entry.bump.offset.set(offset, offset);
  }, []);

  const disposeCustomTexture = useCallback(() => {
    const entry = customTextureRef.current;
    if (!entry) return;
    entry.map.dispose();
    entry.bump.dispose();
    URL.revokeObjectURL(entry.objectUrl);
    customTextureRef.current = null;
  }, []);

  /** (Re)apply the current experiment texture — or its absence — to a shoe group. */
  const applyCustomTextureToGroup = useCallback((group: THREE.Group) => {
    const entry = customTextureRef.current;
    applyUpperTexture(group, entry?.map ?? null, entry?.bump ?? null);
  }, []);

  // Release the object URL / GPU textures when the viewer unmounts
  useEffect(() => disposeCustomTexture, [disposeCustomTexture]);

  const handleTextureFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = ''; // allow picking the same file again later
    if (!file) return;

    const objectUrl = URL.createObjectURL(file);
    try {
      const image = new Image();
      image.src = objectUrl;
      await image.decode();

      const map = new THREE.Texture(image);
      map.colorSpace = THREE.SRGBColorSpace;
      map.wrapS = THREE.RepeatWrapping;
      map.wrapT = THREE.RepeatWrapping;
      map.anisotropy = 8;
      map.needsUpdate = true;

      // Light bump from the same image, kept linear (colour space is for the map)
      const bumpMap = map.clone();
      bumpMap.colorSpace = THREE.NoColorSpace;
      bumpMap.needsUpdate = true;

      disposeCustomTexture();
      customTextureRef.current = { map, bump: bumpMap, objectUrl };
      syncTextureTransform();
      setHasCustomTexture(true);
      setTextureFileName(file.name);

      const group = sceneRef.current?.shoeGroup;
      if (group) applyCustomTextureToGroup(group);
    } catch {
      URL.revokeObjectURL(objectUrl);
    }
  };

  /** Clear the experiment image and restore the original upper colour at once. */
  const handleResetTexture = useCallback(() => {
    const group = sceneRef.current?.shoeGroup;
    if (group) applyUpperTexture(group, null, null);
    disposeCustomTexture();
    setHasCustomTexture(false);
    setTextureFileName(null);
    textureRepeatRef.current = DEFAULT_TEXTURE_REPEAT;
    textureOffsetRef.current = DEFAULT_TEXTURE_OFFSET;
    setTextureRepeat(DEFAULT_TEXTURE_REPEAT);
    setTextureOffset(DEFAULT_TEXTURE_OFFSET);
    if (textureInputRef.current) textureInputRef.current.value = '';
  }, [disposeCustomTexture]);

  const handleTextureRepeatChange = (event: ChangeEvent<HTMLInputElement>) => {
    const value = Number(event.target.value);
    textureRepeatRef.current = value;
    setTextureRepeat(value);
    syncTextureTransform();
  };

  const handleTextureOffsetChange = (event: ChangeEvent<HTMLInputElement>) => {
    const value = Number(event.target.value);
    textureOffsetRef.current = value;
    setTextureOffset(value);
    syncTextureTransform();
  };

  // Lock body scroll & close on Escape
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [open, onClose]);

  // Initialize Three.js WebGL studio when opened
  useEffect(() => {
    if (!open) return;
    const container = mountRef.current;
    if (!container) return;

    setStatus('loading');
    let renderer: THREE.WebGLRenderer | null = null;
    let rafId = 0;
    let disposed = false;

    try {
      const width = container.clientWidth || 640;
      const height = container.clientHeight || 480;

      const scene = new THREE.Scene();
      scene.background = new THREE.Color(0xf5f4f1);

      const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 30);
      const initial = CAMERA_PRESETS.quarter;
      camera.position.set(...initial.pos);

      renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.06;

      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      // Soft studio 3-point lighting
      const hemi = new THREE.HemisphereLight(0xffffff, 0xe4e0d8, 1.35);
      scene.add(hemi);

      const keyLight = new THREE.DirectionalLight(0xfffaf2, 1.65);
      keyLight.position.set(-2.5, 4.2, 3.2);
      scene.add(keyLight);

      const fillLight = new THREE.DirectionalLight(0xf5f4f1, 0.85);
      fillLight.position.set(3.2, 1.5, -2.5);
      scene.add(fillLight);

      const rimLight = new THREE.DirectionalLight(0xffffff, 0.6);
      rimLight.position.set(0, -3.2, 1.5);
      scene.add(rimLight);

      // Subtle architectural floor ring
      const ringGeo = new THREE.RingGeometry(1.18, 1.2, 72);
      ringGeo.rotateX(-Math.PI / 2);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xe4e0d8,
        side: THREE.DoubleSide,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.position.y = -0.42;
      scene.add(ring);

      const shoeGroup = buildShoeMesh(shoe, activeColour.hex);
      applyCustomTextureToGroup(shoeGroup);
      scene.add(shoeGroup);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = true;
      controls.dampingFactor = 0.06;
      controls.enablePan = false;
      controls.minDistance = 1.8;
      controls.maxDistance = 5.2;
      controls.minPolarAngle = 0.14;
      controls.maxPolarAngle = Math.PI - 0.12;
      controls.target.set(...initial.target);
      controls.update();

      sceneRef.current = { scene, camera, controls, shoeGroup };

      const handleResize = () => {
        if (!container || !renderer) return;
        const w = container.clientWidth;
        const h = container.clientHeight;
        if (w === 0 || h === 0) return;
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      };

      const ro = new ResizeObserver(handleResize);
      ro.observe(container);

      const renderLoop = () => {
        if (disposed) return;
        controls.update();
        renderer?.render(scene, camera);
        rafId = requestAnimationFrame(renderLoop);
      };

      // Brief tick so the user sees the clean transition from studio image to live WebGL
      const readyTimer = window.setTimeout(() => {
        if (!disposed) setStatus('ready');
      }, 180);

      renderLoop();

      return () => {
        disposed = true;
        window.clearTimeout(readyTimer);
        cancelAnimationFrame(rafId);
        ro.disconnect();
        controls.dispose();
        renderer?.dispose();
        if (renderer?.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
        sceneRef.current = null;
      };
    } catch {
      setStatus('fallback');
      return undefined;
    }
  }, [open, shoe]);

  // Update 3D shoe material colour immediately when colour swatch changes inside viewer
  useEffect(() => {
    const current = sceneRef.current;
    if (!current || !open) return;
    current.scene.remove(current.shoeGroup);
    const nextGroup = buildShoeMesh(shoe, activeColour.hex);
    applyCustomTextureToGroup(nextGroup);
    current.scene.add(nextGroup);
    current.shoeGroup = nextGroup;
  }, [activeColour.hex, shoe, open]);

  const applyCameraPreset = useCallback((preset: PresetKey) => {
    setActivePreset(preset);
    const current = sceneRef.current;
    if (!current) return;
    const { pos, target } = CAMERA_PRESETS[preset];
    current.camera.position.set(...pos);
    current.controls.target.set(...target);
    current.controls.update();
  }, []);

  const zoomBy = useCallback((factor: number) => {
    const current = sceneRef.current;
    if (!current) return;
    const dir = current.camera.position.clone().sub(current.controls.target);
    const nextLen = THREE.MathUtils.clamp(dir.length() * factor, 1.8, 5.2);
    dir.setLength(nextLen);
    current.camera.position.copy(current.controls.target).add(dir);
    current.controls.update();
  }, []);

  if (!open) return null;

  return (
    <div
      className="viewer3d-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="viewer3d-title"
    >
      <header className="viewer3d-header">
        <div className="viewer3d-meta">
          <p className="viewer3d-kicker">{v3d.title}</p>
          <h2 id="viewer3d-title" className="viewer3d-title">
            {shoe.name[lang]} · <span className="viewer3d-colour">{activeColour.name[lang]}</span>
          </h2>
        </div>

        <button
          type="button"
          className="viewer3d-close"
          onClick={onClose}
          aria-label={v3d.close}
        >
          <span>{v3d.close}</span>
          <svg width="16" height="16" viewBox="0 0 18 18" fill="none" aria-hidden="true">
            <path d="M4 4L14 14M14 4L4 14" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </button>
      </header>

      <div className="viewer3d-stage">
        {/* Instant studio image fallback (visible while loading or if WebGL unavailable) */}
        <img
          src={activeColour.images.side}
          alt={shoe.name[lang]}
          className={`viewer3d-fallback-img${status === 'ready' ? ' is-hidden' : ''}`}
        />

        {/* WebGL mount */}
        <div
          ref={mountRef}
          className={`viewer3d-canvas-wrap${status === 'ready' ? ' is-visible' : ''}`}
        />

        {status === 'loading' && (
          <div className="viewer3d-status-pill" role="status">
            <span className="viewer3d-spinner" aria-hidden="true" />
            <span>{v3d.loading}</span>
          </div>
        )}

        {status === 'fallback' && (
          <div className="viewer3d-status-pill" role="status">
            <span>{v3d.fallbackNotice}</span>
          </div>
        )}

        {status === 'ready' && (
          <div className="viewer3d-hint" aria-hidden="true">
            {v3d.orbitHint}
          </div>
        )}
      </div>

      <footer className="viewer3d-footer">
        <div className="viewer3d-presets" role="group" aria-label={v3d.presetsLabel}>
          {(['profile', 'quarter', 'sole', 'top'] as const).map((preset) => (
            <button
              key={preset}
              type="button"
              className={`viewer3d-preset-btn${activePreset === preset ? ' is-active' : ''}`}
              onClick={() => applyCameraPreset(preset)}
            >
              {v3d.presets[preset]}
            </button>
          ))}
        </div>

        <div className="viewer3d-tools">
          <div className="viewer3d-swatches" role="group" aria-label={t.product.colourLabel}>
            {shoe.colours.map((c, idx) => (
              <button
                key={c.id}
                type="button"
                className={`colour-swatch viewer3d-swatch${idx === activeColourIdx ? ' is-active' : ''}`}
                style={{ background: c.hex }}
                onClick={() => onSelectColour(idx)}
                aria-pressed={idx === activeColourIdx}
                aria-label={c.name[lang]}
                title={c.name[lang]}
              />
            ))}
          </div>

          {status === 'ready' && (
            <div className="viewer3d-zoom-group">
              <button
                type="button"
                className="stage-zoom-btn"
                onClick={() => zoomBy(1.18)}
                aria-label={t.product.stage360.zoomOut}
              >
                −
              </button>
              <button
                type="button"
                className="stage-zoom-btn"
                onClick={() => zoomBy(0.84)}
                aria-label={t.product.stage360.zoomIn}
              >
                +
              </button>
            </div>
          )}
        </div>

        {/* Local image experiment: pick any image on this device and preview
            it on the upper leather only — nothing is uploaded anywhere. */}
        <div className="viewer3d-texture-panel">
          <input
            ref={textureInputRef}
            id="viewer3d-texture-input"
            type="file"
            accept="image/*"
            className="viewer3d-texture-input"
            onChange={handleTextureFileChange}
          />
          <label htmlFor="viewer3d-texture-input" className="viewer3d-texture-btn is-primary">
            {v3d.textureTry}
          </label>

          <button
            type="button"
            className="viewer3d-texture-btn"
            onClick={handleResetTexture}
            disabled={!hasCustomTexture}
          >
            {v3d.textureReset}
          </button>

          <label className="viewer3d-texture-slider">
            <span>{v3d.textureRepeat}</span>
            <input
              type="range"
              min={0.5}
              max={6}
              step={0.1}
              value={textureRepeat}
              disabled={!hasCustomTexture}
              onChange={handleTextureRepeatChange}
              aria-label={v3d.textureRepeat}
            />
            <span className="viewer3d-texture-value">{textureRepeat.toFixed(1)}×</span>
          </label>

          <label className="viewer3d-texture-slider">
            <span>{v3d.textureOffset}</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={textureOffset}
              disabled={!hasCustomTexture}
              onChange={handleTextureOffsetChange}
              aria-label={v3d.textureOffset}
            />
            <span className="viewer3d-texture-value">{textureOffset.toFixed(2)}</span>
          </label>

          {hasCustomTexture && textureFileName && (
            <span className="viewer3d-texture-filename" title={textureFileName}>
              {textureFileName}
            </span>
          )}
        </div>
      </footer>
    </div>
  );
}
