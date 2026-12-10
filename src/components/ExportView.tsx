import React, { useState } from 'react';
import { CheckCircle2, Download, FileJson, Film, Loader2, Upload } from 'lucide-react';
import type { ProjectState } from '../types';
import { exportCartoonWebM } from '../utils/videoExporter';

interface ExportViewProps {
  project: ProjectState;
  onImportProject: (imported: ProjectState) => void;
}

export const ExportView: React.FC<ExportViewProps> = ({ project, onImportProject }) => {
  const [isExporting, setIsExporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [exportUrl, setExportUrl] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const totalDuration = project.scenes.reduce((acc, s) => acc + s.durationSec, 0);
  const voicedCount = project.scenes.filter((s) => Boolean(s.audioKey)).length;

  const handleExportVideo = async () => {
    setErrorMsg(null);
    setIsExporting(true);
    setProgress(0);
    if (exportUrl) {
      URL.revokeObjectURL(exportUrl);
      setExportUrl(null);
    }

    try {
      const blob = await exportCartoonWebM({
        scenes: project.scenes,
        character: project.character,
        stylePresetId: project.stylePresetId,
        aspectRatio: project.aspectRatio,
        language: project.language,
        showSubtitles: project.showSubtitles,
        onProgress: setProgress,
      });
      const url = URL.createObjectURL(blob);
      setExportUrl(url);

      const a = document.createElement('a');
      a.href = url;
      a.download = `${project.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'kartoflow-video'}.webm`;
      a.click();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to render WebM video.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleExportTemplateJson = () => {
    const json = JSON.stringify(project, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${project.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'storyboard'}.kartoflow.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as ProjectState;
      if (parsed && Array.isArray(parsed.scenes) && parsed.character) {
        onImportProject(parsed);
      } else {
        setErrorMsg('Invalid KartoFlow template JSON file.');
      }
    } catch {
      setErrorMsg('Could not parse the selected JSON file.');
    }
    e.target.value = '';
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <section className="rounded-xl border border-white/10 bg-[#151923] p-6 space-y-5">
        <div className="border-b border-white/10 pb-4">
          <h2 className="text-xl font-semibold text-white">Export Cartoon Video</h2>
          <p className="mt-1 text-sm text-slate-400">
            Render your consistent cartoon timeline with subtitles and cached{' '}
            {project.language === 'id' ? 'Indonesian' : 'English'} AI voiceovers into a WebM video.
          </p>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-2">
          <div>
            <div className="text-xs text-slate-400">Resolution</div>
            <div className="mt-1 text-sm font-semibold font-mono-tabular text-white">
              {project.aspectRatio === '16:9' ? '1280 × 720' : '720 × 1280'}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Total Duration</div>
            <div className="mt-1 text-sm font-semibold font-mono-tabular text-white">
              {totalDuration.toFixed(1)}s
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Lead Rig</div>
            <div className="mt-1 text-sm font-semibold text-white">{project.character.name}</div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Voiceovers Ready</div>
            <div className="mt-1 text-sm font-semibold font-mono-tabular text-white">
              {voicedCount} / {project.scenes.length}
            </div>
          </div>
        </div>

        {isExporting && (
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-300">
              <span>Rendering cartoon frames &amp; mixing voiceover audio...</span>
              <span className="font-mono-tabular text-amber-300">{progress}%</span>
            </div>
            <div className="h-2 w-full rounded-full bg-[#0D1017] overflow-hidden">
              <div
                style={{ width: `${progress}%` }}
                className="h-full bg-amber-500 transition-all duration-150"
              />
            </div>
          </div>
        )}

        {errorMsg && (
          <div className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
            {errorMsg}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExportVideo}
            disabled={isExporting}
            className="inline-flex items-center gap-2 rounded-lg bg-amber-500 px-5 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-50 transition-colors cursor-pointer"
          >
            {isExporting ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Film className="w-4 h-4" />
            )}
            {isExporting ? `Rendering (${progress}%)` : 'Render & Download WebM Video'}
          </button>

          {exportUrl && (
            <a
              href={exportUrl}
              download={`${project.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'kartoflow'}.webm`}
              className="inline-flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-4 py-2.5 text-xs font-semibold text-emerald-200 hover:bg-emerald-500/25 transition-colors"
            >
              <CheckCircle2 className="w-4 h-4" />
              Download Again
            </a>
          )}
        </div>

        {exportUrl && (
          <div className="pt-2">
            <video
              src={exportUrl}
              controls
              className="w-full max-h-[360px] rounded-lg border border-white/10 bg-black"
            />
          </div>
        )}
      </section>

      {/* Portable Offline Template JSON */}
      <section className="rounded-xl border border-white/10 bg-[#151923] p-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h3 className="text-sm font-semibold text-white">Portable Template Backup</h3>
          <p className="text-xs text-slate-400 mt-1">
            Save or import your storyboard structure as JSON to reuse across devices offline.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportTemplateJson}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#0D1017] px-3.5 py-2 text-xs font-medium text-white hover:bg-white/5 transition-colors cursor-pointer"
          >
            <FileJson className="w-3.5 h-3.5 text-amber-400" />
            Export JSON
          </button>

          <label className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#0D1017] px-3.5 py-2 text-xs font-medium text-white hover:bg-white/5 transition-colors cursor-pointer">
            <Upload className="w-3.5 h-3.5 text-sky-400" />
            Import JSON
            <input type="file" accept=".json" onChange={handleImportJson} className="hidden" />
          </label>
        </div>
      </section>
    </div>
  );
};
