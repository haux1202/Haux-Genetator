import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Captions,
  Compass,
  DoorOpen,
  Film,
  Map as MapIcon,
  MessageSquare,
  Monitor,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Smartphone,
  X,
} from 'lucide-react';
import type {
  AspectRatioMode,
  CharacterPreset,
  DialogueSpeakerRole,
  LanguageCode,
  SceneItem,
  StylePresetId,
  TownInteractiveNote,
  TownResidentSpec,
} from '../types';
import {
  TOWN_BUILDINGS,
  TOWN_INTERACTIVE_NOTES,
  TOWN_RESIDENTS,
} from '../data/townWorldData';
import type { TownRaycastTarget } from '../three/townBuildings3D';
import { ThreeStageEngine, getTransitionFadeAlpha } from '../three/stageEngine';
import { InsertSpotlightCard } from './InsertSpotlightCard';
import { InteractiveNoteModal } from './InteractiveNoteModal';
import { StardewTownMapModal } from './StardewTownMapModal';

export function getActiveSpeakerAtTime(
  scene: SceneItem | undefined,
  sceneElapsedSec: number,
): DialogueSpeakerRole | null {
  if (!scene) return null;
  if (scene.speakerTimings && scene.speakerTimings.length > 0) {
    for (const seg of scene.speakerTimings) {
      if (sceneElapsedSec >= seg.startSec && sceneElapsedSec <= seg.endSec + 0.15) {
        return seg.speakerRole;
      }
    }
    const last = scene.speakerTimings[scene.speakerTimings.length - 1];
    if (sceneElapsedSec > last.endSec) return null;
    return scene.speakerTimings[0].speakerRole;
  }
  if (scene.dialogueLines && scene.dialogueLines.length > 0) {
    const perTurn = Math.max(1, scene.durationSec / scene.dialogueLines.length);
    const idx = Math.min(scene.dialogueLines.length - 1, Math.floor(sceneElapsedSec / perTurn));
    return scene.dialogueLines[idx].speakerRole;
  }
  if (scene.npcCast && scene.npcCast.role !== 'none' && scene.action === 'talk') {
    return sceneElapsedSec > scene.durationSec * 0.5 ? 'npc' : 'hero';
  }
  return null;
}

interface CartoonStageProps {
  scenes: SceneItem[];
  character: CharacterPreset;
  stylePresetId: StylePresetId;
  aspectRatio: AspectRatioMode;
  language?: LanguageCode;
  showSubtitles: boolean;
  currentTimeSec: number;
  isPlaying: boolean;
  mouthOpen: number;
  onTogglePlay: () => void;
  onSeek: (timeSec: number) => void;
  onToggleAspectRatio: (mode: AspectRatioMode) => void;
  onToggleSubtitles: () => void;
}

export function formatTimecode(seconds: number): string {
  const safe = Math.max(0, seconds);
  const mins = Math.floor(safe / 60);
  const secs = Math.floor(safe % 60);
  const tenths = Math.floor((safe % 1) * 10);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}

export const CartoonStage: React.FC<CartoonStageProps> = ({
  scenes,
  character,
  stylePresetId,
  aspectRatio,
  language = 'id',
  showSubtitles,
  currentTimeSec,
  isPlaying,
  mouthOpen,
  onTogglePlay,
  onSeek,
  onToggleAspectRatio,
  onToggleSubtitles,
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<ThreeStageEngine | null>(null);

  const [stageMode, setStageMode] = useState<'video' | 'explore'>('video');
  const [isTownMapOpen, setIsTownMapOpen] = useState(false);
  const [enteredBuildingId, setEnteredBuildingId] = useState<string | null>(null);
  const [hoveredTarget, setHoveredTarget] = useState<TownRaycastTarget | null>(null);
  const [activeNote, setActiveNote] = useState<TownInteractiveNote | null>(null);
  const [talkingResident, setTalkingResident] = useState<TownResidentSpec | null>(null);
  const [propToast, setPropToast] = useState<string | null>(null);

  const totalDurationSec = useMemo(
    () => scenes.reduce((acc, s) => acc + s.durationSec, 0),
    [scenes],
  );

  // Determine active scene and elapsed time inside that scene
  const { activeScene, sceneElapsedSec, activeSceneIndex } = useMemo(() => {
    let cursor = 0;
    for (let i = 0; i < scenes.length; i++) {
      const s = scenes[i];
      if (currentTimeSec < cursor + s.durationSec || i === scenes.length - 1) {
        return {
          activeScene: s,
          sceneElapsedSec: Math.max(0, currentTimeSec - cursor),
          activeSceneIndex: i,
        };
      }
      cursor += s.durationSec;
    }
    return { activeScene: scenes[0], sceneElapsedSec: 0, activeSceneIndex: 0 };
  }, [scenes, currentTimeSec]);

  // Keep latest state in a ref so the WebGL loop never tears down on React updates
  const liveStateRef = useRef({
    scenes,
    activeScene,
    activeSceneIndex,
    character,
    stylePresetId,
    aspectRatio,
    currentTimeSec,
    sceneElapsedSec,
    isPlaying,
    mouthOpen,
    language,
    stageMode,
  });
  liveStateRef.current = {
    scenes,
    activeScene,
    activeSceneIndex,
    character,
    stylePresetId,
    aspectRatio,
    currentTimeSec,
    sceneElapsedSec,
    isPlaying,
    mouthOpen,
    language,
    stageMode,
  };

  // Mount ThreeStageEngine (locked Film Renderer in 'video', interactive Stardew town in 'explore')
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const w = Math.max(320, container.clientWidth || 680);
    const h = Math.max(240, container.clientHeight || 382);

    const engine = new ThreeStageEngine({
      container,
      width: w,
      height: h,
      interactive: true,
      onTownHover: (target) => setHoveredTarget(target),
      onTownLocationChange: (buildingId) => {
        setEnteredBuildingId(buildingId);
        setTalkingResident(null);
      },
      onTownInteract: (target) => {
        if (target.kind === 'open_note') {
          const found = TOWN_INTERACTIVE_NOTES.find((n) => n.id === target.noteId) ?? null;
          setActiveNote(found);
        } else if (target.kind === 'talk_resident') {
          const res = TOWN_RESIDENTS.find((r) => r.id === target.residentId) ?? null;
          setTalkingResident(res);
        } else if (target.kind === 'prop_action') {
          const msg = liveStateRef.current.language === 'id' ? target.labelId : target.labelEn;
          setPropToast(msg);
          window.setTimeout(() => setPropToast(null), 2600);
        }
      },
    });
    engineRef.current = engine;

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const cw = Math.max(180, Math.round(entry.contentRect.width));
        const ch = Math.max(180, Math.round(entry.contentRect.height));
        engine.resize(cw, ch);
      }
    });
    ro.observe(container);

    let frameId = 0;
    let lastMs = performance.now();
    let worldClockSec = 0;

    const afterDraw = (cb: () => void) => {
      const gl = engine.renderer.getContext() as WebGL2RenderingContext;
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
      const deltaSec = Math.min(0.1, Math.max(0.001, (nowMs - lastMs) / 1000));
      lastMs = nowMs;
      worldClockSec += deltaSec;

      const st = liveStateRef.current;
      engine.syncAssets(st.character, st.stylePresetId, st.scenes, st.activeScene);

      const animTime = st.isPlaying ? st.currentTimeSec : worldClockSec;
      const activeSpeakerRole = getActiveSpeakerAtTime(st.activeScene, st.sceneElapsedSec);
      engine.stepAndRender({
        scenes: st.scenes,
        activeSceneIndex: st.activeSceneIndex,
        sceneElapsedSec: st.sceneElapsedSec,
        globalTimeSec: animTime,
        deltaSec,
        isPlaying: st.isPlaying,
        mouthOpen: st.mouthOpen,
        isPortrait: st.aspectRatio === '9:16',
        activeSpeakerRole,
      });

      if (engine.isSoftwareGl) {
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
      engine.dispose();
      engineRef.current = null;
    };
  }, []);

  // Sync stageMode changes to engine
  const switchStageMode = (nextMode: 'video' | 'explore') => {
    if (nextMode === 'explore' && isPlaying) {
      onTogglePlay();
    }
    setStageMode(nextMode);
    engineRef.current?.setStageMode(nextMode);
  };

  // Keyboard WASD / Arrow movement when exploring the 3D Town (and disabled while modals/inputs active)
  useEffect(() => {
    if (stageMode !== 'explore') {
      engineRef.current?.setExploreMoveInput(0, 0);
      return;
    }

    const keys = new Set<string>();
    const recompute = () => {
      const f =
        (keys.has('KeyW') || keys.has('ArrowUp') ? 1 : 0) -
        (keys.has('KeyS') || keys.has('ArrowDown') ? 1 : 0);
      const r =
        (keys.has('KeyD') || keys.has('ArrowRight') ? 1 : 0) -
        (keys.has('KeyA') || keys.has('ArrowLeft') ? 1 : 0);
      engineRef.current?.setExploreMoveInput(f, r);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || activeNote || isTownMapOpen) {
        return;
      }
      if (
        ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(
          e.code,
        )
      ) {
        e.preventDefault();
        keys.add(e.code);
        recompute();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (keys.has(e.code)) {
        keys.delete(e.code);
        recompute();
      }
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      engineRef.current?.setExploreMoveInput(0, 0);
    };
  }, [stageMode, activeNote, isTownMapOpen]);

  const jumpToScene = (targetIndex: number) => {
    const clamped = Math.max(0, Math.min(scenes.length - 1, targetIndex));
    let start = 0;
    for (let i = 0; i < clamped; i++) {
      start += scenes[i].durationSec;
    }
    onSeek(start);
  };

  const progressPct = totalDurationSec > 0 ? Math.min(100, (currentTimeSec / totalDurationSec) * 100) : 0;
  const activeBuildingSpec = enteredBuildingId
    ? TOWN_BUILDINGS.find((b) => b.id === enteredBuildingId) ?? null
    : null;
  const playerTownState = engineRef.current?.getPlayerTownState() ?? {
    x: 2.4,
    z: 5.2,
    enteredBuildingId,
  };

  return (
    <div className="flex flex-col rounded-xl border border-white/10 bg-[#151923] overflow-hidden">
      {/* Top Mode Bar: Pure Film Video Player vs Interactive 3D Town & Map */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#11151E] px-4 py-2">
        <div className="flex items-center rounded-lg bg-[#0B0E16] p-0.5 border border-white/10">
          <button
            type="button"
            onClick={() => switchStageMode('video')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
              stageMode === 'video'
                ? 'bg-amber-500 text-slate-950'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Film className="w-3.5 h-3.5" />
            {language === 'id' ? 'Film Video 3D' : '3D Film Video'}
          </button>
          <button
            type="button"
            onClick={() => switchStageMode('explore')}
            className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1 text-xs font-semibold transition-colors cursor-pointer ${
              stageMode === 'explore'
                ? 'bg-emerald-500 text-slate-950'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Compass className="w-3.5 h-3.5" />
            {language === 'id' ? 'Jelajah Kota (15 Bangunan · 50 Warga)' : 'Explore Town (15 Buildings · 50 NPCs)'}
          </button>
        </div>

        <button
          type="button"
          onClick={() => setIsTownMapOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-200 hover:bg-amber-500/25 transition-colors cursor-pointer"
        >
          <MapIcon className="w-3.5 h-3.5" />
          {language === 'id' ? 'Peta Kota' : 'Town Map'}
        </button>
      </div>

      {/* 3D Animation Video / Town Explore Viewport */}
      <div className="relative flex items-center justify-center bg-[#06080C] px-4 py-4 min-h-[300px] lg:min-h-[420px]">
        <div
          onClick={() => {
            if (stageMode === 'video' && scenes.length > 0) onTogglePlay();
          }}
          role={stageMode === 'video' ? 'button' : undefined}
          tabIndex={stageMode === 'video' ? 0 : -1}
          onKeyDown={(e) => {
            if (stageMode === 'video' && (e.key === ' ' || e.key === 'Enter') && scenes.length > 0) {
              e.preventDefault();
              onTogglePlay();
            }
          }}
          aria-label={
            stageMode === 'explore'
              ? '3D Town Interactive Stage'
              : isPlaying
                ? 'Pause video'
                : 'Play video'
          }
          className={
            aspectRatio === '16:9' || stageMode === 'explore'
              ? 'group relative w-full max-w-[740px] aspect-video rounded-lg border border-white/10 shadow-2xl overflow-hidden bg-[#090B10]'
              : 'group relative h-[390px] w-auto aspect-[9/16] rounded-lg border border-white/10 shadow-2xl overflow-hidden bg-[#090B10] cursor-pointer'
          }
        >
          {/* Dedicated empty WebGL mount container */}
          <div ref={mountRef} className="w-full h-full" />

          {stageMode === 'video' && !activeScene && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-6 text-center">
              <span className="text-sm font-medium text-slate-400">
                {language === 'id'
                  ? 'Timeline kosong — generate episode atau tambah adegan baru'
                  : 'Timeline empty — generate an episode or add a scene'}
              </span>
            </div>
          )}

          {/* Blank Scene / Location Cut Fade Overlay (Video Mode Only) */}
          {stageMode === 'video' &&
            activeScene &&
            (() => {
              const fadeAlpha = getTransitionFadeAlpha(scenes, activeSceneIndex, sceneElapsedSec);
              if (fadeAlpha <= 0.01) return null;
              return (
                <div
                  style={{ opacity: fadeAlpha }}
                  className="pointer-events-none absolute inset-0 bg-[#050608] flex items-center justify-center px-6 text-center"
                >
                  {activeScene.sceneTransition === 'blank' && (
                    <div className="space-y-1.5">
                      <span className="block text-[11px] uppercase tracking-widest text-amber-400 font-semibold">
                        {language === 'id' ? 'Pindah Lokasi' : 'Location Cut'}
                      </span>
                      <p className="text-base sm:text-lg font-semibold text-white">
                        {activeScene.subtitle.trim() || activeScene.title}
                      </p>
                    </div>
                  )}
                </div>
              );
            })()}

          {/* Close-Up Insert Spotlight for Chat, Letter, Map & Journal reading (Video Mode Only) */}
          {stageMode === 'video' && activeScene && activeScene.sceneTransition !== 'blank' && (
            <InsertSpotlightCard
              scene={activeScene}
              heroName={character.name}
              language={language}
              aspectRatio={aspectRatio}
              sceneElapsedSec={sceneElapsedSec}
            />
          )}

          {/* Subtle Subtitle Overlay (Video Mode Only, no backdrop-filter over WebGL) */}
          {stageMode === 'video' &&
            activeScene &&
            activeScene.sceneTransition !== 'blank' &&
            showSubtitles &&
            activeScene.subtitle.trim() && (
              <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 w-[90%] max-w-[540px] rounded-lg border border-white/15 bg-[#0D1017]/90 px-3.5 py-2 text-center">
                <p className="text-xs sm:text-sm font-semibold text-white leading-snug">
                  {activeScene.subtitle}
                </p>
              </div>
            )}

          {/* Centered Play icon hint when paused (Video Mode Only) */}
          {stageMode === 'video' && activeScene && !isPlaying && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
              <div className="w-12 h-12 rounded-full bg-[#0D1017]/85 border border-white/20 flex items-center justify-center text-white shadow-xl">
                <Play className="w-5 h-5 translate-x-0.5" />
              </div>
            </div>
          )}

          {/* Town Explore Mode HUD Overlays (Solid colors, ZERO backdrop-blur over WebGL) */}
          {stageMode === 'explore' && (
            <>
              <div className="absolute top-3 left-3 flex flex-wrap items-center gap-2">
                <div className="rounded-lg border border-amber-400/40 bg-[#0D1017]/95 px-3 py-1.5 shadow-lg">
                  <div className="text-[10px] uppercase tracking-wider text-amber-300 font-bold">
                    {activeBuildingSpec
                      ? language === 'id'
                        ? 'Di Dalam Bangunan'
                        : 'Inside Building'
                      : language === 'id'
                        ? 'Kota Harapan'
                        : 'Harapan Town'}
                  </div>
                  <div className="text-xs font-bold text-white">
                    {activeBuildingSpec
                      ? language === 'id'
                        ? activeBuildingSpec.nameId
                        : activeBuildingSpec.nameEn
                      : language === 'id'
                        ? 'Klik jalan / pintu / warga / catatan bercahaya · WASD'
                        : 'Click street / doors / residents / glowing notes · WASD'}
                  </div>
                </div>

                {activeBuildingSpec && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      engineRef.current?.enterBuilding(null);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-slate-950 shadow-lg hover:bg-amber-400 cursor-pointer"
                  >
                    <DoorOpen className="w-3.5 h-3.5" />
                    {language === 'id' ? 'Keluar Bangunan' : 'Exit Building'}
                  </button>
                )}
              </div>

              {/* Hovered Interactive Target Tooltip */}
              {hoveredTarget && (
                <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 rounded-lg border border-amber-400/50 bg-[#0D1017]/95 px-3.5 py-1.5 text-xs font-bold text-amber-200 shadow-lg">
                  {language === 'id' ? hoveredTarget.labelId : hoveredTarget.labelEn}
                </div>
              )}

              {/* Citizen Speech Card */}
              {talkingResident && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="absolute bottom-3 inset-x-3 sm:inset-x-8 rounded-xl border-2 border-amber-500/60 bg-[#0D1017]/95 p-3.5 shadow-2xl flex items-start justify-between gap-3"
                >
                  <div className="flex items-start gap-3 min-w-0">
                    <div
                      style={{ backgroundColor: talkingResident.primaryColor }}
                      className="w-9 h-9 rounded-lg border-2 border-white/60 flex items-center justify-center text-white shrink-0"
                    >
                      <MessageSquare className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-bold text-white">
                          {talkingResident.name}
                        </span>
                        <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300">
                          {language === 'id' ? talkingResident.roleId : talkingResident.roleEn}
                        </span>
                      </div>
                      <p className="mt-1 text-xs sm:text-sm text-slate-100 leading-snug">
                        &ldquo;{language === 'id' ? talkingResident.greetingId : talkingResident.greetingEn}&rdquo;
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTalkingResident(null)}
                    className="rounded-md p-1 text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              )}

              {/* Prop Action Toast */}
              {propToast && !talkingResident && (
                <div className="pointer-events-none absolute top-3 right-3 rounded-lg border border-emerald-400/50 bg-[#0D1017]/95 px-3 py-1.5 text-xs font-semibold text-emerald-200 shadow-lg">
                  {propToast}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Video Player Scrubber Bar */}
      {totalDurationSec > 0 && (
        <div className="border-t border-white/10 bg-[#11151E] px-4 pt-2.5 pb-1">
          <div className="relative flex items-center gap-2">
            <input
              type="range"
              min={0}
              max={totalDurationSec}
              step={0.05}
              value={Math.min(currentTimeSec, totalDurationSec)}
              onChange={(e) => onSeek(Number(e.target.value))}
              aria-label="Video playback scrubber"
              style={{
                background: `linear-gradient(to right, #F59E0B ${progressPct}%, #1E2534 ${progressPct}%)`,
              }}
              className="w-full h-1.5 rounded-full appearance-none cursor-pointer accent-amber-400"
            />
          </div>
        </div>
      )}

      {/* Stage Video Transport Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-[#151923] px-4 py-2.5">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={scenes.length === 0}
            onClick={() => onSeek(0)}
            title="Restart"
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/5 disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={scenes.length === 0}
            onClick={() => jumpToScene(activeSceneIndex - 1)}
            title="Previous scene"
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/5 disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
          >
            <SkipBack className="w-4 h-4" />
          </button>
          <button
            type="button"
            disabled={scenes.length === 0}
            onClick={onTogglePlay}
            className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-3.5 py-1.5 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-40 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            {isPlaying ? 'Pause' : 'Play Video'}
          </button>
          <button
            type="button"
            disabled={scenes.length === 0}
            onClick={() => jumpToScene(activeSceneIndex + 1)}
            title="Next scene"
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-white/5 disabled:opacity-35 disabled:pointer-events-none transition-colors cursor-pointer"
          >
            <SkipForward className="w-4 h-4" />
          </button>
        </div>

        <div className="font-mono-tabular text-xs text-slate-300">
          <span className="text-white font-semibold">{formatTimecode(currentTimeSec)}</span>
          <span className="text-slate-500"> / {formatTimecode(totalDurationSec)}</span>
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center rounded-lg bg-[#0D1017] p-0.5 border border-white/10">
            <button
              type="button"
              onClick={() => onToggleAspectRatio('16:9')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                aspectRatio === '16:9'
                  ? 'bg-[#1D2230] text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Monitor className="w-3.5 h-3.5" />
              16:9
            </button>
            <button
              type="button"
              onClick={() => onToggleAspectRatio('9:16')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                aspectRatio === '9:16'
                  ? 'bg-[#1D2230] text-white'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5" />
              9:16
            </button>
          </div>

          <button
            type="button"
            onClick={onToggleSubtitles}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              showSubtitles
                ? 'border-amber-500/40 bg-amber-500/15 text-amber-200'
                : 'border-white/10 bg-[#0D1017] text-slate-400 hover:text-white'
            }`}
          >
            <Captions className="w-3.5 h-3.5" />
            Captions
          </button>
        </div>
      </div>

      {/* Stardew-Style Town Map Modal (15 Buildings + 50 Citizens Fast Travel) */}
      <StardewTownMapModal
        isOpen={isTownMapOpen}
        language={language}
        enteredBuildingId={enteredBuildingId}
        playerWorldX={playerTownState.x}
        playerWorldZ={playerTownState.z}
        onClose={() => setIsTownMapOpen(false)}
        onTeleportToBuilding={(buildingId, enterInside) => {
          if (isPlaying) onTogglePlay();
          setStageMode('explore');
          engineRef.current?.teleportToBuilding(buildingId, enterInside);
        }}
        onSelectResident={(res) => setTalkingResident(res)}
      />

      {/* Game-Style Note Inspection Modal */}
      <InteractiveNoteModal
        note={activeNote}
        language={language}
        onClose={() => setActiveNote(null)}
      />
    </div>
  );
};
