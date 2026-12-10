import React from 'react';
import { Eye, Loader2, MessageSquare, Mic, Play, Plus, RefreshCw, Trash2, Volume2 } from 'lucide-react';
import { BACKDROP_ASSETS, VOICE_ACTORS } from '../data/presets';
import { TOWN_BUILDINGS } from '../data/townWorldData';
import type {
  BackdropId,
  CameraMotion,
  CharacterAction,
  CharacterExpression,
  CharacterFacing,
  DialogueSpeakerRole,
  DialogueTurn,
  EnvironmentType,
  InsertChatMessage,
  InsertDetailKind,
  LanguageCode,
  NpcRoleType,
  SceneInsertDetail,
  SceneItem,
  SceneTransitionMode,
  SensoryEffectType,
  StoryPropType,
  TimeOfDay,
  VoiceActorName,
  WeatherEffect,
  WorldObjectSlot,
} from '../types';
import { resolveSceneInsertDetail } from '../utils/insertDetailRenderer';

const TRANSITION_MODES: { id: SceneTransitionMode; label: string }[] = [
  { id: 'continuous', label: 'Continuous (Same 3D Set)' },
  { id: 'fade', label: 'Fade Cut (Next 3D Set)' },
  { id: 'blank', label: 'Blank Cut (Location Title Card)' },
];

const WORLD_INTERACTIONS: { id: WorldObjectSlot; label: string }[] = [
  { id: 'auto', label: 'Auto (Follows Story & Dialogue)' },
  { id: 'house', label: 'House Doorway / Interior' },
  { id: 'npc', label: 'Facing Scene Character (NPC)' },
  { id: 'landmark', label: 'Center Landmark Focus' },
  { id: 'workstation', label: 'Desk / Artisan Counter' },
  { id: 'beacon', label: 'Warm Lantern Post' },
  { id: 'crate', label: 'Discovery Chest' },
  { id: 'seating', label: 'Storyteller Bench' },
  { id: 'none', label: 'Center Stage Framing' },
];

const NPC_ROLES: { id: NpcRoleType; label: string }[] = [
  { id: 'none', label: 'Auto / None' },
  { id: 'elder_woman', label: 'Nenek Tua / Grandmother' },
  { id: 'elder_man', label: 'Kakek Tua / Grandfather' },
  { id: 'doctor', label: 'Dokter / Nurse' },
  { id: 'mechanic', label: 'Montir Bengkel / Mechanic' },
  { id: 'vendor', label: 'Pedagang / Chef' },
  { id: 'teacher', label: 'Guru / Professor' },
  { id: 'child', label: 'Teman / Child' },
  { id: 'cat_companion', label: 'Kucing / Cat' },
  { id: 'robot_companion', label: 'Robot Helper' },
];

const SENSORY_FX: { id: SensoryEffectType; label: string }[] = [
  { id: 'none', label: 'Auto / None' },
  { id: 'aroma_steam', label: 'Aroma & Steaming Wisps' },
  { id: 'flower_scent', label: 'Floral Fragrance Petals' },
  { id: 'sparkle_magic', label: 'Glowing Magic Sparkles' },
  { id: 'musical_notes', label: 'Musical Notes' },
  { id: 'ember_glow', label: 'Warm Embers' },
];

const STORY_PROPS: { id: StoryPropType; label: string }[] = [
  { id: 'none', label: 'Auto / None' },
  { id: 'desk_reading', label: 'Reading Desk & Letters' },
  { id: 'pot_steam', label: 'Steaming Pot / Cauldron' },
  { id: 'tea_table', label: 'Tea & Pastry Table' },
  { id: 'food_stall', label: 'Street Food Stall' },
  { id: 'flower_cart', label: 'Flower Cart' },
  { id: 'compass_pedestal', label: 'Compass Pedestal' },
  { id: 'bookshelf', label: 'Wooden Bookshelf' },
  { id: 'guitar_stage', label: 'Acoustic Guitar Stool' },
];

const INSERT_KINDS: { id: InsertDetailKind; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'phone_chat', label: 'Phone Chat Screen' },
  { id: 'letter', label: 'Letter / Note Close-Up' },
  { id: 'map', label: 'Trail Map Close-Up' },
  { id: 'book', label: 'Journal / Book Page' },
];

interface SceneInspectorProps {
  scene: SceneItem;
  characterName?: string;
  language: LanguageCode;
  isGeneratingVoice: boolean;
  onUpdateScene: (sceneId: string, patch: Partial<SceneItem>) => void;
  onGenerateVoiceover: (sceneId: string) => void;
  onPlaySceneAudio: (scene: SceneItem) => void;
}

const ACTIONS: { id: CharacterAction; label: string }[] = [
  { id: 'wave', label: 'Wave (Melambai)' },
  { id: 'talk', label: 'Talk (Berbicara)' },
  { id: 'angry_yell', label: 'Angry Yell (Membentak)' },
  { id: 'fight', label: 'Fight / Brawl (Berkelahi)' },
  { id: 'argue', label: 'Argue (Adu Mulut)' },
  { id: 'laugh', label: 'Laugh (Tertawa)' },
  { id: 'cry_sad', label: 'Cry / Sad (Menangis)' },
  { id: 'work_repair', label: 'Repair / Work (Menyervis)' },
  { id: 'cook_stir', label: 'Cook / Stir (Memasak)' },
  { id: 'run', label: 'Run / Sprint (Berlari)' },
  { id: 'sit', label: 'Sit (Duduk)' },
  { id: 'read_letter', label: 'Read Letter' },
  { id: 'use_phone', label: 'Use Phone' },
  { id: 'sip_tea', label: 'Sip Tea' },
  { id: 'read_map', label: 'Read Map' },
  { id: 'point', label: 'Point (Menunjuk)' },
  { id: 'walk', label: 'Walk (Berjalan)' },
  { id: 'jump', label: 'Jump (Melompat)' },
  { id: 'idle', label: 'Idle (Diam)' },
];

const EXPRESSIONS: { id: CharacterExpression; label: string }[] = [
  { id: 'happy', label: 'Happy' },
  { id: 'laughing', label: 'Laughing' },
  { id: 'angry', label: 'Angry (Marah)' },
  { id: 'sad', label: 'Sad (Sedih)' },
  { id: 'scared', label: 'Scared (Takut/Kaget)' },
  { id: 'excited', label: 'Excited' },
  { id: 'curious', label: 'Curious' },
  { id: 'surprised', label: 'Surprised' },
  { id: 'calm', label: 'Calm' },
  { id: 'thinking', label: 'Thinking' },
];

const CAMERAS: { id: CameraMotion; label: string }[] = [
  { id: 'wide', label: 'Wide Shot' },
  { id: 'medium', label: 'Medium Shot' },
  { id: 'closeup', label: 'Close-Up' },
  { id: 'zoom-in', label: 'Slow Zoom In' },
  { id: 'pan-left', label: 'Pan Left' },
  { id: 'pan-right', label: 'Pan Right' },
];

const ENVIRONMENTS: { id: EnvironmentType; label: string }[] = [
  { id: 'house', label: 'House Interior (Dalam Rumah)' },
  { id: 'market', label: 'Night Market' },
  { id: 'beach', label: 'Ocean Beach' },
  { id: 'classroom', label: 'Classroom' },
  { id: 'station', label: 'Train Station' },
  { id: 'mountain', label: 'Mountain Peaks' },
  { id: 'cafe', label: 'Street Cafe' },
  { id: 'city', label: 'City Skyline' },
  { id: 'park', label: 'Park' },
  { id: 'village', label: 'Village' },
  { id: 'lab', label: 'Tech Lab' },
  { id: 'space', label: 'Outer Space' },
  { id: 'forest', label: 'Forest' },
];

const WEATHERS: { id: WeatherEffect; label: string }[] = [
  { id: 'none', label: 'Clear' },
  { id: 'fireflies', label: 'Fireflies' },
  { id: 'rain', label: 'Rain' },
  { id: 'snow', label: 'Snow' },
  { id: 'stars', label: 'Starlight' },
  { id: 'petals', label: 'Petals' },
];

const PROPS = ['none', 'letter', 'phone', 'cup', 'map', 'lantern', 'gear', 'rocket', 'book', 'leaf', 'star'];

export const SceneInspector: React.FC<SceneInspectorProps> = ({
  scene,
  characterName = 'Hero',
  language,
  isGeneratingVoice,
  onUpdateScene,
  onGenerateVoiceover,
  onPlaySceneAudio,
}) => {
  const hasNpc = Boolean(scene.npcCast && scene.npcCast.role !== 'none');
  const npcLabel = scene.npcCast?.label?.trim() || 'NPC';
  const npcVoice: VoiceActorName =
    scene.npcVoiceActor ?? (scene.voiceActor === 'Kore' ? 'Charon' : 'Kore');
  const dialogueLines = scene.dialogueLines ?? [];
  const canGenerateVoice =
    dialogueLines.some((d) => d.text.trim().length > 0) || scene.narration.trim().length > 0;

  const updateDialogueLine = (idx: number, patch: Partial<DialogueTurn>) => {
    const next = dialogueLines.map((line, i) => (i === idx ? { ...line, ...patch } : line));
    onUpdateScene(scene.id, { dialogueLines: next });
  };

  const handleSeedDialogue = () => {
    const seed: DialogueTurn[] = [
      {
        speakerRole: 'hero',
        speakerName: characterName,
        voiceActor: scene.voiceActor,
        text:
          scene.narration.trim() ||
          (language === 'id'
            ? `Halo ${npcLabel}, senang sekali bisa bertemu di sini!`
            : `Hello ${npcLabel}, great to meet you here!`),
      },
      {
        speakerRole: 'npc',
        speakerName: npcLabel,
        voiceActor: npcVoice,
        text:
          language === 'id'
            ? `Halo ${characterName}! Mari kita lihat apa yang bisa kita temukan bersama.`
            : `Hello ${characterName}! Let us see what we can discover together.`,
      },
    ];
    onUpdateScene(scene.id, { dialogueLines: seed });
  };

  const handleAddDialogueTurn = () => {
    const lastRole: DialogueSpeakerRole =
      dialogueLines[dialogueLines.length - 1]?.speakerRole ?? 'npc';
    const nextMap: Record<DialogueSpeakerRole, DialogueSpeakerRole> = {
      narrator: 'hero',
      hero: 'npc',
      npc: 'narrator',
    };
    const nextRole = nextMap[lastRole];
    const nextTurn: DialogueTurn = {
      speakerRole: nextRole,
      speakerName:
        nextRole === 'narrator'
          ? language === 'id'
            ? 'Narator'
            : 'Narrator'
          : nextRole === 'hero'
            ? characterName
            : npcLabel,
      voiceActor: nextRole === 'narrator' ? 'Kore' : nextRole === 'hero' ? scene.voiceActor : npcVoice,
      text: '',
    };
    onUpdateScene(scene.id, { dialogueLines: [...dialogueLines, nextTurn] });
  };

  const handleRemoveDialogueTurn = (idx: number) => {
    const next = dialogueLines.filter((_, i) => i !== idx);
    onUpdateScene(scene.id, { dialogueLines: next.length > 0 ? next : undefined });
  };
  const updateCustomBackdrop = (
    patch: Partial<NonNullable<SceneItem['customBackdrop']>>,
  ) => {
    const base = scene.customBackdrop ?? {
      locationName: 'Custom Location',
      environmentType: 'park' as EnvironmentType,
      timeOfDay: 'sunset' as TimeOfDay,
      skyTop: '#1E293B',
      skyBottom: '#F59E0B',
      groundColor: '#334155',
      accentColor: '#F59E0B',
      weatherEffect: 'none' as WeatherEffect,
    };
    onUpdateScene(scene.id, {
      backdropId: 'custom_scene',
      customBackdrop: { ...base, ...patch },
    });
  };

  const resolvedInsert = resolveSceneInsertDetail(scene, characterName, language);
  const effectiveInsertKind: InsertDetailKind =
    scene.insertDetail?.kind ?? resolvedInsert?.kind ?? 'none';

  const ensureEditableInsert = (): SceneInsertDetail => {
    if (scene.insertDetail && scene.insertDetail.kind !== 'none') return scene.insertDetail;
    if (resolvedInsert) return resolvedInsert;
    return {
      kind: 'phone_chat',
      appOrHeader: 'KartoChat',
      senderOrTitle: npcLabel !== 'NPC' ? npcLabel : language === 'id' ? 'Sahabat' : 'Friend',
      messages: [
        {
          from: 'other',
          senderName: npcLabel !== 'NPC' ? npcLabel : language === 'id' ? 'Sahabat' : 'Friend',
          text:
            language === 'id'
              ? 'Halo! Cek pesan penting ini sekarang ya!'
              : 'Hey! Check this important message right away!',
          time: '08:14',
        },
        {
          from: 'hero',
          senderName: characterName,
          text: language === 'id' ? 'Siap, langsung kubaca!' : 'On it, reading it now!',
          time: '08:15',
        },
      ],
      highlightClue: scene.subtitle || scene.title,
    };
  };

  const updateInsertDetail = (patch: Partial<SceneInsertDetail>) => {
    const base = ensureEditableInsert();
    onUpdateScene(scene.id, { insertDetail: { ...base, ...patch } });
  };

  const handleSelectInsertKind = (nextKind: InsertDetailKind) => {
    if (nextKind === 'none') {
      onUpdateScene(scene.id, {
        insertDetail: {
          kind: 'none',
          appOrHeader: '',
          senderOrTitle: '',
          messages: [],
        },
      });
      return;
    }
    const base = ensureEditableInsert();
    const defaultMsgs: InsertChatMessage[] =
      base.messages.length > 0
        ? base.messages
        : [
            {
              from: 'other',
              senderName: npcLabel !== 'NPC' ? npcLabel : language === 'id' ? 'Sahabat' : 'Friend',
              text: scene.narration || scene.subtitle || 'Pesan penting masuk!',
              time: '08:14',
            },
          ];
    const defaultLines =
      base.bodyLines && base.bodyLines.length > 0
        ? base.bodyLines
        : [scene.narration || scene.subtitle || scene.title];
    onUpdateScene(scene.id, {
      insertDetail: {
        ...base,
        kind: nextKind,
        appOrHeader:
          nextKind === 'phone_chat'
            ? 'KartoChat'
            : nextKind === 'letter'
              ? language === 'id'
                ? 'Isi Surat'
                : 'Letter Close-Up'
              : nextKind === 'map'
                ? language === 'id'
                  ? 'Sorotan Peta'
                  : 'Trail Map'
                : language === 'id'
                  ? 'Halaman Catatan'
                  : 'Journal Page',
        messages: nextKind === 'phone_chat' ? defaultMsgs : [],
        bodyLines: nextKind === 'phone_chat' ? undefined : defaultLines,
      },
    });
  };

  return (
    <aside className="rounded-xl border border-white/10 bg-[#151923] p-4 space-y-4">
      <div className="flex items-center justify-between border-b border-white/10 pb-3">
        <div>
          <h3 className="text-sm font-semibold text-white">Scene Inspector</h3>
          <p className="text-xs text-slate-400">Adjust setting, movement, and voiceover</p>
        </div>
        <span className="text-xs font-mono-tabular text-amber-300">
          {scene.durationSec.toFixed(1)}s
        </span>
      </div>

      {/* Scene Title & Location Transition */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5">Scene Title</label>
          <input
            type="text"
            value={scene.title}
            onChange={(e) => onUpdateScene(scene.id, { title: e.target.value })}
            className="w-full rounded-lg border border-white/10 bg-[#0D1017] px-3 py-2 text-xs text-white focus:border-amber-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5">
            Location Transition
          </label>
          <select
            value={scene.sceneTransition ?? 'continuous'}
            onChange={(e) =>
              onUpdateScene(scene.id, {
                sceneTransition: e.target.value as SceneTransitionMode,
              })
            }
            className="w-full rounded-lg border border-white/10 bg-[#0D1017] px-2.5 py-2 text-xs text-white focus:border-amber-500 focus:outline-none"
          >
            {TRANSITION_MODES.map((m) => (
              <option key={m.id} value={m.id}>
                {m.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Backdrop & Camera */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5">Backdrop</label>
          <select
            value={scene.backdropId}
            onChange={(e) =>
              onUpdateScene(scene.id, { backdropId: e.target.value as BackdropId })
            }
            className="w-full rounded-lg border border-white/10 bg-[#0D1017] px-2.5 py-2 text-xs text-white focus:border-amber-500 focus:outline-none"
          >
            {Object.values(BACKDROP_ASSETS).map((b) => (
              <option key={b.id} value={b.id}>
                {language === 'id' ? b.labelId : b.labelEn}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5">Camera Motion</label>
          <select
            value={scene.camera}
            onChange={(e) =>
              onUpdateScene(scene.id, { camera: e.target.value as CameraMotion })
            }
            className="w-full rounded-lg border border-white/10 bg-[#0D1017] px-2.5 py-2 text-xs text-white focus:border-amber-500 focus:outline-none"
          >
            {CAMERAS.map((c) => (
              <option key={c.id} value={c.id}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Dynamic Location & Weather Controls when custom_scene or customBackdrop exists */}
      {(scene.backdropId === 'custom_scene' || scene.customBackdrop) && (
        <div className="space-y-2.5 rounded-lg border border-white/10 bg-[#0D1017]/60 p-2.5">
          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1">
              3D Set Location Name (matching names share the same set)
            </label>
            <input
              type="text"
              value={scene.customBackdrop?.locationName ?? ''}
              onChange={(e) => updateCustomBackdrop({ locationName: e.target.value })}
              placeholder="e.g. Kedai Nenek Tua"
              className="w-full rounded-md border border-white/10 bg-[#0D1017] px-2.5 py-1.5 text-xs text-white focus:border-amber-500 focus:outline-none"
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-[11px] font-medium text-slate-400 mb-1">
                Environment
              </label>
              <select
                value={scene.customBackdrop?.environmentType ?? 'park'}
                onChange={(e) =>
                  updateCustomBackdrop({ environmentType: e.target.value as EnvironmentType })
                }
                className="w-full rounded-md border border-white/10 bg-[#0D1017] px-2 py-1.5 text-xs text-white focus:border-amber-500 focus:outline-none"
              >
                {ENVIRONMENTS.map((env) => (
                  <option key={env.id} value={env.id}>
                    {env.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[11px] font-medium text-slate-400 mb-1">
                Weather / Mood
              </label>
              <select
                value={scene.customBackdrop?.weatherEffect ?? 'none'}
                onChange={(e) =>
                  updateCustomBackdrop({ weatherEffect: e.target.value as WeatherEffect })
                }
                className="w-full rounded-md border border-white/10 bg-[#0D1017] px-2 py-1.5 text-xs text-white focus:border-amber-500 focus:outline-none"
              >
                {WEATHERS.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
      )}

      {/* Action, Expression, Prop */}
      <div className="grid grid-cols-3 gap-2.5">
        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5">Action</label>
          <select
            value={scene.action}
            onChange={(e) =>
              onUpdateScene(scene.id, { action: e.target.value as CharacterAction })
            }
            className="w-full rounded-lg border border-white/10 bg-[#0D1017] px-2 py-2 text-xs text-white focus:border-amber-500 focus:outline-none"
          >
            {ACTIONS.map((a) => (
              <option key={a.id} value={a.id}>
                {a.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5">Expression</label>
          <select
            value={scene.expression}
            onChange={(e) =>
              onUpdateScene(scene.id, { expression: e.target.value as CharacterExpression })
            }
            className="w-full rounded-lg border border-white/10 bg-[#0D1017] px-2 py-2 text-xs text-white focus:border-amber-500 focus:outline-none"
          >
            {EXPRESSIONS.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5">Prop</label>
          <select
            value={scene.propLabel || 'none'}
            onChange={(e) => onUpdateScene(scene.id, { propLabel: e.target.value })}
            className="w-full rounded-lg border border-white/10 bg-[#0D1017] px-2 py-2 text-xs text-white focus:border-amber-500 focus:outline-none capitalize"
          >
            {PROPS.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Shot Blocking & Town Building Anchor */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5">
            Shot Blocking / Focus
          </label>
          <select
            value={scene.interactObject ?? 'auto'}
            onChange={(e) =>
              onUpdateScene(scene.id, { interactObject: e.target.value as WorldObjectSlot })
            }
            className="w-full rounded-lg border border-white/10 bg-[#0D1017] px-2.5 py-2 text-xs text-white focus:border-amber-500 focus:outline-none"
          >
            {WORLD_INTERACTIONS.map((item) => (
              <option key={item.id} value={item.id}>
                {item.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1.5">
            {language === 'id' ? 'Bangunan Kota (Opsional)' : 'Town Building (Optional)'}
          </label>
          <select
            value={scene.townBuildingId ?? ''}
            onChange={(e) =>
              onUpdateScene(scene.id, {
                townBuildingId: e.target.value || undefined,
              })
            }
            className="w-full rounded-lg border border-white/10 bg-[#0D1017] px-2.5 py-2 text-xs text-white focus:border-amber-500 focus:outline-none"
          >
            <option value="">{language === 'id' ? 'Otomatis' : 'Auto'}</option>
            {TOWN_BUILDINGS.map((b) => (
              <option key={b.id} value={b.id}>
                {language === 'id' ? b.nameId : b.nameEn}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Mentioned NPC, Story Props & Floating Aroma/Sensory FX */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        <div>
          <label className="block text-[11px] font-medium text-slate-400 mb-1">
            Scene NPC
          </label>
          <select
            value={scene.npcCast?.role ?? 'none'}
            onChange={(e) => {
              const role = e.target.value as NpcRoleType;
              const label = NPC_ROLES.find((n) => n.id === role)?.label.split(' / ')[0] ?? '';
              onUpdateScene(scene.id, {
                npcCast: { role, label: role === 'none' ? '' : label },
              });
            }}
            className="w-full rounded-md border border-white/10 bg-[#0D1017] px-2 py-1.5 text-xs text-white focus:border-amber-500 focus:outline-none"
          >
            {NPC_ROLES.map((n) => (
              <option key={n.id} value={n.id}>
                {n.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-slate-400 mb-1">
            Story 3D Prop
          </label>
          <select
            value={scene.storyPropType ?? 'none'}
            onChange={(e) =>
              onUpdateScene(scene.id, { storyPropType: e.target.value as StoryPropType })
            }
            className="w-full rounded-md border border-white/10 bg-[#0D1017] px-2 py-1.5 text-xs text-white focus:border-amber-500 focus:outline-none"
          >
            {STORY_PROPS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-[11px] font-medium text-slate-400 mb-1">
            Aroma / Sensory FX
          </label>
          <select
            value={scene.sensoryEffect ?? 'none'}
            onChange={(e) =>
              onUpdateScene(scene.id, { sensoryEffect: e.target.value as SensoryEffectType })
            }
            className="w-full rounded-md border border-white/10 bg-[#0D1017] px-2 py-1.5 text-xs text-white focus:border-amber-500 focus:outline-none"
          >
            {SENSORY_FX.map((fx) => (
              <option key={fx.id} value={fx.id}>
                {fx.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Character Movement Trajectory */}
      <div className="grid grid-cols-3 gap-2.5">
        <div>
          <label className="block text-[11px] font-medium text-slate-400 mb-1">
            Start X ({Math.round((scene.startX ?? 0.48) * 100)}%)
          </label>
          <input
            type="range"
            min={0.2}
            max={0.8}
            step={0.04}
            value={scene.startX ?? 0.48}
            onChange={(e) => onUpdateScene(scene.id, { startX: Number(e.target.value) })}
            className="w-full accent-amber-500 cursor-pointer"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-400 mb-1">
            End X ({Math.round((scene.endX ?? scene.startX ?? 0.48) * 100)}%)
          </label>
          <input
            type="range"
            min={0.2}
            max={0.8}
            step={0.04}
            value={scene.endX ?? scene.startX ?? 0.48}
            onChange={(e) => onUpdateScene(scene.id, { endX: Number(e.target.value) })}
            className="w-full accent-amber-500 cursor-pointer"
          />
        </div>
        <div>
          <label className="block text-[11px] font-medium text-slate-400 mb-1">Facing</label>
          <select
            value={scene.facing ?? 'front'}
            onChange={(e) =>
              onUpdateScene(scene.id, { facing: e.target.value as CharacterFacing })
            }
            className="w-full rounded-md border border-white/10 bg-[#0D1017] px-2 py-1 text-xs text-white focus:border-amber-500 focus:outline-none"
          >
            <option value="front">Front</option>
            <option value="right">Right</option>
            <option value="left">Left</option>
          </select>
        </div>
      </div>

      {/* Duration Slider */}
      <div>
        <div className="flex items-center justify-between text-xs mb-1">
          <label className="font-medium text-slate-300">Scene Duration</label>
          <span className="font-mono-tabular text-slate-400">{scene.durationSec.toFixed(1)} sec</span>
        </div>
        <input
          type="range"
          min={1.5}
          max={12}
          step={0.5}
          value={scene.durationSec}
          onChange={(e) => onUpdateScene(scene.id, { durationSec: Number(e.target.value) })}
          className="w-full accent-amber-500 cursor-pointer"
        />
      </div>

      {/* Close-Up Insert Spotlight (Chat / Letter / Map / Book) */}
      <div className="border-t border-white/10 pt-3 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <label className="flex items-center gap-1.5 text-xs font-semibold text-white">
            <Eye className="w-3.5 h-3.5 text-amber-400" />
            {language === 'id' ? 'Sorotan Baca / Chat Close-Up' : 'Reading / Chat Close-Up Insert'}
          </label>
          <select
            value={effectiveInsertKind}
            onChange={(e) => handleSelectInsertKind(e.target.value as InsertDetailKind)}
            className="rounded-md border border-white/10 bg-[#0D1017] px-2 py-1 text-[11px] text-white focus:border-amber-500 focus:outline-none"
          >
            {INSERT_KINDS.map((k) => (
              <option key={k.id} value={k.id}>
                {k.label}
              </option>
            ))}
          </select>
        </div>

        {effectiveInsertKind !== 'none' && resolvedInsert && (
          <div className="space-y-2 rounded-lg border border-amber-500/25 bg-[#0D1017]/80 p-2.5">
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                value={scene.insertDetail?.senderOrTitle ?? resolvedInsert.senderOrTitle}
                onChange={(e) => updateInsertDetail({ senderOrTitle: e.target.value })}
                placeholder={language === 'id' ? 'Pengirim / Judul' : 'Sender / Title'}
                className="rounded border border-white/10 bg-[#151923] px-2 py-1 text-xs text-white focus:border-amber-500 focus:outline-none"
              />
              <input
                type="text"
                value={scene.insertDetail?.highlightClue ?? resolvedInsert.highlightClue ?? ''}
                onChange={(e) => updateInsertDetail({ highlightClue: e.target.value })}
                placeholder={language === 'id' ? 'Petunjuk / Highlight' : 'Key clue / Highlight'}
                className="rounded border border-white/10 bg-[#151923] px-2 py-1 text-xs text-amber-200 focus:border-amber-500 focus:outline-none"
              />
            </div>

            {effectiveInsertKind === 'phone_chat' ? (
              <div className="space-y-1.5">
                {(scene.insertDetail?.messages ?? resolvedInsert.messages).map((msg, idx, arr) => (
                  <div key={idx} className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        const nextMsgs = arr.map((m, i) =>
                          i === idx
                            ? {
                                ...m,
                                from: m.from === 'hero' ? ('other' as const) : ('hero' as const),
                                senderName:
                                  m.from === 'hero' ? resolvedInsert.senderOrTitle : characterName,
                              }
                            : m,
                        );
                        updateInsertDetail({ messages: nextMsgs });
                      }}
                      className={`shrink-0 rounded px-1.5 py-1 text-[10px] font-semibold cursor-pointer ${
                        msg.from === 'hero'
                          ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                          : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                      }`}
                    >
                      {msg.from === 'hero' ? characterName : 'Chat'}
                    </button>
                    <input
                      type="text"
                      value={msg.text}
                      onChange={(e) => {
                        const nextMsgs = arr.map((m, i) =>
                          i === idx ? { ...m, text: e.target.value } : m,
                        );
                        updateInsertDetail({ messages: nextMsgs });
                      }}
                      className="flex-1 rounded border border-white/10 bg-[#151923] px-2 py-1 text-xs text-white focus:border-amber-500 focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        const nextMsgs = arr.filter((_, i) => i !== idx);
                        updateInsertDetail({ messages: nextMsgs });
                      }}
                      className="p-1 text-slate-500 hover:text-rose-400 cursor-pointer"
                      title="Remove bubble"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                ))}
                {(scene.insertDetail?.messages ?? resolvedInsert.messages).length < 3 && (
                  <button
                    type="button"
                    onClick={() => {
                      const cur = scene.insertDetail?.messages ?? resolvedInsert.messages;
                      const nextFrom = cur[cur.length - 1]?.from === 'hero' ? 'other' : 'hero';
                      updateInsertDetail({
                        messages: [
                          ...cur,
                          {
                            from: nextFrom,
                            senderName:
                              nextFrom === 'hero' ? characterName : resolvedInsert.senderOrTitle,
                            text: '',
                            time: `08:${String(14 + cur.length).padStart(2, '0')}`,
                          },
                        ],
                      });
                    }}
                    className="w-full inline-flex items-center justify-center gap-1 rounded border border-dashed border-white/15 py-1 text-[11px] text-slate-300 hover:text-white cursor-pointer"
                  >
                    <Plus className="w-3 h-3" />
                    {language === 'id' ? 'Tambah Balon Chat' : 'Add Chat Bubble'}
                  </button>
                )}
              </div>
            ) : (
              <textarea
                rows={2}
                value={(scene.insertDetail?.bodyLines ?? resolvedInsert.bodyLines ?? []).join('\n')}
                onChange={(e) =>
                  updateInsertDetail({
                    bodyLines: e.target.value
                      .split('\n')
                      .map((l) => l.trim())
                      .filter(Boolean),
                  })
                }
                placeholder={
                  language === 'id'
                    ? 'Tulis isi surat/peta (1 baris per kalimat)...'
                    : 'Write letter/map lines (one per line)...'
                }
                className="w-full rounded border border-white/10 bg-[#151923] px-2 py-1.5 text-xs text-white focus:border-amber-500 focus:outline-none"
              />
            )}
          </div>
        )}
      </div>

      {/* Multi-Character Voiceover Script & Per-Scene Regeneration */}
      <div className="border-t border-white/10 pt-3 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <label className="flex items-center gap-1.5 text-xs font-semibold text-white">
            <Mic className="w-3.5 h-3.5 text-sky-400" />
            Voiceover ({language === 'id' ? 'ID' : 'EN'})
          </label>
          {dialogueLines.length === 0 && (
            <button
              type="button"
              onClick={handleSeedDialogue}
              className="inline-flex items-center gap-1 rounded-md border border-sky-500/35 bg-sky-500/10 px-2 py-1 text-[11px] font-medium text-sky-200 hover:bg-sky-500/20 transition-colors cursor-pointer"
            >
              <MessageSquare className="w-3 h-3" />
              {language === 'id' ? '+ Dialog 2 Karakter' : '+ 2-Char Dialogue'}
            </button>
          )}
        </div>

        {/* Hero & NPC Voice Selectors */}
        <div className={`grid gap-2 ${hasNpc || dialogueLines.length > 0 ? 'grid-cols-2' : 'grid-cols-1'}`}>
          <div>
            <label className="block text-[11px] font-medium text-slate-400 mb-1">
              {characterName} Voice
            </label>
            <select
              value={scene.voiceActor}
              onChange={(e) => {
                const nextV = e.target.value as VoiceActorName;
                const syncedLines =
                  dialogueLines.length > 0
                    ? dialogueLines.map((l) =>
                        l.speakerRole === 'hero' ? { ...l, voiceActor: nextV } : l,
                      )
                    : undefined;
                onUpdateScene(scene.id, {
                  voiceActor: nextV,
                  ...(syncedLines ? { dialogueLines: syncedLines } : {}),
                });
              }}
              className="w-full rounded-md border border-white/10 bg-[#0D1017] px-2 py-1.5 text-xs text-slate-200 focus:border-amber-500 focus:outline-none"
            >
              {VOICE_ACTORS.map((v) => (
                <option key={v.id} value={v.id}>
                  {v.label} ({language === 'id' ? v.traitId : v.traitEn})
                </option>
              ))}
            </select>
          </div>

          {(hasNpc || dialogueLines.length > 0) && (
            <div>
              <label className="block text-[11px] font-medium text-amber-300 mb-1 truncate">
                {npcLabel} Voice
              </label>
              <select
                value={npcVoice}
                onChange={(e) => {
                  const nextV = e.target.value as VoiceActorName;
                  const syncedLines =
                    dialogueLines.length > 0
                      ? dialogueLines.map((l) =>
                          l.speakerRole === 'npc' ? { ...l, voiceActor: nextV } : l,
                        )
                      : undefined;
                  onUpdateScene(scene.id, {
                    npcVoiceActor: nextV,
                    ...(syncedLines ? { dialogueLines: syncedLines } : {}),
                  });
                }}
                className="w-full rounded-md border border-amber-500/30 bg-[#0D1017] px-2 py-1.5 text-xs text-amber-100 focus:border-amber-500 focus:outline-none"
              >
                {VOICE_ACTORS.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.label} ({language === 'id' ? v.traitId : v.traitEn})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>

        {/* Multi-Speaker Character Dialogue Editor */}
        {dialogueLines.length > 0 && (
          <div className="space-y-2 rounded-lg border border-sky-500/25 bg-[#0D1017]/80 p-2.5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-sky-300">
                {language === 'id' ? 'Dialog Karakter (Multi-Suara)' : 'Character Dialogue Turns'}
              </span>
              <button
                type="button"
                onClick={() => onUpdateScene(scene.id, { dialogueLines: undefined })}
                className="text-[11px] text-slate-400 hover:text-white cursor-pointer"
              >
                {language === 'id' ? 'Pakai Narator Saja' : 'Narrator Only'}
              </button>
            </div>

            {dialogueLines.map((turn, idx) => (
              <div key={idx} className="space-y-1 rounded-md border border-white/10 bg-[#151923] p-2">
                <div className="flex items-center justify-between gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      const nextRole: DialogueSpeakerRole =
                        turn.speakerRole === 'narrator'
                          ? 'hero'
                          : turn.speakerRole === 'hero'
                            ? 'npc'
                            : 'narrator';
                      updateDialogueLine(idx, {
                        speakerRole: nextRole,
                        speakerName:
                          nextRole === 'narrator'
                            ? language === 'id'
                              ? 'Narator'
                              : 'Narrator'
                            : nextRole === 'hero'
                              ? characterName
                              : npcLabel,
                        voiceActor:
                          nextRole === 'narrator'
                            ? 'Kore'
                            : nextRole === 'hero'
                              ? scene.voiceActor
                              : npcVoice,
                      });
                    }}
                    className={`rounded px-1.5 py-0.5 text-[10px] font-semibold cursor-pointer ${
                      turn.speakerRole === 'narrator'
                        ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                        : turn.speakerRole === 'hero'
                          ? 'bg-sky-500/20 text-sky-300 border border-sky-500/30'
                          : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                    }`}
                  >
                    {turn.speakerRole === 'narrator'
                      ? language === 'id'
                        ? 'Narator'
                        : 'Narrator'
                      : turn.speakerRole === 'hero'
                        ? characterName
                        : npcLabel}
                  </button>

                  <select
                    value={turn.voiceActor}
                    onChange={(e) =>
                      updateDialogueLine(idx, { voiceActor: e.target.value as VoiceActorName })
                    }
                    className="rounded border border-white/10 bg-[#0D1017] px-1.5 py-0.5 text-[11px] text-slate-200 focus:outline-none"
                  >
                    {VOICE_ACTORS.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.label}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => handleRemoveDialogueTurn(idx)}
                    className="p-0.5 text-slate-500 hover:text-rose-400 cursor-pointer"
                    title="Remove line"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>

                <input
                  type="text"
                  value={turn.text}
                  onChange={(e) => updateDialogueLine(idx, { text: e.target.value })}
                  placeholder={language === 'id' ? 'Ketik dialog karakter...' : 'Type dialogue line...'}
                  className="w-full rounded border border-white/10 bg-[#0D1017] px-2 py-1 text-xs text-white focus:border-amber-500 focus:outline-none"
                />
              </div>
            ))}

            <button
              type="button"
              onClick={handleAddDialogueTurn}
              className="w-full inline-flex items-center justify-center gap-1 rounded-md border border-dashed border-white/15 py-1 text-[11px] text-slate-300 hover:text-white hover:border-white/30 cursor-pointer"
            >
              <Plus className="w-3 h-3" />
              {language === 'id' ? 'Tambah Baris Dialog' : 'Add Dialogue Line'}
            </button>
          </div>
        )}

        <div>
          <label className="block text-[11px] font-medium text-slate-400 mb-1">
            {dialogueLines.length > 0
              ? language === 'id'
                ? 'Catatan Narasi / Ringkasan Adegan'
                : 'Scene Summary / Fallback Narration'
              : language === 'id'
                ? 'Naskah Narasi Adegan'
                : 'Narration Script'}
          </label>
          <textarea
            rows={dialogueLines.length > 0 ? 2 : 3}
            value={scene.narration}
            onChange={(e) => onUpdateScene(scene.id, { narration: e.target.value })}
            placeholder={
              language === 'id'
                ? 'Tulis naskah sulih suara Bahasa Indonesia...'
                : 'Write English voiceover narration...'
            }
            className="w-full rounded-lg border border-white/10 bg-[#0D1017] px-3 py-2 text-xs leading-relaxed text-white focus:border-amber-500 focus:outline-none"
          />
        </div>

        <div>
          <label className="block text-xs font-medium text-slate-300 mb-1">
            On-Screen Subtitle
          </label>
          <input
            type="text"
            value={scene.subtitle}
            onChange={(e) => onUpdateScene(scene.id, { subtitle: e.target.value })}
            className="w-full rounded-lg border border-white/10 bg-[#0D1017] px-3 py-1.5 text-xs text-white focus:border-amber-500 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => onGenerateVoiceover(scene.id)}
            disabled={isGeneratingVoice || !canGenerateVoice}
            className="flex-1 inline-flex items-center justify-center gap-2 rounded-lg bg-sky-500 px-3 py-2 text-xs font-semibold text-slate-950 hover:bg-sky-400 disabled:opacity-50 transition-colors cursor-pointer"
          >
            {isGeneratingVoice ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : scene.audioKey ? (
              <RefreshCw className="w-3.5 h-3.5" />
            ) : (
              <Volume2 className="w-3.5 h-3.5" />
            )}
            {isGeneratingVoice
              ? language === 'id'
                ? 'Membuat Suara...'
                : 'Generating Voice...'
              : scene.audioKey
                ? language === 'id'
                  ? 'Generate Ulang Suara Adegan'
                  : 'Regenerate Scene Voice'
                : language === 'id'
                  ? 'Generate Suara Adegan'
                  : 'Generate Scene Voice'}
          </button>

          {scene.audioKey && (
            <button
              type="button"
              onClick={() => onPlaySceneAudio(scene)}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-white/10 bg-[#0D1017] px-3 py-2 text-xs font-medium text-white hover:bg-white/5 transition-colors cursor-pointer"
              title="Play generated voiceover"
            >
              <Play className="w-3.5 h-3.5 text-sky-400" />
              Test
            </button>
          )}
        </div>
      </div>
    </aside>
  );
};
