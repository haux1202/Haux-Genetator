import * as THREE from 'three';
import type {
  CharacterPreset,
  NpcRoleType,
  SceneItem,
  SensoryEffectType,
  StoryPropType,
  StylePresetId,
} from '../types';
import {
  animateCharacterRig3D,
  createCharacterRig3D,
  type CharacterRig3D,
} from './character3D';
import { createHandPropTexture, createWoodTexture } from './materials';

export interface ResolvedSceneExtras {
  npcRole: NpcRoleType;
  npcLabel: string;
  sensoryEffect: SensoryEffectType;
  storyPropType: StoryPropType;
}

export function resolveSceneNarrativeExtras(scene: SceneItem): ResolvedSceneExtras {
  const text = `${scene.title ?? ''} ${scene.narration ?? ''} ${scene.subtitle ?? ''}`.toLowerCase();

  let npcRole: NpcRoleType = scene.npcCast?.role ?? 'none';
  let npcLabel = scene.npcCast?.label?.trim() ?? '';

  if (npcRole === 'none') {
    if (/(dokter|dr\.|suster|perawat|klinik|rumah sakit|doctor|nurse|hospital|clinic)/i.test(text)) {
      npcRole = 'doctor';
      npcLabel = 'dr. Hendra';
    } else if (/(montir|mekanik|bengkel|motor|mobil|oli|mesin|mechanic|garage|workshop)/i.test(text)) {
      npcRole = 'mechanic';
      npcLabel = 'Bang Tono Montir';
    } else if (/(nenek|grandma|grandmother|old woman|mbah putri|ibu tua|wanita tua|oma\b)/i.test(text)) {
      npcRole = 'elder_woman';
      npcLabel = 'Nenek Sari';
    } else if (/(kakek|grandpa|grandfather|old man|mbah kakung|pak tua|pria tua|opa\b)/i.test(text)) {
      npcRole = 'elder_man';
      npcLabel = 'Kakek Darma';
    } else if (/(pedagang|penjual|koki|pelayan|tukang|vendor|merchant|shopkeeper|chef|baker)/i.test(text)) {
      npcRole = 'vendor';
      npcLabel = 'Pedagang';
    } else if (/(guru|dosen|profesor|ilmuwan|teacher|professor|scientist)/i.test(text)) {
      npcRole = 'teacher';
      npcLabel = 'Ibu Guru';
    } else if (/(anak kecil|adik|bocah|child|kid\b|teman kecil)/i.test(text)) {
      npcRole = 'child';
      npcLabel = 'Teman Kecil';
    } else if (/(kucing|kitten|pus\b)/i.test(text) && !text.includes('nusa')) {
      npcRole = 'cat_companion';
      npcLabel = 'Kucing';
    }
  }

  let sensoryEffect: SensoryEffectType = scene.sensoryEffect ?? 'none';
  if (sensoryEffect === 'none') {
    if (/(bunga|melati|mawar|sakura|flower|blossom|petal|floral|lavender)/i.test(text)) {
      sensoryEffect = 'flower_scent';
    } else if (
      /(aroma|wangi|harum|bau sedap|uap|masak|masakan|kuah|sup|kopi|teh|mie|roti|kue|jamu|seduh|smell|scent|fragrance|steam|soup|coffee|tea|pastry|bake|roast)/i.test(
        text,
      )
    ) {
      sensoryEffect = 'aroma_steam';
    } else if (/(musik|lagu|nyanyi|gitar|melodi|music|song|sing|guitar|melody)/i.test(text)) {
      sensoryEffect = 'musical_notes';
    } else if (/(api|unggun|bara|obor|campfire|hearth|oven|ember)/i.test(text)) {
      sensoryEffect = 'ember_glow';
    } else if (/(ajaib|sihir|berkilau|kompas|kristal|magic|sparkle|glow|treasure)/i.test(text)) {
      sensoryEffect = 'sparkle_magic';
    }
  }

  let storyPropType: StoryPropType = scene.storyPropType ?? 'none';
  if (storyPropType === 'none') {
    if (/(panci|kuali|kuah|sup|jamu|masak|soup|pot|kettle|cauldron)/i.test(text)) {
      storyPropType = 'pot_steam';
    } else if (/(teh|kopi|roti|kue|cangkir|resep|tea|coffee|cake|pastry|cup)/i.test(text)) {
      storyPropType = 'tea_table';
    } else if (/(kedai|warung|kios|gerobak|booth|stall|stand)/i.test(text)) {
      storyPropType = 'food_stall';
    } else if (/(bunga|melati|mawar|flower|garden|bloom)/i.test(text)) {
      storyPropType = 'flower_cart';
    } else if (/(kompas|peta|compass|map|astrolabe)/i.test(text)) {
      storyPropType = 'compass_pedestal';
    } else if (/(surat|amplop|meja tulis|letter|envelope|desk)/i.test(text)) {
      storyPropType = 'desk_reading';
    } else if (/(buku|perpustakaan|kelas|book|library|shelf)/i.test(text)) {
      storyPropType = 'bookshelf';
    } else if (/(gitar|nyanyi|musik|guitar|music)/i.test(text)) {
      storyPropType = 'guitar_stage';
    } else if (sensoryEffect === 'aroma_steam') {
      storyPropType = 'pot_steam';
    }
  }

  return {
    npcRole,
    npcLabel: npcLabel || 'Story Character',
    sensoryEffect,
    storyPropType,
  };
}

export interface ZoneNpcInstance {
  role: NpcRoleType;
  label: string;
  rig: CharacterRig3D;
  update: (
    timeSec: number,
    deltaSec: number,
    isHeroTalkingNear: boolean,
    isNpcSpeaking?: boolean,
    npcMouthLevel?: number,
  ) => void;
  dispose: () => void;
}

export function createZoneNpc3D(
  role: NpcRoleType,
  label: string,
  stylePresetId: StylePresetId,
): ZoneNpcInstance {
  const presetMap: Record<Exclude<NpcRoleType, 'none'>, CharacterPreset> = {
    elder_woman: {
      id: 'npc-elder-woman',
      name: label || 'Nenek Sari',
      roleId: 'Nenek Bijak',
      roleEn: 'Wise Grandmother',
      species: 'girl',
      stylePresetId,
      outfit: 'traditional_batik',
      skinColor: '#DFB38D',
      hairColor: '#E2E8F0', // Silver-white hair
      primaryColor: '#B45309', // Warm terracotta batik
      secondaryColor: '#78350F',
      accentColor: '#FDE68A',
      accessory: 'glasses',
      defaultVoice: 'Kore',
      seedCode: 'NPC-ELDER-W',
    },
    elder_man: {
      id: 'npc-elder-man',
      name: label || 'Kakek Darma',
      roleId: 'Kakek Bijak',
      roleEn: 'Wise Grandfather',
      species: 'boy',
      stylePresetId,
      outfit: 'casual_knit',
      skinColor: '#D8A984',
      hairColor: '#CBD5E1',
      primaryColor: '#334155',
      secondaryColor: '#92400E',
      accentColor: '#F59E0B',
      accessory: 'glasses',
      defaultVoice: 'Charon',
      seedCode: 'NPC-ELDER-M',
    },
    vendor: {
      id: 'npc-vendor',
      name: label || 'Pedagang',
      roleId: 'Pedagang Ramah',
      roleEn: 'Friendly Merchant',
      species: 'boy',
      stylePresetId,
      outfit: 'apron_cafe',
      skinColor: '#DDA97E',
      hairColor: '#292524',
      primaryColor: '#047857',
      secondaryColor: '#F8FAFC',
      accentColor: '#FBBF24',
      accessory: 'hat',
      defaultVoice: 'Fenrir',
      seedCode: 'NPC-VENDOR',
    },
    teacher: {
      id: 'npc-teacher',
      name: label || 'Guru',
      roleId: 'Guru',
      roleEn: 'Teacher',
      species: 'girl',
      stylePresetId,
      outfit: 'school_uniform',
      skinColor: '#E2B691',
      hairColor: '#1E293B',
      primaryColor: '#1D4ED8',
      secondaryColor: '#F8FAFC',
      accentColor: '#F59E0B',
      accessory: 'glasses',
      defaultVoice: 'Kore',
      seedCode: 'NPC-TEACHER',
    },
    doctor: {
      id: 'npc-doctor',
      name: label || 'dr. Hendra',
      roleId: 'Dokter Kota',
      roleEn: 'Town Doctor',
      species: 'boy',
      stylePresetId,
      outfit: 'doctor_coat',
      skinColor: '#E2B691',
      hairColor: '#1E293B',
      primaryColor: '#F8FAFC',
      secondaryColor: '#0284C7',
      accentColor: '#EF4444',
      accessory: 'glasses',
      defaultVoice: 'Charon',
      seedCode: 'NPC-DOCTOR',
    },
    mechanic: {
      id: 'npc-mechanic',
      name: label || 'Bang Tono Montir',
      roleId: 'Mekanik Bengkel',
      roleEn: 'Workshop Mechanic',
      species: 'boy',
      stylePresetId,
      outfit: 'mechanic_overall',
      skinColor: '#D69E73',
      hairColor: '#1C1917',
      primaryColor: '#1E3A5F',
      secondaryColor: '#F59E0B',
      accentColor: '#F97316',
      accessory: 'hat',
      defaultVoice: 'Fenrir',
      seedCode: 'NPC-MECH',
    },
    child: {
      id: 'npc-child',
      name: label || 'Teman',
      roleId: 'Anak Ceria',
      roleEn: 'Cheerful Kid',
      species: 'boy',
      stylePresetId,
      outfit: 'school_uniform',
      skinColor: '#E5B28A',
      hairColor: '#3E2723',
      primaryColor: '#EC4899',
      secondaryColor: '#38BDF8',
      accentColor: '#FDE047',
      accessory: 'hat',
      defaultVoice: 'Puck',
      seedCode: 'NPC-CHILD',
    },
    cat_companion: {
      id: 'npc-cat',
      name: label || 'Kucing',
      roleId: 'Sahabat Kucing',
      roleEn: 'Cat Companion',
      species: 'cat',
      stylePresetId,
      outfit: 'traditional_batik',
      skinColor: '#FDBA74',
      hairColor: '#EA580C',
      primaryColor: '#10B981',
      secondaryColor: '#78350F',
      accentColor: '#FDE047',
      accessory: 'scarf',
      defaultVoice: 'Puck',
      seedCode: 'NPC-CAT',
    },
    robot_companion: {
      id: 'npc-bot',
      name: label || 'Robot',
      roleId: 'Asisten Robot',
      roleEn: 'Bot Helper',
      species: 'robot',
      stylePresetId,
      outfit: 'sport_tracksuit',
      skinColor: '#E2E8F0',
      hairColor: '#38BDF8',
      primaryColor: '#2563EB',
      secondaryColor: '#1E293B',
      accentColor: '#38BDF8',
      accessory: 'none',
      defaultVoice: 'Zephyr',
      seedCode: 'NPC-BOT',
    },
  };

  const safeRole = role === 'none' ? 'elder_woman' : role;
  const preset = presetMap[safeRole];
  const rig = createCharacterRig3D(
    preset,
    stylePresetId,
    safeRole === 'teacher' ? 'book' : safeRole === 'vendor' ? 'lantern' : 'none',
  );

  const extraDisposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(d: T): T => {
    extraDisposables.push(d);
    return d;
  };

  // Distinct Elder / Role Props attached cleanly to NPC skeleton
  if (safeRole === 'elder_woman') {
    rig.root.scale.setScalar(0.95);
    const shawlMat = track(
      new THREE.MeshPhysicalMaterial({
        color: '#F59E0B',
        roughness: 0.82,
        sheen: 0.72,
        sheenColor: new THREE.Color('#FEF3C7'),
      }),
    );
    const shawl = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.22, 0.085, 12, 24)),
      shawlMat,
    );
    shawl.rotation.x = Math.PI / 2 + 0.14;
    shawl.position.set(0, 0.44, 0.01);
    shawl.castShadow = true;
    rig.torso.add(shawl);

    // Classic rounded wooden walking cane in left hand
    const caneTex = track(createWoodTexture('#78350F', 2));
    const caneMat = track(new THREE.MeshStandardMaterial({ map: caneTex, roughness: 0.65 }));
    const shaft = new THREE.Mesh(track(new THREE.CylinderGeometry(0.021, 0.017, 0.85, 12)), caneMat);
    shaft.position.set(0, -0.58, 0.06);
    const handle = new THREE.Mesh(track(new THREE.TorusGeometry(0.052, 0.02, 10, 18, Math.PI)), caneMat);
    handle.position.set(0, -0.16, 0.06);
    rig.leftElbow.add(shaft, handle);
  } else if (safeRole === 'elder_man') {
    const stacheMat = track(
      new THREE.MeshPhysicalMaterial({ color: '#E2E8F0', roughness: 0.6, sheen: 0.55 }),
    );
    const stacheCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.065, -0.008, -0.01),
      new THREE.Vector3(-0.025, 0.012, 0.008),
      new THREE.Vector3(0, 0.004, 0.01),
      new THREE.Vector3(0.025, 0.012, 0.008),
      new THREE.Vector3(0.065, -0.008, -0.01),
    ]);
    const stache = new THREE.Mesh(
      track(new THREE.TubeGeometry(stacheCurve, 14, 0.014, 8, false)),
      stacheMat,
    );
    stache.position.set(0, -0.068, 0.235);
    rig.head.add(stache);
  } else if (safeRole === 'vendor') {
    const apronMat = track(
      new THREE.MeshPhysicalMaterial({ color: '#FEFCE8', roughness: 0.78, sheen: 0.35 }),
    );
    const apron = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.16, 0.28, 8, 14)), apronMat);
    apron.scale.set(1.05, 1.0, 0.28);
    apron.position.set(0, 0.16, 0.175);
    rig.torso.add(apron);
  } else if (safeRole === 'child' || safeRole === 'cat_companion' || safeRole === 'robot_companion') {
    rig.root.scale.setScalar(0.8);
  }

  const update = (
    timeSec: number,
    deltaSec: number,
    isHeroTalkingNear: boolean,
    isNpcSpeaking = false,
    npcMouthLevel = 0,
  ) => {
    const phase = Math.sin(timeSec * 2.4);
    let pose: 'idle' | 'talk' | 'wave' = 'idle';
    let mouth = 0.04;

    if (isNpcSpeaking) {
      pose = 'talk';
      mouth = npcMouthLevel > 0.04 ? npcMouthLevel : (Math.sin(timeSec * 12.5 + 1.1) + 1) * 0.38;
    } else if (isHeroTalkingNear) {
      pose = phase > 0.6 ? 'wave' : 'idle';
      mouth = 0.04;
    }
    animateCharacterRig3D(rig, pose, 'happy', timeSec + 1.7, mouth, deltaSec);
  };

  const dispose = () => {
    rig.dispose();
    for (const d of extraDisposables) d.dispose();
  };

  return {
    role: safeRole,
    label: preset.name,
    rig,
    update,
    dispose,
  };
}

export function createStoryProp3D(
  storyPropType: StoryPropType,
  accentColor: string,
): { group: THREE.Group; spinPart?: THREE.Object3D; aromaOrigin: THREE.Vector3; dispose: () => void } {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(d: T): T => {
    disposables.push(d);
    return d;
  };

  const woodTex = track(createWoodTexture('#7C5236', 2));
  const woodMat = track(new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.72 }));
  const brassMat = track(
    new THREE.MeshPhysicalMaterial({
      color: '#D97706',
      metalness: 0.72,
      roughness: 0.25,
      clearcoat: 0.4,
    }),
  );
  const darkMat = track(
    new THREE.MeshStandardMaterial({ color: '#1E293B', metalness: 0.48, roughness: 0.38 }),
  );
  const ceramicMat = track(
    new THREE.MeshPhysicalMaterial({
      color: '#FAF8F5',
      roughness: 0.18,
      clearcoat: 0.75,
    }),
  );
  const accentMat = track(
    new THREE.MeshPhysicalMaterial({
      color: accentColor,
      emissive: accentColor,
      emissiveIntensity: 0.32,
      roughness: 0.32,
      sheen: 0.4,
    }),
  );

  let spinPart: THREE.Object3D | undefined;
  let aromaOrigin = new THREE.Vector3(0, 1.0, 0);

  if (storyPropType === 'pot_steam') {
    const brazier = new THREE.Mesh(track(new THREE.CylinderGeometry(0.45, 0.55, 0.42, 18)), darkMat);
    brazier.position.y = 0.21;
    const pot = new THREE.Mesh(track(new THREE.SphereGeometry(0.42, 22, 16)), brassMat);
    pot.scale.set(1.05, 0.82, 1.05);
    pot.position.y = 0.62;
    const soup = new THREE.Mesh(
      track(new THREE.CircleGeometry(0.34, 20)),
      track(
        new THREE.MeshPhysicalMaterial({
          color: '#F59E0B',
          emissive: '#D97706',
          emissiveIntensity: 0.58,
          roughness: 0.14,
          clearcoat: 0.9,
        }),
      ),
    );
    soup.rotation.x = -Math.PI / 2;
    soup.position.y = 0.85;
    const ladle = new THREE.Mesh(track(new THREE.CylinderGeometry(0.02, 0.02, 0.55, 10)), woodMat);
    ladle.position.set(0.14, 0.95, 0);
    ladle.rotation.z = -0.5;
    group.add(brazier, pot, soup, ladle);
    aromaOrigin.set(0, 0.95, 0);
  } else if (storyPropType === 'tea_table') {
    const top = new THREE.Mesh(track(new THREE.CylinderGeometry(0.62, 0.62, 0.07, 24)), woodMat);
    top.position.y = 0.72;
    const leg = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.14, 0.72, 16)), darkMat);
    leg.position.y = 0.36;
    const teapot = new THREE.Mesh(track(new THREE.SphereGeometry(0.14, 18, 14)), ceramicMat);
    teapot.position.set(-0.1, 0.88, 0);
    const teapotLid = new THREE.Mesh(track(new THREE.SphereGeometry(0.055, 12, 10)), brassMat);
    teapotLid.position.set(-0.1, 1.0, 0);
    const cupA = new THREE.Mesh(track(new THREE.CylinderGeometry(0.06, 0.045, 0.09, 14)), ceramicMat);
    cupA.position.set(0.18, 0.8, 0.12);
    const pastryPlate = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.14, 0.03, 18)), accentMat);
    pastryPlate.position.set(0.12, 0.77, -0.18);
    const cake = new THREE.Mesh(track(new THREE.CylinderGeometry(0.1, 0.11, 0.1, 16)), brassMat);
    cake.position.set(0.12, 0.83, -0.18);
    group.add(top, leg, teapot, teapotLid, cupA, pastryPlate, cake);
    aromaOrigin.set(0.02, 0.96, -0.05);
  } else if (storyPropType === 'food_stall') {
    const counter = new THREE.Mesh(track(new THREE.BoxGeometry(1.5, 0.85, 0.75)), woodMat);
    counter.position.y = 0.425;
    const postL = new THREE.Mesh(track(new THREE.CylinderGeometry(0.05, 0.05, 2.0, 12)), woodMat);
    postL.position.set(-0.68, 1.0, 0.3);
    const postR = postL.clone();
    postR.position.x = 0.68;
    const awning = new THREE.Mesh(track(new THREE.BoxGeometry(1.65, 0.12, 0.95)), accentMat);
    awning.position.set(0, 1.95, 0.08);
    awning.rotation.x = 0.18;
    const bowl = new THREE.Mesh(track(new THREE.CylinderGeometry(0.16, 0.09, 0.13, 16)), ceramicMat);
    bowl.position.set(0, 0.91, 0.12);
    group.add(counter, postL, postR, awning, bowl);
    aromaOrigin.set(0, 1.02, 0.12);
  } else if (storyPropType === 'flower_cart') {
    const bed = new THREE.Mesh(track(new THREE.BoxGeometry(1.15, 0.35, 0.7)), woodMat);
    bed.position.y = 0.45;
    const wheelL = new THREE.Mesh(track(new THREE.TorusGeometry(0.24, 0.04, 10, 20)), darkMat);
    wheelL.position.set(-0.52, 0.24, 0.38);
    const wheelR = wheelL.clone();
    wheelR.position.x = 0.52;
    group.add(bed, wheelL, wheelR);
    const bloomColors = ['#F472B6', '#FBBF24', '#A78BFA', '#FB7185', '#34D399'];
    for (let i = 0; i < 8; i++) {
      const bloom = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.14, 14, 12)),
        track(
          new THREE.MeshPhysicalMaterial({
            color: bloomColors[i % bloomColors.length],
            roughness: 0.45,
            sheen: 0.6,
          }),
        ),
      );
      bloom.scale.set(1.1, 0.8, 1.1);
      bloom.position.set(-0.36 + (i % 4) * 0.24, 0.72 + Math.floor(i / 4) * 0.12, (Math.floor(i / 4) - 0.5) * 0.26);
      group.add(bloom);
    }
    aromaOrigin.set(0, 0.9, 0);
  } else if (storyPropType === 'compass_pedestal') {
    const ped = new THREE.Mesh(track(new THREE.CylinderGeometry(0.28, 0.38, 0.9, 16)), darkMat);
    ped.position.y = 0.45;
    const ring = new THREE.Mesh(track(new THREE.TorusGeometry(0.28, 0.035, 10, 26)), brassMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 1.05;
    const needle = new THREE.Mesh(track(new THREE.OctahedronGeometry(0.16, 0)), accentMat);
    needle.position.y = 1.12;
    spinPart = needle;
    group.add(ped, ring, needle);
    aromaOrigin.set(0, 1.2, 0);
  } else if (storyPropType === 'bookshelf') {
    const frame = new THREE.Mesh(track(new THREE.BoxGeometry(1.15, 1.65, 0.38)), woodMat);
    frame.position.y = 0.825;
    group.add(frame);
    const bookColors = ['#EF4444', '#3B82F6', '#10B981', '#F59E0B', '#8B5CF6'];
    for (let row = 0; row < 3; row++) {
      for (let b = 0; b < 5; b++) {
        const book = new THREE.Mesh(
          track(new THREE.BoxGeometry(0.14, 0.34, 0.26)),
          track(new THREE.MeshStandardMaterial({ color: bookColors[(row + b) % bookColors.length], roughness: 0.65 })),
        );
        book.position.set(-0.36 + b * 0.18, 0.38 + row * 0.48, 0.1);
        group.add(book);
      }
    }
    aromaOrigin.set(0, 1.35, 0.1);
  } else if (storyPropType === 'guitar_stage') {
    const stool = new THREE.Mesh(track(new THREE.CylinderGeometry(0.24, 0.28, 0.52, 16)), woodMat);
    stool.position.y = 0.26;
    const body = new THREE.Mesh(track(new THREE.SphereGeometry(0.24, 18, 14)), brassMat);
    body.scale.set(1, 1.25, 0.35);
    body.position.set(0.12, 0.72, 0.1);
    const neck = new THREE.Mesh(track(new THREE.BoxGeometry(0.06, 0.55, 0.04)), darkMat);
    neck.position.set(0.12, 1.15, 0.1);
    group.add(stool, body, neck);
    aromaOrigin.set(0.1, 1.1, 0.1);
  } else if (storyPropType === 'desk_reading') {
    const deskTop = new THREE.Mesh(track(new THREE.BoxGeometry(1.35, 0.08, 0.72)), woodMat);
    deskTop.position.y = 0.76;
    group.add(deskTop);
    [
      [-0.56, -0.28],
      [0.56, -0.28],
      [-0.56, 0.28],
      [0.56, 0.28],
    ].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(track(new THREE.CylinderGeometry(0.038, 0.032, 0.76, 10)), woodMat);
      leg.position.set(lx, 0.38, lz);
      group.add(leg);
    });
    const blotter = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.62, 0.012, 0.4)),
      track(new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.85 })),
    );
    blotter.position.set(-0.08, 0.805, 0.05);
    const letterTex = track(createHandPropTexture('letter'));
    const letterPad = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.24, 0.015, 0.3)),
      track(new THREE.MeshStandardMaterial({ map: letterTex, roughness: 0.82 })),
    );
    letterPad.position.set(-0.08, 0.815, 0.05);
    const lampBase = new THREE.Mesh(track(new THREE.CylinderGeometry(0.09, 0.11, 0.05, 14)), brassMat);
    lampBase.position.set(0.42, 0.825, -0.16);
    const lampStem = new THREE.Mesh(track(new THREE.CylinderGeometry(0.02, 0.02, 0.34, 10)), brassMat);
    lampStem.position.set(0.42, 1.0, -0.16);
    const lampShade = new THREE.Mesh(
      track(new THREE.ConeGeometry(0.16, 0.14, 16)),
      track(
        new THREE.MeshStandardMaterial({
          color: '#FDE68A',
          emissive: '#F59E0B',
          emissiveIntensity: 0.85,
          roughness: 0.35,
        }),
      ),
    );
    lampShade.position.set(0.42, 1.18, -0.16);
    group.add(blotter, letterPad, lampBase, lampStem, lampShade);
    aromaOrigin.set(-0.08, 1.0, 0.05);
  }

  group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  return {
    group,
    spinPart,
    aromaOrigin,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}

export interface SensoryFxSystem {
  group: THREE.Group;
  update: (timeSec: number, deltaSec: number) => void;
  dispose: () => void;
}

export function createSensoryFx3D(
  effectType: SensoryEffectType,
  originWorld: THREE.Vector3,
): SensoryFxSystem {
  const group = new THREE.Group();
  group.position.copy(originWorld);
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(d: T): T => {
    disposables.push(d);
    return d;
  };

  interface ParticleNode {
    mesh: THREE.Mesh;
    phase: number;
    speed: number;
    radius: number;
    maxHeight: number;
    baseScale: number;
  }

  const nodes: ParticleNode[] = [];
  const isAroma = effectType === 'aroma_steam' || effectType === 'flower_scent';
  const count = isAroma ? 18 : 14;

  for (let i = 0; i < count; i++) {
    let geo: THREE.BufferGeometry;
    let colorHex = '#FEF3C7';
    let opacity = 0.55;

    if (effectType === 'aroma_steam') {
      // Soft curling aroma puffs & translucent scent rings
      geo =
        i % 3 === 0
          ? track(new THREE.TorusGeometry(0.12, 0.032, 8, 16))
          : track(new THREE.SphereGeometry(0.11, 10, 10));
      colorHex = i % 2 === 0 ? '#FEF9C3' : '#FDE68A';
      opacity = 0.42;
    } else if (effectType === 'flower_scent') {
      geo =
        i % 2 === 0
          ? track(new THREE.SphereGeometry(0.085, 8, 8))
          : track(new THREE.OctahedronGeometry(0.075, 0));
      colorHex = i % 2 === 0 ? '#F9A8D4' : '#FDE047';
      opacity = 0.65;
    } else if (effectType === 'musical_notes') {
      geo = track(new THREE.OctahedronGeometry(0.09, 0));
      colorHex = i % 2 === 0 ? '#38BDF8' : '#FBBF24';
      opacity = 0.85;
    } else if (effectType === 'ember_glow') {
      geo = track(new THREE.SphereGeometry(0.06, 6, 6));
      colorHex = i % 2 === 0 ? '#FB923C' : '#FDE047';
      opacity = 0.9;
    } else {
      geo = track(new THREE.OctahedronGeometry(0.08, 0));
      colorHex = '#FDE047';
      opacity = 0.85;
    }

    const mat = track(
      new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity,
        depthWrite: false,
      }),
    );
    const mesh = new THREE.Mesh(geo, mat);
    if (effectType === 'aroma_steam' && i % 3 === 0) {
      mesh.rotation.x = Math.PI / 2;
    }
    group.add(mesh);

    nodes.push({
      mesh,
      phase: (i / count) * Math.PI * 2,
      speed: isAroma ? 0.32 + (i % 4) * 0.06 : 0.45 + (i % 3) * 0.08,
      radius: 0.16 + (i % 5) * 0.11,
      maxHeight: isAroma ? 2.4 : 2.1,
      baseScale: 0.75 + (i % 3) * 0.25,
    });
  }

  const update = (timeSec: number, deltaSec: number) => {
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      const life = ((timeSec * n.speed + n.phase / (Math.PI * 2)) % 1 + 1) % 1;
      const y = life * n.maxHeight;
      const swirl = timeSec * 1.9 + n.phase + life * 3.4;
      const spread = n.radius * (0.6 + life * 1.6);

      n.mesh.position.set(Math.cos(swirl) * spread, y, Math.sin(swirl) * spread);
      n.mesh.rotation.y += deltaSec * 1.4;

      // Expand & gently fade as aroma/scent disperses upward
      const s = n.baseScale * (isAroma ? 0.7 + life * 1.2 : 1.0 - life * 0.3);
      n.mesh.scale.setScalar(s);

      const mat = n.mesh.material as THREE.MeshBasicMaterial;
      const fadeIn = Math.min(1, life * 4);
      const fadeOut = Math.max(0, 1 - Math.max(0, life - 0.55) / 0.45);
      mat.opacity = (isAroma ? 0.48 : 0.85) * fadeIn * fadeOut;
    }
  };

  const dispose = () => {
    for (const d of disposables) d.dispose();
  };

  return { group, update, dispose };
}
