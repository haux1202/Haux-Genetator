import React, { useMemo, useRef } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Copy,
  Film,
  Mic,
  Plus,
  Trash2,
  Volume2,
} from 'lucide-react';
import type { LanguageCode, SceneItem } from '../types';

interface TimelineEditorProps {
  scenes: SceneItem[];
  selectedSceneId: string;
  currentTimeSec: number;
  language: LanguageCode;
  generatingVoiceSceneId: string | null;
  onSelectScene: (sceneId: string, seekTimeSec: number) => void;
  onSeek: (timeSec: number) => void;
  onAddScene: () => void;
  onAddBlankCut: () => void;
  onDuplicateScene: (sceneId: string) => void;
  onDeleteScene: (sceneId: string) => void;
  onClearAllScenes: () => void;
  onMoveScene: (sceneId: string, direction: -1 | 1) => void;
  onGenerateVoiceover: (sceneId: string) => void;
  onGenerateAllVoices: () => void;
}

export const TimelineEditor: React.FC<TimelineEditorProps> = ({
  scenes,
  selectedSceneId,
  currentTimeSec,
  language,
  generatingVoiceSceneId,
  onSelectScene,
  onSeek,
  onAddScene,
  onAddBlankCut,
  onDuplicateScene,
  onDeleteScene,
  onClearAllScenes,
  onMoveScene,
  onGenerateVoiceover,
  onGenerateAllVoices,
}) => {
  const trackContainerRef = useRef<HTMLDivElement | null>(null);
  const pxPerSecond = 44;

  const { totalDurationSec, sceneOffsets } = useMemo(() => {
    let cursor = 0;
    const offsets: Record<string, number> = {};
    for (const s of scenes) {
      offsets[s.id] = cursor;
      cursor += s.durationSec;
    }
    return { totalDurationSec: cursor, sceneOffsets: offsets };
  }, [scenes]);

  const timelineWidthPx = Math.max(640, Math.max(10, totalDurationSec) * pxPerSecond);

  const handleRulerClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (scenes.length === 0) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = Math.max(0, e.clientX - rect.left);
    const sec = Math.min(totalDurationSec, x / pxPerSecond);
    onSeek(sec);
  };

  const rulerTicks = useMemo(() => {
    const ticks: number[] = [];
    const maxSec = Math.max(10, Math.ceil(totalDurationSec));
    for (let s = 0; s <= maxSec; s += 2) {
      ticks.push(s);
    }
    return ticks;
  }, [totalDurationSec]);

  return (
    <div className="rounded-xl border border-white/10 bg-[#151923] overflow-hidden">
      {/* Timeline Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-4 py-2.5">
        <div className="flex items-center gap-3">
          <h2 className="text-sm font-semibold text-white">Timeline Editor</h2>
          <span className="text-xs text-slate-400 font-mono-tabular">
            {scenes.length} scenes · {totalDurationSec.toFixed(1)}s total
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {scenes.length > 0 && (
            <>
              <button
                type="button"
                onClick={onGenerateAllVoices}
                disabled={generatingVoiceSceneId !== null}
                className="inline-flex items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-500/15 px-3 py-1.5 text-xs font-medium text-amber-200 hover:bg-amber-500/25 disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Volume2 className="w-3.5 h-3.5" />
                {generatingVoiceSceneId
                  ? 'Generating Voice...'
                  : `Generate All ${language.toUpperCase()} Voices`}
              </button>

              <button
                type="button"
                onClick={onClearAllScenes}
                className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-1.5 text-xs font-medium text-rose-200 hover:bg-rose-500/20 transition-colors whitespace-nowrap cursor-pointer"
                title="Delete all scenes from timeline"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Clear All
              </button>
            </>
          )}

          <button
            type="button"
            onClick={onAddBlankCut}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#121620] px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white hover:border-white/25 transition-colors whitespace-nowrap cursor-pointer"
            title={
              language === 'id'
                ? 'Sisipkan layar hitam singkat untuk pindah lokasi'
                : 'Insert a brief black transition cut to switch locations'
            }
          >
            <Plus className="w-3.5 h-3.5 text-slate-400" />
            Blank Cut
          </button>

          <button
            type="button"
            onClick={onAddScene}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#1D2230] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#262D3F] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Add Scene
          </button>
        </div>
      </div>

      {/* Scrollable Multi-Track Canvas */}
      <div className="flex">
        {/* Track Labels Column */}
        <div className="w-36 shrink-0 border-r border-white/10 bg-[#11151E]">
          <div className="h-8 border-b border-white/10 px-3 flex items-center text-[11px] font-medium text-slate-400">
            Timecode
          </div>
          <div className="h-20 border-b border-white/10 px-3 flex items-center gap-2 text-xs font-medium text-slate-200">
            <Film className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="truncate">Scenes &amp; Cam</span>
          </div>
          <div className="h-16 border-b border-white/10 px-3 flex items-center gap-2 text-xs font-medium text-slate-200">
            <Mic className="w-3.5 h-3.5 text-sky-400 shrink-0" />
            <span className="truncate">Voiceover ({language.toUpperCase()})</span>
          </div>
          <div className="h-12 px-3 flex items-center text-xs font-medium text-slate-400">
            Subtitles
          </div>
        </div>

        {/* Tracks Scroller */}
        <div ref={trackContainerRef} className="flex-1 overflow-x-auto relative bg-[#0D1017]">
          {scenes.length === 0 ? (
            <div className="h-[196px] flex flex-col items-center justify-center gap-3 px-6 text-center">
              <p className="text-sm text-slate-400">
                Timeline is completely empty. Use 1-Click Generate above or add a blank scene.
              </p>
              <button
                type="button"
                onClick={onAddScene}
                className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                Add First Scene
              </button>
            </div>
          ) : (
            <div style={{ width: `${timelineWidthPx}px` }} className="relative">
              {/* Time Ruler */}
              <div
                onClick={handleRulerClick}
                className="h-8 border-b border-white/10 relative cursor-pointer select-none bg-[#11151E]"
              >
                {rulerTicks.map((sec) => (
                  <div
                    key={sec}
                    style={{ left: `${sec * pxPerSecond}px` }}
                    className="absolute top-0 bottom-0 border-l border-white/10 pl-1.5 flex items-center text-[11px] font-mono-tabular text-slate-400"
                  >
                    {sec}s
                  </div>
                ))}
              </div>

              {/* Track 1: Scene Blocks */}
              <div className="h-20 border-b border-white/10 flex items-center px-0 py-1.5 relative">
                {scenes.map((scene, idx) => {
                  const blockW = Math.max(108, scene.durationSec * pxPerSecond);
                  const isSelected = scene.id === selectedSceneId;
                  const isBlank = scene.sceneTransition === 'blank';
                  return (
                    <div
                      key={scene.id}
                      style={{ width: `${blockW}px` }}
                      onClick={() => onSelectScene(scene.id, sceneOffsets[scene.id] ?? 0)}
                      className={`h-full shrink-0 rounded-lg border px-2.5 py-1.5 flex flex-col justify-between cursor-pointer transition-colors mr-0.5 ${
                        isSelected
                          ? 'border-amber-400 bg-amber-500/15'
                          : isBlank
                            ? 'border-dashed border-slate-500/50 bg-[#090B10] hover:border-slate-400'
                            : 'border-white/10 bg-[#191E2B] hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-xs font-semibold text-white truncate">
                          {scene.title}
                        </span>
                        <span className="text-[11px] font-mono-tabular text-slate-300 shrink-0">
                          {scene.durationSec.toFixed(1)}s
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[11px] text-slate-400 truncate">
                          {isBlank
                            ? 'Blank Cut · Pindah Lokasi'
                            : `${scene.action} · ${scene.camera}${scene.sceneTransition === 'fade' ? ' · fade' : ''}`}
                        </span>
                        {isSelected && (
                          <div className="flex items-center gap-0.5 shrink-0">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onMoveScene(scene.id, -1);
                              }}
                              disabled={idx === 0}
                              className="p-0.5 rounded text-slate-300 hover:text-white disabled:opacity-30 cursor-pointer"
                              title="Move left"
                            >
                              <ChevronLeft className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onMoveScene(scene.id, 1);
                              }}
                              disabled={idx === scenes.length - 1}
                              className="p-0.5 rounded text-slate-300 hover:text-white disabled:opacity-30 cursor-pointer"
                              title="Move right"
                            >
                              <ChevronRight className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onDuplicateScene(scene.id);
                              }}
                              className="p-0.5 rounded text-slate-300 hover:text-white cursor-pointer"
                              title="Duplicate scene"
                            >
                              <Copy className="w-3 h-3" />
                            </button>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onDeleteScene(scene.id);
                              }}
                              className="p-0.5 rounded text-rose-400 hover:text-rose-300 cursor-pointer"
                              title="Delete scene"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Track 2: Voiceover Audio Blocks */}
              <div className="h-16 border-b border-white/10 flex items-center py-1.5 relative">
                {scenes.map((scene) => {
                  const blockW = Math.max(108, scene.durationSec * pxPerSecond);
                  const hasAudio = Boolean(scene.audioKey);
                  const isBusy = generatingVoiceSceneId === scene.id;

                  return (
                    <div
                      key={`vo-${scene.id}`}
                      style={{ width: `${blockW}px` }}
                      onClick={() => onSelectScene(scene.id, sceneOffsets[scene.id] ?? 0)}
                      className={`h-full shrink-0 rounded-lg border px-2.5 py-1 flex items-center justify-between gap-2 mr-0.5 cursor-pointer ${
                        hasAudio
                          ? 'border-sky-500/40 bg-sky-500/12'
                          : 'border-dashed border-white/15 bg-[#121620]'
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="text-[11px] font-medium text-slate-200 truncate">
                          {isBusy
                            ? 'Synthesizing...'
                            : hasAudio
                              ? scene.dialogueLines && scene.dialogueLines.length > 0
                                ? `${scene.voiceActor}+${scene.npcVoiceActor ?? 'Kore'} · Ready`
                                : `${scene.voiceActor} · ${(scene.audioLanguage ?? language).toUpperCase()} Ready`
                              : scene.dialogueLines && scene.dialogueLines.length > 0
                                ? 'Hero+NPC script ready'
                                : 'No voiceover yet'}
                        </div>
                        {hasAudio && (
                          <div className="mt-1 flex items-end gap-0.5 h-3 overflow-hidden">
                            {Array.from({ length: 18 }).map((_, barIdx) => (
                              <span
                                key={barIdx}
                                style={{ height: `${30 + ((barIdx * 37) % 70)}%` }}
                                className="w-1 rounded-full bg-sky-400/70 shrink-0"
                              />
                            ))}
                          </div>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onGenerateVoiceover(scene.id);
                        }}
                        disabled={generatingVoiceSceneId !== null}
                        title={language === 'id' ? 'Generate ulang suara adegan ini' : 'Regenerate this scene voiceover'}
                        className="rounded px-2 py-1 text-[11px] font-medium bg-white/10 text-white hover:bg-white/20 disabled:opacity-40 shrink-0 cursor-pointer"
                      >
                        {hasAudio ? 'Regen' : 'Speak'}
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Track 3: Subtitles */}
              <div className="h-12 flex items-center py-1.5 relative">
                {scenes.map((scene) => {
                  const blockW = Math.max(108, scene.durationSec * pxPerSecond);
                  return (
                    <div
                      key={`sub-${scene.id}`}
                      style={{ width: `${blockW}px` }}
                      onClick={() => onSelectScene(scene.id, sceneOffsets[scene.id] ?? 0)}
                      className="h-full shrink-0 rounded border border-white/10 bg-[#151923] px-2 flex items-center text-[11px] text-slate-300 truncate mr-0.5 cursor-pointer"
                    >
                      {scene.subtitle || '—'}
                    </div>
                  );
                })}
              </div>

              {/* Playhead Indicator Line */}
              <div
                style={{ left: `${currentTimeSec * pxPerSecond}px` }}
                className="pointer-events-none absolute top-0 bottom-0 z-20 w-0.5 bg-amber-400"
              >
                <div className="w-2.5 h-2.5 -translate-x-[4px] bg-amber-400 rotate-45" />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
