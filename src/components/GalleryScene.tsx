import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { TAROT_HOUSES, TarotCardItem, TarotHouse } from '../data/arcanaData';
import {
  TarotCard3DHandle,
  createImageTarotCard3D,
  createSoftShadowTexture,
} from '../engine/tarotMeshFactory';
import { ArrowLeft, ArrowRight } from 'lucide-react';

interface GallerySceneProps {
  selectedHouse: TarotHouse | null;
  selectedCard: TarotCardItem | null;
  isFlippedBack: boolean;
  isReversedOrientation: boolean;
  onSelectHouse: (house: TarotHouse | null) => void;
  onSelectCard: (card: TarotCardItem | null) => void;
  onHoverInteractive: (hovering: boolean, label?: string) => void;
  introDismissed: boolean;
  onDismissIntro: () => void;
}

export const GalleryScene: React.FC<GallerySceneProps> = ({
  selectedHouse,
  selectedCard,
  isFlippedBack,
  isReversedOrientation,
  onSelectHouse,
  onSelectCard,
  onHoverInteractive,
  introDismissed,
  onDismissIntro,
}) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const [activeHouseIndex, setActiveHouseIndex] = useState(0);
  const [activeClusterIndex, setActiveClusterIndex] = useState(0);

  // Refs synced into the animation loop without rebuilding the WebGL context
  const stateRef = useRef({
    selectedHouse,
    selectedCard,
    isFlippedBack,
    isReversedOrientation,
    introDismissed,
    activeHouseIndex: 0,
    activeClusterIndex: 0,
    orbitAngle: 0,
    targetOrbitAngle: 0,
    clusterOffset: 0,
    targetClusterOffset: 0,
    pointerX: 0,
    pointerY: 0,
    inspectDragRotX: 0,
    inspectDragRotY: 0,
    isDragging: false,
    pointerDownOnCanvas: false,
    dragStartX: 0,
    dragStartY: 0,
    dragMoved: false,
    hoveredCardId: null as string | null,
  });

  stateRef.current.selectedHouse = selectedHouse;
  stateRef.current.selectedCard = selectedCard;
  stateRef.current.isFlippedBack = isFlippedBack;
  stateRef.current.isReversedOrientation = isReversedOrientation;
  stateRef.current.introDismissed = introDismissed;

  // Reset cluster offset when entering a chapter spread without a pre-selected card
  useEffect(() => {
    if (selectedHouse && !selectedCard) {
      setActiveClusterIndex(0);
      stateRef.current.activeClusterIndex = 0;
      stateRef.current.targetClusterOffset = 0;
      stateRef.current.clusterOffset = 0;
    }
  }, [selectedHouse]);

  // Sync cluster index & reset custom inspect drag tilt when inspected card changes
  useEffect(() => {
    stateRef.current.inspectDragRotX = 0;
    stateRef.current.inspectDragRotY = 0;
    if (selectedHouse && selectedCard) {
      const idx = selectedHouse.cards.findIndex((c) => c.id === selectedCard.id);
      if (idx !== -1) {
        const jumpDist = Math.abs(idx - stateRef.current.clusterOffset);
        setActiveClusterIndex(idx);
        stateRef.current.activeClusterIndex = idx;
        stateRef.current.targetClusterOffset = idx;
        // If jumping directly via Draw a Card across many slots, align immediately so it enters smoothly
        if (jumpDist > 3) {
          stateRef.current.clusterOffset = idx;
        }
      }
    }
  }, [selectedCard, selectedHouse]);

  const navigateHouse = (delta: number) => {
    if (!stateRef.current.introDismissed) onDismissIntro();
    const count = TAROT_HOUSES.length;
    const step = (Math.PI * 2) / count;
    const nextIdx = (stateRef.current.activeHouseIndex + delta + count) % count;
    stateRef.current.activeHouseIndex = nextIdx;
    stateRef.current.targetOrbitAngle -= delta * step;
    setActiveHouseIndex(nextIdx);
  };

  const jumpToHouseIndex = (idx: number) => {
    if (!stateRef.current.introDismissed) onDismissIntro();
    const count = TAROT_HOUSES.length;
    const step = (Math.PI * 2) / count;
    const current = stateRef.current.activeHouseIndex;
    let diff = idx - current;
    if (diff > count / 2) diff -= count;
    if (diff < -count / 2) diff += count;
    stateRef.current.activeHouseIndex = idx;
    stateRef.current.targetOrbitAngle -= diff * step;
    setActiveHouseIndex(idx);
  };

  const navigateCluster = (delta: number) => {
    const house = stateRef.current.selectedHouse;
    if (!house) return;
    const len = house.cards.length;
    const next = (stateRef.current.activeClusterIndex + delta + len) % len;
    stateRef.current.activeClusterIndex = next;
    stateRef.current.targetClusterOffset = next;
    setActiveClusterIndex(next);
    if (stateRef.current.selectedCard) {
      onSelectCard(house.cards[next]);
    }
  };

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2('#210B2C', 0.044);

    const camera = new THREE.PerspectiveCamera(
      38,
      container.clientWidth / container.clientHeight,
      0.1,
      80
    );
    camera.position.set(0, 0.3, 11.4);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    container.appendChild(renderer.domElement);

    // Rich mystic studio lighting
    const ambient = new THREE.AmbientLight('#E5D5F7', 1.0);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight('#FFF0C8', 2.2);
    keyLight.position.set(4.5, 6.5, 8);
    scene.add(keyLight);

    const rimLight = new THREE.PointLight('#BC96E6', 3.0, 24);
    rimLight.position.set(-6, 2.5, 4);
    scene.add(rimLight);

    const goldAccentLight = new THREE.PointLight('#FFD166', 2.4, 20);
    goldAccentLight.position.set(5, -2, 6);
    scene.add(goldAccentLight);

    // Subtle floating starlight dust particles
    const particleCount = 130;
    const pGeo = new THREE.BufferGeometry();
    const pPos = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount; i++) {
      pPos[i * 3] = (Math.random() - 0.5) * 26;
      pPos[i * 3 + 1] = (Math.random() - 0.5) * 14;
      pPos[i * 3 + 2] = (Math.random() - 0.5) * 18 - 2;
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
    const pMat = new THREE.PointsMaterial({
      color: '#FFD166',
      size: 0.04,
      transparent: true,
      opacity: 0.45,
    });
    const starDust = new THREE.Points(pGeo, pMat);
    scene.add(starDust);

    const shadowTex = createSoftShadowTexture();

    // LEVEL 1: Orbital Ring of the 5 Rider-Waite-Smith Chapters
    const orbitGroup = new THREE.Group();
    scene.add(orbitGroup);

    const houseHandles: {
      house: TarotHouse;
      handle: TarotCard3DHandle;
      shadow: THREE.Mesh;
      baseAngle: number;
    }[] = [];

    const ringRadius = 4.95;
    TAROT_HOUSES.forEach((house, index) => {
      const handle = createImageTarotCard3D(house.cards[0].imageUrl);
      handle.mesh.userData = { type: 'house', houseIndex: index, houseId: house.id };

      const shadowMat = new THREE.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        opacity: 0.72,
        depthWrite: false,
      });
      const shadowMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 0.85), shadowMat);
      shadowMesh.rotation.x = -Math.PI / 2;

      const angle = (index / TAROT_HOUSES.length) * Math.PI * 2;
      handle.group.position.set(Math.sin(angle) * ringRadius, 0.58, Math.cos(angle) * ringRadius);
      handle.group.rotation.y = angle;
      shadowMesh.position.set(Math.sin(angle) * ringRadius, -1.85, Math.cos(angle) * ringRadius);

      orbitGroup.add(handle.group);
      orbitGroup.add(shadowMesh);

      houseHandles.push({ house, handle, shadow: shadowMesh, baseAngle: angle });
    });

    // LEVEL 2 & 3: Lazy-loaded Cluster Group for all 78 Rider-Waite cards (loaded per deck on demand!)
    const clusterGroup = new THREE.Group();
    clusterGroup.visible = false;
    scene.add(clusterGroup);

    const houseClusterMap = new Map<
      string,
      {
        card: TarotCardItem;
        handle: TarotCard3DHandle;
        shadow: THREE.Mesh;
        slotIndex: number;
      }[]
    >();

    const ensureHouseClusterLoaded = (house: TarotHouse) => {
      const existing = houseClusterMap.get(house.id);
      if (existing) return existing;

      const items: {
        card: TarotCardItem;
        handle: TarotCard3DHandle;
        shadow: THREE.Mesh;
        slotIndex: number;
      }[] = [];

      house.cards.forEach((card, cIdx) => {
        const handle = createImageTarotCard3D(card.imageUrl);
        handle.mesh.userData = { type: 'cluster_card', cardId: card.id, card, slotIndex: cIdx };
        handle.group.visible = false;

        const shadowMat = new THREE.MeshBasicMaterial({
          map: shadowTex,
          transparent: true,
          opacity: 0.55,
          depthWrite: false,
        });
        const shadowMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.78), shadowMat);
        shadowMesh.rotation.x = -Math.PI / 2;
        shadowMesh.visible = false;

        clusterGroup.add(handle.group);
        clusterGroup.add(shadowMesh);
        items.push({ card, handle, shadow: shadowMesh, slotIndex: cIdx });
      });

      houseClusterMap.set(house.id, items);
      return items;
    };

    // Raycasting & Pointer Events
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();

    const getInteractiveMeshes = () => {
      const st = stateRef.current;
      if (!st.selectedHouse) {
        return houseHandles.map((h) => h.handle.mesh);
      }
      const cluster = houseClusterMap.get(st.selectedHouse.id) || [];
      return cluster.filter((c) => c.handle.group.visible).map((c) => c.handle.mesh);
    };

    const onPointerDown = (e: PointerEvent) => {
      stateRef.current.isDragging = true;
      stateRef.current.pointerDownOnCanvas = true;
      stateRef.current.dragStartX = e.clientX;
      stateRef.current.dragStartY = e.clientY;
      stateRef.current.dragMoved = false;
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      stateRef.current.pointerX = nx;
      stateRef.current.pointerY = ny;

      if (stateRef.current.isDragging) {
        const dx = e.clientX - stateRef.current.dragStartX;
        const dy = e.clientY - stateRef.current.dragStartY;
        if (Math.hypot(dx, dy) > 6) {
          stateRef.current.dragMoved = true;
        }

        // In Stripe Press Inspection Stage: dragging rotates/tilts the live 3D card directly!
        if (stateRef.current.selectedCard) {
          stateRef.current.inspectDragRotY = Math.max(
            -0.85,
            Math.min(0.85, stateRef.current.inspectDragRotY + dx * 0.008)
          );
          stateRef.current.inspectDragRotX = Math.max(
            -0.55,
            Math.min(0.55, stateRef.current.inspectDragRotX + dy * 0.008)
          );
          stateRef.current.dragStartX = e.clientX;
          stateRef.current.dragStartY = e.clientY;
          return;
        }

        if (!stateRef.current.selectedHouse) {
          if (!stateRef.current.introDismissed && Math.abs(dx) > 12) {
            onDismissIntro();
          }
          stateRef.current.targetOrbitAngle += dx * 0.0042;
          stateRef.current.dragStartX = e.clientX;
          const count = TAROT_HOUSES.length;
          const step = (Math.PI * 2) / count;
          const rawIdx = Math.round(-stateRef.current.targetOrbitAngle / step);
          const normIdx = ((rawIdx % count) + count) % count;
          if (normIdx !== stateRef.current.activeHouseIndex) {
            stateRef.current.activeHouseIndex = normIdx;
            setActiveHouseIndex(normIdx);
          }
        } else {
          stateRef.current.targetClusterOffset -= dx * 0.0045;
          stateRef.current.dragStartX = e.clientX;
          const len = stateRef.current.selectedHouse.cards.length;
          const clamped = Math.max(0, Math.min(len - 1, stateRef.current.targetClusterOffset));
          stateRef.current.targetClusterOffset = clamped;
          const rounded = Math.round(clamped);
          if (rounded !== stateRef.current.activeClusterIndex) {
            stateRef.current.activeClusterIndex = rounded;
            setActiveClusterIndex(rounded);
          }
        }
        return;
      }

      if (stateRef.current.selectedCard) {
        if (stateRef.current.hoveredCardId !== null) {
          stateRef.current.hoveredCardId = null;
          onHoverInteractive(false);
        }
        return;
      }

      // Hover raycast
      pointerNdc.set(nx, ny);
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(getInteractiveMeshes(), false);
      if (hits.length > 0) {
        const hitMesh = hits[0].object;
        const ud = hitMesh.userData;
        const hoveredId = ud.cardId || ud.houseId || null;
        if (stateRef.current.hoveredCardId !== hoveredId) {
          stateRef.current.hoveredCardId = hoveredId;
          onHoverInteractive(true, ud.type === 'house' ? 'ENTER CHAPTER' : 'INSPECT PLATE');
        }
      } else if (stateRef.current.hoveredCardId !== null) {
        stateRef.current.hoveredCardId = null;
        onHoverInteractive(false);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (!stateRef.current.pointerDownOnCanvas) {
        stateRef.current.isDragging = false;
        return;
      }
      stateRef.current.pointerDownOnCanvas = false;
      const wasMoved = stateRef.current.dragMoved;
      stateRef.current.isDragging = false;

      if (stateRef.current.selectedCard) {
        return;
      }

      if (!stateRef.current.selectedHouse && wasMoved) {
        const count = TAROT_HOUSES.length;
        const step = (Math.PI * 2) / count;
        const snapped = Math.round(stateRef.current.targetOrbitAngle / step) * step;
        stateRef.current.targetOrbitAngle = snapped;
        const normIdx = ((Math.round(-snapped / step) % count) + count) % count;
        stateRef.current.activeHouseIndex = normIdx;
        setActiveHouseIndex(normIdx);
        return;
      }

      if (wasMoved) return;

      const rect = renderer.domElement.getBoundingClientRect();
      pointerNdc.set(
        ((e.clientX - rect.left) / rect.width) * 2 - 1,
        -((e.clientY - rect.top) / rect.height) * 2 + 1
      );
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(getInteractiveMeshes(), false);

      if (hits.length > 0) {
        const ud = hits[0].object.userData;
        if (ud.type === 'house') {
          if (!stateRef.current.introDismissed) {
            onDismissIntro();
            return;
          }
          if (ud.houseIndex === stateRef.current.activeHouseIndex) {
            onSelectHouse(TAROT_HOUSES[ud.houseIndex]);
          } else {
            jumpToHouseIndex(ud.houseIndex);
          }
        } else if (ud.type === 'cluster_card') {
          stateRef.current.activeClusterIndex = ud.slotIndex;
          stateRef.current.targetClusterOffset = ud.slotIndex;
          setActiveClusterIndex(ud.slotIndex);
          onSelectCard(ud.card);
        }
      }
    };

    let wheelCooldown = 0;
    const onWheel = (e: WheelEvent) => {
      const now = performance.now();
      if (!stateRef.current.introDismissed) {
        onDismissIntro();
        wheelCooldown = now + 350;
        return;
      }
      if (now < wheelCooldown) return;
      const delta = Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX;
      if (Math.abs(delta) < 10) return;

      wheelCooldown = now + 260;
      const dir = delta > 0 ? 1 : -1;
      if (!stateRef.current.selectedHouse) {
        navigateHouse(dir);
      } else {
        navigateCluster(dir);
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const st = stateRef.current;
      if (e.key === 'ArrowRight') {
        if (!st.selectedHouse) navigateHouse(1);
        else navigateCluster(1);
      } else if (e.key === 'ArrowLeft') {
        if (!st.selectedHouse) navigateHouse(-1);
        else navigateCluster(-1);
      } else if (e.key === 'Enter') {
        if (!st.introDismissed) {
          onDismissIntro();
        } else if (!st.selectedHouse) {
          onSelectHouse(TAROT_HOUSES[st.activeHouseIndex]);
        } else if (!st.selectedCard) {
          onSelectCard(st.selectedHouse.cards[st.activeClusterIndex]);
        }
      } else if (e.key === 'Escape') {
        if (st.selectedCard) onSelectCard(null);
        else if (st.selectedHouse) onSelectHouse(null);
      }
    };

    const dom = renderer.domElement;
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('wheel', onWheel, { passive: true });

    const onResize = () => {
      if (!container) return;
      camera.aspect = container.clientWidth / container.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(container.clientWidth, container.clientHeight);
    };
    window.addEventListener('resize', onResize);

    // Animation loop
    let animId = 0;
    const clock = new THREE.Clock();
    let transitionProgress = 0; // 0 = Level 1 Orbit, 1 = Level 2 Cluster
    let inspectShift = 0; // 0 = chapter spread, 1 = Stripe Press split-stage inspection

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const st = stateRef.current;

      const targetTransition = st.selectedHouse ? 1 : 0;
      transitionProgress += (targetTransition - transitionProgress) * 0.065;

      const targetInspect = st.selectedCard ? 1 : 0;
      inspectShift += (targetInspect - inspectShift) * 0.085;

      st.orbitAngle += (st.targetOrbitAngle - st.orbitAngle) * 0.08;
      st.clusterOffset += (st.targetClusterOffset - st.clusterOffset) * 0.085;

      goldAccentLight.position.x = Math.sin(t * 0.65) * 6.5;
      goldAccentLight.position.y = Math.cos(t * 0.45) * 2.5 + 1;

      starDust.rotation.y = t * 0.016;
      starDust.rotation.x = Math.sin(t * 0.08) * 0.04;

      // Camera positioning:
      // In Stripe Press inspect mode, shift camera right (+1.85) so the hero card sits framed cleanly inside the left 54% stage!
      const isDesktop = container.clientWidth >= 768;
      const stageOffset = isDesktop ? inspectShift * 1.88 : 0;
      const targetCamX = st.pointerX * (0.36 * (1 - inspectShift * 0.6)) + stageOffset;
      const targetCamY = 0.28 + st.pointerY * (0.22 * (1 - inspectShift * 0.6)) + (st.introDismissed ? 0 : 0.28);
      const targetCamZ =
        11.2 - transitionProgress * 2.25 - inspectShift * 1.45 + (st.introDismissed ? 0 : 0.55);

      camera.position.x += (targetCamX - camera.position.x) * 0.07;
      camera.position.y += (targetCamY - camera.position.y) * 0.07;
      camera.position.z += (targetCamZ - camera.position.z) * 0.07;
      camera.lookAt(stageOffset * 0.85, 0.2, 0);

      // Update LEVEL 1 Orbit Ring (raised slightly so bottom text NEVER collides with light card parchment!)
      orbitGroup.visible = transitionProgress < 0.96;
      orbitGroup.rotation.y = st.orbitAngle;
      orbitGroup.position.y = -transitionProgress * 4.2;
      orbitGroup.scale.setScalar(1 - transitionProgress * 0.22);

      if (orbitGroup.visible) {
        houseHandles.forEach(({ house, handle, shadow, baseAngle }, idx) => {
          const isFront = idx === st.activeHouseIndex;
          const isHovered = st.hoveredCardId === house.id;
          const bob = Math.sin(t * 1.25 + idx * 1.3) * 0.13;
          const targetY = 0.58 + bob + (isHovered ? 0.14 : 0);
          handle.group.position.y += (targetY - handle.group.position.y) * 0.09;

          const targetScale = isFront ? (isHovered ? 1.07 : 1.02) : 0.9;
          handle.group.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.08);

          const tiltX = isFront ? -st.pointerY * 0.14 : Math.sin(t * 0.7 + idx) * 0.04;
          const tiltZ = isFront ? -st.pointerX * 0.05 : Math.cos(t * 0.6 + idx) * 0.03;
          handle.group.rotation.x += (tiltX - handle.group.rotation.x) * 0.08;
          handle.group.rotation.z += (tiltZ - handle.group.rotation.z) * 0.08;
          handle.group.rotation.y = baseAngle;

          handle.applyWave(t, isFront ? 0.055 : 0.04, idx * 1.7);

          const shadowScale = 1 - bob * 0.32;
          shadow.scale.set(shadowScale, shadowScale, 1);
          (shadow.material as THREE.MeshBasicMaterial).opacity =
            (isFront ? 0.74 : 0.42) * (1 - transitionProgress);
        });
      }

      // Update LEVEL 2 Chapter Cluster & LEVEL 3 Split-Stage Inspection (with lazy load + window culling for 60 FPS across all 78 cards!)
      clusterGroup.visible = transitionProgress > 0.05;
      if (clusterGroup.visible && st.selectedHouse) {
        ensureHouseClusterLoaded(st.selectedHouse);

        houseClusterMap.forEach((items, hId) => {
          const isActiveHouse = hId === st.selectedHouse?.id;
          items.forEach(({ card, handle, shadow, slotIndex }) => {
            if (!isActiveHouse) {
              handle.group.visible = false;
              shadow.visible = false;
              return;
            }

            const rel = slotIndex - st.clusterOffset;
            const isSelected = st.selectedCard?.id === card.id;

            // Cull far off-screen cards inside 14-card and 22-card decks for buttery 60 FPS
            const inWindow = isSelected || Math.abs(rel) <= 4.3;
            handle.group.visible = inWindow;
            shadow.visible = inWindow && (isSelected || !st.selectedCard);
            if (!inWindow) return;

            const isHovered = st.hoveredCardId === card.id;

            let spreadX = rel * 2.68;
            let spreadY =
              0.38 +
              Math.sin(t * 1.15 + slotIndex * 1.8) * 0.13 +
              (slotIndex % 2 === 0 ? 0.18 : -0.14) +
              (isHovered ? 0.14 : 0);
            let spreadZ = -Math.abs(rel) * 1.15 + (1 - transitionProgress) * -4.5;

            let targetRotY = -rel * 0.24 + Math.sin(t * 0.65 + slotIndex) * 0.07;
            let targetRotX = slotIndex % 2 === 0 ? -0.05 : 0.06;
            let targetRotZ = slotIndex % 2 === 0 ? -0.07 : 0.06;
            let targetScale = isHovered ? 1.03 : Math.max(0.84, 1 - Math.abs(rel) * 0.08);
            let waveAmp = 0.055;

            // Stripe Press Split-Stage Transition when inspecting a card!
            if (inspectShift > 0.01) {
              if (isSelected) {
                // Hero inspected card smoothly glides to sculptural 3/4 collector pose (like Stripe Press book!)
                spreadX = 0;
                spreadY = 0.18 + Math.sin(t * 1.1) * 0.05;
                spreadZ = 1.45;
                const flipY = st.isFlippedBack ? Math.PI : 0;
                const invertZ = st.isReversedOrientation ? Math.PI : 0;
                targetRotY =
                  flipY + 0.26 + st.inspectDragRotY + st.pointerX * 0.12;
                targetRotX = -0.06 + st.inspectDragRotX - st.pointerY * 0.08;
                targetRotZ = invertZ;
                targetScale = 1.08;
                waveAmp = 0.022;
              } else {
                // Recede other chapter cards cleanly out of the inspect frame
                spreadX = rel * 4.8;
                spreadY = -1.6;
                spreadZ = -6.5;
                targetScale = 0.45;
              }
            }

            handle.group.position.x += (spreadX - handle.group.position.x) * 0.095;
            handle.group.position.y += (spreadY - handle.group.position.y) * 0.095;
            handle.group.position.z += (spreadZ - handle.group.position.z) * 0.095;

            handle.group.rotation.y += (targetRotY - handle.group.rotation.y) * 0.09;
            handle.group.rotation.x += (targetRotX - handle.group.rotation.x) * 0.09;
            handle.group.rotation.z += (targetRotZ - handle.group.rotation.z) * 0.09;

            handle.group.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.09);

            handle.applyWave(t, waveAmp, slotIndex * 2.1);

            shadow.position.set(handle.group.position.x, -1.92, handle.group.position.z);
            (shadow.material as THREE.MeshBasicMaterial).opacity =
              (isSelected || !st.selectedCard ? 0.56 : 0.0) * transitionProgress;
          });
        });
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(animId);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('resize', onResize);
      houseHandles.forEach((h) => {
        h.handle.dispose();
        (h.shadow.material as THREE.Material).dispose();
        h.shadow.geometry.dispose();
      });
      houseClusterMap.forEach((items) => {
        items.forEach((c) => {
          c.handle.dispose();
          (c.shadow.material as THREE.Material).dispose();
          c.shadow.geometry.dispose();
        });
      });
      shadowTex.dispose();
      pGeo.dispose();
      pMat.dispose();
      renderer.dispose();
      if (dom.parentNode === container) {
        container.removeChild(dom);
      }
    };
  }, []);

  const currentHouse = TAROT_HOUSES[activeHouseIndex] || TAROT_HOUSES[0];
  const activeClusterCard = selectedHouse?.cards[activeClusterIndex] || null;

  return (
    <div className="relative w-full h-full overflow-hidden">
      {/* Ambient Atmospheric Shadow Veil (Homage to Reference 2) */}
      <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 44%, rgba(188, 150, 230, 0.14) 0%, rgba(33, 11, 44, 0.96) 56%, #110418 100%)',
          }}
        />
        <svg
          viewBox="0 0 1440 420"
          preserveAspectRatio="none"
          className="absolute top-0 left-0 w-full h-[36vh] opacity-55 animate-veil-breathe"
        >
          <defs>
            <linearGradient id="veilFade" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#09020E" stopOpacity="0.92" />
              <stop offset="65%" stopColor="#170620" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#210B2C" stopOpacity="0" />
            </linearGradient>
          </defs>
          <path
            d="M0,0 L1440,0 L1440,260 Q1310,120 1190,340 Q1070,110 920,290 Q760,90 610,310 Q460,120 310,350 Q160,140 0,280 Z"
            fill="url(#veilFade)"
          />
        </svg>
      </div>

      {/* LEVEL 2: Oversized Editorial Serif Typography Layered BEHIND the 3D Cards */}
      {selectedHouse && !selectedCard && (
        <div className="pointer-events-none absolute inset-0 z-[1] flex items-center justify-center transition-all duration-700 opacity-85">
          <h2 className="font-serif-editorial font-light text-[clamp(4.5rem,13vw,13.5rem)] leading-[0.86] tracking-[-0.03em] text-[#BC96E6]/22 text-center whitespace-nowrap select-none">
            {selectedHouse.artistName}
          </h2>
        </div>
      )}

      {/* Three.js Live 3D Stage */}
      <div
        ref={mountRef}
        className="relative z-[2] w-full h-full cursor-grab active:cursor-grabbing"
      />

      {/* Bottom Protective Obsidian Gradient Scrim so text is 100% legible over light Rider-Waite plates */}
      {introDismissed && !selectedCard && (
        <div className="pointer-events-none fixed inset-x-0 bottom-0 h-[27vh] z-[5] bg-gradient-to-t from-[#110418] via-[#160620]/82 to-transparent" />
      )}

      {/* LEVEL 1: High-Contrast Editorial Title + Stripe Press Minimal Bottom Rail */}
      {!selectedHouse && introDismissed && (
        <>
          <div className="pointer-events-none fixed inset-x-0 bottom-16 z-10 flex flex-col items-center px-6 text-center">
            <h1 className="font-serif-editorial font-normal text-4xl sm:text-5xl text-[#F5EFFA] tracking-tight leading-none drop-shadow-[0_3px_18px_rgba(10,2,16,0.95)]">
              {currentHouse.artistName}
            </h1>
            <p className="font-serif-editorial italic text-base sm:text-lg text-[#F5EFFA]/88 mt-1.5 drop-shadow-[0_2px_12px_rgba(10,2,16,0.95)]">
              “{currentHouse.whisper}”
            </p>
          </div>

          {/* Minimalist Architectural Footer Bar (Stripe Press aesthetic — zero chunky AI boxes!) */}
          <div className="fixed inset-x-0 bottom-0 z-10 h-12 px-6 sm:px-8 border-t border-[#BC96E6]/18 bg-[#12041A]/75 backdrop-blur-md flex items-center justify-between">
            <div className="flex items-center gap-3 font-mono-arcane text-[10px] tracking-[0.2em] text-[#F5EFFA]/75">
              <button
                onClick={() => navigateHouse(-1)}
                className="p-1 hover:text-[#FFD166] transition-colors cursor-pointer"
                aria-label="Previous chapter"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
              <span>
                [ 0{activeHouseIndex + 1} / 0{TAROT_HOUSES.length} ]
              </span>
              <button
                onClick={() => navigateHouse(1)}
                className="p-1 hover:text-[#FFD166] transition-colors cursor-pointer"
                aria-label="Next chapter"
              >
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Quiet dot index */}
            <div className="hidden sm:flex items-center gap-2.5">
              {TAROT_HOUSES.map((h, idx) => (
                <button
                  key={h.id}
                  onClick={() => jumpToHouseIndex(idx)}
                  aria-label={h.artistName}
                  className={`transition-all duration-300 rounded-full cursor-pointer ${
                    idx === activeHouseIndex
                      ? 'w-5 h-1.5 bg-[#FFD166]'
                      : 'w-1.5 h-1.5 bg-[#F5EFFA]/30 hover:bg-[#F5EFFA]/70'
                  }`}
                />
              ))}
            </div>

            <button
              onClick={() => onSelectHouse(currentHouse)}
              onMouseEnter={() => onHoverInteractive(true, 'ENTER CHAPTER')}
              onMouseLeave={() => onHoverInteractive(false)}
              className="group flex items-center gap-2 font-mono-arcane text-[10px] sm:text-[11px] uppercase tracking-[0.2em] text-[#FFD166] hover:text-[#F5EFFA] transition-colors cursor-pointer"
            >
              <span className="border-b border-[#FFD166]/45 group-hover:border-[#F5EFFA] pb-0.5 transition-colors">
                ENTER DECK
              </span>
              <span className="opacity-65">[↵]</span>
            </button>
          </div>
        </>
      )}

      {/* LEVEL 2: Chapter Spread Breadcrumb + Stripe Press Bottom Architectural Rail */}
      {selectedHouse && !selectedCard && (
        <>
          <div className="fixed top-20 left-6 sm:left-8 z-10">
            <button
              onClick={() => {
                onSelectCard(null);
                onSelectHouse(null);
              }}
              className="group flex items-center gap-2 font-mono-arcane text-[10px] uppercase tracking-[0.22em] text-[#F5EFFA]/70 hover:text-[#FFD166] transition-colors cursor-pointer"
            >
              <ArrowLeft className="w-3.5 h-3.5 group-hover:-translate-x-0.5 transition-transform" />
              ALL DECKS
            </button>
            <h2 className="font-serif-editorial text-2xl sm:text-3xl text-[#F5EFFA] mt-1 drop-shadow-[0_2px_14px_rgba(10,2,16,0.9)]">
              {selectedHouse.artistName}
            </h2>
            <p className="font-mono-arcane text-[10px] uppercase tracking-[0.18em] text-[#FFD166]/90 mt-0.5 drop-shadow-[0_2px_10px_rgba(10,2,16,0.9)]">
              {selectedHouse.houseTitle}
            </p>
          </div>

          {/* Stripe Press-style Bottom Index Bar */}
          <div className="fixed inset-x-0 bottom-0 z-10 h-12 px-6 sm:px-8 border-t border-[#BC96E6]/18 bg-[#12041A]/80 backdrop-blur-md flex items-center justify-between gap-4">
            {/* Left: Active Card Index + Arrows */}
            <div className="flex items-center gap-3 font-mono-arcane text-[10px] tracking-[0.18em] text-[#F5EFFA]/85 min-w-0">
              <button
                onClick={() => navigateCluster(-1)}
                className="p-1 text-[#F5EFFA]/70 hover:text-[#FFD166] transition-colors cursor-pointer"
                aria-label="Previous plate"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
              <span className="text-[#FFD166] shrink-0">
                [ {String(activeClusterIndex + 1).padStart(2, '0')} /{' '}
                {String(selectedHouse.cards.length).padStart(2, '0')} ]
              </span>
              {activeClusterCard && (
                <span className="truncate hidden sm:inline text-[#F5EFFA]/90">
                  {activeClusterCard.roman} · {activeClusterCard.name}
                </span>
              )}
              <button
                onClick={() => navigateCluster(1)}
                className="p-1 text-[#F5EFFA]/70 hover:text-[#FFD166] transition-colors cursor-pointer"
                aria-label="Next plate"
              >
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Right: Minimal Architectural Action */}
            <div className="flex items-center gap-6 font-mono-arcane text-[10px] sm:text-[11px] uppercase tracking-[0.18em] shrink-0">
              {activeClusterCard && (
                <button
                  onClick={() => onSelectCard(activeClusterCard)}
                  onMouseEnter={() => onHoverInteractive(true, 'INSPECT PLATE')}
                  onMouseLeave={() => onHoverInteractive(false)}
                  className="text-[#FFD166] hover:text-[#F5EFFA] transition-colors cursor-pointer"
                >
                  INSPECT PLATE <span className="opacity-60">[↵]</span>
                </button>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
