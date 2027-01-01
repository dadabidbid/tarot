import * as THREE from 'three';
import { TarotCardDesign } from '../data/arcanaData';
import { renderTarotCard, renderTarotCardBack } from './tarotArtRenderer';

// Classic Rider-Waite-Smith Tarot proportion (~1 : 1.72)
export const CARD_WIDTH = 1.98;
export const CARD_HEIGHT = 3.4;
export const CARD_DEPTH = 0.034;

export interface TarotCard3DHandle {
  group: THREE.Group;
  mesh: THREE.Mesh;
  geometry: THREE.BoxGeometry;
  basePositions: Float32Array;
  frontCanvas?: HTMLCanvasElement;
  frontFoilCanvas?: HTMLCanvasElement;
  frontTexture: THREE.Texture;
  frontFoilTexture?: THREE.CanvasTexture;
  frontMaterial: THREE.MeshPhysicalMaterial;
  updateDesign: (design: TarotCardDesign) => void;
  applyWave: (time: number, amplitude: number, phaseOffset?: number) => void;
  dispose: () => void;
}

// Shared Tarot Card Back textures so we don't re-render the back 24 times
let sharedBackDiffuse: THREE.CanvasTexture | null = null;
let sharedBackFoil: THREE.CanvasTexture | null = null;
const sharedTextureLoader = new THREE.TextureLoader();

function getSharedBackTextures() {
  if (!sharedBackDiffuse || !sharedBackFoil) {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 880;
    const f = document.createElement('canvas');
    f.width = 512;
    f.height = 880;
    renderTarotCardBack(c, f);

    sharedBackDiffuse = new THREE.CanvasTexture(c);
    sharedBackDiffuse.colorSpace = THREE.SRGBColorSpace;
    sharedBackDiffuse.anisotropy = 8;

    sharedBackFoil = new THREE.CanvasTexture(f);
    sharedBackFoil.anisotropy = 4;
  }
  return { diffuse: sharedBackDiffuse, foil: sharedBackFoil };
}

/** Creates an elliptical soft shadow plane texture for the gallery floor */
export function createSoftShadowTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(128, 128, 8, 128, 128, 120);
  grad.addColorStop(0, 'rgba(7, 1, 12, 0.72)');
  grad.addColorStop(0.5, 'rgba(12, 3, 20, 0.34)');
  grad.addColorStop(1, 'rgba(12, 3, 20, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);
  return new THREE.CanvasTexture(canvas);
}

function makeWaveApplier(geometry: THREE.BoxGeometry, basePositions: Float32Array) {
  return (time: number, amplitude: number, phaseOffset = 0) => {
    const pos = geometry.attributes.position;
    const arr = pos.array as Float32Array;
    if (amplitude <= 0.0001) {
      for (let i = 0; i < arr.length; i++) {
        arr[i] = basePositions[i];
      }
      pos.needsUpdate = true;
      geometry.computeVertexNormals();
      return;
    }

    for (let i = 0; i < pos.count; i++) {
      const idx = i * 3;
      const bx = basePositions[idx];
      const by = basePositions[idx + 1];
      const bz = basePositions[idx + 2];

      const wave1 =
        Math.sin(bx * 1.45 + time * 1.35 + phaseOffset) *
        Math.cos(by * 0.85 + time * 0.9 + phaseOffset);
      const wave2 = Math.sin((bx + by) * 0.9 - time * 1.05 + phaseOffset) * 0.45;
      arr[idx] = bx;
      arr[idx + 1] = by;
      arr[idx + 2] = bz + (wave1 + wave2) * amplitude;
    }
    pos.needsUpdate = true;
    geometry.computeVertexNormals();
  };
}

/**
 * Builds an authentic 1909 Rider-Waite-Smith 3D Tarot Card for the Virtual Gallery
 * using real high-res plate scans paired with 24k gilded edges & satin collector finish.
 */
export function createImageTarotCard3D(imageUrl: string): TarotCard3DHandle {
  const frontTexture = sharedTextureLoader.load(imageUrl);
  frontTexture.colorSpace = THREE.SRGBColorSpace;
  frontTexture.anisotropy = 8;
  frontTexture.minFilter = THREE.LinearMipmapLinearFilter;
  frontTexture.magFilter = THREE.LinearFilter;

  const backTextures = getSharedBackTextures();

  const edgeMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#FFD166'),
    metalness: 0.92,
    roughness: 0.22,
    clearcoat: 0.65,
  });

  // Collector satin-linen vintage paper finish that lets the real Pamela Colman Smith ink art shine
  const frontMaterial = new THREE.MeshPhysicalMaterial({
    map: frontTexture,
    metalness: 0.08,
    roughness: 0.46,
    clearcoat: 0.28,
    clearcoatRoughness: 0.3,
    iridescence: 0.14,
    iridescenceIOR: 1.3,
  });

  const backMaterial = new THREE.MeshPhysicalMaterial({
    map: backTextures.diffuse,
    metalnessMap: backTextures.foil,
    metalness: 0.88,
    roughness: 0.32,
    clearcoat: 0.35,
    emissive: new THREE.Color('#FFD166'),
    emissiveMap: backTextures.foil,
    emissiveIntensity: 0.12,
  });

  const geometry = new THREE.BoxGeometry(CARD_WIDTH, CARD_HEIGHT, CARD_DEPTH, 18, 28, 1);
  const basePositions = new Float32Array(geometry.attributes.position.array);

  const materials = [edgeMat, edgeMat, edgeMat, edgeMat, frontMaterial, backMaterial];
  const mesh = new THREE.Mesh(geometry, materials);
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  const group = new THREE.Group();
  group.add(mesh);

  const applyWave = makeWaveApplier(geometry, basePositions);

  const dispose = () => {
    geometry.dispose();
    frontTexture.dispose();
    frontMaterial.dispose();
    backMaterial.dispose();
    edgeMat.dispose();
  };

  return {
    group,
    mesh,
    geometry,
    basePositions,
    frontTexture,
    frontMaterial,
    updateDesign: () => {
      // Static archival Rider-Waite plate
    },
    applyWave,
    dispose,
  };
}

/**
 * Builds our original procedural gold-foil 3D Tarot Card for the interactive Card Forge.
 */
export function createTarotCard3D(
  design: TarotCardDesign,
  resolution: 'gallery' | 'forge' = 'forge'
): TarotCard3DHandle {
  const texW = resolution === 'forge' ? 768 : 512;
  const texH = resolution === 'forge' ? 1318 : 880;

  const frontCanvas = document.createElement('canvas');
  frontCanvas.width = texW;
  frontCanvas.height = texH;

  const frontFoilCanvas = document.createElement('canvas');
  frontFoilCanvas.width = texW;
  frontFoilCanvas.height = texH;

  renderTarotCard(design, frontCanvas, frontFoilCanvas);

  const frontTexture = new THREE.CanvasTexture(frontCanvas);
  frontTexture.colorSpace = THREE.SRGBColorSpace;
  frontTexture.anisotropy = 8;

  const frontFoilTexture = new THREE.CanvasTexture(frontFoilCanvas);
  frontFoilTexture.anisotropy = 4;

  const backTextures = getSharedBackTextures();

  const edgeMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color('#FFD166'),
    metalness: 0.92,
    roughness: 0.22,
    clearcoat: 0.6,
  });

  const frontMaterial = new THREE.MeshPhysicalMaterial({
    map: frontTexture,
    metalnessMap: frontFoilTexture,
    metalness: 0.88,
    roughness: 0.36,
    clearcoat: 0.32,
    clearcoatRoughness: 0.24,
    iridescence: design.holoIntensity * 0.55,
    iridescenceIOR: 1.4,
    emissive: new THREE.Color('#FFD166'),
    emissiveMap: frontFoilTexture,
    emissiveIntensity: 0.14,
  });

  const backMaterial = new THREE.MeshPhysicalMaterial({
    map: backTextures.diffuse,
    metalnessMap: backTextures.foil,
    metalness: 0.88,
    roughness: 0.32,
    clearcoat: 0.35,
    emissive: new THREE.Color('#FFD166'),
    emissiveMap: backTextures.foil,
    emissiveIntensity: 0.12,
  });

  const geometry = new THREE.BoxGeometry(CARD_WIDTH, CARD_HEIGHT, CARD_DEPTH, 18, 28, 1);
  const basePositions = new Float32Array(geometry.attributes.position.array);

  const materials = [edgeMat, edgeMat, edgeMat, edgeMat, frontMaterial, backMaterial];
  const mesh = new THREE.Mesh(geometry, materials);
  mesh.castShadow = true;
  mesh.receiveShadow = true;

  const group = new THREE.Group();
  group.add(mesh);

  const updateDesign = (nextDesign: TarotCardDesign) => {
    renderTarotCard(nextDesign, frontCanvas, frontFoilCanvas);
    frontTexture.needsUpdate = true;
    frontFoilTexture.needsUpdate = true;
    frontMaterial.iridescence = nextDesign.holoIntensity * 0.55;
  };

  const applyWave = makeWaveApplier(geometry, basePositions);

  const dispose = () => {
    geometry.dispose();
    frontTexture.dispose();
    frontFoilTexture.dispose();
    frontMaterial.dispose();
    backMaterial.dispose();
    edgeMat.dispose();
  };

  return {
    group,
    mesh,
    geometry,
    basePositions,
    frontCanvas,
    frontFoilCanvas,
    frontTexture,
    frontFoilTexture,
    frontMaterial,
    updateDesign,
    applyWave,
    dispose,
  };
}
