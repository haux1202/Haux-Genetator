import * as THREE from 'three';
import type {
  CameraMotion,
  CharacterAction,
  CharacterPreset,
  DialogueSpeakerRole,
  EnvironmentType,
  SceneItem,
  StylePresetId,
  WorldObjectSlot,
} from '../types';
import { TOWN_BUILDINGS } from '../data/townWorldData';
import {
  animateCharacterRig3D,
  createCharacterRig3D,
  setCharacterHandProp3D,
  type CharacterPoseMode,
  type CharacterRig3D,
} from './character3D';
import {
  createStudioEnvironment,
  detectSoftwareWebGL,
  playWorldInteractionSound,
} from './materials';
import {
  createTownDistrictStage,
  type TownRaycastTarget,
  type TownWorldBuild,
} from './townBuildings3D';
import {
  buildContinuousWorld3D,
  getWorldTopologySignature,
  getZoneAnchor,
  type InteractiveWorldObject,
  type WorldBuildResult,
} from './world3D';
import { inferInsertKindFromScene } from '../utils/insertDetailRenderer';

export interface StageCameraTarget {
  pos: THREE.Vector3;
  look: THREE.Vector3;
  fov: number;
}

const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();
const _focusPos = new THREE.Vector3();

export function getTransitionFadeAlpha(
  scenes: SceneItem[],
  activeSceneIndex: number,
  sceneElapsedSec: number,
): number {
  const active = scenes[activeSceneIndex];
  if (!active) return 0;

  if (active.sceneTransition === 'blank') {
    if (sceneElapsedSec < 0.22) {
      return Math.min(1, sceneElapsedSec / 0.22);
    }
    return 1;
  }

  const prev = activeSceneIndex > 0 ? scenes[activeSceneIndex - 1] : undefined;
  const isFadeInCut =
    active.sceneTransition === 'fade' || (prev && prev.sceneTransition === 'blank');
  if (isFadeInCut && sceneElapsedSec < 0.45) {
    return Math.max(0, 1 - sceneElapsedSec / 0.45);
  }

  // Soft fade out right before entering a blank cut scene
  const next = scenes[activeSceneIndex + 1];
  const remaining = Math.max(0, active.durationSec - sceneElapsedSec);
  if (next?.sceneTransition === 'blank' && remaining < 0.25) {
    return Math.min(1, Math.max(0, 1 - remaining / 0.25));
  }

  return 0;
}

function getZoneIndex(world: WorldBuildResult, sceneIndex: number): number {
  if (world.sceneToZoneIndex.length === 0) return 0;
  const clamped = Math.max(0, Math.min(world.sceneToZoneIndex.length - 1, sceneIndex));
  return world.sceneToZoneIndex[clamped] ?? 0;
}

function resolveSceneObjectSlot(
  scene: SceneItem,
  world: WorldBuildResult,
  zoneIndex: number,
): Exclude<WorldObjectSlot, 'auto' | 'none'> | null {
  const slot = scene.interactObject ?? 'auto';
  if (slot === 'none') return null;
  if (slot !== 'auto') return slot;

  const hasNpc = world.interactiveObjects.some(
    (o) => o.zoneIndex === zoneIndex && o.slot === 'npc',
  );
  if (hasNpc || (scene.npcCast && scene.npcCast.role !== 'none')) return 'npc';

  const txt = `${scene.title} ${scene.narration} ${scene.subtitle}`.toLowerCase();
  if (/(masuk rumah|dalam rumah|pintu|beranda|enter house|inside house|door|cottage)/i.test(txt)) {
    const hasHouse = world.interactiveObjects.some(
      (o) => o.zoneIndex === zoneIndex && o.slot === 'house',
    );
    if (hasHouse) return 'house';
  }

  const prop = (scene.propLabel || '').toLowerCase();
  if (prop === 'lantern' || prop === 'star') return 'beacon';
  if (prop === 'gear' || prop === 'book' || prop === 'letter' || prop === 'phone') return 'workstation';
  if (scene.action === 'point') return 'landmark';
  if (
    scene.action === 'idle' ||
    scene.action === 'read_letter' ||
    scene.action === 'use_phone' ||
    scene.action === 'sip_tea'
  ) {
    return 'seating';
  }
  if (scene.action === 'walk') return 'crate';
  return 'landmark';
}

interface SceneAnchorPose {
  x: number;
  z: number;
  zoneIndex: number;
  targetObj?: InteractiveWorldObject;
}

function getSceneEndAnchor(
  scenes: SceneItem[],
  world: WorldBuildResult,
  sceneIndex: number,
): SceneAnchorPose {
  const sc = scenes[sceneIndex];
  const zoneIndex = getZoneIndex(world, sceneIndex);
  const zoneAnchor = getZoneAnchor(zoneIndex);
  if (!sc) {
    return { x: zoneAnchor.x, z: zoneAnchor.z + 0.45, zoneIndex };
  }

  const slot = resolveSceneObjectSlot(sc, world, zoneIndex);
  let targetObj: InteractiveWorldObject | undefined;
  if (slot) {
    const candidates = world.interactiveObjects.filter(
      (o) => o.zoneIndex === zoneIndex && o.slot === slot,
    );
    if (slot === 'npc' && sc.npcCast?.label) {
      const hint = sc.npcCast.label.toLowerCase();
      targetObj =
        candidates.find((c) => c.label.toLowerCase().includes(hint)) ?? candidates[0];
    } else {
      targetObj = candidates[0];
    }
  }

  if (targetObj) {
    return {
      x: targetObj.standPoint.x,
      z: targetObj.standPoint.z,
      zoneIndex,
      targetObj,
    };
  }

  return {
    x: zoneAnchor.x + ((sc.endX ?? sc.startX ?? 0.5) - 0.5) * 4.4,
    z: zoneAnchor.z + 0.55,
    zoneIndex,
  };
}

function findPrevNonBlankIndex(scenes: SceneItem[], sceneIndex: number): number {
  for (let i = sceneIndex - 1; i >= 0; i--) {
    if (scenes[i]?.sceneTransition !== 'blank') return i;
  }
  return -1;
}

function getSceneStartAnchor(
  scenes: SceneItem[],
  world: WorldBuildResult,
  sceneIndex: number,
): { x: number; z: number; zoneIndex: number; hardCut: boolean } {
  const currentSc = scenes[sceneIndex];
  const zoneIndex = getZoneIndex(world, sceneIndex);
  const zoneAnchor = getZoneAnchor(zoneIndex);
  const prevNonBlankIdx = findPrevNonBlankIndex(scenes, sceneIndex);
  const hadBlankCut =
    prevNonBlankIdx >= 0
      ? scenes.slice(prevNonBlankIdx + 1, sceneIndex).some((s) => s.sceneTransition === 'blank')
      : false;
  const isHardCut = currentSc?.sceneTransition === 'fade' || hadBlankCut;

  if (prevNonBlankIdx < 0 || isHardCut) {
    const normStart = currentSc?.startX ?? 0.34;
    return {
      x: zoneAnchor.x - 1.8 + (normStart - 0.5) * 2.8,
      z: zoneAnchor.z + 0.72,
      zoneIndex,
      hardCut: isHardCut || prevNonBlankIdx < 0,
    };
  }

  const prevEnd = getSceneStartAnchorZoneHelper(scenes, world, prevNonBlankIdx);
  return { x: prevEnd.x, z: prevEnd.z, zoneIndex: prevEnd.zoneIndex, hardCut: false };
}

function getSceneStartAnchorZoneHelper(
  scenes: SceneItem[],
  world: WorldBuildResult,
  prevIdx: number,
): SceneAnchorPose {
  return getSceneEndAnchor(scenes, world, prevIdx);
}

export interface CameraPresetOptions {
  cameraMotion: CameraMotion;
  sceneProgress: number;
  charPos: THREE.Vector3;
  charYaw: number;
  zoneAnchor: THREE.Vector3;
  isPortrait: boolean;
  action?: CharacterAction;
  envType?: EnvironmentType;
  npcPos?: THREE.Vector3 | null;
  activeSpeakerRole?: DialogueSpeakerRole | null;
  hasInsertDetail?: boolean;
}

export function computeCameraPreset(opts: CameraPresetOptions): StageCameraTarget {
  const {
    cameraMotion,
    sceneProgress,
    charPos,
    charYaw,
    zoneAnchor,
    isPortrait,
    action,
    envType,
    npcPos,
    activeSpeakerRole,
    hasInsertDetail = false,
  } = opts;

  const isIndoor = envType === 'house';
  const distScale = (isPortrait ? 1.28 : 1.0) * (isIndoor ? 0.84 : 1.0);
  const clampHeight = (h: number) => (isIndoor ? Math.min(2.25, h) : h);

  // Subtle breathing/handheld cinema drift for living storytelling feel
  const floatY = Math.sin(sceneProgress * Math.PI * 2) * 0.04;

  // Dynamic Film Two-Shot / Over-the-Shoulder Reverse Angle when conversing/arguing with NPC
  const hasConversationTarget = Boolean(
    npcPos &&
      charPos.distanceTo(npcPos) < 4.0 &&
      (action === 'talk' ||
        action === 'argue' ||
        action === 'angry_yell' ||
        action === 'fight' ||
        activeSpeakerRole === 'hero' ||
        activeSpeakerRole === 'npc'),
  );
  if (hasConversationTarget && npcPos && (cameraMotion === 'closeup' || cameraMotion === 'medium' || cameraMotion === 'zoom-in')) {
    const midX = (charPos.x + npcPos.x) * 0.5;
    const midZ = (charPos.z + npcPos.z) * 0.5;
    const isNpcSpeaking = activeSpeakerRole === 'npc';
    const speakerPos = isNpcSpeaking ? npcPos : charPos;
    const listenerPos = isNpcSpeaking ? charPos : npcPos;

    // Classic film Over-the-Shoulder / 3/4 reverse camera angle looking past listener toward speaker
    const dirX = speakerPos.x - listenerPos.x;
    const dirZ = speakerPos.z - listenerPos.z;
    const baseAngle = Math.atan2(dirX, dirZ);
    const camAngle = baseAngle + Math.PI + (isNpcSpeaking ? -0.48 : 0.48);
    const closeZoom = cameraMotion === 'closeup' ? 2.45 : 3.45;
    const radius = closeZoom * distScale;

    return {
      pos: new THREE.Vector3(
        speakerPos.x + Math.sin(camAngle) * radius * 0.65,
        clampHeight((cameraMotion === 'closeup' ? 1.52 : 1.72) + floatY),
        speakerPos.z + Math.cos(camAngle) * radius + 1.35,
      ),
      look: new THREE.Vector3(
        THREE.MathUtils.lerp(midX, speakerPos.x, activeSpeakerRole ? 0.62 : 0.15),
        cameraMotion === 'closeup' ? 1.32 : 1.24,
        THREE.MathUtils.lerp(midZ, speakerPos.z, activeSpeakerRole ? 0.5 : 0.1),
      ),
      fov: cameraMotion === 'closeup' ? 30 : 34,
    };
  }

  // Intimate 3/4 Film Portrait Framing for reading letter, phone, cup, map, or active close-up insert
  if (
    hasInsertDetail ||
    ((action === 'read_letter' || action === 'use_phone' || action === 'sip_tea' || action === 'read_map') &&
      (cameraMotion === 'closeup' || cameraMotion === 'medium'))
  ) {
    const sideAngle = charYaw + (isPortrait ? 0.34 : 0.44);
    const isTight = cameraMotion === 'closeup' || hasInsertDetail;
    const radius = (isTight ? 2.25 : 3.25) * distScale;
    const camX = charPos.x + Math.sin(sideAngle) * radius;
    const camZ = charPos.z + Math.cos(sideAngle) * radius;
    const rightVecX = Math.cos(sideAngle);
    const rightVecZ = -Math.sin(sideAngle);
    const rightOffset = !isPortrait && hasInsertDetail ? 0.44 : 0;

    return {
      pos: new THREE.Vector3(
        camX + rightVecX * rightOffset * 0.4,
        clampHeight((isTight ? 1.48 : 1.7) + floatY),
        camZ + rightVecZ * rightOffset * 0.4,
      ),
      look: new THREE.Vector3(
        charPos.x + rightVecX * rightOffset,
        isPortrait && hasInsertDetail ? 1.38 : 1.24,
        charPos.z + rightVecZ * rightOffset,
      ),
      fov: isTight ? 30 : 34,
    };
  }

  // Blend camera focus smoothly between character & zone set
  const camFocusX = THREE.MathUtils.lerp(charPos.x, (charPos.x + zoneAnchor.x) * 0.5, 0.25);
  const camFocusZ = THREE.MathUtils.lerp(charPos.z, (charPos.z + zoneAnchor.z) * 0.5, 0.25);

  switch (cameraMotion) {
    case 'closeup':
      return {
        pos: new THREE.Vector3(
          charPos.x + 0.44,
          clampHeight(1.56 + floatY),
          charPos.z + 2.65 * distScale,
        ),
        look: new THREE.Vector3(charPos.x, 1.31, charPos.z),
        fov: 29,
      };
    case 'medium':
      return {
        pos: new THREE.Vector3(
          camFocusX + 0.55,
          clampHeight(1.88 + floatY),
          camFocusZ + 4.55 * distScale,
        ),
        look: new THREE.Vector3(charPos.x * 0.8 + zoneAnchor.x * 0.2, 1.12, charPos.z * 0.72),
        fov: 34,
      };
    case 'zoom-in': {
      const eased = sceneProgress * sceneProgress * (3 - 2 * sceneProgress);
      const z = THREE.MathUtils.lerp(5.9, 3.05, eased) * distScale;
      return {
        pos: new THREE.Vector3(
          THREE.MathUtils.lerp(camFocusX + 0.65, charPos.x + 0.35, eased),
          clampHeight(THREE.MathUtils.lerp(2.45, 1.54, eased)),
          THREE.MathUtils.lerp(camFocusZ, charPos.z, eased * 0.65) + z,
        ),
        look: new THREE.Vector3(
          THREE.MathUtils.lerp(camFocusX, charPos.x, eased),
          THREE.MathUtils.lerp(1.06, 1.28, eased),
          charPos.z * 0.8,
        ),
        fov: THREE.MathUtils.lerp(37, 30, eased),
      };
    }
    case 'pan-left': {
      const angle = THREE.MathUtils.lerp(0.52, -0.48, sceneProgress);
      const rad = 5.4 * distScale;
      return {
        pos: new THREE.Vector3(
          camFocusX + Math.sin(angle) * rad,
          clampHeight(2.1 + Math.sin(sceneProgress * Math.PI) * 0.16),
          camFocusZ + Math.cos(angle) * rad,
        ),
        look: new THREE.Vector3(charPos.x * 0.78 + zoneAnchor.x * 0.22, 1.08, zoneAnchor.z),
        fov: 35,
      };
    }
    case 'pan-right': {
      const angle = THREE.MathUtils.lerp(-0.48, 0.52, sceneProgress);
      const rad = 5.4 * distScale;
      return {
        pos: new THREE.Vector3(
          camFocusX + Math.sin(angle) * rad,
          clampHeight(2.1 + Math.sin(sceneProgress * Math.PI) * 0.16),
          camFocusZ + Math.cos(angle) * rad,
        ),
        look: new THREE.Vector3(charPos.x * 0.78 + zoneAnchor.x * 0.22, 1.08, zoneAnchor.z),
        fov: 35,
      };
    }
    case 'wide':
    default: {
      const sweepX = THREE.MathUtils.lerp(-0.48, 0.58, sceneProgress);
      return {
        pos: new THREE.Vector3(
          camFocusX + sweepX,
          clampHeight(2.58 + floatY),
          camFocusZ + 6.95 * distScale,
        ),
        look: new THREE.Vector3(camFocusX, 1.06, zoneAnchor.z - 0.15),
        fov: 38,
      };
    }
  }
}

export interface StageEngineOptions {
  container?: HTMLElement;
  canvas?: HTMLCanvasElement;
  width: number;
  height: number;
  interactive: boolean;
  preserveDrawingBuffer?: boolean;
  onHoverObject?: (obj: InteractiveWorldObject | null) => void;
  onInteractObject?: (obj: InteractiveWorldObject) => void;
  onTownHover?: (target: TownRaycastTarget | null) => void;
  onTownInteract?: (target: TownRaycastTarget) => void;
  onTownLocationChange?: (buildingId: string | null) => void;
}

const _groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
const _groundHit = new THREE.Vector3();

export class ThreeStageEngine {
  readonly renderer: THREE.WebGLRenderer;
  readonly scene: THREE.Scene;
  readonly camera: THREE.PerspectiveCamera;
  readonly isSoftwareGl: boolean;

  private envTexture: THREE.Texture;
  private characterRig: CharacterRig3D | null = null;
  private characterSig = '';
  private world: WorldBuildResult | null = null;
  private worldSig = '';

  private stageMode: 'video' | 'explore' = 'video';
  private townStage: TownWorldBuild | null = null;
  private enteredBuildingId: string | null = null;
  private explorePos = new THREE.Vector3(2.4, 0, 5.2);
  private exploreYaw = 0;
  private exploreMoveInput = { forward: 0, right: 0 };
  private exploreWalkPoint: THREE.Vector3 | null = null;
  private exploreActionGoal: {
    target: TownRaycastTarget;
    standPoint: THREE.Vector3;
    actionTimer: number;
  } | null = null;

  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2();
  private hoveredId: string | null = null;
  private lastSceneId = '';
  private camLookAt = new THREE.Vector3(0, 1.0, 0);
  private hasInitializedCam = false;

  private interactiveGoal: {
    objId: string;
    standPoint: THREE.Vector3;
    lookTarget: THREE.Vector3;
    poseMode: CharacterPoseMode;
    arrived: boolean;
    triggered: boolean;
    stayTimer: number;
  } | null = null;
  private charPos = new THREE.Vector3(-2.0, 0, 0.75);
  private charYaw = 0.6;
  private hasInitializedCharPos = false;

  private onHoverObject?: (obj: InteractiveWorldObject | null) => void;
  private onInteractObject?: (obj: InteractiveWorldObject) => void;
  private onTownHover?: (target: TownRaycastTarget | null) => void;
  private onTownInteract?: (target: TownRaycastTarget) => void;
  private onTownLocationChange?: (buildingId: string | null) => void;
  private lastRaycastMs = 0;
  private disposed = false;

  constructor(options: StageEngineOptions) {
    this.isSoftwareGl = detectSoftwareWebGL();
    this.onHoverObject = options.onHoverObject;
    this.onInteractObject = options.onInteractObject;
    this.onTownHover = options.onTownHover;
    this.onTownInteract = options.onTownInteract;
    this.onTownLocationChange = options.onTownLocationChange;

    this.renderer = new THREE.WebGLRenderer({
      canvas: options.canvas,
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: Boolean(options.preserveDrawingBuffer),
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.setPixelRatio(
      options.preserveDrawingBuffer
        ? 1
        : this.isSoftwareGl
          ? 1
          : Math.min(window.devicePixelRatio || 1, 2),
    );
    this.renderer.setSize(options.width, options.height, false);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    if (options.container) {
      this.renderer.domElement.style.width = '100%';
      this.renderer.domElement.style.height = '100%';
      this.renderer.domElement.style.display = 'block';
      options.container.appendChild(this.renderer.domElement);
    }

    this.scene = new THREE.Scene();
    this.envTexture = createStudioEnvironment(this.renderer, this.scene);

    this.camera = new THREE.PerspectiveCamera(
      42,
      Math.max(0.1, options.width / Math.max(1, options.height)),
      0.1,
      200,
    );
    this.camera.position.set(0.4, 2.9, 7.2);
    this.camera.lookAt(0, 1.0, 0);

    this.raycaster.layers.set(1);

    if (options.interactive) {
      this.renderer.domElement.addEventListener('pointermove', this.handlePointerMove);
      this.renderer.domElement.addEventListener('click', this.handlePointerClick);
    }
  }

  private ensureTownStage() {
    if (!this.townStage) {
      const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
      this.townStage = createTownDistrictStage(this.scene, maxAniso, this.isSoftwareGl);
    }
    return this.townStage;
  }

  setStageMode(mode: 'video' | 'explore') {
    if (this.stageMode === mode) return;
    this.stageMode = mode;
    this.hasInitializedCam = false;
    this.exploreWalkPoint = null;
    this.exploreActionGoal = null;

    if (mode === 'explore') {
      const town = this.ensureTownStage();
      if (this.world) this.world.worldGroup.visible = false;
      town.root.visible = true;
      town.buildInterior(this.enteredBuildingId);
      if (this.characterRig) {
        this.characterRig.root.position.copy(this.explorePos);
        this.characterRig.root.rotation.y = this.exploreYaw;
      }
      this.onTownHover?.(null);
    } else {
      if (this.townStage) this.townStage.root.visible = false;
      if (this.world) this.world.worldGroup.visible = true;
      this.renderer.domElement.style.cursor = 'pointer';
      this.onTownHover?.(null);
    }
  }

  getStageMode(): 'video' | 'explore' {
    return this.stageMode;
  }

  enterBuilding(buildingId: string | null) {
    const town = this.ensureTownStage();
    const prevId = this.enteredBuildingId;
    this.enteredBuildingId = buildingId;
    this.exploreWalkPoint = null;
    this.exploreActionGoal = null;
    town.buildInterior(buildingId);

    if (buildingId) {
      const spec = TOWN_BUILDINGS.find((b) => b.id === buildingId);
      const d = Math.max(7.2, (spec?.depth ?? 5.5) + 2.0);
      this.explorePos.set(0, 0, d / 2 - 1.65);
      this.exploreYaw = Math.PI; // face into the room
      playWorldInteractionSound('house');
    } else if (prevId) {
      const spec = TOWN_BUILDINGS.find((b) => b.id === prevId);
      if (spec) {
        const frontZ = spec.depth / 2 + 1.85;
        const out = new THREE.Vector3(0, 0, frontZ).applyAxisAngle(
          new THREE.Vector3(0, 1, 0),
          spec.facingYaw,
        );
        this.explorePos.set(spec.worldX + out.x, 0, spec.worldZ + out.z);
        this.exploreYaw = spec.facingYaw;
      } else {
        this.explorePos.set(2.4, 0, 5.2);
      }
      playWorldInteractionSound('house');
    }

    this.hasInitializedCam = false;
    this.onTownLocationChange?.(buildingId);
  }

  teleportToBuilding(buildingId: string, enterInside: boolean) {
    if (this.stageMode !== 'explore') {
      this.setStageMode('explore');
    }
    const spec = TOWN_BUILDINGS.find((b) => b.id === buildingId);
    if (!spec) return;

    if (enterInside) {
      this.enterBuilding(buildingId);
    } else {
      this.enteredBuildingId = null;
      const town = this.ensureTownStage();
      town.buildInterior(null);
      const frontZ = spec.depth / 2 + 1.95;
      const out = new THREE.Vector3(0, 0, frontZ).applyAxisAngle(
        new THREE.Vector3(0, 1, 0),
        spec.facingYaw,
      );
      this.explorePos.set(spec.worldX + out.x, 0, spec.worldZ + out.z);
      this.exploreYaw = spec.facingYaw + Math.PI;
      this.exploreWalkPoint = null;
      this.exploreActionGoal = null;
      this.hasInitializedCam = false;
      this.onTownLocationChange?.(null);
    }
  }

  setExploreMoveInput(forward: number, right: number) {
    this.exploreMoveInput.forward = forward;
    this.exploreMoveInput.right = right;
  }

  getPlayerTownState() {
    return {
      x: this.explorePos.x,
      z: this.explorePos.z,
      enteredBuildingId: this.enteredBuildingId,
    };
  }

  private updatePointerNdc(ev: PointerEvent | MouseEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    this.pointerNdc.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
  }

  private pickTownTarget(): { target: TownRaycastTarget; liveStandPoint: THREE.Vector3 } | null {
    if (!this.townStage || this.townStage.colliders.length === 0) return null;
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.townStage.colliders, false);
    if (hits.length === 0) return null;
    const hitMesh = hits[0].object as THREE.Mesh;
    const targetId = hitMesh.userData?.townTargetId as string | undefined;
    if (!targetId) return null;
    const target = this.townStage.targetMap.get(targetId);
    if (!target) return null;

    let liveStandPoint = target.standPoint.clone();
    if (target.kind === 'talk_resident' && hitMesh.parent) {
      const rp = hitMesh.parent.position;
      const dx = this.explorePos.x - rp.x;
      const dz = this.explorePos.z - rp.z;
      const dist = Math.max(0.01, Math.hypot(dx, dz));
      liveStandPoint = new THREE.Vector3(rp.x + (dx / dist) * 1.3, 0, rp.z + (dz / dist) * 1.3);
    }
    return { target, liveStandPoint };
  }

  private pickInteractiveObject(): InteractiveWorldObject | null {
    if (!this.world || this.world.colliders.length === 0) return null;
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    const hits = this.raycaster.intersectObjects(this.world.colliders, false);
    if (hits.length === 0) return null;
    const id = hits[0].object.userData?.interactiveId as string | undefined;
    if (!id) return null;
    return this.world.interactiveObjects.find((o) => o.id === id) ?? null;
  }

  private handlePointerMove = (ev: PointerEvent) => {
    const now = performance.now();
    if (now - this.lastRaycastMs < 45) return;
    this.lastRaycastMs = now;
    this.updatePointerNdc(ev);

    if (this.stageMode === 'explore') {
      const hit = this.pickTownTarget();
      this.renderer.domElement.style.cursor = hit ? 'pointer' : 'crosshair';
      this.onTownHover?.(hit?.target ?? null);
      return;
    }

    this.onHoverObject?.(null);
  };

  private handlePointerClick = (ev: MouseEvent) => {
    if (this.stageMode !== 'explore') return;
    ev.stopPropagation();
    this.updatePointerNdc(ev);

    const picked = this.pickTownTarget();
    if (picked) {
      this.exploreWalkPoint = null;
      this.exploreActionGoal = {
        target: picked.target,
        standPoint: picked.liveStandPoint,
        actionTimer: 0,
      };
      return;
    }

    // Click empty ground/street to walk there Stardew-style!
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);
    if (this.raycaster.ray.intersectPlane(_groundPlane, _groundHit)) {
      this.exploreActionGoal = null;
      this.exploreWalkPoint = new THREE.Vector3(_groundHit.x, 0, _groundHit.z);
    }
  };

  triggerObjectInteraction(objectIdOrSlot: string, zoneIndex?: number): InteractiveWorldObject | null {
    if (!this.world) return null;
    const obj =
      this.world.interactiveObjects.find(
        (o) =>
          o.id === objectIdOrSlot ||
          (o.slot === objectIdOrSlot && (zoneIndex === undefined || o.zoneIndex === zoneIndex)),
      ) ?? null;
    if (!obj) return null;

    this.interactiveGoal = {
      objId: obj.id,
      standPoint: obj.standPoint.clone(),
      lookTarget: obj.lookTarget.clone(),
      poseMode: obj.poseMode,
      arrived: false,
      triggered: false,
      stayTimer: 2.8,
    };
    obj.pulseTimer = 2.6;
    this.onInteractObject?.(obj);
    return obj;
  }

  getInteractiveObjectsForZone(zoneIndex: number): InteractiveWorldObject[] {
    if (!this.world) return [];
    const zoneObjs = this.world.interactiveObjects.filter((o) => o.zoneIndex === zoneIndex);
    return zoneObjs.length > 0 ? zoneObjs : this.world.interactiveObjects.slice(0, 5);
  }

  getZoneIndexForScene(sceneIndex: number): number {
    if (!this.world) return 0;
    return getZoneIndex(this.world, sceneIndex);
  }

  getZoneCount(): number {
    return this.world?.zones.length ?? 1;
  }

  resetCameraToScenePreset() {
    this.hasInitializedCam = false;
  }

  resize(width: number, height: number) {
    if (this.disposed || width <= 0 || height <= 0) return;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  syncAssets(
    character: CharacterPreset,
    stylePresetId: StylePresetId,
    scenes: SceneItem[],
    activeScene?: SceneItem,
  ) {
    const nextCharSig = JSON.stringify({
      id: character.id,
      species: character.species,
      outfit: character.outfit ?? 'casual_knit',
      skinColor: character.skinColor,
      hairColor: character.hairColor,
      primaryColor: character.primaryColor,
      secondaryColor: character.secondaryColor,
      accentColor: character.accentColor,
      accessory: character.accessory,
      stylePresetId,
    });

    if (nextCharSig !== this.characterSig) {
      this.characterSig = nextCharSig;
      if (this.characterRig) {
        this.scene.remove(this.characterRig.root);
        this.characterRig.dispose();
      }
      this.characterRig = createCharacterRig3D(
        character,
        stylePresetId,
        this.stageMode === 'explore' ? 'none' : activeScene?.propLabel ?? 'none',
      );
      this.characterRig.root.position.copy(
        this.stageMode === 'explore' ? this.explorePos : this.charPos,
      );
      this.scene.add(this.characterRig.root);
    }

    if (this.characterRig) {
      const effectiveProp = this.stageMode === 'explore' ? 'none' : activeScene?.propLabel || 'none';
      setCharacterHandProp3D(this.characterRig, effectiveProp);
    }

    const nextWorldSig = getWorldTopologySignature(scenes, stylePresetId);
    if (nextWorldSig !== this.worldSig) {
      this.worldSig = nextWorldSig;
      if (this.world) {
        this.world.dispose();
      }
      const maxAniso = this.renderer.capabilities.getMaxAnisotropy();
      this.world = buildContinuousWorld3D(
        this.scene,
        scenes,
        stylePresetId,
        maxAniso,
        this.isSoftwareGl,
      );
      this.world.worldGroup.visible = this.stageMode === 'video';
      this.hasInitializedCharPos = false;
      if (!this.isSoftwareGl) {
        this.renderer.compile(this.scene, this.camera);
      }
    }
  }

  stepAndRender(params: {
    scenes: SceneItem[];
    activeSceneIndex: number;
    sceneElapsedSec: number;
    globalTimeSec: number;
    deltaSec: number;
    isPlaying: boolean;
    mouthOpen: number;
    isPortrait: boolean;
    activeSpeakerRole?: DialogueSpeakerRole | null;
  }) {
    if (this.disposed) return;
    const {
      scenes,
      activeSceneIndex,
      sceneElapsedSec,
      globalTimeSec,
      deltaSec,
      isPlaying,
      mouthOpen,
      isPortrait,
      activeSpeakerRole = null,
    } = params;
    const dt = Math.min(0.1, Math.max(0.001, deltaSec));

    // =========================================================================
    // STARDEW-STYLE 3D TOWN EXPLORE MODE (15 ENTERABLE BUILDINGS + 50 CITIZENS)
    // =========================================================================
    if (this.stageMode === 'explore' && this.characterRig) {
      const town = this.ensureTownStage();
      if (this.world) this.world.worldGroup.visible = false;
      town.root.visible = true;

      const isIndoors = this.enteredBuildingId !== null;
      this.scene.background = new THREE.Color(isIndoors ? '#1B1817' : '#87CEFA');
      this.scene.fog = null;

      const moveForward = this.exploreMoveInput.forward;
      const moveRight = this.exploreMoveInput.right;
      const hasWasd = Math.abs(moveForward) > 0.05 || Math.abs(moveRight) > 0.05;

      let pose: CharacterPoseMode = 'idle';
      let targetYaw = this.exploreYaw;

      if (hasWasd) {
        this.exploreWalkPoint = null;
        this.exploreActionGoal = null;
        const len = Math.max(1, Math.hypot(moveRight, moveForward));
        const vx = (moveRight / len) * 5.2;
        const vz = (-moveForward / len) * 5.2;
        this.explorePos.x += vx * dt;
        this.explorePos.z += vz * dt;
        targetYaw = Math.atan2(vx, vz);
        pose = 'walk';
      } else if (this.exploreActionGoal) {
        const g = this.exploreActionGoal;
        const dx = g.standPoint.x - this.explorePos.x;
        const dz = g.standPoint.z - this.explorePos.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.35) {
          const step = Math.min(dist, dt * 5.4);
          this.explorePos.x += (dx / dist) * step;
          this.explorePos.z += (dz / dist) * step;
          targetYaw = Math.atan2(dx, dz);
          pose = 'walk';
        } else {
          this.exploreActionGoal = null;
          if (g.target.kind === 'enter_building') {
            this.enterBuilding(g.target.buildingId);
          } else if (g.target.kind === 'exit_building') {
            this.enterBuilding(null);
          } else {
            playWorldInteractionSound('workstation');
            this.onTownInteract?.(g.target);
          }
        }
      } else if (this.exploreWalkPoint) {
        const dx = this.exploreWalkPoint.x - this.explorePos.x;
        const dz = this.exploreWalkPoint.z - this.explorePos.z;
        const dist = Math.hypot(dx, dz);
        if (dist > 0.25) {
          const step = Math.min(dist, dt * 5.2);
          this.explorePos.x += (dx / dist) * step;
          this.explorePos.z += (dz / dist) * step;
          targetYaw = Math.atan2(dx, dz);
          pose = 'walk';
        } else {
          this.exploreWalkPoint = null;
        }
      }

      // Clamp to playable district or interior room boundaries
      if (isIndoors) {
        const spec = TOWN_BUILDINGS.find((b) => b.id === this.enteredBuildingId);
        const halfW = Math.max(8.4, (spec?.width ?? 7) + 2.2) / 2 - 0.65;
        const halfD = Math.max(7.2, (spec?.depth ?? 5.5) + 2.0) / 2 - 0.65;
        this.explorePos.x = THREE.MathUtils.clamp(this.explorePos.x, -halfW, halfW);
        this.explorePos.z = THREE.MathUtils.clamp(this.explorePos.z, -halfD, halfD);
      } else {
        this.explorePos.x = THREE.MathUtils.clamp(this.explorePos.x, -38, 44);
        this.explorePos.z = THREE.MathUtils.clamp(this.explorePos.z, -22, 22);
      }

      let diff = targetYaw - this.exploreYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.exploreYaw += diff * (1 - Math.exp(-12 * dt));

      this.characterRig.root.position.set(this.explorePos.x, 0, this.explorePos.z);
      this.characterRig.root.rotation.y = this.exploreYaw;
      animateCharacterRig3D(this.characterRig, pose, 'happy', globalTimeSec, 0, dt);

      town.update(globalTimeSec, dt, this.explorePos);

      // Stardew-style elevated 3/4 isometric-friendly follow camera
      if (isIndoors) {
        _targetPos.set(this.explorePos.x * 0.38, 4.7, this.explorePos.z * 0.25 + 7.2);
        _targetLook.set(this.explorePos.x * 0.45, 0.9, this.explorePos.z * 0.35 - 0.4);
      } else {
        _targetPos.set(this.explorePos.x, 7.6, this.explorePos.z + 9.4);
        _targetLook.set(this.explorePos.x, 0.95, this.explorePos.z - 0.4);
      }

      if (!this.hasInitializedCam) {
        this.camera.position.copy(_targetPos);
        this.camLookAt.copy(_targetLook);
        this.camera.fov = isIndoors ? 42 : 40;
        this.camera.updateProjectionMatrix();
        this.hasInitializedCam = true;
      } else {
        this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _targetPos.x, 7.5, dt);
        this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _targetPos.y, 7.5, dt);
        this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _targetPos.z, 7.5, dt);
        this.camLookAt.x = THREE.MathUtils.damp(this.camLookAt.x, _targetLook.x, 8.5, dt);
        this.camLookAt.y = THREE.MathUtils.damp(this.camLookAt.y, _targetLook.y, 8.5, dt);
        this.camLookAt.z = THREE.MathUtils.damp(this.camLookAt.z, _targetLook.z, 8.5, dt);
      }
      this.camera.lookAt(this.camLookAt);
      this.renderer.render(this.scene, this.camera);
      return;
    }

    if (this.townStage) this.townStage.root.visible = false;
    if (this.world) this.world.worldGroup.visible = true;

    const activeScene = scenes[activeSceneIndex];

    if (!activeScene || !this.characterRig || !this.world) {
      this.scene.background = new THREE.Color('#090B10');
      this.renderer.render(this.scene, this.camera);
      return;
    }

    const justSwitchedScene = activeScene.id !== this.lastSceneId;
    if (justSwitchedScene) {
      this.lastSceneId = activeScene.id;
      this.interactiveGoal = null;
    }

    const duration = Math.max(0.5, activeScene.durationSec);
    const sceneProgress = Math.min(1, Math.max(0, sceneElapsedSec / duration));
    const sceneZoneIndex = getZoneIndex(this.world, activeSceneIndex);
    const zoneAnchor = getZoneAnchor(sceneZoneIndex);

    let poseMode: CharacterPoseMode = activeScene.action;
    let targetYaw = this.charYaw;

    // 0) Blank Transition Cut: hold cleanly and pre-position character at next non-blank location entrance
    if (activeScene.sceneTransition === 'blank') {
      const nextIdx = scenes.findIndex(
        (s, idx) => idx > activeSceneIndex && s.sceneTransition !== 'blank',
      );
      const targetZoneIdx =
        nextIdx >= 0 ? getZoneIndex(this.world, nextIdx) : sceneZoneIndex;
      const targetAnchor = getZoneAnchor(targetZoneIdx);
      this.charPos.set(targetAnchor.x - 1.8, 0, targetAnchor.z + 0.72);
      this.hasInitializedCharPos = true;
      poseMode = 'idle';
      targetYaw = 0.25;
    } else if (this.interactiveGoal) {
      // 1) Direct Click-to-Interact Goal anywhere in the persistent world
      const goal = this.interactiveGoal;
      const obj = this.world.interactiveObjects.find((o) => o.id === goal.objId);
      if (!obj) {
        this.interactiveGoal = null;
      } else {
        const dx = goal.standPoint.x - this.charPos.x;
        const dz = goal.standPoint.z - this.charPos.z;
        const dist = Math.hypot(dx, dz);

        if (dist > 0.16 && !goal.arrived) {
          const step = Math.min(dist, dt * 4.2);
          this.charPos.x += (dx / dist) * step;
          this.charPos.z += (dz / dist) * step;
          targetYaw = Math.atan2(dx, dz);
          poseMode = 'walk';
        } else {
          goal.arrived = true;
          this.charPos.x = THREE.MathUtils.damp(this.charPos.x, goal.standPoint.x, 12, dt);
          this.charPos.z = THREE.MathUtils.damp(this.charPos.z, goal.standPoint.z, 12, dt);
          const lx = goal.lookTarget.x - this.charPos.x;
          const lz = goal.lookTarget.z - this.charPos.z;
          targetYaw = goal.poseMode === 'interact_sit' ? 0 : Math.atan2(lx, lz);
          poseMode = goal.poseMode;

          if (!goal.triggered) {
            goal.triggered = true;
            obj.isActive = !obj.isActive;
            obj.pulseTimer = 2.6;
            playWorldInteractionSound(obj.slot);
          }
          goal.stayTimer -= dt;
          if (goal.stayTimer <= 0 && isPlaying) {
            this.interactiveGoal = null;
          }
        }
      }
    } else {
      // 2) Cinematic Shot Staging: stage directly on dramatic mark unless this shot is explicitly a walking shot
      const startAnchor = getSceneStartAnchor(scenes, this.world, activeSceneIndex);
      const endAnchor = getSceneEndAnchor(scenes, this.world, activeSceneIndex);
      const isWalkingShot =
        activeScene.action === 'walk' ||
        activeScene.action === 'run' ||
        (activeScene.startX !== undefined &&
          activeScene.endX !== undefined &&
          Math.abs(activeScene.startX - activeScene.endX) > 0.14 &&
          startAnchor.zoneIndex === endAnchor.zoneIndex);

      if (!isWalkingShot) {
        // Direct Film Cut Staging: character starts already framed at their scene spot
        this.charPos.set(endAnchor.x, 0, endAnchor.z);
        this.hasInitializedCharPos = true;
      } else {
        const walkStartX =
          startAnchor.zoneIndex === endAnchor.zoneIndex
            ? startAnchor.x
            : zoneAnchor.x + ((activeScene.startX ?? 0.28) - 0.5) * 4.2;
        const walkStartZ =
          startAnchor.zoneIndex === endAnchor.zoneIndex ? startAnchor.z : zoneAnchor.z + 0.65;
        const journeyDx = endAnchor.x - walkStartX;
        const journeyDz = endAnchor.z - walkStartZ;
        const journeyDist = Math.hypot(journeyDx, journeyDz);

        if (journeyDist < 0.22) {
          this.charPos.set(endAnchor.x, 0, endAnchor.z);
        } else {
          const easedT = sceneProgress * sceneProgress * (3 - 2 * sceneProgress);
          const desiredX = THREE.MathUtils.lerp(walkStartX, endAnchor.x, easedT);
          const desiredZ = THREE.MathUtils.lerp(walkStartZ, endAnchor.z, easedT);
          if (!this.hasInitializedCharPos || justSwitchedScene) {
            this.charPos.set(desiredX, 0, desiredZ);
            this.hasInitializedCharPos = true;
          } else {
            this.charPos.x = THREE.MathUtils.damp(this.charPos.x, desiredX, 14, dt);
            this.charPos.z = THREE.MathUtils.damp(this.charPos.z, desiredZ, 14, dt);
          }
          if (sceneProgress < 0.92) {
            poseMode = activeScene.action === 'run' ? 'run' : 'walk';
            targetYaw = Math.atan2(journeyDx, journeyDz);
          }
        }
      }

      const arrivedAtEnd = !isWalkingShot || sceneProgress >= 0.88;
      if (arrivedAtEnd) {
        const isActivityPose =
          activeScene.action === 'talk' ||
          activeScene.action === 'wave' ||
          activeScene.action === 'jump' ||
          activeScene.action === 'run' ||
          activeScene.action === 'angry_yell' ||
          activeScene.action === 'fight' ||
          activeScene.action === 'argue' ||
          activeScene.action === 'laugh' ||
          activeScene.action === 'cry_sad' ||
          activeScene.action === 'work_repair' ||
          activeScene.action === 'cook_stir' ||
          activeScene.action === 'sit' ||
          activeScene.action === 'read_letter' ||
          activeScene.action === 'use_phone' ||
          activeScene.action === 'sip_tea' ||
          activeScene.action === 'read_map';

        if (endAnchor.targetObj) {
          endAnchor.targetObj.isActive = true;
          endAnchor.targetObj.pulseTimer = 0.5;
          if (endAnchor.targetObj.poseMode === 'interact_sit') {
            targetYaw = 0;
            poseMode = isActivityPose ? activeScene.action : 'interact_sit';
          } else if (endAnchor.targetObj.slot === 'house') {
            targetYaw = 0.15;
            poseMode = isActivityPose ? activeScene.action : 'wave';
          } else {
            const lx = endAnchor.targetObj.lookTarget.x - endAnchor.x;
            const lz = endAnchor.targetObj.lookTarget.z - endAnchor.z;
            targetYaw = Math.atan2(lx, lz);
            poseMode = isActivityPose ? activeScene.action : endAnchor.targetObj.poseMode;
          }
        } else {
          if (activeScene.facing === 'left') targetYaw = -Math.PI * 0.35;
          else if (activeScene.facing === 'right') targetYaw = Math.PI * 0.35;
          else targetYaw = 0;
        }
        if (justSwitchedScene && !isWalkingShot) {
          this.charYaw = targetYaw;
        }
      }
    }

    // Shortest-angle yaw damping
    let angleDiff = targetYaw - this.charYaw;
    while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
    while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
    this.charYaw += angleDiff * (1 - Math.exp(-10 * dt));

    this.characterRig.root.position.set(this.charPos.x, 0, this.charPos.z);
    this.characterRig.root.rotation.y = this.charYaw;

    // Mute hero's mouth when NPC or Narrator has the speaking turn; listen naturally!
    const effectiveHeroMouth =
      activeSpeakerRole === 'npc' || activeSpeakerRole === 'narrator' ? 0.02 : mouthOpen;
    const effectiveHeroPose: CharacterPoseMode =
      (activeSpeakerRole === 'npc' || activeSpeakerRole === 'narrator') && poseMode === 'talk'
        ? 'idle'
        : poseMode;

    animateCharacterRig3D(
      this.characterRig,
      effectiveHeroPose,
      activeScene.expression,
      globalTimeSec,
      effectiveHeroMouth,
      dt,
    );

    _focusPos.copy(this.charPos);
    const maxZone = Math.max(0, this.world.zones.length - 1);
    const currentZoneIdx = Math.max(0, Math.min(maxZone, Math.round(this.charPos.x / 13.5)));
    this.world.update(
      globalTimeSec,
      dt,
      this.hoveredId,
      _focusPos,
      currentZoneIdx,
      activeSpeakerRole,
      mouthOpen,
    );

    // Find active NPC in current zone for two-shot & speaker-reactive framing
    const zoneNpcEntry = this.world.zoneNpcs.find((z) => z.zoneIndex === sceneZoneIndex) ?? null;
    const activeEnvType =
      this.world.zones[sceneZoneIndex]?.spec.envType ??
      activeScene.customBackdrop?.environmentType;

    // Locked Cinematic Storytelling Camera (non-draggable by user)
    const hasInsertDetail = inferInsertKindFromScene(activeScene) !== 'none';
    const camTarget = computeCameraPreset({
      cameraMotion: activeScene.camera,
      sceneProgress,
      charPos: this.charPos,
      charYaw: this.charYaw,
      zoneAnchor,
      isPortrait,
      action: activeScene.action,
      envType: activeEnvType,
      npcPos: zoneNpcEntry ? zoneNpcEntry.anchorPos : null,
      activeSpeakerRole,
      hasInsertDetail,
    });
    _targetPos.copy(camTarget.pos);
    _targetLook.copy(camTarget.look);

    // Cut camera cleanly on scene transitions & dialogue reverse angles for movie editing feel
    const snapCam = !this.hasInitializedCam || justSwitchedScene;

    if (!snapCam) {
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _targetPos.x, 6.0, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _targetPos.y, 6.0, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _targetPos.z, 6.0, dt);
      this.camLookAt.x = THREE.MathUtils.damp(this.camLookAt.x, _targetLook.x, 6.8, dt);
      this.camLookAt.y = THREE.MathUtils.damp(this.camLookAt.y, _targetLook.y, 6.8, dt);
      this.camLookAt.z = THREE.MathUtils.damp(this.camLookAt.z, _targetLook.z, 6.8, dt);
      if (Math.abs(this.camera.fov - camTarget.fov) > 0.05) {
        this.camera.fov = THREE.MathUtils.damp(this.camera.fov, camTarget.fov, 6.0, dt);
        this.camera.updateProjectionMatrix();
      }
    } else {
      this.camera.position.copy(_targetPos);
      this.camLookAt.copy(_targetLook);
      if (Math.abs(this.camera.fov - camTarget.fov) > 0.05) {
        this.camera.fov = camTarget.fov;
        this.camera.updateProjectionMatrix();
      }
      this.hasInitializedCam = true;
    }
    this.camera.lookAt(this.camLookAt);

    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    if (this.disposed) return;
    this.disposed = true;
    this.renderer.domElement.removeEventListener('pointermove', this.handlePointerMove);
    this.renderer.domElement.removeEventListener('click', this.handlePointerClick);

    if (this.characterRig) {
      this.characterRig.dispose();
      this.characterRig = null;
    }
    if (this.world) {
      this.world.dispose();
      this.world = null;
    }
    if (this.townStage) {
      this.townStage.dispose();
      this.townStage = null;
    }
    this.envTexture.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
