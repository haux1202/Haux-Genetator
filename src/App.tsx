import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Clapperboard,
  Film,
  Languages,
  LayoutGrid,
  Loader2,
  Plus,
  UserSquare2,
  X,
} from 'lucide-react';
import { CartoonStage } from './components/CartoonStage';
import { CharacterPresetView } from './components/CharacterPresetView';
import { ExportView } from './components/ExportView';
import { OneClickEpisodeBar } from './components/OneClickEpisodeBar';
import { OfflineIndicator, PWAInstallButton } from './components/PWAControls';
import { SceneInspector } from './components/SceneInspector';
import { TemplateGalleryView } from './components/TemplateGalleryView';
import { TimelineEditor } from './components/TimelineEditor';
import { CHARACTER_PRESETS, STORYBOARD_TEMPLATES } from './data/presets';
import type {
  AspectRatioMode,
  BackdropId,
  CameraMotion,
  CharacterAction,
  CharacterExpression,
  CharacterFacing,
  CharacterPreset,
  CustomBackdropSpec,
  DialogueTurn,
  EnvironmentType,
  InsertChatMessage,
  InsertDetailKind,
  LanguageCode,
  NpcRoleType,
  ProjectState,
  SceneInsertDetail,
  SceneItem,
  SceneTransitionMode,
  SensoryEffectType,
  SeriesBible,
  SeriesLocationMemory,
  SpeakerTiming,
  StoryboardTemplate,
  StoryPropType,
  StylePresetId,
  TimeOfDay,
  VoiceActorName,
  WeatherEffect,
  WorldObjectSlot,
} from './types';
import {
  loadAudioClip,
  loadEpisodesLocally,
  loadProjectLocally,
  measureAudioDuration,
  saveAudioClip,
  saveEpisodesLocally,
  saveProjectLocally,
} from './utils/audioStorage';

type StudioTab = 'studio' | 'templates' | 'characters' | 'export';

function makeId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

async function safeParseJson(resp: Response): Promise<Record<string, unknown>> {
  const raw = await resp.text();
  try {
    return JSON.parse(raw) as Record<string, unknown>;
  } catch {
    throw new Error(
      `Server returned an unexpected response (${resp.status}). Please retry in a moment.`,
    );
  }
}

function buildProjectFromTemplate(
  template: StoryboardTemplate,
  language: LanguageCode,
): ProjectState {
  const char =
    CHARACTER_PRESETS.find((c) => c.id === template.defaultCharacterId) ?? CHARACTER_PRESETS[0];
  const rawScenes = language === 'id' ? template.scenesId : template.scenesEn;
  return {
    id: makeId('proj'),
    title: language === 'id' ? template.titleId : template.titleEn,
    summary: language === 'id' ? template.descriptionId : template.descriptionEn,
    episodeNumber: 1,
    language,
    aspectRatio: template.aspectRatio,
    stylePresetId: template.defaultStyleId,
    character: { ...char },
    showSubtitles: true,
    scenes: rawScenes.map((s) => ({ ...s, id: makeId('sc') })),
    updatedAt: Date.now(),
  };
}

const VALID_ENVS = new Set<EnvironmentType>([
  'village',
  'lab',
  'space',
  'forest',
  'park',
  'city',
  'beach',
  'market',
  'classroom',
  'station',
  'mountain',
  'cafe',
  'house',
]);
const VALID_TIMES = new Set<TimeOfDay>(['morning', 'noon', 'sunset', 'night']);
const VALID_WEATHERS = new Set<WeatherEffect>([
  'none',
  'rain',
  'fireflies',
  'snow',
  'stars',
  'petals',
]);
const VALID_FACINGS = new Set<CharacterFacing>(['front', 'left', 'right']);
const VALID_INTERACT_OBJECTS = new Set<WorldObjectSlot>([
  'auto',
  'npc',
  'house',
  'landmark',
  'workstation',
  'beacon',
  'crate',
  'seating',
  'none',
]);
const VALID_NPC_ROLES = new Set<NpcRoleType>([
  'none',
  'elder_woman',
  'elder_man',
  'vendor',
  'child',
  'teacher',
  'doctor',
  'mechanic',
  'cat_companion',
  'robot_companion',
]);
const VALID_SENSORY_FX = new Set<SensoryEffectType>([
  'none',
  'aroma_steam',
  'flower_scent',
  'sparkle_magic',
  'musical_notes',
  'ember_glow',
]);
const VALID_STORY_PROPS = new Set<StoryPropType>([
  'none',
  'pot_steam',
  'tea_table',
  'food_stall',
  'flower_cart',
  'compass_pedestal',
  'bookshelf',
  'guitar_stage',
  'desk_reading',
]);
const VALID_TRANSITIONS = new Set<SceneTransitionMode>(['continuous', 'fade', 'blank']);
const VALID_VOICES = new Set<VoiceActorName>(['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr']);
const VALID_INSERT_KINDS = new Set<InsertDetailKind>([
  'none',
  'phone_chat',
  'letter',
  'map',
  'book',
]);

function parseInsertDetail(rawVal: unknown): SceneInsertDetail | undefined {
  if (!rawVal || typeof rawVal !== 'object') return undefined;
  const obj = rawVal as Record<string, unknown>;
  const kind = VALID_INSERT_KINDS.has(obj.kind as InsertDetailKind)
    ? (obj.kind as InsertDetailKind)
    : 'none';
  if (kind === 'none') return undefined;

  const rawMsgs = Array.isArray(obj.messages)
    ? (obj.messages as Array<Record<string, unknown>>)
    : [];
  const messages: InsertChatMessage[] = rawMsgs
    .filter((m) => m && typeof m.text === 'string' && String(m.text).trim().length > 0)
    .map((m) => ({
      from: m.from === 'hero' ? 'hero' : 'other',
      senderName:
        typeof m.senderName === 'string' && m.senderName.trim() ? m.senderName.trim() : 'Contact',
      text: String(m.text).trim(),
      time: typeof m.time === 'string' && m.time.trim() ? m.time.trim() : '08:14',
    }));

  const bodyLines = Array.isArray(obj.bodyLines)
    ? (obj.bodyLines as unknown[])
        .filter((b): b is string => typeof b === 'string' && b.trim().length > 0)
        .map((b) => b.trim())
    : undefined;

  return {
    kind,
    appOrHeader:
      typeof obj.appOrHeader === 'string' && obj.appOrHeader.trim()
        ? obj.appOrHeader.trim()
        : kind === 'phone_chat'
          ? 'KartoChat'
          : 'Detail',
    senderOrTitle:
      typeof obj.senderOrTitle === 'string' && obj.senderOrTitle.trim()
        ? obj.senderOrTitle.trim()
        : '',
    messages,
    bodyLines: bodyLines && bodyLines.length > 0 ? bodyLines : undefined,
    highlightClue:
      typeof obj.highlightClue === 'string' && obj.highlightClue.trim()
        ? obj.highlightClue.trim()
        : undefined,
  };
}

function pickDefaultNpcVoice(
  role: NpcRoleType | undefined,
  heroVoice: VoiceActorName,
): VoiceActorName {
  const pref: VoiceActorName =
    role === 'elder_man'
      ? 'Charon'
      : role === 'vendor' || role === 'mechanic'
        ? 'Fenrir'
        : role === 'robot_companion'
          ? 'Zephyr'
          : role === 'child' || role === 'cat_companion'
            ? 'Puck'
            : 'Kore';
  if (pref !== heroVoice) return pref;
  const fallback: VoiceActorName[] = ['Kore', 'Charon', 'Fenrir', 'Zephyr', 'Puck'];
  return fallback.find((v) => v !== heroVoice) ?? 'Kore';
}

function buildSeriesBibleFromProject(
  proj: ProjectState,
  recapOverride?: string,
): SeriesBible {
  const locMap = new Map<string, SeriesLocationMemory>();
  for (const existing of proj.seriesBible?.knownLocations ?? []) {
    locMap.set(
      `${existing.environmentType}:${existing.locationName.toLowerCase()}`,
      existing,
    );
  }
  for (const sc of proj.scenes) {
    if (sc.sceneTransition === 'blank') continue;
    if (sc.customBackdrop) {
      const key = `${sc.customBackdrop.environmentType}:${sc.customBackdrop.locationName.toLowerCase()}`;
      if (!locMap.has(key)) {
        locMap.set(key, {
          locationName: sc.customBackdrop.locationName,
          backdropId: sc.backdropId,
          environmentType: sc.customBackdrop.environmentType,
          timeOfDay: sc.customBackdrop.timeOfDay,
          skyTop: sc.customBackdrop.skyTop,
          skyBottom: sc.customBackdrop.skyBottom,
          groundColor: sc.customBackdrop.groundColor,
          accentColor: sc.customBackdrop.accentColor,
          weatherEffect: sc.customBackdrop.weatherEffect,
        });
      }
    }
  }

  const sceneRecap = proj.scenes
    .filter((s) => s.sceneTransition !== 'blank' && s.narration.trim())
    .map((s) => `[${s.title} @ ${s.customBackdrop?.locationName ?? s.backdropId}]: ${s.narration}`)
    .join(' ');
  const previousStoryText =
    recapOverride && recapOverride.trim()
      ? recapOverride.trim()
      : proj.seriesBible?.previousStoryText && proj.scenes.length === 0
        ? proj.seriesBible.previousStoryText
        : sceneRecap || proj.summary || proj.title;

  return {
    seriesTitle: proj.seriesBible?.seriesTitle || proj.title,
    lockedCharacterId: proj.seriesBible?.lockedCharacterId || proj.character.id,
    lockedCharacterName: proj.seriesBible?.lockedCharacterName || proj.character.name,
    lockedStylePresetId: proj.seriesBible?.lockedStylePresetId || proj.stylePresetId,
    knownLocations: Array.from(locMap.values()),
    previousStoryText,
  };
}

export default function App() {
  const [project, setProject] = useState<ProjectState>(() => {
    const saved = loadProjectLocally();
    if (saved && Array.isArray(saved.scenes)) {
      return saved;
    }
    return buildProjectFromTemplate(STORYBOARD_TEMPLATES[0], 'id');
  });

  const [episodes, setEpisodes] = useState<ProjectState[]>(() => {
    const list = loadEpisodesLocally();
    if (list.length > 0) return list;
    return [project];
  });

  const [activeTab, setActiveTab] = useState<StudioTab>('studio');
  const [selectedSceneId, setSelectedSceneId] = useState<string>(
    () => project.scenes[0]?.id ?? '',
  );
  const [currentTimeSec, setCurrentTimeSec] = useState(0);
  const [isPlaying, setIsPlaying] = useState(false);
  const [mouthOpen, setMouthOpen] = useState(0);

  const [isGeneratingStoryboard, setIsGeneratingStoryboard] = useState(false);
  const [generationProgressLabel, setGenerationProgressLabel] = useState<string | null>(null);
  const [isTranslating, setIsTranslating] = useState(false);
  const [generatingVoiceSceneId, setGeneratingVoiceSceneId] = useState<string | null>(null);
  const [statusError, setStatusError] = useState<string | null>(null);

  const audioElRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const lastTriggeredSceneIdRef = useRef<string | null>(null);

  // Persist active project and sync into episodes library
  useEffect(() => {
    const stamped = { ...project, updatedAt: Date.now() };
    saveProjectLocally(stamped);
    setEpisodes((prev) => {
      const idx = prev.findIndex((ep) => ep.id === stamped.id);
      const next =
        idx >= 0
          ? prev.map((ep, i) => (i === idx ? stamped : ep))
          : [stamped, ...prev];
      saveEpisodesLocally(next);
      return next;
    });
  }, [project]);

  useEffect(() => {
    if (!project.scenes.some((s) => s.id === selectedSceneId)) {
      setSelectedSceneId(project.scenes[0]?.id ?? '');
    }
  }, [project.scenes, selectedSceneId]);

  const totalDurationSec = useMemo(
    () => project.scenes.reduce((acc, s) => acc + s.durationSec, 0),
    [project.scenes],
  );

  const selectedScene = useMemo(
    () => project.scenes.find((s) => s.id === selectedSceneId) ?? project.scenes[0],
    [project.scenes, selectedSceneId],
  );

  const getSceneAtTime = useCallback(
    (timeSec: number): { scene: SceneItem | undefined; elapsed: number } => {
      let cursor = 0;
      for (let i = 0; i < project.scenes.length; i++) {
        const s = project.scenes[i];
        if (timeSec < cursor + s.durationSec || i === project.scenes.length - 1) {
          return { scene: s, elapsed: Math.max(0, timeSec - cursor) };
        }
        cursor += s.durationSec;
      }
      return { scene: project.scenes[0], elapsed: 0 };
    },
    [project.scenes],
  );

  const stopActiveAudio = useCallback(() => {
    if (audioElRef.current) {
      audioElRef.current.pause();
      audioElRef.current.currentTime = 0;
    }
    lastTriggeredSceneIdRef.current = null;
    setMouthOpen(0);
  }, []);

  const playAudioDataUrl = useCallback(async (dataUrl: string, offsetSec = 0) => {
    try {
      if (!audioElRef.current) {
        audioElRef.current = new Audio();
        audioElRef.current.crossOrigin = 'anonymous';
      }
      const audio = audioElRef.current;

      if (!audioCtxRef.current) {
        const ctx = new AudioContext();
        const src = ctx.createMediaElementSource(audio);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        src.connect(analyser);
        analyser.connect(ctx.destination);
        audioCtxRef.current = ctx;
        analyserRef.current = analyser;
      }

      if (audioCtxRef.current.state === 'suspended') {
        await audioCtxRef.current.resume();
      }

      audio.src = dataUrl;
      audio.currentTime = Math.max(0, offsetSec);
      await audio.play();
    } catch {
      // Ignore autoplay interruption
    }
  }, []);

  useEffect(() => {
    if (!isPlaying) {
      stopActiveAudio();
      return;
    }

    let rafId = 0;
    let lastFrameMs = performance.now();
    const freqBuf = new Uint8Array(128);

    const step = (now: number) => {
      const dt = Math.min(0.1, (now - lastFrameMs) / 1000);
      lastFrameMs = now;

      setCurrentTimeSec((prev) => {
        const next = prev + dt;
        if (next >= totalDurationSec) {
          setIsPlaying(false);
          return 0;
        }

        const { scene, elapsed } = getSceneAtTime(next);
        if (scene && lastTriggeredSceneIdRef.current !== scene.id) {
          lastTriggeredSceneIdRef.current = scene.id;
          setSelectedSceneId(scene.id);
          if (scene.audioKey) {
            loadAudioClip(scene.audioKey).then((url) => {
              if (url && lastTriggeredSceneIdRef.current === scene.id) {
                playAudioDataUrl(url, elapsed);
              }
            });
          } else if (audioElRef.current) {
            audioElRef.current.pause();
          }
        }

        let mouth = 0;
        if (analyserRef.current && audioElRef.current && !audioElRef.current.paused) {
          analyserRef.current.getByteFrequencyData(freqBuf);
          let sum = 0;
          for (let i = 0; i < 24; i++) sum += freqBuf[i];
          mouth = Math.min(1, (sum / 24 / 255) * 2.5);
        } else if (scene?.action === 'talk') {
          mouth = (Math.sin(next * 14) + 1) * 0.28;
        }
        setMouthOpen(mouth);

        return next;
      });

      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, totalDurationSec, getSceneAtTime, playAudioDataUrl, stopActiveAudio]);

  const handleTogglePlay = () => {
    if (isPlaying) {
      setIsPlaying(false);
    } else {
      if (currentTimeSec >= totalDurationSec - 0.05) {
        setCurrentTimeSec(0);
      }
      setIsPlaying(true);
    }
  };

  const handleSeek = (sec: number) => {
    const clamped = Math.max(0, Math.min(totalDurationSec, sec));
    setIsPlaying(false);
    setCurrentTimeSec(clamped);
    const { scene } = getSceneAtTime(clamped);
    if (scene) setSelectedSceneId(scene.id);
  };

  const handleUpdateScene = (sceneId: string, patch: Partial<SceneItem>) => {
    setProject((prev) => ({
      ...prev,
      scenes: prev.scenes.map((s) => (s.id === sceneId ? { ...s, ...patch } : s)),
    }));
  };

  const handleAddScene = () => {
    const idx = project.scenes.length + 1;
    const newScene: SceneItem = {
      id: makeId('sc'),
      title: `${String(idx).padStart(2, '0')}. ${project.language === 'id' ? 'Adegan Baru' : 'New Scene'}`,
      action: 'talk',
      expression: 'happy',
      camera: 'medium',
      backdropId: project.scenes[project.scenes.length - 1]?.backdropId ?? 'folk_village',
      customBackdrop: project.scenes[project.scenes.length - 1]?.customBackdrop,
      startX: 0.48,
      endX: 0.48,
      facing: 'front',
      propLabel: 'none',
      narration:
        project.language === 'id'
          ? 'Mari lanjutkan petualangan kita bersama di sini!'
          : 'Let us continue our animated adventure right here!',
      subtitle:
        project.language === 'id'
          ? 'Mari lanjutkan petualangan kita bersama!'
          : 'Let us continue our adventure together!',
      durationSec: 5.0,
      voiceActor: project.character.defaultVoice,
    };
    setProject((prev) => ({ ...prev, scenes: [...prev.scenes, newScene] }));
    setSelectedSceneId(newScene.id);
  };

  const handleAddBlankCut = () => {
    const newScene: SceneItem = {
      id: makeId('sc'),
      title: project.language === 'id' ? 'Pindah Lokasi' : 'Location Cut',
      action: 'idle',
      expression: 'calm',
      camera: 'wide',
      backdropId: project.scenes[project.scenes.length - 1]?.backdropId ?? 'folk_village',
      customBackdrop: project.scenes[project.scenes.length - 1]?.customBackdrop,
      sceneTransition: 'blank',
      propLabel: 'none',
      narration: '',
      subtitle:
        project.language === 'id' ? 'Sementara itu, di lokasi berikutnya...' : 'Meanwhile, at the next stop...',
      durationSec: 2.0,
      voiceActor: project.character.defaultVoice,
    };
    setProject((prev) => ({ ...prev, scenes: [...prev.scenes, newScene] }));
    setSelectedSceneId(newScene.id);
  };

  const handleDuplicateScene = (sceneId: string) => {
    const target = project.scenes.find((s) => s.id === sceneId);
    if (!target) return;
    const copy: SceneItem = {
      ...target,
      id: makeId('sc'),
      title: `${target.title} (Copy)`,
    };
    setProject((prev) => {
      const idx = prev.scenes.findIndex((s) => s.id === sceneId);
      const next = [...prev.scenes];
      next.splice(idx + 1, 0, copy);
      return { ...prev, scenes: next };
    });
    setSelectedSceneId(copy.id);
  };

  const handleDeleteScene = (sceneId: string) => {
    setIsPlaying(false);
    setProject((prev) => ({
      ...prev,
      scenes: prev.scenes.filter((s) => s.id !== sceneId),
    }));
    setCurrentTimeSec(0);
  };

  const handleClearAllScenes = () => {
    setIsPlaying(false);
    setProject((prev) => ({
      ...prev,
      scenes: [],
    }));
    setSelectedSceneId('');
    setCurrentTimeSec(0);
  };

  const handleMoveScene = (sceneId: string, direction: -1 | 1) => {
    setProject((prev) => {
      const idx = prev.scenes.findIndex((s) => s.id === sceneId);
      const targetIdx = idx + direction;
      if (idx < 0 || targetIdx < 0 || targetIdx >= prev.scenes.length) return prev;
      const next = [...prev.scenes];
      const [moved] = next.splice(idx, 1);
      next.splice(targetIdx, 0, moved);
      return { ...prev, scenes: next };
    });
  };

  const synthesizeVoiceForScene = async (
    scene: SceneItem,
    lang: LanguageCode,
  ): Promise<SceneItem> => {
    const validDialogue = (scene.dialogueLines ?? []).filter((d) => d.text.trim().length > 0);
    if (validDialogue.length === 0 && !scene.narration.trim()) return scene;

    setGeneratingVoiceSceneId(scene.id);
    try {
      const resp = await fetch('/api/tts/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: scene.narration,
          dialogueLines:
            validDialogue.length > 0
              ? validDialogue.map((d) => ({
                  speakerRole: d.speakerRole,
                  speakerName: d.speakerName,
                  voiceName: d.voiceActor,
                  text: d.text,
                }))
              : undefined,
          language: lang,
          voiceName: scene.voiceActor,
          tone: scene.expression === 'excited' ? 'energetic' : 'cheerful',
        }),
      });
      const data = await safeParseJson(resp);
      if (!resp.ok) {
        throw new Error(
          typeof data.error === 'string' ? data.error : 'Voiceover generation failed.',
        );
      }

      const audioDataUrl = typeof data.audioDataUrl === 'string' ? data.audioDataUrl : '';
      if (!audioDataUrl) {
        throw new Error('Voiceover audio was empty.');
      }

      const audioKey = `vo-${scene.id}-${Date.now()}`;
      await saveAudioClip(audioKey, audioDataUrl);
      const measured = await measureAudioDuration(audioDataUrl);

      const speakerTimings: SpeakerTiming[] | undefined = Array.isArray(data.speakerTimings)
        ? (data.speakerTimings as Array<Record<string, unknown>>).map((seg) => ({
            speakerRole:
              seg.speakerRole === 'narrator'
                ? 'narrator'
                : seg.speakerRole === 'npc'
                  ? 'npc'
                  : 'hero',
            speakerName: typeof seg.speakerName === 'string' ? seg.speakerName : 'Speaker',
            startSec: Number(seg.startSec) || 0,
            endSec: Number(seg.endSec) || measured,
          }))
        : undefined;

      return {
        ...scene,
        audioKey,
        audioDurationSec: measured,
        audioLanguage: lang,
        speakerTimings,
        durationSec: Math.max(3.5, Math.min(16, Math.ceil((measured + 0.6) * 2) / 2)),
      };
    } finally {
      setGeneratingVoiceSceneId(null);
    }
  };

  const handleGenerateVoiceover = async (sceneId: string): Promise<boolean> => {
    const target = project.scenes.find((s) => s.id === sceneId);
    const hasDialogue = (target?.dialogueLines ?? []).some((d) => d.text.trim().length > 0);
    if (!target || (!target.narration.trim() && !hasDialogue)) return false;

    setStatusError(null);
    try {
      const updated = await synthesizeVoiceForScene(target, project.language);
      setProject((prev) => ({
        ...prev,
        scenes: prev.scenes.map((s) => (s.id === sceneId ? updated : s)),
      }));
      return true;
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Failed to generate voiceover.');
      return false;
    }
  };

  const handleGenerateAllVoices = async () => {
    for (const s of project.scenes) {
      const ok = await handleGenerateVoiceover(s.id);
      if (!ok) break;
    }
  };

  const handlePlaySceneAudio = async (scene: SceneItem) => {
    if (!scene.audioKey) return;
    const dataUrl = await loadAudioClip(scene.audioKey);
    if (dataUrl) {
      await playAudioDataUrl(dataUrl, 0);
    }
  };

  const runEpisodeGeneration = async (params: {
    prompt: string;
    characterId: string;
    styleId: StylePresetId;
    sceneCount: number;
    includeVoiceover: boolean;
    asNextEpisode: boolean;
  }) => {
    setStatusError(null);
    setIsGeneratingStoryboard(true);
    setIsPlaying(false);
    const nextEpNum = params.asNextEpisode ? (project.episodeNumber ?? 1) + 1 : 1;
    setGenerationProgressLabel(
      params.asNextEpisode ? `Writing Ep ${nextEpNum}...` : 'Writing Episode...',
    );

    // Lock character & visual style consistently across serialized episodes
    const effectiveCharId =
      params.asNextEpisode && project.seriesBible?.lockedCharacterId
        ? project.seriesBible.lockedCharacterId
        : params.characterId;
    const effectiveStyleId =
      params.asNextEpisode && project.seriesBible?.lockedStylePresetId
        ? project.seriesBible.lockedStylePresetId
        : params.styleId;
    const chosenChar =
      CHARACTER_PRESETS.find((c) => c.id === effectiveCharId) ?? project.character;

    const currentSeriesBible = buildSeriesBibleFromProject(project);

    try {
      const resp = await fetch('/api/storyboard/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: params.prompt,
          language: project.language,
          characterName: chosenChar.name,
          characterRole: project.language === 'id' ? chosenChar.roleId : chosenChar.roleEn,
          characterSpecies: chosenChar.species,
          characterAccessory: chosenChar.accessory,
          heroVoice: chosenChar.defaultVoice,
          stylePreset: effectiveStyleId,
          sceneCount: params.sceneCount,
          episodeNumber: nextEpNum,
          previousEpisodeSummary: params.asNextEpisode
            ? currentSeriesBible.previousStoryText
            : '',
          seriesBible: params.asNextEpisode ? currentSeriesBible : undefined,
        }),
      });
      const data = await safeParseJson(resp);
      if (!resp.ok) {
        throw new Error(
          typeof data.error === 'string' ? data.error : 'Storyboard generation failed.',
        );
      }

      const validActions = new Set<CharacterAction>([
        'idle',
        'wave',
        'walk',
        'run',
        'jump',
        'point',
        'talk',
        'angry_yell',
        'fight',
        'argue',
        'laugh',
        'cry_sad',
        'read_letter',
        'use_phone',
        'sip_tea',
        'read_map',
        'work_repair',
        'cook_stir',
        'sit',
      ]);
      const validExpressions = new Set<CharacterExpression>([
        'happy',
        'excited',
        'curious',
        'surprised',
        'calm',
        'thinking',
        'angry',
        'sad',
        'laughing',
        'scared',
      ]);
      const validCameras = new Set<CameraMotion>([
        'wide',
        'medium',
        'closeup',
        'pan-left',
        'pan-right',
        'zoom-in',
      ]);
      const validBackdrops = new Set<BackdropId>([
        'custom_scene',
        'folk_village',
        'cyber_lab',
        'cosmic_space',
        'forest_camp',
        'sunny_park',
        'city_rooftop',
      ]);

      let generatedScenes: SceneItem[] = (Array.isArray(data.scenes) ? data.scenes : []).map(
        (raw: Record<string, unknown>, idx: number) => {
          const rawCustom = raw.customBackdrop as Record<string, unknown> | undefined;
          const customBackdrop: CustomBackdropSpec | undefined = rawCustom
            ? {
                locationName:
                  typeof rawCustom.locationName === 'string' && rawCustom.locationName.trim()
                    ? rawCustom.locationName
                    : 'Story Scene',
                environmentType: VALID_ENVS.has(rawCustom.environmentType as EnvironmentType)
                  ? (rawCustom.environmentType as EnvironmentType)
                  : 'park',
                timeOfDay: VALID_TIMES.has(rawCustom.timeOfDay as TimeOfDay)
                  ? (rawCustom.timeOfDay as TimeOfDay)
                  : 'sunset',
                skyTop: typeof rawCustom.skyTop === 'string' ? rawCustom.skyTop : '#1E293B',
                skyBottom:
                  typeof rawCustom.skyBottom === 'string' ? rawCustom.skyBottom : '#F59E0B',
                groundColor:
                  typeof rawCustom.groundColor === 'string' ? rawCustom.groundColor : '#334155',
                accentColor:
                  typeof rawCustom.accentColor === 'string' ? rawCustom.accentColor : '#F59E0B',
                weatherEffect: VALID_WEATHERS.has(rawCustom.weatherEffect as WeatherEffect)
                  ? (rawCustom.weatherEffect as WeatherEffect)
                  : 'none',
              }
            : undefined;

          const startX =
            typeof raw.startX === 'number' ? Math.max(0.2, Math.min(0.8, raw.startX)) : 0.46;
          const endX =
            typeof raw.endX === 'number' ? Math.max(0.2, Math.min(0.8, raw.endX)) : startX;

          const npcCast =
            raw.npcCast && typeof raw.npcCast === 'object'
              ? {
                  role: VALID_NPC_ROLES.has(
                    (raw.npcCast as Record<string, unknown>).role as NpcRoleType,
                  )
                    ? ((raw.npcCast as Record<string, unknown>).role as NpcRoleType)
                    : ('none' as NpcRoleType),
                  label:
                    typeof (raw.npcCast as Record<string, unknown>).label === 'string'
                      ? String((raw.npcCast as Record<string, unknown>).label)
                      : '',
                }
              : undefined;

          const parsedNpcVoice: VoiceActorName = VALID_VOICES.has(
            raw.npcVoiceActor as VoiceActorName,
          ) && raw.npcVoiceActor !== chosenChar.defaultVoice
            ? (raw.npcVoiceActor as VoiceActorName)
            : pickDefaultNpcVoice(npcCast?.role, chosenChar.defaultVoice);

          const rawLines = Array.isArray(raw.dialogueLines)
            ? (raw.dialogueLines as Array<Record<string, unknown>>)
            : [];
          const narratorFallbackVoice: VoiceActorName =
            chosenChar.defaultVoice === 'Charon' ? 'Kore' : 'Charon';
          const dialogueLines: DialogueTurn[] = rawLines
            .filter((d) => d && typeof d.text === 'string' && String(d.text).trim().length > 0)
            .map((d) => {
              const role =
                d.speakerRole === 'narrator'
                  ? 'narrator'
                  : d.speakerRole === 'npc'
                    ? 'npc'
                    : 'hero';
              const fallbackVoice =
                role === 'narrator'
                  ? narratorFallbackVoice
                  : role === 'npc'
                    ? parsedNpcVoice
                    : chosenChar.defaultVoice;
              const chosenVoice = VALID_VOICES.has(d.voiceActor as VoiceActorName)
                ? (d.voiceActor as VoiceActorName)
                : fallbackVoice;
              return {
                speakerRole: role,
                speakerName:
                  typeof d.speakerName === 'string' && d.speakerName.trim()
                    ? d.speakerName.trim()
                    : role === 'narrator'
                      ? 'Narator'
                      : role === 'npc'
                        ? npcCast?.label || 'NPC'
                        : chosenChar.name,
                voiceActor: chosenVoice,
                text: String(d.text).trim(),
              };
            });

          return {
            id: makeId('sc'),
            title:
              typeof raw.title === 'string' && raw.title.trim()
                ? raw.title
                : `${String(idx + 1).padStart(2, '0')}. Scene`,
            action: validActions.has(raw.action as CharacterAction)
              ? (raw.action as CharacterAction)
              : 'talk',
            expression: validExpressions.has(raw.expression as CharacterExpression)
              ? (raw.expression as CharacterExpression)
              : 'happy',
            camera: validCameras.has(raw.camera as CameraMotion)
              ? (raw.camera as CameraMotion)
              : 'medium',
            backdropId: validBackdrops.has(raw.backdropId as BackdropId)
              ? (raw.backdropId as BackdropId)
              : 'custom_scene',
            customBackdrop,
            startX,
            endX,
            facing: VALID_FACINGS.has(raw.facing as CharacterFacing)
              ? (raw.facing as CharacterFacing)
              : 'front',
            interactObject: VALID_INTERACT_OBJECTS.has(raw.interactObject as WorldObjectSlot)
              ? (raw.interactObject as WorldObjectSlot)
              : 'auto',
            npcCast,
            npcVoiceActor: parsedNpcVoice,
            sensoryEffect: VALID_SENSORY_FX.has(raw.sensoryEffect as SensoryEffectType)
              ? (raw.sensoryEffect as SensoryEffectType)
              : 'none',
            storyPropType: VALID_STORY_PROPS.has(raw.storyPropType as StoryPropType)
              ? (raw.storyPropType as StoryPropType)
              : 'none',
            sceneTransition: VALID_TRANSITIONS.has(raw.sceneTransition as SceneTransitionMode)
              ? (raw.sceneTransition as SceneTransitionMode)
              : 'continuous',
            townBuildingId:
              typeof raw.townBuildingId === 'string' && raw.townBuildingId.trim()
                ? raw.townBuildingId.trim()
                : undefined,
            propLabel: 'none',
            narration: typeof raw.narration === 'string' ? raw.narration : '',
            subtitle: typeof raw.subtitle === 'string' ? raw.subtitle : '',
            dialogueLines: dialogueLines.length > 0 ? dialogueLines : undefined,
            insertDetail: parseInsertDetail(raw.insertDetail),
            durationSec: Math.min(10, Math.max(3.5, Number(raw.durationSec) || 5)),
            voiceActor: chosenChar.defaultVoice,
          };
        },
      );

      if (generatedScenes.length === 0) {
        throw new Error('No scenes returned from Gemini.');
      }

      // Immediately update the stage/timeline + save Series Continuity Bible (Character + 3D Maps + Story Recap)
      const episodeTitle =
        typeof data.title === 'string' && data.title.trim() ? data.title : project.title;
      const episodeSummary =
        typeof data.summary === 'string' && data.summary.trim() ? data.summary : params.prompt;
      const seriesRecap =
        typeof data.seriesRecap === 'string' && data.seriesRecap.trim()
          ? data.seriesRecap.trim()
          : '';

      const baseProject: ProjectState = {
        ...project,
        id: makeId('proj'),
        title: episodeTitle,
        summary: episodeSummary,
        episodeNumber: nextEpNum,
        character: { ...chosenChar },
        stylePresetId: effectiveStyleId,
        scenes: generatedScenes,
        seriesBible: params.asNextEpisode ? currentSeriesBible : undefined,
        updatedAt: Date.now(),
      };
      baseProject.seriesBible = buildSeriesBibleFromProject(
        baseProject,
        seriesRecap
          ? params.asNextEpisode
            ? `${currentSeriesBible.previousStoryText}\n[Ep ${nextEpNum}]: ${seriesRecap}`
            : `[Ep ${nextEpNum}]: ${seriesRecap}`
          : undefined,
      );

      setProject(baseProject);
      setSelectedSceneId(generatedScenes[0].id);
      setCurrentTimeSec(0);
      setActiveTab('studio');

      // 1-Click Auto Voiceover synthesis across all generated scenes
      if (params.includeVoiceover) {
        const voicedScenes: SceneItem[] = [...generatedScenes];
        for (let i = 0; i < voicedScenes.length; i++) {
          setGenerationProgressLabel(`Voice ${i + 1}/${voicedScenes.length}...`);
          try {
            voicedScenes[i] = await synthesizeVoiceForScene(voicedScenes[i], project.language);
            setProject((prev) =>
              prev.id === baseProject.id ? { ...prev, scenes: [...voicedScenes] } : prev,
            );
          } catch (voiceErr) {
            setStatusError(
              voiceErr instanceof Error
                ? `Episode created, voiceover paused: ${voiceErr.message}`
                : 'Episode created, voiceover failed.',
            );
            break;
          }
        }
      }
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Failed to generate episode.');
    } finally {
      setIsGeneratingStoryboard(false);
      setGenerationProgressLabel(null);
    }
  };

  const handleLoadTemplate = (template: StoryboardTemplate) => {
    const nextProject = buildProjectFromTemplate(template, project.language);
    setProject(nextProject);
    setSelectedSceneId(nextProject.scenes[0]?.id ?? '');
    setCurrentTimeSec(0);
    setIsPlaying(false);
    setActiveTab('studio');
  };

  const handleSelectEpisode = (episodeId: string) => {
    const found = episodes.find((ep) => ep.id === episodeId);
    if (!found) return;
    setIsPlaying(false);
    setProject(found);
    setSelectedSceneId(found.scenes[0]?.id ?? '');
    setCurrentTimeSec(0);
  };

  const handleSwitchLanguage = async (nextLang: LanguageCode, translateExisting = false) => {
    if (nextLang === project.language && !translateExisting) return;

    if (!translateExisting) {
      setProject((prev) => ({ ...prev, language: nextLang }));
      return;
    }

    setStatusError(null);
    setIsTranslating(true);
    try {
      const resp = await fetch('/api/storyboard/translate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          targetLanguage: nextLang,
          title: project.title,
          scenes: project.scenes.map((s) => ({
            id: s.id,
            title: s.title,
            narration: s.narration,
            subtitle: s.subtitle,
            dialogueLines: s.dialogueLines,
            insertDetail: s.insertDetail,
          })),
        }),
      });
      const data = await safeParseJson(resp);
      if (!resp.ok) {
        throw new Error(
          typeof data.error === 'string' ? data.error : 'Translation failed.',
        );
      }

      const translatedMap = new Map<
        string,
        {
          title?: string;
          narration?: string;
          subtitle?: string;
          dialogueLines?: DialogueTurn[];
          insertDetail?: SceneInsertDetail;
        }
      >();
      if (Array.isArray(data.scenes)) {
        data.scenes.forEach(
          (item: {
            id?: string;
            title?: string;
            narration?: string;
            subtitle?: string;
            dialogueLines?: DialogueTurn[];
            insertDetail?: SceneInsertDetail;
          }) => {
            if (item.id) translatedMap.set(item.id, item);
          },
        );
      }

      setProject((prev) => ({
        ...prev,
        language: nextLang,
        title: typeof data.title === 'string' && data.title.trim() ? data.title : prev.title,
        scenes: prev.scenes.map((s) => {
          const t = translatedMap.get(s.id);
          return t
            ? {
                ...s,
                title: t.title ?? s.title,
                narration: t.narration ?? s.narration,
                subtitle: t.subtitle ?? s.subtitle,
                dialogueLines:
                  Array.isArray(t.dialogueLines) && t.dialogueLines.length > 0
                    ? t.dialogueLines
                    : s.dialogueLines,
                insertDetail: t.insertDetail ? parseInsertDetail(t.insertDetail) ?? s.insertDetail : s.insertDetail,
                audioKey: undefined,
                audioLanguage: undefined,
                speakerTimings: undefined,
              }
            : s;
        }),
      }));
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Could not translate storyboard.');
    } finally {
      setIsTranslating(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0D1017] text-[#F1F4F9] flex flex-col pb-16 lg:pb-0">
      {/* Top Bar Contract: 3 clean zones separated by gap-8 */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#0D1017]/95 backdrop-blur-md">
        <div className="mx-auto max-w-[1440px] flex items-center justify-between gap-8 px-4 lg:px-6 h-14">
          <button
            type="button"
            onClick={() => setActiveTab('studio')}
            className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            KartoFlow
          </button>

          <nav className="hidden lg:flex items-center gap-7 text-sm font-medium">
            {(
              [
                { id: 'studio', label: 'Timeline Studio' },
                { id: 'templates', label: 'Templates & AI' },
                { id: 'characters', label: 'Characters' },
                { id: 'export', label: 'Export' },
              ] as { id: StudioTab; label: string }[]
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`py-4 border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeTab === item.id
                    ? 'border-amber-400 text-white'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('export')}
              className="rounded-lg bg-amber-500 px-4 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Export Video
            </button>
          </div>
        </div>
      </header>

      {/* Workspace Control Strip */}
      <div className="border-b border-white/10 bg-[#11151E]">
        <div className="mx-auto max-w-[1440px] px-4 lg:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3 min-w-0">
            <span className="text-xs font-mono-tabular text-amber-300 shrink-0">
              Ep {project.episodeNumber ?? 1}
            </span>
            <input
              type="text"
              value={project.title}
              onChange={(e) => setProject((prev) => ({ ...prev, title: e.target.value }))}
              aria-label="Project title"
              className="bg-transparent border border-transparent hover:border-white/10 focus:border-amber-500 focus:bg-[#0D1017] rounded-md px-2 py-1 text-sm font-semibold text-white focus:outline-none min-w-[200px] max-w-[320px] truncate"
            />
            <div className="hidden sm:flex items-center gap-2 text-xs text-slate-400">
              <span>{project.character.name}</span>
              <span aria-hidden="true">·</span>
              <span>{project.stylePresetId}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">{project.scenes.length} scenes</span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center rounded-lg bg-[#0D1017] p-0.5 border border-white/10">
              <button
                type="button"
                onClick={() => handleSwitchLanguage('id', false)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  project.language === 'id'
                    ? 'bg-[#1D2230] text-amber-300'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Indonesia (ID)
              </button>
              <button
                type="button"
                onClick={() => handleSwitchLanguage('en', false)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  project.language === 'en'
                    ? 'bg-[#1D2230] text-amber-300'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                English (EN)
              </button>
            </div>

            <button
              type="button"
              onClick={() =>
                handleSwitchLanguage(project.language === 'id' ? 'en' : 'id', true)
              }
              disabled={isTranslating}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-[#151923] px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-[#1D2230] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title="Translate and adapt all storyboard scripts using Gemini"
            >
              {isTranslating ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin text-amber-400" />
              ) : (
                <Languages className="w-3.5 h-3.5 text-amber-400" />
              )}
              {isTranslating
                ? 'Translating...'
                : project.language === 'id'
                  ? 'Adapt to EN'
                  : 'Adapt to ID'}
            </button>

            <PWAInstallButton />
          </div>
        </div>
      </div>

      {/* Global Error Alert */}
      {statusError && (
        <div className="mx-auto max-w-[1440px] w-full px-4 lg:px-6 pt-4">
          <div className="flex items-center justify-between gap-3 rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{statusError}</span>
            </div>
            <button
              type="button"
              onClick={() => setStatusError(null)}
              className="p-1 text-rose-300 hover:text-white cursor-pointer"
              aria-label="Dismiss error"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 mx-auto max-w-[1440px] w-full px-4 lg:px-6 py-5 space-y-5">
        {activeTab === 'studio' && (
          <>
            <OneClickEpisodeBar
              language={project.language}
              currentProject={project}
              episodes={episodes}
              generationProgressLabel={generationProgressLabel}
              onOneClickGenerate={({ prompt, sceneCount, includeVoiceover, asNextEpisode }) =>
                runEpisodeGeneration({
                  prompt,
                  characterId: project.character.id,
                  styleId: project.stylePresetId,
                  sceneCount,
                  includeVoiceover,
                  asNextEpisode,
                })
              }
              onSelectEpisode={handleSelectEpisode}
              onUpdatePreviousStoryText={(text) =>
                setProject((prev) => ({
                  ...prev,
                  seriesBible: buildSeriesBibleFromProject(prev, text),
                }))
              }
            />

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <div className="lg:col-span-8 space-y-5 min-w-0">
                <CartoonStage
                  scenes={project.scenes}
                  character={project.character}
                  stylePresetId={project.stylePresetId}
                  aspectRatio={project.aspectRatio}
                  language={project.language}
                  showSubtitles={project.showSubtitles}
                  currentTimeSec={currentTimeSec}
                  isPlaying={isPlaying}
                  mouthOpen={mouthOpen}
                  onTogglePlay={handleTogglePlay}
                  onSeek={handleSeek}
                  onToggleAspectRatio={(mode: AspectRatioMode) =>
                    setProject((prev) => ({ ...prev, aspectRatio: mode }))
                  }
                  onToggleSubtitles={() =>
                    setProject((prev) => ({ ...prev, showSubtitles: !prev.showSubtitles }))
                  }
                />

                <TimelineEditor
                  scenes={project.scenes}
                  selectedSceneId={selectedScene?.id ?? ''}
                  currentTimeSec={currentTimeSec}
                  language={project.language}
                  generatingVoiceSceneId={generatingVoiceSceneId}
                  onSelectScene={(id, startSec) => {
                    setIsPlaying(false);
                    setSelectedSceneId(id);
                    setCurrentTimeSec(startSec);
                  }}
                  onSeek={handleSeek}
                  onAddScene={handleAddScene}
                  onAddBlankCut={handleAddBlankCut}
                  onDuplicateScene={handleDuplicateScene}
                  onDeleteScene={handleDeleteScene}
                  onClearAllScenes={handleClearAllScenes}
                  onMoveScene={handleMoveScene}
                  onGenerateVoiceover={handleGenerateVoiceover}
                  onGenerateAllVoices={handleGenerateAllVoices}
                />
              </div>

              <div className="lg:col-span-4">
                {selectedScene ? (
                  <SceneInspector
                    scene={selectedScene}
                    characterName={project.character.name}
                    language={project.language}
                    isGeneratingVoice={generatingVoiceSceneId === selectedScene.id}
                    onUpdateScene={handleUpdateScene}
                    onGenerateVoiceover={handleGenerateVoiceover}
                    onPlaySceneAudio={handlePlaySceneAudio}
                  />
                ) : (
                  <aside className="rounded-xl border border-white/10 bg-[#151923] p-5 text-center space-y-3">
                    <h3 className="text-sm font-semibold text-white">No Scene Selected</h3>
                    <p className="text-xs text-slate-400">
                      Your timeline is empty. Generate a new episode above or add a blank scene to
                      start editing.
                    </p>
                    <button
                      type="button"
                      onClick={handleAddScene}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-amber-400 transition-colors cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add Blank Scene
                    </button>
                  </aside>
                )}
              </div>
            </div>
          </>
        )}

        {activeTab === 'templates' && (
          <TemplateGalleryView
            language={project.language}
            selectedCharacterId={project.character.id}
            selectedStyleId={project.stylePresetId}
            isGeneratingStoryboard={isGeneratingStoryboard}
            generationError={statusError}
            onGenerateFromPrompt={(params) =>
              runEpisodeGeneration({
                ...params,
                includeVoiceover: true,
                asNextEpisode: false,
              })
            }
            onLoadTemplate={handleLoadTemplate}
          />
        )}

        {activeTab === 'characters' && (
          <CharacterPresetView
            character={project.character}
            stylePresetId={project.stylePresetId}
            language={project.language}
            onChangeCharacter={(next: CharacterPreset) =>
              setProject((prev) => ({ ...prev, character: next }))
            }
            onChangeStylePreset={(styleId: StylePresetId) =>
              setProject((prev) => ({ ...prev, stylePresetId: styleId }))
            }
          />
        )}

        {activeTab === 'export' && (
          <ExportView
            project={project}
            onImportProject={(imported) => {
              setProject(imported);
              setSelectedSceneId(imported.scenes[0]?.id ?? '');
              setCurrentTimeSec(0);
              setActiveTab('studio');
            }}
          />
        )}
      </main>

      {/* Mobile Bottom Tab Bar */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-14 bg-[#0D1017]/95 backdrop-blur-md border-t border-white/10 grid grid-cols-4 items-center">
        {(
          [
            { id: 'studio', label: 'Studio', Icon: Clapperboard },
            { id: 'templates', label: 'Templates', Icon: LayoutGrid },
            { id: 'characters', label: 'Characters', Icon: UserSquare2 },
            { id: 'export', label: 'Export', Icon: Film },
          ] as const
        ).map(({ id, label, Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => setActiveTab(id)}
            className={`flex flex-col items-center justify-center min-h-[44px] text-[10px] font-medium transition-colors cursor-pointer ${
              activeTab === id ? 'text-amber-400' : 'text-slate-400'
            }`}
          >
            <Icon className="w-5 h-5 mb-0.5" />
            <span>{label}</span>
          </button>
        ))}
      </nav>

      <OfflineIndicator />
    </div>
  );
}
