import React, { useEffect } from 'react';
import {
  BookOpen,
  Calendar,
  ClipboardCheck,
  GraduationCap,
  MessageCircle,
  Sparkles,
  Stethoscope,
  User,
  Wrench,
  X,
} from 'lucide-react';
import type { LanguageCode, TownInteractiveNote } from '../types';

interface InteractiveNoteModalProps {
  note: TownInteractiveNote | null;
  language: LanguageCode;
  onClose: () => void;
}

export const InteractiveNoteModal: React.FC<InteractiveNoteModalProps> = ({
  note,
  language,
  onClose,
}) => {
  useEffect(() => {
    if (!note) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [note, onClose]);

  if (!note) return null;

  const title = language === 'id' ? note.titleId : note.titleEn;
  const lines = language === 'id' ? note.linesId : note.linesEn;

  const renderBody = () => {
    if (note.kind === 'phone_chat') {
      return (
        <div className="mx-auto w-full max-w-sm rounded-[28px] border-4 border-slate-700 bg-[#0B1220] p-4 shadow-2xl space-y-3">
          <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-full bg-emerald-500/25 border border-emerald-400/50 flex items-center justify-center text-emerald-300">
                <MessageCircle className="w-4 h-4" />
              </div>
              <div>
                <div className="text-xs font-bold text-white">{note.author}</div>
                <div className="text-[10px] text-emerald-400">{title}</div>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full p-1.5 text-slate-400 hover:text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="space-y-2 py-1 max-h-[300px] overflow-y-auto">
            {lines.map((line, i) => {
              const isMine = i % 2 === 1;
              return (
                <div
                  key={i}
                  className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2 text-xs leading-relaxed shadow ${
                      isMine
                        ? 'bg-emerald-600 text-white rounded-br-sm'
                        : 'bg-[#1E293B] text-slate-100 rounded-bl-sm border border-white/10'
                    }`}
                  >
                    {line}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[10px] text-slate-400">
            <span>{note.dateStamp}</span>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-emerald-500 px-3 py-1 text-xs font-semibold text-slate-950 hover:bg-emerald-400 cursor-pointer"
            >
              {language === 'id' ? 'Tutup HP' : 'Close Phone'}
            </button>
          </div>
        </div>
      );
    }

    if (note.kind === 'school_board') {
      return (
        <div className="w-full max-w-lg rounded-xl border-[6px] border-[#92400E] bg-[#14532D] p-5 shadow-2xl text-slate-50 space-y-4">
          <div className="flex items-start justify-between gap-3 border-b border-emerald-200/20 pb-3">
            <div className="flex items-center gap-2.5">
              <GraduationCap className="w-5 h-5 text-amber-300 shrink-0" />
              <div>
                <div className="text-[10px] uppercase tracking-widest text-emerald-200/80 font-semibold">
                  {language === 'id' ? 'Papan Tulis Sekolah' : 'Classroom Chalkboard'}
                </div>
                <h3 className="text-base font-bold text-white">{title}</h3>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-1.5 text-emerald-100 hover:bg-white/10 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <ul className="space-y-2.5 text-sm leading-relaxed font-medium text-emerald-50">
            {lines.map((line, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <span className="mt-1.5 w-1.5 h-1.5 rounded-full bg-amber-300 shrink-0" />
                <span>{line}</span>
              </li>
            ))}
          </ul>

          <div className="pt-3 border-t border-emerald-200/20 flex items-center justify-between text-xs text-emerald-200/90">
            <span>{note.author} · {note.dateStamp}</span>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg bg-amber-400 px-3.5 py-1.5 text-xs font-bold text-slate-950 hover:bg-amber-300 cursor-pointer"
            >
              {language === 'id' ? 'Selesai Membaca' : 'Done Reading'}
            </button>
          </div>
        </div>
      );
    }

    const isMedical = note.kind === 'medical_chart';
    const isWorkshop = note.kind === 'work_order';

    const paperBg = isMedical
      ? 'bg-[#F8FAFC] border-[#334155] text-slate-800'
      : isWorkshop
        ? 'bg-[#FFFDF5] border-[#B45309] text-slate-900'
        : 'bg-[#FBF3DC] border-[#92400E] text-[#3B2A1A]';

    const HeaderIcon = isMedical
      ? Stethoscope
      : isWorkshop
        ? Wrench
        : note.kind === 'diary'
          ? BookOpen
          : ClipboardCheck;

    const badgeColor = isMedical
      ? 'bg-rose-600 text-white'
      : isWorkshop
        ? 'bg-amber-500 text-slate-950'
        : 'bg-[#92400E] text-amber-50';

    return (
      <div className={`w-full max-w-lg rounded-2xl border-4 ${paperBg} p-5 sm:p-6 shadow-2xl space-y-4`}>
        {/* Clipboard / Document Header */}
        <div className="flex items-start justify-between gap-3 border-b-2 border-current/15 pb-3">
          <div className="space-y-1">
            <span className={`inline-flex items-center gap-1.5 rounded-md px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${badgeColor}`}>
              <HeaderIcon className="w-3 h-3" />
              {isMedical
                ? language === 'id'
                  ? 'Rekam Medis Rumah Sakit'
                  : 'Hospital Medical Chart'
                : isWorkshop
                  ? language === 'id'
                    ? 'Surat Kerja Bengkel'
                    : 'Workshop Repair Order'
                  : language === 'id'
                    ? 'Catatan Interaktif'
                    : 'Interactive Note'}
            </span>
            <h3 className="text-lg font-extrabold leading-snug">{title}</h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 hover:bg-black/10 transition-colors cursor-pointer"
            aria-label="Close note"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Metadata row */}
        <div className="flex flex-wrap items-center gap-4 text-xs opacity-80">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <User className="w-3.5 h-3.5" />
            {note.author}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Calendar className="w-3.5 h-3.5" />
            {note.dateStamp}
          </span>
        </div>

        {/* Readable Note Content */}
        <div className="rounded-xl bg-black/[0.04] border border-black/10 p-4 space-y-2.5">
          {lines.map((line, i) => (
            <p key={i} className="text-sm leading-relaxed font-medium">
              {line}
            </p>
          ))}
        </div>

        <div className="flex items-center justify-between pt-1">
          <span className="inline-flex items-center gap-1 text-[11px] font-semibold opacity-75">
            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            {language === 'id' ? 'Petunjuk cerita tersimpan' : 'Story clue inspected'}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            {language === 'id' ? 'Tutup Catatan' : 'Close Note'}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#06080D]/85 p-4"
      onClick={onClose}
    >
      <div onClick={(e) => e.stopPropagation()} className="w-full flex justify-center">
        {renderBody()}
      </div>
    </div>
  );
};
