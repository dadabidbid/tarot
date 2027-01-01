import {
  BorderId,
  PatternId,
  PlacedSigil,
  PrintId,
  SIGIL_CATALOG,
  SigilId,
  TarotCardDesign,
} from '../data/arcanaData';

// Deterministic pseudo-random generator for consistent stipple engraving grain
function mulberry32(seed: number) {
  return function () {
    let t = (seed += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return { r: 33, g: 11, b: 44 };
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

function isLightColor(hex: string): boolean {
  const { r, g, b } = hexToRgb(hex);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.62;
}

function rgba(hex: string, alpha: number): string {
  const { r, g, b } = hexToRgb(hex);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

/** Draws a single bespoke vector-engraved tarot sigil centered at (0,0) inside radius R */
export function drawSigilArtwork(
  ctx: CanvasRenderingContext2D,
  sigilId: SigilId,
  R: number,
  color: string,
  accentDark: string = '#210B2C'
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const lw = Math.max(2, R * 0.028);
  ctx.lineWidth = lw;

  switch (sigilId) {
    case 'all_seeing_eye': {
      // Radiant eyebrow rays
      const rayCount = 18;
      for (let i = 0; i < rayCount; i++) {
        const a = (i / rayCount) * Math.PI * 2;
        const inner = R * 0.62;
        const outer = i % 2 === 0 ? R * 0.96 : R * 0.78;
        ctx.beginPath();
        ctx.moveTo(Math.cos(a) * inner, Math.sin(a) * inner * 0.68);
        ctx.lineTo(Math.cos(a) * outer, Math.sin(a) * outer * 0.76);
        ctx.lineWidth = i % 2 === 0 ? lw * 0.95 : lw * 0.55;
        ctx.stroke();
      }
      // Outer almond eye shape
      ctx.beginPath();
      ctx.moveTo(-R * 0.85, 0);
      ctx.quadraticCurveTo(0, -R * 0.62, R * 0.85, 0);
      ctx.quadraticCurveTo(0, R * 0.62, -R * 0.85, 0);
      ctx.closePath();
      ctx.fillStyle = accentDark;
      ctx.fill();
      ctx.lineWidth = lw * 1.3;
      ctx.stroke();

      // Inner eyelid crease
      ctx.beginPath();
      ctx.moveTo(-R * 0.7, 0);
      ctx.quadraticCurveTo(0, -R * 0.44, R * 0.7, 0);
      ctx.quadraticCurveTo(0, R * 0.44, -R * 0.7, 0);
      ctx.lineWidth = lw * 0.7;
      ctx.stroke();

      // Iris concentric hypnotic rings
      ctx.beginPath();
      ctx.arc(0, 0, R * 0.32, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();

      ctx.beginPath();
      ctx.arc(0, 0, R * 0.23, 0, Math.PI * 2);
      ctx.strokeStyle = accentDark;
      ctx.lineWidth = lw * 0.9;
      ctx.stroke();

      // Pupil diamond star
      ctx.beginPath();
      ctx.arc(0, 0, R * 0.14, 0, Math.PI * 2);
      ctx.fillStyle = accentDark;
      ctx.fill();

      // Highlight sparkle
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(-R * 0.06, -R * 0.06, R * 0.055, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'reaching_hand': {
      // Surrealist stylized reaching hand emerging from an oval portal (homage to ref 1)
      ctx.save();
      // Portal ellipse at wrist base
      ctx.beginPath();
      ctx.ellipse(-R * 0.66, R * 0.05, R * 0.16, R * 0.38, 0.1, 0, Math.PI * 2);
      ctx.fillStyle = accentDark;
      ctx.fill();
      ctx.lineWidth = lw * 1.1;
      ctx.stroke();

      // Wrist & palm silhouette
      ctx.beginPath();
      ctx.moveTo(-R * 0.65, -R * 0.14);
      ctx.quadraticCurveTo(-R * 0.2, -R * 0.22, R * 0.12, -R * 0.18);
      // Index finger pointing gracefully
      ctx.lineTo(R * 0.78, -R * 0.12);
      ctx.quadraticCurveTo(R * 0.88, -R * 0.07, R * 0.78, -R * 0.01);
      ctx.lineTo(R * 0.22, -R * 0.01);
      // Middle finger slightly curled
      ctx.lineTo(R * 0.56, R * 0.08);
      ctx.quadraticCurveTo(R * 0.63, R * 0.13, R * 0.53, R * 0.18);
      ctx.lineTo(R * 0.16, R * 0.12);
      // Ring finger
      ctx.lineTo(R * 0.42, R * 0.24);
      ctx.quadraticCurveTo(R * 0.47, R * 0.29, R * 0.38, R * 0.32);
      ctx.lineTo(R * 0.06, R * 0.22);
      // Little finger & lower palm
      ctx.lineTo(R * 0.24, R * 0.34);
      ctx.quadraticCurveTo(R * 0.27, R * 0.39, R * 0.18, R * 0.41);
      ctx.quadraticCurveTo(-R * 0.18, R * 0.34, -R * 0.65, R * 0.22);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
      ctx.lineWidth = lw;
      ctx.stroke();

      // Thumb curving gently above
      ctx.beginPath();
      ctx.moveTo(-R * 0.18, -R * 0.18);
      ctx.quadraticCurveTo(R * 0.08, -R * 0.42, R * 0.34, -R * 0.34);
      ctx.quadraticCurveTo(R * 0.42, -R * 0.28, R * 0.26, -R * 0.22);
      ctx.quadraticCurveTo(R * 0.06, -R * 0.22, -R * 0.04, -R * 0.14);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.stroke();

      // Engraved shading hatches on palm
      ctx.strokeStyle = accentDark;
      ctx.lineWidth = lw * 0.65;
      for (let i = 0; i < 6; i++) {
        const x = -R * 0.48 + i * R * 0.11;
        ctx.beginPath();
        ctx.moveTo(x, -R * 0.04);
        ctx.lineTo(x + R * 0.08, R * 0.16);
        ctx.stroke();
      }
      // Small mystical spark at fingertip
      ctx.fillStyle = color;
      ctx.strokeStyle = color;
      ctx.lineWidth = lw * 0.8;
      const sx = R * 0.92;
      const sy = -R * 0.07;
      for (let i = 0; i < 4; i++) {
        const a = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(sx - Math.cos(a) * R * 0.08, sy - Math.sin(a) * R * 0.08);
        ctx.lineTo(sx + Math.cos(a) * R * 0.08, sy + Math.sin(a) * R * 0.08);
        ctx.stroke();
      }
      ctx.restore();
      break;
    }

    case 'hypnotic_sphere': {
      // Op-art off-center concentric hypnotic sphere (homage to ref 1!)
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, R * 0.88, 0, Math.PI * 2);
      ctx.fillStyle = accentDark;
      ctx.fill();
      ctx.clip();

      const rings = 15;
      for (let i = rings; i >= 1; i--) {
        const t = i / rings;
        const rad = R * 0.92 * t;
        const offsetX = -R * 0.36 * (1 - t);
        ctx.beginPath();
        ctx.arc(offsetX, 0, rad, 0, Math.PI * 2);
        ctx.fillStyle = i % 2 === 0 ? color : accentDark;
        ctx.fill();
      }
      ctx.restore();

      // Crisp outer rim
      ctx.beginPath();
      ctx.arc(0, 0, R * 0.88, 0, Math.PI * 2);
      ctx.lineWidth = lw * 1.1;
      ctx.stroke();
      break;
    }

    case 'luna_moth': {
      // Symmetrical celestial luna moth
      const drawHalf = (dir: 1 | -1) => {
        ctx.save();
        ctx.scale(dir, 1);
        // Upper wing
        ctx.beginPath();
        ctx.moveTo(0, -R * 0.14);
        ctx.bezierCurveTo(R * 0.35, -R * 0.72, R * 0.95, -R * 0.62, R * 0.86, -R * 0.08);
        ctx.bezierCurveTo(R * 0.78, R * 0.18, R * 0.35, R * 0.14, 0, R * 0.06);
        ctx.closePath();
        ctx.fillStyle = accentDark;
        ctx.fill();
        ctx.lineWidth = lw * 1.15;
        ctx.stroke();

        // Lower wing with graceful swallowtail
        ctx.beginPath();
        ctx.moveTo(0, R * 0.06);
        ctx.bezierCurveTo(R * 0.48, R * 0.1, R * 0.66, R * 0.36, R * 0.44, R * 0.56);
        ctx.quadraticCurveTo(R * 0.34, R * 0.78, R * 0.42, R * 0.92);
        ctx.quadraticCurveTo(R * 0.24, R * 0.78, R * 0.18, R * 0.48);
        ctx.quadraticCurveTo(R * 0.08, R * 0.38, 0, R * 0.32);
        ctx.closePath();
        ctx.fillStyle = accentDark;
        ctx.fill();
        ctx.stroke();

        // Wing crescent ocellus (eyespot)
        ctx.beginPath();
        ctx.arc(R * 0.46, -R * 0.22, R * 0.14, 0, Math.PI * 2);
        ctx.strokeStyle = color;
        ctx.lineWidth = lw * 0.9;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(R * 0.46, -R * 0.22, R * 0.06, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();

        // Wing veins
        ctx.lineWidth = lw * 0.6;
        ctx.beginPath();
        ctx.moveTo(R * 0.06, -R * 0.08);
        ctx.lineTo(R * 0.72, -R * 0.36);
        ctx.moveTo(R * 0.06, -R * 0.02);
        ctx.lineTo(R * 0.74, -R * 0.08);
        ctx.moveTo(R * 0.06, R * 0.14);
        ctx.lineTo(R * 0.38, R * 0.44);
        ctx.stroke();

        // Feathered antenna
        ctx.lineWidth = lw * 0.85;
        ctx.beginPath();
        ctx.moveTo(R * 0.04, -R * 0.32);
        ctx.quadraticCurveTo(R * 0.16, -R * 0.62, R * 0.3, -R * 0.66);
        ctx.stroke();
        ctx.restore();
      };
      drawHalf(1);
      drawHalf(-1);

      // Thorax & abdomen
      ctx.beginPath();
      ctx.ellipse(0, R * 0.04, R * 0.09, R * 0.36, 0, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      // Tiny crescent on thorax
      ctx.beginPath();
      ctx.arc(0, -R * 0.08, R * 0.05, 0.2, Math.PI - 0.2);
      ctx.strokeStyle = accentDark;
      ctx.lineWidth = lw * 0.7;
      ctx.stroke();
      break;
    }

    case 'coiled_serpent': {
      // Alchemical S-curve serpent around a vertical gilded sword/axis
      // Vertical celestial dagger/axis
      ctx.beginPath();
      ctx.moveTo(0, -R * 0.88);
      ctx.lineTo(0, R * 0.88);
      ctx.lineWidth = lw * 1.1;
      ctx.stroke();

      // Crossbar near top
      ctx.beginPath();
      ctx.moveTo(-R * 0.26, -R * 0.56);
      ctx.lineTo(R * 0.26, -R * 0.56);
      ctx.stroke();

      // Serpent sinuous body
      ctx.beginPath();
      ctx.moveTo(0, -R * 0.74);
      ctx.bezierCurveTo(-R * 0.64, -R * 0.58, -R * 0.62, -R * 0.16, 0, -R * 0.06);
      ctx.bezierCurveTo(R * 0.64, R * 0.06, R * 0.62, R * 0.44, 0, R * 0.56);
      ctx.bezierCurveTo(-R * 0.42, R * 0.64, -R * 0.34, R * 0.82, R * 0.1, R * 0.86);
      ctx.lineWidth = lw * 4.2;
      ctx.strokeStyle = color;
      ctx.stroke();

      // Inner dark spine detail
      ctx.lineWidth = lw * 1.5;
      ctx.strokeStyle = accentDark;
      ctx.setLineDash([lw * 1.8, lw * 2.2]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Serpent head diamond at top
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, -R * 0.94);
      ctx.lineTo(R * 0.14, -R * 0.74);
      ctx.lineTo(0, -R * 0.62);
      ctx.lineTo(-R * 0.14, -R * 0.74);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = accentDark;
      ctx.beginPath();
      ctx.arc(-R * 0.05, -R * 0.76, R * 0.025, 0, Math.PI * 2);
      ctx.arc(R * 0.05, -R * 0.76, R * 0.025, 0, Math.PI * 2);
      ctx.fill();
      break;
    }

    case 'radiant_sun': {
      // Classic Tarot Sun with alternating flame & straight needle rays
      const rays = 16;
      for (let i = 0; i < rays; i++) {
        const a = (i / rays) * Math.PI * 2;
        ctx.save();
        ctx.rotate(a);
        if (i % 2 === 0) {
          // Sharp triangular ray
          ctx.beginPath();
          ctx.moveTo(R * 0.42, -R * 0.075);
          ctx.lineTo(R * 0.96, 0);
          ctx.lineTo(R * 0.42, R * 0.075);
          ctx.closePath();
          ctx.fillStyle = color;
          ctx.fill();
        } else {
          // Wavy flame ray
          ctx.beginPath();
          ctx.moveTo(R * 0.42, 0);
          ctx.quadraticCurveTo(R * 0.62, -R * 0.1, R * 0.84, 0);
          ctx.lineWidth = lw * 1.1;
          ctx.stroke();
        }
        ctx.restore();
      }
      // Sun disc
      ctx.beginPath();
      ctx.arc(0, 0, R * 0.42, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 0, R * 0.34, 0, Math.PI * 2);
      ctx.strokeStyle = accentDark;
      ctx.lineWidth = lw * 0.9;
      ctx.stroke();
      // Minimal celestial face
      ctx.fillStyle = accentDark;
      ctx.beginPath();
      ctx.arc(-R * 0.11, -R * 0.05, R * 0.035, 0, Math.PI * 2);
      ctx.arc(R * 0.11, -R * 0.05, R * 0.035, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, R * 0.04, R * 0.1, 0.25, Math.PI - 0.25);
      ctx.stroke();
      break;
    }

    case 'crescent_moon': {
      // Sculpted crescent moon with hanging star pendant
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, R * 0.78, 0.48, Math.PI * 2 - 0.48, false);
      ctx.arc(R * 0.3, 0, R * 0.64, Math.PI * 2 - 0.72, 0.72, true);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
      ctx.lineWidth = lw;
      ctx.stroke();

      // Hanging star inside crescent curve
      ctx.beginPath();
      ctx.moveTo(R * 0.28, -R * 0.44);
      ctx.lineTo(R * 0.28, -R * 0.12);
      ctx.lineWidth = lw * 0.7;
      ctx.stroke();

      const drawStar = (cx: number, cy: number, r: number) => {
        ctx.beginPath();
        for (let i = 0; i < 8; i++) {
          const rad = i % 2 === 0 ? r : r * 0.32;
          const a = (i * Math.PI) / 4;
          if (i === 0) ctx.moveTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
          else ctx.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad);
        }
        ctx.closePath();
        ctx.fillStyle = color;
        ctx.fill();
      };
      drawStar(R * 0.28, R * 0.02, R * 0.22);
      drawStar(R * 0.56, -R * 0.24, R * 0.1);
      drawStar(R * 0.52, R * 0.32, R * 0.08);
      ctx.restore();
      break;
    }

    case 'sacred_chalice': {
      // Ornate tarot chalice with floating crescent & rays
      // Floating halo above cup
      ctx.beginPath();
      ctx.arc(0, -R * 0.58, R * 0.22, 0, Math.PI * 2);
      ctx.lineWidth = lw * 0.85;
      ctx.setLineDash([lw * 2, lw * 2]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Cup bowl
      ctx.beginPath();
      ctx.moveTo(-R * 0.52, -R * 0.34);
      ctx.lineTo(R * 0.52, -R * 0.34);
      ctx.bezierCurveTo(R * 0.48, R * 0.18, R * 0.16, R * 0.24, R * 0.09, R * 0.3);
      ctx.lineTo(R * 0.12, R * 0.66);
      ctx.quadraticCurveTo(R * 0.36, R * 0.7, R * 0.42, R * 0.82);
      ctx.lineTo(-R * 0.42, R * 0.82);
      ctx.quadraticCurveTo(-R * 0.36, R * 0.7, -R * 0.12, R * 0.66);
      ctx.lineTo(-R * 0.09, R * 0.3);
      ctx.bezierCurveTo(-R * 0.16, R * 0.24, -R * 0.48, R * 0.18, -R * 0.52, -R * 0.34);
      ctx.closePath();
      ctx.fillStyle = accentDark;
      ctx.fill();
      ctx.lineWidth = lw * 1.25;
      ctx.stroke();

      // Stem ring & decorative bowl band
      ctx.beginPath();
      ctx.moveTo(-R * 0.46, -R * 0.16);
      ctx.lineTo(R * 0.46, -R * 0.16);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, R * 0.46, R * 0.16, R * 0.07, 0, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();

      // Rising starlight drop
      ctx.beginPath();
      ctx.moveTo(0, -R * 0.72);
      ctx.quadraticCurveTo(R * 0.12, -R * 0.56, 0, -R * 0.46);
      ctx.quadraticCurveTo(-R * 0.12, -R * 0.56, 0, -R * 0.72);
      ctx.fill();
      break;
    }

    case 'cosmic_hourglass': {
      // Architectural celestial hourglass
      // Top & bottom plates
      ctx.lineWidth = lw * 1.4;
      ctx.beginPath();
      ctx.moveTo(-R * 0.56, -R * 0.8);
      ctx.lineTo(R * 0.56, -R * 0.8);
      ctx.moveTo(-R * 0.56, R * 0.8);
      ctx.lineTo(R * 0.56, R * 0.8);
      ctx.stroke();

      // Side columns
      ctx.lineWidth = lw * 0.9;
      ctx.beginPath();
      ctx.moveTo(-R * 0.46, -R * 0.8);
      ctx.lineTo(-R * 0.46, R * 0.8);
      ctx.moveTo(R * 0.46, -R * 0.8);
      ctx.lineTo(R * 0.46, R * 0.8);
      ctx.stroke();

      // Glass bulbs
      ctx.beginPath();
      ctx.moveTo(-R * 0.36, -R * 0.76);
      ctx.bezierCurveTo(-R * 0.36, -R * 0.18, -R * 0.04, -R * 0.08, -R * 0.04, 0);
      ctx.bezierCurveTo(-R * 0.04, R * 0.08, -R * 0.36, R * 0.18, -R * 0.36, R * 0.76);
      ctx.lineTo(R * 0.36, R * 0.76);
      ctx.bezierCurveTo(R * 0.36, R * 0.18, R * 0.04, R * 0.08, R * 0.04, 0);
      ctx.bezierCurveTo(R * 0.04, -R * 0.08, R * 0.36, -R * 0.18, R * 0.36, -R * 0.76);
      ctx.closePath();
      ctx.fillStyle = accentDark;
      ctx.fill();
      ctx.lineWidth = lw * 1.1;
      ctx.stroke();

      // Falling golden sand pyramid + upper sand
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(-R * 0.24, -R * 0.42);
      ctx.lineTo(R * 0.24, -R * 0.42);
      ctx.lineTo(0, -R * 0.08);
      ctx.closePath();
      ctx.fill();

      ctx.beginPath();
      ctx.moveTo(0, R * 0.36);
      ctx.lineTo(R * 0.3, R * 0.73);
      ctx.lineTo(-R * 0.3, R * 0.73);
      ctx.closePath();
      ctx.fill();

      // Stream of sand
      ctx.beginPath();
      ctx.moveTo(0, -R * 0.04);
      ctx.lineTo(0, R * 0.45);
      ctx.lineWidth = lw * 0.7;
      ctx.setLineDash([lw, lw * 1.5]);
      ctx.stroke();
      ctx.setLineDash([]);

      // Orbiting halo ring around center
      ctx.beginPath();
      ctx.ellipse(0, 0, R * 0.74, R * 0.2, -0.22, 0, Math.PI * 2);
      ctx.lineWidth = lw * 0.85;
      ctx.stroke();
      break;
    }

    case 'astral_raven': {
      // Stylized nocturnal raven in flight carrying a golden star
      ctx.beginPath();
      // Left sweeping wing
      ctx.moveTo(-R * 0.08, -R * 0.06);
      ctx.bezierCurveTo(-R * 0.38, -R * 0.76, -R * 0.94, -R * 0.56, -R * 0.82, -R * 0.06);
      ctx.bezierCurveTo(-R * 0.62, -R * 0.14, -R * 0.34, 0, -R * 0.16, R * 0.14);
      // Tail feathers
      ctx.lineTo(-R * 0.46, R * 0.68);
      ctx.lineTo(-R * 0.18, R * 0.56);
      ctx.lineTo(-R * 0.04, R * 0.74);
      ctx.lineTo(R * 0.08, R * 0.32);
      // Right sweeping wing
      ctx.bezierCurveTo(R * 0.38, R * 0.32, R * 0.88, R * 0.14, R * 0.88, -R * 0.34);
      ctx.bezierCurveTo(R * 0.58, -R * 0.48, R * 0.28, -R * 0.28, R * 0.14, -R * 0.18);
      // Head & sharp beak
      ctx.quadraticCurveTo(R * 0.2, -R * 0.44, R * 0.42, -R * 0.46);
      ctx.lineTo(R * 0.18, -R * 0.32);
      ctx.quadraticCurveTo(R * 0.04, -R * 0.42, -R * 0.08, -R * 0.06);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
      ctx.lineWidth = lw;
      ctx.stroke();

      // Feather linework
      ctx.strokeStyle = accentDark;
      ctx.lineWidth = lw * 0.75;
      ctx.beginPath();
      ctx.moveTo(-R * 0.2, -R * 0.14);
      ctx.lineTo(-R * 0.68, -R * 0.36);
      ctx.moveTo(R * 0.16, -R * 0.06);
      ctx.lineTo(R * 0.7, -R * 0.2);
      ctx.stroke();

      // Glowing eye
      ctx.fillStyle = accentDark;
      ctx.beginPath();
      ctx.arc(R * 0.14, -R * 0.34, R * 0.04, 0, Math.PI * 2);
      ctx.fill();

      // Celestial ring behind raven
      ctx.strokeStyle = color;
      ctx.lineWidth = lw * 0.75;
      ctx.beginPath();
      ctx.arc(0, 0, R * 0.62, 0.3, Math.PI * 1.1);
      ctx.stroke();
      break;
    }

    case 'botanical_rose': {
      // Engraved tarot rose with geometric stem & leaves
      // Stem
      ctx.beginPath();
      ctx.moveTo(0, R * 0.12);
      ctx.quadraticCurveTo(-R * 0.06, R * 0.52, 0, R * 0.9);
      ctx.lineWidth = lw * 1.2;
      ctx.stroke();

      // Leaves
      const drawLeaf = (dir: 1 | -1, y: number) => {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.quadraticCurveTo(dir * R * 0.34, y - R * 0.18, dir * R * 0.44, y - R * 0.02);
        ctx.quadraticCurveTo(dir * R * 0.26, y + R * 0.16, 0, y);
        ctx.fillStyle = accentDark;
        ctx.fill();
        ctx.lineWidth = lw;
        ctx.stroke();
      };
      drawLeaf(-1, R * 0.46);
      drawLeaf(1, R * 0.62);

      // Rose outer petals
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
        ctx.save();
        ctx.translate(0, -R * 0.18);
        ctx.rotate(a);
        ctx.beginPath();
        ctx.ellipse(0, -R * 0.28, R * 0.22, R * 0.26, 0, 0, Math.PI * 2);
        ctx.fillStyle = accentDark;
        ctx.fill();
        ctx.lineWidth = lw * 1.1;
        ctx.stroke();
        ctx.restore();
      }
      // Inner rose spiral
      ctx.save();
      ctx.translate(0, -R * 0.18);
      ctx.beginPath();
      ctx.arc(0, 0, R * 0.26, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.fill();
      ctx.strokeStyle = accentDark;
      ctx.lineWidth = lw * 0.95;
      ctx.beginPath();
      for (let t = 0; t < Math.PI * 4.5; t += 0.2) {
        const r = (t / (Math.PI * 4.5)) * R * 0.22;
        const x = Math.cos(t) * r;
        const y = Math.sin(t) * r;
        if (t === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      ctx.restore();
      break;
    }

    case 'monolith_palm': {
      // Surrealist isometric stepped monolith with tiny oasis palm (homage to ref 1!)
      // Top diamond face
      ctx.beginPath();
      ctx.moveTo(0, -R * 0.04);
      ctx.lineTo(R * 0.66, R * 0.22);
      ctx.lineTo(0, R * 0.48);
      ctx.lineTo(-R * 0.66, R * 0.22);
      ctx.closePath();
      ctx.fillStyle = color;
      ctx.fill();
      ctx.lineWidth = lw;
      ctx.stroke();

      // Left extruded face with horizontal engraved strata lines
      ctx.beginPath();
      ctx.moveTo(-R * 0.66, R * 0.22);
      ctx.lineTo(0, R * 0.48);
      ctx.lineTo(0, R * 0.86);
      ctx.lineTo(-R * 0.66, R * 0.6);
      ctx.closePath();
      ctx.fillStyle = accentDark;
      ctx.fill();
      ctx.stroke();

      // Right extruded face
      ctx.beginPath();
      ctx.moveTo(0, R * 0.48);
      ctx.lineTo(R * 0.66, R * 0.22);
      ctx.lineTo(R * 0.66, R * 0.6);
      ctx.lineTo(0, R * 0.86);
      ctx.closePath();
      ctx.fillStyle = rgba(color, 0.35);
      ctx.fill();
      ctx.stroke();

      // Strata lines on left face
      ctx.lineWidth = lw * 0.6;
      for (let i = 1; i <= 5; i++) {
        const dy = (i / 6) * R * 0.38;
        ctx.beginPath();
        ctx.moveTo(-R * 0.66, R * 0.22 + dy);
        ctx.lineTo(0, R * 0.48 + dy);
        ctx.stroke();
      }

      // Tiny surrealist oasis palm growing from top diamond
      ctx.lineWidth = lw * 1.1;
      ctx.beginPath();
      ctx.moveTo(0, R * 0.16);
      ctx.quadraticCurveTo(R * 0.08, -R * 0.26, -R * 0.04, -R * 0.56);
      ctx.stroke();

      // Palm fronds
      const fronds = [-2.4, -1.7, -0.9, -0.2, 0.5, 2.7];
      for (const a of fronds) {
        ctx.beginPath();
        ctx.moveTo(-R * 0.04, -R * 0.56);
        ctx.quadraticCurveTo(
          -R * 0.04 + Math.cos(a) * R * 0.22,
          -R * 0.56 + Math.sin(a) * R * 0.18 - R * 0.08,
          -R * 0.04 + Math.cos(a) * R * 0.34,
          -R * 0.56 + Math.sin(a) * R * 0.26 + R * 0.06
        );
        ctx.lineWidth = lw * 0.9;
        ctx.stroke();
      }
      break;
    }
  }

  ctx.restore();
}

function drawPattern(
  ctx: CanvasRenderingContext2D,
  foilCtx: CanvasRenderingContext2D | null,
  w: number,
  h: number,
  patternId: PatternId,
  color: string,
  opacity: number
) {
  if (patternId === 'none') return;

  const drawOn = (target: CanvasRenderingContext2D, col: string, alpha: number) => {
    target.save();
    target.strokeStyle = rgba(col, alpha);
    target.fillStyle = rgba(col, alpha);

    if (patternId === 'concentric') {
      const cx = w * 0.5;
      const cy = h * 0.46;
      target.lineWidth = w * 0.0022;
      for (let r = w * 0.06; r < h * 0.72; r += w * 0.042) {
        target.beginPath();
        target.arc(cx, cy, r, 0, Math.PI * 2);
        target.stroke();
      }
    } else if (patternId === 'metatron') {
      const step = w * 0.16;
      target.lineWidth = w * 0.0018;
      for (let y = -step; y <= h + step; y += step * 0.866) {
        const rowOffset = Math.round(y / (step * 0.866)) % 2 === 0 ? 0 : step * 0.5;
        for (let x = -step; x <= w + step; x += step) {
          target.beginPath();
          target.arc(x + rowOffset, y, step * 0.5, 0, Math.PI * 2);
          target.stroke();
        }
      }
    } else if (patternId === 'sunburst') {
      const cx = w * 0.5;
      const cy = h * 0.46;
      const count = 36;
      for (let i = 0; i < count; i++) {
        if (i % 2 !== 0) continue;
        const a1 = (i / count) * Math.PI * 2;
        const a2 = ((i + 0.75) / count) * Math.PI * 2;
        target.beginPath();
        target.moveTo(cx, cy);
        target.lineTo(cx + Math.cos(a1) * h, cy + Math.sin(a1) * h);
        target.lineTo(cx + Math.cos(a2) * h, cy + Math.sin(a2) * h);
        target.closePath();
        target.fill();
      }
    } else if (patternId === 'stipple_stars') {
      const rand = mulberry32(42079);
      for (let i = 0; i < 480; i++) {
        const x = rand() * w;
        const y = rand() * h;
        const r = rand() < 0.08 ? w * 0.0055 : w * (0.0012 + rand() * 0.0022);
        target.beginPath();
        target.arc(x, y, r, 0, Math.PI * 2);
        target.fill();
      }
    } else if (patternId === 'lunar_grid') {
      const cols = 6;
      const rows = 9;
      const cellW = w / cols;
      const cellH = h / rows;
      target.lineWidth = w * 0.002;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const cx = (c + 0.5) * cellW;
          const cy = (r + 0.5) * cellH;
          const rad = cellW * 0.2;
          target.beginPath();
          target.arc(cx, cy, rad, 0, Math.PI * 2);
          target.stroke();
          if ((r + c) % 2 === 0) {
            target.beginPath();
            target.arc(cx, cy, rad * 0.45, 0, Math.PI * 2);
            target.fill();
          }
        }
      }
    } else if (patternId === 'arcane_lattice') {
      const step = w * 0.11;
      target.lineWidth = w * 0.002;
      for (let i = -h; i < w + h; i += step) {
        target.beginPath();
        target.moveTo(i, 0);
        target.lineTo(i + h, h);
        target.moveTo(i + h, 0);
        target.lineTo(i, h);
        target.stroke();
      }
    }
    target.restore();
  };

  drawOn(ctx, color, opacity);
  if (foilCtx) {
    drawOn(foilCtx, '#ffffff', Math.min(0.65, opacity * 1.1));
  }
}

function drawArcanaPrint(
  ctx: CanvasRenderingContext2D,
  foilCtx: CanvasRenderingContext2D | null,
  w: number,
  h: number,
  printId: PrintId,
  accentColor: string,
  stockColor: string
) {
  if (printId === 'none') return;
  const darkBase = isLightColor(stockColor) ? '#210B2C' : '#0B0310';

  ctx.save();
  if (printId === 'hypnotic_portal') {
    // Surrealist editorial backdrop inspired by Image 1
    // Upper left planet stipple sphere
    const gx = w * 0.22;
    const gy = h * 0.2;
    const gr = w * 0.14;
    const grad = ctx.createRadialGradient(gx - gr * 0.3, gy - gr * 0.3, gr * 0.1, gx, gy, gr);
    grad.addColorStop(0, rgba(accentColor, 0.5));
    grad.addColorStop(1, rgba(darkBase, 0.85));
    ctx.beginPath();
    ctx.arc(gx, gy, gr, 0, Math.PI * 2);
    ctx.fillStyle = grad;
    ctx.fill();

    // Architectural bottom prism deck with engraved hatch lines
    ctx.beginPath();
    ctx.moveTo(w * 0.06, h * 0.82);
    ctx.lineTo(w * 0.52, h * 0.63);
    ctx.lineTo(w * 0.94, h * 0.82);
    ctx.lineTo(w * 0.94, h * 0.92);
    ctx.lineTo(w * 0.06, h * 0.92);
    ctx.closePath();
    ctx.fillStyle = rgba(accentColor, 0.14);
    ctx.fill();
    ctx.strokeStyle = rgba(accentColor, 0.45);
    ctx.lineWidth = w * 0.0025;
    ctx.stroke();

    // Portal opening on prism
    ctx.beginPath();
    ctx.ellipse(w * 0.56, h * 0.74, w * 0.18, h * 0.036, 0, 0, Math.PI * 2);
    ctx.fillStyle = darkBase;
    ctx.fill();
    ctx.stroke();
  } else if (printId === 'nocturne_veil') {
    // Atmospheric silhouetted organic curtains parting at the bottom (homage to Image 2!)
    const veilGrad = ctx.createLinearGradient(0, 0, 0, h * 0.88);
    veilGrad.addColorStop(0, rgba(darkBase, 0.92));
    veilGrad.addColorStop(0.62, rgba(darkBase, 0.52));
    veilGrad.addColorStop(1, rgba(accentColor, 0.18));

    // Left & right looming organic silhouette pillars
    for (let i = 0; i < 7; i++) {
      const x = (i / 6) * w;
      const sway = (i % 2 === 0 ? 1 : -1) * w * 0.05;
      const width = w * (0.14 + (i % 3) * 0.04);
      ctx.beginPath();
      ctx.moveTo(x - width * 0.6, 0);
      ctx.lineTo(x + width * 0.6, 0);
      ctx.quadraticCurveTo(x + sway + width * 0.4, h * 0.48, x + sway * 1.4 + width * 0.12, h * 0.84);
      ctx.lineTo(x + sway * 1.4 - width * 0.12, h * 0.84);
      ctx.quadraticCurveTo(x + sway - width * 0.4, h * 0.48, x - width * 0.6, 0);
      ctx.closePath();
      ctx.fillStyle = veilGrad;
      ctx.fill();
    }

    // Soft glowing bottom mist & concentric oracle reticle
    const mist = ctx.createRadialGradient(w * 0.5, h * 0.76, w * 0.05, w * 0.5, h * 0.76, w * 0.65);
    mist.addColorStop(0, rgba(accentColor, 0.36));
    mist.addColorStop(1, rgba(accentColor, 0));
    ctx.fillStyle = mist;
    ctx.fillRect(0, h * 0.35, w, h * 0.65);

    ctx.strokeStyle = rgba(accentColor, 0.45);
    ctx.lineWidth = w * 0.0022;
    [0.12, 0.22, 0.34].forEach((rr) => {
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.48, w * rr, 0, Math.PI * 2);
      ctx.stroke();
    });
  } else if (printId === 'kinetic_sunburst') {
    // Dynamic solar radial glow + vibrant halftone ring (homage to Image 3's kinetic energy!)
    const cx = w * 0.5;
    const cy = h * 0.46;
    const glow = ctx.createRadialGradient(cx, cy, w * 0.04, cx, cy, w * 0.62);
    glow.addColorStop(0, rgba('#FFD166', 0.42));
    glow.addColorStop(0.5, rgba(accentColor, 0.22));
    glow.addColorStop(1, rgba(accentColor, 0));
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, w, h);

    // Bold diagonal kinetic lightning arcs & dashed orbit
    ctx.strokeStyle = rgba('#FFD166', 0.5);
    ctx.lineWidth = w * 0.003;
    ctx.setLineDash([w * 0.018, w * 0.014]);
    ctx.beginPath();
    ctx.arc(cx, cy, w * 0.36, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);

    if (foilCtx) {
      foilCtx.save();
      foilCtx.strokeStyle = 'rgba(255,255,255,0.6)';
      foilCtx.lineWidth = w * 0.003;
      foilCtx.setLineDash([w * 0.018, w * 0.014]);
      foilCtx.beginPath();
      foilCtx.arc(cx, cy, w * 0.36, 0, Math.PI * 2);
      foilCtx.stroke();
      foilCtx.restore();
    }
  } else if (printId === 'eclipse_monolith') {
    // Solar corona behind obsidian circle + tall architectural monolith
    const cx = w * 0.5;
    const cy = h * 0.38;
    const corona = ctx.createRadialGradient(cx, cy, w * 0.16, cx, cy, w * 0.46);
    corona.addColorStop(0, rgba('#FFD166', 0.72));
    corona.addColorStop(0.35, rgba(accentColor, 0.3));
    corona.addColorStop(1, rgba(accentColor, 0));
    ctx.fillStyle = corona;
    ctx.beginPath();
    ctx.arc(cx, cy, w * 0.46, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = darkBase;
    ctx.beginPath();
    ctx.arc(cx, cy, w * 0.19, 0, Math.PI * 2);
    ctx.fill();

    // Horizon line & vertical monolith beam
    ctx.strokeStyle = rgba(accentColor, 0.45);
    ctx.lineWidth = w * 0.0025;
    ctx.beginPath();
    ctx.moveTo(w * 0.1, h * 0.74);
    ctx.lineTo(w * 0.9, h * 0.74);
    ctx.stroke();
  } else if (printId === 'twin_pillars') {
    // Classical tarot twin pillars framing the central sanctuary
    const pw = w * 0.11;
    const py = h * 0.16;
    const ph = h * 0.64;
    ctx.fillStyle = rgba(accentColor, 0.14);
    ctx.strokeStyle = rgba(accentColor, 0.5);
    ctx.lineWidth = w * 0.0028;

    [w * 0.11, w - w * 0.11 - pw].forEach((px) => {
      ctx.fillRect(px, py, pw, ph);
      ctx.strokeRect(px, py, pw, ph);
      // Fluting lines
      for (let f = 1; f <= 3; f++) {
        ctx.beginPath();
        ctx.moveTo(px + (pw * f) / 4, py + h * 0.03);
        ctx.lineTo(px + (pw * f) / 4, py + ph - h * 0.03);
        ctx.stroke();
      }
    });

    // Archway overhead
    ctx.beginPath();
    ctx.arc(w * 0.5, py + h * 0.06, w * 0.28, Math.PI, 0);
    ctx.stroke();
  } else if (printId === 'astral_nebula') {
    // Luminous lavender + gold ethereal glow clouds + meridian lines
    const g1 = ctx.createRadialGradient(w * 0.35, h * 0.34, 10, w * 0.35, h * 0.34, w * 0.55);
    g1.addColorStop(0, rgba(accentColor, 0.38));
    g1.addColorStop(1, rgba(accentColor, 0));
    ctx.fillStyle = g1;
    ctx.fillRect(0, 0, w, h);

    const g2 = ctx.createRadialGradient(w * 0.68, h * 0.62, 10, w * 0.68, h * 0.62, w * 0.48);
    g2.addColorStop(0, rgba('#FFD166', 0.24));
    g2.addColorStop(1, rgba('#FFD166', 0));
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, w, h);

    // Orbital meridian ellipses
    ctx.strokeStyle = rgba(accentColor, 0.4);
    ctx.lineWidth = w * 0.0022;
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.46, w * 0.38, h * 0.14, -0.35, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.46, w * 0.38, h * 0.14, 0.35, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawBorder(
  ctx: CanvasRenderingContext2D,
  foilCtx: CanvasRenderingContext2D | null,
  w: number,
  h: number,
  borderId: BorderId,
  color: string
) {
  if (borderId === 'none') return;

  const drawFrame = (target: CanvasRenderingContext2D, strokeCol: string) => {
    target.save();
    target.strokeStyle = strokeCol;
    target.fillStyle = strokeCol;
    const m = w * 0.055;
    const innerM = w * 0.082;
    const lw = w * 0.0042;
    target.lineWidth = lw;

    if (borderId === 'minimal_gallery') {
      target.strokeRect(m, m, w - m * 2, h - m * 2);
      // Small corner diamonds
      const d = w * 0.014;
      [
        [m, m],
        [w - m, m],
        [m, h - m],
        [w - m, h - m],
      ].forEach(([cx, cy]) => {
        target.beginPath();
        target.moveTo(cx, cy - d);
        target.lineTo(cx + d, cy);
        target.lineTo(cx, cy + d);
        target.lineTo(cx - d, cy);
        target.closePath();
        target.fill();
      });
    } else if (borderId === 'celestial_filigree') {
      target.strokeRect(m, m, w - m * 2, h - m * 2);
      target.lineWidth = lw * 0.55;
      target.strokeRect(innerM, innerM, w - innerM * 2, h - innerM * 2);

      // Ornate corner arcs & four-point stars
      const r = w * 0.06;
      [
        [m, m, 0, Math.PI / 2],
        [w - m, m, Math.PI / 2, Math.PI],
        [w - m, h - m, Math.PI, Math.PI * 1.5],
        [m, h - m, Math.PI * 1.5, Math.PI * 2],
      ].forEach(([cx, cy, s, e]) => {
        target.beginPath();
        target.arc(cx, cy, r, s, e);
        target.stroke();
      });

      // Midpoint celestial stars
      const drawTinyStar = (x: number, y: number, rad: number) => {
        target.beginPath();
        for (let i = 0; i < 8; i++) {
          const a = (i * Math.PI) / 4;
          const dist = i % 2 === 0 ? rad : rad * 0.3;
          if (i === 0) target.moveTo(x + Math.cos(a) * dist, y + Math.sin(a) * dist);
          else target.lineTo(x + Math.cos(a) * dist, y + Math.sin(a) * dist);
        }
        target.closePath();
        target.fill();
      };
      drawTinyStar(w * 0.5, m, w * 0.022);
      drawTinyStar(w * 0.5, h - m, w * 0.022);
      drawTinyStar(m, h * 0.5, w * 0.018);
      drawTinyStar(w - m, h * 0.5, w * 0.018);
    } else if (borderId === 'double_arch') {
      target.strokeRect(m, m, w - m * 2, h - m * 2);
      // Gothic / Temple inner arch
      const ax = innerM;
      const aw = w - innerM * 2;
      const topArchY = h * 0.22;
      target.lineWidth = lw * 0.85;
      target.beginPath();
      target.moveTo(ax, h - innerM * 1.9);
      target.lineTo(ax, topArchY);
      target.arc(w * 0.5, topArchY, aw * 0.5, Math.PI, 0, false);
      target.lineTo(w - ax, h - innerM * 1.9);
      target.closePath();
      target.stroke();
    } else if (borderId === 'eye_corners') {
      target.strokeRect(m, m, w - m * 2, h - m * 2);
      // Stylized corner brackets + tiny eyes
      const len = w * 0.1;
      target.lineWidth = lw * 1.4;
      const corners = [
        [innerM, innerM, 1, 1],
        [w - innerM, innerM, -1, 1],
        [innerM, h - innerM, 1, -1],
        [w - innerM, h - innerM, -1, -1],
      ];
      corners.forEach(([x, y, dx, dy]) => {
        target.beginPath();
        target.moveTo(x + dx * len, y);
        target.lineTo(x, y);
        target.lineTo(x, y + dy * len);
        target.stroke();

        // Corner dot
        target.beginPath();
        target.arc(x + dx * w * 0.032, y + dy * w * 0.032, w * 0.009, 0, Math.PI * 2);
        target.fill();
      });
    } else if (borderId === 'kinetic_runes') {
      // Bold graphic rune ticker border inspired by Image 3's framed typography!
      target.lineWidth = lw * 0.8;
      target.strokeRect(m * 0.72, m * 0.72, w - m * 1.44, h - m * 1.44);
      target.strokeRect(innerM * 1.12, innerM * 1.12, w - innerM * 2.24, h - innerM * 2.24);

      const runes = '✦ ARCANA ☽ ATELIER ☉ ORBIT ✧ TAROT ✦ ARCANA ☽ ATELIER ☉ ';
      target.font = `600 ${Math.round(w * 0.022)}px "Space Mono", monospace`;
      target.textAlign = 'center';
      target.textBaseline = 'middle';

      // Top & bottom rune strip
      target.fillText(runes.slice(0, 34), w * 0.5, m * 1.18);
      target.fillText(runes.slice(0, 34), w * 0.5, h - m * 1.18);

      // Left & right vertical rune strips
      target.save();
      target.translate(m * 1.18, h * 0.5);
      target.rotate(-Math.PI / 2);
      target.fillText(runes.slice(0, 48), 0, 0);
      target.restore();

      target.save();
      target.translate(w - m * 1.18, h * 0.5);
      target.rotate(Math.PI / 2);
      target.fillText(runes.slice(0, 48), 0, 0);
      target.restore();
    } else if (borderId === 'starburst_frame') {
      target.lineWidth = lw * 1.25;
      target.strokeRect(m, m, w - m * 2, h - m * 2);
      // Dotted inner border
      target.lineWidth = lw * 0.9;
      target.setLineDash([w * 0.012, w * 0.018]);
      target.strokeRect(innerM, innerM, w - innerM * 2, h - innerM * 2);
      target.setLineDash([]);

      // Top & bottom solar crests
      for (const cy of [m, h - m]) {
        for (let i = -3; i <= 3; i++) {
          const a = (i * 0.24) + (cy === m ? Math.PI / 2 : -Math.PI / 2);
          target.beginPath();
          target.moveTo(w * 0.5, cy);
          target.lineTo(w * 0.5 + Math.cos(a) * w * 0.055, cy + Math.sin(a) * w * 0.055);
          target.stroke();
        }
      }
    }

    target.restore();
  };

  drawFrame(ctx, color);
  if (foilCtx) {
    drawFrame(foilCtx, '#ffffff');
  }
}

function drawCardTypography(
  ctx: CanvasRenderingContext2D,
  foilCtx: CanvasRenderingContext2D | null,
  w: number,
  h: number,
  design: TarotCardDesign
) {
  const inkColor =
    design.borderId !== 'none'
      ? design.borderColor
      : isLightColor(design.stockColor)
        ? '#210B2C'
        : '#FFD166';

  const drawTextLayer = (target: CanvasRenderingContext2D, col: string, isFoil: boolean) => {
    target.save();
    target.fillStyle = col;
    target.strokeStyle = col;
    target.textAlign = 'center';
    target.textBaseline = 'middle';

    // Top Roman Numeral cartouche
    if (design.romanNumeral.trim()) {
      const rx = w * 0.5;
      const ry = h * 0.105;
      if (!isFoil) {
        target.fillStyle = rgba(design.stockColor, 0.72);
        target.beginPath();
        target.roundRect(rx - w * 0.12, ry - h * 0.022, w * 0.24, h * 0.044, h * 0.022);
        target.fill();
      }
      target.fillStyle = col;
      target.lineWidth = w * 0.0024;
      target.beginPath();
      target.roundRect(rx - w * 0.12, ry - h * 0.022, w * 0.24, h * 0.044, h * 0.022);
      target.stroke();

      target.font = `600 ${Math.round(w * 0.042)}px "Cinzel", Georgia, serif`;
      target.fillText(design.romanNumeral.toUpperCase(), rx, ry + 1);
    }

    // Bottom Title Plaque
    if (design.title.trim()) {
      const ty = h * 0.875;
      if (!isFoil) {
        const bgGrad = target.createLinearGradient(0, h * 0.8, 0, h * 0.94);
        bgGrad.addColorStop(0, rgba(design.stockColor, 0));
        bgGrad.addColorStop(0.45, rgba(design.stockColor, 0.82));
        bgGrad.addColorStop(1, rgba(design.stockColor, 0.9));
        target.fillStyle = bgGrad;
        target.fillRect(w * 0.09, h * 0.8, w * 0.82, h * 0.13);
      }

      target.fillStyle = col;
      target.font = `600 ${Math.round(w * 0.048)}px "Cinzel", Georgia, serif`;
      target.fillText(design.title.toUpperCase().slice(0, 22), w * 0.5, ty);

      if (design.subtitle.trim()) {
        target.globalAlpha = 0.78;
        target.font = `400 ${Math.round(w * 0.022)}px "Space Grotesk", sans-serif`;
        target.fillText(design.subtitle.toUpperCase().slice(0, 28), w * 0.5, h * 0.912);
      }
    }

    target.restore();
  };

  drawTextLayer(ctx, inkColor, false);
  if (foilCtx) {
    drawTextLayer(foilCtx, '#ffffff', true);
  }
}

/** Main Card Renderer: paints both Diffuse Color & Foil Metalness Mask */
export function renderTarotCard(
  design: TarotCardDesign,
  diffuseCanvas: HTMLCanvasElement,
  foilCanvas?: HTMLCanvasElement | null
) {
  const w = diffuseCanvas.width;
  const h = diffuseCanvas.height;
  const ctx = diffuseCanvas.getContext('2d');
  if (!ctx) return;

  const foilCtx = foilCanvas ? foilCanvas.getContext('2d') : null;

  // 1. Base matte stock background + subtle velvet vignette
  ctx.clearRect(0, 0, w, h);
  const bgGrad = ctx.createRadialGradient(w * 0.5, h * 0.42, w * 0.05, w * 0.5, h * 0.5, h * 0.78);
  bgGrad.addColorStop(0, design.stockColor);
  bgGrad.addColorStop(1, isLightColor(design.stockColor) ? design.stockColor : '#0C0312');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, w, h);

  // Ambient secondary color wash
  const glowGrad = ctx.createRadialGradient(w * 0.5, h * 0.45, w * 0.02, w * 0.5, h * 0.45, w * 0.65);
  glowGrad.addColorStop(0, rgba(design.secondaryGlowColor, 0.16));
  glowGrad.addColorStop(1, rgba(design.secondaryGlowColor, 0));
  ctx.fillStyle = glowGrad;
  ctx.fillRect(0, 0, w, h);

  // Reset Foil Mask (dark = matte paper, white = hot-stamped metallic foil)
  if (foilCtx && foilCanvas) {
    foilCtx.fillStyle = '#141414';
    foilCtx.fillRect(0, 0, foilCanvas.width, foilCanvas.height);
  }

  // 2. Subtle fine cotton rag paper grain
  const grainRand = mulberry32(9912);
  ctx.fillStyle = isLightColor(design.stockColor)
    ? 'rgba(33, 11, 44, 0.035)'
    : 'rgba(245, 239, 250, 0.03)';
  for (let i = 0; i < 1400; i++) {
    ctx.fillRect(grainRand() * w, grainRand() * h, 1.5, 1.5);
  }

  // 3. Sacred Geometry Pattern
  drawPattern(ctx, foilCtx, w, h, design.patternId, design.patternColor, design.patternOpacity);

  // 4. Surrealist Arcana Print Backdrop
  drawArcanaPrint(ctx, foilCtx, w, h, design.printId, design.printAccentColor, design.stockColor);

  // 5. Placed Bespoke Sigil Illustrations
  const darkFill = isLightColor(design.stockColor) ? '#EDE2F8' : '#180622';
  for (const sigil of design.sigils) {
    const cx = sigil.x * w;
    const cy = sigil.y * h;
    const rad = w * 0.46 * sigil.scale;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(sigil.rotation);
    if (sigil.flipX) ctx.scale(-1, 1);
    drawSigilArtwork(ctx, sigil.sigilId, rad, sigil.color, darkFill);
    ctx.restore();

    if (foilCtx && sigil.foil) {
      foilCtx.save();
      foilCtx.translate(cx, cy);
      foilCtx.rotate(sigil.rotation);
      if (sigil.flipX) foilCtx.scale(-1, 1);
      drawSigilArtwork(foilCtx, sigil.sigilId, rad, '#ffffff', '#222222');
      foilCtx.restore();
    }
  }

  // 6. Ornate Foil Border
  drawBorder(ctx, foilCtx, w, h, design.borderId, design.borderColor);

  // 7. Roman Numeral + Title Engraving
  drawCardTypography(ctx, foilCtx, w, h, design);
}

/** Renders the ornate symmetrical gold-foil Tarot Card Back */
export function renderTarotCardBack(
  diffuseCanvas: HTMLCanvasElement,
  foilCanvas?: HTMLCanvasElement | null
) {
  const w = diffuseCanvas.width;
  const h = diffuseCanvas.height;
  const ctx = diffuseCanvas.getContext('2d');
  if (!ctx) return;
  const foilCtx = foilCanvas ? foilCanvas.getContext('2d') : null;

  ctx.fillStyle = '#1B0726';
  ctx.fillRect(0, 0, w, h);

  if (foilCtx && foilCanvas) {
    foilCtx.fillStyle = '#161616';
    foilCtx.fillRect(0, 0, foilCanvas.width, foilCanvas.height);
  }

  const drawOrnaments = (target: CanvasRenderingContext2D, gold: string, lav: string) => {
    target.save();
    const m = w * 0.06;
    target.strokeStyle = gold;
    target.lineWidth = w * 0.004;
    target.strokeRect(m, m, w - m * 2, h - m * 2);
    target.strokeStyle = lav;
    target.lineWidth = w * 0.0022;
    target.strokeRect(m * 1.45, m * 1.45, w - m * 2.9, h - m * 2.9);

    // Symmetrical compass & celestial eye in center
    const cx = w * 0.5;
    const cy = h * 0.5;
    target.strokeStyle = gold;
    for (let r = w * 0.08; r <= w * 0.34; r += w * 0.052) {
      target.beginPath();
      target.arc(cx, cy, r, 0, Math.PI * 2);
      target.stroke();
    }

    // 16-point starburst compass
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const len = i % 2 === 0 ? w * 0.36 : w * 0.24;
      target.beginPath();
      target.moveTo(cx, cy);
      target.lineTo(cx + Math.cos(a) * len, cy + Math.sin(a) * len);
      target.stroke();
    }

    // Top & bottom mirrored crescents
    for (const dir of [-1, 1]) {
      target.save();
      target.translate(cx, cy + dir * h * 0.29);
      target.rotate(dir === -1 ? Math.PI / 2 : -Math.PI / 2);
      drawSigilArtwork(target, 'crescent_moon', w * 0.13, gold, '#1B0726');
      target.restore();
    }

    // Center All-Seeing Eye
    target.save();
    target.translate(cx, cy);
    drawSigilArtwork(target, 'all_seeing_eye', w * 0.16, gold, '#1B0726');
    target.restore();

    target.restore();
  };

  drawOrnaments(ctx, '#FFD166', '#BC96E6');
  if (foilCtx) {
    drawOrnaments(foilCtx, '#ffffff', '#cccccc');
  }
}

/** Generates a small crisp data URL preview for a sigil in the Forge toolbar */
const sigilThumbCache = new Map<string, string>();
export function getSigilThumbnail(sigilId: SigilId, color = '#FFD166'): string {
  const key = `${sigilId}_${color}`;
  const cached = sigilThumbCache.get(key);
  if (cached) return cached;

  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.translate(64, 64);
    drawSigilArtwork(ctx, sigilId, 48, color, '#210B2C');
  }
  const url = canvas.toDataURL('image/png');
  sigilThumbCache.set(key, url);
  return url;
}

/** Generates a bespoke poetic Oracle Reading from the user's custom card */
export function generateOracleReading(design: TarotCardDesign): {
  headline: string;
  omen: string;
  guidance: string;
  element: string;
} {
  const sigilNames = design.sigils.map((s) => s.sigilId);
  const matched = SIGIL_CATALOG.filter((item) => sigilNames.includes(item.id));

  const omen =
    matched.length > 0
      ? matched
          .slice(0, 2)
          .map((m) => m.oraclePhrase)
          .join(' ')
      : 'An unmarked vellum holds infinite potential—the next symbol you draw becomes your compass.';

  const elementMap: Record<PrintId, string> = {
    none: 'Pure Aether · Unwritten Tabula',
    hypnotic_portal: 'Aether · Liminal Threshold',
    nocturne_veil: 'Water · Nocturnal Intuition',
    kinetic_sunburst: 'Fire · Radiant Momentum',
    eclipse_monolith: 'Earth · Sovereign Structure',
    twin_pillars: 'Air · Sacred Equilibrium',
    astral_nebula: 'Starlight · Cosmic Convergence',
  };

  const guidance =
    design.sigils.length >= 3
      ? 'Multiple archetypes converge in your plate—anchor one clear intention before moving forward.'
      : design.sigils.length === 0
        ? 'Rest in spacious stillness; clarity arrives when you stop crowding the canvas.'
        : 'Focused symbolism amplifies resolve. Keep this talisman close as your next chapter turns.';

  return {
    headline: `${design.romanNumeral || '✦'} · ${design.title || 'UNTITLED ARCANA'}`,
    omen,
    guidance,
    element: elementMap[design.printId] || 'Aether',
  };
}
