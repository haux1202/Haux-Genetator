import * as THREE from 'three';
import type {
  CharacterAction,
  CharacterExpression,
  CharacterPreset,
  OutfitStyle,
  StylePresetId,
} from '../types';
import {
  createContactShadowTexture,
  createFaceSkinTexture,
  createHairTexture,
  createHandPropTexture,
  createIrisTexture,
  createOutfitPatternTexture,
  getStyleMaterialTuning,
} from './materials';

export type CharacterPoseMode =
  | CharacterAction
  | 'interact_reach'
  | 'interact_inspect'
  | 'interact_sit';

export interface CharacterRig3D {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  pelvis: THREE.Group;
  torso: THREE.Group;
  neck: THREE.Group;
  head: THREE.Group;
  leftShoulder: THREE.Group;
  leftElbow: THREE.Group;
  rightShoulder: THREE.Group;
  rightElbow: THREE.Group;
  handPropSocket: THREE.Group;
  leftHip: THREE.Group;
  leftKnee: THREE.Group;
  rightHip: THREE.Group;
  rightKnee: THREE.Group;
  eyelidL: THREE.Mesh;
  eyelidR: THREE.Mesh;
  eyebrowL: THREE.Mesh;
  eyebrowR: THREE.Mesh;
  mouth: THREE.Mesh;
  tail?: THREE.Group;
  cape?: THREE.Mesh;
  contactShadow: THREE.Mesh;
  currentPropName: string;
  dispose: () => void;
}

function buildHandProp3D(propLabel: string): THREE.Group {
  const g = new THREE.Group();
  const label = (propLabel || 'none').toLowerCase();
  if (label === 'none') return g;

  if (label === 'lantern') {
    const brass = new THREE.MeshStandardMaterial({
      color: '#D97706',
      metalness: 0.72,
      roughness: 0.28,
    });
    const glow = new THREE.MeshStandardMaterial({
      color: '#FEF3C7',
      emissive: '#F59E0B',
      emissiveIntensity: 1.45,
      roughness: 0.2,
    });
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.08, 14), brass);
    cap.position.y = 0.08;
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.065, 0.14, 14), glow);
    core.position.y = -0.02;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.095, 0.04, 14), brass);
    base.position.y = -0.1;
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.012, 8, 18, Math.PI), brass);
    handle.position.y = 0.12;
    g.add(cap, core, base, handle);
    g.position.set(0, -0.1, 0.08);
  } else if (label === 'rocket') {
    const hullMat = new THREE.MeshPhysicalMaterial({
      color: '#F8FAFC',
      metalness: 0.35,
      roughness: 0.25,
      clearcoat: 0.6,
    });
    const redMat = new THREE.MeshStandardMaterial({ color: '#EF4444', roughness: 0.35 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 0.22, 16), hullMat);
    const nose = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.1, 16), redMat);
    nose.position.y = 0.16;
    const finA = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.08, 0.12), redMat);
    finA.position.set(0, -0.08, 0.05);
    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.04, 0.09, 12),
      new THREE.MeshBasicMaterial({ color: '#FBBF24' }),
    );
    flame.rotation.x = Math.PI;
    flame.position.y = -0.15;
    g.add(body, nose, finA, flame);
    g.rotation.z = -0.35;
    g.position.set(0.02, 0.04, 0.08);
  } else if (label === 'book') {
    const tex = createHandPropTexture('book', '#3B82F6');
    const cover = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.26, 0.048),
      new THREE.MeshStandardMaterial({ color: '#1D4ED8', roughness: 0.55 }),
    );
    const pageFace = new THREE.Mesh(
      new THREE.PlaneGeometry(0.19, 0.23),
      new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }),
    );
    pageFace.position.z = 0.026;
    const clasp = new THREE.Mesh(
      new THREE.BoxGeometry(0.036, 0.055, 0.06),
      new THREE.MeshStandardMaterial({ color: '#FBBF24', metalness: 0.7, roughness: 0.3 }),
    );
    clasp.position.x = 0.1;
    g.add(cover, pageFace, clasp);
    g.rotation.set(-0.4, 0.22, 0.12);
    g.position.set(0.01, 0.02, 0.1);
  } else if (label === 'gear') {
    const steel = new THREE.MeshStandardMaterial({
      color: '#CBD5E1',
      metalness: 0.85,
      roughness: 0.22,
    });
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.028, 12, 22), steel);
    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.045, 14), steel);
    hub.rotation.x = Math.PI / 2;
    g.add(rim, hub);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.04, 0.04), steel);
      tooth.position.set(Math.cos(a) * 0.135, Math.sin(a) * 0.135, 0);
      tooth.rotation.z = a;
      g.add(tooth);
    }
    g.position.set(0, 0.02, 0.08);
  } else if (label === 'leaf') {
    const leafMat = new THREE.MeshPhysicalMaterial({
      color: '#22C55E',
      roughness: 0.52,
      sheen: 0.45,
      side: THREE.DoubleSide,
    });
    const blade = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), leafMat);
    blade.scale.set(0.75, 1.35, 0.18);
    const stem = new THREE.Mesh(
      new THREE.CylinderGeometry(0.01, 0.014, 0.16, 8),
      new THREE.MeshStandardMaterial({ color: '#15803D', roughness: 0.8 }),
    );
    stem.position.y = -0.14;
    g.add(blade, stem);
    g.rotation.z = -0.4;
    g.position.set(0.02, 0.04, 0.06);
  } else if (label === 'letter') {
    const letterTex = createHandPropTexture('letter');
    const paperMat = new THREE.MeshStandardMaterial({
      map: letterTex,
      roughness: 0.82,
    });
    const envMat = new THREE.MeshStandardMaterial({ color: '#FDE68A', roughness: 0.78 });
    const sealMat = new THREE.MeshPhysicalMaterial({
      color: '#DC2626',
      roughness: 0.28,
      clearcoat: 0.5,
    });
    const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.29, 0.014), paperMat);
    const fold = new THREE.Mesh(new THREE.BoxGeometry(0.245, 0.08, 0.02), envMat);
    fold.position.y = -0.105;
    const seal = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.012, 14), sealMat);
    seal.rotation.x = Math.PI / 2;
    seal.position.set(0.045, -0.065, 0.012);
    g.add(sheet, fold, seal);
    g.rotation.set(-0.42, -0.25, 0.06);
    g.position.set(-0.04, 0.04, 0.11);
  } else if (label === 'phone') {
    const phoneTex = createHandPropTexture('phone', '#38BDF8');
    const chassis = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.215, 0.016),
      new THREE.MeshPhysicalMaterial({
        color: '#0F172A',
        metalness: 0.78,
        roughness: 0.2,
        clearcoat: 0.6,
      }),
    );
    const screen = new THREE.Mesh(
      new THREE.PlaneGeometry(0.104, 0.192),
      new THREE.MeshStandardMaterial({
        map: phoneTex,
        emissiveMap: phoneTex,
        emissive: new THREE.Color('#FFFFFF'),
        emissiveIntensity: 0.92,
        roughness: 0.1,
      }),
    );
    screen.position.z = 0.009;
    const camBump = new THREE.Mesh(
      new THREE.BoxGeometry(0.036, 0.042, 0.006),
      new THREE.MeshStandardMaterial({ color: '#1E293B', metalness: 0.85, roughness: 0.2 }),
    );
    camBump.position.set(-0.028, 0.068, -0.01);
    const camLens = new THREE.Mesh(
      new THREE.CylinderGeometry(0.01, 0.01, 0.008, 12),
      new THREE.MeshPhysicalMaterial({ color: '#38BDF8', roughness: 0.05, clearcoat: 1 }),
    );
    camLens.rotation.x = Math.PI / 2;
    camLens.position.set(-0.028, 0.072, -0.013);
    g.add(chassis, screen, camBump, camLens);
    g.rotation.set(-0.55, -0.2, 0.04);
    g.position.set(-0.03, 0.04, 0.1);
  } else if (label === 'cup') {
    const ceramic = new THREE.MeshPhysicalMaterial({
      color: '#FAF8F5',
      roughness: 0.18,
      clearcoat: 0.65,
    });
    const tea = new THREE.MeshStandardMaterial({ color: '#B45309', roughness: 0.12 });
    const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.055, 0.11, 16), ceramic);
    const liquid = new THREE.Mesh(new THREE.CircleGeometry(0.058, 16), tea);
    liquid.rotation.x = -Math.PI / 2;
    liquid.position.y = 0.046;
    const ear = new THREE.Mesh(new THREE.TorusGeometry(0.035, 0.01, 10, 16, Math.PI), ceramic);
    ear.rotation.z = -Math.PI / 2;
    ear.position.set(0.068, 0, 0);
    const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.07, 0.018, 16), ceramic);
    saucer.position.y = -0.062;
    g.add(mug, liquid, ear, saucer);
    g.position.set(0, 0.03, 0.09);
  } else if (label === 'map') {
    const mapTex = createHandPropTexture('map');
    const scrollMat = new THREE.MeshStandardMaterial({ map: mapTex, roughness: 0.85 });
    const rodMat = new THREE.MeshStandardMaterial({ color: '#78350F', roughness: 0.65 });
    const sheet = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.24, 0.012), scrollMat);
    const rodTop = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.34, 10), rodMat);
    rodTop.rotation.z = Math.PI / 2;
    rodTop.position.y = 0.12;
    const rodBot = rodTop.clone();
    rodBot.position.y = -0.12;
    g.add(sheet, rodTop, rodBot);
    g.rotation.set(-0.45, -0.2, 0);
    g.position.set(-0.05, 0.03, 0.11);
  } else {
    const starMat = new THREE.MeshStandardMaterial({
      color: '#FDE047',
      emissive: '#F59E0B',
      emissiveIntensity: 0.85,
      metalness: 0.4,
      roughness: 0.25,
    });
    const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), starMat);
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.14, 0.012, 10, 24), starMat);
    g.add(core, ring);
    g.position.set(0, 0.05, 0.08);
  }

  g.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      obj.castShadow = true;
    }
  });
  return g;
}

export function createCharacterRig3D(
  preset: CharacterPreset,
  stylePresetId: StylePresetId,
  propLabel = 'none',
): CharacterRig3D {
  const root = new THREE.Group();
  root.name = 'CharacterRigRoot';

  const tuning = getStyleMaterialTuning(stylePresetId);
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const isHuman = preset.species === 'boy' || preset.species === 'girl';

  // Warm Pixar subsurface-look skin material for head (with subtle blush + freckles) & body
  const faceSkinTex = track(createFaceSkinTexture(preset.skinColor, isHuman));
  const faceSkinMat = track(
    new THREE.MeshPhysicalMaterial({
      map: faceSkinTex,
      roughness: preset.species === 'robot' ? 0.24 : tuning.skinRoughness,
      metalness: preset.species === 'robot' ? 0.55 : 0.01,
      sheen: preset.species === 'robot' ? 0 : 0.46,
      sheenRoughness: 0.68,
      sheenColor: new THREE.Color('#FF9F89'),
      clearcoat: preset.species === 'robot' ? 0.8 : 0.12,
      clearcoatRoughness: 0.42,
    }),
  );

  const skinMat = track(
    new THREE.MeshPhysicalMaterial({
      color: preset.skinColor,
      roughness: preset.species === 'robot' ? 0.24 : tuning.skinRoughness,
      metalness: preset.species === 'robot' ? 0.55 : 0.01,
      sheen: preset.species === 'robot' ? 0 : 0.44,
      sheenRoughness: 0.7,
      sheenColor: new THREE.Color('#FF9F89'),
      clearcoat: preset.species === 'robot' ? 0.8 : 0.1,
      clearcoatRoughness: 0.42,
    }),
  );

  const hairTex = track(createHairTexture(preset.hairColor));
  const hairSheenColor = new THREE.Color(preset.hairColor).lerp(new THREE.Color('#FFE4CA'), 0.38);
  const hairMat = track(
    new THREE.MeshPhysicalMaterial({
      map: preset.species === 'robot' ? null : hairTex,
      color: preset.species === 'robot' ? preset.hairColor : '#FFFFFF',
      roughness: preset.species === 'robot' ? 0.25 : 0.52,
      metalness: preset.species === 'robot' ? 0.65 : 0.04,
      sheen: preset.species === 'robot' ? 0 : 0.68,
      sheenRoughness: 0.42,
      sheenColor: hairSheenColor,
    }),
  );

  const outfitStyle: OutfitStyle = preset.outfit ?? 'casual_knit';
  const outfitTex = track(
    createOutfitPatternTexture(
      outfitStyle,
      preset.primaryColor,
      preset.secondaryColor,
      preset.accentColor,
    ),
  );
  const primaryMat = track(
    new THREE.MeshPhysicalMaterial({
      map: preset.species === 'robot' ? null : outfitTex,
      color: preset.species === 'robot' ? preset.primaryColor : '#FFFFFF',
      roughness: preset.species === 'robot' ? 0.22 : tuning.clothRoughness,
      metalness: preset.species === 'robot' ? 0.65 : 0.03,
      sheen: preset.species === 'robot' ? 0 : tuning.sheen,
      sheenRoughness: 0.65,
      sheenColor: new THREE.Color('#FFFFFF'),
      clearcoat: preset.species === 'robot' ? 0.7 : 0.04,
    }),
  );

  const secondaryMat = track(
    new THREE.MeshPhysicalMaterial({
      color: preset.secondaryColor,
      roughness: 0.74,
      metalness: preset.species === 'robot' ? 0.5 : 0.05,
      sheen: 0.35,
    }),
  );

  const accentMat = track(
    new THREE.MeshPhysicalMaterial({
      color: preset.accentColor,
      roughness: 0.34,
      metalness: 0.28,
      clearcoat: 0.25,
    }),
  );

  const pantsHex =
    outfitStyle === 'school_uniform'
      ? '#1E3A8A'
      : outfitStyle === 'doctor_coat'
        ? '#334155'
        : outfitStyle === 'mechanic_overall'
          ? '#1E3A5F'
          : outfitStyle === 'traditional_batik'
            ? '#292524'
            : '#1E293B';
  const pantsMat = track(
    new THREE.MeshPhysicalMaterial({
      color: pantsHex,
      roughness: 0.84,
      metalness: 0.03,
      sheen: 0.25,
    }),
  );

  const shoeMat = track(
    new THREE.MeshPhysicalMaterial({
      color: outfitStyle === 'traditional_batik' ? '#451A03' : '#0F172A',
      roughness: 0.38,
      metalness: 0.12,
      clearcoat: 0.2,
    }),
  );

  const soleMat = track(
    new THREE.MeshStandardMaterial({
      color: '#F1F5F9',
      roughness: 0.62,
      metalness: 0.04,
    }),
  );

  // Soft Ground Contact Shadow
  const shadowTex = track(createContactShadowTexture());
  const shadowMat = track(
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.64,
    }),
  );
  const contactShadow = new THREE.Mesh(track(new THREE.PlaneGeometry(1.15, 1.15)), shadowMat);
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.015;
  root.add(contactShadow);

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  // Pelvis — organic sculpted hip/pelvis bridge (no protruding sideways capsule!)
  const pelvis = new THREE.Group();
  pelvis.position.y = 0.86;
  bodyPivot.add(pelvis);

  const hipProfile = [
    new THREE.Vector2(0.01, -0.095),
    new THREE.Vector2(0.115, -0.075),
    new THREE.Vector2(0.175, -0.025),
    new THREE.Vector2(0.186, 0.045),
    new THREE.Vector2(0.176, 0.11),
    new THREE.Vector2(0.08, 0.13),
    new THREE.Vector2(0.01, 0.135),
  ];
  const hipMesh = new THREE.Mesh(
    track(new THREE.LatheGeometry(hipProfile, 24)),
    pantsMat,
  );
  hipMesh.scale.set(1.06, 1.0, 0.78);
  pelvis.add(hipMesh);

  // Seamless Sculpted Belt & Sash (or Batik sash / Mechanic tool belt)
  const beltMesh = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.186, 0.192, 0.052, 24)),
    outfitStyle === 'traditional_batik' ? accentMat : secondaryMat,
  );
  beltMesh.scale.set(1.06, 1.0, 0.78);
  beltMesh.position.y = 0.095;
  pelvis.add(beltMesh);

  const beltBuckle = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.078, 0.056, 0.028)),
    accentMat,
  );
  beltBuckle.position.set(0, 0.095, 0.15);
  pelvis.add(beltBuckle);

  // Articulated Sculpted Legs (LatheGeometry thigh + seamless knee + LatheGeometry calf/trouser)
  const thighProfile = [
    new THREE.Vector2(0.064, -0.375),
    new THREE.Vector2(0.068, -0.29),
    new THREE.Vector2(0.078, -0.17),
    new THREE.Vector2(0.088, -0.05),
    new THREE.Vector2(0.082, 0.03),
    new THREE.Vector2(0.005, 0.068),
  ];
  const shinProfile = [
    new THREE.Vector2(0.053, -0.37),
    new THREE.Vector2(0.059, -0.27),
    new THREE.Vector2(0.072, -0.15),
    new THREE.Vector2(0.07, -0.05),
    new THREE.Vector2(0.064, 0.02),
    new THREE.Vector2(0.005, 0.058),
  ];
  const thighGeo = track(new THREE.LatheGeometry(thighProfile, 20));
  const shinGeo = track(new THREE.LatheGeometry(shinProfile, 20));

  const buildLeg = (side: -1 | 1) => {
    const hip = new THREE.Group();
    hip.position.set(side * 0.112, -0.015, 0);
    pelvis.add(hip);

    const thigh = new THREE.Mesh(thighGeo, pantsMat);
    hip.add(thigh);

    const knee = new THREE.Group();
    knee.position.y = -0.345;
    hip.add(knee);

    const shin = new THREE.Mesh(shinGeo, pantsMat);
    knee.add(shin);

    // Subtle sport stripe on trouser leg if tracksuit
    if (outfitStyle === 'sport_tracksuit') {
      const stripe = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.016, 0.31, 0.032)),
        accentMat,
      );
      stripe.position.set(side * 0.074, -0.18, 0);
      hip.add(stripe);
    }

    const footGroup = new THREE.Group();
    footGroup.position.set(0, -0.375, 0.044);
    knee.add(footGroup);

    const sole = new THREE.Mesh(
      track(new THREE.CapsuleGeometry(0.07, 0.11, 8, 14)),
      soleMat,
    );
    sole.rotation.x = Math.PI / 2;
    sole.scale.set(1.08, 1.0, 0.44);
    sole.position.set(0, -0.038, 0.012);
    footGroup.add(sole);

    const upperShoe = new THREE.Mesh(
      track(new THREE.CapsuleGeometry(0.068, 0.108, 10, 14)),
      shoeMat,
    );
    upperShoe.rotation.x = Math.PI / 2;
    upperShoe.position.set(0, 0.01, 0.01);
    footGroup.add(upperShoe);

    const shoeCollar = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.068, 0.074, 0.07, 16)),
      accentMat,
    );
    shoeCollar.position.set(0, 0.04, -0.044);
    footGroup.add(shoeCollar);

    return { hip, knee };
  };

  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  // Seamless Sculpted Torso Silhouette (organic ribcage -> tapered waist -> shoulder slope, ZERO blocky tubes!)
  const torso = new THREE.Group();
  torso.position.y = 0.095;
  pelvis.add(torso);

  const torsoProfile = [
    new THREE.Vector2(0.01, -0.02),
    new THREE.Vector2(0.188, -0.01),
    new THREE.Vector2(0.194, 0.07),
    new THREE.Vector2(0.184, 0.17), // subtle natural waist taper
    new THREE.Vector2(0.202, 0.29), // ribcage fullness
    new THREE.Vector2(0.218, 0.41), // upper chest
    new THREE.Vector2(0.206, 0.49), // rounded shoulder slope
    new THREE.Vector2(0.135, 0.545), // trapezius into neck collar
    new THREE.Vector2(0.085, 0.56),
    new THREE.Vector2(0.01, 0.56),
  ];
  const torsoMesh = new THREE.Mesh(
    track(new THREE.LatheGeometry(torsoProfile, 28)),
    primaryMat,
  );
  torsoMesh.scale.set(1.06, 1.0, 0.78);
  torso.add(torsoMesh);

  // Soft Knit / Shirt Collar Ring
  const outerCollar = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.114, 0.028, 12, 26)),
    outfitStyle === 'doctor_coat' ? secondaryMat : primaryMat,
  );
  outerCollar.rotation.x = Math.PI / 2 + 0.08;
  outerCollar.position.set(0, 0.535, 0.008);
  torso.add(outerCollar);

  const innerCollar = new THREE.Mesh(
    track(new THREE.TorusGeometry(0.094, 0.016, 10, 22)),
    outfitStyle === 'school_uniform' ? accentMat : secondaryMat,
  );
  innerCollar.rotation.x = Math.PI / 2 + 0.08;
  innerCollar.position.set(0, 0.546, 0.012);
  torso.add(innerCollar);

  // Authentic 3D Garment Layers & Outfits (Jacket, School Uniform, Doctor Coat, Overalls, Batik, Cafe Apron)
  if (outfitStyle === 'jacket_denim') {
    const tShirtMat = track(
      new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.78 }),
    );
    const shirtFront = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.12, 0.11, 0.47, 16, 1, false, -0.5, 1.0)),
      tShirtMat,
    );
    shirtFront.position.set(0, 0.27, 0.068);
    torso.add(shirtFront);
    [-1, 1].forEach((side) => {
      const lapel = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.055, 0.34, 0.032)),
        primaryMat,
      );
      lapel.position.set(side * 0.085, 0.31, 0.155);
      lapel.rotation.z = side * 0.08;
      const pocket = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.075, 0.07, 0.018)),
        secondaryMat,
      );
      pocket.position.set(side * 0.11, 0.31, 0.168);
      torso.add(lapel, pocket);
    });
  } else if (outfitStyle === 'school_uniform') {
    const tie = new THREE.Mesh(
      track(new THREE.ConeGeometry(0.036, 0.23, 6)),
      accentMat,
    );
    tie.rotation.x = Math.PI;
    tie.scale.set(1.0, 1.0, 0.35);
    tie.position.set(0, 0.39, 0.172);
    const vestTrim = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.202, 0.194, 0.32, 22, 1, true, -Math.PI * 0.65, Math.PI * 1.3)),
      secondaryMat,
    );
    vestTrim.scale.set(1.05, 1.0, 0.79);
    vestTrim.position.set(0, 0.22, 0.002);
    const crest = new THREE.Mesh(
      track(new THREE.CircleGeometry(0.032, 16)),
      accentMat,
    );
    crest.position.set(0.098, 0.37, 0.168);
    torso.add(tie, vestTrim, crest);
  } else if (outfitStyle === 'doctor_coat') {
    // Crisp lower lab coat skirt + stethoscope draped around neck + clipboard pocket pen
    const coatSkirt = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.196, 0.242, 0.34, 24, 1, false, -Math.PI * 0.75, Math.PI * 1.5)),
      primaryMat,
    );
    coatSkirt.scale.set(1.06, 1.0, 0.8);
    coatSkirt.position.set(0, -0.1, 0);
    coatSkirt.rotation.y = Math.PI * 0.25;
    torso.add(coatSkirt);

    const stethoMat = track(
      new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.4, metalness: 0.35 }),
    );
    const chromeMat = track(
      new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.18, metalness: 0.85 }),
    );
    const stethoTube = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.135, 0.013, 10, 22, Math.PI * 1.25)),
      stethoMat,
    );
    stethoTube.rotation.set(Math.PI * 0.35, 0, Math.PI * 0.9);
    stethoTube.position.set(0, 0.48, 0.055);
    const bell = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.026, 0.026, 0.016, 14)),
      chromeMat,
    );
    bell.rotation.x = Math.PI / 2;
    bell.position.set(0.075, 0.32, 0.172);
    const redCrossV = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.02, 0.06, 0.012)),
      track(new THREE.MeshStandardMaterial({ color: '#EF4444', roughness: 0.4 })),
    );
    const redCrossH = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.06, 0.02, 0.012)),
      redCrossV.material,
    );
    redCrossV.position.set(-0.1, 0.36, 0.168);
    redCrossH.position.set(-0.1, 0.36, 0.168);
    torso.add(stethoTube, bell, redCrossV, redCrossH);
  } else if (outfitStyle === 'mechanic_overall') {
    const bib = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.24, 0.26, 0.045)),
      primaryMat,
    );
    bib.position.set(0, 0.25, 0.148);
    const bibPocket = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.12, 0.085, 0.022)),
      accentMat,
    );
    bibPocket.position.set(0, 0.27, 0.17);
    torso.add(bib, bibPocket);
    [-1, 1].forEach((side) => {
      const strap = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.042, 0.24, 0.22)),
        secondaryMat,
      );
      strap.position.set(side * 0.1, 0.41, 0.02);
      torso.add(strap);
    });
    // Holstered wrench on hip
    const wrench = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.028, 0.16, 0.016)),
      track(new THREE.MeshStandardMaterial({ color: '#CBD5E1', metalness: 0.82, roughness: 0.25 })),
    );
    wrench.position.set(0.21, 0.04, 0.03);
    wrench.rotation.z = -0.18;
    torso.add(wrench);
  } else if (outfitStyle === 'apron_cafe') {
    const apronMat = track(
      new THREE.MeshPhysicalMaterial({ color: '#FEF3C7', roughness: 0.85, sheen: 0.4 }),
    );
    const apronFront = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.26, 0.5, 0.036)),
      apronMat,
    );
    apronFront.position.set(0, 0.12, 0.152);
    const apronPocket = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.15, 0.1, 0.018)),
      accentMat,
    );
    apronPocket.position.set(0, 0.06, 0.17);
    torso.add(apronFront, apronPocket);
  } else if (outfitStyle === 'traditional_batik') {
    const tunicSkirt = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.194, 0.224, 0.24, 24)),
      primaryMat,
    );
    tunicSkirt.scale.set(1.06, 1.0, 0.8);
    tunicSkirt.position.set(0, -0.06, 0);
    const goldPlacket = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.046, 0.42, 0.018)),
      accentMat,
    );
    goldPlacket.position.set(0, 0.28, 0.165);
    torso.add(tunicSkirt, goldPlacket);
  } else if (outfitStyle === 'sport_tracksuit') {
    const zipLine = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.018, 0.48, 0.016)),
      accentMat,
    );
    zipLine.position.set(0, 0.27, 0.168);
    torso.add(zipLine);
  }

  // Backpack or Explorer Cape
  let cape: THREE.Mesh | undefined;
  if (preset.accessory === 'cape') {
    const capeGeo = track(
      new THREE.CylinderGeometry(
        0.19,
        0.34,
        0.72,
        16,
        1,
        true,
        Math.PI * 0.72,
        Math.PI * 0.56,
      ),
    );
    const capeMat = track(
      new THREE.MeshPhysicalMaterial({
        color: preset.accentColor,
        roughness: 0.78,
        sheen: 0.65,
        side: THREE.DoubleSide,
      }),
    );
    cape = new THREE.Mesh(capeGeo, capeMat);
    cape.position.set(0, 0.2, -0.08);
    torso.add(cape);
  } else if (outfitStyle === 'school_uniform' || outfitStyle === 'casual_knit' || outfitStyle === 'jacket_denim') {
    const pack = new THREE.Mesh(
      track(new THREE.CapsuleGeometry(0.125, 0.15, 10, 14)),
      secondaryMat,
    );
    pack.scale.set(1.04, 1.0, 0.54);
    pack.position.set(0, 0.29, -0.185);
    const packTrim = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.18, 0.046, 0.036)),
      accentMat,
    );
    packTrim.position.set(0, 0.36, -0.25);
    torso.add(pack, packTrim);
  }

  if (preset.accessory === 'scarf') {
    const scarfRing = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.142, 0.044, 12, 24)),
      accentMat,
    );
    scarfRing.rotation.x = Math.PI / 2 + 0.12;
    scarfRing.position.set(0, 0.552, 0.01);
    const scarfTail = new THREE.Mesh(
      track(new THREE.CapsuleGeometry(0.036, 0.19, 8, 12)),
      accentMat,
    );
    scarfTail.scale.set(1.15, 1.0, 0.45);
    scarfTail.position.set(0.09, 0.41, 0.186);
    scarfTail.rotation.z = -0.18;
    torso.add(scarfRing, scarfTail);
  }

  let tail: THREE.Group | undefined;
  if (preset.species === 'cat') {
    tail = new THREE.Group();
    tail.position.set(0, 0.04, -0.19);
    pelvis.add(tail);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0.08, -0.22),
      new THREE.Vector3(0.04, 0.28, -0.34),
      new THREE.Vector3(0.02, 0.44, -0.28),
    ]);
    const tailMesh = new THREE.Mesh(
      track(new THREE.TubeGeometry(curve, 18, 0.04, 12, false)),
      hairMat,
    );
    tail.add(tailMesh);
  }

  // Seamless Sculpted Arms (LatheGeometry sleeve & tapered forearm nestled inside shoulder pocket — zero protruding balls!)
  const upperArmProfile = [
    new THREE.Vector2(0.049, -0.265),
    new THREE.Vector2(0.056, -0.21),
    new THREE.Vector2(0.06, -0.1),
    new THREE.Vector2(0.064, -0.02),
    new THREE.Vector2(0.054, 0.03),
    new THREE.Vector2(0.005, 0.058),
  ];
  const forearmProfile = [
    new THREE.Vector2(0.036, -0.245), // smooth tapered wrist
    new THREE.Vector2(0.044, -0.15),
    new THREE.Vector2(0.052, -0.05),
    new THREE.Vector2(0.048, 0.018),
    new THREE.Vector2(0.005, 0.046), // rounded interior elbow cap hidden inside sleeve
  ];
  const upperArmGeo = track(new THREE.LatheGeometry(upperArmProfile, 20));
  const forearmGeo = track(new THREE.LatheGeometry(forearmProfile, 18));

  const longSleeves =
    outfitStyle === 'doctor_coat' ||
    outfitStyle === 'jacket_denim' ||
    outfitStyle === 'sport_tracksuit' ||
    outfitStyle === 'traditional_batik';
  const forearmMat =
    preset.species === 'robot'
      ? secondaryMat
      : longSleeves
        ? primaryMat
        : skinMat;

  const buildArm = (side: -1 | 1) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.215, 0.455, 0); // recessed cleanly into torso trapezius/shoulder slope
    torso.add(shoulder);

    const upperArm = new THREE.Mesh(upperArmGeo, primaryMat);
    shoulder.add(upperArm);

    const elbow = new THREE.Group();
    elbow.position.y = -0.248;
    shoulder.add(elbow);

    const cuff = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.052, 0.011, 10, 18)),
      primaryMat,
    );
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = 0.015;
    elbow.add(cuff);

    const forearm = new THREE.Mesh(forearmGeo, forearmMat);
    elbow.add(forearm);

    const handGroup = new THREE.Group();
    handGroup.position.y = -0.242;
    elbow.add(handGroup);

    const handColorMat = preset.species === 'robot' ? accentMat : skinMat;
    const palm = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.05, 14, 14)),
      handColorMat,
    );
    palm.scale.set(0.86, 1.06, 0.7);
    handGroup.add(palm);

    const thumb = new THREE.Mesh(
      track(new THREE.CapsuleGeometry(0.016, 0.034, 6, 10)),
      handColorMat,
    );
    thumb.position.set(-side * 0.038, 0.004, 0.024);
    thumb.rotation.set(0.35, 0, side * 0.55);
    handGroup.add(thumb);

    const fingers = new THREE.Mesh(
      track(new THREE.CapsuleGeometry(0.036, 0.034, 8, 12)),
      handColorMat,
    );
    fingers.scale.set(0.94, 1.0, 0.6);
    fingers.position.set(0, -0.045, 0.008);
    handGroup.add(fingers);

    return { shoulder, elbow, hand: handGroup };
  };

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);

  const handPropSocket = new THREE.Group();
  handPropSocket.position.set(0, -0.26, 0.035);
  rightArm.elbow.add(handPropSocket);
  if (propLabel && propLabel !== 'none') {
    handPropSocket.add(buildHandProp3D(propLabel));
  }

  // Neck + Pixar Sculpted Head
  const neck = new THREE.Group();
  neck.position.y = 0.555;
  torso.add(neck);

  const neckMesh = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.072, 0.088, 0.14, 18)),
    skinMat,
  );
  neckMesh.position.y = 0.055;
  neck.add(neckMesh);

  const head = new THREE.Group();
  head.position.y = 0.245;
  neck.add(head);

  if (preset.species === 'robot') {
    const cranium = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.245, 28, 22)),
      skinMat,
    );
    cranium.scale.set(1.06, 0.96, 1.02);
    head.add(cranium);

    const visor = new THREE.Mesh(
      track(new THREE.CapsuleGeometry(0.068, 0.22, 10, 16)),
      track(
        new THREE.MeshPhysicalMaterial({
          color: '#090D16',
          roughness: 0.06,
          metalness: 0.2,
          clearcoat: 1,
        }),
      ),
    );
    visor.rotation.z = Math.PI / 2;
    visor.scale.set(1.0, 1.0, 0.65);
    visor.position.set(0, 0.025, 0.195);
    head.add(visor);

    const antenna = new THREE.Mesh(
      track(new THREE.CylinderGeometry(0.012, 0.018, 0.18, 10)),
      accentMat,
    );
    antenna.position.set(0, 0.29, -0.02);
    const tip = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.035, 12, 12)),
      track(
        new THREE.MeshStandardMaterial({
          color: '#38BDF8',
          emissive: '#38BDF8',
          emissiveIntensity: 1.5,
        }),
      ),
    );
    tip.position.set(0, 0.39, -0.02);
    head.add(antenna, tip);
  } else {
    // Primary Cranium mapped with phiStart = -Math.PI/2 so u=0.5 aligns dead-center front (+Z)!
    const cranium = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.242, 36, 28, -Math.PI / 2, Math.PI * 2)),
      faceSkinMat,
    );
    cranium.scale.set(0.95, 1.02, 1.0);
    cranium.position.y = 0.022;
    head.add(cranium);

    // Smooth tapered Pixar chin/jawline (blends seamlessly without puffy cheek lumps)
    const jaw = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.188, 28, 22)),
      skinMat,
    );
    jaw.scale.set(0.92, 0.86, 0.94);
    jaw.position.set(0, -0.072, 0.036);
    head.add(jaw);

    // Soft Sculpted Rounded Pixar Nose (Bridge + Soft Plump Tip + Subtle Nostril Wings)
    const noseColorMat = preset.species === 'cat' ? accentMat : skinMat;
    const noseTipMat =
      preset.species === 'cat'
        ? accentMat
        : track(
            new THREE.MeshPhysicalMaterial({
              color: new THREE.Color(preset.skinColor).lerp(new THREE.Color('#E88C78'), 0.24),
              roughness: 0.4,
              sheen: 0.45,
              sheenColor: new THREE.Color('#FF9F89'),
            }),
          );

    const noseBridge = new THREE.Mesh(
      track(new THREE.CapsuleGeometry(0.019, 0.045, 8, 12)),
      noseColorMat,
    );
    noseBridge.rotation.x = -0.34;
    noseBridge.position.set(0, -0.006, 0.236);
    head.add(noseBridge);

    const noseTip = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.029, 16, 14)),
      noseTipMat,
    );
    noseTip.scale.set(1.12, 0.92, 0.95);
    noseTip.position.set(0, -0.035, 0.256);
    head.add(noseTip);

    if (isHuman) {
      [-1, 1].forEach((side) => {
        const wing = new THREE.Mesh(
          track(new THREE.SphereGeometry(0.017, 10, 10)),
          noseTipMat,
        );
        wing.position.set(side * 0.021, -0.041, 0.241);
        head.add(wing);
      });
    }

    // Ears with inner concha depth
    if (preset.species === 'cat') {
      [-1, 1].forEach((side) => {
        const ear = new THREE.Mesh(
          track(new THREE.ConeGeometry(0.086, 0.185, 10)),
          hairMat,
        );
        ear.position.set(side * 0.145, 0.248, 0);
        ear.rotation.z = -side * 0.32;
        const inner = new THREE.Mesh(
          track(new THREE.ConeGeometry(0.048, 0.12, 10)),
          track(new THREE.MeshStandardMaterial({ color: '#FDA4AF', roughness: 0.7 })),
        );
        inner.position.set(side * 0.145, 0.238, 0.036);
        inner.rotation.z = -side * 0.32;
        head.add(ear, inner);
      });
    } else {
      const innerEarMat = track(
        new THREE.MeshStandardMaterial({
          color: new THREE.Color(preset.skinColor).lerp(new THREE.Color('#B86B56'), 0.34),
          roughness: 0.58,
        }),
      );
      [-1, 1].forEach((side) => {
        const earGroup = new THREE.Group();
        earGroup.position.set(side * 0.228, -0.008, -0.012);
        earGroup.rotation.y = side * 0.28;
        const outerEar = new THREE.Mesh(
          track(new THREE.SphereGeometry(0.05, 14, 12)),
          skinMat,
        );
        outerEar.scale.set(0.55, 1.18, 0.88);
        const innerConcha = new THREE.Mesh(
          track(new THREE.SphereGeometry(0.032, 10, 10)),
          innerEarMat,
        );
        innerConcha.scale.set(0.35, 0.9, 0.75);
        innerConcha.position.set(side * 0.012, 0, 0.012);
        earGroup.add(outerEar, innerConcha);
        head.add(earGroup);
      });
    }

    // Layered Multi-Strand Pixar Tousled Hair (replaces low-poly spiky cones!)
    const addHairLock = (pts: [number, number, number][], radius = 0.034) => {
      const curve = new THREE.CatmullRomCurve3(
        pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)),
      );
      const geo = track(new THREE.TubeGeometry(curve, 14, radius, 10, false));
      const lock = new THREE.Mesh(geo, hairMat);
      head.add(lock);
    };

    if (preset.species === 'boy') {
      // Plush back-crown volume base
      const hairCap = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.254, 28, 22, 0, Math.PI * 2, 0, Math.PI * 0.64)),
        hairMat,
      );
      hairCap.position.set(0, 0.052, -0.025);
      hairCap.rotation.x = -0.26;
      head.add(hairCap);

      // Swept top curls & side-parted Tousled Front Bangs (referencing boy portrait)
      const swoopSpecs: Array<{ pts: [number, number, number][]; r: number }> = [
        // Top voluminous parted waves
        { pts: [[0.06, 0.26, 0.02], [0.01, 0.30, 0.08], [-0.08, 0.27, 0.14], [-0.17, 0.18, 0.16]], r: 0.044 },
        { pts: [[0.04, 0.25, 0.06], [-0.04, 0.28, 0.13], [-0.14, 0.21, 0.18], [-0.20, 0.11, 0.16]], r: 0.04 },
        { pts: [[0.09, 0.26, -0.02], [0.02, 0.32, 0.03], [-0.07, 0.29, 0.08], [-0.12, 0.23, 0.15]], r: 0.036 },
        { pts: [[0.07, 0.24, 0.05], [0.13, 0.26, 0.12], [0.18, 0.19, 0.16], [0.21, 0.09, 0.14]], r: 0.042 },
        { pts: [[0.10, 0.22, -0.02], [0.17, 0.22, 0.07], [0.22, 0.13, 0.12], [0.23, 0.04, 0.09]], r: 0.038 },
        // Asymmetric soft forehead sweep bangs (layered like photo!)
        { pts: [[0.07, 0.22, 0.13], [0.01, 0.19, 0.20], [-0.06, 0.14, 0.22], [-0.13, 0.11, 0.20]], r: 0.036 },
        { pts: [[0.08, 0.23, 0.10], [0.03, 0.17, 0.19], [-0.02, 0.13, 0.225], [-0.07, 0.11, 0.215]], r: 0.031 },
        { pts: [[0.11, 0.21, 0.12], [0.14, 0.16, 0.19], [0.17, 0.11, 0.19], [0.20, 0.06, 0.15]], r: 0.032 },
        // Side-temple framing curls near ears
        { pts: [[-0.19, 0.16, 0.06], [-0.23, 0.09, 0.10], [-0.23, 0.01, 0.09], [-0.20, -0.04, 0.05]], r: 0.036 },
        { pts: [[0.19, 0.16, 0.06], [0.23, 0.09, 0.10], [0.23, 0.01, 0.09], [0.20, -0.04, 0.05]], r: 0.036 },
        // Upper crown messy tufts
        { pts: [[-0.02, 0.27, -0.04], [0.02, 0.32, 0.01], [0.07, 0.30, 0.07]], r: 0.034 },
        { pts: [[-0.08, 0.25, -0.05], [-0.13, 0.29, 0.02], [-0.17, 0.24, 0.08]], r: 0.033 },
        // Nape / side-back layers
        { pts: [[-0.18, 0.10, -0.10], [-0.22, 0.01, -0.08], [-0.19, -0.07, -0.05]], r: 0.035 },
        { pts: [[0.18, 0.10, -0.10], [0.22, 0.01, -0.08], [0.19, -0.07, -0.05]], r: 0.035 },
      ];
      swoopSpecs.forEach((s) => addHairLock(s.pts, s.r));
    } else if (preset.species === 'girl') {
      const hairCap = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.256, 28, 22, 0, Math.PI * 2, 0, Math.PI * 0.68)),
        hairMat,
      );
      hairCap.position.set(0, 0.048, -0.024);
      hairCap.rotation.x = -0.16;
      head.add(hairCap);

      // Soft parted sweeping bangs + layered temple waves
      const girlLocks: Array<{ pts: [number, number, number][]; r: number }> = [
        { pts: [[0.03, 0.23, 0.13], [-0.05, 0.19, 0.20], [-0.13, 0.12, 0.20], [-0.19, 0.02, 0.15]], r: 0.036 },
        { pts: [[0.03, 0.23, 0.13], [0.09, 0.19, 0.19], [0.16, 0.12, 0.19], [0.20, 0.02, 0.15]], r: 0.036 },
        { pts: [[-0.16, 0.15, 0.10], [-0.21, 0.03, 0.12], [-0.20, -0.09, 0.08], [-0.16, -0.16, 0.04]], r: 0.042 },
        { pts: [[0.16, 0.15, 0.10], [0.21, 0.03, 0.12], [0.20, -0.09, 0.08], [0.16, -0.16, 0.04]], r: 0.042 },
        { pts: [[-0.08, 0.27, 0.02], [-0.14, 0.24, 0.10], [-0.18, 0.16, 0.14]], r: 0.038 },
        { pts: [[0.08, 0.27, 0.02], [0.14, 0.24, 0.10], [0.18, 0.16, 0.14]], r: 0.038 },
      ];
      girlLocks.forEach((s) => addHairLock(s.pts, s.r));

      // Textured twisted back bun + ribbon
      const bun = new THREE.Mesh(track(new THREE.SphereGeometry(0.115, 18, 16)), hairMat);
      bun.position.set(0, 0.23, -0.185);
      const ribbon = new THREE.Mesh(track(new THREE.TorusGeometry(0.082, 0.022, 10, 20)), accentMat);
      ribbon.position.set(0, 0.185, -0.155);
      ribbon.rotation.x = 0.6;
      head.add(bun, ribbon);
    }
  }

  // Expressive Pixar Eyes (Warm Sclera, Radial Iris CanvasTexture, Glossy Cornea Dome, Upper/Lower Lashes, Curved Brows)
  const scleraMat = track(
    new THREE.MeshPhysicalMaterial({
      color: '#FAF7F5',
      roughness: 0.1,
      clearcoat: 0.85,
      clearcoatRoughness: 0.06,
    }),
  );
  const irisHex =
    preset.species === 'robot'
      ? '#38BDF8'
      : preset.species === 'cat'
        ? '#15803D'
        : '#54301E';
  const irisTex = track(createIrisTexture(irisHex));
  const irisMat = track(
    new THREE.MeshStandardMaterial({
      map: irisTex,
      emissive: preset.species === 'robot' ? '#0EA5E9' : '#1E0E07',
      emissiveIntensity: preset.species === 'robot' ? 1.15 : 0.08,
      roughness: 0.14,
    }),
  );
  const corneaMat = track(
    new THREE.MeshPhysicalMaterial({
      color: '#FFFFFF',
      transparent: true,
      opacity: 0.18,
      roughness: 0.02,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
      depthWrite: false,
    }),
  );
  const gleamMat = track(new THREE.MeshBasicMaterial({ color: '#FFFFFF' }));
  const lashMat = track(
    new THREE.MeshStandardMaterial({
      color: preset.species === 'robot' ? '#0F172A' : '#261712',
      roughness: 0.45,
    }),
  );
  const lidMat = skinMat;

  const buildEye = (side: -1 | 1) => {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * 0.086, 0.025, 0.194);
    eyeGroup.rotation.y = side * 0.14;
    head.add(eyeGroup);

    const sclera = new THREE.Mesh(track(new THREE.SphereGeometry(0.047, 20, 16)), scleraMat);
    sclera.scale.set(1.06, 1.04, 0.68);
    eyeGroup.add(sclera);

    const iris = new THREE.Mesh(
      track(new THREE.CircleGeometry(0.031, 24)),
      irisMat,
    );
    iris.position.set(-side * 0.002, 0.0, 0.0325);
    eyeGroup.add(iris);

    const cornea = new THREE.Mesh(track(new THREE.SphereGeometry(0.032, 16, 14)), corneaMat);
    cornea.scale.set(1, 1, 0.52);
    cornea.position.set(-side * 0.002, 0.0, 0.026);
    eyeGroup.add(cornea);

    // Primary + secondary glossy Pixar catchlights
    const gleamMain = new THREE.Mesh(track(new THREE.SphereGeometry(0.0075, 10, 10)), gleamMat);
    gleamMain.position.set(0.011, 0.012, 0.039);
    const gleamSub = new THREE.Mesh(track(new THREE.SphereGeometry(0.0038, 8, 8)), gleamMat);
    gleamSub.position.set(-0.01, -0.01, 0.038);
    eyeGroup.add(gleamMain, gleamSub);

    // Curved dark upper lash rim + subtle lower rim
    const upperLash = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.047, 0.0055, 8, 22, Math.PI * 0.92)),
      lashMat,
    );
    upperLash.scale.set(1.06, 1.02, 0.72);
    upperLash.rotation.z = Math.PI * 0.04;
    upperLash.position.set(0, 0.004, 0.01);
    eyeGroup.add(upperLash);

    const eyelid = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.05, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.5)),
      lidMat,
    );
    eyelid.scale.set(1.06, 1.0, 0.74);
    eyelid.rotation.x = -Math.PI * 0.44;
    eyeGroup.add(eyelid);

    // Sculpted Curved Eyebrow matching reference boy's expressive arch
    const browCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-side * 0.04, -0.006, 0),
      new THREE.Vector3(0, 0.007, 0.006),
      new THREE.Vector3(side * 0.038, -0.004, -0.006),
    ]);
    const brow = new THREE.Mesh(
      track(new THREE.TubeGeometry(browCurve, 12, 0.0095, 8, false)),
      hairMat,
    );
    brow.position.set(side * 0.086, 0.095, 0.214);
    head.add(brow);

    return { eyelid, brow };
  };

  const leftEye = buildEye(-1);
  const rightEye = buildEye(1);

  // Soft Sculpted Upper/Lower Lips + Articulated Mouth Cavity
  const lipColor =
    preset.species === 'robot'
      ? '#38BDF8'
      : new THREE.Color(preset.skinColor).lerp(new THREE.Color('#C86D5B'), 0.42).getStyle();
  const lipMat = track(
    new THREE.MeshPhysicalMaterial({
      color: lipColor,
      roughness: 0.44,
      sheen: 0.35,
    }),
  );

  const upperLipCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.044, 0.008, -0.01),
    new THREE.Vector3(-0.016, 0.002, 0.005),
    new THREE.Vector3(0, 0.004, 0.008),
    new THREE.Vector3(0.016, 0.002, 0.005),
    new THREE.Vector3(0.044, 0.008, -0.01),
  ]);
  const upperLip = new THREE.Mesh(
    track(new THREE.TubeGeometry(upperLipCurve, 14, 0.0075, 8, false)),
    lipMat,
  );
  upperLip.position.set(0, -0.103, 0.216);
  head.add(upperLip);

  const lowerLipCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.034, 0.003, -0.008),
    new THREE.Vector3(0, -0.006, 0.007),
    new THREE.Vector3(0.034, 0.003, -0.008),
  ]);
  const lowerLip = new THREE.Mesh(
    track(new THREE.TubeGeometry(lowerLipCurve, 12, 0.0085, 8, false)),
    lipMat,
  );
  lowerLip.position.set(0, -0.114, 0.213);
  head.add(lowerLip);

  const mouth = new THREE.Mesh(
    track(new THREE.CapsuleGeometry(0.015, 0.052, 8, 12)),
    track(
      new THREE.MeshStandardMaterial({
        color: preset.species === 'robot' ? '#38BDF8' : '#7C2D28',
        emissive: preset.species === 'robot' ? '#0EA5E9' : '#000000',
        emissiveIntensity: preset.species === 'robot' ? 0.8 : 0,
        roughness: 0.45,
      }),
    ),
  );
  mouth.rotation.z = Math.PI / 2;
  mouth.position.set(0, -0.109, 0.205);
  head.add(mouth);

  // Head Accessories (Glasses / Hat / Headphones)
  if (preset.accessory === 'glasses') {
    const frameMat = track(
      new THREE.MeshStandardMaterial({ color: '#1E293B', metalness: 0.78, roughness: 0.24 }),
    );
    const lensMat = track(
      new THREE.MeshPhysicalMaterial({
        color: '#E0F2FE',
        transparent: true,
        opacity: 0.16,
        roughness: 0.04,
        clearcoat: 1,
      }),
    );
    [-1, 1].forEach((side) => {
      const rim = new THREE.Mesh(track(new THREE.TorusGeometry(0.064, 0.0048, 10, 26)), frameMat);
      rim.position.set(side * 0.088, 0.025, 0.244);
      const lens = new THREE.Mesh(track(new THREE.CircleGeometry(0.06, 22)), lensMat);
      lens.position.set(side * 0.088, 0.025, 0.244);
      head.add(rim, lens);
    });
    const bridge = new THREE.Mesh(track(new THREE.BoxGeometry(0.052, 0.006, 0.006)), frameMat);
    bridge.position.set(0, 0.031, 0.244);
    head.add(bridge);
  } else if (preset.accessory === 'hat') {
    const capDome = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.252, 22, 14, 0, Math.PI * 2, 0, Math.PI * 0.45)),
      secondaryMat,
    );
    capDome.position.set(0, 0.105, -0.01);
    const brim = new THREE.Mesh(
      track(
        new THREE.CylinderGeometry(0.265, 0.265, 0.02, 22, 1, false, -Math.PI * 0.45, Math.PI * 0.9),
      ),
      accentMat,
    );
    brim.position.set(0, 0.142, 0.08);
    brim.rotation.x = 0.14;
    head.add(capDome, brim);
  } else if (preset.accessory === 'headphones') {
    const band = new THREE.Mesh(
      track(new THREE.TorusGeometry(0.26, 0.022, 10, 26, Math.PI)),
      accentMat,
    );
    band.position.set(0, 0.04, 0);
    head.add(band);
    [-1, 1].forEach((side) => {
      const cup = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.075, 0.075, 0.05, 16)),
        secondaryMat,
      );
      cup.rotation.z = Math.PI / 2;
      cup.position.set(side * 0.25, 0.02, 0);
      head.add(cup);
    });
  }

  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh && obj !== contactShadow) {
      obj.castShadow = true;
      obj.receiveShadow = true;
    }
  });

  return {
    root,
    bodyPivot,
    pelvis,
    torso,
    neck,
    head,
    leftShoulder: leftArm.shoulder,
    leftElbow: leftArm.elbow,
    rightShoulder: rightArm.shoulder,
    rightElbow: rightArm.elbow,
    handPropSocket,
    leftHip: leftLeg.hip,
    leftKnee: leftLeg.knee,
    rightHip: rightLeg.hip,
    rightKnee: rightLeg.knee,
    eyelidL: leftEye.eyelid,
    eyelidR: rightEye.eyelid,
    eyebrowL: leftEye.brow,
    eyebrowR: rightEye.brow,
    mouth,
    tail,
    cape,
    contactShadow,
    currentPropName: propLabel,
    dispose: () => {
      while (handPropSocket.children.length > 0) {
        const child = handPropSocket.children[0];
        handPropSocket.remove(child);
        child.traverse((obj) => {
          const mesh = obj as THREE.Mesh;
          if (mesh.geometry) mesh.geometry.dispose();
          if (mesh.material) {
            const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            mats.forEach((m) => {
              const std = m as THREE.MeshStandardMaterial;
              if (std.map) std.map.dispose();
              if (std.emissiveMap && std.emissiveMap !== std.map) std.emissiveMap.dispose();
              m.dispose();
            });
          }
        });
      }
      for (const d of disposables) {
        d.dispose();
      }
    },
  };
}

export function setCharacterHandProp3D(rig: CharacterRig3D, propLabel: string): void {
  if (rig.currentPropName === propLabel) return;
  rig.currentPropName = propLabel;
  while (rig.handPropSocket.children.length > 0) {
    const child = rig.handPropSocket.children[0];
    rig.handPropSocket.remove(child);
    child.traverse((obj) => {
      const mesh = obj as THREE.Mesh;
      if (mesh.geometry) mesh.geometry.dispose();
      if (mesh.material) {
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((m) => {
          const std = m as THREE.MeshStandardMaterial;
          if (std.map) std.map.dispose();
          if (std.emissiveMap && std.emissiveMap !== std.map) std.emissiveMap.dispose();
          m.dispose();
        });
      }
    });
  }
  if (propLabel && propLabel !== 'none') {
    rig.handPropSocket.add(buildHandProp3D(propLabel));
  }
}

export function animateCharacterRig3D(
  rig: CharacterRig3D,
  poseMode: CharacterPoseMode,
  expression: CharacterExpression,
  timeSec: number,
  mouthOpen: number,
  deltaSec: number,
): void {
  const k = 12;
  const dt = Math.max(0.001, Math.min(0.1, deltaSec));

  // Subtle organic human breathing + lateral hip weight shift
  const breath = Math.sin(timeSec * 2.3) * 0.014;
  const weightSway = Math.sin(timeSec * 1.45) * 0.018;

  let bodyY = 0;
  let pelvisX = weightSway * 0.6;
  let pelvisRz = weightSway * 0.5;
  let pelvisRy = 0;
  let torsoRx = breath * 0.6;
  let torsoRy = 0;
  let torsoRz = -weightSway * 0.4;
  let headRx = -breath * 0.5;
  let headRy = 0;
  let headRz = 0;

  let lShRx = 0.05;
  let lShRz = -0.15;
  let lElRx = -0.18;

  let rShRx = 0.05;
  let rShRz = 0.15;
  let rElRx = -0.18;

  let lHipRx = 0;
  let lKneeRx = 0.04;
  let rHipRx = 0;
  let rKneeRx = 0.04;

  if (poseMode === 'walk') {
    const stride = Math.sin(timeSec * 6.8);
    const bounce = Math.abs(Math.cos(timeSec * 6.8)) * 0.055;
    bodyY = bounce;
    pelvisX = stride * 0.024;
    pelvisRy = -stride * 0.09;
    pelvisRz = stride * 0.035;
    torsoRx = 0.07;
    torsoRy = stride * 0.12;
    lHipRx = stride * 0.58;
    rHipRx = -stride * 0.58;
    lKneeRx = Math.max(0, -stride * 0.68) + 0.08;
    rKneeRx = Math.max(0, stride * 0.68) + 0.08;
    lShRx = -stride * 0.48;
    rShRx = stride * 0.48;
    lShRz = -0.14;
    rShRz = 0.14;
    lElRx = -0.38;
    rElRx = -0.38;
  } else if (poseMode === 'run') {
    const stride = Math.sin(timeSec * 11.2);
    const bounce = Math.abs(Math.cos(timeSec * 11.2)) * 0.11;
    bodyY = bounce;
    pelvisX = stride * 0.03;
    pelvisRy = -stride * 0.14;
    torsoRx = 0.24;
    torsoRy = stride * 0.18;
    headRx = -0.16;
    lHipRx = stride * 0.85;
    rHipRx = -stride * 0.85;
    lKneeRx = Math.max(0, -stride * 0.95) + 0.22;
    rKneeRx = Math.max(0, stride * 0.95) + 0.22;
    lShRx = -stride * 0.85;
    rShRx = stride * 0.85;
    lShRz = -0.18;
    rShRz = 0.18;
    lElRx = -1.25;
    rElRx = -1.25;
  } else if (poseMode === 'angry_yell') {
    // Fierce leaning stomp, furious shaking & gesturing fists!
    const stomp = Math.abs(Math.sin(timeSec * 7.5));
    const tremor = Math.sin(timeSec * 16.0);
    bodyY = -0.04 + stomp * 0.04;
    pelvisRz = tremor * 0.04;
    torsoRx = 0.22 + tremor * 0.03;
    torsoRy = Math.sin(timeSec * 4.5) * 0.14;
    headRx = -0.16 + tremor * 0.05;
    headRy = Math.sin(timeSec * 6.0) * 0.12;
    lHipRx = -0.18;
    rHipRx = 0.14;
    lKneeRx = 0.24;
    rKneeRx = 0.12;
    lShRx = -1.05 + Math.sin(timeSec * 9.0) * 0.25;
    lShRz = -0.32;
    lElRx = -0.85;
    rShRx = -1.35 + Math.cos(timeSec * 9.5) * 0.3;
    rShRz = 0.26;
    rElRx = -0.45 + Math.sin(timeSec * 10.0) * 0.22;
  } else if (poseMode === 'fight') {
    // Dynamic sparring / scuffle stance: bobbing knees, high guard, alternating jab-cross punches!
    const bob = Math.sin(timeSec * 6.2);
    const punchPhase = Math.sin(timeSec * 8.4);
    const rightPunch = Math.max(0, punchPhase);
    const leftPunch = Math.max(0, -punchPhase);
    bodyY = -0.1 + Math.abs(bob) * 0.055;
    pelvisRy = 0.35 + punchPhase * 0.22;
    torsoRx = 0.18;
    torsoRy = -punchPhase * 0.34;
    headRx = -0.1;
    headRy = -pelvisRy * 0.65;
    lHipRx = -0.38;
    rHipRx = 0.24;
    lKneeRx = 0.56;
    rKneeRx = 0.34;
    lShRx = -1.05 - leftPunch * 0.55;
    lShRz = -0.22;
    lElRx = -1.35 + leftPunch * 1.15;
    rShRx = -1.1 - rightPunch * 0.6;
    rShRz = 0.22;
    rElRx = -1.3 + rightPunch * 1.15;
  } else if (poseMode === 'argue') {
    // Heated back-and-forth argument with expressive hand chops & head tilts
    const chop = Math.sin(timeSec * 7.8);
    bodyY = Math.abs(chop) * 0.025;
    pelvisX = Math.sin(timeSec * 2.5) * 0.04;
    torsoRx = 0.08;
    torsoRy = chop * 0.16;
    headRz = Math.sin(timeSec * 5.2) * 0.12;
    headRy = -chop * 0.14;
    lShRx = -0.78 + chop * 0.28;
    lShRz = -0.28;
    lElRx = -0.95 + Math.cos(timeSec * 7.8) * 0.28;
    rShRx = -0.84 - chop * 0.32;
    rShRz = 0.28;
    rElRx = -0.92 - Math.cos(timeSec * 7.8) * 0.28;
  } else if (poseMode === 'laugh') {
    // Hearty cheerful laugh: head tipped back, shoulders & belly bouncing!
    const chuckle = Math.sin(timeSec * 12.5);
    bodyY = Math.abs(chuckle) * 0.045;
    torsoRx = -0.14 + chuckle * 0.04;
    headRx = -0.22 + chuckle * 0.06;
    headRz = Math.sin(timeSec * 4.2) * 0.08;
    lShRx = -0.45 + chuckle * 0.08;
    lShRz = -0.2;
    lElRx = -1.1;
    rShRx = -0.48 - chuckle * 0.08;
    rShRz = 0.2;
    rElRx = -1.12;
  } else if (poseMode === 'cry_sad') {
    // Slumped sad posture, trembling breath, hand raised wiping eyes
    const sob = Math.sin(timeSec * 6.0);
    bodyY = -0.05 + sob * 0.014;
    torsoRx = 0.2 + Math.abs(sob) * 0.03;
    headRx = 0.26 + sob * 0.04;
    headRz = Math.sin(timeSec * 2.2) * 0.06;
    lShRx = -0.22;
    lShRz = -0.12;
    lElRx = -0.65;
    rShRx = -1.25;
    rShRz = -0.18;
    rElRx = -1.45 + sob * 0.08;
  } else if (poseMode === 'work_repair') {
    // Crouched workshop wrenching / hammering motion
    const crank = Math.sin(timeSec * 8.0);
    bodyY = -0.12;
    torsoRx = 0.32;
    torsoRy = crank * 0.08;
    headRx = 0.16;
    lHipRx = -0.35;
    rHipRx = -0.25;
    lKneeRx = 0.52;
    rKneeRx = 0.42;
    lShRx = -0.76;
    lShRz = -0.12;
    lElRx = -0.88;
    rShRx = -0.96 + crank * 0.22;
    rShRz = 0.16;
    rElRx = -0.92 + Math.cos(timeSec * 8.0) * 0.32;
  } else if (poseMode === 'cook_stir') {
    const stir = Math.sin(timeSec * 5.2);
    const stirCos = Math.cos(timeSec * 5.2);
    bodyY = breath;
    torsoRx = 0.12;
    torsoRy = stir * 0.06;
    headRx = 0.14;
    lShRx = -0.45;
    lShRz = -0.18;
    lElRx = -0.82;
    rShRx = -0.82 + stir * 0.12;
    rShRz = 0.14 + stirCos * 0.12;
    rElRx = -0.95;
  } else if (poseMode === 'wave') {
    bodyY = Math.sin(timeSec * 2.5) * 0.022;
    torsoRz = 0.04;
    headRz = -0.05;
    rShRx = -0.22;
    rShRz = 2.38 + Math.sin(timeSec * 7.5) * 0.22;
    rElRx = -0.38 + Math.sin(timeSec * 7.5) * 0.2;
    lShRz = -0.18;
    lElRx = -0.22;
  } else if (poseMode === 'jump') {
    const hop = Math.abs(Math.sin(timeSec * 4.2));
    bodyY = hop * 0.48;
    torsoRx = -0.06 + hop * 0.1;
    lHipRx = -hop * 0.38;
    rHipRx = -hop * 0.38;
    lKneeRx = hop * 0.72;
    rKneeRx = hop * 0.72;
    lShRz = -0.65 - hop * 0.9;
    rShRz = 0.65 + hop * 0.9;
    lElRx = -0.32;
    rElRx = -0.32;
  } else if (poseMode === 'point') {
    bodyY = breath;
    torsoRy = -0.22;
    headRy = 0.16;
    rShRx = -1.22;
    rShRz = 0.22;
    rElRx = -0.12;
    lShRz = -0.18;
    lElRx = -0.28;
  } else if (poseMode === 'talk') {
    bodyY = Math.sin(timeSec * 2.8) * 0.018;
    torsoRx = Math.sin(timeSec * 3.1) * 0.03;
    headRx = Math.sin(timeSec * 4.5) * 0.05;
    headRy = Math.sin(timeSec * 2.1) * 0.09;
    lShRx = -0.4 + Math.sin(timeSec * 4.8) * 0.14;
    lShRz = -0.16;
    lElRx = -0.72 + Math.cos(timeSec * 4.8) * 0.16;
    rShRx = -0.48 + Math.cos(timeSec * 4.4) * 0.16;
    rShRz = 0.16;
    rElRx = -0.78 + Math.sin(timeSec * 4.4) * 0.16;
  } else if (poseMode === 'interact_reach') {
    bodyY = Math.sin(timeSec * 3.2) * 0.02;
    torsoRx = 0.22;
    headRx = 0.1;
    rShRx = -1.16 + Math.sin(timeSec * 6) * 0.16;
    rShRz = 0.12;
    rElRx = -0.36 + Math.cos(timeSec * 6) * 0.14;
    lShRx = -0.35;
    lShRz = -0.16;
    lElRx = -0.52;
  } else if (poseMode === 'interact_inspect') {
    bodyY = -0.14 + Math.sin(timeSec * 2.4) * 0.015;
    torsoRx = 0.34;
    headRx = 0.22;
    headRy = Math.sin(timeSec * 2.0) * 0.22;
    lHipRx = -0.32;
    rHipRx = -0.32;
    lKneeRx = 0.56;
    rKneeRx = 0.56;
    lShRx = -0.55;
    lShRz = -0.14;
    rShRx = -0.72 + Math.sin(timeSec * 4) * 0.1;
    rShRz = 0.14;
    lElRx = -0.65;
    rElRx = -0.75;
  } else if (poseMode === 'read_letter') {
    bodyY = breath;
    torsoRx = 0.06;
    headRx = 0.22 + Math.sin(timeSec * 2.4) * 0.035;
    headRy = Math.sin(timeSec * 1.9) * 0.1;
    rShRx = -0.96;
    rShRz = -0.14;
    rElRx = -0.98;
    lShRx = -0.82;
    lShRz = 0.14;
    lElRx = -0.92;
  } else if (poseMode === 'use_phone') {
    bodyY = breath;
    torsoRx = 0.08;
    headRx = 0.24;
    headRy = -0.05 + Math.sin(timeSec * 2.5) * 0.05;
    rShRx = -0.92;
    rShRz = -0.16;
    rElRx = -1.06 + Math.sin(timeSec * 6.5) * 0.03;
    lShRx = -0.52;
    lShRz = 0.12;
    lElRx = -0.88;
  } else if (poseMode === 'sip_tea') {
    const sip = (Math.sin(timeSec * 1.8) + 1) * 0.5;
    bodyY = breath;
    headRx = 0.06 + sip * 0.06;
    rShRx = -0.76 - sip * 0.3;
    rShRz = -0.14;
    rElRx = -0.9 - sip * 0.34;
    lShRx = -0.2;
    lShRz = -0.15;
    lElRx = -0.4;
  } else if (poseMode === 'read_map') {
    bodyY = breath;
    torsoRx = 0.1;
    headRx = 0.22;
    headRy = Math.sin(timeSec * 1.6) * 0.22;
    rShRx = -0.88;
    rShRz = -0.12;
    rElRx = -0.85;
    lShRx = -0.88;
    lShRz = 0.12;
    lElRx = -0.85;
  } else if (poseMode === 'interact_sit' || poseMode === 'sit') {
    bodyY = -0.26;
    pelvisX = 0;
    pelvisRz = 0;
    torsoRx = -0.05 + breath * 0.5;
    lHipRx = -1.32;
    rHipRx = -1.32;
    lKneeRx = 1.35;
    rKneeRx = 1.35;
    lShRx = -0.22 + Math.sin(timeSec * 2.1) * 0.05;
    rShRx = -0.22 - Math.sin(timeSec * 2.1) * 0.05;
    lShRz = -0.14;
    rShRz = 0.14;
    lElRx = -0.55;
    rElRx = -0.55;
    headRy = Math.sin(timeSec * 1.4) * 0.18;
  } else {
    bodyY = breath;
    headRy = Math.sin(timeSec * 0.9) * 0.09;
    lShRx = 0.05 + Math.sin(timeSec * 1.8) * 0.035;
    rShRx = 0.05 - Math.sin(timeSec * 1.8) * 0.035;
    lShRz = -0.15;
    rShRz = 0.15;
  }

  rig.bodyPivot.position.y = THREE.MathUtils.damp(rig.bodyPivot.position.y, bodyY, k, dt);
  rig.pelvis.position.x = THREE.MathUtils.damp(rig.pelvis.position.x, pelvisX, k, dt);
  rig.pelvis.rotation.y = THREE.MathUtils.damp(rig.pelvis.rotation.y, pelvisRy, k, dt);
  rig.pelvis.rotation.z = THREE.MathUtils.damp(rig.pelvis.rotation.z, pelvisRz, k, dt);

  rig.torso.rotation.x = THREE.MathUtils.damp(rig.torso.rotation.x, torsoRx, k, dt);
  rig.torso.rotation.y = THREE.MathUtils.damp(rig.torso.rotation.y, torsoRy, k, dt);
  rig.torso.rotation.z = THREE.MathUtils.damp(rig.torso.rotation.z, torsoRz, k, dt);

  rig.head.rotation.x = THREE.MathUtils.damp(rig.head.rotation.x, headRx, k, dt);
  rig.head.rotation.y = THREE.MathUtils.damp(rig.head.rotation.y, headRy, k, dt);
  rig.head.rotation.z = THREE.MathUtils.damp(rig.head.rotation.z, headRz, k, dt);

  rig.leftShoulder.rotation.x = THREE.MathUtils.damp(rig.leftShoulder.rotation.x, lShRx, k, dt);
  rig.leftShoulder.rotation.z = THREE.MathUtils.damp(rig.leftShoulder.rotation.z, lShRz, k, dt);
  rig.leftElbow.rotation.x = THREE.MathUtils.damp(rig.leftElbow.rotation.x, lElRx, k, dt);

  rig.rightShoulder.rotation.x = THREE.MathUtils.damp(rig.rightShoulder.rotation.x, rShRx, k, dt);
  rig.rightShoulder.rotation.z = THREE.MathUtils.damp(rig.rightShoulder.rotation.z, rShRz, k, dt);
  rig.rightElbow.rotation.x = THREE.MathUtils.damp(rig.rightElbow.rotation.x, rElRx, k, dt);

  rig.leftHip.rotation.x = THREE.MathUtils.damp(rig.leftHip.rotation.x, lHipRx, k, dt);
  rig.leftKnee.rotation.x = THREE.MathUtils.damp(rig.leftKnee.rotation.x, lKneeRx, k, dt);
  rig.rightHip.rotation.x = THREE.MathUtils.damp(rig.rightHip.rotation.x, rHipRx, k, dt);
  rig.rightKnee.rotation.x = THREE.MathUtils.damp(rig.rightKnee.rotation.x, rKneeRx, k, dt);

  const shadowScale = Math.max(0.55, 1 - bodyY * 0.55);
  rig.contactShadow.scale.setScalar(shadowScale);

  if (rig.tail) {
    rig.tail.rotation.y = Math.sin(timeSec * 3.1) * 0.28;
    rig.tail.rotation.x = Math.cos(timeSec * 2.2) * 0.1;
  }
  if (rig.cape) {
    const wind = poseMode === 'walk' || poseMode === 'run' || poseMode === 'jump' ? 0.38 : 0.1;
    rig.cape.rotation.x = wind + Math.sin(timeSec * 3.5) * 0.08;
  }

  const blinkCycle = timeSec % 4.1;
  const isBlinking = blinkCycle > 3.92;
  const baseLid =
    expression === 'angry'
      ? -Math.PI * 0.34
      : expression === 'laughing'
        ? -Math.PI * 0.28
        : expression === 'sad'
          ? -Math.PI * 0.36
          : -Math.PI * 0.44;
  const targetLidRx = isBlinking ? 0.12 : baseLid;
  rig.eyelidL.rotation.x = THREE.MathUtils.damp(rig.eyelidL.rotation.x, targetLidRx, 26, dt);
  rig.eyelidR.rotation.x = THREE.MathUtils.damp(rig.eyelidR.rotation.x, targetLidRx, 26, dt);

  let browY = 0.095;
  let browTilt = 0;
  let browRBonusY = 0;
  if (expression === 'angry') {
    browY = 0.082;
    browTilt = -0.34; // inward furrowed V-scowl!
  } else if (expression === 'sad') {
    browY = 0.092;
    browTilt = 0.28; // inner corners lifted in sorrow
  } else if (expression === 'scared') {
    browY = 0.118;
    browTilt = 0.22;
  } else if (expression === 'excited' || expression === 'surprised' || expression === 'laughing') {
    browY = 0.112;
    browTilt = 0.12;
  } else if (expression === 'curious' || expression === 'thinking') {
    browY = 0.104;
    browTilt = 0.18;
    browRBonusY = expression === 'curious' ? 0.01 : 0;
  } else if (expression === 'calm') {
    browY = 0.089;
  }
  rig.eyebrowL.position.y = browY;
  rig.eyebrowR.position.y = browY + browRBonusY;
  rig.eyebrowL.rotation.z = browTilt;
  rig.eyebrowR.rotation.z = -browTilt;

  // Expressive animated jaw opening across talking, yelling, laughing, crying
  const activeMouth =
    mouthOpen > 0.03
      ? mouthOpen
      : poseMode === 'talk' || poseMode === 'argue'
        ? (Math.sin(timeSec * 13) + 1) * 0.32
        : poseMode === 'angry_yell'
          ? 0.55 + Math.sin(timeSec * 14) * 0.22
          : poseMode === 'laugh' || expression === 'laughing'
            ? 0.45 + Math.sin(timeSec * 12) * 0.18
            : expression === 'excited' || expression === 'surprised' || expression === 'scared'
              ? 0.38
              : 0.0;
  rig.mouth.visible = activeMouth > 0.04;
  rig.mouth.scale.set(0.65 + activeMouth * 2.0, 0.72, 0.75 + activeMouth * 0.75);
}
