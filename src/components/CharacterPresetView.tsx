import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Lock, Palette, RefreshCw } from 'lucide-react';
import { CHARACTER_PRESETS, STYLE_PRESETS, VOICE_ACTORS } from '../data/presets';
import type {
  CharacterAccessory,
  CharacterAction,
  CharacterPreset,
  LanguageCode,
  OutfitStyle,
  StylePresetId,
  VoiceActorName,
} from '../types';
import {
  animateCharacterRig3D,
  createCharacterRig3D,
  type CharacterRig3D,
} from '../three/character3D';
import { createStudioEnvironment, detectSoftwareWebGL } from '../three/materials';

interface CharacterPresetViewProps {
  character: CharacterPreset;
  stylePresetId: StylePresetId;
  language: LanguageCode;
  onChangeCharacter: (next: CharacterPreset) => void;
  onChangeStylePreset: (styleId: StylePresetId) => void;
}

const ACCESSORIES: { id: CharacterAccessory; label: string }[] = [
  { id: 'glasses', label: 'Round Glasses' },
  { id: 'scarf', label: 'Batik Scarf' },
  { id: 'hat', label: 'Explorer Cap' },
  { id: 'headphones', label: 'Studio Headphones' },
  { id: 'cape', label: 'Adventure Cape' },
  { id: 'none', label: 'None' },
];

const OUTFIT_STYLES: { id: OutfitStyle; labelId: string; labelEn: string }[] = [
  { id: 'casual_knit', labelId: 'Sweter Kasual', labelEn: 'Casual Knit' },
  { id: 'jacket_denim', labelId: 'Jaket Denim', labelEn: 'Denim Jacket' },
  { id: 'school_uniform', labelId: 'Seragam Sekolah', labelEn: 'School Uniform' },
  { id: 'doctor_coat', labelId: 'Jas Dokter', labelEn: 'Doctor Coat' },
  { id: 'mechanic_overall', labelId: 'Wearpack Montir', labelEn: 'Mechanic Overall' },
  { id: 'traditional_batik', labelId: 'Batik Nusantara', labelEn: 'Batik Shirt' },
  { id: 'sport_tracksuit', labelId: 'Jaket Olahraga', labelEn: 'Tracksuit' },
  { id: 'apron_cafe', labelId: 'Celemek Kafe', labelEn: 'Cafe Apron' },
];

const PREVIEW_MOTIONS: { id: CharacterAction; labelId: string; labelEn: string }[] = [
  { id: 'wave', labelId: 'Lambaikan', labelEn: 'Wave' },
  { id: 'walk', labelId: 'Jalan', labelEn: 'Walk' },
  { id: 'run', labelId: 'Lari', labelEn: 'Run' },
  { id: 'angry_yell', labelId: 'Bentak Marah', labelEn: 'Angry Yell' },
  { id: 'fight', labelId: 'Berkelahi', labelEn: 'Fight' },
  { id: 'argue', labelId: 'Adu Mulut', labelEn: 'Argue' },
  { id: 'laugh', labelId: 'Tertawa', labelEn: 'Laugh' },
  { id: 'cry_sad', labelId: 'Menangis', labelEn: 'Cry' },
  { id: 'work_repair', labelId: 'Servis/Kerja', labelEn: 'Repair' },
  { id: 'sit', labelId: 'Duduk', labelEn: 'Sit' },
  { id: 'talk', labelId: 'Bicara', labelEn: 'Talk' },
  { id: 'jump', labelId: 'Lompat', labelEn: 'Jump' },
  { id: 'idle', labelId: 'Diam', labelEn: 'Idle' },
];

const OUTFIT_SWATCHES = ['#0EA5E9', '#F59E0B', '#10B981', '#FF6B4A', '#8B5CF6', '#EC4899'];

export const CharacterPresetView: React.FC<CharacterPresetViewProps> = ({
  character,
  stylePresetId,
  language,
  onChangeCharacter,
  onChangeStylePreset,
}) => {
  const turntableMountRef = useRef<HTMLDivElement | null>(null);
  const [previewAction, setPreviewAction] = useState<CharacterAction>('wave');

  const stateRef = useRef({ character, stylePresetId, previewAction });
  stateRef.current = { character, stylePresetId, previewAction };

  useEffect(() => {
    const container = turntableMountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const w = Math.max(280, container.clientWidth || 420);
    const h = Math.max(240, container.clientHeight || 360);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w, h, false);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0D1017');
    scene.fog = new THREE.FogExp2('#0D1017', 0.045);
    const envTex = createStudioEnvironment(renderer, scene);

    const camera = new THREE.PerspectiveCamera(38, w / h, 0.1, 60);
    camera.position.set(0.35, 1.55, 3.6);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.target.set(0, 1.0, 0);
    controls.minDistance = 2.0;
    controls.maxDistance = 6.5;
    controls.maxPolarAngle = Math.PI * 0.49;

    // 3-point lighting + studio pedestal
    const hemi = new THREE.HemisphereLight('#BAE6FD', '#1E293B', 0.9);
    const key = new THREE.DirectionalLight('#FFF7ED', 2.0);
    key.position.set(4, 7, 5);
    key.castShadow = !isSoftwareGl;
    const rim = new THREE.DirectionalLight('#F59E0B', 0.95);
    rim.position.set(-4, 4, -5);
    scene.add(hemi, key, rim);

    const pedestalGeo = new THREE.CylinderGeometry(1.05, 1.2, 0.14, 32);
    const pedestalMat = new THREE.MeshStandardMaterial({
      color: '#1E2536',
      roughness: 0.45,
      metalness: 0.35,
    });
    const pedestal = new THREE.Mesh(pedestalGeo, pedestalMat);
    pedestal.position.y = -0.07;
    pedestal.receiveShadow = true;
    scene.add(pedestal);

    const ringGeo = new THREE.TorusGeometry(1.07, 0.02, 8, 36);
    const ringMat = new THREE.MeshStandardMaterial({
      color: '#F59E0B',
      emissive: '#F59E0B',
      emissiveIntensity: 0.5,
      roughness: 0.3,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = Math.PI / 2;
    scene.add(ring);

    let rig: CharacterRig3D | null = null;
    let rigSig = '';
    let frameId = 0;
    let lastMs = performance.now();
    let elapsedSec = 0;

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const cw = Math.max(180, Math.round(entry.contentRect.width));
        const ch = Math.max(180, Math.round(entry.contentRect.height));
        camera.aspect = cw / ch;
        camera.updateProjectionMatrix();
        renderer.setSize(cw, ch, false);
      }
    });
    ro.observe(container);

    const afterDraw = (cb: () => void) => {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync?.(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (!sync) {
          frameId = window.setTimeout(cb, 80);
          return;
        }
        const status = gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (status === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    };

    const tick = () => {
      const nowMs = performance.now();
      const dt = Math.min(0.1, Math.max(0.001, (nowMs - lastMs) / 1000));
      lastMs = nowMs;
      elapsedSec += dt;

      const st = stateRef.current;
      const sig = JSON.stringify({
        id: st.character.id,
        species: st.character.species,
        outfit: st.character.outfit ?? 'casual_knit',
        skinColor: st.character.skinColor,
        hairColor: st.character.hairColor,
        primaryColor: st.character.primaryColor,
        secondaryColor: st.character.secondaryColor,
        accentColor: st.character.accentColor,
        accessory: st.character.accessory,
        stylePresetId: st.stylePresetId,
      });

      if (sig !== rigSig) {
        rigSig = sig;
        if (rig) {
          scene.remove(rig.root);
          rig.dispose();
        }
        rig = createCharacterRig3D(st.character, st.stylePresetId, 'none');
        scene.add(rig.root);
      }

      if (rig) {
        const mouthOpen =
          st.previewAction === 'talk' || st.previewAction === 'angry_yell' || st.previewAction === 'argue'
            ? (Math.sin(elapsedSec * 12) + 1) * 0.35
            : 0;
        const previewExp =
          st.previewAction === 'angry_yell' || st.previewAction === 'fight' || st.previewAction === 'argue'
            ? 'angry'
            : st.previewAction === 'cry_sad'
              ? 'sad'
              : st.previewAction === 'laugh'
                ? 'laughing'
                : 'happy';
        animateCharacterRig3D(rig, st.previewAction, previewExp, elapsedSec, mouthOpen, dt);
      }

      controls.update();
      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      controls.dispose();
      if (rig) rig.dispose();
      pedestalGeo.dispose();
      pedestalMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      envTex.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Live 3D Turntable Preview */}
      <section className="lg:col-span-5 rounded-xl border border-white/10 bg-[#151923] p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-semibold text-white">{character.name}</h2>
            <p className="text-xs text-slate-400">
              {language === 'id' ? character.roleId : character.roleEn}
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-xs font-mono-tabular text-amber-300">
            <Lock className="w-3.5 h-3.5" />
            <span>{character.seedCode}</span>
          </div>
        </div>

        <div className="relative w-full aspect-[4/3] rounded-lg border border-white/10 bg-[#0D1017] overflow-hidden">
          <div ref={turntableMountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />
          <div className="pointer-events-none absolute bottom-2 right-2.5 rounded bg-[#0D1017]/85 px-2 py-0.5 text-[10px] text-slate-400 border border-white/10">
            Drag to rotate 3D rig
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {PREVIEW_MOTIONS.map((act) => (
            <button
              key={act.id}
              type="button"
              onClick={() => setPreviewAction(act.id)}
              className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                previewAction === act.id
                  ? 'bg-amber-500 text-slate-950 font-semibold'
                  : 'bg-[#0D1017] text-slate-300 border border-white/10 hover:text-white'
              }`}
            >
              {language === 'id' ? act.labelId : act.labelEn}
            </button>
          ))}
        </div>
      </section>

      {/* Presets & DNA Customization */}
      <section className="lg:col-span-7 space-y-6">
        {/* Character Roster */}
        <div className="rounded-xl border border-white/10 bg-[#151923] p-5 space-y-3">
          <h3 className="text-sm font-semibold text-white">Select Consistent 3D Character Rig</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {CHARACTER_PRESETS.map((preset) => {
              const active = preset.id === character.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    onChangeCharacter({ ...preset });
                    onChangeStylePreset(preset.stylePresetId);
                  }}
                  className={`flex items-center justify-between rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                    active
                      ? 'border-amber-400 bg-amber-500/12'
                      : 'border-white/10 bg-[#0D1017] hover:border-white/25'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-white">{preset.name}</div>
                    <div className="text-xs text-slate-400 truncate">
                      {language === 'id' ? preset.roleId : preset.roleEn}
                    </div>
                    <div className="mt-1 text-[11px] font-mono-tabular text-slate-500">
                      {preset.seedCode} · Voice: {preset.defaultVoice}
                    </div>
                  </div>
                  <span
                    style={{ backgroundColor: preset.primaryColor }}
                    className="w-7 h-7 rounded-full border-2 border-white/20 shrink-0"
                  />
                </button>
              );
            })}
          </div>
        </div>

        {/* 3D Material Render Style Presets */}
        <div className="rounded-xl border border-white/10 bg-[#151923] p-5 space-y-3">
          <div className="flex items-center gap-2">
            <Palette className="w-4 h-4 text-amber-400" />
            <h3 className="text-sm font-semibold text-white">3D Material & Shader Preset</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {STYLE_PRESETS.map((style) => {
              const active = style.id === stylePresetId;
              return (
                <button
                  key={style.id}
                  type="button"
                  onClick={() => onChangeStylePreset(style.id)}
                  className={`rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
                    active
                      ? 'border-amber-400 bg-amber-500/12'
                      : 'border-white/10 bg-[#0D1017] hover:border-white/25'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-semibold text-white">{style.name}</span>
                    <span className="text-[11px] font-mono-tabular text-slate-400">
                      3D PBR
                    </span>
                  </div>
                  <p className="mt-1 text-xs text-slate-400 leading-relaxed">{style.tagline}</p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Fine-tune Locked Rig */}
        <div className="rounded-xl border border-white/10 bg-[#151923] p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-white">Customize 3D Character DNA</h3>
            <button
              type="button"
              onClick={() => {
                const base =
                  CHARACTER_PRESETS.find((c) => c.id === character.id) ?? CHARACTER_PRESETS[0];
                onChangeCharacter({ ...base });
              }}
              className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-white cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Reset Preset
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Name</label>
              <input
                type="text"
                value={character.name}
                onChange={(e) => onChangeCharacter({ ...character, name: e.target.value })}
                className="w-full rounded-lg border border-white/10 bg-[#0D1017] px-3 py-2 text-xs text-white focus:border-amber-500 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">Accessory</label>
              <select
                value={character.accessory}
                onChange={(e) =>
                  onChangeCharacter({
                    ...character,
                    accessory: e.target.value as CharacterAccessory,
                  })
                }
                className="w-full rounded-lg border border-white/10 bg-[#0D1017] px-3 py-2 text-xs text-white focus:border-amber-500 focus:outline-none"
              >
                {ACCESSORIES.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Default Voice
              </label>
              <select
                value={character.defaultVoice}
                onChange={(e) =>
                  onChangeCharacter({
                    ...character,
                    defaultVoice: e.target.value as VoiceActorName,
                  })
                }
                className="w-full rounded-lg border border-white/10 bg-[#0D1017] px-3 py-2 text-xs text-white focus:border-amber-500 focus:outline-none"
              >
                {VOICE_ACTORS.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label} ({language === 'id' ? v.traitId : v.traitEn})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-300 mb-2">
              {language === 'id' ? 'Model Pakaian 3D (Outfit)' : '3D Outfit Apparel'}
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4">
              {OUTFIT_STYLES.map((o) => {
                const selected = (character.outfit ?? 'casual_knit') === o.id;
                return (
                  <button
                    key={o.id}
                    type="button"
                    onClick={() => onChangeCharacter({ ...character, outfit: o.id })}
                    className={`rounded-lg border px-2.5 py-2 text-xs font-medium text-left transition-colors cursor-pointer ${
                      selected
                        ? 'border-amber-400 bg-amber-500/15 text-amber-200 font-semibold'
                        : 'border-white/10 bg-[#0D1017] text-slate-300 hover:border-white/25'
                    }`}
                  >
                    {language === 'id' ? o.labelId : o.labelEn}
                  </button>
                );
              })}
            </div>

            <label className="block text-xs font-medium text-slate-300 mb-2">
              Outfit Primary Color
            </label>
            <div className="flex flex-wrap items-center gap-2.5">
              {OUTFIT_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => onChangeCharacter({ ...character, primaryColor: hex })}
                  style={{ backgroundColor: hex }}
                  aria-label={`Select color ${hex}`}
                  className={`w-7 h-7 rounded-full border-2 transition-transform cursor-pointer ${
                    character.primaryColor === hex
                      ? 'border-white scale-110'
                      : 'border-white/20 hover:scale-105'
                  }`}
                />
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
