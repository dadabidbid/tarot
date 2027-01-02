import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  BORDER_CATALOG,
  DEFAULT_FORGE_DESIGN,
  PATTERN_CATALOG,
  PRINT_CATALOG,
  PlacedSigil,
  SIGIL_CATALOG,
  STOCK_PRESETS,
  SigilId,
  TarotCardDesign,
} from '../data/arcanaData';
import {
  getSigilThumbnail,
  renderTarotCard,
} from '../engine/tarotArtRenderer';
import {
  CARD_DEPTH,
  CARD_HEIGHT,
  CARD_WIDTH,
  TarotCard3DHandle,
  createTarotCard3D,
} from '../engine/tarotMeshFactory';
import { createForgeAltarTable } from '../engine/forgeTableScene';
import {
  Check,
  Download,
  FlipHorizontal2,
  Redo2,
  RefreshCw,
  RotateCcw,
  Shuffle,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';

type ForgeTab = 'stock' | 'geometry' | 'print' | 'border' | 'sigils' | null;

interface ForgeSceneProps {
  initialDesign: TarotCardDesign;
  onDesignChange: (design: TarotCardDesign) => void;
  onHoverInteractive: (hovering: boolean, label?: string) => void;
}

const SIGIL_SWATCHES = ['#FFD166', '#BC96E6', '#F5EFFA', '#210B2C'];

function hexToThreeColor(hex: string) {
  return new THREE.Color(hex);
}

/** Mixes card stock color gently into deep plum so studio floor harmonizes like Video 2 */
function computeStudioTint(stockHex: string): THREE.Color {
  const base = new THREE.Color('#210B2C');
  const stock = hexToThreeColor(stockHex);
  return base.lerp(stock, 0.34);
}

export const ForgeScene: React.FC<ForgeSceneProps> = ({
  initialDesign,
  onDesignChange,
  onHoverInteractive,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);

  const [design, setDesign] = useState<TarotCardDesign>(initialDesign);
  const [history, setHistory] = useState<TarotCardDesign[]>([initialDesign]);
  const [historyIndex, setHistoryIndex] = useState(0);

  const [activeTab, setActiveTab] = useState<ForgeTab>('stock');
  const [selectedSigilUid, setSelectedSigilUid] = useState<string | null>(null);
  const [isFloatingMotion, setIsFloatingMotion] = useState(true);
  const [isFinalized, setIsFinalized] = useState(false);
  const [isFlippedBack, setIsFlippedBack] = useState(false);

  // Screen coordinates for the live 3D-projected circular transform gizmo
  const [gizmoPos, setGizmoPos] = useState<{ x: number; y: number; radiusPx: number; visible: boolean }>({
    x: 0,
    y: 0,
    radiusPx: 72,
    visible: false,
  });

  const lastEmittedDesignRef = useRef<TarotCardDesign>(initialDesign);

  // Sync only genuine external design changes (never our own edits echoing back from parent!)
  useEffect(() => {
    if (initialDesign === lastEmittedDesignRef.current) return;
    lastEmittedDesignRef.current = initialDesign;
    setDesign(initialDesign);
    setHistory([initialDesign]);
    setHistoryIndex(0);
    setSelectedSigilUid(null);
    setIsFinalized(false);
    setIsFlippedBack(false);
  }, [initialDesign]);

  // Propagate local edits upward cleanly after render
  useEffect(() => {
    lastEmittedDesignRef.current = design;
    onDesignChange(design);
  }, [design, onDesignChange]);

  const commitDesign = useCallback(
    (updater: TarotCardDesign | ((prev: TarotCardDesign) => TarotCardDesign), recordHistory = true) => {
      setDesign((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        if (recordHistory) {
          setHistory((h) => {
            const trimmed = h.slice(0, historyIndexRef.current + 1);
            const updated = [...trimmed, next].slice(-30);
            setHistoryIndex(updated.length - 1);
            return updated;
          });
        }
        return next;
      });
    },
    []
  );

  const handleUndo = () => {
    if (historyIndex <= 0) return;
    const prevIdx = historyIndex - 1;
    setHistoryIndex(prevIdx);
    setDesign(history[prevIdx]);
    setSelectedSigilUid(null);
  };

  const handleRedo = () => {
    if (historyIndex >= history.length - 1) return;
    const nextIdx = historyIndex + 1;
    setHistoryIndex(nextIdx);
    setDesign(history[nextIdx]);
    setSelectedSigilUid(null);
  };

  // Live refs for Three.js loop
  const cardHandleRef = useRef<TarotCard3DHandle | null>(null);
  const sceneBgTargetRef = useRef<THREE.Color>(computeStudioTint(initialDesign.stockColor));
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const cardGroupRef = useRef<THREE.Group | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);

  const gizmoPosRef = useRef({ x: 0, y: 0, radiusPx: 72, visible: false });
  const historyIndexRef = useRef(0);
  historyIndexRef.current = historyIndex;

  const runtimeRef = useRef({
    design,
    selectedSigilUid,
    isFloatingMotion,
    isFinalized,
    isFlippedBack,
    pointerX: 0,
    pointerY: 0,
    dragMode: 'none' as 'none' | 'move_sigil' | 'transform_sigil',
    grabOffsetU: 0,
    grabOffsetV: 0,
    transformAnchorAngle: 0,
    transformStartRot: 0,
    transformStartScale: 0.35,
    transformStartDist: 60,
  });

  runtimeRef.current.design = design;
  runtimeRef.current.selectedSigilUid = selectedSigilUid;
  runtimeRef.current.isFloatingMotion = isFloatingMotion;
  runtimeRef.current.isFinalized = isFinalized;
  runtimeRef.current.isFlippedBack = isFlippedBack;

  // Update 3D card canvas textures & ambient tint whenever design changes
  useEffect(() => {
    if (cardHandleRef.current) {
      cardHandleRef.current.updateDesign(design);
    }
    sceneBgTargetRef.current = computeStudioTint(design.stockColor);
  }, [design]);

  // Helper: raycast screen point onto the 3D front card face to get UV (0..1)
  const screenToCardUV = useCallback((clientX: number, clientY: number): { u: number; v: number } | null => {
    const renderer = rendererRef.current;
    const camera = cameraRef.current;
    const cardHandle = cardHandleRef.current;
    if (!renderer || !camera || !cardHandle) return null;

    const rect = renderer.domElement.getBoundingClientRect();
    const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
    const ny = -((clientY - rect.top) / rect.height) * 2 + 1;

    const raycaster = new THREE.Raycaster();
    raycaster.setFromCamera(new THREE.Vector2(nx, ny), camera);

    // Intersect an infinite plane coplanar with the card's front face for silky dragging even near edges
    const cardWorldMat = cardHandle.mesh.matrixWorld;
    const normal = new THREE.Vector3(0, 0, 1).transformDirection(cardWorldMat).normalize();
    const pointOnFront = new THREE.Vector3(0, 0, CARD_DEPTH * 0.5).applyMatrix4(cardWorldMat);
    const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(normal, pointOnFront);

    const hitWorld = new THREE.Vector3();
    if (!raycaster.ray.intersectPlane(plane, hitWorld)) return null;

    const localPt = cardHandle.mesh.worldToLocal(hitWorld.clone());
    const u = localPt.x / CARD_WIDTH + 0.5;
    const v = 0.5 - localPt.y / CARD_HEIGHT;
    return {
      u: Math.max(0.08, Math.min(0.92, u)),
      v: Math.max(0.12, Math.min(0.84, v)),
    };
  }, []);

  // Build Three.js 3D Altar Table Studio Scene (Embroidered Plum Velvet Cloth + Dark Wood Table + Candlelit Props)
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0E0414');
    scene.fog = new THREE.FogExp2('#12041A', 0.036);

    const camera = new THREE.PerspectiveCamera(
      38,
      container.clientWidth / container.clientHeight,
      0.1,
      50
    );
    camera.position.set(0, 0.42, 8.35);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    const isMobile = container.clientWidth < 768;
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.5 : 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Moody candlelit + moonlight studio lighting
    const ambient = new THREE.AmbientLight('#B996DE', 0.52);
    scene.add(ambient);

    const sunLight = new THREE.DirectionalLight('#FFE6B3', 2.05);
    sunLight.position.set(-4.5, 4.8, 6.8);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = isMobile ? 1024 : 2048;
    sunLight.shadow.mapSize.height = isMobile ? 1024 : 2048;
    sunLight.shadow.camera.near = 1;
    sunLight.shadow.camera.far = 24;
    sunLight.shadow.camera.left = -7;
    sunLight.shadow.camera.right = 7;
    sunLight.shadow.camera.top = 6;
    sunLight.shadow.camera.bottom = -6;
    sunLight.shadow.bias = -0.0006;
    sunLight.shadow.radius = 4;
    scene.add(sunLight);

    // Subtle secondary lavender moonlight fill + moving gold foil sheen light
    const rimLight = new THREE.PointLight('#BC96E6', 2.3, 18);
    rimLight.position.set(4.5, -2.5, 4.5);
    scene.add(rimLight);

    const foilGlintLight = new THREE.PointLight('#FFD166', 2.1, 16);
    foilGlintLight.position.set(2.5, 3.2, 5.2);
    scene.add(foilGlintLight);

    // 3D Embroidered Plum Velvet & Dark Wood Altar Table Environment
    const altarTable = createForgeAltarTable();
    scene.add(altarTable.group);

    // Hero 3D Tarot Card hovering cleanly above the embroidered celestial compass
    const cardHandle = createTarotCard3D(runtimeRef.current.design, 'forge');
    cardHandleRef.current = cardHandle;
    cardGroupRef.current = cardHandle.group;
    scene.add(cardHandle.group);

    // Click directly on any sigil on the 3D card to select AND start dragging immediately in one fluid motion
    const onCanvasPointerDown = (e: PointerEvent) => {
      const rt = runtimeRef.current;
      if (rt.isFinalized || rt.dragMode !== 'none') return;
      const uv = screenToCardUV(e.clientX, e.clientY);
      if (!uv) {
        setSelectedSigilUid(null);
        return;
      }

      // Check if clicking near any placed sigil (top-most first)
      for (let i = rt.design.sigils.length - 1; i >= 0; i--) {
        const s = rt.design.sigils[i];
        const dx = uv.u - s.x;
        const dy = (uv.v - s.y) * (CARD_HEIGHT / CARD_WIDTH);
        const dist = Math.hypot(dx, dy);
        if (dist < Math.max(0.14, s.scale * 0.46)) {
          e.preventDefault();
          rt.selectedSigilUid = s.uid;
          rt.grabOffsetU = s.x - uv.u;
          rt.grabOffsetV = s.y - uv.v;
          rt.dragMode = 'move_sigil';
          setSelectedSigilUid(s.uid);
          setActiveTab('sigils');
          return;
        }
      }
      setSelectedSigilUid(null);
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      runtimeRef.current.pointerX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      runtimeRef.current.pointerY = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const onResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', onCanvasPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('resize', onResize);

    // Animation loop
    let animId = 0;
    const clock = new THREE.Clock();
    const tmpVec = new THREE.Vector3();
    const tmpEdgeVec = new THREE.Vector3();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const rt = runtimeRef.current;

      // Animate flickering candles, drifting incense smoke, & subtle velvet cloth harmony
      altarTable.update(t, sceneBgTargetRef.current);

      // Gentle foil shimmer light sweep
      foilGlintLight.position.x = Math.sin(t * 0.85) * 4.2 + rt.pointerX * 2.5;
      foilGlintLight.position.y = Math.cos(t * 0.6) * 2.4 + rt.pointerY * 2.2;

      const isEditingSigil = Boolean(rt.selectedSigilUid) && !rt.isFinalized;

      // Subtle 3D tabletop parallax + portrait mobile zoom adaptation
      const aspect = container.clientWidth / Math.max(1, container.clientHeight);
      const portraitZoom = aspect < 0.85 ? (0.85 / Math.max(0.45, aspect) - 1) * 2.6 : 0;
      const parallaxStrength = isEditingSigil ? 0.0 : 0.28;
      const targetCamX = rt.pointerX * parallaxStrength;
      const targetCamY = 0.42 + rt.pointerY * (parallaxStrength * 0.65);
      const targetCamZ = (isEditingSigil ? 7.6 : 8.35) + portraitZoom;
      camera.position.x += (targetCamX - camera.position.x) * 0.06;
      camera.position.y += (targetCamY - camera.position.y) * 0.06;
      camera.position.z += (targetCamZ - camera.position.z) * 0.06;
      camera.lookAt(0, 0.08, -0.3);

      // Card pose targets:
      // - Normal editing: sculptural floating angle above the candlelit velvet cloth
      // - Active sigil editing: slightly closer & flatter facing camera for effortless drag/rotate/scale precision
      // - Finalized showcase: centered left with dramatic mouse-driven foil tilt + optional 180° flip!
      let targetX = 0;
      let targetY = 0.28;
      let targetZ = 0.15;
      let targetRotX = -0.15;
      let targetRotY = -0.18;
      let targetRotZ = 0.06;
      let waveAmp = rt.isFloatingMotion ? 0.052 : 0;

      if (rt.isFinalized) {
        targetX = -1.35;
        targetY = 0.12 + Math.sin(t * 1.4) * 0.09;
        targetZ = 0.55;
        targetRotX = -rt.pointerY * 0.34;
        targetRotY = (rt.isFlippedBack ? Math.PI : 0) + rt.pointerX * 0.46 + Math.sin(t * 0.6) * 0.08;
        targetRotZ = Math.cos(t * 0.7) * 0.025;
        waveAmp = 0.045;
      } else if (isEditingSigil) {
        targetX = 0;
        targetY = 0.22;
        targetZ = 0.35;
        targetRotX = -0.05;
        targetRotY = 0;
        targetRotZ = 0;
        waveAmp = 0;
      } else {
        targetY = 0.28 + (rt.isFloatingMotion ? Math.sin(t * 1.35) * 0.07 : 0);
        targetRotX = -0.17 - rt.pointerY * 0.12;
        targetRotY = -0.22 + rt.pointerX * 0.16;
        targetRotZ = 0.07;
      }

      cardHandle.group.position.x += (targetX - cardHandle.group.position.x) * 0.085;
      cardHandle.group.position.y += (targetY - cardHandle.group.position.y) * 0.085;
      cardHandle.group.position.z += (targetZ - cardHandle.group.position.z) * 0.085;
      cardHandle.group.rotation.x += (targetRotX - cardHandle.group.rotation.x) * 0.085;
      cardHandle.group.rotation.y += (targetRotY - cardHandle.group.rotation.y) * 0.085;
      cardHandle.group.rotation.z += (targetRotZ - cardHandle.group.rotation.z) * 0.085;

      cardHandle.applyWave(t, waveAmp, 0);
      cardHandle.group.updateMatrixWorld(true);

      // Project selected sigil onto 2D screen coordinates for the circular transform gizmo!
      if (isEditingSigil && rt.selectedSigilUid) {
        const activeSigil = rt.design.sigils.find((s) => s.uid === rt.selectedSigilUid);
        if (activeSigil) {
          const lx = (activeSigil.x - 0.5) * CARD_WIDTH;
          const ly = (0.5 - activeSigil.y) * CARD_HEIGHT;
          tmpVec.set(lx, ly, CARD_DEPTH * 0.6).applyMatrix4(cardHandle.mesh.matrixWorld);
          tmpVec.project(camera);

          const radWorld = CARD_WIDTH * 0.44 * activeSigil.scale;
          tmpEdgeVec
            .set(lx + radWorld, ly, CARD_DEPTH * 0.6)
            .applyMatrix4(cardHandle.mesh.matrixWorld);
          tmpEdgeVec.project(camera);

          const w = container.clientWidth;
          const h = container.clientHeight;
          const sx = (tmpVec.x * 0.5 + 0.5) * w;
          const sy = (-tmpVec.y * 0.5 + 0.5) * h;
          const ex = (tmpEdgeVec.x * 0.5 + 0.5) * w;
          const ey = (-tmpEdgeVec.y * 0.5 + 0.5) * h;
          const radiusPx = Math.max(38, Math.min(180, Math.hypot(ex - sx, ey - sy)));

          const nextGizmo = { x: sx, y: sy, radiusPx, visible: true };
          gizmoPosRef.current = nextGizmo;
          setGizmoPos((prev) => {
            if (
              prev.visible &&
              Math.abs(prev.x - sx) < 0.4 &&
              Math.abs(prev.y - sy) < 0.4 &&
              Math.abs(prev.radiusPx - radiusPx) < 0.4
            ) {
              return prev;
            }
            return nextGizmo;
          });
        }
      } else {
        gizmoPosRef.current.visible = false;
        setGizmoPos((prev) => (prev.visible ? { ...prev, visible: false } : prev));
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(animId);
      dom.removeEventListener('pointerdown', onCanvasPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('resize', onResize);
      cardHandle.dispose();
      altarTable.dispose();
      renderer.dispose();
      if (dom.parentNode === container) {
        container.removeChild(dom);
      }
    };
  }, [screenToCardUV]);

  // Stable global drag listeners (never torn down mid-drag!) for smooth continuous sigil dragging, rotating & resizing
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const rt = runtimeRef.current;
      if (rt.dragMode === 'none' || !rt.selectedSigilUid) return;
      e.preventDefault();

      if (rt.dragMode === 'move_sigil') {
        const uv = screenToCardUV(e.clientX, e.clientY);
        if (!uv) return;
        const nx = Math.max(0.08, Math.min(0.92, uv.u + rt.grabOffsetU));
        const ny = Math.max(0.12, Math.min(0.84, uv.v + rt.grabOffsetV));

        setDesign((prev) => {
          const next: TarotCardDesign = {
            ...prev,
            sigils: prev.sigils.map((s) =>
              s.uid === rt.selectedSigilUid ? { ...s, x: nx, y: ny } : s
            ),
          };
          rt.design = next;
          return next;
        });
      } else if (rt.dragMode === 'transform_sigil') {
        const gx = gizmoPosRef.current.x;
        const gy = gizmoPosRef.current.y;
        const dx = e.clientX - gx;
        const dy = e.clientY - gy;
        const currentDist = Math.max(20, Math.hypot(dx, dy));
        const currentAngle = Math.atan2(dy, dx);
        const angleDelta = currentAngle - rt.transformAnchorAngle;
        const scaleRatio = currentDist / Math.max(20, rt.transformStartDist);
        const nextScale = Math.max(0.16, Math.min(0.86, rt.transformStartScale * scaleRatio));
        const nextRot = rt.transformStartRot + angleDelta;

        setDesign((prev) => {
          const next: TarotCardDesign = {
            ...prev,
            sigils: prev.sigils.map((s) =>
              s.uid === rt.selectedSigilUid ? { ...s, scale: nextScale, rotation: nextRot } : s
            ),
          };
          rt.design = next;
          return next;
        });
      }
    };

    const endDrag = () => {
      if (runtimeRef.current.dragMode !== 'none') {
        runtimeRef.current.dragMode = 'none';
        const latest = runtimeRef.current.design;
        setHistory((h) => {
          const trimmed = h.slice(0, historyIndexRef.current + 1);
          const updated = [...trimmed, latest].slice(-30);
          setHistoryIndex(updated.length - 1);
          return updated;
        });
      }
    };

    window.addEventListener('pointermove', onMove, { passive: false });
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
    window.addEventListener('blur', endDrag);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', endDrag);
      window.removeEventListener('pointercancel', endDrag);
      window.removeEventListener('blur', endDrag);
    };
  }, [screenToCardUV]);

  const activeSigil: PlacedSigil | null = useMemo(
    () => design.sigils.find((s) => s.uid === selectedSigilUid) || null,
    [design.sigils, selectedSigilUid]
  );

  const addSigil = (sigilId: SigilId) => {
    const uid = `sigil-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const newSigil: PlacedSigil = {
      uid,
      sigilId,
      x: 0.5 + (Math.random() - 0.5) * 0.12,
      y: 0.46 + (Math.random() - 0.5) * 0.12,
      scale: 0.42,
      rotation: 0,
      flipX: false,
      color: '#FFD166',
      foil: true,
    };
    commitDesign((prev) => ({
      ...prev,
      sigils: [...prev.sigils, newSigil],
    }));
    setSelectedSigilUid(uid);
  };

  const updateActiveSigil = (patch: Partial<PlacedSigil>) => {
    if (!selectedSigilUid) return;
    commitDesign((prev) => ({
      ...prev,
      sigils: prev.sigils.map((s) => (s.uid === selectedSigilUid ? { ...s, ...patch } : s)),
    }));
  };

  const deleteActiveSigil = useCallback(() => {
    if (!selectedSigilUid) return;
    commitDesign((prev) => ({
      ...prev,
      sigils: prev.sigils.filter((s) => s.uid !== selectedSigilUid),
    }));
    setSelectedSigilUid(null);
  }, [commitDesign, selectedSigilUid]);

  // Studio keyboard shortcuts (Escape, Delete/Backspace, Ctrl+Z / Ctrl+Y)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if (e.key === 'Escape') {
        if (isFinalized) {
          setIsFinalized(false);
          setIsFlippedBack(false);
        } else if (selectedSigilUid) {
          setSelectedSigilUid(null);
        }
      } else if (e.key === 'Enter' && !isFinalized) {
        if (selectedSigilUid) {
          setSelectedSigilUid(null);
        } else {
          setIsFinalized(true);
          setIsFlippedBack(false);
        }
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && selectedSigilUid && !isFinalized) {
        e.preventDefault();
        deleteActiveSigil();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) handleRedo();
        else handleUndo();
      } else if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        handleRedo();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [deleteActiveSigil, isFinalized, selectedSigilUid, historyIndex, history]);

  const randomizeOracleMuse = () => {
    const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
    const stock = pick(STOCK_PRESETS);
    const romans = ['0', 'I', 'II', 'VII', 'IX', 'X', 'XIII', 'XVII', 'XVIII', 'XIX', 'XXI'];
    const titles = [
      'THE ASTRAL VEIL',
      'OBSIDIAN MIRROR',
      'SOLAR ECLIPSE',
      'LUNAR ORBIT',
      'THE GILDED KEY',
      'NOCTURNE BLOOM',
      'KINETIC ORACLE',
    ];
    const sig1 = pick(SIGIL_CATALOG);
    const sig2 = pick(SIGIL_CATALOG.filter((s) => s.id !== sig1.id));

    const next: TarotCardDesign = {
      stockColor: stock.hex,
      secondaryGlowColor: stock.glow,
      patternId: pick(PATTERN_CATALOG).id,
      patternColor: stock.hex === '#EDE2F8' || stock.hex === '#BC96E6' ? '#210B2C' : '#BC96E6',
      patternOpacity: 0.34,
      printId: pick(PRINT_CATALOG).id,
      printAccentColor: '#BC96E6',
      borderId: pick(BORDER_CATALOG.filter((b) => b.id !== 'none')).id,
      borderColor: stock.hex === '#EDE2F8' ? '#210B2C' : '#FFD166',
      romanNumeral: pick(romans),
      title: pick(titles),
      subtitle: '',
      holoIntensity: 0.65,
      sigils: [
        {
          uid: `rand-1-${Date.now()}`,
          sigilId: sig1.id,
          x: 0.5,
          y: 0.44,
          scale: 0.48,
          rotation: 0,
          flipX: false,
          color: stock.hex === '#EDE2F8' ? '#210B2C' : '#FFD166',
          foil: true,
        },
        {
          uid: `rand-2-${Date.now()}`,
          sigilId: sig2.id,
          x: 0.5,
          y: 0.68,
          scale: 0.28,
          rotation: 0,
          flipX: false,
          color: '#BC96E6',
          foil: true,
        },
      ],
    };
    setSelectedSigilUid(null);
    commitDesign(next);
  };

  const handleDownloadHighRes = () => {
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = 1024;
    exportCanvas.height = 1664;
    renderTarotCard(design, exportCanvas, null);
    const link = document.createElement('a');
    const safeName = (design.title || 'arcana-card').toLowerCase().replace(/[^a-z0-9]+/g, '-');
    link.download = `${safeName}.png`;
    link.href = exportCanvas.toDataURL('image/png');
    link.click();
  };

  return (
    <div className="relative w-full h-full overflow-hidden">
      {/* Three.js Studio Canvas */}
      <div ref={mountRef} className="w-full h-full touch-none" />

      {/* On-Canvas Interactive Circular Transform Gizmo */}
      {gizmoPos.visible && activeSigil && !isFinalized && (
        <div
          className="fixed z-20 pointer-events-none"
          style={{
            left: gizmoPos.x,
            top: gizmoPos.y,
            transform: 'translate(-50%, -50%)',
          }}
        >
          <div
            onPointerDown={(e) => {
              e.preventDefault();
              e.stopPropagation();
              const uv = screenToCardUV(e.clientX, e.clientY);
              if (uv) {
                runtimeRef.current.grabOffsetU = activeSigil.x - uv.u;
                runtimeRef.current.grabOffsetV = activeSigil.y - uv.v;
              } else {
                runtimeRef.current.grabOffsetU = 0;
                runtimeRef.current.grabOffsetV = 0;
              }
              runtimeRef.current.dragMode = 'move_sigil';
            }}
            onMouseEnter={() => onHoverInteractive(true, 'DRAG TO MOVE')}
            onMouseLeave={() => onHoverInteractive(false)}
            className="pointer-events-auto relative rounded-full border-2 border-[#F5EFFA]/90 shadow-[0_0_25px_rgba(255,209,102,0.45)] cursor-move touch-none flex items-center justify-center transition-shadow hover:border-[#FFD166]"
            style={{
              width: gizmoPos.radiusPx * 2,
              height: gizmoPos.radiusPx * 2,
            }}
          >
            <div className="absolute inset-2 rounded-full border border-dashed border-[#FFD166]/45 pointer-events-none" />
            <div className="w-5 h-5 flex items-center justify-center pointer-events-none">
              <span className="w-3 h-[1.5px] bg-[#FFD166] absolute" />
              <span className="h-3 w-[1.5px] bg-[#FFD166] absolute" />
            </div>

            <div
              onPointerDown={(e) => {
                e.preventDefault();
                e.stopPropagation();
                const dx = e.clientX - gizmoPosRef.current.x;
                const dy = e.clientY - gizmoPosRef.current.y;
                runtimeRef.current.dragMode = 'transform_sigil';
                runtimeRef.current.transformAnchorAngle = Math.atan2(dy, dx);
                runtimeRef.current.transformStartRot = activeSigil.rotation;
                runtimeRef.current.transformStartScale = activeSigil.scale;
                runtimeRef.current.transformStartDist = Math.max(20, Math.hypot(dx, dy));
              }}
              onMouseEnter={() => onHoverInteractive(true, 'ROTATE & SIZE')}
              onMouseLeave={() => onHoverInteractive(false)}
              title="Drag to rotate and resize"
              className="pointer-events-auto absolute -right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-[#FFD166] border-2 border-[#210B2C] shadow-lg cursor-grab active:cursor-grabbing touch-none flex items-center justify-center"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#210B2C]" />
            </div>
          </div>
        </div>
      )}

      {/* REDESIGNED ARCHITECTURAL WORKBENCH DRAWER (Matches Gallery Restraint) */}
      {!isFinalized && !activeSigil && activeTab && (
        <div className="fixed inset-x-0 bottom-12 z-20 border-t border-[#BC96E6]/18 bg-[#12041A]/86 backdrop-blur-xl px-6 sm:px-10 py-3.5">
          <div className="max-w-4xl mx-auto">
            {activeTab === 'stock' && (
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3 flex-wrap">
                  <span className="font-mono-arcane text-[10px] uppercase tracking-[0.22em] text-[#F5EFFA]/55">
                    Tone
                  </span>
                  <input
                    type="color"
                    value={design.stockColor}
                    onChange={(e) =>
                      commitDesign((prev) => ({ ...prev, stockColor: e.target.value }))
                    }
                    title="Custom Stock Color"
                    className="w-6 h-6 cursor-pointer"
                  />
                  <div className="h-4 w-[1px] bg-[#BC96E6]/20" />
                  {STOCK_PRESETS.map((preset) => (
                    <button
                      key={preset.name}
                      onClick={() =>
                        commitDesign((prev) => ({
                          ...prev,
                          stockColor: preset.hex,
                          secondaryGlowColor: preset.glow,
                        }))
                      }
                      title={preset.name}
                      className={`w-6 h-6 rounded-full border transition-transform hover:scale-110 cursor-pointer ${
                        design.stockColor.toLowerCase() === preset.hex.toLowerCase()
                          ? 'border-[#FFD166] ring-2 ring-[#FFD166]/35 scale-110'
                          : 'border-[#F5EFFA]/25'
                      }`}
                      style={{ backgroundColor: preset.hex }}
                    />
                  ))}
                </div>

                <div className="flex items-center gap-3 font-mono-arcane text-[10px] uppercase tracking-[0.2em] text-[#F5EFFA]/65">
                  <span>Foil Sheen</span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.05}
                    value={design.holoIntensity}
                    onChange={(e) =>
                      commitDesign((prev) => ({
                        ...prev,
                        holoIntensity: parseFloat(e.target.value),
                      }))
                    }
                    className="w-24 accent-[#FFD166] cursor-pointer"
                  />
                </div>
              </div>
            )}

            {activeTab === 'geometry' && (
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-5 overflow-x-auto custom-scroll py-0.5">
                  {PATTERN_CATALOG.map((pat) => (
                    <button
                      key={pat.id}
                      onClick={() => commitDesign((prev) => ({ ...prev, patternId: pat.id }))}
                      className={`pb-0.5 font-mono-arcane text-[10px] uppercase tracking-[0.18em] whitespace-nowrap transition-colors cursor-pointer ${
                        design.patternId === pat.id
                          ? 'text-[#FFD166] border-b border-[#FFD166]'
                          : 'text-[#F5EFFA]/65 hover:text-[#F5EFFA]'
                      }`}
                    >
                      {pat.name}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    {SIGIL_SWATCHES.map((col) => (
                      <button
                        key={col}
                        onClick={() => commitDesign((prev) => ({ ...prev, patternColor: col }))}
                        className={`w-4 h-4 rounded-full border cursor-pointer ${
                          design.patternColor === col
                            ? 'border-[#FFD166] ring-2 ring-[#FFD166]/35'
                            : 'border-[#F5EFFA]/30'
                        }`}
                        style={{ backgroundColor: col }}
                      />
                    ))}
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={0.85}
                    step={0.05}
                    value={design.patternOpacity}
                    onChange={(e) =>
                      commitDesign((prev) => ({
                        ...prev,
                        patternOpacity: parseFloat(e.target.value),
                      }))
                    }
                    title="Pattern Opacity"
                    className="w-20 accent-[#FFD166] cursor-pointer"
                  />
                </div>
              </div>
            )}

            {activeTab === 'print' && (
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-5 overflow-x-auto custom-scroll py-0.5">
                  {PRINT_CATALOG.map((pr) => (
                    <button
                      key={pr.id}
                      onClick={() => commitDesign((prev) => ({ ...prev, printId: pr.id }))}
                      className={`pb-0.5 font-mono-arcane text-[10px] uppercase tracking-[0.18em] whitespace-nowrap transition-colors cursor-pointer ${
                        design.printId === pr.id
                          ? 'text-[#FFD166] border-b border-[#FFD166]'
                          : 'text-[#F5EFFA]/65 hover:text-[#F5EFFA]'
                      }`}
                    >
                      {pr.name}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <span className="font-mono-arcane text-[10px] uppercase tracking-[0.18em] text-[#F5EFFA]/55 mr-1">
                    Tint
                  </span>
                  {SIGIL_SWATCHES.map((col) => (
                    <button
                      key={col}
                      onClick={() => commitDesign((prev) => ({ ...prev, printAccentColor: col }))}
                      className={`w-4 h-4 rounded-full border cursor-pointer ${
                        design.printAccentColor === col
                          ? 'border-[#FFD166] ring-2 ring-[#FFD166]/35'
                          : 'border-[#F5EFFA]/30'
                      }`}
                      style={{ backgroundColor: col }}
                    />
                  ))}
                </div>
              </div>
            )}

            {activeTab === 'border' && (
              <div className="flex flex-col gap-3">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-5 overflow-x-auto custom-scroll py-0.5">
                    {BORDER_CATALOG.map((b) => (
                      <button
                        key={b.id}
                        onClick={() => commitDesign((prev) => ({ ...prev, borderId: b.id }))}
                        className={`pb-0.5 font-mono-arcane text-[10px] uppercase tracking-[0.18em] whitespace-nowrap transition-colors cursor-pointer ${
                          design.borderId === b.id
                            ? 'text-[#FFD166] border-b border-[#FFD166]'
                            : 'text-[#F5EFFA]/65 hover:text-[#F5EFFA]'
                        }`}
                      >
                        {b.name}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-2">
                    {SIGIL_SWATCHES.map((col) => (
                      <button
                        key={col}
                        onClick={() => commitDesign((prev) => ({ ...prev, borderColor: col }))}
                        className={`w-4 h-4 rounded-full border cursor-pointer ${
                          design.borderColor === col
                            ? 'border-[#FFD166] ring-2 ring-[#FFD166]/35'
                            : 'border-[#F5EFFA]/30'
                        }`}
                        style={{ backgroundColor: col }}
                      />
                    ))}
                  </div>
                </div>

                <div className="flex items-center gap-3 pt-2 border-t border-[#BC96E6]/12">
                  <span className="font-mono-arcane text-[10px] uppercase tracking-[0.2em] text-[#F5EFFA]/50">
                    Engraving
                  </span>
                  <input
                    type="text"
                    value={design.romanNumeral}
                    maxLength={6}
                    onChange={(e) =>
                      commitDesign((prev) => ({ ...prev, romanNumeral: e.target.value }), false)
                    }
                    placeholder="XVII"
                    className="w-16 px-2 py-1 bg-transparent border-b border-[#BC96E6]/35 text-xs font-serif-display text-[#FFD166] text-center focus:outline-none focus:border-[#FFD166]"
                  />
                  <input
                    type="text"
                    value={design.title}
                    maxLength={22}
                    onChange={(e) =>
                      commitDesign((prev) => ({ ...prev, title: e.target.value }), false)
                    }
                    placeholder="CARD TITLE"
                    className="flex-1 max-w-xs px-2 py-1 bg-transparent border-b border-[#BC96E6]/35 text-xs font-serif-display tracking-[0.14em] text-[#F5EFFA] uppercase focus:outline-none focus:border-[#FFD166]"
                  />
                </div>
              </div>
            )}

            {activeTab === 'sigils' && (
              <div className="flex items-center justify-between gap-2 overflow-x-auto custom-scroll py-0.5">
                {SIGIL_CATALOG.map((sig) => (
                  <button
                    key={sig.id}
                    onClick={() => addSigil(sig.id)}
                    title={`Stamp ${sig.name}`}
                    className="group shrink-0 w-14 h-15 bg-[#1B0825]/60 border border-[#BC96E6]/20 hover:border-[#FFD166]/80 flex flex-col items-center justify-center p-1 transition-all cursor-pointer"
                  >
                    <img
                      src={getSigilThumbnail(sig.id, '#FFD166')}
                      alt={sig.name}
                      className="w-9 h-9 object-contain group-hover:scale-110 transition-transform"
                    />
                    <span className="text-[8px] font-mono-arcane text-[#F5EFFA]/60 group-hover:text-[#FFD166] truncate w-full text-center mt-0.5">
                      {sig.name.split(' ').pop()}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* REDESIGNED ARCHITECTURAL BOTTOM RAIL (Matches Virtual Gallery Footer!) */}
      {!isFinalized && (
        <div className="fixed inset-x-0 bottom-0 z-20 h-12 px-5 sm:px-8 border-t border-[#BC96E6]/18 bg-[#12041A]/85 backdrop-blur-md flex items-center justify-between gap-4">
          {activeSigil ? (
            /* Clean Inline Sigil Transform Rail */
            <>
              <div className="flex items-center gap-4">
                <button
                  onClick={() => setSelectedSigilUid(null)}
                  className="flex items-center gap-1.5 font-mono-arcane text-[10px] uppercase tracking-[0.2em] text-[#FFD166] hover:text-[#F5EFFA] transition-colors cursor-pointer"
                >
                  <Check className="w-3.5 h-3.5" />
                  DONE
                </button>
                <span className="w-[1px] h-3.5 bg-[#BC96E6]/25" />
                <button
                  onClick={deleteActiveSigil}
                  className="flex items-center gap-1.5 font-mono-arcane text-[10px] uppercase tracking-[0.2em] text-[#F5EFFA]/65 hover:text-red-300 transition-colors cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  REMOVE
                </button>
                <span className="w-[1px] h-3.5 bg-[#BC96E6]/25" />
                <button
                  onClick={() => updateActiveSigil({ flipX: !activeSigil.flipX })}
                  className="flex items-center gap-1.5 font-mono-arcane text-[10px] uppercase tracking-[0.2em] text-[#F5EFFA]/75 hover:text-[#FFD166] transition-colors cursor-pointer"
                >
                  <FlipHorizontal2 className="w-3.5 h-3.5" />
                  FLIP
                </button>
              </div>

              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  {SIGIL_SWATCHES.map((col) => (
                    <button
                      key={col}
                      onClick={() => updateActiveSigil({ color: col })}
                      className={`w-4 h-4 rounded-full border cursor-pointer ${
                        activeSigil.color === col
                          ? 'border-[#FFD166] ring-2 ring-[#FFD166]/40'
                          : 'border-[#F5EFFA]/30'
                      }`}
                      style={{ backgroundColor: col }}
                    />
                  ))}
                </div>
                <span className="hidden md:inline font-mono-arcane text-[9px] uppercase tracking-[0.2em] text-[#F5EFFA]/45 pl-2 border-l border-[#BC96E6]/20">
                  Drag ring to move · Knob to rotate &amp; size
                </span>
              </div>
            </>
          ) : (
            /* Clean Typographic Workbench Tabs + Subtle Controls + Finalize */
            <>
              {/* Left: Pure Typographic Layer Tabs */}
              <div className="flex items-center gap-4 sm:gap-7 overflow-x-auto">
                {(
                  [
                    { id: 'stock', label: 'Stock' },
                    { id: 'geometry', label: 'Geometry' },
                    { id: 'print', label: 'Print' },
                    { id: 'border', label: 'Border' },
                    { id: 'sigils', label: 'Sigils' },
                  ] as const
                ).map(({ id, label }) => (
                  <button
                    key={id}
                    onClick={() => setActiveTab((prev) => (prev === id ? null : id))}
                    className={`font-mono-arcane text-[10px] sm:text-[11px] uppercase tracking-[0.2em] pb-0.5 transition-colors cursor-pointer whitespace-nowrap ${
                      activeTab === id
                        ? 'text-[#FFD166] border-b border-[#FFD166]'
                        : 'text-[#F5EFFA]/70 hover:text-[#F5EFFA]'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* Right: Minimal Utility Actions + Finalize */}
              <div className="flex items-center gap-3 sm:gap-4 shrink-0">
                <div className="hidden md:flex items-center gap-2.5 text-[#F5EFFA]/65">
                  <button
                    onClick={handleUndo}
                    disabled={historyIndex <= 0}
                    title="Undo"
                    className="p-1 hover:text-[#FFD166] disabled:opacity-25 transition-colors cursor-pointer"
                  >
                    <Undo2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={handleRedo}
                    disabled={historyIndex >= history.length - 1}
                    title="Redo"
                    className="p-1 hover:text-[#FFD166] disabled:opacity-25 transition-colors cursor-pointer"
                  >
                    <Redo2 className="w-3.5 h-3.5" />
                  </button>
                  <span className="w-[1px] h-3.5 bg-[#BC96E6]/20" />
                  <button
                    onClick={() => setIsFloatingMotion((v) => !v)}
                    className="font-mono-arcane text-[10px] uppercase tracking-[0.18em] hover:text-[#FFD166] transition-colors cursor-pointer"
                  >
                    {isFloatingMotion ? 'Float' : 'Still'}
                  </button>
                  <button
                    onClick={randomizeOracleMuse}
                    title="Randomize"
                    className="p-1 hover:text-[#FFD166] transition-colors cursor-pointer"
                  >
                    <Shuffle className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => {
                      setSelectedSigilUid(null);
                      commitDesign(DEFAULT_FORGE_DESIGN);
                    }}
                    title="Reset"
                    className="p-1 hover:text-[#FFD166] transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>

                <span className="hidden md:inline-block w-[1px] h-4 bg-[#BC96E6]/25" />

                <button
                  onClick={() => {
                    setSelectedSigilUid(null);
                    setIsFinalized(true);
                    setIsFlippedBack(false);
                  }}
                  onMouseEnter={() => onHoverInteractive(true, 'FINALIZE PLATE')}
                  onMouseLeave={() => onHoverInteractive(false)}
                  className="group flex items-center gap-2 font-mono-arcane text-[10px] sm:text-[11px] uppercase tracking-[0.22em] text-[#FFD166] hover:text-[#F5EFFA] transition-colors cursor-pointer"
                >
                  <span className="border-b border-[#FFD166]/55 group-hover:border-[#F5EFFA] pb-0.5 transition-colors">
                    FINALIZE
                  </span>
                  <span className="opacity-65">[↵]</span>
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {/* TAROT-INSPIRED CARVED GEMSTONE / FACETED CRYSTAL FINALIZE TABLET */}
      {isFinalized && (
        <div className="fixed inset-x-4 mx-auto sm:inset-x-auto sm:mx-0 sm:right-14 top-1/2 -translate-y-1/2 z-30 w-[calc(100vw-2rem)] max-w-[360px]">
          <div
            className="relative px-9 py-11 backdrop-blur-xl shadow-[0_32px_90px_rgba(6,1,14,0.9)]"
            style={{
              clipPath:
                'polygon(12% 0%, 88% 0%, 100% 8%, 100% 92%, 88% 100%, 12% 100%, 0% 92%, 0% 8%)',
              background:
                'linear-gradient(148deg, rgba(44, 15, 62, 0.92) 0%, rgba(22, 6, 32, 0.96) 52%, rgba(33, 11, 44, 0.94) 100%)',
            }}
          >
            {/* Etched Faceted Crystal SVG Bevels & Carved Gemstone Linework */}
            <svg
              viewBox="0 0 360 440"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-0 w-full h-full"
            >
              <defs>
                <linearGradient id="gemFacetSheen" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#BC96E6" stopOpacity="0.18" />
                  <stop offset="45%" stopColor="#FFD166" stopOpacity="0.03" />
                  <stop offset="100%" stopColor="#BC96E6" stopOpacity="0.14" />
                </linearGradient>
                <linearGradient id="carvedGold" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FFD166" stopOpacity="0.72" />
                  <stop offset="50%" stopColor="#BC96E6" stopOpacity="0.45" />
                  <stop offset="100%" stopColor="#FFD166" stopOpacity="0.72" />
                </linearGradient>
              </defs>

              {/* Diagonal crystalline refraction plane */}
              <polygon points="43,0 317,0 360,35 120,440 43,440 0,405 0,35" fill="url(#gemFacetSheen)" />

              {/* Outer emerald-cut gemstone border */}
              <polygon
                points="44,2 316,2 358,36 358,404 316,438 44,438 2,404 2,36"
                fill="none"
                stroke="url(#carvedGold)"
                strokeWidth="1.4"
              />

              {/* Inner recessed crystal table facet */}
              <polygon
                points="56,16 304,16 344,48 344,392 304,424 56,424 16,392 16,48"
                fill="none"
                stroke="rgba(188,150,230,0.28)"
                strokeWidth="0.9"
              />

              {/* 8 Carved Facet Miter Ridges connecting outer bevel to inner crystal table */}
              <g stroke="rgba(255,209,102,0.34)" strokeWidth="0.85">
                <line x1="44" y1="2" x2="56" y2="16" />
                <line x1="316" y1="2" x2="304" y2="16" />
                <line x1="358" y1="36" x2="344" y2="48" />
                <line x1="358" y1="404" x2="344" y2="392" />
                <line x1="316" y1="438" x2="304" y2="424" />
                <line x1="44" y1="438" x2="56" y2="424" />
                <line x1="2" y1="404" x2="16" y2="392" />
                <line x1="2" y1="36" x2="16" y2="48" />
              </g>

              {/* Top & bottom carved diamond apex chisel marks */}
              <polygon points="180,10 185,16 180,22 175,16" fill="#FFD166" fillOpacity="0.8" />
              <polygon points="180,418 185,424 180,430 175,424" fill="#FFD166" fillOpacity="0.8" />
            </svg>

            {/* Close icon etched into upper-right facet */}
            <button
              onClick={() => {
                setIsFinalized(false);
                setIsFlippedBack(false);
              }}
              aria-label="Close finalized view"
              className="absolute top-6 right-7 z-10 p-1 text-[#F5EFFA]/55 hover:text-[#FFD166] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            {/* Carved Content Inside the Gemstone */}
            <div className="relative z-10 flex flex-col items-center text-center">
              <p className="font-mono-arcane text-[10px] uppercase tracking-[0.34em] text-[#FFD166]/90">
                Forged Edition
              </p>

              {/* Carved vertical chisel stem */}
              <div className="w-[1px] h-7 bg-gradient-to-b from-[#FFD166]/65 to-transparent my-4" />

              {design.romanNumeral.trim() && (
                <span className="font-serif-display text-sm tracking-[0.32em] text-[#BC96E6]">
                  {design.romanNumeral.toUpperCase()}
                </span>
              )}

              <h2 className="font-serif-editorial font-light text-3xl sm:text-4xl text-[#F5EFFA] tracking-[0.04em] leading-tight mt-1.5">
                {(design.title || 'UNTITLED ARCANA')
                  .toLowerCase()
                  .replace(/\b\w/g, (c) => c.toUpperCase())}
              </h2>

              {/* Etched horizontal diamond rule */}
              <div className="w-full flex items-center justify-center gap-3 my-7">
                <span className="h-[1px] flex-1 bg-gradient-to-r from-transparent to-[#FFD166]/45" />
                <span className="w-1.5 h-1.5 rotate-45 border border-[#FFD166]/80" />
                <span className="h-[1px] flex-1 bg-gradient-to-l from-transparent to-[#FFD166]/45" />
              </div>

              {/* Primary Carved Download Plate Action */}
              <button
                onClick={handleDownloadHighRes}
                className="w-full py-3 px-5 border border-[#FFD166]/70 bg-[#FFD166]/10 hover:bg-[#FFD166] text-[#FFD166] hover:text-[#210B2C] font-mono-arcane text-[10px] font-bold uppercase tracking-[0.24em] transition-all flex items-center justify-center gap-2 cursor-pointer"
                style={{
                  clipPath:
                    'polygon(4% 0%, 96% 0%, 100% 24%, 100% 76%, 96% 100%, 4% 100%, 0% 76%, 0% 24%)',
                }}
              >
                <Download className="w-3.5 h-3.5" />
                Download Plate (PNG)
              </button>

              {/* Secondary Engraved Stone Actions */}
              <div className="mt-6 flex items-center justify-center gap-6 font-mono-arcane text-[10px] uppercase tracking-[0.2em]">
                <button
                  onClick={() => setIsFlippedBack((v) => !v)}
                  className="flex items-center gap-1.5 text-[#F5EFFA]/80 hover:text-[#FFD166] transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  {isFlippedBack ? 'View Front' : 'Flip Back'}
                </button>
                <span className="w-1 h-1 rotate-45 bg-[#BC96E6]/45" />
                <button
                  onClick={() => {
                    setIsFinalized(false);
                    setIsFlippedBack(false);
                  }}
                  className="text-[#F5EFFA]/65 hover:text-[#F5EFFA] transition-colors cursor-pointer"
                >
                  Keep Editing
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
