import * as THREE from 'three';
import { BACKDROP_ASSETS } from '../data/presets';
import type {
  BackdropId,
  DialogueSpeakerRole,
  EnvironmentType,
  SceneItem,
  StylePresetId,
  TimeOfDay,
  WeatherEffect,
  WorldObjectSlot,
} from '../types';
import type { CharacterPoseMode } from './character3D';
import {
  createFoliageTexture,
  createGroundTexture,
  createHandPropTexture,
  createPlasterTexture,
  createWoodTexture,
} from './materials';
import {
  createSensoryFx3D,
  createStoryProp3D,
  createZoneNpc3D,
  resolveSceneNarrativeExtras,
  type SensoryFxSystem,
  type ZoneNpcInstance,
} from './npcAndEffects3D';

export const ZONE_SPACING_X = 13.5;

export function getZoneAnchor(zoneIndex: number): THREE.Vector3 {
  return new THREE.Vector3(
    zoneIndex * ZONE_SPACING_X,
    0,
    Math.sin(zoneIndex * 1.15) * 1.6,
  );
}

export interface InteractiveWorldObject {
  zoneIndex: number;
  slot: Exclude<WorldObjectSlot, 'auto' | 'none'>;
  id: string;
  label: string;
  labelId: string;
  poseMode: CharacterPoseMode;
  group: THREE.Group;
  collider: THREE.Mesh;
  standPoint: THREE.Vector3;
  lookTarget: THREE.Vector3;
  isActive: boolean;
  pulseTimer: number;
  highlightRing: THREE.Mesh;
  spinPart?: THREE.Object3D;
  lidPart?: THREE.Object3D;
  swingPart?: THREE.Object3D;
  doorPart?: THREE.Object3D;
  glowLight?: THREE.PointLight;
  emissiveMesh?: THREE.Mesh;
  sparkleGroup?: THREE.Group;
}

export interface WorldSpecResolved {
  envType: EnvironmentType;
  timeOfDay: TimeOfDay;
  skyTop: string;
  skyBottom: string;
  groundColor: string;
  accentColor: string;
  weatherEffect: WeatherEffect;
  locationName: string;
}

export function resolveWorldSpec(scene: SceneItem): WorldSpecResolved {
  if (scene.customBackdrop) {
    return {
      envType: scene.customBackdrop.environmentType,
      timeOfDay: scene.customBackdrop.timeOfDay,
      skyTop: scene.customBackdrop.skyTop,
      skyBottom: scene.customBackdrop.skyBottom,
      groundColor: scene.customBackdrop.groundColor,
      accentColor: scene.customBackdrop.accentColor,
      weatherEffect: scene.customBackdrop.weatherEffect,
      locationName: scene.customBackdrop.locationName,
    };
  }

  const meta = BACKDROP_ASSETS[scene.backdropId] ?? BACKDROP_ASSETS.folk_village;
  const envMap: Record<BackdropId, EnvironmentType> = {
    custom_scene: 'park',
    folk_village: 'village',
    cyber_lab: 'lab',
    cosmic_space: 'space',
    forest_camp: 'forest',
    sunny_park: 'park',
    city_rooftop: 'city',
  };
  const envType = envMap[scene.backdropId] ?? 'village';
  const timeOfDay: TimeOfDay =
    envType === 'space' || envType === 'forest'
      ? 'night'
      : envType === 'city'
        ? 'sunset'
        : 'noon';

  return {
    envType,
    timeOfDay,
    skyTop: meta.skyTop,
    skyBottom: meta.skyBottom,
    groundColor: meta.groundColor,
    accentColor: '#F59E0B',
    weatherEffect: envType === 'forest' ? 'fireflies' : envType === 'space' ? 'stars' : 'none',
    locationName: meta.labelEn,
  };
}

export interface ZoneSummary {
  zoneIndex: number;
  locationKey: string;
  anchor: THREE.Vector3;
  spec: WorldSpecResolved;
}

export interface ZoneNpcEntry {
  zoneIndex: number;
  npc: ZoneNpcInstance;
  anchorPos: THREE.Vector3;
}

export interface WorldBuildResult {
  worldGroup: THREE.Group;
  zones: ZoneSummary[];
  sceneToZoneIndex: number[];
  interactiveObjects: InteractiveWorldObject[];
  colliders: THREE.Mesh[];
  zoneNpcs: ZoneNpcEntry[];
  keyLight: THREE.DirectionalLight;
  hemiLight: THREE.HemisphereLight;
  rimLight: THREE.DirectionalLight;
  update: (
    timeSec: number,
    deltaSec: number,
    hoveredId: string | null,
    focusWorldPos: THREE.Vector3,
    activeZoneIndex: number,
    activeSpeakerRole?: DialogueSpeakerRole | null,
    mouthLevel?: number,
  ) => void;
  dispose: () => void;
}

function createSkyDome(skyTop: string, skyBottom: string): {
  mesh: THREE.Mesh;
  material: THREE.ShaderMaterial;
  geometry: THREE.BufferGeometry;
} {
  const geometry = new THREE.SphereGeometry(120, 24, 16);
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    uniforms: {
      topColor: { value: new THREE.Color(skyTop) },
      bottomColor: { value: new THREE.Color(skyBottom) },
    },
    vertexShader: `
      varying vec3 vWorldPosition;
      void main() {
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vWorldPosition = worldPosition.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 bottomColor;
      varying vec3 vWorldPosition;
      void main() {
        float h = normalize(vWorldPosition - cameraPosition).y;
        float t = smoothstep(-0.08, 0.65, h);
        gl_FragColor = vec4(mix(bottomColor, topColor, t), 1.0);
      }
    `,
  });
  const mesh = new THREE.Mesh(geometry, material);
  return { mesh, material, geometry };
}

const _cSkyTop = new THREE.Color();
const _cSkyBot = new THREE.Color();
const _cKey = new THREE.Color();
const _cHemi = new THREE.Color();
const _cAccent = new THREE.Color();

const LOCATION_STOP_WORDS = new Set([
  'di',
  'ke',
  'dari',
  'dalam',
  'depan',
  'belakang',
  'samping',
  'sudut',
  'tengah',
  'pinggir',
  'dekat',
  'tepi',
  'area',
  'bagian',
  'sekitar',
  'atas',
  'bawah',
  'luar',
  'the',
  'at',
  'in',
  'on',
  'of',
  'to',
  'by',
  'near',
  'front',
  'inside',
  'outside',
  'corner',
  'side',
  'center',
  'edge',
  'back',
  'area',
  'a',
  'an',
  'story',
  'scene',
]);

function extractLocationTokens(name: string): string[] {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !LOCATION_STOP_WORDS.has(w));
}

interface ZoneBucket {
  zoneIndex: number;
  locationKey: string;
  tokens: Set<string>;
  envType: EnvironmentType;
  spec: WorldSpecResolved;
  scenes: SceneItem[];
}

function assignScenesToPersistentZones(scenes: SceneItem[]): {
  buckets: ZoneBucket[];
  sceneToZoneIndex: number[];
} {
  const buckets: ZoneBucket[] = [];
  const sceneToZoneIndex: number[] = [];

  for (let i = 0; i < scenes.length; i++) {
    const sc = scenes[i];
    if (sc.sceneTransition === 'blank') {
      // Blank transition cuts don't spawn a new 3D map
      sceneToZoneIndex.push(-1);
      continue;
    }

    const spec = resolveWorldSpec(sc);
    const isPreset = sc.backdropId !== 'custom_scene';
    const presetKey = isPreset ? `preset:${sc.backdropId}` : null;
    const tokens = extractLocationTokens(spec.locationName);

    let matchedIdx = -1;
    if (presetKey) {
      matchedIdx = buckets.findIndex((b) => b.locationKey === presetKey);
    } else {
      matchedIdx = buckets.findIndex((b) => {
        if (b.locationKey.startsWith('preset:')) {
          return b.envType === spec.envType && tokens.length === 0;
        }
        if (b.envType !== spec.envType) return false;
        // Same biome: merge when tokens overlap, when either has no specific name tokens,
        // or when the scene didn't trigger a new-location fade jump.
        if (tokens.length === 0 || b.tokens.size === 0) return true;
        if (tokens.some((t) => b.tokens.has(t))) return true;
        return sc.sceneTransition !== 'fade' && sc.sceneTransition !== 'blank';
      });
    }

    if (matchedIdx >= 0) {
      const target = buckets[matchedIdx];
      target.scenes.push(sc);
      for (const t of tokens) target.tokens.add(t);
      sceneToZoneIndex.push(matchedIdx);
    } else {
      const zi = buckets.length;
      const locationKey =
        presetKey ?? `custom:${spec.envType}:${tokens.slice(0, 2).join('-') || zi}`;
      buckets.push({
        zoneIndex: zi,
        locationKey,
        tokens: new Set(tokens),
        envType: spec.envType,
        spec,
        scenes: [sc],
      });
      sceneToZoneIndex.push(zi);
    }
  }

  // Ensure at least 1 default zone if every scene is blank
  if (buckets.length === 0) {
    const fallbackSpec: WorldSpecResolved = scenes[0]
      ? resolveWorldSpec(scenes[0])
      : {
          envType: 'village',
          timeOfDay: 'noon',
          skyTop: '#6EC6FF',
          skyBottom: '#FDE68A',
          groundColor: '#4D7C0F',
          accentColor: '#F59E0B',
          weatherEffect: 'none',
          locationName: 'Open World',
        };
    buckets.push({
      zoneIndex: 0,
      locationKey: 'preset:folk_village',
      tokens: new Set(),
      envType: fallbackSpec.envType,
      spec: fallbackSpec,
      scenes: [],
    });
  }

  // Resolve -1 (blank cut) indices to the next valid non-blank zone (or previous if at end)
  for (let i = 0; i < sceneToZoneIndex.length; i++) {
    if (sceneToZoneIndex[i] !== -1) continue;
    let resolved = 0;
    let found = false;
    for (let j = i + 1; j < sceneToZoneIndex.length; j++) {
      if (sceneToZoneIndex[j] !== -1) {
        resolved = sceneToZoneIndex[j];
        found = true;
        break;
      }
    }
    if (!found) {
      for (let j = i - 1; j >= 0; j--) {
        if (sceneToZoneIndex[j] !== -1) {
          resolved = sceneToZoneIndex[j];
          break;
        }
      }
    }
    sceneToZoneIndex[i] = resolved;
  }

  return { buckets, sceneToZoneIndex };
}

export function getWorldTopologySignature(
  scenes: SceneItem[],
  stylePresetId: StylePresetId,
): string {
  if (scenes.length === 0) return 'empty';
  return (
    stylePresetId +
    '::' +
    scenes
      .map((sc) => {
        const s = resolveWorldSpec(sc);
        const ex = resolveSceneNarrativeExtras(sc);
        return `${sc.sceneTransition ?? 'continuous'}|${sc.backdropId}|${s.locationName}|${s.envType}|${s.timeOfDay}|${s.groundColor}|${s.accentColor}|${s.weatherEffect}|${ex.npcRole}|${ex.npcLabel}|${ex.sensoryEffect}|${ex.storyPropType}`;
      })
      .join('::')
  );
}

export function buildContinuousWorld3D(
  scene: THREE.Scene,
  scenes: SceneItem[],
  stylePresetId: StylePresetId,
  maxAnisotropy: number,
  isSoftwareGl: boolean,
): WorldBuildResult {
  const worldGroup = new THREE.Group();
  worldGroup.name = 'ContinuousEpisodeWorld';

  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(d: T): T => {
    disposables.push(d);
    return d;
  };
  const zoneNpcs: Array<{ zoneIndex: number; npc: ZoneNpcInstance; anchorPos: THREE.Vector3 }> = [];
  const sensorySystems: SensoryFxSystem[] = [];
  const propSpinParts: THREE.Object3D[] = [];

  const safeScenes = scenes.length > 0 ? scenes : [];
  const { buckets, sceneToZoneIndex } = assignScenesToPersistentZones(safeScenes);
  const zoneSpecs = buckets.map((b) => b.spec);
  const firstSpec: WorldSpecResolved = zoneSpecs[0] ?? {
    envType: 'village',
    timeOfDay: 'noon',
    skyTop: '#6EC6FF',
    skyBottom: '#FDE68A',
    groundColor: '#4D7C0F',
    accentColor: '#F59E0B',
    weatherEffect: 'none',
    locationName: 'Open World',
  };

  const zoneCount = Math.max(1, buckets.length);
  const worldMidX = ((zoneCount - 1) * ZONE_SPACING_X) / 2;
  const worldSpanX = Math.max(90, zoneCount * ZONE_SPACING_X + 75);

  // Horizon-matched fog & dynamic sky dome centered around traveling focus
  const fog = new THREE.FogExp2(firstSpec.skyBottom, 0.015);
  scene.fog = fog;
  scene.background = new THREE.Color(firstSpec.skyBottom);

  const sky = createSkyDome(firstSpec.skyTop, firstSpec.skyBottom);
  track(sky.geometry);
  track(sky.material);
  worldGroup.add(sky.mesh);

  // Traveling 3-Point Lighting Rig (follows active focus so shadows stay crisp across ALL zones!)
  const hemiLight = new THREE.HemisphereLight('#BAE6FD', firstSpec.groundColor, 1.0);
  hemiLight.position.set(worldMidX, 24, 0);
  worldGroup.add(hemiLight);

  const keyLight = new THREE.DirectionalLight('#FFF7ED', 2.0);
  keyLight.position.set(7, 13, 8);
  keyLight.castShadow = !isSoftwareGl;
  if (!isSoftwareGl) {
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.near = 1;
    keyLight.shadow.camera.far = 42;
    const d = 12;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
  }
  worldGroup.add(keyLight);
  worldGroup.add(keyLight.target);

  const rimLight = new THREE.DirectionalLight(firstSpec.accentColor, 0.85);
  rimLight.position.set(-7, 6, -8);
  worldGroup.add(rimLight);
  worldGroup.add(rimLight.target);

  // Vast Continuous Base Landscape (never a boxed room in empty void)
  const baseGroundTex = track(
    createGroundTexture(
      firstSpec.envType,
      firstSpec.groundColor,
      firstSpec.accentColor,
      maxAnisotropy,
    ),
  );
  baseGroundTex.repeat.set(Math.round(worldSpanX / 3), 26);

  const baseGroundMat = track(
    new THREE.MeshStandardMaterial({
      map: baseGroundTex,
      roughness: firstSpec.envType === 'lab' || firstSpec.envType === 'space' ? 0.45 : 0.9,
      metalness: firstSpec.envType === 'lab' || firstSpec.envType === 'space' ? 0.3 : 0.04,
    }),
  );
  const baseGround = new THREE.Mesh(
    track(new THREE.PlaneGeometry(worldSpanX + 60, 140)),
    baseGroundMat,
  );
  baseGround.rotation.x = -Math.PI / 2;
  baseGround.position.set(worldMidX, 0, 0);
  baseGround.receiveShadow = true;
  worldGroup.add(baseGround);

  // Shared materials
  const woodTex = track(createWoodTexture('#7C5338', maxAnisotropy));
  const woodMat = track(
    new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.76, metalness: 0.05 }),
  );
  const stoneMat = track(
    new THREE.MeshStandardMaterial({ color: '#64748B', roughness: 0.86, metalness: 0.08 }),
  );
  const darkMetalMat = track(
    new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.28, metalness: 0.82 }),
  );
  const brassMat = track(
    new THREE.MeshStandardMaterial({ color: '#D97706', roughness: 0.26, metalness: 0.8 }),
  );

  // =========================================================================
  // CONTINUOUS WINDING JOURNEY ROADWAY CONNECTING ZONE 0 -> ZONE 1 -> ... -> ZONE N
  // =========================================================================
  const zones: ZoneSummary[] = [];
  const pathPoints: THREE.Vector3[] = [];
  for (let zi = 0; zi < zoneCount; zi++) {
    const anchor = getZoneAnchor(zi);
    const bucket = buckets[zi];
    const spec = bucket?.spec ?? firstSpec;
    zones.push({
      zoneIndex: zi,
      locationKey: bucket?.locationKey ?? `zone-${zi}`,
      anchor,
      spec,
    });
    if (zi === 0) {
      pathPoints.push(new THREE.Vector3(anchor.x - 4.5, 0.025, anchor.z + 0.6));
    }
    pathPoints.push(new THREE.Vector3(anchor.x, 0.025, anchor.z));
    if (zi === zoneCount - 1) {
      pathPoints.push(new THREE.Vector3(anchor.x + 5.5, 0.025, anchor.z + 0.3));
    }
  }

  const roadCurve = new THREE.CatmullRomCurve3(pathPoints);
  const roadSamples = Math.max(26, zoneCount * 18);
  const roadPts = roadCurve.getSpacedPoints(roadSamples);
  const roadPaverGeo = track(new THREE.CylinderGeometry(0.62, 0.68, 0.055, 14));
  roadPaverGeo.scale(1.0, 1.0, 1.35);
  const roadInst = new THREE.InstancedMesh(roadPaverGeo, stoneMat, roadPts.length);
  roadInst.receiveShadow = true;

  const dummy = new THREE.Object3D();
  for (let i = 0; i < roadPts.length; i++) {
    const p = roadPts[i];
    const next = roadPts[Math.min(roadPts.length - 1, i + 1)];
    const prev = roadPts[Math.max(0, i - 1)];
    const angle = Math.atan2(next.z - prev.z, next.x - prev.x);
    dummy.position.set(p.x, 0.024, p.z);
    dummy.rotation.set(0, -angle, 0);
    const swayScale = 0.92 + ((i * 7) % 5) * 0.04;
    dummy.scale.set(swayScale, 1, swayScale);
    dummy.updateMatrix();
    roadInst.setMatrixAt(i, dummy.matrix);
  }
  roadInst.computeBoundingSphere();
  worldGroup.add(roadInst);

  // Trailside milestone lanterns/bollard lights connecting districts
  const trailPostGeo = track(new THREE.CylinderGeometry(0.045, 0.065, 1.12, 12));
  const trailOrbGeo = track(new THREE.SphereGeometry(0.115, 14, 12));
  const trailOrbMat = track(
    new THREE.MeshStandardMaterial({
      color: '#FEF3C7',
      emissive: '#F59E0B',
      emissiveIntensity: 1.35,
      roughness: 0.18,
    }),
  );
  for (let zi = 0; zi < zoneCount - 1; zi++) {
    const a = zones[zi].anchor;
    const b = zones[zi + 1].anchor;
    for (let step = 1; step <= 2; step++) {
      const t = step / 3;
      const px = THREE.MathUtils.lerp(a.x, b.x, t);
      const pz = THREE.MathUtils.lerp(a.z, b.z, t) - 1.35;
      const post = new THREE.Mesh(trailPostGeo, darkMetalMat);
      post.position.set(px, 0.56, pz);
      post.castShadow = true;
      const orb = new THREE.Mesh(trailOrbGeo, trailOrbMat);
      orb.position.set(px, 1.16, pz);
      worldGroup.add(post, orb);
    }
  }

  // Soft Rolling Hills & Lush Stylized Animated-Film Trees spanning all zones
  const ridgeMat = track(
    new THREE.MeshPhysicalMaterial({ color: '#273A4A', roughness: 0.9, sheen: 0.25 }),
  );
  const foliageTex = track(createFoliageTexture('#23864B'));
  const foliageMat = track(
    new THREE.MeshPhysicalMaterial({
      map: foliageTex,
      roughness: 0.72,
      sheen: 0.48,
      sheenColor: new THREE.Color('#BEF264'),
    }),
  );

  const canopyLowerGeo = track(new THREE.SphereGeometry(0.95, 16, 14));
  canopyLowerGeo.scale(1.12, 0.88, 1.05);
  canopyLowerGeo.translate(0, 1.85, 0);

  const canopyUpperGeo = track(new THREE.SphereGeometry(0.68, 14, 12));
  canopyUpperGeo.scale(1.05, 0.9, 1.0);
  canopyUpperGeo.translate(0.14, 2.48, -0.06);

  const trunkGeo = track(new THREE.CylinderGeometry(0.13, 0.23, 1.35, 12));
  trunkGeo.translate(0, 0.675, 0);

  const treeTotal = zoneCount * 14;
  const trunkInst = new THREE.InstancedMesh(trunkGeo, woodMat, treeTotal);
  const canopyLowerInst = new THREE.InstancedMesh(canopyLowerGeo, foliageMat, treeTotal);
  const canopyUpperInst = new THREE.InstancedMesh(canopyUpperGeo, foliageMat, treeTotal);
  trunkInst.castShadow = true;
  canopyLowerInst.castShadow = true;
  canopyUpperInst.castShadow = true;

  let treeIdx = 0;
  const tintColor = new THREE.Color();
  for (let zi = 0; zi < zoneCount; zi++) {
    const anchor = zones[zi].anchor;
    // Soft rolling animated hill behind each zone
    const ridge = new THREE.Mesh(track(new THREE.SphereGeometry(12.5, 24, 16)), ridgeMat);
    ridge.scale.set(1.35, 0.62, 0.85);
    ridge.position.set(anchor.x + (zi % 2 === 0 ? -3 : 3), 2.4, -27 - (zi % 2) * 5);
    worldGroup.add(ridge);

    for (let t = 0; t < 14; t++) {
      const sideZ = t % 2 === 0 ? -1 : 1;
      const tx = anchor.x + ((t - 6.5) / 6.5) * 6.5;
      const tz = anchor.z + sideZ * (6.2 + (t % 3) * 2.1);
      const sc = 0.86 + ((zi * 19 + t * 29) % 30) / 100;
      dummy.position.set(tx, 0, tz);
      dummy.scale.set(sc, sc, sc);
      dummy.rotation.y = t * 0.9;
      dummy.updateMatrix();
      trunkInst.setMatrixAt(treeIdx, dummy.matrix);
      canopyLowerInst.setMatrixAt(treeIdx, dummy.matrix);
      canopyUpperInst.setMatrixAt(treeIdx, dummy.matrix);
      tintColor.setHSL(0.32 + ((t % 4) - 1.5) * 0.025, 0.56, 0.42 + (t % 3) * 0.06);
      canopyLowerInst.setColorAt(treeIdx, tintColor);
      tintColor.offsetHSL(0.01, 0.04, 0.05);
      canopyUpperInst.setColorAt(treeIdx, tintColor);
      treeIdx++;
    }
  }
  trunkInst.computeBoundingSphere();
  canopyLowerInst.computeBoundingSphere();
  canopyUpperInst.computeBoundingSphere();
  worldGroup.add(trunkInst, canopyLowerInst, canopyUpperInst);

  // =========================================================================
  // BUILD EACH SCENE'S DISTRICT PLATFORM, ARCHITECTURE & 5 INTERACTIVE OBJECTS
  // =========================================================================
  const interactiveObjects: InteractiveWorldObject[] = [];
  const colliders: THREE.Mesh[] = [];

  for (let zi = 0; zi < zones.length; zi++) {
    const { anchor, spec } = zones[zi];

    const accentMat = track(
      new THREE.MeshStandardMaterial({
        color: spec.accentColor,
        emissive: spec.accentColor,
        emissiveIntensity: 0.45,
        roughness: 0.3,
      }),
    );

    // Zone ground patch so each scene district visibly transitions ground biome!
    const zoneGroundTex = track(
      createGroundTexture(spec.envType, spec.groundColor, spec.accentColor, maxAnisotropy),
    );
    zoneGroundTex.repeat.set(6, 6);
    const zonePatch = new THREE.Mesh(
      track(new THREE.CircleGeometry(9.5, 36)),
      track(
        new THREE.MeshStandardMaterial({
          map: zoneGroundTex,
          roughness: spec.envType === 'lab' || spec.envType === 'space' ? 0.42 : 0.88,
          metalness: spec.envType === 'lab' || spec.envType === 'space' ? 0.28 : 0.04,
        }),
      ),
    );
    zonePatch.rotation.x = -Math.PI / 2;
    zonePatch.position.set(anchor.x, 0.012, anchor.z);
    zonePatch.receiveShadow = true;
    worldGroup.add(zonePatch);

    // Subtle stone/deck stage pad blended cleanly with ground biome
    const plaza = new THREE.Mesh(
      track(new THREE.CylinderGeometry(3.6, 3.9, 0.025, 32)),
      track(
        new THREE.MeshStandardMaterial({
          color:
            spec.envType === 'beach'
              ? '#E2B46A'
              : spec.envType === 'lab' || spec.envType === 'space'
                ? '#1E293B'
                : spec.envType === 'forest' || spec.envType === 'park'
                  ? '#57645A'
                  : '#6B7280',
          roughness: 0.86,
          metalness: spec.envType === 'lab' ? 0.35 : 0.04,
        }),
      ),
    );
    plaza.position.set(anchor.x, 0.015, anchor.z);
    plaza.receiveShadow = true;
    worldGroup.add(plaza);

    // Distinct district backdrop landmarks in zone rear (z = anchor.z - 5.2)
    if (spec.envType === 'space' || spec.envType === 'lab') {
      for (let p = -1; p <= 1; p += 2) {
        const pylon = new THREE.Mesh(track(new THREE.BoxGeometry(0.42, 2.3, 0.42)), darkMetalMat);
        pylon.position.set(anchor.x + p * 3.8, 1.15, anchor.z - 4.4);
        pylon.castShadow = true;
        worldGroup.add(pylon);
      }

      if (spec.envType === 'space') {
        const planet = new THREE.Mesh(
          track(new THREE.SphereGeometry(3.2, 20, 16)),
          track(
            new THREE.MeshStandardMaterial({
              color: '#6366F1',
              emissive: '#312E81',
              emissiveIntensity: 0.35,
              roughness: 0.55,
            }),
          ),
        );
        planet.position.set(anchor.x - 2, 7.5, anchor.z - 16);
        worldGroup.add(planet);
      }
    } else if (
      spec.envType === 'market' ||
      spec.envType === 'cafe' ||
      spec.envType === 'city' ||
      spec.envType === 'classroom' ||
      spec.envType === 'station'
    ) {
      const winMat = track(
        new THREE.MeshStandardMaterial({
          color: '#FDE68A',
          emissive: '#F59E0B',
          emissiveIntensity: 0.9,
        }),
      );
      for (let b = -1; b <= 1; b += 2) {
        const bldg = new THREE.Group();
        bldg.position.set(anchor.x + b * 3.6, 0, anchor.z - 5.2);
        const h = 3.2 + ((zi + b + 2) % 3) * 0.9;
        const body = new THREE.Mesh(
          track(new THREE.BoxGeometry(2.4, h, 2.0)),
          track(new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.85 })),
        );
        body.position.y = h / 2;
        body.castShadow = true;
        const roof = new THREE.Mesh(track(new THREE.ConeGeometry(1.85, 0.95, 4)), woodMat);
        roof.position.y = h + 0.45;
        roof.rotation.y = Math.PI / 4;
        const win = new THREE.Mesh(track(new THREE.BoxGeometry(0.6, 0.65, 0.08)), winMat);
        win.position.set(0, h * 0.6, 1.01);
        bldg.add(body, roof, win);
        worldGroup.add(bldg);
      }
    } else if (spec.envType === 'beach') {
      const ocean = new THREE.Mesh(
        track(new THREE.PlaneGeometry(14, 14)),
        track(
          new THREE.MeshPhysicalMaterial({
            color: '#0284C7',
            roughness: 0.14,
            clearcoat: 0.85,
          }),
        ),
      );
      ocean.rotation.x = -Math.PI / 2;
      ocean.position.set(anchor.x, 0.03, anchor.z - 12);
      worldGroup.add(ocean);
    } else if (spec.envType === 'house') {
      // Full Cozy Pixar-Style Open-Cutaway 3D House Interior Room!
      const wallTex = track(createPlasterTexture('#F7EFE4'));
      const wallMat = track(
        new THREE.MeshPhysicalMaterial({ map: wallTex, roughness: 0.86, sheen: 0.25 }),
      );
      const trimMat = track(new THREE.MeshStandardMaterial({ color: '#78350F', roughness: 0.72 }));
      const rugMat = track(
        new THREE.MeshPhysicalMaterial({
          color: spec.accentColor,
          roughness: 0.88,
          sheen: 0.65,
        }),
      );
      const indoorFloor = new THREE.Mesh(
        track(new THREE.CylinderGeometry(4.4, 4.4, 0.05, 36)),
        woodMat,
      );
      indoorFloor.position.set(anchor.x, 0.025, anchor.z);
      indoorFloor.receiveShadow = true;
      const rug = new THREE.Mesh(track(new THREE.CircleGeometry(2.35, 32)), rugMat);
      rug.rotation.x = -Math.PI / 2;
      rug.position.set(anchor.x, 0.055, anchor.z + 0.25);

      const backWall = new THREE.Mesh(track(new THREE.BoxGeometry(8.2, 3.6, 0.22)), wallMat);
      backWall.position.set(anchor.x, 1.8, anchor.z - 4.0);
      backWall.receiveShadow = true;

      const leftWall = new THREE.Mesh(track(new THREE.BoxGeometry(0.22, 3.6, 6.2)), wallMat);
      leftWall.position.set(anchor.x - 4.0, 1.8, anchor.z - 1.0);
      const rightWall = leftWall.clone();
      rightWall.position.x = anchor.x + 4.0;

      // Sunlit Back Window + Curtain + Illustrated Wall Art
      const winGlass = new THREE.Mesh(
        track(new THREE.PlaneGeometry(1.6, 1.25)),
        track(
          new THREE.MeshStandardMaterial({
            color: '#BAE6FD',
            emissive: '#FDE68A',
            emissiveIntensity: 0.72,
          }),
        ),
      );
      winGlass.position.set(anchor.x - 1.5, 2.0, anchor.z - 3.87);
      const winFrame = new THREE.Mesh(track(new THREE.BoxGeometry(1.78, 1.42, 0.06)), trimMat);
      winFrame.position.set(anchor.x - 1.5, 2.0, anchor.z - 3.9);

      const frameArt = new THREE.Mesh(track(new THREE.BoxGeometry(1.14, 0.88, 0.06)), trimMat);
      frameArt.position.set(anchor.x + 1.5, 2.1, anchor.z - 3.88);
      const artTex = track(createHandPropTexture('map', spec.accentColor));
      const canvasArt = new THREE.Mesh(
        track(new THREE.PlaneGeometry(0.96, 0.72)),
        track(new THREE.MeshStandardMaterial({ map: artTex, roughness: 0.55 })),
      );
      canvasArt.position.set(anchor.x + 1.5, 2.1, anchor.z - 3.84);

      // Potted house plant in cozy terracotta planter
      const potMesh = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.24, 0.17, 0.34, 16)),
        track(new THREE.MeshStandardMaterial({ color: '#C2410C', roughness: 0.65 })),
      );
      potMesh.position.set(anchor.x - 3.1, 0.19, anchor.z - 3.2);
      const plantBush = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.32, 14, 12)),
        foliageMat,
      );
      plantBush.position.set(anchor.x - 3.1, 0.56, anchor.z - 3.2);

      const beam = new THREE.Mesh(track(new THREE.BoxGeometry(8.2, 0.22, 0.26)), trimMat);
      beam.position.set(anchor.x, 3.55, anchor.z - 1.2);
      const indoorLamp = new THREE.PointLight('#FDE68A', 1.65, 10);
      indoorLamp.position.set(anchor.x, 3.1, anchor.z - 0.5);

      worldGroup.add(
        indoorFloor,
        rug,
        backWall,
        leftWall,
        rightWall,
        winFrame,
        winGlass,
        frameArt,
        canvasArt,
        potMesh,
        plantBush,
        beam,
        indoorLamp,
      );
    }

    // Helper to register zone-relative interactive 3D objects
    const registerInteractive = (
      slot: InteractiveWorldObject['slot'],
      label: string,
      labelId: string,
      poseMode: CharacterPoseMode,
      localPos: THREE.Vector3,
      standOffset: THREE.Vector3,
      parts: {
        group: THREE.Group;
        spinPart?: THREE.Object3D;
        lidPart?: THREE.Object3D;
        swingPart?: THREE.Object3D;
        doorPart?: THREE.Object3D;
        glowLight?: THREE.PointLight;
        emissiveMesh?: THREE.Mesh;
        sparkleGroup?: THREE.Group;
      },
    ) => {
      const id = `z${zi}-obj-${slot}`;
      const worldPos = anchor.clone().add(localPos);
      parts.group.position.copy(worldPos);
      parts.group.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          obj.castShadow = true;
          obj.receiveShadow = true;
        }
      });

      const ringMat = track(
        new THREE.MeshBasicMaterial({
          color: spec.accentColor,
          transparent: true,
          opacity: 0,
          side: THREE.DoubleSide,
          depthWrite: false,
        }),
      );
      const highlightRing = new THREE.Mesh(
        track(new THREE.RingGeometry(0.68, 0.84, 24)),
        ringMat,
      );
      highlightRing.rotation.x = -Math.PI / 2;
      highlightRing.position.y = 0.04;
      parts.group.add(highlightRing);

      const collider = new THREE.Mesh(
        track(new THREE.BoxGeometry(1.4, 2.2, 1.4)),
        track(new THREE.MeshBasicMaterial({ visible: false })),
      );
      collider.position.y = 1.1;
      collider.layers.set(1);
      collider.userData = { interactiveId: id };
      parts.group.add(collider);

      worldGroup.add(parts.group);
      colliders.push(collider);

      interactiveObjects.push({
        ...parts,
        zoneIndex: zi,
        slot,
        id,
        label,
        labelId,
        poseMode,
        collider,
        standPoint: worldPos.clone().add(standOffset),
        lookTarget: worldPos.clone(),
        isActive: false,
        pulseTimer: 0,
        highlightRing,
      });
    };

    // 0. ENTERABLE 3D HOUSE / DOORWAY WITH SWINGING DOOR
    if (spec.envType === 'house') {
      const dg = new THREE.Group();
      const frame = new THREE.Mesh(track(new THREE.BoxGeometry(1.22, 1.95, 0.14)), darkMetalMat);
      frame.position.set(0, 0.98, 0);
      const doorPivot = new THREE.Group();
      doorPivot.position.set(-0.5, 0, 0.06);
      const doorLeaf = new THREE.Mesh(track(new THREE.BoxGeometry(1.0, 1.82, 0.08)), woodMat);
      doorLeaf.position.set(0.5, 0.91, 0);
      const knob = new THREE.Mesh(track(new THREE.SphereGeometry(0.05, 8, 8)), brassMat);
      knob.position.set(0.88, 0.88, 0.06);
      doorPivot.add(doorLeaf, knob);
      const warmLight = new THREE.PointLight('#FDE68A', 0.9, 5);
      warmLight.position.set(0, 1.6, 0.5);
      dg.add(frame, doorPivot, warmLight);

      registerInteractive(
        'house',
        'Front Door',
        'Pintu Rumah',
        'wave',
        new THREE.Vector3(0, 0, -3.82),
        new THREE.Vector3(0, 0, 0.85),
        { group: dg, doorPart: doorPivot, glowLight: warmLight },
      );
    } else if (spec.envType !== 'space') {
      const hg = new THREE.Group();
      const wallPlaster = track(
        createPlasterTexture(spec.envType === 'lab' ? '#334155' : '#F3E8D2'),
      );
      const wallMat = track(
        new THREE.MeshPhysicalMaterial({
          map: wallPlaster,
          roughness: 0.84,
          sheen: 0.2,
        }),
      );
      const roofMat = track(
        new THREE.MeshPhysicalMaterial({
          color: spec.envType === 'lab' ? '#1E293B' : '#B45309',
          roughness: 0.74,
          sheen: 0.25,
        }),
      );
      const interiorFloor = new THREE.Mesh(
        track(new THREE.BoxGeometry(2.6, 0.08, 2.1)),
        woodMat,
      );
      interiorFloor.position.set(0, 0.04, 0);
      const interiorRug = new THREE.Mesh(
        track(new THREE.CircleGeometry(0.68, 18)),
        accentMat,
      );
      interiorRug.rotation.x = -Math.PI / 2;
      interiorRug.position.set(0, 0.088, 0);

      const wallBack = new THREE.Mesh(track(new THREE.BoxGeometry(2.6, 2.1, 0.16)), wallMat);
      wallBack.position.set(0, 1.05, -1.0);
      const wallLeft = new THREE.Mesh(track(new THREE.BoxGeometry(0.16, 2.1, 2.1)), wallMat);
      wallLeft.position.set(-1.22, 1.05, 0);
      const wallRight = wallLeft.clone();
      wallRight.position.x = 1.22;

      const frontLeft = new THREE.Mesh(track(new THREE.BoxGeometry(0.75, 2.1, 0.16)), wallMat);
      frontLeft.position.set(-0.92, 1.05, 1.0);
      const frontRight = frontLeft.clone();
      frontRight.position.x = 0.92;
      const lintel = new THREE.Mesh(track(new THREE.BoxGeometry(1.15, 0.45, 0.18)), wallMat);
      lintel.position.set(0, 1.88, 1.0);

      const innerTable = new THREE.Mesh(track(new THREE.CylinderGeometry(0.32, 0.32, 0.06, 12)), woodMat);
      innerTable.position.set(0.55, 0.56, -0.35);
      const innerTableLeg = new THREE.Mesh(track(new THREE.CylinderGeometry(0.06, 0.08, 0.54, 8)), darkMetalMat);
      innerTableLeg.position.set(0.55, 0.28, -0.35);

      const roof = new THREE.Mesh(track(new THREE.ConeGeometry(2.15, 1.05, 4)), roofMat);
      roof.position.set(0, 2.6, 0);
      roof.rotation.y = Math.PI / 4;

      const doorPivot = new THREE.Group();
      doorPivot.position.set(-0.52, 0.08, 1.0);
      const doorLeaf = new THREE.Mesh(track(new THREE.BoxGeometry(1.02, 1.62, 0.08)), woodMat);
      doorLeaf.position.set(0.51, 0.81, 0);
      const knob = new THREE.Mesh(track(new THREE.SphereGeometry(0.05, 8, 8)), brassMat);
      knob.position.set(0.9, 0.78, 0.06);
      doorPivot.add(doorLeaf, knob);

      const warmLight = new THREE.PointLight('#FDE68A', 0.9, 5.5);
      warmLight.position.set(0, 1.5, -0.2);

      hg.add(
        interiorFloor,
        interiorRug,
        wallBack,
        wallLeft,
        wallRight,
        frontLeft,
        frontRight,
        lintel,
        innerTable,
        innerTableLeg,
        roof,
        doorPivot,
        warmLight,
      );

      registerInteractive(
        'house',
        spec.envType === 'lab' ? 'Enter Workshop Door' : 'Enter Cozy House',
        spec.envType === 'lab' ? 'Masuk Ruang Lab' : 'Masuk ke Dalam Rumah',
        'idle',
        new THREE.Vector3(-0.2, 0, -3.35),
        new THREE.Vector3(0, 0, 0.2),
        { group: hg, doorPart: doorPivot, glowLight: warmLight },
      );
    }

    // 1. LANDMARK
    {
      const g = new THREE.Group();
      const spinGroup = new THREE.Group();
      const sparkleGroup = new THREE.Group();

      if (spec.envType === 'lab' || spec.envType === 'space') {
        const base = new THREE.Mesh(track(new THREE.CylinderGeometry(0.68, 0.82, 0.5, 14)), darkMetalMat);
        base.position.y = 0.25;
        const ringA = new THREE.Mesh(track(new THREE.TorusGeometry(0.52, 0.04, 8, 24)), accentMat);
        const core = new THREE.Mesh(
          track(new THREE.IcosahedronGeometry(0.3, 0)),
          track(
            new THREE.MeshStandardMaterial({
              color: '#38BDF8',
              emissive: '#0EA5E9',
              emissiveIntensity: 1.3,
              roughness: 0.18,
            }),
          ),
        );
        spinGroup.position.y = 1.3;
        spinGroup.add(core, ringA);
        const glow = new THREE.PointLight('#38BDF8', 1.1, 6);
        glow.position.y = 1.3;
        g.add(base, spinGroup, glow);
        registerInteractive(
          'landmark',
          'Holo Core Reactor',
          'Reaktor Holo Inti',
          'interact_reach',
          new THREE.Vector3(-2.1, 0, -1.7),
          new THREE.Vector3(0.85, 0, 1.05),
          { group: g, spinPart: spinGroup, glowLight: glow, emissiveMesh: core },
        );
      } else if (spec.envType === 'forest' || spec.envType === 'mountain' || spec.envType === 'beach') {
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const stone = new THREE.Mesh(track(new THREE.DodecahedronGeometry(0.18, 0)), stoneMat);
          stone.position.set(Math.cos(a) * 0.58, 0.12, Math.sin(a) * 0.58);
          g.add(stone);
        }
        const flameMat = track(
          new THREE.MeshStandardMaterial({
            color: '#FBBF24',
            emissive: '#F97316',
            emissiveIntensity: 1.7,
            roughness: 0.2,
          }),
        );
        const flame = new THREE.Mesh(track(new THREE.ConeGeometry(0.26, 0.68, 8)), flameMat);
        flame.position.y = 0.45;
        spinGroup.add(flame);
        for (let i = 0; i < 4; i++) {
          const ember = new THREE.Mesh(track(new THREE.SphereGeometry(0.05, 6, 6)), flameMat);
          ember.position.set(Math.sin(i * 2) * 0.2, 0.6 + i * 0.24, Math.cos(i * 2) * 0.2);
          sparkleGroup.add(ember);
        }
        const glow = new THREE.PointLight('#FB923C', 1.4, 7);
        glow.position.y = 0.7;
        g.add(spinGroup, sparkleGroup, glow);
        registerInteractive(
          'landmark',
          'Warm Campfire Ring',
          'Api Unggun Hangat',
          'interact_reach',
          new THREE.Vector3(-2.1, 0, -1.7),
          new THREE.Vector3(0.95, 0, 1.05),
          { group: g, spinPart: spinGroup, glowLight: glow, emissiveMesh: flame, sparkleGroup },
        );
      } else {
        const basin = new THREE.Mesh(track(new THREE.CylinderGeometry(0.8, 0.9, 0.32, 16)), stoneMat);
        basin.position.y = 0.16;
        const standL = new THREE.Mesh(track(new THREE.CylinderGeometry(0.06, 0.08, 1.45, 8)), woodMat);
        standL.position.set(-0.4, 0.72, 0);
        const standR = standL.clone();
        standR.position.x = 0.4;
        const wheelRing = new THREE.Mesh(track(new THREE.TorusGeometry(0.54, 0.055, 8, 18)), brassMat);
        wheelRing.rotation.y = Math.PI / 2;
        spinGroup.position.y = 1.04;
        spinGroup.add(wheelRing);
        for (let i = 0; i < 4; i++) {
          const paddle = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 1.08, 0.06)), woodMat);
          paddle.rotation.x = (i / 4) * Math.PI;
          spinGroup.add(paddle);
        }
        const glow = new THREE.PointLight('#FBBF24', 0.9, 5);
        glow.position.y = 1.15;
        g.add(basin, standL, standR, spinGroup, glow);
        registerInteractive(
          'landmark',
          'Bamboo Waterwheel',
          'Kincir Bambu Desa',
          'interact_reach',
          new THREE.Vector3(-2.1, 0, -1.7),
          new THREE.Vector3(0.95, 0, 1.05),
          { group: g, spinPart: spinGroup, glowLight: glow },
        );
      }
    }

    // 2. WORKSTATION
    {
      const g = new THREE.Group();
      const spinPart = new THREE.Group();
      const tableTop = new THREE.Mesh(
        track(new THREE.BoxGeometry(1.4, 0.1, 0.82)),
        spec.envType === 'lab' || spec.envType === 'space' ? darkMetalMat : woodMat,
      );
      tableTop.position.y = 0.8;
      g.add(tableTop);
      [
        [-0.56, -0.3],
        [0.56, -0.3],
        [-0.56, 0.3],
        [0.56, 0.3],
      ].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(track(new THREE.CylinderGeometry(0.05, 0.05, 0.8, 8)), darkMetalMat);
        leg.position.set(lx, 0.4, lz);
        g.add(leg);
      });
      const monitor = new THREE.Mesh(track(new THREE.BoxGeometry(0.44, 0.3, 0.08)), accentMat);
      monitor.position.set(-0.26, 1.02, -0.08);
      monitor.rotation.x = -0.25;
      const orb = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.17, 0)), brassMat);
      spinPart.position.set(0.3, 1.06, 0.05);
      spinPart.add(orb);
      const glow = new THREE.PointLight(spec.accentColor, 0.7, 4);
      glow.position.set(0, 1.3, 0.15);
      g.add(monitor, spinPart, glow);

      registerInteractive(
        'workstation',
        spec.envType === 'market' || spec.envType === 'cafe' ? 'Artisan Counter' : 'Creator Workbench',
        spec.envType === 'market' || spec.envType === 'cafe' ? 'Meja Kedai Hangat' : 'Meja Kerja Penemu',
        'interact_inspect',
        new THREE.Vector3(2.15, 0, -1.45),
        new THREE.Vector3(-0.7, 0, 1.0),
        { group: g, spinPart, glowLight: glow, emissiveMesh: monitor },
      );
    }

    // 3. BEACON
    {
      const g = new THREE.Group();
      const swingPart = new THREE.Group();
      const post = new THREE.Mesh(track(new THREE.CylinderGeometry(0.06, 0.085, 2.3, 8)), darkMetalMat);
      post.position.y = 1.15;
      const arm = new THREE.Mesh(track(new THREE.BoxGeometry(0.52, 0.07, 0.07)), darkMetalMat);
      arm.position.set(-0.22, 2.22, 0);
      g.add(post, arm);

      swingPart.position.set(-0.44, 2.18, 0);
      const cap = new THREE.Mesh(track(new THREE.ConeGeometry(0.21, 0.14, 8)), brassMat);
      cap.position.y = -0.12;
      const core = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.14, 0.12, 0.26, 10)),
        track(
          new THREE.MeshStandardMaterial({
            color: '#FEF3C7',
            emissive: '#F59E0B',
            emissiveIntensity: 1.45,
            roughness: 0.2,
          }),
        ),
      );
      core.position.y = -0.3;
      swingPart.add(cap, core);

      const glow = new THREE.PointLight('#FBBF24', 1.35, 7);
      glow.position.set(-0.44, 1.8, 0);
      g.add(swingPart, glow);

      registerInteractive(
        'beacon',
        'Glowing Lantern Post',
        'Tiang Lentera Cahaya',
        'interact_reach',
        new THREE.Vector3(2.75, 0, 0.75),
        new THREE.Vector3(-0.9, 0, 0.5),
        { group: g, swingPart, glowLight: glow, emissiveMesh: core },
      );
    }

    // 4. CRATE
    {
      const g = new THREE.Group();
      const boxBody = new THREE.Mesh(track(new THREE.BoxGeometry(0.82, 0.5, 0.6)), woodMat);
      boxBody.position.y = 0.25;
      const trim = new THREE.Mesh(track(new THREE.BoxGeometry(0.86, 0.08, 0.64)), brassMat);
      trim.position.y = 0.42;
      g.add(boxBody, trim);

      const lidPivot = new THREE.Group();
      lidPivot.position.set(0, 0.5, -0.3);
      const lidMesh = new THREE.Mesh(track(new THREE.BoxGeometry(0.84, 0.15, 0.62)), woodMat);
      lidMesh.position.set(0, 0.08, 0.3);
      const clasp = new THREE.Mesh(track(new THREE.BoxGeometry(0.15, 0.15, 0.06)), brassMat);
      clasp.position.set(0, 0.02, 0.62);
      lidPivot.add(lidMesh, clasp);
      g.add(lidPivot);

      const sparkleGroup = new THREE.Group();
      const orb = new THREE.Mesh(
        track(new THREE.OctahedronGeometry(0.17, 0)),
        track(
          new THREE.MeshStandardMaterial({
            color: '#FDE047',
            emissive: '#F59E0B',
            emissiveIntensity: 1.4,
            roughness: 0.2,
          }),
        ),
      );
      orb.position.y = 0.55;
      sparkleGroup.add(orb);
      sparkleGroup.visible = false;
      g.add(sparkleGroup);

      const glow = new THREE.PointLight('#FDE047', 0, 5);
      glow.position.y = 0.88;
      g.add(glow);

      registerInteractive(
        'crate',
        'Discovery Chest',
        'Peti Penemuan',
        'interact_inspect',
        new THREE.Vector3(-2.35, 0, 1.05),
        new THREE.Vector3(0.92, 0, 0.52),
        { group: g, lidPart: lidPivot, glowLight: glow, sparkleGroup },
      );
    }

    // 5. SEATING
    {
      const g = new THREE.Group();
      const seat = new THREE.Mesh(track(new THREE.BoxGeometry(1.3, 0.1, 0.5)), woodMat);
      seat.position.y = 0.45;
      const backrest = new THREE.Mesh(track(new THREE.BoxGeometry(1.3, 0.4, 0.08)), woodMat);
      backrest.position.set(0, 0.76, -0.21);
      backrest.rotation.x = -0.14;
      g.add(seat, backrest);
      [-0.54, 0.54].forEach((lx) => {
        const leg = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.45, 0.44)), darkMetalMat);
        leg.position.set(lx, 0.225, 0);
        g.add(leg);
      });
      const glow = new THREE.PointLight('#38BDF8', 0, 4);
      glow.position.y = 0.9;
      g.add(glow);

      registerInteractive(
        'seating',
        'Storyteller Bench',
        'Bangku Istirahat',
        'interact_sit',
        new THREE.Vector3(1.25, 0, 1.75),
        new THREE.Vector3(0, 0, 0.14),
        { group: g, glowLight: glow },
      );
    }

    // 6. PERSISTENT STORY NPCs, MENTIONED PROPS & FLOATING AROMA/SENSORY FX IN THIS ZONE
    // Merge all scenes sharing this persistent location so props & NPCs stay in place when returning!
    const zoneScenes = buckets[zi]?.scenes ?? [];
    if (zoneScenes.length > 0) {
      const uniqueProps = new Set<string>();
      const uniqueNpcs = new Map<string, string>();
      const uniqueFx = new Set<string>();

      for (const zSc of zoneScenes) {
        const extras = resolveSceneNarrativeExtras(zSc);
        if (extras.storyPropType !== 'none') {
          uniqueProps.add(extras.storyPropType);
        }
        if (extras.npcRole !== 'none' && !uniqueNpcs.has(extras.npcRole)) {
          uniqueNpcs.set(extras.npcRole, extras.npcLabel);
        }
        if (extras.sensoryEffect !== 'none') {
          uniqueFx.add(extras.sensoryEffect);
        }
      }

      const propOffsets = [
        new THREE.Vector3(uniqueNpcs.size > 0 ? -0.35 : 0.35, 0, -0.75),
        new THREE.Vector3(-1.3, 0, -0.4),
        new THREE.Vector3(1.15, 0, -1.1),
      ];
      let aromaOriginWorld = anchor.clone().add(new THREE.Vector3(0.1, 0.9, -0.5));
      let propIdx = 0;
      for (const propType of uniqueProps) {
        if (propIdx >= propOffsets.length) break;
        const prop = createStoryProp3D(
          propType as ReturnType<typeof resolveSceneNarrativeExtras>['storyPropType'],
          spec.accentColor,
        );
        const propPos = anchor.clone().add(propOffsets[propIdx]);
        prop.group.position.copy(propPos);
        worldGroup.add(prop.group);
        disposables.push(prop);
        if (prop.spinPart) propSpinParts.push(prop.spinPart);
        if (propIdx === 0) {
          aromaOriginWorld = propPos.clone().add(prop.aromaOrigin);
        }
        propIdx++;
      }

      const npcOffsets = [
        new THREE.Vector3(0.95, 0, -0.35),
        new THREE.Vector3(-0.95, 0, 0.45),
      ];
      const npcStandOffsets = [
        new THREE.Vector3(-1.15, 0, 0.38),
        new THREE.Vector3(1.15, 0, 0.38),
      ];
      let npcIdx = 0;
      for (const [npcRole, npcLabel] of uniqueNpcs.entries()) {
        if (npcIdx >= npcOffsets.length) break;
        const typedRole = npcRole as ReturnType<typeof resolveSceneNarrativeExtras>['npcRole'];
        const npc = createZoneNpc3D(typedRole, npcLabel, stylePresetId);
        const npcLocalPos = npcOffsets[npcIdx];
        const npcWorldPos = anchor.clone().add(npcLocalPos);
        npc.rig.root.rotation.y = npcIdx === 0 ? -0.65 : 0.65;
        worldGroup.add(npc.rig.root);
        disposables.push(npc);
        zoneNpcs.push({ zoneIndex: zi, npc, anchorPos: npcWorldPos });

        registerInteractive(
          'npc',
          npcLabel,
          npcLabel,
          'talk',
          npcLocalPos,
          npcStandOffsets[npcIdx],
          { group: npc.rig.root },
        );
        npcIdx++;
      }

      for (const fxType of uniqueFx) {
        const fx = createSensoryFx3D(
          fxType as ReturnType<typeof resolveSceneNarrativeExtras>['sensoryEffect'],
          aromaOriginWorld,
        );
        worldGroup.add(fx.group);
        disposables.push(fx);
        sensorySystems.push(fx);
      }
    }
  }

  // Traveling Weather Particles (moves along X with focusWorldPos so weather covers every zone!)
  const hasWeather = zoneSpecs.some((z) => z.weatherEffect !== 'none');
  let weatherPoints: THREE.Points | null = null;
  let weatherPositions: Float32Array | null = null;
  let weatherMat: THREE.PointsMaterial | null = null;
  if (hasWeather) {
    const count = 150;
    const geo = track(new THREE.BufferGeometry());
    weatherPositions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      weatherPositions[i * 3] = (Math.random() - 0.5) * 20;
      weatherPositions[i * 3 + 1] = Math.random() * 8 + 0.3;
      weatherPositions[i * 3 + 2] = (Math.random() - 0.5) * 14;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(weatherPositions, 3));
    weatherMat = track(
      new THREE.PointsMaterial({
        color: '#FDE047',
        size: 0.15,
        transparent: true,
        opacity: 0.82,
      }),
    );
    weatherPoints = new THREE.Points(geo, weatherMat);
    worldGroup.add(weatherPoints);
  }

  scene.add(worldGroup);

  const update = (
    timeSec: number,
    deltaSec: number,
    hoveredId: string | null,
    focusWorldPos: THREE.Vector3,
    activeZoneIndex: number,
    activeSpeakerRole: DialogueSpeakerRole | null = null,
    mouthLevel = 0,
  ) => {
    const dt = Math.min(0.1, Math.max(0.001, deltaSec));
    const currentSpec = zones[Math.max(0, Math.min(zones.length - 1, activeZoneIndex))]?.spec ?? firstSpec;

    // Follow camera/character horizontally with sky dome & directional shadow rig
    sky.mesh.position.set(focusWorldPos.x, 0, focusWorldPos.z);
    keyLight.position.set(focusWorldPos.x + 7, 13, focusWorldPos.z + 8);
    keyLight.target.position.set(focusWorldPos.x, 0, focusWorldPos.z);
    rimLight.position.set(focusWorldPos.x - 7, 6, focusWorldPos.z - 8);
    rimLight.target.position.set(focusWorldPos.x, 0, focusWorldPos.z);

    // Smoothly crossfade sky, fog, and lighting colors as character travels between scenes!
    const isNight = currentSpec.timeOfDay === 'night' || currentSpec.envType === 'space';
    const isSunset = currentSpec.timeOfDay === 'sunset';

    _cSkyTop.set(currentSpec.skyTop);
    _cSkyBot.set(currentSpec.skyBottom);
    sky.material.uniforms.topColor.value.lerp(_cSkyTop, 1 - Math.exp(-3.5 * dt));
    sky.material.uniforms.bottomColor.value.lerp(_cSkyBot, 1 - Math.exp(-3.5 * dt));

    (scene.background as THREE.Color).lerp(_cSkyBot, 1 - Math.exp(-3.5 * dt));
    fog.color.lerp(_cSkyBot, 1 - Math.exp(-3.5 * dt));
    fog.density = THREE.MathUtils.damp(
      fog.density,
      currentSpec.envType === 'space' ? 0.009 : 0.014,
      4,
      dt,
    );

    _cKey.set(isNight ? '#93C5FD' : isSunset ? '#FDBA74' : '#FFF7ED');
    keyLight.color.lerp(_cKey, 1 - Math.exp(-3.5 * dt));
    keyLight.intensity = THREE.MathUtils.damp(keyLight.intensity, isNight ? 1.4 : 2.05, 4, dt);

    _cHemi.set(isNight ? '#475569' : isSunset ? '#FDBA74' : '#BAE6FD');
    hemiLight.color.lerp(_cHemi, 1 - Math.exp(-3.5 * dt));
    hemiLight.intensity = THREE.MathUtils.damp(hemiLight.intensity, isNight ? 0.8 : 1.05, 4, dt);

    _cAccent.set(currentSpec.accentColor);
    rimLight.color.lerp(_cAccent, 1 - Math.exp(-3.5 * dt));

    // Update all interactive world objects
    for (const item of interactiveObjects) {
      if (item.pulseTimer > 0) {
        item.pulseTimer = Math.max(0, item.pulseTimer - dt);
      }
      const boost = item.isActive || item.pulseTimer > 0 ? 1 : 0;
      const ringMat = item.highlightRing.material as THREE.MeshBasicMaterial;
      ringMat.opacity = 0;

      if (item.spinPart) {
        item.spinPart.rotation.y += dt * (boost ? 4.2 : 1.0);
        if (item.slot === 'landmark') {
          const zEnv = zones[item.zoneIndex]?.spec.envType;
          if (zEnv !== 'lab' && zEnv !== 'space' && zEnv !== 'forest' && zEnv !== 'mountain' && zEnv !== 'beach') {
            item.spinPart.rotation.x += dt * (boost ? 3.5 : 0.9);
          }
        }
      }
      if (item.lidPart) {
        item.lidPart.rotation.x = THREE.MathUtils.damp(item.lidPart.rotation.x, item.isActive ? -1.45 : 0, 8, dt);
        if (item.sparkleGroup) {
          item.sparkleGroup.visible = item.isActive || item.lidPart.rotation.x < -0.25;
          item.sparkleGroup.position.y = Math.sin(timeSec * 3.5) * 0.08 + (item.isActive ? 0.16 : 0);
          item.sparkleGroup.rotation.y += dt * 2.5;
        }
      }
      if (item.swingPart) {
        item.swingPart.rotation.z = Math.sin(timeSec * (boost ? 5.5 : 1.8)) * (boost ? 0.28 : 0.05);
      }
      if (item.doorPart) {
        const doorTarget = item.isActive || item.pulseTimer > 0 ? -1.75 : 0;
        item.doorPart.rotation.y = THREE.MathUtils.damp(item.doorPart.rotation.y, doorTarget, 7, dt);
      }
      if (item.glowLight) {
        const targetInt =
          item.slot === 'house'
            ? item.isActive || item.pulseTimer > 0
              ? 2.6
              : 0.9
            : item.slot === 'beacon'
              ? item.isActive
                ? 3.0
                : 1.1
              : item.isActive
                ? 2.4
                : item.slot === 'crate' || item.slot === 'seating'
                  ? 0
                  : 0.85;
        item.glowLight.intensity = THREE.MathUtils.damp(item.glowLight.intensity, targetInt, 8, dt);
      }
      if (item.sparkleGroup && item.slot === 'landmark') {
        item.sparkleGroup.position.y = Math.sin(timeSec * 3) * 0.08;
        item.sparkleGroup.scale.setScalar(boost ? 1.3 : 0.9);
      }
    }

    // Weather follows traveler
    if (weatherPoints && weatherPositions && weatherMat) {
      weatherPoints.visible = currentSpec.weatherEffect !== 'none';
      if (weatherPoints.visible) {
        weatherPoints.position.set(focusWorldPos.x, 0, focusWorldPos.z);
        const wColor =
          currentSpec.weatherEffect === 'fireflies'
            ? '#FDE047'
            : currentSpec.weatherEffect === 'petals'
              ? '#F9A8D4'
              : currentSpec.weatherEffect === 'rain'
                ? '#93C5FD'
                : '#F8FAFC';
        weatherMat.color.set(wColor);
        weatherMat.size = currentSpec.weatherEffect === 'rain' ? 0.09 : 0.15;

        const count = weatherPositions.length / 3;
        for (let i = 0; i < count; i++) {
          const ix = i * 3;
          if (currentSpec.weatherEffect === 'rain') {
            weatherPositions[ix + 1] -= dt * 8.5;
            if (weatherPositions[ix + 1] < 0) weatherPositions[ix + 1] = 8.4;
          } else if (currentSpec.weatherEffect === 'snow' || currentSpec.weatherEffect === 'petals') {
            weatherPositions[ix + 1] -= dt * 1.2;
            weatherPositions[ix] += Math.sin(timeSec * 1.5 + i) * dt * 0.45;
            if (weatherPositions[ix + 1] < 0) weatherPositions[ix + 1] = 8.2;
          } else {
            weatherPositions[ix + 1] += Math.sin(timeSec * 2 + i) * dt * 0.2;
            weatherPositions[ix] += Math.cos(timeSec * 1.3 + i) * dt * 0.16;
          }
        }
        weatherPoints.geometry.attributes.position.needsUpdate = true;
      }
    }

    // Animate Scene NPCs (speaker-synchronized lip-sync & gestures when conversing with Hero!) & Sensory/Aroma FX & Props
    for (const entry of zoneNpcs) {
      const distToHero = entry.anchorPos.distanceTo(focusWorldPos);
      const isHeroNear = distToHero < 3.0;
      const isActiveZoneNpc = entry.zoneIndex === activeZoneIndex;
      const isNpcSpeaking =
        isActiveZoneNpc &&
        (activeSpeakerRole === 'npc' || (activeSpeakerRole === null && isHeroNear && Math.sin(timeSec * 2.1) > 0.2));
      entry.npc.update(timeSec, deltaSec, isHeroNear, isNpcSpeaking, mouthLevel);
    }
    for (const fx of sensorySystems) {
      fx.update(timeSec, deltaSec);
    }
    for (const sp of propSpinParts) {
      sp.rotation.y += dt * 1.4;
    }
  };

  const dispose = () => {
    scene.remove(worldGroup);
    for (const d of disposables) {
      d.dispose();
    }
  };

  return {
    worldGroup,
    zones,
    sceneToZoneIndex,
    interactiveObjects,
    colliders,
    zoneNpcs,
    keyLight,
    hemiLight,
    rimLight,
    update,
    dispose,
  };
}
