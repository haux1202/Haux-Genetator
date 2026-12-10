export type LanguageCode = 'id' | 'en';

export type AspectRatioMode = '16:9' | '9:16';

export type StylePresetId =
  | 'storybook-cel'
  | 'modern-vector'
  | 'anime-studio'
  | 'retro-saturday';

export type CharacterAction =
  | 'idle'
  | 'wave'
  | 'walk'
  | 'run'
  | 'jump'
  | 'point'
  | 'talk'
  | 'angry_yell'
  | 'fight'
  | 'argue'
  | 'laugh'
  | 'cry_sad'
  | 'read_letter'
  | 'use_phone'
  | 'sip_tea'
  | 'read_map'
  | 'work_repair'
  | 'cook_stir'
  | 'sit';

export type CharacterExpression =
  | 'happy'
  | 'excited'
  | 'curious'
  | 'surprised'
  | 'calm'
  | 'thinking'
  | 'angry'
  | 'sad'
  | 'laughing'
  | 'scared';

export type OutfitStyle =
  | 'casual_knit'
  | 'jacket_denim'
  | 'school_uniform'
  | 'doctor_coat'
  | 'mechanic_overall'
  | 'traditional_batik'
  | 'sport_tracksuit'
  | 'apron_cafe';

export type CameraMotion =
  | 'wide'
  | 'medium'
  | 'closeup'
  | 'pan-left'
  | 'pan-right'
  | 'zoom-in';

export type BackdropId =
  | 'custom_scene'
  | 'folk_village'
  | 'cyber_lab'
  | 'cosmic_space'
  | 'forest_camp'
  | 'sunny_park'
  | 'city_rooftop';

export type EnvironmentType =
  | 'village'
  | 'lab'
  | 'space'
  | 'forest'
  | 'park'
  | 'city'
  | 'beach'
  | 'market'
  | 'classroom'
  | 'station'
  | 'mountain'
  | 'cafe'
  | 'house';

export type TimeOfDay = 'morning' | 'noon' | 'sunset' | 'night';

export type WeatherEffect = 'none' | 'rain' | 'fireflies' | 'snow' | 'stars' | 'petals';

export type CharacterFacing = 'front' | 'left' | 'right';

export interface CustomBackdropSpec {
  locationName: string;
  environmentType: EnvironmentType;
  timeOfDay: TimeOfDay;
  skyTop: string;
  skyBottom: string;
  groundColor: string;
  accentColor: string;
  weatherEffect: WeatherEffect;
}

export type CharacterAccessory = 'glasses' | 'scarf' | 'hat' | 'headphones' | 'cape' | 'none';

export type CharacterSpecies = 'boy' | 'girl' | 'robot' | 'cat';

export type VoiceActorName = 'Kore' | 'Puck' | 'Charon' | 'Fenrir' | 'Zephyr';

export interface StylePreset {
  id: StylePresetId;
  name: string;
  tagline: string;
  strokeWidth: number;
  inkColor: string;
  shadingMode: 'cel' | 'flat' | 'rim' | 'halftone';
  filterCss: string;
  badgeColor: string;
}

export interface CharacterPreset {
  id: string;
  name: string;
  roleId: string;
  roleEn: string;
  species: CharacterSpecies;
  stylePresetId: StylePresetId;
  outfit?: OutfitStyle;
  skinColor: string;
  hairColor: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  accessory: CharacterAccessory;
  defaultVoice: VoiceActorName;
  seedCode: string;
}

export type WorldObjectSlot =
  | 'auto'
  | 'npc'
  | 'house'
  | 'landmark'
  | 'workstation'
  | 'beacon'
  | 'crate'
  | 'seating'
  | 'none';

export type NpcRoleType =
  | 'none'
  | 'elder_woman'
  | 'elder_man'
  | 'vendor'
  | 'child'
  | 'teacher'
  | 'doctor'
  | 'mechanic'
  | 'cat_companion'
  | 'robot_companion';

export type SensoryEffectType =
  | 'none'
  | 'aroma_steam'
  | 'flower_scent'
  | 'sparkle_magic'
  | 'musical_notes'
  | 'ember_glow';

export type StoryPropType =
  | 'none'
  | 'pot_steam'
  | 'tea_table'
  | 'food_stall'
  | 'flower_cart'
  | 'compass_pedestal'
  | 'bookshelf'
  | 'guitar_stage'
  | 'desk_reading';

export interface SceneNpcSpec {
  role: NpcRoleType;
  label: string;
}

export type SceneTransitionMode = 'continuous' | 'fade' | 'blank';

export type DialogueSpeakerRole = 'narrator' | 'hero' | 'npc';

export interface DialogueTurn {
  speakerRole: DialogueSpeakerRole;
  speakerName: string;
  voiceActor: VoiceActorName;
  text: string;
}

export interface SpeakerTiming {
  speakerRole: DialogueSpeakerRole;
  speakerName: string;
  startSec: number;
  endSec: number;
}

export type InsertDetailKind = 'none' | 'phone_chat' | 'letter' | 'map' | 'book';

export interface InsertChatMessage {
  from: 'other' | 'hero';
  senderName: string;
  text: string;
  time?: string;
}

export interface SceneInsertDetail {
  kind: InsertDetailKind;
  appOrHeader: string;
  senderOrTitle: string;
  messages: InsertChatMessage[];
  bodyLines?: string[];
  highlightClue?: string;
}

export interface SceneItem {
  id: string;
  title: string;
  action: CharacterAction;
  expression: CharacterExpression;
  camera: CameraMotion;
  backdropId: BackdropId;
  customBackdrop?: CustomBackdropSpec;
  startX?: number;
  endX?: number;
  facing?: CharacterFacing;
  interactObject?: WorldObjectSlot;
  npcCast?: SceneNpcSpec;
  npcVoiceActor?: VoiceActorName;
  sensoryEffect?: SensoryEffectType;
  storyPropType?: StoryPropType;
  sceneTransition?: SceneTransitionMode;
  propLabel: string;
  narration: string;
  subtitle: string;
  dialogueLines?: DialogueTurn[];
  speakerTimings?: SpeakerTiming[];
  insertDetail?: SceneInsertDetail;
  townBuildingId?: string;
  durationSec: number;
  voiceActor: VoiceActorName;
  audioKey?: string;
  audioDurationSec?: number;
  audioLanguage?: LanguageCode;
}

export type TownBuildingCategory =
  | 'residence'
  | 'school'
  | 'hospital'
  | 'moto_workshop'
  | 'car_garage'
  | 'cafe'
  | 'market'
  | 'library'
  | 'bakery'
  | 'lab';

export interface TownInteractiveNote {
  id: string;
  buildingId: string | 'outdoor';
  kind: 'note' | 'diary' | 'medical_chart' | 'work_order' | 'school_board' | 'recipe' | 'phone_chat';
  titleId: string;
  titleEn: string;
  author: string;
  dateStamp: string;
  linesId: string[];
  linesEn: string[];
  clueId?: string;
  clueEn?: string;
  localOffset: [number, number, number];
}

export interface TownBuildingSpec {
  id: string;
  category: TownBuildingCategory;
  nameId: string;
  nameEn: string;
  districtId: string;
  districtEn: string;
  wallColor: string;
  roofColor: string;
  trimColor: string;
  accentColor: string;
  floorColor: string;
  worldX: number;
  worldZ: number;
  facingYaw: number;
  width: number;
  depth: number;
  height: number;
  mapX: number; // 0..100 for Stardew-style town map
  mapY: number; // 0..100
  ownerName: string;
  noteIds: string[];
}

export type TownAgeGroup = 'child' | 'teen' | 'adult' | 'elder_woman' | 'elder_man';

export interface TownResidentSpec {
  id: string;
  name: string;
  ageGroup: TownAgeGroup;
  roleId: string;
  roleEn: string;
  homeBuildingId: string;
  workBuildingId: string;
  outfit: OutfitStyle;
  skinColor: string;
  hairColor: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  accessory: CharacterAccessory;
  voiceActor: VoiceActorName;
  wanderCenter: [number, number]; // [x, z]
  wanderRadius: number;
  greetingId: string;
  greetingEn: string;
}

export interface StoryboardTemplate {
  id: string;
  titleId: string;
  titleEn: string;
  category: string;
  descriptionId: string;
  descriptionEn: string;
  coverImage: string;
  defaultCharacterId: string;
  defaultStyleId: StylePresetId;
  aspectRatio: AspectRatioMode;
  promptStarterId: string;
  promptStarterEn: string;
  scenesId: Omit<SceneItem, 'id'>[];
  scenesEn: Omit<SceneItem, 'id'>[];
}

export interface SeriesLocationMemory {
  locationName: string;
  backdropId: BackdropId;
  environmentType: EnvironmentType;
  timeOfDay: TimeOfDay;
  skyTop: string;
  skyBottom: string;
  groundColor: string;
  accentColor: string;
  weatherEffect: WeatherEffect;
}

export interface SeriesBible {
  seriesTitle: string;
  lockedCharacterId: string;
  lockedCharacterName: string;
  lockedStylePresetId: StylePresetId;
  knownLocations: SeriesLocationMemory[];
  previousStoryText: string;
}

export interface ProjectState {
  id: string;
  title: string;
  summary?: string;
  episodeNumber?: number;
  language: LanguageCode;
  aspectRatio: AspectRatioMode;
  stylePresetId: StylePresetId;
  character: CharacterPreset;
  showSubtitles: boolean;
  seriesBible?: SeriesBible;
  scenes: SceneItem[];
  updatedAt: number;
}
