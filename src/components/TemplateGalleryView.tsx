import React, { useState } from 'react';
import { ArrowRight, Film, Loader2, Sparkles, Wand2 } from 'lucide-react';
import {
  CHARACTER_PRESETS,
  QUICK_PROMPTS,
  STORYBOARD_TEMPLATES,
  STYLE_PRESETS,
} from '../data/presets';
import type { LanguageCode, StoryboardTemplate, StylePresetId } from '../types';

interface TemplateGalleryViewProps {
  language: LanguageCode;
  selectedCharacterId: string;
  selectedStyleId: StylePresetId;
  isGeneratingStoryboard: boolean;
  generationError: string | null;
  onGenerateFromPrompt: (params: {
    prompt: string;
    characterId: string;
    styleId: StylePresetId;
    sceneCount: number;
  }) => void;
  onLoadTemplate: (template: StoryboardTemplate) => void;
}

export const TemplateGalleryView: React.FC<TemplateGalleryViewProps> = ({
  language,
  selectedCharacterId,
  selectedStyleId,
  isGeneratingStoryboard,
  generationError,
  onGenerateFromPrompt,
  onLoadTemplate,
}) => {
  const [prompt, setPrompt] = useState(
    language === 'id'
      ? STORYBOARD_TEMPLATES[0].promptStarterId
      : STORYBOARD_TEMPLATES[0].promptStarterEn,
  );
  const [characterId, setCharacterId] = useState(selectedCharacterId);
  const [styleId, setStyleId] = useState<StylePresetId>(selectedStyleId);
  const [sceneCount, setSceneCount] = useState(4);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || isGeneratingStoryboard) return;
    onGenerateFromPrompt({ prompt, characterId, styleId, sceneCount });
  };

  return (
    <div className="space-y-8">
      {/* AI Prompt Storyboard Generator */}
      <section className="rounded-xl border border-white/10 bg-[#151923] p-6">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-5">
          <div>
            <h2 className="text-xl font-semibold text-white tracking-tight">
              AI Cartoon Storyboard Generator
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Generate a consistent multi-scene script, camera plan, and{' '}
              {language === 'id' ? 'Indonesian' : 'English'} narration locked to one character rig.
            </p>
          </div>
          <span className="text-xs text-slate-400 font-mono-tabular">
            Language: {language === 'id' ? 'Bahasa Indonesia (ID)' : 'English (EN)'}
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <textarea
            rows={3}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={
              language === 'id'
                ? 'Deskripsikan ide video kartun Anda (misal: petualangan 4 adegan tentang energi surya)...'
                : 'Describe your cartoon story idea (e.g. a 4-scene explainer on how solar power works)...'
            }
            className="w-full rounded-xl border border-white/10 bg-[#0D1017] px-4 py-3 text-sm text-white placeholder:text-slate-500 focus:border-amber-500 focus:outline-none"
          />

          {/* Quick Prompt Starters */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-400 mr-1">Starter prompts:</span>
            {QUICK_PROMPTS[language].map((sample, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => setPrompt(sample)}
                className="rounded-lg border border-white/10 bg-[#0D1017] px-2.5 py-1.5 text-xs text-slate-300 hover:border-amber-500/40 hover:text-white transition-colors text-left cursor-pointer"
              >
                {sample.slice(0, 58)}...
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 pt-1">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Consistent Character
              </label>
              <select
                value={characterId}
                onChange={(e) => setCharacterId(e.target.value)}
                className="w-full rounded-lg border border-white/10 bg-[#0D1017] px-3 py-2 text-xs text-white focus:border-amber-500 focus:outline-none"
              >
                {CHARACTER_PRESETS.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name} — {language === 'id' ? c.roleId : c.roleEn}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Cartoon Style Preset
              </label>
              <select
                value={styleId}
                onChange={(e) => setStyleId(e.target.value as StylePresetId)}
                className="w-full rounded-lg border border-white/10 bg-[#0D1017] px-3 py-2 text-xs text-white focus:border-amber-500 focus:outline-none"
              >
                {STYLE_PRESETS.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                Scene Count
              </label>
              <select
                value={sceneCount}
                onChange={(e) => setSceneCount(Number(e.target.value))}
                className="w-full rounded-lg border border-white/10 bg-[#0D1017] px-3 py-2 text-xs text-white focus:border-amber-500 focus:outline-none"
              >
                <option value={3}>3 Scenes (~15s)</option>
                <option value={4}>4 Scenes (~22s)</option>
                <option value={5}>5 Scenes (~28s)</option>
                <option value={6}>6 Scenes (~34s)</option>
              </select>
            </div>

            <div className="flex items-end">
              <button
                type="submit"
                disabled={isGeneratingStoryboard || !prompt.trim()}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-50 transition-colors whitespace-nowrap cursor-pointer"
              >
                {isGeneratingStoryboard ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Wand2 className="w-4 h-4" />
                )}
                {isGeneratingStoryboard ? 'Generating Scenes...' : 'Generate Storyboard'}
              </button>
            </div>
          </div>

          {generationError && (
            <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
              {generationError}
            </div>
          )}
        </form>
      </section>

      {/* Pre-Made Storyboard Templates */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between">
          <div>
            <h2 className="text-lg font-semibold text-white">Pre-Made Storyboard Templates</h2>
            <p className="text-sm text-slate-400">
              Ready-to-play 4-scene cartoon templates with Indonesian &amp; English scripts.
            </p>
          </div>
          <span className="text-xs text-slate-400 font-mono-tabular">
            {STORYBOARD_TEMPLATES.length} templates
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {STORYBOARD_TEMPLATES.map((tpl) => {
            const title = language === 'id' ? tpl.titleId : tpl.titleEn;
            const desc = language === 'id' ? tpl.descriptionId : tpl.descriptionEn;
            const starterPrompt = language === 'id' ? tpl.promptStarterId : tpl.promptStarterEn;
            const char = CHARACTER_PRESETS.find((c) => c.id === tpl.defaultCharacterId);

            return (
              <article
                key={tpl.id}
                className="rounded-xl border border-white/10 bg-[#151923] overflow-hidden flex flex-col"
              >
                <div className="relative aspect-video bg-[#0D1017] overflow-hidden">
                  <img
                    src={tpl.coverImage}
                    alt={title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#151923] via-transparent to-transparent" />
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="text-xs text-slate-400 flex items-center gap-2">
                      <span>{tpl.category}</span>
                      <span aria-hidden="true">·</span>
                      <span>{tpl.scenesId.length} scenes</span>
                      <span aria-hidden="true">·</span>
                      <span>Lead: {char?.name ?? 'Bima'}</span>
                    </div>
                    <h3 className="text-base font-semibold text-white">{title}</h3>
                    <p className="text-sm text-slate-400 leading-relaxed">{desc}</p>
                  </div>

                  <div className="flex items-center gap-2.5 pt-2 border-t border-white/10">
                    <button
                      type="button"
                      onClick={() => onLoadTemplate(tpl)}
                      className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Film className="w-3.5 h-3.5" />
                      Open in Timeline
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setPrompt(starterPrompt);
                        setCharacterId(tpl.defaultCharacterId);
                        setStyleId(tpl.defaultStyleId);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-[#0D1017] px-3 py-2 text-xs font-medium text-slate-200 hover:bg-white/5 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                      Use Prompt
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
};
