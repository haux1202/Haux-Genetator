import React from 'react';
import { BookOpen, Compass, Mail, MapPin, MessageCircle, Sparkles } from 'lucide-react';
import type { AspectRatioMode, LanguageCode, SceneItem } from '../types';
import { resolveSceneInsertDetail } from '../utils/insertDetailRenderer';

interface InsertSpotlightCardProps {
  scene: SceneItem;
  heroName: string;
  language: LanguageCode;
  aspectRatio: AspectRatioMode;
  sceneElapsedSec: number;
}

export const InsertSpotlightCard: React.FC<InsertSpotlightCardProps> = ({
  scene,
  heroName,
  language,
  aspectRatio,
  sceneElapsedSec,
}) => {
  const detail = resolveSceneInsertDetail(scene, heroName, language);
  if (!detail) return null;

  const duration = Math.max(0.5, scene.durationSec);
  const progress = Math.min(1, Math.max(0, sceneElapsedSec / duration));
  const enterT = Math.min(1, progress / 0.14);
  const eased = 1 - Math.pow(1 - enterT, 3);
  if (eased <= 0.02) return null;

  const isPortrait = aspectRatio === '9:16';

  const positionClass = isPortrait
    ? 'top-3 left-1/2 -translate-x-1/2 w-[82%] max-h-[34%]'
    : 'top-4 right-4 w-[38%] max-w-[270px] max-h-[70%]';

  if (detail.kind === 'phone_chat') {
    const messages = detail.messages.slice(0, 3);
    const senderInitial = (detail.senderOrTitle || 'C').charAt(0).toUpperCase();

    return (
      <div
        style={{
          opacity: eased,
          transform: `scale(${(0.92 + 0.08 * eased).toFixed(3)})`,
        }}
        className={`pointer-events-none absolute ${positionClass} rounded-[18px] border-2 border-slate-500/50 bg-[#0B111E] p-1.5 shadow-2xl flex flex-col`}
      >
        <div className="rounded-[13px] bg-[#111927] overflow-hidden flex flex-col">
          {/* Chat Header */}
          <div className="flex items-center gap-2 bg-[#182235] px-2.5 py-2 border-b border-white/10">
            <div className="relative w-7 h-7 rounded-full bg-amber-400 text-slate-950 font-extrabold text-xs flex items-center justify-center shrink-0">
              {senderInitial}
              <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-[#182235]" />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-bold text-white truncate">
                {detail.senderOrTitle || 'Chat'}
              </p>
              <p className="text-[9px] font-medium text-sky-400 flex items-center gap-1 truncate">
                <MessageCircle className="w-2.5 h-2.5" />
                {detail.appOrHeader || 'KartoChat'} · Online
              </p>
            </div>
          </div>

          {/* Chat Bubbles */}
          <div className="p-2 space-y-1.5 overflow-hidden">
            {messages.map((msg, idx) => {
              const reveal = Math.min(1, Math.max(0, (progress - (0.08 + idx * 0.2)) / 0.14));
              if (reveal <= 0.05) return null;
              const isHero = msg.from === 'hero';
              return (
                <div
                  key={idx}
                  style={{ opacity: reveal }}
                  className={`flex ${isHero ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[88%] rounded-xl px-2.5 py-1.5 text-[10px] leading-snug shadow-sm ${
                      isHero
                        ? 'bg-sky-600 text-white rounded-br-sm'
                        : 'bg-[#243047] text-slate-100 rounded-bl-sm'
                    }`}
                  >
                    <p>{msg.text}</p>
                    <p
                      className={`mt-0.5 text-[8px] text-right ${
                        isHero ? 'text-sky-100/80' : 'text-slate-400'
                      }`}
                    >
                      {msg.time || '08:14'} {isHero ? '✓✓' : ''}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {detail.highlightClue && (
            <div className="mx-2 mb-2 rounded-lg bg-[#1B273D] border border-amber-400/25 px-2 py-1 flex items-center gap-1.5">
              <Sparkles className="w-2.5 h-2.5 text-amber-400 shrink-0" />
              <span className="text-[9px] font-semibold text-amber-200 truncate">
                {detail.highlightClue}
              </span>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (detail.kind === 'map') {
    const lines = detail.bodyLines ?? [];
    return (
      <div
        style={{
          opacity: eased,
          transform: `scale(${(0.92 + 0.08 * eased).toFixed(3)})`,
        }}
        className={`pointer-events-none absolute ${positionClass} rounded-xl border-2 border-amber-800 bg-[#F4E6C3] p-2.5 shadow-2xl text-amber-950 space-y-2`}
      >
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <span className="block text-[8px] font-bold uppercase tracking-wider text-amber-800">
              {detail.appOrHeader || 'Trail Map'}
            </span>
            <p className="text-[11px] font-extrabold truncate">{detail.senderOrTitle}</p>
          </div>
          <Compass className="w-4 h-4 text-red-700 shrink-0" />
        </div>

        <div className="relative h-16 rounded-lg bg-[#E8D5A7] border border-amber-700/30 overflow-hidden px-2 py-1">
          <svg viewBox="0 0 180 60" className="w-full h-full">
            <path
              d="M 16 48 Q 65 12, 102 42 T 158 16"
              fill="none"
              stroke="#B91C1C"
              strokeWidth="2.5"
              strokeDasharray="5 4"
            />
            <circle cx="16" cy="48" r="4" fill="#15803D" />
            <path d="M 152 10 L 164 22 M 164 10 L 152 22" stroke="#DC2626" strokeWidth="3" />
          </svg>
        </div>

        {lines.slice(0, 2).map((ln, idx) => (
          <p key={idx} className="text-[10px] font-medium leading-snug text-amber-950">
            {ln}
          </p>
        ))}

        {detail.highlightClue && (
          <div className="rounded-md bg-amber-900/10 border border-amber-700/30 px-2 py-1 flex items-center gap-1">
            <MapPin className="w-3 h-3 text-red-700 shrink-0" />
            <span className="text-[9px] font-bold text-amber-900 truncate">
              {detail.highlightClue}
            </span>
          </div>
        )}
      </div>
    );
  }

  const isBook = detail.kind === 'book';
  const lines =
    detail.bodyLines && detail.bodyLines.length > 0
      ? detail.bodyLines
      : detail.messages.map((m) => `${m.senderName}: ${m.text}`);

  return (
    <div
      style={{
        opacity: eased,
        transform: `scale(${(0.92 + 0.08 * eased).toFixed(3)})`,
      }}
      className={`pointer-events-none absolute ${positionClass} rounded-xl border-2 ${
        isBook ? 'border-amber-800 bg-[#FAF6EC]' : 'border-[#C28E5C] bg-[#FBF3E2]'
      } p-2.5 shadow-2xl text-[#291D15] space-y-1.5`}
    >
      <div className="flex items-start justify-between gap-2 border-b border-amber-800/20 pb-1.5">
        <div className="min-w-0">
          <span className="text-[8px] font-bold uppercase tracking-wider text-amber-700 flex items-center gap-1">
            {isBook ? <BookOpen className="w-2.5 h-2.5" /> : <Mail className="w-2.5 h-2.5" />}
            {detail.appOrHeader || (isBook ? 'Journal' : 'Letter')}
          </span>
          <p className="text-[11px] font-bold font-serif truncate">
            {detail.senderOrTitle || heroName}
          </p>
        </div>
        {!isBook && (
          <div className="w-6 h-6 rounded-full bg-red-700 border border-red-300 text-red-100 text-[9px] font-serif font-bold flex items-center justify-center shrink-0">
            {heroName.charAt(0).toUpperCase()}
          </div>
        )}
      </div>

      <div className="space-y-1">
        {lines.slice(0, 3).map((ln, idx) => {
          const reveal = Math.min(1, Math.max(0, (progress - (0.1 + idx * 0.16)) / 0.14));
          if (reveal <= 0.05) return null;
          return (
            <p
              key={idx}
              style={{ opacity: reveal }}
              className="text-[10px] leading-snug font-serif text-[#3B2B22] border-b border-amber-900/15 pb-0.5"
            >
              {ln}
            </p>
          );
        })}
      </div>

      {detail.highlightClue && (
        <div className="rounded-md bg-amber-100 border border-amber-500/60 px-2 py-1">
          <p className="text-[9px] font-bold text-amber-900 truncate">{detail.highlightClue}</p>
        </div>
      )}
    </div>
  );
};
