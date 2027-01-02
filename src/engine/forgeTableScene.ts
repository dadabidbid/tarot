import * as THREE from 'three';
import { renderTarotCardBack } from './tarotArtRenderer';

export interface ForgeTableHandle {
  group: THREE.Group;
  update: (time: number, stockColor: THREE.Color) => void;
  dispose: () => void;
}

/** Deterministic PRNG for organic wood grain & stone scatter */
function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Generates rich dark walnut distressed wood plank diffuse & bump textures */
function createWoodTextures() {
  const w = 1024;
  const h = 1024;
  const diff = document.createElement('canvas');
  diff.width = w;
  diff.height = h;
  const ctx = diff.getContext('2d')!;

  const bump = document.createElement('canvas');
  bump.width = w;
  bump.height = h;
  const bctx = bump.getContext('2d')!;

  const rand = mulberry32(7104);

  // Rich dark plum-walnut base
  ctx.fillStyle = '#1C1118';
  ctx.fillRect(0, 0, w, h);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, w, h);

  // 7 horizontal rustic wood planks
  const plankCount = 7;
  const plankH = h / plankCount;

  for (let p = 0; p < plankCount; p++) {
    const py = p * plankH;
    const toneShift = (rand() - 0.5) * 14;
    const r = Math.max(12, Math.min(48, 30 + toneShift));
    const g = Math.max(8, Math.min(34, 18 + toneShift * 0.7));
    const b = Math.max(10, Math.min(38, 22 + toneShift * 0.8));
    ctx.fillStyle = `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`;
    ctx.fillRect(0, py, w, plankH);

    // Fine organic wood grain streaks
    for (let s = 0; s < 140; s++) {
      const sy = py + rand() * plankH;
      const alpha = 0.06 + rand() * 0.14;
      const light = rand() > 0.5;
      ctx.strokeStyle = light
        ? `rgba(88, 56, 44, ${alpha})`
        : `rgba(8, 3, 10, ${alpha * 1.4})`;
      ctx.lineWidth = 0.8 + rand() * 2.2;
      ctx.beginPath();
      ctx.moveTo(0, sy);
      const waveAmp = 2 + rand() * 5;
      ctx.bezierCurveTo(
        w * 0.33,
        sy + (rand() - 0.5) * waveAmp,
        w * 0.66,
        sy + (rand() - 0.5) * waveAmp,
        w,
        sy + (rand() - 0.5) * 3
      );
      ctx.stroke();

      bctx.strokeStyle = light
        ? `rgba(175, 175, 175, ${alpha * 0.9})`
        : `rgba(70, 70, 70, ${alpha * 1.2})`;
      bctx.lineWidth = ctx.lineWidth;
      bctx.beginPath();
      bctx.moveTo(0, sy);
      bctx.lineTo(w, sy);
      bctx.stroke();
    }

    // Deep plank seam groove
    ctx.fillStyle = 'rgba(5, 1, 8, 0.85)';
    ctx.fillRect(0, py, w, 4);
    bctx.fillStyle = '#101010';
    bctx.fillRect(0, py, w, 5);
  }

  const diffTex = new THREE.CanvasTexture(diff);
  diffTex.colorSpace = THREE.SRGBColorSpace;
  diffTex.anisotropy = 8;

  const bumpTex = new THREE.CanvasTexture(bump);
  bumpTex.anisotropy = 4;

  return { diffTex, bumpTex };
}

/** Generates deep obsidian-plum velvet cloth with gold & lavender celestial embroidery */
function createVelvetClothTextures() {
  const w = 1024;
  const h = 768;
  const diff = document.createElement('canvas');
  diff.width = w;
  diff.height = h;
  const ctx = diff.getContext('2d')!;

  const bump = document.createElement('canvas');
  bump.width = w;
  bump.height = h;
  const bctx = bump.getContext('2d')!;

  const rand = mulberry32(9201);

  // Rich velvet plum gradient (lighter sheen near center, deep shadow at edges)
  const grad = ctx.createRadialGradient(w * 0.5, h * 0.5, 40, w * 0.5, h * 0.5, w * 0.58);
  grad.addColorStop(0, '#2C103A');
  grad.addColorStop(0.55, '#210B2C');
  grad.addColorStop(1, '#14051C');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, w, h);

  // Subtle fabric weave noise for tactile velvet bump
  bctx.fillStyle = '#7c7c7c';
  bctx.fillRect(0, 0, w, h);
  for (let i = 0; i < 6500; i++) {
    const x = rand() * w;
    const y = rand() * h;
    const v = rand() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.045)';
    ctx.fillStyle = v;
    ctx.fillRect(x, y, 2, 2);
    bctx.fillStyle = rand() > 0.5 ? 'rgba(210,210,210,0.16)' : 'rgba(50,50,50,0.16)';
    bctx.fillRect(x, y, 2, 2);
  }

  // Soft woven drape highlight bands (subtle velvet folds)
  for (let i = 0; i < 6; i++) {
    const fx = w * (0.1 + i * 0.16);
    const foldGrad = ctx.createLinearGradient(fx - 40, 0, fx + 40, 0);
    foldGrad.addColorStop(0, 'rgba(188, 150, 230, 0)');
    foldGrad.addColorStop(0.5, 'rgba(188, 150, 230, 0.045)');
    foldGrad.addColorStop(1, 'rgba(188, 150, 230, 0)');
    ctx.fillStyle = foldGrad;
    ctx.fillRect(fx - 40, 0, 80, h);
  }

  // Hand-embroidered Gold (#FFD166) & Lavender (#BC96E6) celestial motifs
  const drawEmbroidery = (target: CanvasRenderingContext2D, gold: string, lav: string) => {
    target.save();
    const m = 42;
    const m2 = 58;

    // Outer double gilded border
    target.strokeStyle = gold;
    target.lineWidth = 2.6;
    target.strokeRect(m, m, w - m * 2, h - m * 2);

    target.strokeStyle = lav;
    target.lineWidth = 1.4;
    target.setLineDash([7, 7]);
    target.strokeRect(m2, m2, w - m2 * 2, h - m2 * 2);
    target.setLineDash([]);

    // Ornate embroidered 8-point stars & crescents in the 4 corners (homage to Image 3!)
    const drawStar = (cx: number, cy: number, r: number, col: string) => {
      target.fillStyle = col;
      target.beginPath();
      for (let i = 0; i < 16; i++) {
        const rad = i % 2 === 0 ? r : r * 0.34;
        const a = (i * Math.PI) / 8;
        if (i === 0) target.moveTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
        else target.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
      }
      target.closePath();
      target.fill();
    };

    const drawCrescent = (cx: number, cy: number, r: number, rot: number, col: string) => {
      target.save();
      target.translate(cx, cy);
      target.rotate(rot);
      target.fillStyle = col;
      target.beginPath();
      target.arc(0, 0, r, 0.45, Math.PI * 2 - 0.45, false);
      target.arc(r * 0.38, 0, r * 0.82, Math.PI * 2 - 0.72, 0.72, true);
      target.closePath();
      target.fill();
      target.restore();
    };

    const corners: [number, number, number][] = [
      [104, 104, 0.8],
      [w - 104, 104, 2.3],
      [104, h - 104, -0.8],
      [w - 104, h - 104, -2.3],
    ];
    corners.forEach(([cx, cy, rot]) => {
      drawCrescent(cx, cy, 24, rot, gold);
      drawStar(cx + (cx < w / 2 ? 32 : -32), cy, 10, lav);
      drawStar(cx, cy + (cy < h / 2 ? 32 : -32), 8, gold);
    });

    // Subtle sacred celestial compass circle centered beneath the floating card
    const cx = w * 0.5;
    const cy = h * 0.5;
    target.strokeStyle = gold;
    target.lineWidth = 1.6;
    target.beginPath();
    target.arc(cx, cy, 225, 0, Math.PI * 2);
    target.stroke();

    target.strokeStyle = lav;
    target.lineWidth = 1.1;
    target.beginPath();
    target.arc(cx, cy, 244, 0, Math.PI * 2);
    target.stroke();

    // 12 zodiac tick rays around the compass ring
    target.strokeStyle = gold;
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const r1 = 225;
      const r2 = i % 2 === 0 ? 256 : 238;
      target.beginPath();
      target.moveTo(cx + Math.cos(a) * r1, cy + Math.sin(a) * r1);
      target.lineTo(cx + Math.cos(a) * r2, cy + Math.sin(a) * r2);
      target.stroke();
    }

    // Scattered tiny embroidered stars around margins
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      const dist = 285 + (i % 3) * 32;
      const sx = cx + Math.cos(a) * dist * 1.25;
      const sy = cy + Math.sin(a) * dist * 0.85;
      if (sx > 80 && sx < w - 80 && sy > 80 && sy < h - 80) {
        drawStar(sx, sy, i % 2 === 0 ? 6.5 : 4.5, i % 2 === 0 ? gold : lav);
      }
    }

    target.restore();
  };

  drawEmbroidery(ctx, 'rgba(255, 209, 102, 0.44)', 'rgba(188, 150, 230, 0.32)');
  drawEmbroidery(bctx, 'rgba(235, 235, 235, 0.55)', 'rgba(210, 210, 210, 0.4)');

  const diffTex = new THREE.CanvasTexture(diff);
  diffTex.colorSpace = THREE.SRGBColorSpace;
  diffTex.anisotropy = 8;

  const bumpTex = new THREE.CanvasTexture(bump);
  bumpTex.anisotropy = 4;

  return { diffTex, bumpTex };
}

/** Creates an Elder Futhark rune glyph texture for carved altar rune stones */
function createRuneStoneTexture(glyph: string, isDarkStone: boolean): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;

  const grad = ctx.createRadialGradient(64, 56, 10, 64, 64, 70);
  if (isDarkStone) {
    grad.addColorStop(0, '#362344');
    grad.addColorStop(1, '#190E22');
  } else {
    grad.addColorStop(0, '#E8DFEE');
    grad.addColorStop(1, '#BBAACA');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  // Subtle mineral speckles
  const rand = mulberry32(glyph.charCodeAt(0) * 97);
  ctx.fillStyle = isDarkStone ? 'rgba(188,150,230,0.08)' : 'rgba(33,11,44,0.07)';
  for (let i = 0; i < 160; i++) {
    ctx.fillRect(rand() * 128, rand() * 128, 2, 2);
  }

  // Carved rune glyph
  ctx.strokeStyle = isDarkStone ? '#FFD166' : '#3C1B50';
  ctx.fillStyle = isDarkStone ? '#FFD166' : '#3C1B50';
  ctx.font = '700 62px "Cinzel", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(glyph, 64, 66);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Sculpted pillar candle with melted wax top lip, antique brass dish, & animated glowing flame */
function createPillarCandle(opts: {
  radius: number;
  height: number;
  waxColor: string;
  brassMat: THREE.MeshStandardMaterial;
}) {
  const { radius, height, waxColor, brassMat } = opts;
  const group = new THREE.Group();

  // Brass saucer holder (LatheGeometry around Y, then rotated so +Z is up from table!)
  const saucerPts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(radius * 1.45, 0.02),
    new THREE.Vector2(radius * 1.65, 0.1),
    new THREE.Vector2(radius * 1.52, 0.13),
    new THREE.Vector2(radius * 1.15, 0.06),
    new THREE.Vector2(0, 0.05),
  ];
  const saucerGeo = new THREE.LatheGeometry(saucerPts, 28);
  const saucer = new THREE.Mesh(saucerGeo, brassMat);
  saucer.castShadow = true;
  saucer.receiveShadow = true;
  group.add(saucer);

  // Melted-rim wax pillar body
  const waxPts = [
    new THREE.Vector2(0, 0.05),
    new THREE.Vector2(radius, 0.05),
    new THREE.Vector2(radius * 1.03, height * 0.4),
    new THREE.Vector2(radius * 0.97, height * 0.88),
    new THREE.Vector2(radius * 0.92, height),
    new THREE.Vector2(radius * 0.72, height * 0.94),
    new THREE.Vector2(radius * 0.2, height * 0.9),
    new THREE.Vector2(0, height * 0.9),
  ];
  const waxGeo = new THREE.LatheGeometry(waxPts, 28);
  const waxMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(waxColor),
    roughness: 0.52,
    metalness: 0.02,
    clearcoat: 0.18,
    clearcoatRoughness: 0.5,
    emissive: new THREE.Color('#FF9E3D'),
    emissiveIntensity: 0.08,
  });
  const wax = new THREE.Mesh(waxGeo, waxMat);
  wax.castShadow = true;
  wax.receiveShadow = true;
  group.add(wax);

  // Charred wick
  const wick = new THREE.Mesh(
    new THREE.CylinderGeometry(0.015, 0.018, 0.14, 8),
    new THREE.MeshBasicMaterial({ color: '#1A0F14' })
  );
  wick.position.y = height * 0.93;
  group.add(wick);

  // Multi-layer teardrop flame (inner core + warm outer aura)
  const flameGroup = new THREE.Group();
  flameGroup.position.y = height * 1.02;

  const flameShapePts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.065, 0.06),
    new THREE.Vector2(0.072, 0.14),
    new THREE.Vector2(0.042, 0.24),
    new THREE.Vector2(0.004, 0.34),
  ];
  const outerFlameGeo = new THREE.LatheGeometry(flameShapePts, 16);
  const outerFlameMat = new THREE.MeshBasicMaterial({
    color: '#FFAA33',
    transparent: true,
    opacity: 0.85,
  });
  const outerFlame = new THREE.Mesh(outerFlameGeo, outerFlameMat);
  flameGroup.add(outerFlame);

  const innerFlame = new THREE.Mesh(
    outerFlameGeo,
    new THREE.MeshBasicMaterial({ color: '#FFF7D6' })
  );
  innerFlame.scale.set(0.54, 0.62, 0.54);
  innerFlame.position.y = 0.02;
  flameGroup.add(innerFlame);

  // Soft glowing halo sprite around flame
  const haloCanvas = document.createElement('canvas');
  haloCanvas.width = 128;
  haloCanvas.height = 128;
  const hctx = haloCanvas.getContext('2d')!;
  const hgrad = hctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  hgrad.addColorStop(0, 'rgba(255, 224, 130, 0.72)');
  hgrad.addColorStop(0.35, 'rgba(255, 164, 66, 0.28)');
  hgrad.addColorStop(1, 'rgba(255, 140, 40, 0)');
  hctx.fillStyle = hgrad;
  hctx.fillRect(0, 0, 128, 128);
  const haloTex = new THREE.CanvasTexture(haloCanvas);
  const haloSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: haloTex,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  haloSprite.position.y = 0.14;
  haloSprite.scale.set(0.95, 0.95, 1);
  flameGroup.add(haloSprite);

  group.add(flameGroup);

  // Rotate so candle stands upright along +Z (out of the XY table surface)
  group.rotation.x = Math.PI / 2;

  return { group, flameGroup, haloSprite, waxMat };
}

/** Creates a radiating faceted amethyst crystal cluster */
function createCrystalCluster(colorHex: string, seed: number) {
  const rand = mulberry32(seed);
  const group = new THREE.Group();

  const crystalMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(colorHex),
    metalness: 0.06,
    roughness: 0.14,
    transmission: 0.45,
    thickness: 0.8,
    ior: 1.54,
    clearcoat: 0.85,
    emissive: new THREE.Color('#BC96E6'),
    emissiveIntensity: 0.14,
  });

  const spireCount = 7;
  for (let i = 0; i < spireCount; i++) {
    const h = 0.36 + rand() * 0.58;
    const r = 0.08 + rand() * 0.085;
    const spire = new THREE.Group();

    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.88, r, h * 0.72, 6), crystalMat);
    shaft.position.y = h * 0.36;
    shaft.castShadow = true;
    spire.add(shaft);

    const tip = new THREE.Mesh(new THREE.ConeGeometry(r * 0.88, h * 0.32, 6), crystalMat);
    tip.position.y = h * 0.72 + h * 0.16;
    tip.castShadow = true;
    spire.add(tip);

    const angle = (i / spireCount) * Math.PI * 2 + rand() * 0.4;
    const spread = i === 0 ? 0 : 0.09 + rand() * 0.14;
    spire.position.set(Math.cos(angle) * spread, 0, Math.sin(angle) * spread);
    spire.rotation.z = i === 0 ? (rand() - 0.5) * 0.1 : (Math.cos(angle) * 0.35 + (rand() - 0.5) * 0.15);
    spire.rotation.x = i === 0 ? (rand() - 0.5) * 0.1 : (Math.sin(angle) * 0.35 + (rand() - 0.5) * 0.15);
    group.add(spire);
  }

  group.rotation.x = Math.PI / 2;
  return group;
}

/** Builds a hand-stacked Rider-Waite-Smith Tarot deck resting on the altar */
function createRestingTarotDeck(compactFan = false) {
  const group = new THREE.Group();
  const rand = mulberry32(31415);

  // Back texture for top of deck
  const backCanvas = document.createElement('canvas');
  backCanvas.width = 256;
  backCanvas.height = 440;
  renderTarotCardBack(backCanvas, null);
  const backTex = new THREE.CanvasTexture(backCanvas);
  backTex.colorSpace = THREE.SRGBColorSpace;

  const goldEdge = new THREE.MeshStandardMaterial({
    color: '#D8B154',
    metalness: 0.75,
    roughness: 0.32,
  });
  const topBackMat = new THREE.MeshStandardMaterial({
    map: backTex,
    roughness: 0.45,
    metalness: 0.25,
  });
  const cardGeo = new THREE.BoxGeometry(1.18, 2.02, 0.018);

  // Stack of 13 subtly misaligned cards
  for (let i = 0; i < 13; i++) {
    const mats = [goldEdge, goldEdge, goldEdge, goldEdge, topBackMat, topBackMat];
    const card = new THREE.Mesh(cardGeo, mats);
    card.position.set(
      (rand() - 0.5) * 0.05,
      (rand() - 0.5) * 0.05,
      0.012 + i * 0.02
    );
    card.rotation.z = (rand() - 0.5) * 0.09;
    card.castShadow = i === 12;
    card.receiveShadow = true;
    card.userData = { isRestingDeck: true };
    group.add(card);
  }

  // Two fanned real 1909 Rider-Waite cards peeking out beside the deck
  const loader = new THREE.TextureLoader();
  const fanUrls = ['/tarot/rws-02-high-priestess.jpg', '/tarot/rws-18-moon.jpg'];
  fanUrls.forEach((url, idx) => {
    const tex = loader.load(url);
    tex.colorSpace = THREE.SRGBColorSpace;
    const faceMat = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.55, metalness: 0.05 });
    const card = new THREE.Mesh(cardGeo, [goldEdge, goldEdge, goldEdge, goldEdge, faceMat, topBackMat]);
    if (compactFan) {
      // Fan gently outward to the left wood margin so the velvet cloth stays 100% open
      card.position.set(-0.48 - idx * 0.28, -0.22 + idx * 0.16, 0.02 + idx * 0.025);
      card.rotation.z = 0.24 + idx * 0.2;
    } else {
      card.position.set(0.68 + idx * 0.34, -0.32 + idx * 0.14, 0.02 + idx * 0.025);
      card.rotation.z = -0.28 - idx * 0.22;
    }
    card.castShadow = true;
    card.receiveShadow = true;
    group.add(card);
  });

  return group;
}

/** Builds a conical antique brass incense burner with rising smoke particles */
function createIncenseBurner(brassMat: THREE.MeshStandardMaterial) {
  const group = new THREE.Group();

  // Conical pierced-style burner (homage to Image 3!)
  const pts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.46, 0.02),
    new THREE.Vector2(0.52, 0.14),
    new THREE.Vector2(0.42, 0.24),
    new THREE.Vector2(0.28, 0.52),
    new THREE.Vector2(0.12, 0.88),
    new THREE.Vector2(0.06, 0.98),
    new THREE.Vector2(0.03, 0.98),
  ];
  const geo = new THREE.LatheGeometry(pts, 28);
  const burner = new THREE.Mesh(geo, brassMat);
  burner.castShadow = true;
  burner.receiveShadow = true;
  group.add(burner);

  // Subtle glowing ember inside tip
  const ember = new THREE.Mesh(
    new THREE.SphereGeometry(0.038, 12, 12),
    new THREE.MeshBasicMaterial({ color: '#FF9A44' })
  );
  ember.position.y = 0.97;
  group.add(ember);

  // Soft incense smoke wisp sprites rising slowly
  const smokeCanvas = document.createElement('canvas');
  smokeCanvas.width = 64;
  smokeCanvas.height = 64;
  const sctx = smokeCanvas.getContext('2d')!;
  const sg = sctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  sg.addColorStop(0, 'rgba(215, 195, 240, 0.34)');
  sg.addColorStop(0.5, 'rgba(188, 150, 230, 0.12)');
  sg.addColorStop(1, 'rgba(188, 150, 230, 0)');
  sctx.fillStyle = sg;
  sctx.fillRect(0, 0, 64, 64);
  const smokeTex = new THREE.CanvasTexture(smokeCanvas);

  const smokeSprites: { sprite: THREE.Sprite; offset: number }[] = [];
  for (let i = 0; i < 8; i++) {
    const sp = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: smokeTex,
        transparent: true,
        opacity: 0.35,
        depthWrite: false,
      })
    );
    sp.position.set(0, 1.05 + i * 0.28, 0);
    group.add(sp);
    smokeSprites.push({ sprite: sp, offset: i / 8 });
  }

  group.rotation.x = Math.PI / 2;
  return { group, smokeSprites };
}

/** Builds a translucent scrying orb on an antique brass ring pedestal */
function createScryingOrb(brassMat: THREE.MeshStandardMaterial) {
  const group = new THREE.Group();

  const standPts = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.36, 0),
    new THREE.Vector2(0.32, 0.08),
    new THREE.Vector2(0.2, 0.14),
    new THREE.Vector2(0.3, 0.26),
    new THREE.Vector2(0.24, 0.28),
  ];
  const stand = new THREE.Mesh(new THREE.LatheGeometry(standPts, 28), brassMat);
  stand.castShadow = true;
  group.add(stand);

  const orb = new THREE.Mesh(
    new THREE.SphereGeometry(0.46, 32, 32),
    new THREE.MeshPhysicalMaterial({
      color: '#D5B8F5',
      roughness: 0.08,
      metalness: 0.05,
      transmission: 0.72,
      thickness: 1.2,
      ior: 1.5,
      clearcoat: 1,
      emissive: '#BC96E6',
      emissiveIntensity: 0.12,
    })
  );
  orb.position.y = 0.62;
  orb.castShadow = true;
  group.add(orb);

  // Tiny mystic shimmer core inside orb
  const core = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 16, 16),
    new THREE.MeshBasicMaterial({
      color: '#FFD166',
      transparent: true,
      opacity: 0.22,
    })
  );
  core.position.y = 0.62;
  group.add(core);

  group.rotation.x = Math.PI / 2;
  return group;
}

export type AltarTableLayout = 'forge' | 'reading';

/**
 * Constructs the full 3D Embroidered Plum Velvet & Dark Wood Altar Table Environment.
 * - 'forge': Props frame the floating customizer card closely.
 * - 'reading': Props sit along the outer wooden margins so the entire embroidered velvet cloth is clear for laying spreads.
 */
export function createForgeAltarTable(layout: AltarTableLayout = 'forge'): ForgeTableHandle {
  const isReading = layout === 'reading';
  const group = new THREE.Group();
  // Positioned behind the floating hero card, subtly angled for natural 3D depth
  group.position.set(0, -0.05, -1.65);
  group.rotation.x = -0.14;

  // 1. Dark Distressed Wood Table Surface
  const { diffTex: woodDiff, bumpTex: woodBump } = createWoodTextures();
  const woodMat = new THREE.MeshStandardMaterial({
    map: woodDiff,
    bumpMap: woodBump,
    bumpScale: 0.045,
    roughness: 0.76,
    metalness: 0.06,
  });
  const woodMesh = new THREE.Mesh(new THREE.PlaneGeometry(26, 17), woodMat);
  woodMesh.receiveShadow = true;
  group.add(woodMesh);

  // 2. Embroidered Deep-Plum Velvet Altar Cloth resting on the wood
  const { diffTex: velvetDiff, bumpTex: velvetBump } = createVelvetClothTextures();
  const velvetMat = new THREE.MeshStandardMaterial({
    map: velvetDiff,
    bumpMap: velvetBump,
    bumpScale: 0.025,
    roughness: 0.88,
    metalness: 0.08,
  });
  const clothW = isReading ? 10.2 : 10.6;
  const clothH = isReading ? 7.0 : 7.2;
  const clothGeo = new THREE.BoxGeometry(clothW, clothH, 0.035, 24, 16, 1);
  // Subtle organic cloth drape undulation near edges
  const cPos = clothGeo.attributes.position;
  for (let i = 0; i < cPos.count; i++) {
    const x = cPos.getX(i);
    const y = cPos.getY(i);
    const z = cPos.getZ(i);
    const edgeFactor = Math.max(0, Math.hypot(x / (clothW * 0.5), y / (clothH * 0.5)) - 0.55);
    const ripple = Math.sin(x * 1.4 + y * 0.9) * 0.028 * edgeFactor;
    cPos.setZ(i, z + ripple);
  }
  clothGeo.computeVertexNormals();
  const clothMesh = new THREE.Mesh(clothGeo, velvetMat);
  clothMesh.position.z = 0.02;
  clothMesh.receiveShadow = true;
  clothMesh.castShadow = true;
  group.add(clothMesh);

  // Shared Antique Brass Material
  const brassMat = new THREE.MeshStandardMaterial({
    color: '#A9833C',
    metalness: 0.86,
    roughness: 0.3,
  });

  // 3. Flickering Pillar Candles
  const candleLeftTall = createPillarCandle({
    radius: 0.32,
    height: 1.55,
    waxColor: '#3A184A',
    brassMat,
  });
  candleLeftTall.group.position.set(isReading ? -6.1 : -4.35, isReading ? 2.3 : 2.1, 0.03);
  group.add(candleLeftTall.group);

  const candleLeftShort = createPillarCandle({
    radius: 0.38,
    height: 0.95,
    waxColor: '#E5CFA2',
    brassMat,
  });
  candleLeftShort.group.position.set(isReading ? -5.75 : -3.45, isReading ? 1.25 : 1.65, 0.03);
  group.add(candleLeftShort.group);

  const candleRightSmall = createPillarCandle({
    radius: 0.26,
    height: 0.82,
    waxColor: '#EAD7AE',
    brassMat,
  });
  candleRightSmall.group.position.set(isReading ? 5.75 : 3.85, isReading ? -2.2 : -1.65, 0.03);
  group.add(candleRightSmall.group);

  // Real flickering warm candlelight point lights attached to the candle clusters
  const leftCandleLight = new THREE.PointLight('#FFB347', 4.6, 15, 1.5);
  leftCandleLight.position.set(isReading ? -5.65 : -3.75, isReading ? 1.75 : 1.9, 1.65);
  group.add(leftCandleLight);

  const rightCandleLight = new THREE.PointLight('#FFA940', 2.8, 12, 1.6);
  rightCandleLight.position.set(isReading ? 5.65 : 3.85, isReading ? -2.1 : -1.65, 1.25);
  group.add(rightCandleLight);

  // 4. Resting Stack of 1909 Rider-Waite-Smith Tarot Cards
  const deckStack = createRestingTarotDeck(isReading);
  deckStack.position.set(isReading ? -5.95 : -4.2, isReading ? -1.75 : -1.55, 0.04);
  deckStack.rotation.z = isReading ? 0.14 : 0.22;
  group.add(deckStack);

  // 5. Faceted Amethyst & Quartz Crystal Clusters
  const amethystCluster = createCrystalCluster('#9C66D6', 501);
  amethystCluster.position.set(isReading ? -5.9 : -3.7, isReading ? 0.05 : 0.15, 0.03);
  group.add(amethystCluster);

  const quartzCluster = createCrystalCluster('#D8C7EE', 819);
  quartzCluster.position.set(isReading ? 6.0 : 4.55, isReading ? 0.1 : -0.4, 0.03);
  quartzCluster.scale.setScalar(0.82);
  group.add(quartzCluster);

  // 6. Scrying Crystal Orb on Brass Stand
  const orb = createScryingOrb(brassMat);
  orb.position.set(isReading ? 5.85 : 3.65, isReading ? 2.25 : 1.95, 0.03);
  group.add(orb);

  // 7. Antique Brass Conical Incense Burner + Rising Smoke
  const incense = createIncenseBurner(brassMat);
  incense.group.position.set(isReading ? 6.3 : 4.95, isReading ? 1.1 : 1.35, 0.02);
  group.add(incense.group);

  // 8. Carved Elder Futhark Rune Stones
  const runeGlyphs = ['ᚠ', 'ᚢ', 'ᚦ', 'ᚨ', 'ᚱ', 'ᛉ', 'ᛟ'];
  const runePositions: [number, number, number, boolean][] = isReading
    ? [
        [5.65, -0.7, 0.18, false],
        [6.22, -0.5, -0.24, true],
        [5.68, -1.35, 0.35, false],
        [6.28, -1.25, -0.15, true],
        [5.62, 0.85, -0.32, true],
        [6.35, -1.9, 0.22, false],
        [-5.65, -0.65, 0.42, true],
      ]
    : [
        [3.15, -0.55, 0.18, false],
        [3.72, -0.25, -0.24, true],
        [3.38, -1.18, 0.35, false],
        [4.42, -1.15, -0.15, true],
        [2.85, 1.35, -0.32, true],
        [3.42, 0.95, 0.22, false],
        [-2.95, -2.15, 0.42, true],
      ];
  const runeGeo = new THREE.BoxGeometry(0.42, 0.54, 0.12);
  const stoneSideDark = new THREE.MeshStandardMaterial({ color: '#1B0E24', roughness: 0.72 });
  const stoneSideLight = new THREE.MeshStandardMaterial({ color: '#B7A7C6', roughness: 0.65 });

  runePositions.forEach(([rx, ry, rotZ, isDark], idx) => {
    const tex = createRuneStoneTexture(runeGlyphs[idx % runeGlyphs.length], isDark);
    const faceMat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: isDark ? 0.52 : 0.62,
      metalness: isDark ? 0.22 : 0.06,
    });
    const side = isDark ? stoneSideDark : stoneSideLight;
    const stone = new THREE.Mesh(runeGeo, [side, side, side, side, faceMat, side]);
    stone.position.set(rx, ry, 0.09);
    stone.rotation.z = rotZ;
    stone.castShadow = true;
    stone.receiveShadow = true;
    group.add(stone);
  });

  // Live animation updater (flickering candle flames, pulsing warm light, drifting incense smoke)
  const baseClothTint = new THREE.Color('#ffffff');
  const tmpTint = new THREE.Color();

  const update = (time: number, stockColor: THREE.Color) => {
    // Organic candle flame flicker
    const f1 = Math.sin(time * 9.5) * 0.06 + Math.sin(time * 16.3) * 0.04;
    const f2 = Math.cos(time * 8.2 + 1.4) * 0.07 + Math.sin(time * 14.1) * 0.03;
    const f3 = Math.sin(time * 10.7 + 2.8) * 0.06 + Math.cos(time * 15.2) * 0.035;

    candleLeftTall.flameGroup.scale.set(1 + f1 * 0.7, 1 + f1 * 1.4, 1 + f1 * 0.7);
    candleLeftTall.flameGroup.rotation.z = Math.sin(time * 4.2) * 0.08;
    candleLeftTall.haloSprite.scale.setScalar(0.95 + f1 * 1.1);

    candleLeftShort.flameGroup.scale.set(1 + f2 * 0.7, 1 + f2 * 1.5, 1 + f2 * 0.7);
    candleLeftShort.flameGroup.rotation.z = Math.cos(time * 3.8) * 0.09;
    candleLeftShort.haloSprite.scale.setScalar(0.98 + f2 * 1.2);

    candleRightSmall.flameGroup.scale.set(1 + f3 * 0.7, 1 + f3 * 1.3, 1 + f3 * 0.7);
    candleRightSmall.flameGroup.rotation.z = Math.sin(time * 4.6 + 1) * 0.08;
    candleRightSmall.haloSprite.scale.setScalar(0.84 + f3 * 1.0);

    // Warm candlelight intensity breathing
    leftCandleLight.intensity = 4.6 + f1 * 6.5 + f2 * 4.5;
    rightCandleLight.intensity = 2.8 + f3 * 4.2;

    // Gentle incense smoke wisp rise & fade
    incense.smokeSprites.forEach(({ sprite, offset }) => {
      const cycle = (time * 0.16 + offset) % 1;
      sprite.position.y = 1.02 + cycle * 2.1;
      sprite.position.x = Math.sin(time * 1.1 + offset * 8) * 0.18 * cycle;
      sprite.position.z = Math.cos(time * 0.9 + offset * 6) * 0.12 * cycle;
      const scale = 0.22 + cycle * 0.85;
      sprite.scale.set(scale, scale, 1);
      const opacity = Math.sin(cycle * Math.PI) * 0.32;
      (sprite.material as THREE.SpriteMaterial).opacity = opacity;
    });

    // Subtle tonal harmony on velvet cloth based on chosen card stock (keeps plum dominant!)
    tmpTint.copy(baseClothTint).lerp(stockColor, 0.12);
    velvetMat.color.lerp(tmpTint, 0.04);
  };

  const dispose = () => {
    group.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          if (m && 'map' in m && m.map instanceof THREE.Texture) m.map.dispose();
          if (m && 'bumpMap' in m && m.bumpMap instanceof THREE.Texture) m.bumpMap.dispose();
          m?.dispose();
        });
      } else if (obj instanceof THREE.Sprite) {
        obj.material.map?.dispose();
        obj.material.dispose();
      }
    });
  };

  return { group, update, dispose };
}
