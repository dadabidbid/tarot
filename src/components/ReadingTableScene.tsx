import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { TAROT_HOUSES, TarotCardItem } from '../data/arcanaData';
import { createForgeAltarTable } from '../engine/forgeTableScene';
import {
  CARD_HEIGHT,
  CARD_WIDTH,
  TarotCard3DHandle,
  createImageTarotCard3D,
} from '../engine/tarotMeshFactory';
import { BookOpen, RefreshCw, RotateCw, Trash2, X } from 'lucide-react';

export interface TableCardInstance {
  uid: string;
  card: TarotCardItem;
  /** Local tabletop coordinates inside altarTable.group */
  x: number;
  y: number;
  /** Additional custom rotation (e.g. 90° crossing card) in radians */
  customAngle: number;
  faceDown: boolean;
  reversed: boolean;
  stackOrder: number;
  spawnFromDeck?: boolean;
}

interface ReadingTableSceneProps {
  cards: TableCardInstance[];
  onChangeCards: React.Dispatch<React.SetStateAction<TableCardInstance[]>>;
  onHoverInteractive: (hovering: boolean, label?: string) => void;
}

const TABLE_CARD_SCALE = 0.66;
const ALL_78_CARDS: TarotCardItem[] = TAROT_HOUSES.flatMap((h) => h.cards);

/** Finds a graceful open landing spot on the embroidered velvet cloth for a newly drawn card */
function pickNextTableSlot(existing: TableCardInstance[]): { x: number; y: number } {
  // Natural tarot spread anchor points (center, left, right, top, bottom, wings)
  const anchors: [number, number][] = [
    [0, 0.1],
    [-1.7, 0.1],
    [1.7, 0.1],
    [0, 1.45],
    [0, -1.25],
    [-2.5, 1.15],
    [2.5, 1.15],
    [-2.5, -1.15],
    [2.5, -1.15],
    [0.85, 0.1],
    [-0.85, 0.1],
  ];

  for (const [ax, ay] of anchors) {
    const occupied = existing.some((c) => Math.hypot(c.x - ax, c.y - ay) < 0.95);
    if (!occupied) {
      return {
        x: ax + (Math.random() - 0.5) * 0.16,
        y: ay + (Math.random() - 0.5) * 0.14,
      };
    }
  }

  // Fallback organic scatter inside the velvet cloth bounds
  return {
    x: (Math.random() - 0.5) * 4.2,
    y: (Math.random() - 0.5) * 2.4,
  };
}

export const ReadingTableScene: React.FC<ReadingTableSceneProps> = ({
  cards,
  onChangeCards,
  onHoverInteractive,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [selectedUid, setSelectedUid] = useState<string | null>(
    cards.length > 0 ? cards[cards.length - 1].uid : null
  );
  const [dealFaceDown, setDealFaceDown] = useState(false);
  const [showReading, setShowReading] = useState(false);

  // Sync live React state into refs for Three.js loop
  const runtimeRef = useRef({
    cards,
    selectedUid,
    dealFaceDown,
    draggingUid: null as string | null,
    dragGrabOffsetX: 0,
    dragGrabOffsetY: 0,
    dragVelX: 0,
    dragVelY: 0,
    dragMoved: false,
    pointerStartX: 0,
    pointerStartY: 0,
    pointerNdcX: 0,
    pointerNdcY: 0,
    lastClickUid: null as string | null,
    lastClickTime: 0,
    hoveredTarget: null as string | null,
  });

  runtimeRef.current.cards = cards;
  runtimeRef.current.selectedUid = selectedUid;
  runtimeRef.current.dealFaceDown = dealFaceDown;

  // Ensure selectedUid stays valid if cards are removed
  useEffect(() => {
    if (selectedUid && !cards.some((c) => c.uid === selectedUid)) {
      setSelectedUid(cards.length > 0 ? cards[cards.length - 1].uid : null);
      setShowReading(false);
    }
  }, [cards, selectedUid]);

  const drawOntoTable = useCallback(() => {
    onChangeCards((prev) => {
      const usedIds = new Set(prev.map((p) => p.card.id));
      const pool = ALL_78_CARDS.filter((c) => !usedIds.has(c.id));
      if (pool.length === 0) return prev;

      const pick = pool[Math.floor(Math.random() * pool.length)];
      const slot = pickNextTableSlot(prev);
      const maxStack = prev.reduce((m, c) => Math.max(m, c.stackOrder), 0);
      const reversed = Math.random() < 0.3;

      const newItem: TableCardInstance = {
        uid: `tbl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        card: pick,
        x: slot.x,
        y: slot.y,
        customAngle: (Math.random() - 0.5) * 0.05,
        faceDown: runtimeRef.current.dealFaceDown,
        reversed,
        stackOrder: maxStack + 1,
        spawnFromDeck: true,
      };
      setSelectedUid(newItem.uid);
      return [...prev, newItem];
    });
  }, [onChangeCards]);

  const updateSelectedCard = useCallback(
    (updater: (c: TableCardInstance) => TableCardInstance) => {
      const uid = runtimeRef.current.selectedUid;
      if (!uid) return;
      onChangeCards((prev) => prev.map((c) => (c.uid === uid ? updater(c) : c)));
    },
    [onChangeCards]
  );

  const removeSelectedCard = useCallback(() => {
    const uid = runtimeRef.current.selectedUid;
    if (!uid) return;
    onChangeCards((prev) => prev.filter((c) => c.uid !== uid));
    setSelectedUid(null);
    setShowReading(false);
  }, [onChangeCards]);

  // Keyboard shortcuts on the Reading Table
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        e.preventDefault();
        drawOntoTable();
      } else if (e.key.toLowerCase() === 'f' && runtimeRef.current.selectedUid) {
        updateSelectedCard((c) => ({ ...c, faceDown: !c.faceDown }));
      } else if (e.key.toLowerCase() === 'r' && runtimeRef.current.selectedUid) {
        updateSelectedCard((c) => ({ ...c, reversed: !c.reversed }));
      } else if ((e.key === 'Delete' || e.key === 'Backspace') && runtimeRef.current.selectedUid) {
        e.preventDefault();
        removeSelectedCard();
      } else if (e.key === 'Escape') {
        setShowReading(false);
        setSelectedUid(null);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawOntoTable, removeSelectedCard, updateSelectedCard]);

  // Three.js 3D Interactive Reading Table Scene
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0E0414');
    scene.fog = new THREE.FogExp2('#12041A', 0.032);

    const camera = new THREE.PerspectiveCamera(
      40,
      container.clientWidth / container.clientHeight,
      0.1,
      50
    );
    camera.position.set(0, -0.32, 10.65);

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
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);

    // Candlelit + subtle moonlight illumination
    const ambient = new THREE.AmbientLight('#C4A5E6', 0.62);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight('#FFE9BE', 1.95);
    keyLight.position.set(-4.2, 4.4, 7.2);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = isMobile ? 1024 : 2048;
    keyLight.shadow.mapSize.height = isMobile ? 1024 : 2048;
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 25;
    keyLight.shadow.camera.left = -7;
    keyLight.shadow.camera.right = 7;
    keyLight.shadow.camera.top = 6;
    keyLight.shadow.camera.bottom = -6;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.radius = 3.5;
    scene.add(keyLight);

    const rimLight = new THREE.PointLight('#BC96E6', 2.0, 20);
    rimLight.position.set(4.5, -2.5, 5);
    scene.add(rimLight);

    // Reuse our 3D Embroidered Plum Velvet & Dark Wood Altar Table with wide-open cloth layout!
    const altarTable = createForgeAltarTable('reading');
    altarTable.group.position.set(0, 0.06, -1.35);
    altarTable.group.rotation.x = -0.1;
    scene.add(altarTable.group);

    // Group holding all laid cards directly in the table's local coordinate space
    const cardsContainer = new THREE.Group();
    altarTable.group.add(cardsContainer);

    // Selection glow outline mesh that tracks the selected card cleanly
    const selBorderGeo = new THREE.EdgesGeometry(
      new THREE.PlaneGeometry(CARD_WIDTH * TABLE_CARD_SCALE + 0.08, CARD_HEIGHT * TABLE_CARD_SCALE + 0.08)
    );
    const selBorderMat = new THREE.LineBasicMaterial({
      color: '#FFD166',
      transparent: true,
      opacity: 0.85,
    });
    const selectionOutline = new THREE.LineSegments(selBorderGeo, selBorderMat);
    selectionOutline.visible = false;
    cardsContainer.add(selectionOutline);

    // Active 3D card mesh map synced with `cards` state
    const meshMap = new Map<
      string,
      {
        handle: TarotCard3DHandle;
        initialized: boolean;
      }
    >();

    // Collect resting deck meshes so user can click the physical deck stack to draw a card!
    const restingDeckMeshes: THREE.Object3D[] = [];
    altarTable.group.traverse((obj) => {
      if (obj.userData && obj.userData.isRestingDeck) {
        restingDeckMeshes.push(obj);
      }
    });

    const raycaster = new THREE.Raycaster();
    const pointerVec = new THREE.Vector2();

    // Raycast screen coordinates onto the local XY tabletop plane inside altarTable.group
    const screenToTableLocal = (clientX: number, clientY: number): { x: number; y: number } | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      const nx = ((clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -((clientY - rect.top) / rect.height) * 2 + 1;
      pointerVec.set(nx, ny);
      raycaster.setFromCamera(pointerVec, camera);

      altarTable.group.updateMatrixWorld(true);
      const normal = new THREE.Vector3(0, 0, 1)
        .transformDirection(altarTable.group.matrixWorld)
        .normalize();
      const origin = new THREE.Vector3(0, 0, 0.06).applyMatrix4(altarTable.group.matrixWorld);
      const tablePlane = new THREE.Plane().setFromNormalAndCoplanarPoint(normal, origin);

      const hitWorld = new THREE.Vector3();
      if (!raycaster.ray.intersectPlane(tablePlane, hitWorld)) return null;
      const local = altarTable.group.worldToLocal(hitWorld.clone());
      return {
        x: Math.max(-4.55, Math.min(4.55, local.x)),
        y: Math.max(-2.75, Math.min(2.75, local.y)),
      };
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      const rect = renderer.domElement.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      pointerVec.set(nx, ny);
      raycaster.setFromCamera(pointerVec, camera);

      // 1. Check hit against laid tarot cards (highest stackOrder wins if overlapping!)
      const laidMeshes = Array.from(meshMap.values()).map((entry) => entry.handle.mesh);
      const hits = raycaster.intersectObjects(laidMeshes, false);

      if (hits.length > 0) {
        // Pick the hit card with highest stackOrder
        let bestUid: string | null = null;
        let bestOrder = -1;
        for (const h of hits) {
          const uid = h.object.userData.uid as string;
          const item = runtimeRef.current.cards.find((c) => c.uid === uid);
          if (item && item.stackOrder >= bestOrder) {
            bestOrder = item.stackOrder;
            bestUid = uid;
          }
        }

        if (bestUid) {
          e.preventDefault();
          const now = performance.now();
          const isDoubleClick =
            runtimeRef.current.lastClickUid === bestUid &&
            now - runtimeRef.current.lastClickTime < 320;
          runtimeRef.current.lastClickUid = bestUid;
          runtimeRef.current.lastClickTime = now;

          if (isDoubleClick) {
            // Double-click flips the card face-up / face-down in 3D!
            onChangeCards((prev) =>
              prev.map((c) => (c.uid === bestUid ? { ...c, faceDown: !c.faceDown } : c))
            );
            return;
          }

          const pt = screenToTableLocal(e.clientX, e.clientY);
          const item = runtimeRef.current.cards.find((c) => c.uid === bestUid);
          if (pt && item) {
            runtimeRef.current.draggingUid = bestUid;
            runtimeRef.current.dragGrabOffsetX = item.x - pt.x;
            runtimeRef.current.dragGrabOffsetY = item.y - pt.y;
            runtimeRef.current.dragVelX = 0;
            runtimeRef.current.dragVelY = 0;
            runtimeRef.current.dragMoved = false;
            runtimeRef.current.pointerStartX = e.clientX;
            runtimeRef.current.pointerStartY = e.clientY;
            setSelectedUid(bestUid);

            // Bring grabbed card cleanly to top stack layer
            onChangeCards((prev) => {
              const maxStack = prev.reduce((m, c) => Math.max(m, c.stackOrder), 0);
              const target = prev.find((c) => c.uid === bestUid);
              if (!target || target.stackOrder === maxStack) return prev;
              return prev.map((c) =>
                c.uid === bestUid ? { ...c, stackOrder: maxStack + 1 } : c
              );
            });
          }
          return;
        }
      }

      // 2. Check click on the physical resting Tarot deck stack (lower-left) -> Draw a card!
      const deckHits = raycaster.intersectObjects(restingDeckMeshes, false);
      if (deckHits.length > 0) {
        e.preventDefault();
        drawOntoTable();
        return;
      }

      // Clicked empty velvet cloth -> deselect
      setSelectedUid(null);
      setShowReading(false);
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      runtimeRef.current.pointerNdcX = nx;
      runtimeRef.current.pointerNdcY = ny;

      const draggingUid = runtimeRef.current.draggingUid;
      if (draggingUid) {
        e.preventDefault();
        if (
          Math.hypot(
            e.clientX - runtimeRef.current.pointerStartX,
            e.clientY - runtimeRef.current.pointerStartY
          ) > 4
        ) {
          runtimeRef.current.dragMoved = true;
        }
        const pt = screenToTableLocal(e.clientX, e.clientY);
        if (!pt) return;

        const targetX = Math.max(-4.5, Math.min(4.5, pt.x + runtimeRef.current.dragGrabOffsetX));
        const targetY = Math.max(-2.7, Math.min(2.7, pt.y + runtimeRef.current.dragGrabOffsetY));

        const prevItem = runtimeRef.current.cards.find((c) => c.uid === draggingUid);
        if (prevItem) {
          runtimeRef.current.dragVelX = (targetX - prevItem.x) * 0.65;
          runtimeRef.current.dragVelY = (targetY - prevItem.y) * 0.65;
        }

        onChangeCards((prev) =>
          prev.map((c) =>
            c.uid === draggingUid ? { ...c, x: targetX, y: targetY } : c
          )
        );
        return;
      }

      // Hover cursor reticle feedback
      pointerVec.set(nx, ny);
      raycaster.setFromCamera(pointerVec, camera);
      const laidMeshes = Array.from(meshMap.values()).map((entry) => entry.handle.mesh);
      const cardHits = raycaster.intersectObjects(laidMeshes, false);
      if (cardHits.length > 0) {
        const uid = cardHits[0].object.userData.uid as string;
        if (runtimeRef.current.hoveredTarget !== uid) {
          runtimeRef.current.hoveredTarget = uid;
          onHoverInteractive(true, 'DRAG OR FLIP');
        }
        return;
      }
      const deckHits = raycaster.intersectObjects(restingDeckMeshes, false);
      if (deckHits.length > 0) {
        if (runtimeRef.current.hoveredTarget !== 'deck') {
          runtimeRef.current.hoveredTarget = 'deck';
          onHoverInteractive(true, 'DRAW CARD');
        }
        return;
      }
      if (runtimeRef.current.hoveredTarget !== null) {
        runtimeRef.current.hoveredTarget = null;
        onHoverInteractive(false);
      }
    };

    const endDrag = () => {
      runtimeRef.current.draggingUid = null;
      runtimeRef.current.dragVelX = 0;
      runtimeRef.current.dragVelY = 0;
    };

    const onResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };

    // Right-click on any card on the table removes that card cleanly
    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      const rect = renderer.domElement.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      pointerVec.set(nx, ny);
      raycaster.setFromCamera(pointerVec, camera);

      const laidMeshes = Array.from(meshMap.values()).map((entry) => entry.handle.mesh);
      const hits = raycaster.intersectObjects(laidMeshes, false);
      if (hits.length === 0) return;

      let bestUid: string | null = null;
      let bestOrder = -1;
      for (const h of hits) {
        const uid = h.object.userData.uid as string;
        const item = runtimeRef.current.cards.find((c) => c.uid === uid);
        if (item && item.stackOrder >= bestOrder) {
          bestOrder = item.stackOrder;
          bestUid = uid;
        }
      }

      if (bestUid) {
        onChangeCards((prev) => prev.filter((c) => c.uid !== bestUid));
        if (runtimeRef.current.selectedUid === bestUid) {
          setSelectedUid(null);
          setShowReading(false);
        }
      }
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', onPointerDown);
    dom.addEventListener('contextmenu', onContextMenu);
    window.addEventListener('pointermove', onPointerMove, { passive: false });
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);
    window.addEventListener('blur', endDrag);
    window.addEventListener('resize', onResize);

    // Animation loop
    let animId = 0;
    const clock = new THREE.Clock();
    const neutralPlum = new THREE.Color('#210B2C');

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const rt = runtimeRef.current;

      altarTable.update(t, neutralPlum);

      // Gentle tabletop camera parallax + portrait mobile auto-pullback so the whole cloth fits cleanly!
      const aspect = container.clientWidth / Math.max(1, container.clientHeight);
      const portraitPullback = aspect < 1 ? (1 / Math.max(0.48, aspect) - 1) * 4.2 : 0;
      const pStrength = rt.draggingUid ? 0.04 : 0.18;
      camera.position.x += (rt.pointerNdcX * pStrength - camera.position.x) * 0.05;
      camera.position.y += (-0.32 + rt.pointerNdcY * (pStrength * 0.65) - camera.position.y) * 0.05;
      camera.position.z += (10.65 + portraitPullback - camera.position.z) * 0.06;
      camera.lookAt(0, 0.04, -1.35);

      // Sync 3D card meshes with rt.cards
      const activeUids = new Set(rt.cards.map((c) => c.uid));

      // Remove meshes for removed cards
      for (const [uid, entry] of meshMap.entries()) {
        if (!activeUids.has(uid)) {
          cardsContainer.remove(entry.handle.group);
          entry.handle.dispose();
          meshMap.delete(uid);
        }
      }

      // Create or smoothly animate each card on the velvet table
      let selectedMeshGroup: THREE.Group | null = null;
      const sorted = [...rt.cards].sort((a, b) => a.stackOrder - b.stackOrder);
      const rankMap = new Map<string, number>();
      sorted.forEach((c, idx) => rankMap.set(c.uid, idx));

      rt.cards.forEach((item) => {
        let entry = meshMap.get(item.uid);
        if (!entry) {
          const handle = createImageTarotCard3D(item.card.imageUrl);
          handle.mesh.userData = { uid: item.uid };
          handle.group.scale.setScalar(TABLE_CARD_SCALE);

          if (item.spawnFromDeck) {
            // Deal organically out of the resting deck stack on the outer-left wood border
            handle.group.position.set(-6.0, -1.75, 0.34);
            handle.group.rotation.set(0, Math.PI, 0.14);
          } else {
            // Glide softly down from floating inspection onto the velvet cloth!
            handle.group.position.set(item.x, item.y, 1.35);
            handle.group.rotation.set(
              -0.12,
              item.faceDown ? Math.PI : 0,
              (item.reversed ? Math.PI : 0) + item.customAngle
            );
          }
          cardsContainer.add(handle.group);
          entry = { handle, initialized: true };
          meshMap.set(item.uid, entry);
        }

        const isDragging = rt.draggingUid === item.uid;
        const isSelected = rt.selectedUid === item.uid;
        const stackIdx = rankMap.get(item.uid) ?? 0;

        // Resting flat on velvet vs lifted smoothly while dragging
        const restZ = 0.065 + stackIdx * 0.018;
        const targetZ = isDragging ? 0.44 : restZ;

        const targetRotY = item.faceDown ? Math.PI : 0;
        const targetRotZ = (item.reversed ? Math.PI : 0) + item.customAngle;
        const targetRotX = isDragging ? Math.max(-0.22, Math.min(0.22, -rt.dragVelY * 0.5)) : 0;
        const dragTiltY = isDragging ? Math.max(-0.26, Math.min(0.26, rt.dragVelX * 0.55)) : 0;

        const posLerp = isDragging ? 0.38 : 0.12;
        const rotLerp = isDragging ? 0.22 : 0.12;

        entry.handle.group.position.x += (item.x - entry.handle.group.position.x) * posLerp;
        entry.handle.group.position.y += (item.y - entry.handle.group.position.y) * posLerp;
        entry.handle.group.position.z += (targetZ - entry.handle.group.position.z) * 0.16;

        entry.handle.group.rotation.x += (targetRotX - entry.handle.group.rotation.x) * rotLerp;
        entry.handle.group.rotation.y +=
          (targetRotY + dragTiltY - entry.handle.group.rotation.y) * rotLerp;
        entry.handle.group.rotation.z += (targetRotZ - entry.handle.group.rotation.z) * rotLerp;

        // Slight lift scale when picked up
        const s = isDragging ? TABLE_CARD_SCALE * 1.06 : TABLE_CARD_SCALE;
        entry.handle.group.scale.lerp(new THREE.Vector3(s, s, s), 0.15);

        if (isSelected) {
          selectedMeshGroup = entry.handle.group;
        }
      });

      // Decay drag tilt velocity smoothly
      rt.dragVelX *= 0.82;
      rt.dragVelY *= 0.82;

      // Align delicate gold selection hairline right beneath the selected card
      if (selectedMeshGroup) {
        const g = selectedMeshGroup as THREE.Group;
        selectionOutline.visible = true;
        selectionOutline.position.set(g.position.x, g.position.y, g.position.z + 0.025);
        selectionOutline.rotation.set(g.rotation.x, g.rotation.y, g.rotation.z);
      } else {
        selectionOutline.visible = false;
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(animId);
      dom.removeEventListener('pointerdown', onPointerDown);
      dom.removeEventListener('contextmenu', onContextMenu);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', endDrag);
      window.removeEventListener('pointercancel', endDrag);
      window.removeEventListener('blur', endDrag);
      window.removeEventListener('resize', onResize);
      for (const entry of meshMap.values()) {
        entry.handle.dispose();
      }
      selBorderGeo.dispose();
      selBorderMat.dispose();
      altarTable.dispose();
      renderer.dispose();
      if (dom.parentNode === container) {
        container.removeChild(dom);
      }
    };
  }, [drawOntoTable, onChangeCards, onHoverInteractive]);

  const selectedItem = useMemo(
    () => cards.find((c) => c.uid === selectedUid) || null,
    [cards, selectedUid]
  );

  return (
    <div className="relative w-full h-full overflow-hidden">
      {/* Live 3D Candlelit Velvet Reading Table */}
      <div ref={mountRef} className="w-full h-full touch-none" />

      {/* Quiet Floating Reading Panel for the Currently Selected Table Card */}
      {showReading && selectedItem && (
        <aside className="fixed right-6 sm:right-10 top-1/2 -translate-y-1/2 z-30 w-[calc(100vw-3rem)] max-w-[340px] bg-[#14051D]/92 backdrop-blur-xl border border-[#BC96E6]/28 p-7 shadow-[0_24px_70px_rgba(0,0,0,0.85)] text-center">
          <button
            onClick={() => setShowReading(false)}
            aria-label="Close reading"
            className="absolute top-4 right-4 p-1 text-[#F5EFFA]/55 hover:text-[#FFD166] transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          {selectedItem.faceDown ? (
            <div className="py-6 space-y-4">
              <p className="font-mono-arcane text-[10px] uppercase tracking-[0.26em] text-[#BC96E6]">
                Face Down
              </p>
              <p className="text-sm text-[#F5EFFA]/80 font-light">
                Flip this card face-up to reveal its plate and meaning.
              </p>
              <button
                onClick={() => updateSelectedCard((c) => ({ ...c, faceDown: false }))}
                className="px-5 py-2 border border-[#FFD166]/65 text-[#FFD166] hover:bg-[#FFD166] hover:text-[#210B2C] font-mono-arcane text-[10px] uppercase tracking-[0.2em] transition-colors cursor-pointer"
              >
                Flip Face Up
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center">
              <p className="font-mono-arcane text-[10px] uppercase tracking-[0.26em] text-[#FFD166]/90">
                {selectedItem.card.archetype}
              </p>
              <h3 className="font-serif-editorial font-light text-3xl text-[#F5EFFA] mt-2 leading-tight">
                {selectedItem.card.name
                  .toLowerCase()
                  .replace(/\b\w/g, (c) => c.toUpperCase())}
              </h3>
              <p className="font-mono-arcane text-[9px] uppercase tracking-[0.24em] text-[#BC96E6] mt-1.5">
                {selectedItem.reversed ? 'Reversed' : 'Upright'}
              </p>
              <div className="w-[1px] h-6 bg-gradient-to-b from-[#FFD166]/55 to-transparent my-4" />
              <p className="text-[14.5px] leading-[1.78] text-[#F5EFFA]/90 font-light">
                {selectedItem.reversed ? selectedItem.card.reversed : selectedItem.card.upright}
              </p>
            </div>
          )}
        </aside>
      )}

      {/* Centered Floating Bottom Controls (No full-width purple bar, no bottom-left instructions) */}
      <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-20 flex flex-col items-center gap-2.5 pointer-events-none">
        {/* Selected card micro-actions floating quietly above the 3 main buttons */}
        {selectedItem && (
          <div className="pointer-events-auto flex items-center gap-4 px-4 py-1.5 rounded-full bg-[#14051D]/75 backdrop-blur-md border border-[#F5EFFA]/18 font-mono-arcane text-[10px] uppercase tracking-[0.16em]">
            <button
              onClick={() => setShowReading((v) => !v)}
              className={`flex items-center gap-1.5 transition-colors cursor-pointer ${
                showReading ? 'text-[#FFD166]' : 'text-[#F5EFFA]/80 hover:text-[#FFD166]'
              }`}
            >
              <BookOpen className="w-3 h-3" />
              <span>Read</span>
            </button>
            <button
              onClick={() => updateSelectedCard((c) => ({ ...c, faceDown: !c.faceDown }))}
              className="flex items-center gap-1.5 text-[#F5EFFA]/80 hover:text-[#FFD166] transition-colors cursor-pointer"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Flip</span>
            </button>
            <button
              onClick={() => updateSelectedCard((c) => ({ ...c, reversed: !c.reversed }))}
              className="flex items-center gap-1.5 text-[#F5EFFA]/80 hover:text-[#BC96E6] transition-colors cursor-pointer"
            >
              <RotateCw className="w-3 h-3" />
              <span>Invert</span>
            </button>
            <button
              onClick={() =>
                updateSelectedCard((c) => ({
                  ...c,
                  customAngle: Math.abs(c.customAngle) > 0.7 ? 0 : Math.PI / 2,
                }))
              }
              title="Rotate 90° to cross cards"
              className="text-[#F5EFFA]/80 hover:text-[#FFD166] transition-colors cursor-pointer"
            >
              Cross 90°
            </button>
            <button
              onClick={removeSelectedCard}
              title="Remove card"
              className="text-[#F5EFFA]/55 hover:text-red-300 transition-colors cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
            </button>
          </div>
        )}

        {/* 3 Centered Main Table Buttons */}
        <div className="pointer-events-auto flex items-center gap-2.5">
          <button
            onClick={() => setDealFaceDown((v) => !v)}
            title="Toggle dealing new cards face up or face down"
            className="px-4 py-1.5 rounded-full bg-[#14051D]/78 backdrop-blur-md border border-[#F5EFFA]/22 text-[#F5EFFA]/85 hover:border-[#BC96E6] hover:text-[#BC96E6] font-mono-arcane text-[10px] uppercase tracking-[0.16em] transition-all cursor-pointer"
          >
            {dealFaceDown ? 'Deal: Face Down' : 'Deal: Face Up'}
          </button>

          <button
            onClick={drawOntoTable}
            disabled={cards.length >= ALL_78_CARDS.length}
            onMouseEnter={() => onHoverInteractive(true, 'DRAW CARD')}
            onMouseLeave={() => onHoverInteractive(false)}
            className="px-5 py-1.5 rounded-full bg-[#14051D]/84 backdrop-blur-md border border-[#FFD166]/75 text-[#FFD166] hover:bg-[#FFD166] hover:text-[#210B2C] disabled:opacity-35 font-mono-arcane text-[10px] uppercase tracking-[0.2em] transition-all cursor-pointer shadow-[0_8px_28px_rgba(0,0,0,0.45)]"
          >
            Draw Card
          </button>

          <button
            onClick={() => {
              onChangeCards([]);
              setSelectedUid(null);
              setShowReading(false);
            }}
            disabled={cards.length === 0}
            className="px-4 py-1.5 rounded-full bg-[#14051D]/78 backdrop-blur-md border border-[#F5EFFA]/22 text-[#F5EFFA]/75 hover:border-[#F5EFFA]/65 hover:text-[#F5EFFA] disabled:opacity-30 font-mono-arcane text-[10px] uppercase tracking-[0.16em] transition-all cursor-pointer"
          >
            Clear
          </button>
        </div>

        {/* Quiet Counter Below the 3 Buttons */}
        <span className="font-mono-arcane text-[10px] tracking-[0.22em] text-[#F5EFFA]/65 drop-shadow-[0_2px_8px_rgba(0,0,0,0.9)]">
          {String(cards.length).padStart(2, '0')} / 78
        </span>
      </div>
    </div>
  );
};
