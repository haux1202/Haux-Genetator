import { BACKDROP_ASSETS, STYLE_PRESETS } from '../data/presets';
import type {
  AspectRatioMode,
  BackdropId,
  CharacterPreset,
  CustomBackdropSpec,
  SceneItem,
  StylePreset,
  WeatherEffect,
} from '../types';

export interface RenderFrameParams {
  ctx: CanvasRenderingContext2D;
  width: number;
  height: number;
  scene: SceneItem;
  character: CharacterPreset;
  stylePreset: StylePreset;
  aspectRatio: AspectRatioMode;
  showSubtitles: boolean;
  sceneElapsedSec: number;
  globalTimeSec: number;
  mouthOpen: number;
  backdropImages: Record<string, HTMLImageElement>;
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.arcTo(x + w, y, x + w, y + h, rad);
  ctx.arcTo(x + w, y + h, x, y + h, rad);
  ctx.arcTo(x, y + h, x, y, rad);
  ctx.arcTo(x, y, x + w, y, rad);
  ctx.closePath();
}

function shadeHex(hex: string, amount: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return hex;
  const num = parseInt(clean, 16);
  if (Number.isNaN(num)) return hex;
  const r = Math.max(0, Math.min(255, ((num >> 16) & 0xff) + amount));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 0xff) + amount));
  const b = Math.max(0, Math.min(255, (num & 0xff) + amount));
  return `rgb(${r}, ${g}, ${b})`;
}

function getRimLightColor(scene: SceneItem): string {
  if (scene.customBackdrop) {
    if (scene.customBackdrop.timeOfDay === 'sunset') return 'rgba(251, 146, 60, 0.5)';
    if (scene.customBackdrop.timeOfDay === 'night') return 'rgba(125, 211, 252, 0.45)';
    if (scene.customBackdrop.timeOfDay === 'morning') return 'rgba(253, 224, 71, 0.45)';
  }
  switch (scene.backdropId) {
    case 'cyber_lab':
      return 'rgba(56, 189, 248, 0.45)';
    case 'cosmic_space':
      return 'rgba(192, 132, 252, 0.48)';
    case 'forest_camp':
      return 'rgba(251, 191, 36, 0.48)';
    case 'folk_village':
    default:
      return 'rgba(253, 224, 71, 0.4)';
  }
}

function drawWeatherEffect(
  ctx: CanvasRenderingContext2D,
  effect: WeatherEffect,
  w: number,
  h: number,
  t: number,
) {
  if (effect === 'none') return;

  if (effect === 'rain') {
    ctx.save();
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.42)';
    ctx.lineWidth = 1.6;
    for (let i = 0; i < 42; i++) {
      const rx = ((i * 97 + t * 140) % (w + 60)) - 30;
      const ry = ((i * 73 + t * 520) % (h + 40)) - 40;
      ctx.beginPath();
      ctx.moveTo(rx, ry);
      ctx.lineTo(rx - 8, ry + 22);
      ctx.stroke();
    }
    ctx.restore();
  } else if (effect === 'snow') {
    ctx.save();
    for (let i = 0; i < 32; i++) {
      const sx = ((i * 113 + Math.sin(t * 1.3 + i) * 28) % w + w) % w;
      const sy = (i * 61 + t * 75) % h;
      ctx.fillStyle = 'rgba(248, 250, 252, 0.72)';
      ctx.beginPath();
      ctx.arc(sx, sy, 2 + (i % 3), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else if (effect === 'petals') {
    ctx.save();
    for (let i = 0; i < 18; i++) {
      const px = ((i * 127 + t * 65 + Math.sin(t * 2 + i) * 24) % (w + 40)) - 20;
      const py = (i * 83 + t * 48) % h;
      ctx.fillStyle = 'rgba(251, 182, 206, 0.75)';
      ctx.beginPath();
      ctx.ellipse(px, py, 5, 2.8, t + i, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  } else {
    // fireflies or stars
    ctx.save();
    for (let i = 0; i < 16; i++) {
      const fx = ((i * 137 + t * 18) % (w - 80)) + 40;
      const fy = ((i * 89 + Math.sin(t * 1.4 + i) * 26) % (h * 0.72)) + 30;
      const alpha = 0.28 + Math.sin(t * 2.8 + i) * 0.3;
      ctx.fillStyle =
        effect === 'fireflies'
          ? `rgba(253, 224, 71, ${alpha})`
          : `rgba(224, 242, 254, ${alpha})`;
      ctx.beginPath();
      ctx.arc(fx, fy, 2.8, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawCustomEnvironment(
  ctx: CanvasRenderingContext2D,
  spec: CustomBackdropSpec,
  w: number,
  h: number,
  t: number,
) {
  const skyGrad = ctx.createLinearGradient(0, 0, 0, h * 0.78);
  skyGrad.addColorStop(0, spec.skyTop || '#1E293B');
  skyGrad.addColorStop(1, spec.skyBottom || '#F59E0B');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, w, h);

  // Night stars when night/space
  if (spec.timeOfDay === 'night' || spec.environmentType === 'space') {
    ctx.fillStyle = 'rgba(248, 250, 252, 0.65)';
    for (let i = 0; i < 28; i++) {
      const sx = (i * 149) % w;
      const sy = (i * 67) % (h * 0.55);
      ctx.beginPath();
      ctx.arc(sx, sy, (i % 2) + 0.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Sun or Moon glow
  const orbX = spec.timeOfDay === 'morning' ? w * 0.22 : w * 0.78;
  const orbY = spec.timeOfDay === 'sunset' ? h * 0.44 : h * 0.2;
  const orbColor =
    spec.timeOfDay === 'night' ? 'rgba(226, 232, 240, 0.88)' : 'rgba(254, 240, 138, 0.92)';
  const glow = ctx.createRadialGradient(orbX, orbY, 6, orbX, orbY, Math.min(w, h) * 0.24);
  glow.addColorStop(0, orbColor);
  glow.addColorStop(0.35, 'rgba(253, 224, 71, 0.22)');
  glow.addColorStop(1, 'rgba(253, 224, 71, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, w, h);

  const env = spec.environmentType;

  if (env === 'classroom') {
    // Indoor sunlit classroom wall, window & chalkboard
    ctx.fillStyle = shadeHex(spec.skyBottom || '#E2E8F0', 22);
    ctx.fillRect(0, 0, w, h * 0.75);
    // Tall arched classroom windows on left
    ctx.fillStyle = 'rgba(186, 230, 253, 0.85)';
    drawRoundedRect(ctx, w * 0.06, h * 0.12, w * 0.18, h * 0.44, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(30, 41, 59, 0.4)';
    ctx.lineWidth = 4;
    ctx.stroke();

    // Green chalkboard center-right
    ctx.fillStyle = '#14532D';
    drawRoundedRect(ctx, w * 0.34, h * 0.14, w * 0.54, h * 0.38, 8);
    ctx.fill();
    ctx.strokeStyle = '#92400E';
    ctx.lineWidth = 8;
    ctx.stroke();

    // Chalk diagrams
    ctx.strokeStyle = 'rgba(248, 250, 252, 0.42)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(w * 0.46, h * 0.32, 28, 0, Math.PI * 2);
    ctx.moveTo(w * 0.56, h * 0.26);
    ctx.lineTo(w * 0.78, h * 0.26);
    ctx.moveTo(w * 0.56, h * 0.34);
    ctx.lineTo(w * 0.74, h * 0.34);
    ctx.stroke();
  } else if (env === 'beach') {
    // Ocean horizon & gentle animated waves
    const seaGrad = ctx.createLinearGradient(0, h * 0.54, 0, h * 0.76);
    seaGrad.addColorStop(0, '#0284C7');
    seaGrad.addColorStop(1, '#38BDF8');
    ctx.fillStyle = seaGrad;
    ctx.fillRect(0, h * 0.54, w, h * 0.22);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.lineWidth = 2.5;
    for (let i = 0; i < 4; i++) {
      const wy = h * (0.58 + i * 0.045);
      const offset = Math.sin(t * 2 + i) * 16;
      ctx.beginPath();
      ctx.moveTo(w * 0.1 + offset, wy);
      ctx.quadraticCurveTo(w * 0.3 + offset, wy - 6, w * 0.55 + offset, wy);
      ctx.stroke();
    }

    // Palm silhouette on left
    ctx.strokeStyle = '#3F271E';
    ctx.lineWidth = 14;
    ctx.beginPath();
    ctx.moveTo(w * 0.1, h * 0.78);
    ctx.quadraticCurveTo(w * 0.14, h * 0.46, w * 0.18, h * 0.24);
    ctx.stroke();
    ctx.fillStyle = '#15803D';
    for (let a = 0; a < 5; a++) {
      ctx.save();
      ctx.translate(w * 0.18, h * 0.24);
      ctx.rotate(-1.3 + a * 0.65);
      ctx.beginPath();
      ctx.ellipse(38, 0, 42, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (env === 'market' || env === 'cafe') {
    // Street market / cafe storefronts with awnings & warm hanging lights
    const stallColors = ['#B91C1C', '#0369A1', '#D97706', '#047857'];
    for (let i = 0; i < 4; i++) {
      const sx = w * (0.04 + i * 0.24);
      const sw = w * 0.21;
      ctx.fillStyle = '#1E293B';
      drawRoundedRect(ctx, sx, h * 0.34, sw, h * 0.42, 6);
      ctx.fill();

      // Warm lit interior window
      ctx.fillStyle = 'rgba(253, 224, 71, 0.35)';
      drawRoundedRect(ctx, sx + 14, h * 0.48, sw - 28, h * 0.18, 4);
      ctx.fill();

      // Striped awning
      ctx.fillStyle = stallColors[i % stallColors.length];
      drawRoundedRect(ctx, sx - 6, h * 0.32, sw + 12, h * 0.08, 6);
      ctx.fill();
    }

    // String lanterns overhead
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.7)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, h * 0.18);
    ctx.quadraticCurveTo(w * 0.5, h * 0.26, w, h * 0.16);
    ctx.stroke();
    for (let i = 1; i < 8; i++) {
      const lx = (w * i) / 8;
      const ly = h * 0.215 + Math.sin(i * 0.8) * 6;
      ctx.fillStyle = i % 2 === 0 ? '#FBBF24' : '#FB7185';
      ctx.beginPath();
      ctx.arc(lx, ly, 8, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (env === 'station') {
    // Arched train station canopy, clock & distant rail line
    ctx.strokeStyle = 'rgba(30, 41, 59, 0.75)';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.65, w * 0.46, Math.PI, 0);
    ctx.stroke();

    // Vintage station clock
    ctx.fillStyle = '#F8FAFC';
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.26, 28, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(w * 0.5, h * 0.26);
    ctx.lineTo(w * 0.5, h * 0.26 - 16);
    ctx.moveTo(w * 0.5, h * 0.26);
    ctx.lineTo(w * 0.5 + 12, h * 0.26);
    ctx.stroke();
  } else if (env === 'mountain') {
    // Layered alpine mountain peaks with snow caps
    const drawPeak = (px: number, py: number, pw: number, color: string) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(px - pw / 2, h * 0.76);
      ctx.lineTo(px, py);
      ctx.lineTo(px + pw / 2, h * 0.76);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = 'rgba(248, 250, 252, 0.8)';
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px - pw * 0.14, py + (h * 0.76 - py) * 0.28);
      ctx.lineTo(px + pw * 0.14, py + (h * 0.76 - py) * 0.28);
      ctx.closePath();
      ctx.fill();
    };
    drawPeak(w * 0.25, h * 0.26, w * 0.5, '#334155');
    drawPeak(w * 0.72, h * 0.22, w * 0.56, '#1E293B');
    drawPeak(w * 0.5, h * 0.34, w * 0.44, '#475569');
  } else if (env === 'city') {
    const buildings = [0.04, 0.19, 0.35, 0.53, 0.7, 0.85];
    buildings.forEach((bx, idx) => {
      const bw = w * 0.145;
      const bh = h * (0.28 + ((idx * 17) % 24) / 100);
      ctx.fillStyle = idx % 2 === 0 ? '#1E293B' : '#0F172A';
      ctx.fillRect(bx * w, h * 0.76 - bh, bw, bh);
      ctx.fillStyle = 'rgba(253, 224, 71, 0.4)';
      for (let wy = h * 0.76 - bh + 20; wy < h * 0.72; wy += 28) {
        for (let wx = bx * w + 16; wx < bx * w + bw - 18; wx += 26) {
          ctx.fillRect(wx, wy, 9, 13);
        }
      }
    });
  } else {
    // Rolling painted hills / park / village horizon
    ctx.fillStyle = 'rgba(15, 23, 42, 0.16)';
    ctx.beginPath();
    ctx.moveTo(0, h * 0.72);
    ctx.lineTo(w * 0.22, h * 0.58);
    ctx.lineTo(w * 0.45, h * 0.68);
    ctx.lineTo(w * 0.74, h * 0.54);
    ctx.lineTo(w, h * 0.66);
    ctx.lineTo(w, h);
    ctx.lineTo(0, h);
    ctx.closePath();
    ctx.fill();
  }

  // Drifting clouds (day/sunset)
  if (spec.timeOfDay !== 'night' && env !== 'classroom') {
    ctx.fillStyle = 'rgba(255,255,255,0.42)';
    for (let i = 0; i < 3; i++) {
      const cx = ((w * (0.15 + i * 0.35) + t * (8 + i * 3)) % (w + 220)) - 110;
      const cy = h * (0.16 + (i % 2) * 0.08);
      ctx.beginPath();
      ctx.ellipse(cx, cy, 52, 16, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 28, cy - 8, 42, 18, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Ground plane
  const groundGrad = ctx.createLinearGradient(0, h * 0.73, 0, h);
  groundGrad.addColorStop(0, spec.groundColor || '#334155');
  groundGrad.addColorStop(1, '#090D16');
  ctx.fillStyle = groundGrad;
  ctx.fillRect(0, h * 0.74, w, h * 0.26);

  drawWeatherEffect(ctx, spec.weatherEffect || 'none', w, h, t);
}

function drawProceduralBackdrop(
  ctx: CanvasRenderingContext2D,
  backdropId: BackdropId,
  w: number,
  h: number,
  t: number,
) {
  const meta = BACKDROP_ASSETS[backdropId] ?? BACKDROP_ASSETS.sunny_park;
  drawCustomEnvironment(
    ctx,
    {
      locationName: meta.labelEn,
      environmentType: backdropId === 'city_rooftop' ? 'city' : 'park',
      timeOfDay: backdropId === 'city_rooftop' ? 'sunset' : 'noon',
      skyTop: meta.skyTop,
      skyBottom: meta.skyBottom,
      groundColor: meta.groundColor,
      accentColor: '#F59E0B',
      weatherEffect: 'none',
    },
    w,
    h,
    t,
  );
}

function drawFloatingProp(
  ctx: CanvasRenderingContext2D,
  propLabel: string,
  cx: number,
  cy: number,
  scale: number,
  t: number,
  inkColor: string,
  strokeWidth: number,
) {
  const key = (propLabel || '').toLowerCase();
  if (!key || key === 'none') return;

  const bob = Math.sin(t * 2.2) * 7 * scale;
  ctx.save();
  ctx.translate(cx, cy + bob);
  ctx.scale(scale, scale);
  ctx.lineWidth = strokeWidth;
  ctx.strokeStyle = inkColor;
  ctx.lineJoin = 'round';

  if (key.includes('lantern')) {
    const aura = ctx.createRadialGradient(0, 2, 4, 0, 2, 46);
    aura.addColorStop(0, 'rgba(253, 224, 71, 0.48)');
    aura.addColorStop(1, 'rgba(253, 224, 71, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.arc(0, 2, 46, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#573218';
    drawRoundedRect(ctx, -16, -24, 32, 7, 3);
    ctx.fill();
    ctx.stroke();

    const glassGrad = ctx.createLinearGradient(-13, -17, 13, 19);
    glassGrad.addColorStop(0, '#FEF08A');
    glassGrad.addColorStop(0.6, '#F59E0B');
    glassGrad.addColorStop(1, '#B45309');
    ctx.fillStyle = glassGrad;
    drawRoundedRect(ctx, -13, -17, 26, 36, 6);
    ctx.fill();
    ctx.stroke();
  } else if (key.includes('rocket')) {
    ctx.rotate(-0.28);
    const hullGrad = ctx.createLinearGradient(-14, -26, 14, 20);
    hullGrad.addColorStop(0, '#F8FAFC');
    hullGrad.addColorStop(0.55, '#E2E8F0');
    hullGrad.addColorStop(1, '#94A3B8');
    ctx.fillStyle = hullGrad;
    ctx.beginPath();
    ctx.moveTo(0, -32);
    ctx.quadraticCurveTo(17, -6, 13, 20);
    ctx.lineTo(-13, 20);
    ctx.quadraticCurveTo(-17, -6, 0, -32);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0EA5E9';
    ctx.beginPath();
    ctx.arc(0, -4, 6.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (key.includes('gear')) {
    ctx.rotate(t * 0.9);
    const metalGrad = ctx.createLinearGradient(-22, -22, 22, 22);
    metalGrad.addColorStop(0, '#CBD5E1');
    metalGrad.addColorStop(0.5, '#64748B');
    metalGrad.addColorStop(1, '#334155');
    ctx.fillStyle = metalGrad;
    for (let i = 0; i < 8; i++) {
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-4.5, -24, 9, 48);
    }
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(0, 0, 6.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (key.includes('book')) {
    const coverGrad = ctx.createLinearGradient(-22, -16, 22, 16);
    coverGrad.addColorStop(0, '#38BDF8');
    coverGrad.addColorStop(1, '#0369A1');
    ctx.fillStyle = coverGrad;
    drawRoundedRect(ctx, -22, -16, 44, 32, 4);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(-16, -11, 32, 22);
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.lineTo(0, 11);
    ctx.stroke();
  } else if (key.includes('leaf')) {
    const leafGrad = ctx.createLinearGradient(-18, 12, 22, -18);
    leafGrad.addColorStop(0, '#15803D');
    leafGrad.addColorStop(1, '#4ADE80');
    ctx.fillStyle = leafGrad;
    ctx.beginPath();
    ctx.moveTo(-20, 14);
    ctx.quadraticCurveTo(-12, -22, 22, -18);
    ctx.quadraticCurveTo(14, 20, -20, 14);
    ctx.fill();
    ctx.stroke();
  } else {
    const starGrad = ctx.createLinearGradient(-18, -18, 18, 18);
    starGrad.addColorStop(0, '#FEF08A');
    starGrad.addColorStop(1, '#D97706');
    ctx.fillStyle = starGrad;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? 20 : 9;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

export function drawConsistentCharacter(
  ctx: CanvasRenderingContext2D,
  character: CharacterPreset,
  stylePreset: StylePreset,
  x: number,
  y: number,
  scale: number,
  action: SceneItem['action'],
  expression: SceneItem['expression'],
  t: number,
  mouthOpen: number,
  backdropId?: BackdropId,
  facing: SceneItem['facing'] = 'front',
  scene?: SceneItem,
) {
  ctx.save();
  ctx.translate(x, y);

  let bounceY = Math.sin(t * 2.5) * 2.5;
  let leanAngle = 0;
  let walkCycle = 0;

  if (action === 'jump') {
    const jumpPhase = Math.abs(Math.sin(t * 4.0));
    bounceY = -jumpPhase * 36;
  } else if (action === 'walk') {
    walkCycle = Math.sin(t * 6.8);
    bounceY = -Math.abs(walkCycle) * 5.5;
    leanAngle = 0.035;
  } else if (action === 'wave') {
    bounceY = Math.sin(t * 3.5) * 3;
    leanAngle = -0.025;
  } else if (action === 'point') {
    leanAngle = 0.04;
  } else if (action === 'talk') {
    bounceY = Math.sin(t * 4.2) * 2;
  }

  const dirFlip = facing === 'left' ? -1 : 1;
  ctx.translate(0, bounceY * scale);
  ctx.scale(scale * dirFlip, scale);
  ctx.rotate(leanAngle);

  const ink = stylePreset.inkColor;
  const sw = stylePreset.strokeWidth;
  const rimColor = scene
    ? getRimLightColor(scene)
    : getRimLightColor({ backdropId: backdropId ?? 'folk_village' } as SceneItem);
  ctx.lineWidth = sw;
  ctx.strokeStyle = ink;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Soft realistic ground contact shadow
  ctx.save();
  const shadowGrad = ctx.createRadialGradient(
    0,
    152 - bounceY * 0.4,
    8,
    0,
    152 - bounceY * 0.4,
    62,
  );
  shadowGrad.addColorStop(0, 'rgba(6, 8, 14, 0.52)');
  shadowGrad.addColorStop(1, 'rgba(6, 8, 14, 0)');
  ctx.fillStyle = shadowGrad;
  ctx.beginPath();
  ctx.ellipse(0, 152 - bounceY * 0.4, 62, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  if (character.accessory === 'cape') {
    const capeGrad = ctx.createLinearGradient(-44, -22, 44, 118);
    capeGrad.addColorStop(0, shadeHex(character.accentColor, 18));
    capeGrad.addColorStop(1, shadeHex(character.accentColor, -48));
    ctx.fillStyle = capeGrad;
    ctx.beginPath();
    ctx.moveTo(-34, -22);
    ctx.quadraticCurveTo(-58 + Math.sin(t * 2.5) * 7, 52, -46, 112);
    ctx.lineTo(46, 112);
    ctx.quadraticCurveTo(58 + Math.sin(t * 2.5) * 7, 52, 34, -22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  const leftLegAngle = action === 'walk' ? walkCycle * 0.32 : 0.03;
  const rightLegAngle = action === 'walk' ? -walkCycle * 0.32 : -0.03;

  const drawLeg = (lx: number, angle: number, isBack: boolean) => {
    ctx.save();
    ctx.translate(lx, 62);
    ctx.rotate(angle);

    const pantGrad = ctx.createLinearGradient(-15, 0, 15, 74);
    pantGrad.addColorStop(0, shadeHex(character.secondaryColor, isBack ? -24 : 8));
    pantGrad.addColorStop(1, shadeHex(character.secondaryColor, isBack ? -52 : -30));
    ctx.fillStyle = pantGrad;
    ctx.beginPath();
    ctx.moveTo(-14, 0);
    ctx.lineTo(14, 0);
    ctx.lineTo(11, 70);
    ctx.lineTo(-11, 70);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-8, 36);
    ctx.quadraticCurveTo(0, 39, 8, 36);
    ctx.stroke();

    const shoeGrad = ctx.createLinearGradient(-12, 66, 16, 86);
    shoeGrad.addColorStop(0, shadeHex(character.accentColor, 15));
    shoeGrad.addColorStop(1, shadeHex(character.accentColor, -35));
    ctx.fillStyle = shoeGrad;
    ctx.beginPath();
    ctx.moveTo(-12, 66);
    ctx.lineTo(12, 66);
    ctx.quadraticCurveTo(22, 76, 20, 86);
    ctx.lineTo(-14, 86);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#E2E8F0';
    drawRoundedRect(ctx, -14, 82, 34, 6, 3);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  drawLeg(-17, leftLegAngle, true);
  drawLeg(17, rightLegAngle, false);

  const drawArm = (
    ax: number,
    ay: number,
    upperAngle: number,
    forearmBend: number,
    isBack: boolean,
  ) => {
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(upperAngle);

    const sleeveGrad = ctx.createLinearGradient(-11, 0, 11, 36);
    sleeveGrad.addColorStop(0, shadeHex(character.primaryColor, isBack ? -20 : 18));
    sleeveGrad.addColorStop(1, shadeHex(character.primaryColor, isBack ? -45 : -20));
    ctx.fillStyle = sleeveGrad;
    drawRoundedRect(ctx, -10, -4, 20, 36, 9);
    ctx.fill();
    ctx.stroke();

    ctx.translate(0, 29);
    ctx.rotate(forearmBend);
    const armSkin = ctx.createLinearGradient(-8, 0, 8, 30);
    armSkin.addColorStop(0, shadeHex(character.skinColor, isBack ? -18 : 10));
    armSkin.addColorStop(1, shadeHex(character.skinColor, isBack ? -38 : -16));
    ctx.fillStyle = armSkin;
    ctx.beginPath();
    ctx.moveTo(-7.5, 0);
    ctx.lineTo(7.5, 0);
    ctx.lineTo(6, 28);
    ctx.lineTo(-6, 28);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = shadeHex(character.skinColor, isBack ? -15 : 8);
    ctx.beginPath();
    ctx.ellipse(0, 33, 7.5, 8.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  const leftUpper =
    action === 'jump'
      ? -2.2
      : action === 'walk'
        ? -walkCycle * 0.42
        : action === 'talk'
          ? 0.25 + Math.sin(t * 5) * 0.16
          : 0.16 + Math.sin(t * 2) * 0.04;
  const leftFore = action === 'talk' ? -0.45 : -0.18;
  drawArm(-37, -16, leftUpper, leftFore, true);

  const torsoGrad = ctx.createLinearGradient(-36, -24, 38, 66);
  torsoGrad.addColorStop(0, shadeHex(character.primaryColor, 22));
  torsoGrad.addColorStop(0.55, character.primaryColor);
  torsoGrad.addColorStop(1, shadeHex(character.primaryColor, -42));
  ctx.fillStyle = torsoGrad;

  ctx.beginPath();
  ctx.moveTo(-36, -18);
  ctx.quadraticCurveTo(-18, -28, 0, -28);
  ctx.quadraticCurveTo(18, -28, 36, -18);
  ctx.lineTo(31, 34);
  ctx.lineTo(27, 66);
  ctx.lineTo(-27, 66);
  ctx.lineTo(-31, 34);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.save();
  ctx.strokeStyle = rimColor;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(-33, -16);
  ctx.quadraticCurveTo(-16, -26, 2, -26);
  ctx.stroke();
  ctx.restore();

  if (character.species === 'robot') {
    ctx.fillStyle = '#0F172A';
    drawRoundedRect(ctx, -20, -4, 40, 28, 7);
    ctx.fill();
    ctx.stroke();
    const coreGlow = ctx.createRadialGradient(0, 10, 2, 0, 10, 14);
    coreGlow.addColorStop(0, '#7DD3FC');
    coreGlow.addColorStop(1, '#0284C7');
    ctx.fillStyle = coreGlow;
    ctx.beginPath();
    ctx.arc(0, 10, 8, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#F1F5F9';
    ctx.beginPath();
    ctx.moveTo(-12, -26);
    ctx.lineTo(12, -26);
    ctx.lineTo(0, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = ink;
    ctx.beginPath();
    ctx.moveTo(-13, -25);
    ctx.lineTo(-18, -2);
    ctx.lineTo(0, 8);
    ctx.lineTo(18, -2);
    ctx.lineTo(13, -25);
    ctx.moveTo(0, 8);
    ctx.lineTo(0, 60);
    ctx.stroke();

    ctx.fillStyle = '#1E293B';
    drawRoundedRect(ctx, -28, 52, 56, 10, 3);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = character.secondaryColor;
    drawRoundedRect(ctx, -7, 51, 14, 12, 2);
    ctx.fill();
    ctx.stroke();
  }

  const neckGrad = ctx.createLinearGradient(0, -46, 0, -24);
  neckGrad.addColorStop(0, shadeHex(character.skinColor, -34));
  neckGrad.addColorStop(1, character.skinColor);
  ctx.fillStyle = neckGrad;
  drawRoundedRect(ctx, -11, -46, 22, 24, 6);
  ctx.fill();
  ctx.stroke();

  if (character.accessory === 'scarf') {
    const scarfGrad = ctx.createLinearGradient(-26, -32, 26, 4);
    scarfGrad.addColorStop(0, shadeHex(character.accentColor, 18));
    scarfGrad.addColorStop(1, shadeHex(character.accentColor, -32));
    ctx.fillStyle = scarfGrad;
    drawRoundedRect(ctx, -25, -33, 50, 15, 7);
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, 8, -22, 14, 34, 5);
    ctx.fill();
    ctx.stroke();
  }

  let rightUpper = -0.18 - Math.sin(t * 2) * 0.04;
  let rightFore = -0.22;
  if (action === 'wave') {
    rightUpper = -2.1;
    rightFore = -0.45 + Math.sin(t * 8.5) * 0.35;
  } else if (action === 'point') {
    rightUpper = -1.35;
    rightFore = -0.15 + Math.sin(t * 3) * 0.06;
  } else if (action === 'jump') {
    rightUpper = 2.2;
    rightFore = 0.25;
  } else if (action === 'walk') {
    rightUpper = walkCycle * 0.42;
    rightFore = -0.35;
  } else if (action === 'talk') {
    rightUpper = -0.55 + Math.sin(t * 6.2) * 0.22;
    rightFore = -0.75 + Math.cos(t * 6.2) * 0.2;
  }
  drawArm(37, -16, rightUpper, rightFore, false);

  ctx.save();
  const headTilt =
    expression === 'curious' || expression === 'thinking'
      ? -0.06
      : action === 'talk'
        ? Math.sin(t * 3.8) * 0.025
        : 0;
  ctx.translate(0, -82);
  ctx.rotate(headTilt);

  if (character.species === 'cat') {
    const earGrad = ctx.createLinearGradient(-44, -68, -14, -22);
    earGrad.addColorStop(0, shadeHex(character.hairColor, 18));
    earGrad.addColorStop(1, shadeHex(character.hairColor, -28));
    ctx.fillStyle = earGrad;
    [-1, 1].forEach((dir) => {
      ctx.beginPath();
      ctx.moveTo(dir * 38, -22);
      ctx.lineTo(dir * 48, -68);
      ctx.lineTo(dir * 14, -44);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = 'rgba(251, 146, 150, 0.55)';
      ctx.beginPath();
      ctx.moveTo(dir * 35, -27);
      ctx.lineTo(dir * 42, -56);
      ctx.lineTo(dir * 20, -41);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = earGrad;
    });
  } else if (character.species === 'robot') {
    ctx.strokeStyle = ink;
    ctx.beginPath();
    ctx.moveTo(0, -48);
    ctx.lineTo(0, -68);
    ctx.stroke();
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.arc(0, -72, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    [-1, 1].forEach((dir) => {
      ctx.fillStyle = shadeHex(character.skinColor, -14);
      ctx.beginPath();
      ctx.ellipse(dir * 40, 2, 7.5, 13, dir * 0.12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    });
  }

  if (character.species === 'girl') {
    const backHair = ctx.createLinearGradient(0, -44, 0, 56);
    backHair.addColorStop(0, character.hairColor);
    backHair.addColorStop(1, shadeHex(character.hairColor, -26));
    ctx.fillStyle = backHair;
    ctx.beginPath();
    ctx.moveTo(-42, -16);
    ctx.quadraticCurveTo(-54, 24, -40, 52);
    ctx.lineTo(40, 52);
    ctx.quadraticCurveTo(54, 24, 42, -16);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  const skinGrad = ctx.createRadialGradient(-10, -14, 6, 0, 0, 54);
  skinGrad.addColorStop(0, shadeHex(character.skinColor, 16));
  skinGrad.addColorStop(0.7, character.skinColor);
  skinGrad.addColorStop(1, shadeHex(character.skinColor, -26));
  ctx.fillStyle = skinGrad;

  if (character.species === 'robot') {
    const roboHead = ctx.createLinearGradient(-44, -48, 44, 38);
    roboHead.addColorStop(0, '#F1F5F9');
    roboHead.addColorStop(0.55, '#CBD5E1');
    roboHead.addColorStop(1, '#64748B');
    ctx.fillStyle = roboHead;
    ctx.beginPath();
    ctx.moveTo(-38, -46);
    ctx.quadraticCurveTo(0, -54, 38, -46);
    ctx.lineTo(44, 6);
    ctx.quadraticCurveTo(40, 34, 16, 40);
    ctx.lineTo(-16, 40);
    ctx.quadraticCurveTo(-40, 34, -44, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#090D16';
    drawRoundedRect(ctx, -35, -24, 70, 36, 12);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(-40, -18);
    ctx.bezierCurveTo(-42, -52, 42, -52, 40, -18);
    ctx.lineTo(38, 12);
    ctx.quadraticCurveTo(32, 34, 13, 42);
    ctx.quadraticCurveTo(0, 46, -13, 42);
    ctx.quadraticCurveTo(-32, 34, -38, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.save();
  ctx.strokeStyle = rimColor;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-38, -14);
  ctx.quadraticCurveTo(-36, -42, 0, -44);
  ctx.stroke();
  ctx.restore();

  if (character.species === 'cat') {
    const muzzleGrad = ctx.createRadialGradient(0, 16, 2, 0, 16, 24);
    muzzleGrad.addColorStop(0, '#FFF7ED');
    muzzleGrad.addColorStop(1, 'rgba(255, 247, 237, 0.25)');
    ctx.fillStyle = muzzleGrad;
    ctx.beginPath();
    ctx.ellipse(0, 16, 22, 15, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  if (character.species === 'boy' || character.species === 'girl') {
    const hairGrad = ctx.createLinearGradient(-36, -54, 36, -6);
    hairGrad.addColorStop(0, shadeHex(character.hairColor, 26));
    hairGrad.addColorStop(0.6, character.hairColor);
    hairGrad.addColorStop(1, shadeHex(character.hairColor, -22));
    ctx.fillStyle = hairGrad;

    ctx.beginPath();
    ctx.moveTo(-42, -8);
    ctx.bezierCurveTo(-46, -58, 46, -58, 42, -8);
    ctx.lineTo(36, -22);
    ctx.quadraticCurveTo(20, -10, 10, -26);
    ctx.quadraticCurveTo(-4, -8, -18, -26);
    ctx.quadraticCurveTo(-30, -14, -38, -20);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.save();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.22)';
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(0, -24, 32, Math.PI * 1.18, Math.PI * 1.72);
    ctx.stroke();
    ctx.restore();
  }

  const blink = t % 3.6 > 3.45;
  const eyeY = -6;
  const drawSemiRealEye = (ex: number, dir: number) => {
    if (blink) {
      ctx.strokeStyle = ink;
      ctx.lineWidth = Math.max(1.8, sw);
      ctx.beginPath();
      ctx.moveTo(ex - 9, eyeY);
      ctx.quadraticCurveTo(ex, eyeY + 3, ex + 9, eyeY);
      ctx.stroke();
      return;
    }

    if (character.species === 'robot') {
      const visorEye = ctx.createRadialGradient(ex, eyeY, 1, ex, eyeY, 9);
      visorEye.addColorStop(0, '#E0F2FE');
      visorEye.addColorStop(0.55, '#38BDF8');
      visorEye.addColorStop(1, '#0284C7');
      ctx.fillStyle = visorEye;
      ctx.beginPath();
      ctx.ellipse(
        ex,
        eyeY,
        9.5,
        expression === 'surprised' || expression === 'excited' ? 9 : 6.8,
        0,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    } else {
      ctx.save();
      ctx.strokeStyle = 'rgba(60, 35, 25, 0.45)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.arc(ex, eyeY - 1, 11, Math.PI * 1.15, Math.PI * 1.85);
      ctx.stroke();
      ctx.restore();

      ctx.fillStyle = '#F8FAFC';
      ctx.beginPath();
      ctx.moveTo(ex - 10, eyeY + 1);
      ctx.quadraticCurveTo(ex, eyeY - 9, ex + 10, eyeY + 1);
      ctx.quadraticCurveTo(ex, eyeY + 8, ex - 10, eyeY + 1);
      ctx.closePath();
      ctx.fill();

      const gazeX = expression === 'curious' ? 1.8 : 0;
      const irisColor = character.species === 'cat' ? '#D97706' : '#3F271E';
      const irisGrad = ctx.createRadialGradient(ex + gazeX, eyeY, 1, ex + gazeX, eyeY, 5.5);
      irisGrad.addColorStop(0, '#0F172A');
      irisGrad.addColorStop(0.55, irisColor);
      irisGrad.addColorStop(1, '#18181B');
      ctx.fillStyle = irisGrad;
      ctx.beginPath();
      ctx.arc(ex + gazeX, eyeY + 0.5, 5.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = ink;
      ctx.lineWidth = Math.max(1.8, sw * 1.15);
      ctx.beginPath();
      ctx.moveTo(ex - 10.5 * dir, eyeY + 1);
      ctx.quadraticCurveTo(ex, eyeY - 9.5, ex + 10.5 * dir, eyeY + 1);
      ctx.stroke();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ex + gazeX - 1.8, eyeY - 1.8, 1.8, 0, Math.PI * 2);
      ctx.arc(ex + gazeX + 1.6, eyeY + 1.5, 0.9, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  drawSemiRealEye(-17, -1);
  drawSemiRealEye(17, 1);

  if (character.species !== 'robot') {
    ctx.strokeStyle = character.hairColor;
    ctx.lineWidth = 2.6;
    const browY = expression === 'surprised' || expression === 'excited' ? -20 : -17;
    const tilt = expression === 'thinking' || expression === 'curious' ? 3 : 0;
    ctx.beginPath();
    ctx.moveTo(-27, browY + tilt);
    ctx.quadraticCurveTo(-17, browY - 3, -7, browY - tilt * 0.5);
    ctx.moveTo(7, browY);
    ctx.quadraticCurveTo(17, browY - 3, 27, browY);
    ctx.stroke();
    ctx.lineWidth = sw;
    ctx.strokeStyle = ink;
  }

  if (character.species === 'cat') {
    ctx.fillStyle = '#FB7185';
    ctx.beginPath();
    ctx.moveTo(-5, 6);
    ctx.lineTo(5, 6);
    ctx.lineTo(0, 12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (character.species !== 'robot') {
    ctx.save();
    ctx.strokeStyle = 'rgba(90, 50, 35, 0.45)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-1, -4);
    ctx.lineTo(-2.5, 9);
    ctx.quadraticCurveTo(0, 12, 3.5, 9.5);
    ctx.stroke();
    ctx.restore();
  }

  ctx.fillStyle = 'rgba(244, 114, 114, 0.16)';
  ctx.beginPath();
  ctx.ellipse(-22, 10, 9, 5, 0, 0, Math.PI * 2);
  ctx.ellipse(22, 10, 9, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  const mouthY = 24;
  const openAmt = Math.max(0, Math.min(1, mouthOpen));
  if (character.species === 'robot') {
    ctx.strokeStyle = '#38BDF8';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    const waveAmp = openAmt > 0.1 ? 5 * openAmt : 1.5;
    ctx.moveTo(-14, mouthY);
    ctx.quadraticCurveTo(-7, mouthY - waveAmp, 0, mouthY);
    ctx.quadraticCurveTo(7, mouthY + waveAmp, 14, mouthY);
    ctx.stroke();
    ctx.strokeStyle = ink;
    ctx.lineWidth = sw;
  } else if (openAmt > 0.12) {
    ctx.fillStyle = '#7F1D1D';
    ctx.beginPath();
    ctx.ellipse(0, mouthY + 1, 9.5, 2.5 + openAmt * 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#F8FAFC';
    ctx.fillRect(-5.5, mouthY - 1.5 - openAmt * 2, 11, 2.4);
  } else if (expression === 'surprised') {
    ctx.fillStyle = '#7F1D1D';
    ctx.beginPath();
    ctx.ellipse(0, mouthY + 1, 5, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (expression === 'thinking' || expression === 'curious') {
    ctx.strokeStyle = 'rgba(90, 45, 38, 0.85)';
    ctx.beginPath();
    ctx.moveTo(-8, mouthY + 1);
    ctx.quadraticCurveTo(1, mouthY - 1.5, 8, mouthY + 1);
    ctx.stroke();
  } else {
    ctx.strokeStyle = 'rgba(90, 45, 38, 0.9)';
    ctx.beginPath();
    ctx.moveTo(-10, mouthY - 1);
    ctx.quadraticCurveTo(0, mouthY + 5, 10, mouthY - 1);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(90, 45, 38, 0.3)';
    ctx.beginPath();
    ctx.moveTo(-5, mouthY + 5.5);
    ctx.quadraticCurveTo(0, mouthY + 7, 5, mouthY + 5.5);
    ctx.stroke();
  }

  if (character.accessory === 'glasses') {
    ctx.strokeStyle = '#1E293B';
    ctx.lineWidth = 1.8;
    drawRoundedRect(ctx, -30, eyeY - 9, 24, 17, 6);
    ctx.stroke();
    drawRoundedRect(ctx, 6, eyeY - 9, 24, 17, 6);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-6, eyeY - 1);
    ctx.lineTo(6, eyeY - 1);
    ctx.stroke();
    ctx.fillStyle = 'rgba(186, 230, 253, 0.14)';
    drawRoundedRect(ctx, -30, eyeY - 9, 24, 17, 6);
    ctx.fill();
    drawRoundedRect(ctx, 6, eyeY - 9, 24, 17, 6);
    ctx.fill();
  }

  if (character.accessory === 'headphones') {
    ctx.strokeStyle = character.accentColor;
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, -8, 46, Math.PI * 1.04, Math.PI * 1.96);
    ctx.stroke();
    ctx.fillStyle = character.accentColor;
    ctx.strokeStyle = ink;
    ctx.lineWidth = sw;
    drawRoundedRect(ctx, -50, -16, 11, 28, 5);
    ctx.fill();
    ctx.stroke();
    drawRoundedRect(ctx, 39, -16, 11, 28, 5);
    ctx.fill();
    ctx.stroke();
  }

  if (character.accessory === 'hat') {
    const hatGrad = ctx.createLinearGradient(-42, -52, 42, -26);
    hatGrad.addColorStop(0, shadeHex(character.primaryColor, 18));
    hatGrad.addColorStop(1, shadeHex(character.primaryColor, -34));
    ctx.fillStyle = hatGrad;
    ctx.strokeStyle = ink;
    ctx.lineWidth = sw;
    drawRoundedRect(ctx, -44, -36, 88, 10, 5);
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, -34, 28, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
  ctx.restore();
}

export function renderCartoonFrame(params: RenderFrameParams): void {
  const {
    ctx,
    width,
    height,
    scene,
    character,
    stylePreset,
    aspectRatio,
    showSubtitles,
    sceneElapsedSec,
    globalTimeSec,
    mouthOpen,
    backdropImages,
  } = params;

  const progress = Math.max(0, Math.min(1, sceneElapsedSec / Math.max(0.5, scene.durationSec)));

  ctx.clearRect(0, 0, width, height);

  let camScale = 1.04;
  let camX = 0;
  let camY = 0;
  if (scene.camera === 'zoom-in') {
    camScale = 1.02 + progress * 0.14;
  } else if (scene.camera === 'closeup') {
    camScale = 1.24;
    camY = height * 0.06;
  } else if (scene.camera === 'medium') {
    camScale = 1.12;
  } else if (scene.camera === 'pan-left') {
    camScale = 1.12;
    camX = (0.5 - progress) * width * 0.08;
  } else if (scene.camera === 'pan-right') {
    camScale = 1.12;
    camX = (progress - 0.5) * width * 0.08;
  }

  ctx.save();
  ctx.filter = stylePreset.filterCss;
  ctx.translate(width / 2 + camX, height / 2 + camY);
  ctx.scale(camScale, camScale);
  ctx.translate(-width / 2, -height / 2);

  const bgMeta = BACKDROP_ASSETS[scene.backdropId];
  const img =
    scene.backdropId !== 'custom_scene' && bgMeta?.imageUrl
      ? backdropImages[bgMeta.imageUrl]
      : undefined;

  if (img && img.complete && img.naturalWidth > 0) {
    const imgRatio = img.naturalWidth / img.naturalHeight;
    const canvasRatio = width / height;
    let drawW = width;
    let drawH = height;
    if (imgRatio > canvasRatio) {
      drawH = height;
      drawW = height * imgRatio;
    } else {
      drawW = width;
      drawH = width / imgRatio;
    }
    ctx.drawImage(img, (width - drawW) / 2, (height - drawH) / 2, drawW, drawH);

    const vignette = ctx.createLinearGradient(0, height * 0.45, 0, height);
    vignette.addColorStop(0, 'rgba(13,16,23,0)');
    vignette.addColorStop(1, 'rgba(13,16,23,0.48)');
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, width, height);

    if (scene.customBackdrop?.weatherEffect) {
      drawWeatherEffect(ctx, scene.customBackdrop.weatherEffect, width, height, globalTimeSec);
    }
  } else if (scene.customBackdrop) {
    drawCustomEnvironment(ctx, scene.customBackdrop, width, height, globalTimeSec);
  } else {
    drawProceduralBackdrop(ctx, scene.backdropId, width, height, globalTimeSec);
  }

  if (
    !scene.customBackdrop &&
    (scene.backdropId === 'forest_camp' || scene.backdropId === 'cosmic_space')
  ) {
    drawWeatherEffect(
      ctx,
      scene.backdropId === 'forest_camp' ? 'fireflies' : 'stars',
      width,
      height,
      globalTimeSec,
    );
  }

  const charScale =
    aspectRatio === '9:16'
      ? (width / 720) * 1.42
      : (height / 720) * 1.46;

  // Interpolate character horizontal movement across scene
  const startNorm = typeof scene.startX === 'number' ? scene.startX : 0.48;
  const endNorm = typeof scene.endX === 'number' ? scene.endX : startNorm;
  const eased = progress * progress * (3 - 2 * progress);
  const currentNormX = startNorm + (endNorm - startNorm) * eased;
  const walkSway =
    scene.action === 'walk' && Math.abs(endNorm - startNorm) < 0.02
      ? Math.sin(globalTimeSec * 1.35) * (width * 0.06)
      : 0;

  const charX = width * currentNormX + walkSway;
  const charY = height * (aspectRatio === '9:16' ? 0.59 : 0.62);
  const effectiveFacing =
    scene.facing ??
    (endNorm < startNorm - 0.04 ? 'left' : endNorm > startNorm + 0.04 ? 'right' : 'front');

  drawConsistentCharacter(
    ctx,
    character,
    stylePreset,
    charX,
    charY,
    charScale,
    scene.action,
    scene.expression,
    globalTimeSec,
    mouthOpen,
    scene.backdropId,
    effectiveFacing,
    scene,
  );

  const propOffsetX = effectiveFacing === 'left' ? -148 : 148;
  drawFloatingProp(
    ctx,
    scene.propLabel,
    charX + propOffsetX * charScale * 0.72,
    charY - 82 * charScale * 0.72,
    charScale * 0.76,
    globalTimeSec,
    stylePreset.inkColor,
    stylePreset.strokeWidth,
  );

  ctx.restore();

  if (stylePreset.shadingMode === 'halftone') {
    ctx.fillStyle = 'rgba(245, 158, 11, 0.03)';
    ctx.fillRect(0, 0, width, height);
  }

  if (showSubtitles && scene.subtitle.trim()) {
    ctx.save();
    const fontSize = aspectRatio === '9:16' ? 28 : 26;
    ctx.font = `600 ${fontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
    const maxTextWidth = width * 0.82;
    const words = scene.subtitle.trim().split(/\s+/);
    const lines: string[] = [];
    let currentLine = '';

    for (const word of words) {
      const testLine = currentLine ? `${currentLine} ${word}` : word;
      if (ctx.measureText(testLine).width <= maxTextWidth) {
        currentLine = testLine;
      } else {
        if (currentLine) lines.push(currentLine);
        currentLine = word;
      }
    }
    if (currentLine) lines.push(currentLine);

    const lineHeight = fontSize * 1.32;
    const boxPadX = 28;
    const boxPadY = 14;
    const boxW = Math.min(
      width * 0.88,
      Math.max(...lines.map((l) => ctx.measureText(l).width)) + boxPadX * 2,
    );
    const boxH = lines.length * lineHeight + boxPadY * 2;
    const boxX = (width - boxW) / 2;
    const boxY = height - boxH - (aspectRatio === '9:16' ? 88 : 34);

    ctx.fillStyle = 'rgba(13, 16, 23, 0.84)';
    drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 14);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    ctx.fillStyle = '#F8FAFC';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    lines.forEach((line, idx) => {
      ctx.fillText(line, width / 2, boxY + boxPadY + idx * lineHeight);
    });
    ctx.restore();
  }
}

export function getStylePresetById(id: StylePreset['id']): StylePreset {
  return STYLE_PRESETS.find((s) => s.id === id) ?? STYLE_PRESETS[0];
}
