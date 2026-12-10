import type { AspectRatioMode, CharacterPreset, LanguageCode, SceneItem, StylePresetId } from '../types';
import { getActiveSpeakerAtTime } from '../components/CartoonStage';
import { ThreeStageEngine, getTransitionFadeAlpha } from '../three/stageEngine';
import { loadAudioClip } from './audioStorage';
import {
  drawInsertSpotlightCanvas,
  resolveSceneInsertDetail,
} from './insertDetailRenderer';

export interface ExportVideoOptions {
  scenes: SceneItem[];
  character: CharacterPreset;
  stylePresetId: StylePresetId;
  aspectRatio: AspectRatioMode;
  language?: LanguageCode;
  showSubtitles: boolean;
  onProgress: (percent: number) => void;
}

function drawExportSubtitle(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  text: string,
) {
  if (!text.trim()) return;
  const maxWidth = width * 0.84;
  const fontSize = Math.round(height * 0.032);
  ctx.save();
  ctx.font = `700 ${fontSize}px "Plus Jakarta Sans", system-ui, sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  // Wrap into up to 2 lines
  const words = text.trim().split(/\s+/);
  const lines: string[] = [];
  let line = '';
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxWidth && line) {
      lines.push(line);
      line = w;
    } else {
      line = test;
    }
  }
  if (line) lines.push(line);

  const lineH = fontSize * 1.3;
  const boxH = lines.length * lineH + 26;
  const boxW = Math.min(
    maxWidth + 44,
    Math.max(...lines.map((l) => ctx.measureText(l).width)) + 48,
  );
  const boxX = (width - boxW) / 2;
  const boxY = height - boxH - Math.round(height * 0.045);

  ctx.fillStyle = 'rgba(13, 16, 23, 0.84)';
  ctx.beginPath();
  ctx.roundRect(boxX, boxY, boxW, boxH, 12);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  lines.forEach((l, idx) => {
    const ly = boxY + 13 + lineH * (idx + 0.5);
    ctx.fillText(l, width / 2, ly);
  });
  ctx.restore();
}

export async function exportCartoonWebM(options: ExportVideoOptions): Promise<Blob> {
  const { scenes, character, stylePresetId, aspectRatio, language = 'id', showSubtitles, onProgress } = options;
  if (scenes.length === 0) {
    throw new Error('Add at least one scene before exporting.');
  }

  const width = aspectRatio === '16:9' ? 1280 : 720;
  const height = aspectRatio === '16:9' ? 720 : 1280;

  // Offscreen 3D WebGL stage + composite 2D canvas for video + burned subtitles
  const glCanvas = document.createElement('canvas');
  glCanvas.width = width;
  glCanvas.height = height;

  const exportCanvas = document.createElement('canvas');
  exportCanvas.width = width;
  exportCanvas.height = height;
  const ctx = exportCanvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context is unavailable.');
  }

  const engine = new ThreeStageEngine({
    canvas: glCanvas,
    width,
    height,
    interactive: false,
    preserveDrawingBuffer: true,
  });

  // Prepare Web Audio mix for synchronized voiceovers
  const audioCtx = new AudioContext();
  const dest = audioCtx.createMediaStreamDestination();
  const analyser = audioCtx.createAnalyser();
  analyser.fftSize = 256;
  const freqData = new Uint8Array(analyser.frequencyBinCount);

  const sceneBuffers: Array<{ startSec: number; buffer: AudioBuffer | null }> = [];
  let cursor = 0;
  for (const scene of scenes) {
    let decoded: AudioBuffer | null = null;
    if (scene.audioKey) {
      const dataUrl = await loadAudioClip(scene.audioKey);
      if (dataUrl) {
        try {
          const resp = await fetch(dataUrl);
          const arr = await resp.arrayBuffer();
          decoded = await audioCtx.decodeAudioData(arr);
        } catch {
          decoded = null;
        }
      }
    }
    sceneBuffers.push({ startSec: cursor, buffer: decoded });
    cursor += scene.durationSec;
  }

  const totalDurationSec = Math.max(1, cursor);
  const canvasStream = exportCanvas.captureStream(30);
  const combinedTracks = [
    ...canvasStream.getVideoTracks(),
    ...dest.stream.getAudioTracks(),
  ];
  const combinedStream = new MediaStream(combinedTracks);

  const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp9,opus')
    ? 'video/webm;codecs=vp9,opus'
    : MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus')
      ? 'video/webm;codecs=vp8,opus'
      : 'video/webm';

  const recorder = new MediaRecorder(combinedStream, {
    mimeType,
    videoBitsPerSecond: 4_500_000,
  });

  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (ev) => {
    if (ev.data.size > 0) chunks.push(ev.data);
  };

  const recordingDone = new Promise<Blob>((resolve, reject) => {
    recorder.onstop = () => {
      engine.dispose();
      audioCtx.close().catch(() => undefined);
      resolve(new Blob(chunks, { type: mimeType }));
    };
    recorder.onerror = () => {
      engine.dispose();
      audioCtx.close().catch(() => undefined);
      reject(new Error('Video recording failed.'));
    };
  });

  if (audioCtx.state === 'suspended') {
    await audioCtx.resume();
  }

  const audioBaseTime = audioCtx.currentTime + 0.08;
  sceneBuffers.forEach(({ startSec, buffer }) => {
    if (!buffer) return;
    const src = audioCtx.createBufferSource();
    src.buffer = buffer;
    src.connect(analyser);
    analyser.connect(dest);
    src.start(audioBaseTime + startSec);
  });

  recorder.start(250);

  const startMs = performance.now();
  let lastFrameMs = startMs;

  await new Promise<void>((resolve) => {
    const tick = () => {
      const nowMs = performance.now();
      const elapsedSec = (nowMs - startMs) / 1000;
      const deltaSec = Math.min(0.1, Math.max(0.001, (nowMs - lastFrameMs) / 1000));
      lastFrameMs = nowMs;

      if (elapsedSec >= totalDurationSec) {
        onProgress(100);
        resolve();
        return;
      }

      // Determine active scene
      let accum = 0;
      let activeScene = scenes[0];
      let activeSceneIndex = 0;
      let sceneElapsed = 0;
      for (let i = 0; i < scenes.length; i++) {
        const s = scenes[i];
        if (elapsedSec < accum + s.durationSec || i === scenes.length - 1) {
          activeScene = s;
          activeSceneIndex = i;
          sceneElapsed = Math.max(0, elapsedSec - accum);
          break;
        }
        accum += s.durationSec;
      }

      analyser.getByteFrequencyData(freqData);
      let sum = 0;
      for (let i = 0; i < 24; i++) sum += freqData[i];
      const avg = sum / 24 / 255;
      const mouthOpen =
        avg > 0.04
          ? Math.min(1, avg * 2.4)
          : activeScene.action === 'talk'
            ? (Math.sin(elapsedSec * 14) + 1) * 0.25
            : 0;

      const activeSpeakerRole = getActiveSpeakerAtTime(activeScene, sceneElapsed);
      engine.syncAssets(character, stylePresetId, scenes, activeScene);
      engine.stepAndRender({
        scenes,
        activeSceneIndex,
        sceneElapsedSec: sceneElapsed,
        globalTimeSec: elapsedSec,
        deltaSec,
        isPlaying: true,
        mouthOpen,
        isPortrait: aspectRatio === '9:16',
        activeSpeakerRole,
      });

      ctx.clearRect(0, 0, width, height);
      ctx.drawImage(glCanvas, 0, 0, width, height);

      const fadeAlpha = getTransitionFadeAlpha(scenes, activeSceneIndex, sceneElapsed);
      if (fadeAlpha > 0.01) {
        ctx.save();
        ctx.fillStyle = `rgba(5, 6, 8, ${fadeAlpha.toFixed(3)})`;
        ctx.fillRect(0, 0, width, height);
        if (activeScene.sceneTransition === 'blank' && fadeAlpha > 0.45) {
          const cap = activeScene.subtitle.trim() || activeScene.title;
          if (cap) {
            ctx.globalAlpha = fadeAlpha;
            ctx.fillStyle = '#FFFFFF';
            ctx.font = `700 ${Math.round(height * 0.036)}px "Plus Jakarta Sans", system-ui, sans-serif`;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(cap, width / 2, height / 2, width * 0.8);
          }
        }
        ctx.restore();
      }

      if (activeScene.sceneTransition !== 'blank') {
        const insertDetail = resolveSceneInsertDetail(
          activeScene,
          character.name,
          activeScene.audioLanguage ?? language,
        );
        if (insertDetail) {
          const sceneProgress = Math.min(
            1,
            Math.max(0, sceneElapsed / Math.max(0.5, activeScene.durationSec)),
          );
          drawInsertSpotlightCanvas(
            ctx,
            width,
            height,
            insertDetail,
            sceneProgress,
            character.name,
            aspectRatio === '9:16',
          );
        }
      }

      if (showSubtitles && activeScene.sceneTransition !== 'blank' && activeScene.subtitle.trim()) {
        drawExportSubtitle(ctx, width, height, activeScene.subtitle);
      }

      onProgress(Math.min(99, Math.round((elapsedSec / totalDurationSec) * 100)));
      requestAnimationFrame(tick);
    };

    requestAnimationFrame(tick);
  });

  recorder.stop();
  return recordingDone;
}
