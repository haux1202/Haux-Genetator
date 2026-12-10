import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Clapperboard,
  FastForward,
  Loader2,
  Lock,
  MapPin,
  Sparkles,
  Volume2,
} from 'lucide-react';
import { QUICK_PROMPTS } from '../data/presets';
import type { LanguageCode, ProjectState } from '../types';

interface OneClickEpisodeBarProps {
  language: LanguageCode;
  currentProject: ProjectState;
  episodes: ProjectState[];
  generationProgressLabel: string | null;
  onOneClickGenerate: (params: {
    prompt: string;
    sceneCount: number;
    includeVoiceover: boolean;
    asNextEpisode: boolean;
  }) => void;
  onSelectEpisode: (episodeId: string) => void;
  onUpdatePreviousStoryText: (text: string) => void;
}

export const OneClickEpisodeBar: React.FC<OneClickEpisodeBarProps> = ({
  language,
  currentProject,
  episodes,
  generationProgressLabel,
  onOneClickGenerate,
  onSelectEpisode,
  onUpdatePreviousStoryText,
}) => {
  const [prompt, setPrompt] = useState(
    language === 'id'
      ? 'Bima di dalam rumahnya membaca surat misterius lalu membuka handphone dan berjalan ke Kedai Nenek Tua'
      : 'Bima inside his cozy house reads a mysterious letter, checks his phone, and visits Grandma at her cafe',
  );
  const [sceneCount, setSceneCount] = useState(4);
  const [includeVoiceover, setIncludeVoiceover] = useState(true);
  const [showMemory, setShowMemory] = useState(false);

  const isBusy = generationProgressLabel !== null;

  const knownLocations = useMemo(() => {
    const map = new Map<string, { name: string; env: string }>();
    for (const loc of currentProject.seriesBible?.knownLocations ?? []) {
      map.set(`${loc.environmentType}:${loc.locationName.toLowerCase()}`, {
        name: loc.locationName,
        env: loc.environmentType,
      });
    }
    for (const sc of currentProject.scenes) {
      if (sc.sceneTransition === 'blank') continue;
      const name = sc.customBackdrop?.locationName || sc.backdropId;
      const env = sc.customBackdrop?.environmentType || sc.backdropId;
      map.set(`${env}:${name.toLowerCase()}`, { name, env });
    }
    return Array.from(map.values());
  }, [currentProject]);

  const storyTextValue =
    currentProject.seriesBible?.previousStoryText ??
    currentProject.scenes
      .filter((s) => s.sceneTransition !== 'blank')
      .map((s) => `${s.title}: ${s.narration}`)
      .join(' ');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || isBusy) return;
    onOneClickGenerate({
      prompt: prompt.trim(),
      sceneCount,
      includeVoiceover,
      asNextEpisode: false,
    });
  };

  const handleNextEpisode = () => {
    if (isBusy) return;
    const nextNum = (currentProject.episodeNumber ?? 1) + 1;
    const autoPrompt =
      prompt.trim() ||
      (language === 'id'
        ? `Lanjutan Episode ${nextNum} dari kisah ${currentProject.title}`
        : `Continuation Episode ${nextNum} following ${currentProject.title}`);
    onOneClickGenerate({
      prompt: autoPrompt,
      sceneCount,
      includeVoiceover,
      asNextEpisode: true,
    });
  };

  return (
    <section className="rounded-xl border border-white/10 bg-[#151923] p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Clapperboard className="w-4 h-4 text-amber-400 shrink-0" />
          <h2 className="text-sm font-semibold text-white">1-Click Episode Generator</h2>
          <span className="text-xs text-slate-400 hidden sm:inline">
            Generates scenes, text, 3D houses &amp; props, character movement &amp; voiceover
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowMemory((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#0D1017] px-2.5 py-1.5 text-xs font-medium text-slate-200 hover:border-amber-500/40 transition-colors cursor-pointer"
          >
            <BookOpen className="w-3.5 h-3.5 text-amber-400" />
            <span>
              {language === 'id' ? 'Data Kontinuitas' : 'Series Memory'} ({knownLocations.length}{' '}
              Maps)
            </span>
            {showMemory ? (
              <ChevronUp className="w-3.5 h-3.5 text-slate-400" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            )}
          </button>

          {episodes.length > 0 && (
            <div className="flex items-center gap-2">
              <label htmlFor="episode-switcher" className="text-xs text-slate-400 whitespace-nowrap">
                Episodes:
              </label>
              <select
                id="episode-switcher"
                value={currentProject.id}
                onChange={(e) => onSelectEpisode(e.target.value)}
                className="rounded-lg border border-white/10 bg-[#0D1017] px-2.5 py-1.5 text-xs text-white focus:border-amber-500 focus:outline-none max-w-[200px]"
              >
                {episodes.map((ep, idx) => (
                  <option key={ep.id} value={ep.id}>
                    Ep {ep.episodeNumber ?? idx + 1}: {ep.title}
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      </div>

      {/* Series Data Memory Drawer (3D Maps + Locked Character + Story Context Text) */}
      {showMemory && (
        <div className="rounded-lg border border-white/10 bg-[#0D1017] p-3 space-y-2.5 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-1.5 rounded-md border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-amber-200">
              <Lock className="w-3 h-3 text-amber-400" />
              <span>
                Character Lock: <strong>{currentProject.character.name}</strong> (
                {currentProject.character.species}, {currentProject.character.accessory})
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <MapPin className="w-3.5 h-3.5 text-sky-400 shrink-0" />
              <span className="text-slate-400">Latar 3D:</span>
              {knownLocations.map((loc, idx) => (
                <span
                  key={`${loc.name}-${idx}`}
                  className="rounded border border-white/10 bg-[#151923] px-2 py-0.5 text-[11px] text-slate-200"
                >
                  {loc.name} ({loc.env})
                </span>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1">
              {language === 'id'
                ? 'Teks Konteks Cerita Sebelumnya (otomatis dibaca AI saat Next Ep):'
                : 'Previous Story Context Text (fed to AI on Next Ep):'}
            </label>
            <textarea
              rows={2}
              value={storyTextValue}
              onChange={(e) => onUpdatePreviousStoryText(e.target.value)}
              className="w-full rounded-md border border-white/10 bg-[#151923] px-2.5 py-1.5 text-xs text-slate-200 focus:border-amber-500 focus:outline-none"
            />
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex flex-col lg:flex-row gap-2.5">
        <input
          type="text"
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder={
            language === 'id'
              ? 'Tulis ide episode (adegan, latar tempat, & cerita otomatis dibuat)...'
              : 'Write an episode idea (scenes, settings, motion & script auto-generated)...'
          }
          className="flex-1 rounded-lg border border-white/10 bg-[#0D1017] px-3.5 py-2 text-sm text-white placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
        />

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={sceneCount}
            onChange={(e) => setSceneCount(Number(e.target.value))}
            aria-label="Scene count"
            className="rounded-lg border border-white/10 bg-[#0D1017] px-2.5 py-2 text-xs text-white focus:border-amber-500 focus:outline-none"
          >
            <option value={3}>3 Scenes</option>
            <option value={4}>4 Scenes</option>
            <option value={5}>5 Scenes</option>
            <option value={6}>6 Scenes</option>
          </select>

          <button
            type="button"
            onClick={() => setIncludeVoiceover((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
              includeVoiceover
                ? 'border-sky-500/40 bg-sky-500/15 text-sky-200'
                : 'border-white/10 bg-[#0D1017] text-slate-400 hover:text-white'
            }`}
            title="Automatically synthesize AI voiceover for all generated scenes"
          >
            <Volume2 className="w-3.5 h-3.5" />
            Auto Voice ({language.toUpperCase()})
          </button>

          <button
            type="submit"
            disabled={isBusy || !prompt.trim()}
            className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
          >
            {isBusy ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Sparkles className="w-3.5 h-3.5" />
            )}
            {isBusy ? generationProgressLabel : '1-Click Generate'}
          </button>

          <button
            type="button"
            onClick={handleNextEpisode}
            disabled={isBusy}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#1D2230] px-3 py-2 text-xs font-medium text-white hover:bg-[#262D3F] disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
            title="Generate Episode N+1 continuing the story, reusing 3D locations & keeping the same character"
          >
            <FastForward className="w-3.5 h-3.5 text-amber-400" />
            Next Ep
          </button>
        </div>
      </form>

      {/* Quick Episode Prompts */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[11px] text-slate-400">Quick ideas:</span>
        {QUICK_PROMPTS[language].map((sample, i) => (
          <button
            key={i}
            type="button"
            onClick={() => setPrompt(sample)}
            className="rounded-md border border-white/10 bg-[#0D1017] px-2.5 py-1 text-[11px] text-slate-300 hover:border-amber-500/40 hover:text-white transition-colors truncate max-w-[280px] cursor-pointer"
          >
            {sample}
          </button>
        ))}
      </div>
    </section>
  );
};
