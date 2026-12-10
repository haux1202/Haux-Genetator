import * as THREE from 'three';
import {
  TOWN_BUILDINGS,
  TOWN_INTERACTIVE_NOTES,
  TOWN_RESIDENTS,
} from '../data/townWorldData';
import type { TownBuildingSpec, TownInteractiveNote, TownResidentSpec } from '../types';
import {
  createFoliageTexture,
  createGroundTexture,
  createHandPropTexture,
  createPlasterTexture,
  createWoodTexture,
} from './materials';

export type TownRaycastTarget =
  | {
      kind: 'enter_building';
      buildingId: string;
      labelId: string;
      labelEn: string;
      standPoint: THREE.Vector3;
    }
  | {
      kind: 'exit_building';
      buildingId: string;
      labelId: string;
      labelEn: string;
      standPoint: THREE.Vector3;
    }
  | {
      kind: 'open_note';
      noteId: string;
      labelId: string;
      labelEn: string;
      standPoint: THREE.Vector3;
    }
  | {
      kind: 'talk_resident';
      residentId: string;
      labelId: string;
      labelEn: string;
      standPoint: THREE.Vector3;
    }
  | {
      kind: 'prop_action';
      propId: string;
      labelId: string;
      labelEn: string;
      standPoint: THREE.Vector3;
    };

export interface TownWorldBuild {
  root: THREE.Group;
  outdoorGroup: THREE.Group;
  interiorContainer: THREE.Group;
  colliders: THREE.Mesh[];
  targetMap: Map<string, TownRaycastTarget>;
  activeInteriorBuildingId: string | null;
  buildInterior: (buildingId: string | null) => void;
  update: (timeSec: number, deltaSec: number, playerPos: THREE.Vector3) => void;
  dispose: () => void;
}

interface AnimatedResidentNode {
  spec: TownResidentSpec;
  root: THREE.Group;
  torso: THREE.Group;
  head: THREE.Group;
  armL: THREE.Group;
  armR: THREE.Group;
  legL: THREE.Group;
  legR: THREE.Group;
  walkPhase: number;
  walkAngle: number;
  speed: number;
  baseScale: number;
}

function buildStylizedMotorcycle(
  bodyColor: string,
  track: <T extends { dispose: () => void }>(d: T) => T,
): THREE.Group {
  const g = new THREE.Group();
  const tireMat = track(new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.8 }));
  const rimMat = track(
    new THREE.MeshStandardMaterial({ color: '#CBD5E1', metalness: 0.85, roughness: 0.22 }),
  );
  const paintMat = track(
    new THREE.MeshPhysicalMaterial({ color: bodyColor, roughness: 0.25, clearcoat: 0.85 }),
  );
  const seatMat = track(new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.72 }));

  const wheelGeo = track(new THREE.TorusGeometry(0.24, 0.065, 10, 18));
  const rimGeo = track(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 12));
  rimGeo.rotateZ(Math.PI / 2);

  [-0.55, 0.55].forEach((zOff) => {
    const tire = new THREE.Mesh(wheelGeo, tireMat);
    tire.rotation.y = Math.PI / 2;
    tire.position.set(0, 0.3, zOff);
    const rim = new THREE.Mesh(rimGeo, rimMat);
    rim.position.set(0, 0.3, zOff);
    g.add(tire, rim);
  });

  const frame = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.26, 0.85)), rimMat);
  frame.position.set(0, 0.44, 0);
  const tank = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.14, 0.28, 8, 12)), paintMat);
  tank.rotation.x = Math.PI / 2 - 0.12;
  tank.position.set(0, 0.68, 0.22);
  const seat = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.12, 0.36, 8, 12)), seatMat);
  seat.rotation.x = Math.PI / 2;
  seat.position.set(0, 0.65, -0.22);

  const fork = new THREE.Mesh(track(new THREE.CylinderGeometry(0.032, 0.032, 0.62, 10)), rimMat);
  fork.position.set(0, 0.58, 0.48);
  fork.rotation.x = -0.35;
  const handlebar = new THREE.Mesh(track(new THREE.CylinderGeometry(0.02, 0.02, 0.52, 10)), rimMat);
  handlebar.rotation.z = Math.PI / 2;
  handlebar.position.set(0, 0.86, 0.38);
  const headlight = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.08, 10, 10)),
    track(
      new THREE.MeshStandardMaterial({
        color: '#FEF9C3',
        emissive: '#FDE047',
        emissiveIntensity: 0.9,
      }),
    ),
  );
  headlight.position.set(0, 0.74, 0.56);
  const exhaust = new THREE.Mesh(track(new THREE.CylinderGeometry(0.04, 0.045, 0.65, 10)), rimMat);
  exhaust.rotation.x = Math.PI / 2;
  exhaust.position.set(0.15, 0.34, -0.25);

  g.add(frame, tank, seat, fork, handlebar, headlight, exhaust);
  return g;
}

function buildStylizedCar(
  paintHex: string,
  track: <T extends { dispose: () => void }>(d: T) => T,
): THREE.Group {
  const g = new THREE.Group();
  const bodyMat = track(
    new THREE.MeshPhysicalMaterial({ color: paintHex, roughness: 0.24, clearcoat: 0.9 }),
  );
  const glassMat = track(
    new THREE.MeshPhysicalMaterial({ color: '#BAE6FD', roughness: 0.1, clearcoat: 1.0 }),
  );
  const tireMat = track(new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.84 }));
  const rimMat = track(
    new THREE.MeshStandardMaterial({ color: '#E2E8F0', metalness: 0.8, roughness: 0.2 }),
  );
  const lightMat = track(
    new THREE.MeshStandardMaterial({
      color: '#FEF3C7',
      emissive: '#FBBF24',
      emissiveIntensity: 0.9,
    }),
  );

  const lowerChassis = new THREE.Mesh(track(new THREE.BoxGeometry(1.75, 0.58, 3.3)), bodyMat);
  lowerChassis.position.y = 0.52;
  const cabin = new THREE.Mesh(track(new THREE.BoxGeometry(1.48, 0.52, 1.75)), bodyMat);
  cabin.position.set(0, 1.04, -0.15);
  const windshield = new THREE.Mesh(track(new THREE.BoxGeometry(1.4, 0.42, 1.82)), glassMat);
  windshield.position.set(0, 1.02, -0.15);

  [
    [-0.86, 0.98],
    [0.86, 0.98],
    [-0.86, -0.98],
    [0.86, -0.98],
  ].forEach(([wx, wz]) => {
    const wheel = new THREE.Mesh(track(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 16)), tireMat);
    wheel.rotation.z = Math.PI / 2;
    wheel.position.set(wx, 0.32, wz);
    const hub = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.18, 0.24, 12)), rimMat);
    hub.rotation.z = Math.PI / 2;
    hub.position.set(wx, 0.32, wz);
    g.add(wheel, hub);
  });

  [-0.56, 0.56].forEach((hx) => {
    const hl = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 0.16, 0.08)), lightMat);
    hl.position.set(hx, 0.55, 1.65);
    g.add(hl);
  });

  g.add(lowerChassis, cabin, windshield);
  return g;
}

function buildInteractiveNoteProp(
  note: TownInteractiveNote,
  accentHex: string,
  track: <T extends { dispose: () => void }>(d: T) => T,
): THREE.Group {
  const g = new THREE.Group();
  const baseMat = track(new THREE.MeshStandardMaterial({ color: '#78350F', roughness: 0.7 }));
  const paperTex = track(
    createHandPropTexture(
      note.kind === 'phone_chat' ? 'phone' : note.kind === 'school_board' ? 'book' : 'letter',
      accentHex,
    ),
  );
  const paperMat = track(
    new THREE.MeshStandardMaterial({
      map: paperTex,
      emissive: accentHex,
      emissiveIntensity: 0.26,
      roughness: 0.45,
    }),
  );

  const deskStand = new THREE.Mesh(track(new THREE.CylinderGeometry(0.22, 0.26, 0.72, 14)), baseMat);
  deskStand.position.y = 0.36;
  const page = new THREE.Mesh(track(new THREE.BoxGeometry(0.38, 0.05, 0.46)), paperMat);
  page.position.set(0, 0.76, 0.04);
  page.rotation.x = 0.18;

  const glowOrb = new THREE.Mesh(
    track(new THREE.OctahedronGeometry(0.1, 0)),
    track(
      new THREE.MeshStandardMaterial({
        color: '#FDE047',
        emissive: '#F59E0B',
        emissiveIntensity: 1.5,
      }),
    ),
  );
  glowOrb.position.set(0, 1.12, 0);
  g.add(deskStand, page, glowOrb);
  return g;
}

export function createTownDistrictStage(
  scene: THREE.Scene,
  maxAnisotropy: number,
  isSoftwareGl: boolean,
): TownWorldBuild {
  const root = new THREE.Group();
  root.name = 'LivingTownStageRoot';
  const outdoorGroup = new THREE.Group();
  const interiorContainer = new THREE.Group();
  root.add(outdoorGroup, interiorContainer);

  const disposables: Array<{ dispose: () => void }> = [];
  const interiorDisposables: Array<{ dispose: () => void }> = [];

  const track = <T extends { dispose: () => void }>(d: T): T => {
    disposables.push(d);
    return d;
  };
  const trackInt = <T extends { dispose: () => void }>(d: T): T => {
    interiorDisposables.push(d);
    return d;
  };

  const colliders: THREE.Mesh[] = [];
  const outdoorColliders: THREE.Mesh[] = [];
  const interiorColliders: THREE.Mesh[] = [];
  const targetMap = new Map<string, TownRaycastTarget>();

  const registerTarget = (
    id: string,
    mesh: THREE.Mesh,
    target: TownRaycastTarget,
    isInterior: boolean,
  ) => {
    mesh.layers.set(1);
    mesh.userData = { interactiveId: id };
    targetMap.set(id, target);
    if (isInterior) interiorColliders.push(mesh);
    else outdoorColliders.push(mesh);
    colliders.push(mesh);
  };

  // Town-wide lighting + fresh morning sky
  const hemi = new THREE.HemisphereLight('#DBEAFE', '#4D7C0F', 1.12);
  root.add(hemi);

  const sun = new THREE.DirectionalLight('#FFF7ED', 2.0);
  sun.position.set(14, 24, 18);
  sun.castShadow = !isSoftwareGl;
  if (!isSoftwareGl) {
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 85;
    sun.shadow.camera.left = -28;
    sun.shadow.camera.right = 28;
    sun.shadow.camera.top = 24;
    sun.shadow.camera.bottom = -24;
    sun.shadow.bias = -0.0005;
  }
  root.add(sun);
  root.add(sun.target);

  // Base meadow ground + paved avenues + central town plaza
  const grassTex = track(createGroundTexture('village', '#4D7C0F', '#84CC16', maxAnisotropy));
  grassTex.repeat.set(28, 20);
  const meadow = new THREE.Mesh(
    track(new THREE.PlaneGeometry(140, 100)),
    track(new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.9 })),
  );
  meadow.rotation.x = -Math.PI / 2;
  meadow.receiveShadow = true;
  outdoorGroup.add(meadow);

  const roadMat = track(new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.88 }));
  const sidewalkMat = track(new THREE.MeshStandardMaterial({ color: '#CBD5E1', roughness: 0.82 }));
  const stoneMat = track(new THREE.MeshStandardMaterial({ color: '#94A3B8', roughness: 0.8 }));
  const woodTex = track(createWoodTexture('#7C5338', maxAnisotropy));
  const woodMat = track(new THREE.MeshStandardMaterial({ map: woodTex, roughness: 0.72 }));
  const darkMetalMat = track(
    new THREE.MeshStandardMaterial({ color: '#1E293B', metalness: 0.65, roughness: 0.35 }),
  );
  const foliageTex = track(createFoliageTexture('#228B4E'));
  const foliageMat = track(
    new THREE.MeshPhysicalMaterial({ map: foliageTex, roughness: 0.75, sheen: 0.45 }),
  );

  // Main East-West Town Avenue + North/South Cross Street + Central Plaza
  const mainRoad = new THREE.Mesh(track(new THREE.BoxGeometry(88, 0.04, 6.4)), roadMat);
  mainRoad.position.set(4, 0.02, 0);
  mainRoad.receiveShadow = true;
  const sideWalkN = new THREE.Mesh(track(new THREE.BoxGeometry(88, 0.055, 2.0)), sidewalkMat);
  sideWalkN.position.set(4, 0.028, -4.1);
  const sideWalkS = sideWalkN.clone();
  sideWalkS.position.z = 4.1;

  const crossRoad = new THREE.Mesh(track(new THREE.BoxGeometry(5.6, 0.042, 34)), roadMat);
  crossRoad.position.set(2.5, 0.021, 0);
  const plazaDisc = new THREE.Mesh(track(new THREE.CylinderGeometry(6.8, 7.1, 0.06, 32)), sidewalkMat);
  plazaDisc.position.set(2.5, 0.03, 0);
  outdoorGroup.add(mainRoad, sideWalkN, sideWalkS, crossRoad, plazaDisc);

  // Central Plaza Water Fountain + Outdoor Noticeboard
  const fountainBasin = new THREE.Mesh(track(new THREE.CylinderGeometry(1.7, 1.9, 0.48, 22)), stoneMat);
  fountainBasin.position.set(2.5, 0.26, 0);
  const fountainWater = new THREE.Mesh(
    track(new THREE.CylinderGeometry(1.45, 1.45, 0.08, 20)),
    track(new THREE.MeshPhysicalMaterial({ color: '#38BDF8', roughness: 0.12, clearcoat: 0.9 })),
  );
  fountainWater.position.set(2.5, 0.48, 0);
  const fountainSpire = new THREE.Mesh(track(new THREE.CylinderGeometry(0.24, 0.36, 1.3, 14)), stoneMat);
  fountainSpire.position.set(2.5, 0.95, 0);
  outdoorGroup.add(fountainBasin, fountainWater, fountainSpire);

  const plazaNote = TOWN_INTERACTIVE_NOTES.find((n) => n.id === 'note-plaza-board');
  if (plazaNote) {
    const boardGroup = new THREE.Group();
    boardGroup.position.set(plazaNote.localOffset[0], 0, plazaNote.localOffset[2]);
    const postL = new THREE.Mesh(track(new THREE.CylinderGeometry(0.06, 0.07, 1.6, 10)), woodMat);
    postL.position.set(-0.6, 0.8, 0);
    const postR = postL.clone();
    postR.position.x = 0.6;
    const board = new THREE.Mesh(track(new THREE.BoxGeometry(1.45, 0.95, 0.1)), woodMat);
    board.position.set(0, 1.25, 0);
    const paper = new THREE.Mesh(
      track(new THREE.PlaneGeometry(1.2, 0.72)),
      track(
        new THREE.MeshStandardMaterial({
          map: track(createHandPropTexture('letter', '#F59E0B')),
          roughness: 0.65,
        }),
      ),
    );
    paper.position.set(0, 1.25, 0.06);
    boardGroup.add(postL, postR, board, paper);
    outdoorGroup.add(boardGroup);

    const boardCol = new THREE.Mesh(
      track(new THREE.BoxGeometry(1.6, 2.0, 1.0)),
      track(new THREE.MeshBasicMaterial({ visible: false })),
    );
    boardCol.position.set(plazaNote.localOffset[0], 1.0, plazaNote.localOffset[2]);
    outdoorGroup.add(boardCol);
    registerTarget(
      'town-note-plaza',
      boardCol,
      {
        kind: 'open_note',
        noteId: plazaNote.id,
        labelId: plazaNote.titleId,
        labelEn: plazaNote.titleEn,
        standPoint: new THREE.Vector3(plazaNote.localOffset[0], 0, plazaNote.localOffset[2] + 1.1),
      },
      false,
    );
  }

  // Stylized Trees & Warm Streetlamps along the avenues
  const trunkGeo = track(new THREE.CylinderGeometry(0.16, 0.25, 1.5, 10));
  const crownGeo = track(new THREE.SphereGeometry(1.1, 14, 12));
  for (let i = -36; i <= 40; i += 9) {
    [-7.4, 7.4].forEach((zPos) => {
      const lamp = new THREE.Group();
      lamp.position.set(i + 2.5, 0, zPos * 0.65);
      const pole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.05, 0.07, 2.6, 8)), darkMetalMat);
      pole.position.y = 1.3;
      const bulb = new THREE.Mesh(
        track(new THREE.SphereGeometry(0.18, 10, 10)),
        track(
          new THREE.MeshStandardMaterial({
            color: '#FEF3C7',
            emissive: '#F59E0B',
            emissiveIntensity: 1.2,
          }),
        ),
      );
      bulb.position.y = 2.65;
      lamp.add(pole, bulb);
      outdoorGroup.add(lamp);
    });

    const tree = new THREE.Group();
    tree.position.set(i, 0, i % 18 === 0 ? -18.5 : 18.5);
    const trunk = new THREE.Mesh(trunkGeo, woodMat);
    trunk.position.y = 0.75;
    const crown = new THREE.Mesh(crownGeo, foliageMat);
    crown.position.y = 2.05;
    tree.add(trunk, crown);
    outdoorGroup.add(tree);
  }

  // Build ALL 15 Proper Enterable Buildings!
  const buildExteriorBuilding = (b: TownBuildingSpec) => {
    const g = new THREE.Group();
    g.position.set(b.worldX, 0, b.worldZ);
    g.rotation.y = b.facingYaw;

    const wallTex = track(createPlasterTexture(b.wallColor));
    const wallMat = track(
      new THREE.MeshPhysicalMaterial({ map: wallTex, roughness: 0.82, sheen: 0.18 }),
    );
    const roofMat = track(
      new THREE.MeshPhysicalMaterial({ color: b.roofColor, roughness: 0.72, sheen: 0.25 }),
    );
    const trimMat = track(new THREE.MeshStandardMaterial({ color: b.trimColor, roughness: 0.68 }));
    const accentMat = track(new THREE.MeshStandardMaterial({ color: b.accentColor, roughness: 0.35 }));
    const winMat = track(
      new THREE.MeshStandardMaterial({
        color: '#FEF9C3',
        emissive: '#FDE68A',
        emissiveIntensity: 0.78,
        roughness: 0.2,
      }),
    );

    // Stone plinth foundation
    const plinth = new THREE.Mesh(
      track(new THREE.BoxGeometry(b.width + 0.35, 0.3, b.depth + 0.35)),
      stoneMat,
    );
    plinth.position.y = 0.15;

    // Main building walls
    const body = new THREE.Mesh(
      track(new THREE.BoxGeometry(b.width, b.height, b.depth)),
      wallMat,
    );
    body.position.y = 0.3 + b.height / 2;

    // Stylized pitched roof (or modern stepped fascia for garages/hospital)
    if (b.category === 'hospital' || b.category === 'car_garage' || b.category === 'moto_workshop') {
      const cornice = new THREE.Mesh(
        track(new THREE.BoxGeometry(b.width + 0.5, 0.45, b.depth + 0.5)),
        roofMat,
      );
      cornice.position.y = 0.3 + b.height + 0.22;
      const stripe = new THREE.Mesh(
        track(new THREE.BoxGeometry(b.width + 0.54, 0.14, b.depth + 0.54)),
        trimMat,
      );
      stripe.position.y = 0.3 + b.height + 0.08;
      g.add(cornice, stripe);
    } else {
      const roof = new THREE.Mesh(
        track(new THREE.ConeGeometry(Math.max(b.width, b.depth) * 0.76, 1.85, 4)),
        roofMat,
      );
      roof.rotation.y = Math.PI / 4;
      roof.scale.set(b.width / Math.max(b.width, b.depth), 1.0, b.depth / Math.max(b.width, b.depth));
      roof.position.y = 0.3 + b.height + 0.9;
      g.add(roof);

      const chimney = new THREE.Mesh(track(new THREE.BoxGeometry(0.55, 1.25, 0.55)), stoneMat);
      chimney.position.set(b.width * 0.26, 0.3 + b.height + 0.9, -b.depth * 0.18);
      g.add(chimney);
    }

    // Front Porch Stairs & Framed Doorway
    const frontZ = b.depth / 2;
    const step = new THREE.Mesh(track(new THREE.BoxGeometry(1.9, 0.22, 0.9)), stoneMat);
    step.position.set(0, 0.11, frontZ + 0.42);
    const doorFrame = new THREE.Mesh(track(new THREE.BoxGeometry(1.32, 2.05, 0.18)), trimMat);
    doorFrame.position.set(0, 1.25, frontZ + 0.03);
    const doorLeaf = new THREE.Mesh(track(new THREE.BoxGeometry(1.06, 1.88, 0.12)), woodMat);
    doorLeaf.position.set(0, 1.22, frontZ + 0.08);
    const handle = new THREE.Mesh(
      track(new THREE.SphereGeometry(0.055, 8, 8)),
      track(new THREE.MeshStandardMaterial({ color: '#FBBF24', metalness: 0.85, roughness: 0.2 })),
    );
    handle.position.set(0.36, 1.15, frontZ + 0.16);
    g.add(plinth, body, step, doorFrame, doorLeaf, handle);

    // Front Windows with flower boxes / shutters
    [-b.width * 0.28, b.width * 0.28].forEach((wx) => {
      const wFrame = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 0.95, 0.12)), trimMat);
      wFrame.position.set(wx, 1.78, frontZ + 0.04);
      const wGlass = new THREE.Mesh(track(new THREE.BoxGeometry(0.88, 0.74, 0.14)), winMat);
      wGlass.position.set(wx, 1.78, frontZ + 0.05);
      g.add(wFrame, wGlass);
    });

    // Category-specific Exterior Details (School Bell, Hospital Cross, Moto Bike Lift, Car Bay!)
    if (b.category === 'hospital') {
      const signBack = new THREE.Mesh(
        track(new THREE.BoxGeometry(1.6, 1.1, 0.14)),
        track(new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.3 })),
      );
      signBack.position.set(0, 0.3 + b.height + 0.35, frontZ + 0.28);
      const crossMat = track(
        new THREE.MeshStandardMaterial({
          color: '#EF4444',
          emissive: '#DC2626',
          emissiveIntensity: 0.45,
        }),
      );
      const cV = new THREE.Mesh(track(new THREE.BoxGeometry(0.24, 0.72, 0.1)), crossMat);
      const cH = new THREE.Mesh(track(new THREE.BoxGeometry(0.72, 0.24, 0.1)), crossMat);
      cV.position.set(0, 0.3 + b.height + 0.35, frontZ + 0.36);
      cH.position.copy(cV.position);
      g.add(signBack, cV, cH);
    } else if (b.category === 'school') {
      const clock = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.42, 0.42, 0.14, 18)),
        track(new THREE.MeshStandardMaterial({ color: '#FEF9C3', roughness: 0.35 })),
      );
      clock.rotation.x = Math.PI / 2;
      clock.position.set(0, 0.3 + b.height - 0.35, frontZ + 0.1);
      const flagPole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.035, 0.045, 3.0, 8)), darkMetalMat);
      flagPole.position.set(-b.width * 0.46, 1.5, frontZ + 1.0);
      const flag = new THREE.Mesh(track(new THREE.BoxGeometry(0.75, 0.45, 0.04)), accentMat);
      flag.position.set(-b.width * 0.46 + 0.38, 2.75, frontZ + 1.0);
      g.add(clock, flagPole, flag);
    } else if (b.category === 'moto_workshop') {
      const awning = new THREE.Mesh(track(new THREE.BoxGeometry(b.width * 0.88, 0.12, 2.1)), accentMat);
      awning.position.set(0, 2.55, frontZ + 1.05);
      awning.rotation.x = 0.15;
      const bikeA = buildStylizedMotorcycle('#EF4444', track);
      bikeA.position.set(-1.55, 0, frontZ + 1.45);
      bikeA.rotation.y = 0.45;
      const bikeB = buildStylizedMotorcycle('#38BDF8', track);
      bikeB.position.set(1.65, 0, frontZ + 1.45);
      bikeB.rotation.y = -0.35;
      g.add(awning, bikeA, bikeB);
    } else if (b.category === 'car_garage') {
      const bayShutter = new THREE.Mesh(
        track(new THREE.BoxGeometry(2.6, 2.25, 0.1)),
        track(new THREE.MeshStandardMaterial({ color: '#64748B', metalness: 0.5, roughness: 0.4 })),
      );
      bayShutter.position.set(2.1, 1.42, frontZ + 0.05);
      const parkedCar = buildStylizedCar('#0EA5E9', track);
      parkedCar.position.set(2.1, 0, frontZ + 2.3);
      parkedCar.rotation.y = 0.18;
      g.add(bayShutter, parkedCar);
    } else if (b.category === 'cafe' || b.category === 'bakery' || b.category === 'market') {
      const awning = new THREE.Mesh(track(new THREE.BoxGeometry(b.width * 0.9, 0.14, 1.45)), accentMat);
      awning.position.set(0, 2.45, frontZ + 0.72);
      awning.rotation.x = 0.22;
      g.add(awning);
    }

    // Cast shadows smoothly
    g.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        obj.castShadow = !isSoftwareGl;
        obj.receiveShadow = true;
      }
    });

    outdoorGroup.add(g);

    // Compute world-space stand point right in front of entrance door
    const localFront = new THREE.Vector3(0, 0, frontZ + 1.65);
    localFront.applyAxisAngle(new THREE.Vector3(0, 1, 0), b.facingYaw);
    const standPoint = new THREE.Vector3(b.worldX + localFront.x, 0, b.worldZ + localFront.z);

    // Door & Building Raycast Collider
    const doorCol = new THREE.Mesh(
      track(new THREE.BoxGeometry(Math.max(2.6, b.width * 0.55), 2.8, 2.2)),
      track(new THREE.MeshBasicMaterial({ visible: false })),
    );
    const colWorld = new THREE.Vector3(0, 1.4, frontZ * 0.6);
    colWorld.applyAxisAngle(new THREE.Vector3(0, 1, 0), b.facingYaw);
    doorCol.position.set(b.worldX + colWorld.x, 1.4, b.worldZ + colWorld.z);
    outdoorGroup.add(doorCol);

    registerTarget(
      `enter-${b.id}`,
      doorCol,
      {
        kind: 'enter_building',
        buildingId: b.id,
        labelId: `Masuk: ${b.nameId}`,
        labelEn: `Enter: ${b.nameEn}`,
        standPoint,
      },
      false,
    );
  };

  for (const b of TOWN_BUILDINGS) {
    buildExteriorBuilding(b);
  }

  // =========================================================================
  // 50 ARTICULATED LIVING TOWNSFOLK WITH SHARED GEOMETRIES (FAST FPS!)
  // =========================================================================
  const resHeadGeo = track(new THREE.SphereGeometry(0.22, 16, 14));
  const resTorsoGeo = track(
    new THREE.LatheGeometry(
      [
        new THREE.Vector2(0.01, 0),
        new THREE.Vector2(0.17, 0.02),
        new THREE.Vector2(0.165, 0.16),
        new THREE.Vector2(0.195, 0.36),
        new THREE.Vector2(0.18, 0.48),
        new THREE.Vector2(0.09, 0.53),
      ],
      14,
    ),
  );
  const resArmGeo = track(new THREE.CylinderGeometry(0.045, 0.036, 0.44, 10));
  resArmGeo.translate(0, -0.2, 0);
  const resLegGeo = track(new THREE.CylinderGeometry(0.056, 0.048, 0.58, 10));
  resLegGeo.translate(0, -0.29, 0);
  const resHairGeo = track(
    new THREE.SphereGeometry(0.232, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.6),
  );
  const resColliderGeo = track(new THREE.BoxGeometry(0.95, 1.9, 0.95));
  const invisibleMat = track(new THREE.MeshBasicMaterial({ visible: false }));

  const animatedResidents: AnimatedResidentNode[] = [];

  TOWN_RESIDENTS.forEach((r, idx) => {
    const rRoot = new THREE.Group();
    const baseScale =
      r.ageGroup === 'child'
        ? 0.76
        : r.ageGroup === 'teen'
          ? 0.9
          : r.ageGroup === 'elder_woman' || r.ageGroup === 'elder_man'
            ? 0.93
            : 1.0;
    rRoot.scale.setScalar(baseScale);

    const startX = r.wanderCenter[0] + Math.cos(idx * 1.3) * Math.min(1.5, r.wanderRadius * 0.4);
    const startZ = r.wanderCenter[1] + Math.sin(idx * 1.3) * Math.min(1.5, r.wanderRadius * 0.4);
    rRoot.position.set(startX, 0, startZ);

    const skinM = track(new THREE.MeshStandardMaterial({ color: r.skinColor, roughness: 0.55 }));
    const clothM = track(
      new THREE.MeshStandardMaterial({
        color:
          r.outfit === 'doctor_coat'
            ? '#F8FAFC'
            : r.outfit === 'school_uniform'
              ? '#E2E8F0'
              : r.primaryColor,
        roughness: 0.78,
      }),
    );
    const pantsM = track(new THREE.MeshStandardMaterial({ color: r.secondaryColor, roughness: 0.85 }));
    const hairM = track(new THREE.MeshStandardMaterial({ color: r.hairColor, roughness: 0.68 }));
    const accentM = track(new THREE.MeshStandardMaterial({ color: r.accentColor, roughness: 0.5 }));

    const legL = new THREE.Group();
    legL.position.set(-0.09, 0.58, 0);
    legL.add(new THREE.Mesh(resLegGeo, pantsM));
    const legR = new THREE.Group();
    legR.position.set(0.09, 0.58, 0);
    legR.add(new THREE.Mesh(resLegGeo, pantsM));

    const torso = new THREE.Group();
    torso.position.set(0, 0.56, 0);
    const torsoMesh = new THREE.Mesh(resTorsoGeo, clothM);
    torsoMesh.scale.set(1.04, 1.0, 0.78);
    torso.add(torsoMesh);

    const armL = new THREE.Group();
    armL.position.set(-0.21, 0.45, 0);
    armL.add(new THREE.Mesh(resArmGeo, r.outfit === 'doctor_coat' ? clothM : skinM));
    const armR = new THREE.Group();
    armR.position.set(0.21, 0.45, 0);
    armR.add(new THREE.Mesh(resArmGeo, r.outfit === 'doctor_coat' ? clothM : skinM));

    const head = new THREE.Group();
    head.position.set(0, 0.72, 0);
    head.add(new THREE.Mesh(resHeadGeo, skinM));
    const hair = new THREE.Mesh(resHairGeo, hairM);
    hair.position.set(0, 0.04, -0.02);
    hair.rotation.x = -0.22;
    head.add(hair);

    // Distinct eyes + grandma/grandpa glasses or hat
    const eyeGeo = track(new THREE.SphereGeometry(0.028, 6, 6));
    const eyeMat = track(new THREE.MeshBasicMaterial({ color: '#1E293B' }));
    [-0.072, 0.072].forEach((ex) => {
      const eye = new THREE.Mesh(eyeGeo, eyeMat);
      eye.position.set(ex, 0.02, 0.195);
      head.add(eye);
    });

    if (r.accessory === 'hat') {
      const brim = new THREE.Mesh(track(new THREE.CylinderGeometry(0.28, 0.28, 0.04, 12)), accentM);
      brim.position.set(0, 0.16, 0.04);
      head.add(brim);
    }

    torso.add(armL, armR, head);
    rRoot.add(legL, legR, torso);

    const col = new THREE.Mesh(resColliderGeo, invisibleMat);
    col.position.y = 0.95;
    rRoot.add(col);

    outdoorGroup.add(rRoot);

    registerTarget(
      `resident-${r.id}`,
      col,
      {
        kind: 'talk_resident',
        residentId: r.id,
        labelId: `${r.name} · ${r.roleId}`,
        labelEn: `${r.name} · ${r.roleEn}`,
        standPoint: new THREE.Vector3(startX, 0, startZ + 1.25),
      },
      false,
    );

    animatedResidents.push({
      spec: r,
      root: rRoot,
      torso,
      head,
      armL,
      armR,
      legL,
      legR,
      walkPhase: idx * 0.73,
      walkAngle: (idx % 8) * (Math.PI / 4),
      speed: r.ageGroup === 'child' ? 1.35 : r.ageGroup === 'elder_woman' || r.ageGroup === 'elder_man' ? 0.65 : 0.95,
      baseScale,
    });
  });

  // =========================================================================
  // ENTERABLE FULL-FURNISHED BUILDING INTERIORS (ZERO EMPTY BOXES!)
  // =========================================================================
  let activeInteriorBuildingId: string | null = null;

  const clearInterior = () => {
    while (interiorContainer.children.length > 0) {
      interiorContainer.remove(interiorContainer.children[0]);
    }
    for (const d of interiorDisposables) d.dispose();
    interiorDisposables.length = 0;
    interiorColliders.length = 0;

    // Rebuild colliders array to contain only outdoor colliders + active interior colliders
    colliders.length = 0;
    for (const c of outdoorColliders) colliders.push(c);
  };

  const buildInterior = (buildingId: string | null) => {
    clearInterior();
    activeInteriorBuildingId = buildingId;

    if (!buildingId) {
      outdoorGroup.visible = true;
      interiorContainer.visible = false;
      return;
    }

    const spec = TOWN_BUILDINGS.find((b) => b.id === buildingId);
    if (!spec) {
      outdoorGroup.visible = true;
      interiorContainer.visible = false;
      return;
    }

    outdoorGroup.visible = false;
    interiorContainer.visible = true;

    const w = Math.max(8.4, spec.width + 2.2);
    const d = Math.max(7.2, spec.depth + 2.0);
    const h = 4.0;

    const floorMat = trackInt(
      new THREE.MeshStandardMaterial({
        map: trackInt(createWoodTexture(spec.floorColor, maxAnisotropy)),
        roughness: 0.72,
      }),
    );
    const wallMat = trackInt(
      new THREE.MeshStandardMaterial({
        map: trackInt(createPlasterTexture(spec.wallColor)),
        roughness: 0.85,
      }),
    );
    const trimMat = trackInt(new THREE.MeshStandardMaterial({ color: spec.trimColor, roughness: 0.7 }));
    const accentMat = trackInt(
      new THREE.MeshStandardMaterial({ color: spec.accentColor, roughness: 0.38 }),
    );
    const woodIntMat = trackInt(
      new THREE.MeshStandardMaterial({ map: trackInt(createWoodTexture('#854D0E', 2)), roughness: 0.7 }),
    );

    const floor = new THREE.Mesh(trackInt(new THREE.BoxGeometry(w, 0.14, d)), floorMat);
    floor.position.set(0, -0.07, 0);
    floor.receiveShadow = true;

    const backWall = new THREE.Mesh(trackInt(new THREE.BoxGeometry(w, h, 0.22)), wallMat);
    backWall.position.set(0, h / 2, -d / 2);
    const leftWall = new THREE.Mesh(trackInt(new THREE.BoxGeometry(0.22, h, d)), wallMat);
    leftWall.position.set(-w / 2, h / 2, 0);
    const rightWall = leftWall.clone();
    rightWall.position.x = w / 2;

    const warmCeilingLight = new THREE.PointLight('#FEF3C7', 2.2, 16);
    warmCeilingLight.position.set(0, 3.4, 0);
    interiorContainer.add(floor, backWall, leftWall, rightWall, warmCeilingLight);

    // Sunlit window on back wall
    const winFrame = new THREE.Mesh(trackInt(new THREE.BoxGeometry(1.9, 1.35, 0.1)), trimMat);
    winFrame.position.set(-w * 0.25, 2.15, -d / 2 + 0.14);
    const winGlass = new THREE.Mesh(
      trackInt(new THREE.PlaneGeometry(1.65, 1.1)),
      trackInt(
        new THREE.MeshStandardMaterial({
          color: '#E0F2FE',
          emissive: '#FDE68A',
          emissiveIntensity: 0.8,
        }),
      ),
    );
    winGlass.position.set(-w * 0.25, 2.15, -d / 2 + 0.2);
    interiorContainer.add(winFrame, winGlass);

    // Rug in center
    const rug = new THREE.Mesh(
      trackInt(new THREE.CylinderGeometry(1.9, 1.9, 0.03, 28)),
      trackInt(new THREE.MeshPhysicalMaterial({ color: spec.accentColor, roughness: 0.9, sheen: 0.5 })),
    );
    rug.position.set(0, 0.015, 0.4);
    interiorContainer.add(rug);

    // Exit Door Mat at South edge to walk back outside
    const exitMat = new THREE.Mesh(
      trackInt(new THREE.BoxGeometry(1.8, 0.05, 0.9)),
      trackInt(
        new THREE.MeshStandardMaterial({
          color: '#F59E0B',
          emissive: '#D97706',
          emissiveIntensity: 0.4,
        }),
      ),
    );
    exitMat.position.set(0, 0.03, d / 2 - 0.55);
    interiorContainer.add(exitMat);

    const exitCol = new THREE.Mesh(
      trackInt(new THREE.BoxGeometry(2.0, 1.6, 1.2)),
      trackInt(new THREE.MeshBasicMaterial({ visible: false })),
    );
    exitCol.position.set(0, 0.8, d / 2 - 0.55);
    interiorContainer.add(exitCol);
    registerTarget(
      `exit-${spec.id}`,
      exitCol,
      {
        kind: 'exit_building',
        buildingId: spec.id,
        labelId: 'Keluar ke Jalan Kota',
        labelEn: 'Exit to Town Street',
        standPoint: new THREE.Vector3(0, 0, d / 2 - 1.2),
      },
      true,
    );

    // Furnish room authentically according to building category!
    if (spec.category === 'school') {
      // Chalkboard, Teacher Desk, Globe + 6 Student Desks & Chairs!
      const boardFrame = new THREE.Mesh(trackInt(new THREE.BoxGeometry(3.4, 1.4, 0.1)), trimMat);
      boardFrame.position.set(0.9, 2.0, -d / 2 + 0.16);
      const boardSurface = new THREE.Mesh(
        trackInt(new THREE.BoxGeometry(3.15, 1.18, 0.12)),
        trackInt(new THREE.MeshStandardMaterial({ color: '#14532D', roughness: 0.85 })),
      );
      boardSurface.position.set(0.9, 2.0, -d / 2 + 0.18);
      const tDesk = new THREE.Mesh(trackInt(new THREE.BoxGeometry(1.7, 0.78, 0.8)), woodIntMat);
      tDesk.position.set(1.2, 0.39, -d / 2 + 1.35);
      interiorContainer.add(boardFrame, boardSurface, tDesk);

      for (let row = 0; row < 2; row++) {
        for (let col = 0; col < 3; col++) {
          const sx = -2.2 + col * 2.1;
          const sz = -0.3 + row * 1.75;
          const desk = new THREE.Mesh(trackInt(new THREE.BoxGeometry(1.1, 0.68, 0.6)), woodIntMat);
          desk.position.set(sx, 0.34, sz);
          const chair = new THREE.Mesh(trackInt(new THREE.BoxGeometry(0.55, 0.45, 0.5)), accentMat);
          chair.position.set(sx, 0.22, sz + 0.58);
          interiorContainer.add(desk, chair);
        }
      }
    } else if (spec.category === 'hospital') {
      // Clinical Beds + Vital Monitors + Reception Counter + Medicine Cabinet
      const counter = new THREE.Mesh(trackInt(new THREE.BoxGeometry(2.6, 0.96, 0.85)), wallMat);
      counter.position.set(-2.3, 0.48, -d / 2 + 1.2);
      const redCrossMat = trackInt(
        new THREE.MeshStandardMaterial({ color: '#EF4444', emissive: '#DC2626', emissiveIntensity: 0.4 }),
      );
      const cV = new THREE.Mesh(trackInt(new THREE.BoxGeometry(0.18, 0.55, 0.08)), redCrossMat);
      const cH = new THREE.Mesh(trackInt(new THREE.BoxGeometry(0.55, 0.18, 0.08)), redCrossMat);
      cV.position.set(-2.3, 2.35, -d / 2 + 0.16);
      cH.position.copy(cV.position);
      interiorContainer.add(counter, cV, cH);

      [-0.4, 2.3].forEach((bx) => {
        const frame = new THREE.Mesh(trackInt(new THREE.BoxGeometry(1.35, 0.42, 2.2)), trimMat);
        frame.position.set(bx, 0.21, -d / 2 + 1.5);
        const mattress = new THREE.Mesh(
          trackInt(new THREE.BoxGeometry(1.22, 0.22, 2.06)),
          trackInt(new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.7 })),
        );
        mattress.position.set(bx, 0.48, -d / 2 + 1.5);
        const blanket = new THREE.Mesh(trackInt(new THREE.BoxGeometry(1.24, 0.24, 1.1)), accentMat);
        blanket.position.set(bx, 0.5, -d / 2 + 1.9);
        const monitorStand = new THREE.Mesh(
          trackInt(new THREE.BoxGeometry(0.32, 1.3, 0.32)),
          trackInt(new THREE.MeshStandardMaterial({ color: '#475569', roughness: 0.4 })),
        );
        monitorStand.position.set(bx + 0.85, 0.65, -d / 2 + 0.8);
        const screen = new THREE.Mesh(
          trackInt(new THREE.BoxGeometry(0.46, 0.36, 0.12)),
          trackInt(
            new THREE.MeshStandardMaterial({
              color: '#0F172A',
              emissive: '#10B981',
              emissiveIntensity: 0.75,
            }),
          ),
        );
        screen.position.set(bx + 0.85, 1.38, -d / 2 + 0.8);
        interiorContainer.add(frame, mattress, blanket, monitorStand, screen);
      });
    } else if (spec.category === 'moto_workshop') {
      // Hydraulic Motorcycle Lift + 2 Motorcycles + Red Tool Chest + Tire Rack
      const lift = new THREE.Mesh(trackInt(new THREE.BoxGeometry(1.2, 0.22, 2.2)), accentMat);
      lift.position.set(-1.4, 0.11, -0.4);
      const liftBike = buildStylizedMotorcycle('#EF4444', trackInt);
      liftBike.position.set(-1.4, 0.22, -0.4);
      const secondBike = buildStylizedMotorcycle('#10B981', trackInt);
      secondBike.position.set(2.2, 0, -1.2);
      secondBike.rotation.y = -0.5;
      const toolChest = new THREE.Mesh(
        trackInt(new THREE.BoxGeometry(1.8, 1.05, 0.72)),
        trackInt(new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.35 })),
      );
      toolChest.position.set(0.6, 0.525, -d / 2 + 0.65);
      interiorContainer.add(lift, liftBike, secondBike, toolChest);
    } else if (spec.category === 'car_garage') {
      // Hydraulic Service Bay + Full 3D Car inside + Tire Stack + Tool Workbench
      const bayRamp = new THREE.Mesh(
        trackInt(new THREE.BoxGeometry(2.8, 0.14, 4.0)),
        trackInt(new THREE.MeshStandardMaterial({ color: '#F59E0B', roughness: 0.6 })),
      );
      bayRamp.position.set(-1.1, 0.07, -0.2);
      const car = buildStylizedCar('#EF4444', trackInt);
      car.position.set(-1.1, 0.14, -0.2);
      const workbench = new THREE.Mesh(trackInt(new THREE.BoxGeometry(2.2, 0.9, 0.78)), trimMat);
      workbench.position.set(2.2, 0.45, -d / 2 + 0.7);
      interiorContainer.add(bayRamp, car, workbench);
    } else if (spec.category === 'cafe' || spec.category === 'bakery' || spec.category === 'market') {
      // Service Counter, Pastry Display / Produce Crates, Bistro Tables & Chairs
      const counter = new THREE.Mesh(trackInt(new THREE.BoxGeometry(3.4, 1.0, 0.85)), woodIntMat);
      counter.position.set(0.5, 0.5, -d / 2 + 1.25);
      const displayCase = new THREE.Mesh(
        trackInt(new THREE.BoxGeometry(1.4, 0.65, 0.68)),
        trackInt(new THREE.MeshPhysicalMaterial({ color: '#E0F2FE', transparent: true, opacity: 0.48 })),
      );
      displayCase.position.set(0.5, 1.32, -d / 2 + 1.25);
      interiorContainer.add(counter, displayCase);

      [-2.1, 2.1].forEach((tx) => {
        const tableTop = new THREE.Mesh(trackInt(new THREE.CylinderGeometry(0.65, 0.65, 0.08, 18)), woodIntMat);
        tableTop.position.set(tx, 0.75, 1.1);
        const leg = new THREE.Mesh(trackInt(new THREE.CylinderGeometry(0.08, 0.12, 0.75, 10)), trimMat);
        leg.position.set(tx, 0.375, 1.1);
        interiorContainer.add(tableTop, leg);
      });
    } else {
      // Full Cozy Furnished Home / Library / Tech Lab: Sofa, Bed/Desk, Bookshelf, Kitchen Counter & Stove!
      const bedFrame = new THREE.Mesh(trackInt(new THREE.BoxGeometry(1.65, 0.42, 2.25)), woodIntMat);
      bedFrame.position.set(-w / 2 + 1.25, 0.21, -d / 2 + 1.4);
      const blanket = new THREE.Mesh(trackInt(new THREE.BoxGeometry(1.56, 0.22, 1.45)), accentMat);
      blanket.position.set(-w / 2 + 1.25, 0.46, -d / 2 + 1.75);
      const pillow = new THREE.Mesh(
        trackInt(new THREE.BoxGeometry(1.1, 0.16, 0.46)),
        trackInt(new THREE.MeshStandardMaterial({ color: '#FAF8F5', roughness: 0.8 })),
      );
      pillow.position.set(-w / 2 + 1.25, 0.5, -d / 2 + 0.65);

      const sofa = new THREE.Mesh(trackInt(new THREE.BoxGeometry(2.1, 0.62, 0.92)), accentMat);
      sofa.position.set(0.4, 0.31, -0.3);
      const shelf = new THREE.Mesh(trackInt(new THREE.BoxGeometry(1.5, 1.9, 0.45)), woodIntMat);
      shelf.position.set(w / 2 - 1.1, 0.95, -d / 2 + 0.45);
      const kitchenCounter = new THREE.Mesh(trackInt(new THREE.BoxGeometry(2.0, 0.86, 0.75)), woodIntMat);
      kitchenCounter.position.set(w / 2 - 1.15, 0.43, 1.0);
      const pot = new THREE.Mesh(
        trackInt(new THREE.CylinderGeometry(0.22, 0.18, 0.22, 14)),
        trackInt(new THREE.MeshStandardMaterial({ color: '#D97706', metalness: 0.7, roughness: 0.28 })),
      );
      pot.position.set(w / 2 - 1.15, 0.97, 1.0);

      interiorContainer.add(bedFrame, blanket, pillow, sofa, shelf, kitchenCounter, pot);
    }

    // Spawn each building's Interactive Game-Style Note Prop inside!
    const roomNotes = TOWN_INTERACTIVE_NOTES.filter((n) => n.buildingId === spec.id);
    roomNotes.forEach((note, idx) => {
      const noteProp = buildInteractiveNoteProp(note, spec.accentColor, trackInt);
      const nx = idx === 0 ? 1.85 : -1.85;
      const nz = -0.35;
      noteProp.position.set(nx, 0, nz);
      interiorContainer.add(noteProp);

      const noteCol = new THREE.Mesh(
        trackInt(new THREE.BoxGeometry(1.2, 1.8, 1.2)),
        trackInt(new THREE.MeshBasicMaterial({ visible: false })),
      );
      noteCol.position.set(nx, 0.9, nz);
      interiorContainer.add(noteCol);
      registerTarget(
        `note-${note.id}`,
        noteCol,
        {
          kind: 'open_note',
          noteId: note.id,
          labelId: `Baca: ${note.titleId}`,
          labelEn: `Read: ${note.titleEn}`,
          standPoint: new THREE.Vector3(nx, 0, nz + 0.95),
        },
        true,
      );
    });

    // Sync active colliders
    colliders.length = 0;
    for (const c of interiorColliders) colliders.push(c);
  };

  interiorContainer.visible = false;
  scene.add(root);

  const update = (timeSec: number, deltaSec: number, playerPos: THREE.Vector3) => {
    const dt = Math.min(0.1, Math.max(0.001, deltaSec));
    sun.position.set(playerPos.x + 14, 24, playerPos.z + 18);
    sun.target.position.copy(playerPos);

    if (activeInteriorBuildingId !== null) return;

    // Gentle living crowd walk & proximity wave for all 50 townsfolk!
    for (let i = 0; i < animatedResidents.length; i++) {
      const n = animatedResidents[i];
      const distPlayer = Math.hypot(
        playerPos.x - n.root.position.x,
        playerPos.z - n.root.position.z,
      );
      const isClose = distPlayer < 3.4;

      if (isClose) {
        // Turn gently to face player & wave hello
        const yawToPlayer = Math.atan2(
          playerPos.x - n.root.position.x,
          playerPos.z - n.root.position.z,
        );
        n.root.rotation.y = yawToPlayer;
        n.legL.rotation.x = 0;
        n.legR.rotation.x = 0;
        n.armR.rotation.z = 2.25 + Math.sin(timeSec * 6.0 + n.walkPhase) * 0.25;
        n.armL.rotation.z = -0.15;
        n.head.rotation.y = Math.sin(timeSec * 2.0 + n.walkPhase) * 0.12;
      } else {
        // Gentle town patrol around wander center
        const t = timeSec * n.speed * 0.45 + n.walkPhase;
        const nextX = n.spec.wanderCenter[0] + Math.cos(t) * n.spec.wanderRadius;
        const nextZ = n.spec.wanderCenter[1] + Math.sin(t * 0.8) * (n.spec.wanderRadius * 0.65);
        const dx = nextX - n.root.position.x;
        const dz = nextZ - n.root.position.z;
        n.root.position.x = nextX;
        n.root.position.z = nextZ;
        if (Math.hypot(dx, dz) > 0.001) {
          n.root.rotation.y = Math.atan2(dx, dz);
        }

        // Distance LOD: only animate limbs within 28m
        if (distPlayer < 28) {
          const stride = Math.sin(timeSec * 4.8 * n.speed + n.walkPhase) * 0.42;
          n.legL.rotation.x = stride;
          n.legR.rotation.x = -stride;
          n.armL.rotation.x = -stride * 0.65;
          n.armR.rotation.x = stride * 0.65;
          n.armR.rotation.z = 0.14;
          n.armL.rotation.z = -0.14;
        }
      }
    }
  };

  const dispose = () => {
    clearInterior();
    scene.remove(root);
    for (const d of disposables) d.dispose();
  };

  return {
    root,
    outdoorGroup,
    interiorContainer,
    colliders,
    targetMap,
    get activeInteriorBuildingId() {
      return activeInteriorBuildingId;
    },
    buildInterior,
    update,
    dispose,
  };
}
