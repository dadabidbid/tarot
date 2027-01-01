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
  generateOracleReading,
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
import {
  Check,
  Download,
  FlipHorizontal2,
  Frame,
  Grid,
  Info,
  Palette,
  Redo2,
  RefreshCw,
  RotateCcw,
  Shuffle,
  Sparkles,
  Stamp,
  Trash2,
  Undo2,
  Waves,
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
  const [showInfoTip, setShowInfoTip] = useState(false);

  // Screen coordinates for the live 3D-projected circular transform gizmo
  const [gizmoPos, setGizmoPos] = useState<{ x: number; y: number; radiusPx: number; visible: boolean }>({
    x: 0,
    y: 0,
    radiusPx: 72,
    visible: false,
  });

  // Sync external remix design changes
  useEffect(() => {
    setDesign(initialDesign);
    setHistory([initialDesign]);
    setHistoryIndex(0);
    setSelectedSigilUid(null);
    setIsFinalized(false);
    setIsFlippedBack(false);
  }, [initialDesign]);

  const commitDesign = useCallback(
    (updater: TarotCardDesign | ((prev: TarotCardDesign) => TarotCardDesign), recordHistory = true) => {
      setDesign((prev) => {
        const next = typeof updater === 'function' ? updater(prev) : updater;
        onDesignChange(next);
        if (recordHistory) {
          setHistory((h) => {
            const trimmed = h.slice(0, historyIndex + 1);
            const updated = [...trimmed, next].slice(-30);
            setHistoryIndex(updated.length - 1);
            return updated;
          });
        }
        return next;
      });
    },
    [historyIndex, onDesignChange]
  );

  const handleUndo = () => {
    if (historyIndex <= 0) return;
    const prevIdx = historyIndex - 1;
    setHistoryIndex(prevIdx);
    const prevDesign = history[prevIdx];
    setDesign(prevDesign);
    onDesignChange(prevDesign);
    setSelectedSigilUid(null);
  };

  const handleRedo = () => {
    if (historyIndex >= history.length - 1) return;
    const nextIdx = historyIndex + 1;
    setHistoryIndex(nextIdx);
    const nextDesign = history[nextIdx];
    setDesign(nextDesign);
    onDesignChange(nextDesign);
    setSelectedSigilUid(null);
  };

  // Live refs for Three.js loop
  const cardHandleRef = useRef<TarotCard3DHandle | null>(null);
  const studioFloorMatRef = useRef<THREE.MeshStandardMaterial | null>(null);
  const sceneBgTargetRef = useRef<THREE.Color>(computeStudioTint(initialDesign.stockColor));
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const cardGroupRef = useRef<THREE.Group | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);

  const runtimeRef = useRef({
    design,
    selectedSigilUid,
    isFloatingMotion,
    isFinalized,
    isFlippedBack,
    pointerX: 0,
    pointerY: 0,
    dragMode: 'none' as 'none' | 'move_sigil' | 'transform_sigil',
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

  // Build Three.js Studio Scene (honoring Video 2 & Image 4's angled studio sunlight & cast shadow)
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    const currentBg = computeStudioTint(runtimeRef.current.design.stockColor);
    scene.background = currentBg.clone();

    const camera = new THREE.PerspectiveCamera(
      34,
      container.clientWidth / container.clientHeight,
      0.1,
      50
    );
    camera.position.set(0, 0.35, 7.6);
    cameraRef.current = camera;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);
    rendererRef.current = renderer;

    // Dramatic angled Studio Lighting (casting crisp soft shadow onto studio backdrop like Video 2!)
    const ambient = new THREE.AmbientLight('#D6B8F2', 0.72);
    scene.add(ambient);

    const sunLight = new THREE.DirectionalLight('#FFF0C8', 2.45);
    sunLight.position.set(-4.2, 5.4, 6.2);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 1;
    sunLight.shadow.camera.far = 22;
    sunLight.shadow.camera.left = -5;
    sunLight.shadow.camera.right = 5;
    sunLight.shadow.camera.top = 5;
    sunLight.shadow.camera.bottom = -5;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.radius = 4;
    scene.add(sunLight);

    // Subtle secondary lavender fill light + gold glint light
    const rimLight = new THREE.PointLight('#BC96E6', 2.4, 18);
    rimLight.position.set(4.5, -2.5, 4.5);
    scene.add(rimLight);

    const foilGlintLight = new THREE.PointLight('#FFD166', 2.2, 16);
    foilGlintLight.position.set(2.5, 3.2, 5.2);
    scene.add(foilGlintLight);

    // Studio Backdrop Plane receiving soft cast shadow + angled gobo light gradient!
    const goboCanvas = document.createElement('canvas');
    goboCanvas.width = 1024;
    goboCanvas.height = 1024;
    const gctx = goboCanvas.getContext('2d')!;
    // Diagonal sunlit window beam effect directly honoring Image 4 & Video 2
    gctx.fillStyle = '#4e3b5c';
    gctx.fillRect(0, 0, 1024, 1024);
    const beam = gctx.createRadialGradient(340, 260, 80, 420, 380, 680);
    beam.addColorStop(0, '#c6b0dc');
    beam.addColorStop(0.55, '#7c6294');
    beam.addColorStop(1, '#322040');
    gctx.fillStyle = beam;
    gctx.fillRect(0, 0, 1024, 1024);
    // Soft curved shadow curtain on top-right
    gctx.beginPath();
    gctx.moveTo(640, 0);
    gctx.quadraticCurveTo(580, 460, 1024, 620);
    gctx.lineTo(1024, 0);
    gctx.closePath();
    gctx.fillStyle = 'rgba(18, 6, 26, 0.36)';
    gctx.fill();

    const goboTex = new THREE.CanvasTexture(goboCanvas);
    goboTex.colorSpace = THREE.SRGBColorSpace;

    const floorMat = new THREE.MeshStandardMaterial({
      color: currentBg.clone().multiplyScalar(1.35),
      map: goboTex,
      roughness: 0.92,
      metalness: 0.04,
    });
    studioFloorMatRef.current = floorMat;

    const floorMesh = new THREE.Mesh(new THREE.PlaneGeometry(24, 18), floorMat);
    floorMesh.position.set(0, 0, -1.65);
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    // Hero 3D Tarot Card
    const cardHandle = createTarotCard3D(runtimeRef.current.design, 'forge');
    cardHandleRef.current = cardHandle;
    cardGroupRef.current = cardHandle.group;
    scene.add(cardHandle.group);

    // Click on card to pick an existing sigil directly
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
        if (dist < Math.max(0.14, s.scale * 0.44)) {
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

      // Smoothly harmonize studio background & floor color with chosen card stock
      currentBg.lerp(sceneBgTargetRef.current, 0.05);
      (scene.background as THREE.Color).copy(currentBg);
      floorMat.color.copy(currentBg).multiplyScalar(1.42);

      // Gentle foil shimmer light sweep
      foilGlintLight.position.x = Math.sin(t * 0.85) * 4.2 + rt.pointerX * 2.5;
      foilGlintLight.position.y = Math.cos(t * 0.6) * 2.4 + rt.pointerY * 2.2;

      const isEditingSigil = Boolean(rt.selectedSigilUid) && !rt.isFinalized;

      // Card pose targets:
      // - Normal editing: sculptural studio angle like Video 2 (tilted slightly so light & shadow shine)
      // - Active sigil editing: slightly flatter facing camera for effortless drag/rotate/scale precision
      // - Finalized showcase: centered left with dramatic mouse-driven foil tilt + optional 180° flip!
      let targetX = 0;
      let targetY = 0.28;
      let targetZ = 0;
      let targetRotX = -0.18;
      let targetRotY = -0.22;
      let targetRotZ = 0.09;
      let waveAmp = rt.isFloatingMotion ? 0.058 : 0;

      if (rt.isFinalized) {
        targetX = -1.25;
        targetY = 0.1 + Math.sin(t * 1.4) * 0.09;
        targetZ = 0.4;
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

          setGizmoPos((prev) => {
            if (
              prev.visible &&
              Math.abs(prev.x - sx) < 0.4 &&
              Math.abs(prev.y - sy) < 0.4 &&
              Math.abs(prev.radiusPx - radiusPx) < 0.4
            ) {
              return prev;
            }
            return { x: sx, y: sy, radiusPx, visible: true };
          });
        }
      } else {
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
      floorMat.dispose();
      goboTex.dispose();
      renderer.dispose();
      if (dom.parentNode === container) {
        container.removeChild(dom);
      }
    };
  }, [screenToCardUV]);

  // Global drag listeners for the on-canvas circular transform gizmo!
  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const rt = runtimeRef.current;
      if (rt.dragMode === 'none' || !rt.selectedSigilUid) return;

      if (rt.dragMode === 'move_sigil') {
        const uv = screenToCardUV(e.clientX, e.clientY);
        if (!uv) return;
        commitDesign(
          (prev) => ({
            ...prev,
            sigils: prev.sigils.map((s) =>
              s.uid === rt.selectedSigilUid ? { ...s, x: uv.u, y: uv.v } : s
            ),
          }),
          false
        );
      } else if (rt.dragMode === 'transform_sigil') {
        const dx = e.clientX - gizmoPos.x;
        const dy = e.clientY - gizmoPos.y;
        const currentDist = Math.max(20, Math.hypot(dx, dy));
        const currentAngle = Math.atan2(dy, dx);
        const angleDelta = currentAngle - rt.transformAnchorAngle;
        const scaleRatio = currentDist / Math.max(20, rt.transformStartDist);
        const nextScale = Math.max(0.16, Math.min(0.86, rt.transformStartScale * scaleRatio));
        const nextRot = rt.transformStartRot + angleDelta;

        commitDesign(
          (prev) => ({
            ...prev,
            sigils: prev.sigils.map((s) =>
              s.uid === rt.selectedSigilUid ? { ...s, scale: nextScale, rotation: nextRot } : s
            ),
          }),
          false
        );
      }
    };

    const onUp = () => {
      if (runtimeRef.current.dragMode !== 'none') {
        runtimeRef.current.dragMode = 'none';
        // Snapshot the completed drag into history
        setDesign((latest) => {
          setHistory((h) => {
            const trimmed = h.slice(0, historyIndex + 1);
            const updated = [...trimmed, latest].slice(-30);
            setHistoryIndex(updated.length - 1);
            return updated;
          });
          return latest;
        });
      }
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    return () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    };
  }, [commitDesign, gizmoPos.x, gizmoPos.y, historyIndex, screenToCardUV]);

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
        if (isFinalized) setIsFinalized(false);
        else if (selectedSigilUid) setSelectedSigilUid(null);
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
      subtitle: 'FORGED IN ARCANA ATELIER',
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
    link.download = `${safeName}-arcana-atelier.png`;
    link.href = exportCanvas.toDataURL('image/png');
    link.click();
  };

  const oracleReading = useMemo(() => generateOracleReading(design), [design]);

  return (
    <div className="relative w-full h-full overflow-hidden">
      {/* Three.js Studio Canvas */}
      <div ref={mountRef} className="w-full h-full" />

      {/* On-Canvas Interactive Circular Transform Gizmo (exact homage to Image 4 & Video 2!) */}
      {gizmoPos.visible && activeSigil && !isFinalized && (
        <div
          className="fixed z-20 pointer-events-none"
          style={{
            left: gizmoPos.x,
            top: gizmoPos.y,
            transform: 'translate(-50%, -50%)',
          }}
        >
          {/* Main glowing ring (drag inside to move) */}
          <div
            onPointerDown={(e) => {
              e.stopPropagation();
              runtimeRef.current.dragMode = 'move_sigil';
            }}
            onMouseEnter={() => onHoverInteractive(true, 'DRAG TO MOVE')}
            onMouseLeave={() => onHoverInteractive(false)}
            className="pointer-events-auto relative rounded-full border-2 border-[#F5EFFA]/90 shadow-[0_0_25px_rgba(255,209,102,0.45)] cursor-move flex items-center justify-center transition-shadow hover:border-[#FFD166]"
            style={{
              width: gizmoPos.radiusPx * 2,
              height: gizmoPos.radiusPx * 2,
            }}
          >
            {/* Subtle dashed inner orbit ring */}
            <div className="absolute inset-2 rounded-full border border-dashed border-[#FFD166]/45 pointer-events-none" />

            {/* Center move crosshair */}
            <div className="w-5 h-5 flex items-center justify-center pointer-events-none">
              <span className="w-3 h-[1.5px] bg-[#FFD166] absolute" />
              <span className="h-3 w-[1.5px] bg-[#FFD166] absolute" />
            </div>

            {/* Outer Rotate & Scale Handle Knob */}
            <div
              onPointerDown={(e) => {
                e.stopPropagation();
                const dx = e.clientX - gizmoPos.x;
                const dy = e.clientY - gizmoPos.y;
                runtimeRef.current.dragMode = 'transform_sigil';
                runtimeRef.current.transformAnchorAngle = Math.atan2(dy, dx);
                runtimeRef.current.transformStartRot = activeSigil.rotation;
                runtimeRef.current.transformStartScale = activeSigil.scale;
                runtimeRef.current.transformStartDist = Math.max(20, Math.hypot(dx, dy));
              }}
              onMouseEnter={() => onHoverInteractive(true, 'ROTATE & SIZE')}
              onMouseLeave={() => onHoverInteractive(false)}
              title="Drag to rotate and resize"
              className="pointer-events-auto absolute -right-2.5 top-1/2 -translate-y-1/2 w-5 h-5 rounded-full bg-[#FFD166] border-2 border-[#210B2C] shadow-lg cursor-grab active:cursor-grabbing flex items-center justify-center"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#210B2C]" />
            </div>
          </div>
        </div>
      )}

      {/* Right-Side Compact Vertical Control Stack (exact visual layout of Image 4 & Video 2!) */}
      {!isFinalized && (
        <div className="fixed right-6 top-1/2 -translate-y-1/2 z-20 flex flex-col gap-2">
          <button
            onClick={() => setShowInfoTip((v) => !v)}
            title="Forge Guide"
            className={`w-9 h-9 flex items-center justify-center border transition-all cursor-pointer ${
              showInfoTip
                ? 'bg-[#FFD166] text-[#210B2C] border-[#FFD166]'
                : 'bg-[#160620]/70 backdrop-blur-md text-[#F5EFFA] border-[#BC96E6]/35 hover:border-[#FFD166]'
            }`}
          >
            <Info className="w-4 h-4" />
          </button>

          <div className="flex flex-col bg-[#160620]/85 backdrop-blur-md border border-[#BC96E6]/25 overflow-hidden">
            <button
              onClick={handleUndo}
              disabled={historyIndex <= 0}
              title="Undo"
              className="w-9 h-9 flex items-center justify-center text-[#F5EFFA] hover:text-[#FFD166] disabled:opacity-30 transition-colors cursor-pointer border-b border-[#BC96E6]/15"
            >
              <Undo2 className="w-4 h-4" />
            </button>
            <button
              onClick={handleRedo}
              disabled={historyIndex >= history.length - 1}
              title="Redo"
              className="w-9 h-9 flex items-center justify-center text-[#F5EFFA] hover:text-[#FFD166] disabled:opacity-30 transition-colors cursor-pointer border-b border-[#BC96E6]/15"
            >
              <Redo2 className="w-4 h-4" />
            </button>
            <button
              onClick={() => setIsFloatingMotion((v) => !v)}
              title={isFloatingMotion ? 'Switch to Flat Studio View' : 'Enable Levitation Motion'}
              className={`w-9 h-9 flex items-center justify-center transition-colors cursor-pointer ${
                isFloatingMotion ? 'text-[#FFD166]' : 'text-[#BC96E6]/60 hover:text-[#F5EFFA]'
              }`}
            >
              <Waves className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Forge Quick Tip Popover */}
      {showInfoTip && !isFinalized && (
        <div className="fixed right-20 top-1/2 -translate-y-1/2 z-30 w-64 p-4 bg-[#160620]/95 backdrop-blur-xl border border-[#FFD166]/40 text-xs space-y-2 shadow-2xl">
          <p className="font-mono-arcane text-[10px] uppercase tracking-[0.22em] text-[#FFD166]">
            Atelier Craft Guide
          </p>
          <p className="text-[#F5EFFA]/85 leading-relaxed">
            Layer card stock, sacred geometry, surrealist prints, and foil borders. Stamp sigils and click any sigil on the card to drag, rotate, resize, or flip it directly in 3D.
          </p>
        </div>
      )}

      {/* Bottom Studio Controls — EITHER Active Sigil Transform Bar OR Modular Category Toolbar */}
      {!isFinalized && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-2.5 max-w-[92vw]">
          {/* Expandable Option Tray above the bottom pill */}
          {!activeSigil && activeTab && (
            <div className="bg-[#160620]/88 backdrop-blur-xl border border-[#BC96E6]/25 px-4 py-3 shadow-[0_18px_50px_rgba(6,1,12,0.7)] rounded-[4px] max-w-[680px] w-full">
              {activeTab === 'stock' && (
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-2 flex-wrap">
                    <input
                      type="color"
                      value={design.stockColor}
                      onChange={(e) =>
                        commitDesign((prev) => ({ ...prev, stockColor: e.target.value }))
                      }
                      title="Custom Stock Color"
                      className="w-7 h-7 cursor-pointer"
                    />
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
                        className={`w-7 h-7 rounded-full border-2 transition-transform hover:scale-110 cursor-pointer ${
                          design.stockColor.toLowerCase() === preset.hex.toLowerCase()
                            ? 'border-[#FFD166] scale-110'
                            : 'border-[#F5EFFA]/25'
                        }`}
                        style={{ backgroundColor: preset.hex }}
                      />
                    ))}
                  </div>

                  <div className="flex items-center gap-2.5 text-[10px] font-mono-arcane uppercase tracking-[0.18em] text-[#BC96E6]">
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
                <div className="flex flex-col gap-2.5">
                  <div className="flex items-center gap-1.5 overflow-x-auto custom-scroll pb-1">
                    {PATTERN_CATALOG.map((pat) => (
                      <button
                        key={pat.id}
                        onClick={() =>
                          commitDesign((prev) => ({ ...prev, patternId: pat.id }))
                        }
                        className={`px-3 py-1.5 text-[10px] font-mono-arcane uppercase tracking-[0.15em] whitespace-nowrap border transition-colors cursor-pointer ${
                          design.patternId === pat.id
                            ? 'bg-[#FFD166] text-[#210B2C] border-[#FFD166] font-bold'
                            : 'bg-[#210B2C]/70 text-[#F5EFFA]/80 border-[#BC96E6]/25 hover:border-[#FFD166]/60'
                        }`}
                      >
                        {pat.name}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center justify-between gap-4 pt-1 border-t border-[#BC96E6]/15">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-mono-arcane uppercase tracking-[0.15em] text-[#BC96E6]">
                        Ink
                      </span>
                      {SIGIL_SWATCHES.map((col) => (
                        <button
                          key={col}
                          onClick={() =>
                            commitDesign((prev) => ({ ...prev, patternColor: col }))
                          }
                          className={`w-5 h-5 rounded-full border cursor-pointer ${
                            design.patternColor === col
                              ? 'border-[#FFD166] ring-2 ring-[#FFD166]/35'
                              : 'border-[#F5EFFA]/30'
                          }`}
                          style={{ backgroundColor: col }}
                        />
                      ))}
                    </div>
                    <div className="flex items-center gap-2 text-[10px] font-mono-arcane uppercase tracking-[0.15em] text-[#BC96E6]">
                      <span>Opacity</span>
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
                        className="w-24 accent-[#FFD166] cursor-pointer"
                      />
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'print' && (
                <div className="flex flex-col gap-2.5">
                  <div className="flex items-center gap-1.5 overflow-x-auto custom-scroll pb-1">
                    {PRINT_CATALOG.map((pr) => (
                      <button
                        key={pr.id}
                        onClick={() => commitDesign((prev) => ({ ...prev, printId: pr.id }))}
                        className={`px-3 py-1.5 text-[10px] font-mono-arcane uppercase tracking-[0.15em] whitespace-nowrap border transition-colors cursor-pointer ${
                          design.printId === pr.id
                            ? 'bg-[#FFD166] text-[#210B2C] border-[#FFD166] font-bold'
                            : 'bg-[#210B2C]/70 text-[#F5EFFA]/80 border-[#BC96E6]/25 hover:border-[#FFD166]/60'
                        }`}
                      >
                        {pr.name}
                      </button>
                    ))}
                  </div>
                  <div className="flex items-center gap-2 pt-1 border-t border-[#BC96E6]/15">
                    <span className="text-[10px] font-mono-arcane uppercase tracking-[0.15em] text-[#BC96E6]">
                      Atmosphere Accent
                    </span>
                    {SIGIL_SWATCHES.map((col) => (
                      <button
                        key={col}
                        onClick={() =>
                          commitDesign((prev) => ({ ...prev, printAccentColor: col }))
                        }
                        className={`w-5 h-5 rounded-full border cursor-pointer ${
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
                <div className="flex flex-col gap-2.5">
                  <div className="flex items-center gap-1.5 overflow-x-auto custom-scroll pb-1">
                    {BORDER_CATALOG.map((b) => (
                      <button
                        key={b.id}
                        onClick={() => commitDesign((prev) => ({ ...prev, borderId: b.id }))}
                        className={`px-3 py-1.5 text-[10px] font-mono-arcane uppercase tracking-[0.15em] whitespace-nowrap border transition-colors cursor-pointer ${
                          design.borderId === b.id
                            ? 'bg-[#FFD166] text-[#210B2C] border-[#FFD166] font-bold'
                            : 'bg-[#210B2C]/70 text-[#F5EFFA]/80 border-[#BC96E6]/25 hover:border-[#FFD166]/60'
                        }`}
                      >
                        {b.name}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-wrap items-center gap-3 pt-1.5 border-t border-[#BC96E6]/15">
                    <div className="flex items-center gap-1.5">
                      <span className="text-[10px] font-mono-arcane uppercase tracking-[0.15em] text-[#BC96E6]">
                        Foil
                      </span>
                      {SIGIL_SWATCHES.map((col) => (
                        <button
                          key={col}
                          onClick={() =>
                            commitDesign((prev) => ({ ...prev, borderColor: col }))
                          }
                          className={`w-5 h-5 rounded-full border cursor-pointer ${
                            design.borderColor === col
                              ? 'border-[#FFD166] ring-2 ring-[#FFD166]/35'
                              : 'border-[#F5EFFA]/30'
                          }`}
                          style={{ backgroundColor: col }}
                        />
                      ))}
                    </div>
                    <input
                      type="text"
                      value={design.romanNumeral}
                      maxLength={6}
                      onChange={(e) =>
                        commitDesign((prev) => ({ ...prev, romanNumeral: e.target.value }), false)
                      }
                      placeholder="XVII"
                      className="w-16 px-2 py-1 bg-[#210B2C] border border-[#BC96E6]/35 text-[11px] font-serif-display text-[#FFD166] text-center focus:outline-none focus:border-[#FFD166]"
                    />
                    <input
                      type="text"
                      value={design.title}
                      maxLength={22}
                      onChange={(e) =>
                        commitDesign((prev) => ({ ...prev, title: e.target.value }), false)
                      }
                      placeholder="CARD TITLE"
                      className="flex-1 min-w-[140px] px-2.5 py-1 bg-[#210B2C] border border-[#BC96E6]/35 text-[11px] font-serif-display tracking-wider text-[#F5EFFA] uppercase focus:outline-none focus:border-[#FFD166]"
                    />
                  </div>
                </div>
              )}

              {activeTab === 'sigils' && (
                <div className="flex items-center gap-2 overflow-x-auto custom-scroll py-0.5">
                  {SIGIL_CATALOG.map((sig) => (
                    <button
                      key={sig.id}
                      onClick={() => addSigil(sig.id)}
                      title={`Add ${sig.name} (${sig.meaning})`}
                      className="group shrink-0 w-14 h-16 bg-[#210B2C]/85 border border-[#BC96E6]/25 hover:border-[#FFD166] flex flex-col items-center justify-center p-1 transition-all cursor-pointer"
                    >
                      <img
                        src={getSigilThumbnail(sig.id, '#FFD166')}
                        alt={sig.name}
                        className="w-10 h-10 object-contain group-hover:scale-110 transition-transform"
                      />
                      <span className="text-[8px] font-mono-arcane text-[#BC96E6] group-hover:text-[#FFD166] truncate w-full text-center mt-0.5">
                        {sig.name.split(' ').pop()}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Main Floating Bottom Pill Bar */}
          {activeSigil ? (
            /* Exact Active Illustration Edit Bar from Image 4 & Video 2! */
            <div className="flex flex-wrap items-center gap-3 px-3 py-2 bg-[#160620]/90 backdrop-blur-xl border border-[#FFD166]/45 shadow-[0_14px_40px_rgba(0,0,0,0.65)] rounded-[4px]">
              <button
                onClick={() => setSelectedSigilUid(null)}
                title="Confirm placement"
                className="w-8 h-8 bg-[#F5EFFA] text-[#210B2C] hover:bg-[#FFD166] flex items-center justify-center transition-colors cursor-pointer"
              >
                <Check className="w-4 h-4" />
              </button>
              <button
                onClick={deleteActiveSigil}
                title="Remove sigil"
                className="w-8 h-8 border border-[#BC96E6]/35 text-[#F5EFFA] hover:border-red-400 hover:text-red-300 flex items-center justify-center transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>

              <span className="text-xs text-[#F5EFFA]/90 px-2 hidden sm:inline">
                Use your cursor to move, rotate, and size the sigil
              </span>

              <div className="h-5 w-[1px] bg-[#BC96E6]/25" />

              {/* Quick color & foil toggle for active sigil */}
              <div className="flex items-center gap-1.5">
                {SIGIL_SWATCHES.map((col) => (
                  <button
                    key={col}
                    onClick={() => updateActiveSigil({ color: col })}
                    className={`w-5 h-5 rounded-full border cursor-pointer ${
                      activeSigil.color === col
                        ? 'border-[#FFD166] ring-2 ring-[#FFD166]/40'
                        : 'border-[#F5EFFA]/30'
                    }`}
                    style={{ backgroundColor: col }}
                  />
                ))}
              </div>

              <div className="h-5 w-[1px] bg-[#BC96E6]/25" />

              <button
                onClick={() => updateActiveSigil({ flipX: !activeSigil.flipX })}
                className="flex items-center gap-1.5 px-2.5 py-1.5 text-xs text-[#F5EFFA] hover:text-[#FFD166] transition-colors cursor-pointer"
              >
                <FlipHorizontal2 className="w-3.5 h-3.5" />
                Flip
              </button>
            </div>
          ) : (
            /* Standard 5-Tab Studio Toolbar from Video 2 */
            <div className="flex items-center gap-1 px-2 py-1.5 bg-[#160620]/88 backdrop-blur-xl border border-[#BC96E6]/25 shadow-[0_14px_40px_rgba(0,0,0,0.65)] rounded-[4px]">
              {(
                [
                  { id: 'stock', label: 'Stock', Icon: Palette },
                  { id: 'geometry', label: 'Geometry', Icon: Grid },
                  { id: 'print', label: 'Print', Icon: Sparkles },
                  { id: 'border', label: 'Border', Icon: Frame },
                  { id: 'sigils', label: 'Sigils', Icon: Stamp },
                ] as const
              ).map(({ id, label, Icon }) => (
                <button
                  key={id}
                  onClick={() => setActiveTab((prev) => (prev === id ? null : id))}
                  className={`flex items-center gap-2 px-3.5 py-2 text-xs font-medium tracking-wide transition-all cursor-pointer rounded-[2px] ${
                    activeTab === id
                      ? 'bg-[#F5EFFA] text-[#210B2C]'
                      : 'text-[#F5EFFA]/85 hover:text-[#FFD166]'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">{label}</span>
                </button>
              ))}

              <div className="h-5 w-[1px] bg-[#BC96E6]/25 mx-1" />

              <button
                onClick={randomizeOracleMuse}
                title="Oracle Muse — Randomize Card"
                className="p-2 text-[#BC96E6] hover:text-[#FFD166] transition-colors cursor-pointer"
              >
                <Shuffle className="w-4 h-4" />
              </button>

              <button
                onClick={() => {
                  setSelectedSigilUid(null);
                  commitDesign(DEFAULT_FORGE_DESIGN);
                }}
                title="Reset to default plate"
                className="p-2 text-[#BC96E6] hover:text-[#FFD166] transition-colors cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* Bottom-Right Crisp Finalize CTA (exact layout of Image 4!) */}
      {!isFinalized && (
        <button
          onClick={() => {
            setSelectedSigilUid(null);
            setIsFinalized(true);
            setIsFlippedBack(false);
          }}
          onMouseEnter={() => onHoverInteractive(true, 'REVEAL ORACLE')}
          onMouseLeave={() => onHoverInteractive(false)}
          className="fixed bottom-6 right-6 z-20 px-6 py-4 bg-[#FFD166] text-[#210B2C] font-mono-arcane text-xs font-bold tracking-[0.16em] uppercase hover:bg-[#F5EFFA] transition-all shadow-[0_14px_38px_rgba(255,209,102,0.28)] flex items-center gap-2 cursor-pointer rounded-[2px]"
        >
          <Sparkles className="w-4 h-4" />
          Finalize
        </button>
      )}

      {/* FINALIZED COLLECTOR SHOWCASE & ORACLE READING OVERLAY */}
      {isFinalized && (
        <div className="fixed right-6 sm:right-12 top-1/2 -translate-y-1/2 z-30 w-[calc(100vw-3rem)] max-w-[390px] bg-[#160620]/90 backdrop-blur-xl border border-[#FFD166]/40 p-7 shadow-[0_24px_70px_rgba(0,0,0,0.75)] flex flex-col gap-5">
          <div>
            <p className="font-mono-arcane text-[10px] uppercase tracking-[0.28em] text-[#FFD166]">
              Forged Edition · {oracleReading.element}
            </p>
            <h2 className="font-serif-display text-2xl sm:text-3xl text-[#F5EFFA] tracking-[0.06em] mt-1">
              {oracleReading.headline}
            </h2>
            <p className="text-[11px] text-[#BC96E6]/80 mt-1">
              Move your cursor across the stage to catch the 24k solar foil sheen.
            </p>
          </div>

          <div className="border-y border-[#BC96E6]/20 py-4 space-y-3">
            <p className="font-serif-editorial italic text-xl text-[#F5EFFA] leading-snug">
              “{oracleReading.omen}”
            </p>
            <p className="text-xs text-[#BC96E6]/90 leading-relaxed">{oracleReading.guidance}</p>
          </div>

          <div className="flex flex-col gap-2.5">
            <button
              onClick={handleDownloadHighRes}
              className="w-full py-3 bg-[#FFD166] text-[#210B2C] font-mono-arcane text-[11px] font-bold uppercase tracking-[0.2em] hover:bg-[#F5EFFA] transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              Download High-Res Plate (PNG)
            </button>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                onClick={() => setIsFlippedBack((v) => !v)}
                className="py-2.5 border border-[#BC96E6]/40 text-[#F5EFFA] font-mono-arcane text-[10px] uppercase tracking-[0.18em] hover:border-[#FFD166] hover:text-[#FFD166] transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                {isFlippedBack ? 'View Front' : 'Flip Back'}
              </button>
              <button
                onClick={() => {
                  setIsFinalized(false);
                  setIsFlippedBack(false);
                }}
                className="py-2.5 border border-[#BC96E6]/40 text-[#BC96E6] font-mono-arcane text-[10px] uppercase tracking-[0.18em] hover:border-[#F5EFFA] hover:text-[#F5EFFA] transition-colors cursor-pointer"
              >
                Keep Editing
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
