import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { EnvironmentType, StylePresetId, WorldObjectSlot } from '../types';

export function detectSoftwareWebGL(): boolean {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) ?? '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export function createStudioEnvironment(
  renderer: THREE.WebGLRenderer,
  scene: THREE.Scene,
): THREE.Texture {
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  const envTexture = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environment = envTexture;
  pmremGenerator.dispose();
  return envTexture;
}

export function createContactShadowTexture(): THREE.CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(
      size / 2,
      size / 2,
      4,
      size / 2,
      size / 2,
      size / 2,
    );
    grad.addColorStop(0, 'rgba(6, 8, 14, 0.58)');
    grad.addColorStop(0.55, 'rgba(6, 8, 14, 0.24)');
    grad.addColorStop(1, 'rgba(6, 8, 14, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGroundTexture(
  envType: EnvironmentType,
  baseHex: string,
  accentHex: string,
  maxAnisotropy: number,
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, size, size);

    if (envType === 'lab' || envType === 'space' || envType === 'station') {
      // Modular panel & subtle grid pattern
      ctx.strokeStyle = 'rgba(255,255,255,0.08)';
      ctx.lineWidth = 2;
      const step = 64;
      for (let i = 0; i <= size; i += step) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i, size);
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(0, i);
        ctx.lineTo(size, i);
        ctx.stroke();
      }
      ctx.fillStyle = `${accentHex}22`;
      ctx.fillRect(0, 0, size, 6);
      ctx.fillRect(0, size / 2, size, 4);
    } else if (envType === 'market' || envType === 'city' || envType === 'cafe' || envType === 'classroom') {
      // Warm cobblestone / wood plank / courtyard pattern
      const rows = 8;
      const cols = 8;
      const w = size / cols;
      const h = size / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const offset = (r % 2) * (w * 0.5);
          const tone = ((r * 7 + c * 13) % 5) * 0.025;
          ctx.fillStyle =
            (r + c) % 2 === 0
              ? `rgba(255,255,255,${0.03 + tone})`
              : `rgba(0,0,0,${0.05 + tone})`;
          ctx.fillRect((c * w + offset) % size, r * h, w - 3, h - 3);
        }
      }
    } else {
      // Organic terrain speckles: moss, pebbles, sand ripples
      for (let i = 0; i < 420; i++) {
        const x = ((i * 97) % 509) + 1;
        const y = ((i * 193) % 509) + 1;
        const r = 3 + (i % 7) * 2.2;
        ctx.fillStyle =
          i % 3 === 0
            ? 'rgba(255,255,255,0.055)'
            : i % 3 === 1
              ? 'rgba(0,0,0,0.065)'
              : `${accentHex}1A`;
        ctx.beginPath();
        ctx.ellipse(x, y, r * 1.4, r * 0.75, (i % 5) * 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 14);
  tex.anisotropy = Math.max(1, maxAnisotropy);
  return tex;
}

export function createWoodTexture(baseHex = '#7C5338', maxAnisotropy = 4): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 48; i++) {
      const y = (i / 48) * size;
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(0,0,0,0.14)' : 'rgba(255,220,180,0.09)';
      ctx.lineWidth = 1 + (i % 3);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(size * 0.3, y + 6, size * 0.7, y - 5, size, y + 2);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = Math.max(1, maxAnisotropy);
  return tex;
}

export function createFaceSkinTexture(
  skinHex: string,
  includeBlushAndFreckles = true,
): THREE.CanvasTexture {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = skinHex;
    ctx.fillRect(0, 0, size, size);

    if (includeBlushAndFreckles) {
      // Soft forehead-to-chin warm skin undertone gradient
      const faceGrad = ctx.createRadialGradient(256, 240, 20, 256, 260, 170);
      faceGrad.addColorStop(0, 'rgba(255, 232, 214, 0.16)');
      faceGrad.addColorStop(0.6, 'rgba(255, 200, 175, 0.05)');
      faceGrad.addColorStop(1, 'rgba(145, 78, 56, 0.14)');
      ctx.fillStyle = faceGrad;
      ctx.fillRect(0, 0, size, size);

      // Subtle warm eye-socket ambient shadow for 3D orbital depth
      [226, 286].forEach((ex) => {
        const socket = ctx.createRadialGradient(ex, 254, 4, ex, 254, 24);
        socket.addColorStop(0, 'rgba(155, 86, 65, 0.20)');
        socket.addColorStop(1, 'rgba(155, 86, 65, 0)');
        ctx.fillStyle = socket;
        ctx.beginPath();
        ctx.arc(ex, 254, 24, 0, Math.PI * 2);
        ctx.fill();
      });

      // Soft rosy cheek blush
      [204, 308].forEach((cx) => {
        const cheek = ctx.createRadialGradient(cx, 280, 3, cx, 280, 32);
        cheek.addColorStop(0, 'rgba(232, 114, 98, 0.36)');
        cheek.addColorStop(0.55, 'rgba(235, 134, 114, 0.16)');
        cheek.addColorStop(1, 'rgba(235, 134, 114, 0)');
        ctx.fillStyle = cheek;
        ctx.beginPath();
        ctx.ellipse(cx, 280, 32, 22, 0, 0, Math.PI * 2);
        ctx.fill();
      });

      // Nose bridge & tip warmth
      const noseGlow = ctx.createRadialGradient(256, 274, 2, 256, 274, 22);
      noseGlow.addColorStop(0, 'rgba(228, 108, 92, 0.32)');
      noseGlow.addColorStop(1, 'rgba(228, 108, 92, 0)');
      ctx.fillStyle = noseGlow;
      ctx.beginPath();
      ctx.ellipse(256, 274, 20, 16, 0, 0, Math.PI * 2);
      ctx.fill();

      // Delicate Pixar freckles across nose bridge & upper cheeks
      for (let i = 0; i < 34; i++) {
        const seedA = Math.sin(i * 19.7 + 1.3);
        const seedB = Math.cos(i * 31.1 + 0.7);
        const fx = 256 + seedA * 48;
        const fy = 266 + Math.abs(seedB) * 18 + (Math.abs(seedA) > 0.45 ? 6 : 0);
        const r = 0.85 + (i % 3) * 0.45;
        const alpha = 0.18 + (i % 4) * 0.06;
        ctx.fillStyle = `rgba(170, 92, 62, ${alpha.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(fx, fy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createIrisTexture(irisHex = '#4E2A1A'): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const cx = size / 2;
    const cy = size / 2;
    const radius = size * 0.48;

    // Base iris fill with limbal ring gradient
    const baseGrad = ctx.createRadialGradient(cx, cy, radius * 0.18, cx, cy, radius);
    baseGrad.addColorStop(0, '#140B07');
    baseGrad.addColorStop(0.32, irisHex);
    baseGrad.addColorStop(0.78, irisHex);
    baseGrad.addColorStop(0.95, '#1B0E09');
    baseGrad.addColorStop(1, '#120805');
    ctx.fillStyle = baseGrad;
    ctx.fillRect(0, 0, size, size);

    // Rich radial iris fiber striations
    for (let i = 0; i < 84; i++) {
      const a = (i / 84) * Math.PI * 2;
      const innerR = radius * (0.32 + (i % 3) * 0.04);
      const outerR = radius * (0.86 - (i % 4) * 0.03);
      ctx.strokeStyle =
        i % 2 === 0 ? 'rgba(218, 152, 98, 0.22)' : 'rgba(24, 10, 6, 0.25)';
      ctx.lineWidth = 1.6 + (i % 2);
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * innerR, cy + Math.sin(a) * innerR);
      ctx.lineTo(cx + Math.cos(a + 0.02) * outerR, cy + Math.sin(a + 0.02) * outerR);
      ctx.stroke();
    }

    // Deep glossy pupil center
    ctx.fillStyle = '#090709';
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.42, 0, Math.PI * 2);
    ctx.fill();

    // Subtle iris light crescent on lower opposite edge
    const lightArc = ctx.createRadialGradient(cx + 12, cy + 20, 4, cx + 10, cy + 16, radius * 0.65);
    lightArc.addColorStop(0, 'rgba(255, 214, 165, 0.24)');
    lightArc.addColorStop(1, 'rgba(255, 214, 165, 0)');
    ctx.fillStyle = lightArc;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 0.85, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createHairTexture(hairHex: string): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = hairHex;
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 90; i++) {
      const x = (i / 90) * size;
      ctx.strokeStyle =
        i % 3 === 0
          ? 'rgba(255, 224, 198, 0.14)'
          : i % 3 === 1
            ? 'rgba(0, 0, 0, 0.16)'
            : 'rgba(120, 72, 48, 0.12)';
      ctx.lineWidth = 1.5 + (i % 3);
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.bezierCurveTo(x + 8, size * 0.35, x - 8, size * 0.68, x + 2, size);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createClothKnitTexture(clothHex: string): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = clothHex;
    ctx.fillRect(0, 0, size, size);

    const step = 12;
    ctx.lineWidth = 1.4;
    for (let y = 0; y < size; y += step) {
      for (let x = 0; x < size; x += step) {
        ctx.strokeStyle = (x + y) % 24 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + step * 0.5, y + step * 0.7);
        ctx.lineTo(x + step, y);
        ctx.stroke();
      }
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  return tex;
}

export function createOutfitPatternTexture(
  outfit: string,
  primaryHex: string,
  secondaryHex: string,
  accentHex: string,
): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    const baseColor =
      outfit === 'doctor_coat'
        ? '#F8FAFC'
        : outfit === 'school_uniform'
          ? '#F1F5F9'
          : outfit === 'mechanic_overall'
            ? '#1E3A5F'
            : primaryHex;
    ctx.fillStyle = baseColor;
    ctx.fillRect(0, 0, size, size);

    if (outfit === 'traditional_batik') {
      // Classic Nusantara Kawung / Parang geometric batik motif
      ctx.strokeStyle = accentHex;
      ctx.fillStyle = `${secondaryHex}66`;
      ctx.lineWidth = 2;
      const cell = 32;
      for (let y = 0; y <= size; y += cell) {
        for (let x = 0; x <= size; x += cell) {
          ctx.beginPath();
          ctx.arc(x, y, 7, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
          ctx.beginPath();
          ctx.ellipse(x + cell * 0.5, y + cell * 0.5, 9, 4, Math.PI / 4, 0, Math.PI * 2);
          ctx.stroke();
          ctx.beginPath();
          ctx.ellipse(x + cell * 0.5, y + cell * 0.5, 9, 4, -Math.PI / 4, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    } else if (outfit === 'jacket_denim' || outfit === 'mechanic_overall') {
      // Diagonal denim / canvas twill weave + contrast stitch lines
      ctx.strokeStyle = 'rgba(255,255,255,0.09)';
      ctx.lineWidth = 1.5;
      for (let i = -size; i < size * 2; i += 8) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + size, size);
        ctx.stroke();
      }
      ctx.strokeStyle = accentHex;
      ctx.setLineDash([6, 4]);
      ctx.lineWidth = 2;
      ctx.strokeRect(10, 10, size - 20, size - 20);
      ctx.setLineDash([]);
    } else if (outfit === 'sport_tracksuit') {
      ctx.fillStyle = secondaryHex;
      ctx.fillRect(14, 0, 10, size);
      ctx.fillRect(size - 24, 0, 10, size);
      ctx.fillStyle = accentHex;
      ctx.fillRect(28, 0, 4, size);
      ctx.fillRect(size - 32, 0, 4, size);
    } else if (outfit === 'doctor_coat') {
      ctx.strokeStyle = 'rgba(148,163,184,0.22)';
      ctx.lineWidth = 1.5;
      for (let y = 0; y < size; y += 16) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(size, y);
        ctx.stroke();
      }
    } else if (outfit === 'school_uniform') {
      // Crisp uniform cotton + subtle pinstripe
      ctx.strokeStyle = 'rgba(30,58,138,0.12)';
      ctx.lineWidth = 1.5;
      for (let x = 0; x < size; x += 20) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, size);
        ctx.stroke();
      }
    } else {
      // Ribbed casual knit / cafe cotton
      const step = 12;
      ctx.lineWidth = 1.4;
      for (let y = 0; y < size; y += step) {
        for (let x = 0; x < size; x += step) {
          ctx.strokeStyle = (x + y) % 24 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.08)';
          ctx.beginPath();
          ctx.moveTo(x, y);
          ctx.lineTo(x + step * 0.5, y + step * 0.7);
          ctx.lineTo(x + step, y);
          ctx.stroke();
        }
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  return tex;
}

export function createFoliageTexture(leafHex = '#228B4E'): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = leafHex;
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 160; i++) {
      const x = (i * 73) % size;
      const y = (i * 137) % size;
      const r = 8 + (i % 10);
      ctx.fillStyle =
        i % 3 === 0
          ? 'rgba(187, 247, 208, 0.14)'
          : i % 3 === 1
            ? 'rgba(20, 83, 45, 0.18)'
            : 'rgba(254, 240, 138, 0.08)';
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createPlasterTexture(baseHex = '#F5EFE6'): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, size, size);
    for (let i = 0; i < 220; i++) {
      const x = (i * 91) % size;
      const y = (i * 151) % size;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.07)' : 'rgba(120,90,65,0.05)';
      ctx.beginPath();
      ctx.ellipse(x, y, 14 + (i % 12), 7 + (i % 7), (i % 5) * 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createHandPropTexture(
  kind: 'phone' | 'letter' | 'map' | 'book',
  accentHex = '#38BDF8',
): THREE.CanvasTexture {
  const w = 256;
  const h = kind === 'phone' ? 420 : 320;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  if (ctx) {
    if (kind === 'phone') {
      ctx.fillStyle = '#0F172A';
      ctx.fillRect(0, 0, w, h);
      // App top bar
      ctx.fillStyle = '#1E293B';
      ctx.fillRect(0, 0, w, 58);
      ctx.fillStyle = accentHex;
      ctx.beginPath();
      ctx.arc(34, 29, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#F8FAFC';
      ctx.fillRect(60, 20, 96, 10);
      ctx.fillStyle = '#34D399';
      ctx.fillRect(60, 36, 52, 6);

      // Incoming & outgoing chat bubbles on phone screen
      const bubbles = [
        { fromHero: false, y: 82, bw: 165, bh: 54 },
        { fromHero: true, y: 150, bw: 150, bh: 46 },
        { fromHero: false, y: 210, bw: 175, bh: 58 },
        { fromHero: true, y: 282, bw: 140, bh: 46 },
      ];
      bubbles.forEach((b) => {
        const bx = b.fromHero ? w - b.bw - 16 : 16;
        ctx.fillStyle = b.fromHero ? '#0284C7' : '#334155';
        ctx.beginPath();
        ctx.roundRect(bx, b.y, b.bw, b.bh, 14);
        ctx.fill();
        ctx.fillStyle = 'rgba(248, 250, 252, 0.85)';
        ctx.fillRect(bx + 14, b.y + 15, b.bw - 34, 7);
        ctx.fillStyle = 'rgba(248, 250, 252, 0.55)';
        ctx.fillRect(bx + 14, b.y + 30, b.bw - 56, 6);
      });

      // Bottom input bar
      ctx.fillStyle = '#1E293B';
      ctx.beginPath();
      ctx.roundRect(14, h - 54, w - 28, 38, 19);
      ctx.fill();
      ctx.fillStyle = accentHex;
      ctx.beginPath();
      ctx.arc(w - 35, h - 35, 13, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 'letter') {
      ctx.fillStyle = '#FEF7E5';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#E6D3B3';
      ctx.lineWidth = 6;
      ctx.strokeRect(10, 10, w - 20, h - 20);
      // Greeting header & wax seal flourish
      ctx.fillStyle = '#B45309';
      ctx.fillRect(28, 36, 110, 9);
      ctx.strokeStyle = '#78350F';
      ctx.lineWidth = 3;
      for (let i = 0; i < 7; i++) {
        const y = 74 + i * 26;
        const len = i === 6 ? 110 : 184 - ((i * 23) % 35);
        ctx.beginPath();
        ctx.moveTo(28, y);
        ctx.lineTo(28 + len, y);
        ctx.stroke();
      }
      ctx.fillStyle = '#DC2626';
      ctx.beginPath();
      ctx.arc(w - 48, h - 48, 20, 0, Math.PI * 2);
      ctx.fill();
    } else if (kind === 'map') {
      ctx.fillStyle = '#F5E4BE';
      ctx.fillRect(0, 0, w, h);
      // Soft terrain contours
      ctx.fillStyle = 'rgba(16, 185, 129, 0.25)';
      ctx.beginPath();
      ctx.ellipse(85, 95, 55, 38, 0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(56, 189, 248, 0.28)';
      ctx.beginPath();
      ctx.ellipse(185, 220, 50, 42, -0.3, 0, Math.PI * 2);
      ctx.fill();
      // Dashed trail route
      ctx.strokeStyle = '#DC2626';
      ctx.lineWidth = 5;
      ctx.setLineDash([12, 8]);
      ctx.beginPath();
      ctx.moveTo(36, 265);
      ctx.bezierCurveTo(95, 190, 145, 165, 204, 72);
      ctx.stroke();
      ctx.setLineDash([]);
      // Red destination X
      ctx.strokeStyle = '#B91C1C';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(192, 58);
      ctx.lineTo(216, 84);
      ctx.moveTo(216, 58);
      ctx.lineTo(192, 84);
      ctx.stroke();
    } else {
      ctx.fillStyle = '#FFFDF5';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(w / 2 - 2, 0, 4, h);
      ctx.fillStyle = accentHex;
      ctx.fillRect(22, 28, 86, 44);
      ctx.fillStyle = '#64748B';
      for (let i = 0; i < 6; i++) {
        ctx.fillRect(22, 92 + i * 28, 90, 6);
        ctx.fillRect(w / 2 + 16, 40 + i * 32, 88, 6);
      }
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface StyleMaterialTuning {
  skinRoughness: number;
  clothRoughness: number;
  metalRoughness: number;
  clearcoat: number;
  sheen: number;
}

export function getStyleMaterialTuning(styleId: StylePresetId): StyleMaterialTuning {
  switch (styleId) {
    case 'modern-vector':
      return {
        skinRoughness: 0.44,
        clothRoughness: 0.78,
        metalRoughness: 0.16,
        clearcoat: 0.32,
        sheen: 0.55,
      };
    case 'anime-studio':
      return {
        skinRoughness: 0.39,
        clothRoughness: 0.74,
        metalRoughness: 0.14,
        clearcoat: 0.45,
        sheen: 0.42,
      };
    case 'retro-saturday':
      return {
        skinRoughness: 0.5,
        clothRoughness: 0.85,
        metalRoughness: 0.22,
        clearcoat: 0.22,
        sheen: 0.35,
      };
    case 'storybook-cel':
    default:
      return {
        skinRoughness: 0.44,
        clothRoughness: 0.82,
        metalRoughness: 0.18,
        clearcoat: 0.28,
        sheen: 0.5,
      };
  }
}

// Gentle procedural Web Audio tactile chime when interacting with world objects
let sharedAudioCtx: AudioContext | null = null;

export function playWorldInteractionSound(slot: WorldObjectSlot | string): void {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      sharedAudioCtx.resume().catch(() => undefined);
    }

    const now = sharedAudioCtx.currentTime;
    const osc = sharedAudioCtx.createOscillator();
    const gain = sharedAudioCtx.createGain();

    const freqMap: Record<string, [number, number]> = {
      beacon: [587.33, 880],
      landmark: [440, 659.25],
      workstation: [523.25, 783.99],
      crate: [392, 587.33],
      seating: [329.63, 440],
    };
    const [f1, f2] = freqMap[slot] ?? [493.88, 739.99];

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(f1, now);
    osc.frequency.exponentialRampToValueAtTime(f2, now + 0.12);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(0.08, now + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    osc.connect(gain);
    gain.connect(sharedAudioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
  } catch {
    // Ignore blocked audio context before user gesture
  }
}
