import test from 'node:test';
import assert from 'node:assert/strict';
import {
  alertNearestGuard,
  circleIntersectsRect,
  computeFlashlightPolygon,
  computeFogRadius,
  computeHiddenInShadow,
  computeMinimapSightRadius,
  computeNearestWaterVolume,
  computeProximityStepVolume,
  createNewGameState,
  DETECTION_GRACE_SECONDS,
  evaluateGuardDetection,
  evaluateKnockPattern,
  evaluatePersuasionOutcome,
  getActiveObjectives,
  getActiveObjectiveTarget,
  getBlockingGuardTrigger,
  getCameraZoom,
  getChapterRumor,
  getEffectiveNightGamma,
  getRoomAmbienceProfile,
  getStanceParams,
  getSurfaceStepKind,
  hasLineOfSight,
  initAmbientNpcRuntimes,
  initGuardRuntimes,
  isCrowdedRoomId,
  isPlayerInAmbushZone,
  MAX_ESCAPES,
  resolveDetection,
  moveWithWallCollision,
  NOISE_ALERT_THRESHOLD,
  roomNeedsNoiseMeter,
  segmentIntersectsRect,
  skipChapterState,
  skipMapState,
  SPRINT_EXHAUSTED_RECOVERY_SECONDS,
  SPRINT_MAX_SECONDS,
  SPRINT_PARTIAL_RECOVERY_SECONDS,
  stepAmbientNpc,
  stepAmbientNpcs,
  stepGuardPatrol,
  stepNoiseLevel,
  stepSprintStamina,
  turnGuardsOnNearbySprint,
} from './stealth';
import { getDoorArrow } from './sceneryRenderer';
import { computeMapExportLayout } from './mapExporter';
import { buildGodotProjectTextFiles, listGodotProjectManifest } from './godotProjectExporter';
import { listTexturePackManifest } from './texturePackExporter';
import { ROOMS } from '../data/chapters';
import { ENCOUNTERS } from '../data/encounters';
import { AmbientNpcDef, GuardPatrol, InteractableProp, Rect } from '../types/game';

test('wall blocks guard line of sight and clips flashlight polygon', () => {
  const wall: Rect = { x: 200, y: 100, w: 40, h: 120 };
  const origin = { x: 100, y: 160 };
  const behindWall = { x: 320, y: 160 };

  assert.equal(hasLineOfSight(origin, behindWall, [wall]), false);
  assert.equal(hasLineOfSight(origin, { x: 180, y: 160 }, [wall]), true);

  const poly = computeFlashlightPolygon(origin, 0, Math.PI / 3, 250, [wall], 10);
  // Center ray should stop near x = 200 (wall left edge)
  const centerRay = poly[Math.floor(poly.length / 2)];
  assert.ok(centerRay.x <= 201, `Expected ray to stop at wall, got x=${centerRay.x}`);
});

test('Cyan Attack stay-still rule protects player holding breath in shadow', () => {
  const guardDef: GuardPatrol = {
    id: 'g1',
    label: 'Lính tuần',
    kind: 'nhat',
    waypoints: [
      { x: 100, y: 200 },
      { x: 300, y: 200 },
    ],
    speed: 60,
    fovAngle: Math.PI / 3,
    fovRange: 180,
  };
  const guard = initGuardRuntimes([guardDef])[0];

  // Player in shadow, holding breath, completely still -> NOT spotted
  const safeRes = evaluateGuardDetection({
    playerPos: { x: 200, y: 200 },
    isMoving: false,
    holdingBreath: true,
    breathStamina: 0.8,
    inShadow: true,
    guard,
    walls: [],
    hazards: [],
  });
  assert.equal(safeRes.spotted, false);

  // Player moving inside the beam -> SPOTTED
  const caughtRes = evaluateGuardDetection({
    playerPos: { x: 200, y: 200 },
    isMoving: true,
    holdingBreath: true,
    breathStamina: 0.8,
    inShadow: false,
    guard,
    walls: [],
    hazards: [],
  });
  assert.equal(caughtRes.spotted, true);
});

test('moveWithWallCollision prevents walking through walls', () => {
  const walls: Rect[] = [{ x: 150, y: 100, w: 50, h: 100 }];
  const moved = moveWithWallCollision({ x: 135, y: 150 }, 30, 0, 12, walls, 800, 600);
  assert.equal(moved.x, 135);
  assert.equal(moved.y, 150);
});

test('guard patrol advances along waypoints and rotates facing', () => {
  const guardDef: GuardPatrol = {
    id: 'g2',
    label: 'Lính tuần',
    kind: 'bao_an',
    waypoints: [
      { x: 0, y: 0 },
      { x: 100, y: 0 },
    ],
    speed: 50,
    fovAngle: 1.0,
    fovRange: 150,
  };
  let guard = initGuardRuntimes([guardDef])[0];
  guard = stepGuardPatrol(guard, 1);
  assert.ok(Math.abs(guard.pos.x - 50) < 0.01);
  assert.equal(guard.facing, 0);
});

test('alertNearestGuard redirects nearest guard toward noise location', () => {
  const g1: GuardPatrol = {
    id: 'near',
    label: 'Gần',
    kind: 'nhat',
    waypoints: [
      { x: 100, y: 100 },
      { x: 200, y: 100 },
    ],
    speed: 60,
    fovAngle: 1.0,
    fovRange: 160,
  };
  const g2: GuardPatrol = {
    id: 'far',
    label: 'Xa',
    kind: 'bao_an',
    waypoints: [
      { x: 900, y: 600 },
      { x: 1000, y: 600 },
    ],
    speed: 50,
    fovAngle: 1.0,
    fovRange: 160,
  };
  const runtimes = initGuardRuntimes([g1, g2]);
  const alerted = alertNearestGuard(runtimes, { x: 100, y: 240 }, 400);
  assert.ok((alerted[0].alertTimer ?? 0) > 3);
  assert.ok(Math.abs(alerted[0].facing - Math.PI / 2) < 0.05);
  assert.equal(alerted[1].alertTimer ?? 0, 0);

  const stepped = stepGuardPatrol(alerted[0], 1);
  assert.ok(stepped.pos.y > 100, 'Alerted guard should walk toward noise coordinate');
});

test('knock code evaluator validates 3 slow, 2 fast, pause, 1 light tap', () => {
  assert.equal(evaluateKnockPattern([420, 410, 400, 180, 560]).valid, true);
  assert.equal(evaluateKnockPattern([120, 140, 400, 180, 560]).valid, false);
  assert.equal(evaluateKnockPattern([420, 410, 400, 180, 150]).valid, false);
  assert.equal(evaluateKnockPattern([420, 410]).valid, false);
});

test('persuasion trust evaluator requires >= 5 trust points', () => {
  assert.equal(evaluatePersuasionOutcome(4, 5), false);
  assert.equal(evaluatePersuasionOutcome(5, 5), true);
  assert.equal(evaluatePersuasionOutcome(6, 5), true);
});

test('objectives progress cleanly through Chapter 1 milestones', () => {
  const state = createNewGameState('Minh', 'nam');
  let objs = getActiveObjectives(state);
  assert.equal(objs[0].id, 'ch1_brief');

  state.flags.talkedChiHanhCh1 = true;
  state.flags.tookLeafletsCh1 = true;
  objs = getActiveObjectives(state);
  assert.equal(objs[0].id, 'ch1_posters');
  assert.equal(objs[0].progressText, '0/5');

  state.flags.postedWalls = ['w1', 'w2', 'w3', 'w4', 'w5'];
  objs = getActiveObjectives(state);
  assert.ok(objs.some((o) => o.id === 'ch1_printer'));
});

test('skipChapterState advances cleanly Ch1 -> Ch2 -> Ch3 -> Ending', () => {
  const s1 = createNewGameState('Minh', 'nam');
  const r2 = skipChapterState(s1);
  assert.equal(r2.toEnding, false);
  assert.equal(r2.nextState.chapter, 2);
  assert.equal(r2.nextState.roomId, 'ch2_rap_hat');
  assert.equal(r2.nextState.flags.printerUnlockedCh1, true);

  const r3 = skipChapterState(r2.nextState);
  assert.equal(r3.toEnding, false);
  assert.equal(r3.nextState.chapter, 3);
  assert.equal(r3.nextState.roomId, 'ch3_xuat_quan');
  assert.equal(r3.nextState.flags.heartbeatDoneCh2, true);

  const end = skipChapterState(r3.nextState);
  assert.equal(end.toEnding, true);
  assert.equal(end.nextState.roomId, 'ch3_ba_dinh');
  assert.equal(end.nextState.flags.raisedFlagPalaceCh3, true);
});

test('computeMapExportLayout reserves top-left header and encloses full room', () => {
  const small = computeMapExportLayout(720, 480);
  assert.ok(small.canvasWidth >= 960);
  assert.ok(small.canvasHeight > small.topHeader + 480 * small.scale);

  const wide = computeMapExportLayout(1400, 720);
  assert.ok(wide.canvasWidth > 1400);
  assert.ok(wide.topHeader >= 70);
});

test('all 15 rooms have valid door spawns, defined encounters, no Hàng Phè typo, and no ellipsis labels', () => {
  const roomList = Object.values(ROOMS);
  assert.equal(roomList.length, 15);
  assert.ok(ROOMS.ch3_dem_19_8);

  for (const room of roomList) {
    assert.ok(!/Hàng Phè(?!n)/.test(room.title), `Unexpected typo in ${room.id}`);
    // Default spawn must not overlap walls
    for (const wall of room.walls) {
      assert.equal(
        circleIntersectsRect(room.defaultSpawn.x, room.defaultSpawn.y, 12, wall),
        false,
        `Default spawn overlaps wall in ${room.id}`
      );
    }

    for (const prop of room.props) {
      assert.ok(!prop.label.includes('…') && !prop.label.includes('...'), `Truncated label in ${room.id}: ${prop.label}`);
      if (prop.encounterId) {
        assert.ok(ENCOUNTERS[prop.encounterId], `Missing encounter ${prop.encounterId} in ${room.id}`);
      }
      if (prop.kind === 'door' && prop.targetRoom) {
        assert.ok(prop.doorRole === 'forward' || prop.doorRole === 'back', `Door ${prop.id} missing doorRole`);
        const target = ROOMS[prop.targetRoom];
        assert.ok(target, `Missing targetRoom ${prop.targetRoom}`);
        const sx = prop.spawnX ?? target.defaultSpawn.x;
        const sy = prop.spawnY ?? target.defaultSpawn.y;
        assert.ok(sx > 48 && sx < target.width - 48, `SpawnX out of bounds for ${prop.id} -> ${target.id}`);
        assert.ok(sy > 48 && sy < target.height - 48, `SpawnY out of bounds for ${prop.id} -> ${target.id}`);
        for (const tw of target.walls) {
          assert.equal(
            circleIntersectsRect(sx, sy, 12, tw),
            false,
            `Door ${prop.id} spawns player inside wall of ${target.id}`
          );
        }
      }
    }

    if (room.ambientNpcs) {
      for (const npc of room.ambientNpcs) {
        const minPts = npc.freeRoam ? 1 : 2;
        assert.ok(npc.waypoints.length >= minPts, `Ambient NPC ${npc.id} in ${room.id} needs >= ${minPts} waypoint(s)`);
        for (const wp of npc.waypoints) {
          assert.ok(wp.x > 48 && wp.x < room.width - 48, `Ambient NPC ${npc.id} waypoint x out of bounds in ${room.id}: ${wp.x}`);
          assert.ok(wp.y > 48 && wp.y < room.height - 48, `Ambient NPC ${npc.id} waypoint y out of bounds in ${room.id}: ${wp.y}`);
        }
      }
    }
  }
});

test('ambient NPC stroll steps along waypoints and perimeter door arrows span all 4 directions', () => {
  const npcDef: AmbientNpcDef = {
    id: 'civ_test',
    label: 'Dân phố',
    role: 'civilian',
    color: '#8D8070',
    speed: 40,
    waypoints: [
      { x: 100, y: 100 },
      { x: 200, y: 100 },
    ],
  };
  let runtime = initAmbientNpcRuntimes([npcDef])[0];
  runtime = stepAmbientNpc(runtime, 1);
  assert.ok(Math.abs(runtime.pos.x - 140) < 0.01);

  const arrows = new Set<string>();
  for (const room of Object.values(ROOMS)) {
    for (const prop of room.props) {
      if (prop.kind === 'door') {
        arrows.add(getDoorArrow(prop, room));
      }
    }
  }
  assert.ok(arrows.has('↑') && arrows.has('↓') && arrows.has('←') && arrows.has('→'), `Expected all 4 door directions, got ${Array.from(arrows).join(',')}`);
});

test('skipChapterState spawns never intersect room walls', () => {
  const s1 = createNewGameState('Minh', 'nam');
  const s2 = skipChapterState(s1).nextState;
  const s3 = skipChapterState(s2).nextState;

  for (const st of [s1, s2, s3]) {
    const room = ROOMS[st.roomId];
    for (const wall of room.walls) {
      assert.equal(
        circleIntersectsRect(st.playerPos.x, st.playerPos.y, 12, wall),
        false,
        `Skip spawn in ${st.roomId} intersects wall`
      );
    }
  }
});

test('getStanceParams orders sprint > walk > sneak for speed and noise', () => {
  const sprint = getStanceParams('sprint');
  const walk = getStanceParams('walk');
  const sneak = getStanceParams('sneak');

  assert.ok(sprint.speed > walk.speed && walk.speed > sneak.speed);
  assert.ok(sprint.noiseRadius > walk.noiseRadius && walk.noiseRadius > sneak.noiseRadius);
  assert.equal(sneak.noiseRadius, 0);
});

test('acoustic detection hears sprint from afar, walk up close, and sneak stays silent', () => {
  const guardDef: GuardPatrol = {
    id: 'g_hear',
    label: 'Lính nghe',
    kind: 'nhat',
    waypoints: [
      { x: 200, y: 200 },
      { x: 300, y: 200 },
    ],
    speed: 40,
    fovAngle: Math.PI / 3,
    fovRange: 140,
  };
  const guard = initGuardRuntimes([guardDef])[0]; // facing right (+x)

  // Behind the guard at 110px: sprint raises high warning, walk does not hear yet
  const behindSprint = evaluateGuardDetection({
    playerPos: { x: 90, y: 200 },
    isMoving: true,
    holdingBreath: false,
    breathStamina: 1,
    inShadow: false,
    guard,
    walls: [],
    hazards: [],
    moveStance: 'sprint',
  });
  const behindWalk = evaluateGuardDetection({
    playerPos: { x: 90, y: 200 },
    isMoving: true,
    holdingBreath: false,
    breathStamina: 1,
    inShadow: false,
    guard,
    walls: [],
    hazards: [],
    moveStance: 'walk',
  });
  assert.ok(behindSprint.warningLevel > 0.9);
  assert.ok(behindWalk.warningLevel < 0.7);

  // Behind the guard at 50px: normal walk alerts/spots, sneak stays silent
  const closeWalk = evaluateGuardDetection({
    playerPos: { x: 150, y: 200 },
    isMoving: true,
    holdingBreath: false,
    breathStamina: 1,
    inShadow: false,
    guard,
    walls: [],
    hazards: [],
    moveStance: 'walk',
  });
  const closeSneak = evaluateGuardDetection({
    playerPos: { x: 150, y: 200 },
    isMoving: true,
    holdingBreath: false,
    breathStamina: 1,
    inShadow: false,
    guard,
    walls: [],
    hazards: [],
    moveStance: 'sneak',
  });
  assert.equal(closeWalk.spotted, true);
  assert.equal(closeSneak.spotted, false);
});

test('stepAmbientNpcs lets free-roam NPCs move and initiate pairwise conversations', () => {
  const defs: AmbientNpcDef[] = [
    {
      id: 'npc_a',
      label: 'Người dân A',
      role: 'civilian',
      color: '#8D8070',
      speed: 35,
      freeRoam: true,
      waypoints: [{ x: 100, y: 100 }, { x: 200, y: 100 }],
    },
    {
      id: 'npc_b',
      label: 'Người dân B',
      role: 'civilian',
      color: '#7D6E5D',
      speed: 35,
      freeRoam: true,
      waypoints: [{ x: 128, y: 100 }, { x: 240, y: 100 }],
    },
  ];
  const init = initAmbientNpcRuntimes(defs).map((n) => ({ ...n, chatCooldown: 0 }));
  const stepped = stepAmbientNpcs(init, 0.2, [], 600, 400, false, 1.5);
  assert.ok(stepped[0].chatTimer > 0 && stepped[1].chatTimer > 0);
  assert.ok(Boolean(stepped[0].chatLine));
});

test('getBlockingGuardTrigger triggers only when guard flag is uncleared and player approaches', () => {
  const state = createNewGameState('Minh', 'nam');
  const guardProp: InteractableProp = {
    id: 'blk_guard',
    x: 200,
    y: 200,
    w: 28,
    h: 28,
    label: 'Lính chốt',
    kind: 'npc',
    encounterId: 'enc_ch1_checkpoint',
    autoCallFlag: 'passedCheckpointCh1',
    autoCallRadius: 90,
  };

  assert.equal(getBlockingGuardTrigger({ x: 400, y: 200 }, [guardProp], state.flags), null);
  assert.equal(getBlockingGuardTrigger({ x: 240, y: 214 }, [guardProp], state.flags)?.id, 'blk_guard');

  state.flags.passedCheckpointCh1 = true;
  assert.equal(getBlockingGuardTrigger({ x: 240, y: 214 }, [guardProp], state.flags), null);
});

test('visitedRooms starts at ch1_gac_tro and expands when skipping chapters', () => {
  const s1 = createNewGameState('Minh', 'nam');
  assert.deepEqual(s1.visitedRooms, ['ch1_gac_tro']);

  const s2 = skipChapterState(s1).nextState;
  assert.ok(s2.visitedRooms.includes('ch1_pho_dem'));
  assert.ok(s2.visitedRooms.includes('ch2_rap_hat'));
  assert.equal(s2.visitedRooms.includes('ch3_ba_dinh'), false);

  const s3 = skipChapterState(s2).nextState;
  assert.ok(s3.visitedRooms.includes('ch3_xuat_quan'));
  assert.equal(s3.visitedRooms.includes('ch3_ba_dinh'), false);
});

test('all guard waypoints and patrol segments stay strictly outside walls across all 15 rooms', () => {
  for (const room of Object.values(ROOMS)) {
    for (const guard of room.guards) {
      for (let i = 0; i < guard.waypoints.length; i++) {
        const a = guard.waypoints[i];
        const b = guard.waypoints[(i + 1) % guard.waypoints.length];
        for (const wall of room.walls) {
          assert.equal(
            circleIntersectsRect(a.x, a.y, 12, wall),
            false,
            `Guard ${guard.id} waypoint ${i} in ${room.id} is inside wall`
          );
          if (guard.waypoints.length > 1) {
            assert.equal(
              segmentIntersectsRect(a, b, wall),
              null,
              `Guard ${guard.id} patrol segment ${i}->${(i + 1) % guard.waypoints.length} in ${room.id} crosses wall`
            );
          }
        }
      }
    }
  }
});

test('stepGuardPatrol stops at walls instead of clipping through when alerted', () => {
  const wall: Rect = { x: 180, y: 80, w: 40, h: 160 };
  const guardDef: GuardPatrol = {
    id: 'g_wall',
    label: 'Lính tuần',
    kind: 'nhat',
    waypoints: [
      { x: 120, y: 160 },
      { x: 120, y: 240 },
    ],
    speed: 60,
    fovAngle: 1.0,
    fovRange: 160,
  };
  const alerted = alertNearestGuard(initGuardRuntimes([guardDef]), { x: 300, y: 160 }, 400);
  let g = alerted[0];
  for (let k = 0; k < 40; k++) {
    g = stepGuardPatrol(g, 0.05, [wall], 500, 400);
    assert.equal(circleIntersectsRect(g.pos.x, g.pos.y, 12, wall), false);
    assert.ok(g.pos.x <= 169, `Guard should not pass wall left face, got x=${g.pos.x}`);
  }
});

test('skipMapState steps through all 15 maps completing missions and ends cleanly after Ba Dinh', () => {
  let state = createNewGameState('Minh', 'nam');
  const visitedOrder: string[] = [state.roomId];

  for (let step = 0; step < 14; step++) {
    const res = skipMapState(state);
    assert.equal(res.toEnding, false, `Unexpected early ending at step ${step}`);
    state = res.nextState;
    visitedOrder.push(state.roomId);

    // Every destination spawn must be strictly outside walls
    const room = ROOMS[state.roomId];
    for (const wall of room.walls) {
      assert.equal(
        circleIntersectsRect(state.playerPos.x, state.playerPos.y, 12, wall),
        false,
        `skipMapState spawn in ${state.roomId} intersects wall`
      );
    }
  }

  assert.equal(visitedOrder.length, 15);
  assert.equal(state.roomId, 'ch3_ba_dinh');
  assert.equal(state.flags.tookLeafletsCh1, true);
  assert.equal(state.flags.postedWalls.length, 5);
  assert.equal(state.flags.passedCheckpointCh1, true);
  assert.equal(state.flags.printerUnlockedCh1, true);
  assert.equal(state.flags.persuadedFactory, true);
  assert.equal(state.flags.persuadedMarket, true);
  assert.equal(state.flags.persuadedSchool, true);
  assert.equal(state.flags.heartbeatDoneCh2, true);
  assert.equal(state.flags.tookFlagCh3, true);
  assert.equal(state.flags.passedBarracksCh3, true);
  assert.equal(state.flags.raisedFlagPalaceCh3, true);
  assert.equal(state.flags.nightTransitionSeenCh3, true);

  const finale = skipMapState(state);
  assert.equal(finale.toEnding, true);
  assert.ok(finale.nextState.unlockedDocs.includes('doc_23'));
});

test('stepNoiseLevel ramps sprint gradually and only crosses alert threshold when sustained', () => {
  const afterBriefSprint = stepNoiseLevel(0, 'sprint', true, null, 0.35);
  assert.ok(afterBriefSprint > 0 && afterBriefSprint < NOISE_ALERT_THRESHOLD, `Brief sprint should stay quiet: ${afterBriefSprint}`);

  let sustained = afterBriefSprint;
  for (let i = 0; i < 15; i++) {
    sustained = stepNoiseLevel(sustained, 'sprint', true, null, 0.1);
  }
  assert.ok(sustained >= NOISE_ALERT_THRESHOLD, `Sustained sprint should cross ${NOISE_ALERT_THRESHOLD}: ${sustained}`);

  const afterIdle = stepNoiseLevel(sustained, 'walk', false, null, 0.8);
  assert.ok(afterIdle < sustained - 30);

  let sneak = 20;
  for (let i = 0; i < 10; i++) {
    sneak = stepNoiseLevel(sneak, 'sneak', true, 'puddle', 0.1);
  }
  assert.ok(sneak <= 10, `Sneak should stay quiet even near hazards: ${sneak}`);
});

test('directional tripwire on roadblock guards fires across the whole corridor line', () => {
  const baseFlags = createNewGameState('Minh', 'nam').flags;
  const phoProps = ROOMS.ch1_pho_dem.props;
  // In the east exit corridor, pho_watcher stands ahead of pho_checkpoint
  const triggerWatcher = getBlockingGuardTrigger({ x: 1800, y: 960 }, phoProps, baseFlags);
  assert.ok(triggerWatcher && triggerWatcher.id === 'pho_watcher');
  // After passing pho_watcher, crossing x > 1790 triggers pho_checkpoint
  const triggerPho = getBlockingGuardTrigger(
    { x: 1800, y: 1020 },
    phoProps,
    { ...baseFlags, passedWatcherCh1: true }
  );
  assert.ok(triggerPho && triggerPho.id === 'pho_checkpoint');

  const babProps = ROOMS.ch3_bao_an_binh.props;
  // Crossing x >= 956 into the Japanese tank intersection triggers bab_tanks
  const triggerBab = getBlockingGuardTrigger({ x: 965, y: 420 }, babProps, baseFlags);
  assert.ok(triggerBab && triggerBab.id === 'bab_tanks');
});

test('ch2_pho_noi_thanh uses staggered north/south alleys, ch3_trang_tien uses river/forest scenery, and all 15 maps are elongated', () => {
  const ch2 = ROOMS.ch2_pho_noi_thanh;
  const dFac = ch2.props.find((p) => p.id === 'door_factory')!;
  const dMkt = ch2.props.find((p) => p.id === 'door_market')!;
  const dSch = ch2.props.find((p) => p.id === 'door_school')!;
  const dOpera = ch2.props.find((p) => p.id === 'door_opera')!;
  assert.ok(dFac.x < dMkt.x && dMkt.x < dSch.x);
  assert.ok(dFac.y !== dMkt.y && dMkt.y !== dSch.y && dOpera.y > 700);

  const tt = ROOMS.ch3_trang_tien;
  assert.ok(tt.width >= 2600, 'Tràng Tiền should be a very long boulevard');
  const kinds = new Set((tt.scenery || []).map((s) => s.kind));
  assert.ok(kinds.has('river') && kinds.has('forest') && kinds.has('house'));

  // Map 2 rebuilt as 42×26 (2016×1248) diagonal winding maze
  const pho = ROOMS.ch1_pho_dem;
  assert.equal(pho.width, 2016);
  assert.equal(pho.height, 1248);
  assert.ok((pho.scenery || []).some((s) => s.label === 'Mương nước' && s.kind === 'river'));
  assert.ok((pho.scenery || []).some((s) => s.kind === 'tree'));
  const shadowIds = new Set(pho.shadows.map((s) => s.id));
  assert.ok(shadowIds.has('sh_hoc_nap') && shadowIds.has('sh_chum_vai') && shadowIds.has('sh_hoc_tuong'));

  // Every map is strictly wider than its previous baseline
  const oldWidths: Record<string, number> = {
    ch1_gac_tro: 720,
    ch1_pho_dem: 1440,
    ch1_ngo_cho: 912,
    ch2_rap_hat: 816,
    ch2_pho_noi_thanh: 1344,
    ch2_xuong_may: 864,
    ch2_cho_hom: 816,
    ch2_truong_hoc: 864,
    ch2_nha_hat_lon: 912,
    ch3_xuat_quan: 912,
    ch3_trang_tien: 1520,
    ch3_bao_an_binh: 864,
    ch3_phu_kham_sai: 864,
    ch3_dem_19_8: 960,
    ch3_ba_dinh: 1056,
  };
  for (const [id, prevW] of Object.entries(oldWidths)) {
    const rm = ROOMS[id as keyof typeof ROOMS];
    assert.ok(rm.width > prevW, `Expected ${id} width (${rm.width}) > previous (${prevW})`);
  }

  // Knock code spoiler removed & chalk clue added
  assert.ok(ENCOUNTERS.enc_ch1_chalk_clue);
  const knockStep = ENCOUNTERS.enc_ch1_printer.steps.knock;
  assert.ok(!knockStep.flavorText.includes('Ba tiếng gõ chậm'));
});

test('listTexturePackManifest covers all 15 maps, characters, objects, portraits, items, and tiles', () => {
  const m = listTexturePackManifest();
  assert.equal(m.maps.length, 15);
  assert.ok(m.maps.every((p) => p.startsWith('maps/') && p.endsWith('.png')));
  assert.ok(m.characters.length >= 15);
  assert.ok(m.objects.length >= 30);
  assert.equal(m.portraits.length, 32); // 16 SVG + 16 PNG
  assert.equal(m.items.length, 18); // 9 SVG + 9 PNG
  assert.equal(m.tiles.length, 7);
});

test('listGodotProjectManifest includes project.godot, 14 GDScript files, 16 scenes, and 3 JSON files', () => {
  const gm = listGodotProjectManifest();
  assert.ok(gm.rootFiles.includes('project.godot'));
  assert.equal(gm.scripts.length, 14);
  assert.ok(gm.scripts.includes('scripts/sound_engine.gd'));
  assert.ok(gm.scripts.includes('scripts/ui_theme.gd'));
  assert.ok(gm.scripts.includes('scripts/title_diorama.gd'));
  assert.ok(gm.scripts.includes('scripts/route_map_ui.gd'));
  assert.ok(gm.scripts.includes('scripts/cinematic_ui.gd'));
  assert.ok(gm.scripts.includes('scripts/chapter_history_ui.gd'));
  assert.ok(gm.scripts.every((s) => s.startsWith('scripts/') && s.endsWith('.gd')));
  assert.equal(gm.scenes.length, 16);
  assert.ok(gm.scenes.includes('scenes/main.tscn'));
  assert.ok(gm.scenes.some((s) => s.includes('ch1_pho_dem.tscn')));
  assert.deepEqual(gm.data, ['data/rooms.json', 'data/encounters.json', 'data/archive.json']);
});

test('buildGodotProjectTextFiles produces valid Godot 4 files with zero Godot 3 syntax and valid references', () => {
  const files = buildGodotProjectTextFiles();
  const texManifest = listTexturePackManifest();
  const allAssets = new Set([
    ...texManifest.maps,
    ...texManifest.characters,
    ...texManifest.objects,
    ...texManifest.portraits,
    ...texManifest.items,
    ...texManifest.tiles,
  ]);

  const godot3Patterns = [
    /(?<!@)\bonready\s+var\b/,
    /(?<!@)\bexport\s+var\b/,
    /\byield\s*\(/,
    /\bKinematicBody2D\b/,
    /\bSpatial\b/,
    /\.instance\s*\(\)/,
    /\.connect\s*\(\s*"/,
  ];

  // Validate project.godot for Godot 4.7
  assert.ok(files['project.godot'].includes('config_version=5'));
  assert.ok(files['project.godot'].includes('config/features=PackedStringArray("4.7", "GL Compatibility")'));
  assert.ok(files['project.godot'].includes('run/main_scene="res://scenes/main.tscn"'));
  assert.ok(files['project.godot'].includes('GameState="*res://scripts/game_state.gd"'));

  // Validate JSON payloads & key encounter step IDs (no nulls)
  const rooms = JSON.parse(files['data/rooms.json']);
  const encounters = JSON.parse(files['data/encounters.json']);
  const archive = JSON.parse(files['data/archive.json']);
  assert.equal(Object.keys(rooms).length, 15);
  assert.ok(encounters.enc_ch1_printer.steps.knock);
  assert.ok(encounters.enc_ch1_printer.steps.identity);
  assert.ok(encounters.enc_ch2_heartbeat.steps.wait_signal);
  assert.ok(encounters.enc_ch3_hoist_flag.steps.hoist);
  assert.equal(archive.docs.length, 23);
  assert.equal(archive.secrets.length, 34);

  const assertNoNulls = (obj: unknown, loc: string) => {
    assert.notEqual(obj, null, `Unexpected null at ${loc}`);
    if (Array.isArray(obj)) {
      obj.forEach((v, i) => assertNoNulls(v, `${loc}[${i}]`));
    } else if (typeof obj === 'object' && obj !== null) {
      Object.entries(obj).forEach(([k, v]) => assertNoNulls(v, `${loc}.${k}`));
    }
  };
  assertNoNulls(rooms, 'rooms');
  assertNoNulls(encounters, 'encounters');
  assertNoNulls(archive, 'archive');

  // Verify dynamic asset paths exist in texture pack manifest
  for (const r of Object.values(rooms) as Array<Record<string, any>>) {
    assert.ok(allAssets.has(`tiles/floor_${r.lightingMode || 'tunnel'}.png`));
    assert.ok(allAssets.has(`tiles/${r.isNight ? 'wall_night' : 'wall_day'}.png`));
    for (const h of r.hazards || []) {
      assert.ok(allAssets.has(`objects/hazard_${h.kind || 'puddle'}.png`));
    }
    for (const g of r.guards || []) {
      assert.ok(allAssets.has(`characters/guard_${g.kind || 'nhat'}.png`));
    }
    for (const n of r.ambientNpcs || []) {
      const role = n.role || 'civilian';
      assert.ok(allAssets.has(role === 'crowd' ? 'characters/ambient_crowd_flag.png' : `characters/ambient_${role}.png`));
    }
    for (const s of r.posterSpots || []) {
      assert.ok(allAssets.has(`objects/poster_${s.surface || 'brick'}.png`));
    }
  }
  for (const e of Object.values(encounters) as Array<Record<string, any>>) {
    for (const s of Object.values(e.steps || {}) as Array<Record<string, any>>) {
      if (s.portrait) assert.ok(allAssets.has(`portraits/${s.portrait}.png`));
    }
  }
  for (const it of Object.values(archive.inventory || {}) as Array<Record<string, any>>) {
    assert.ok(allAssets.has(`items/${it.sketchType || 'satchel'}.png`));
  }

  // Validate every .gd and .tscn for strict Godot 4.7 hygiene
  const declaredSignals = new Set<string>();
  const usedSignals: Array<{ path: string; line: number; sig: string }> = [];
  for (const [path, content] of Object.entries(files)) {
    assert.ok(!path.includes('\\') && !path.startsWith('/'), `Invalid zip path: ${path}`);
    if (path.endsWith('.gd')) {
      for (const re of godot3Patterns) {
        assert.equal(re.test(content), false, `Godot 3 pattern ${re} found in ${path}`);
      }
      assert.equal(/\bconst\b.*Color\s*\(\s*"/.test(content), false, `const Color("#...") found in ${path}`);
      assert.equal(/\bfunc\s*\(/.test(content), false, `Inline lambda found in ${path}`);

      let paren = 0;
      let brack = 0;
      let brace = 0;
      const lines = content.split('\n');
      lines.forEach((ln, idx) => {
        const lead = ln.match(/^([ \t]*)/)?.[1] ?? '';
        if (ln.trim() !== '') {
          assert.equal(lead.includes(' '), false, `Space indentation at ${path}:${idx + 1}`);
        }
        const decl = ln.match(/^signal\s+([a-zA-Z_]\w*)/);
        if (decl) declaredSignals.add(decl[1]);
        const em = ln.match(/([a-zA-Z_]\w*)\.emit\(/);
        if (em) usedSignals.push({ path, line: idx + 1, sig: em[1] });
        const cn = ln.match(/\.([a-zA-Z_]\w*)\.connect\(/);
        if (cn) usedSignals.push({ path, line: idx + 1, sig: cn[1] });

        let inStr = false;
        for (let j = 0; j < ln.length; j++) {
          const ch = ln[j];
          if (!inStr && ch === '#') break;
          if (ch === '\\' && inStr) {
            j++;
            continue;
          }
          if (ch === '"') {
            inStr = !inStr;
            continue;
          }
          if (!inStr) {
            if (ch === '(') paren++;
            else if (ch === ')') paren--;
            else if (ch === '[') brack++;
            else if (ch === ']') brack--;
            else if (ch === '{') brace++;
            else if (ch === '}') brace--;
          }
        }
        assert.equal(inStr, false, `Unclosed quote at ${path}:${idx + 1}`);
      });
      assert.equal(paren, 0, `Unbalanced () in ${path}`);
      assert.equal(brack, 0, `Unbalanced [] in ${path}`);
      assert.equal(brace, 0, `Unbalanced {} in ${path}`);

      // Verify static res://scripts/ and literal res://assets/ references exist
      const scriptRefs = content.matchAll(/res:\/\/(scripts\/[a-zA-Z0-9_./]+)/g);
      for (const m of scriptRefs) {
        assert.ok(files[m[1]], `Missing referenced script ${m[1]} in ${path}`);
      }
      const assetRefs = content.matchAll(/res:\/\/assets\/([a-zA-Z0-9_/-]+\.(?:png|svg))/g);
      for (const m of assetRefs) {
        if (!m[1].includes('%')) {
          assert.ok(allAssets.has(m[1]), `Missing referenced asset ${m[1]} in ${path}`);
        }
      }
    }
    if (path.endsWith('.tscn')) {
      assert.ok(content.includes('load_steps=2 format=3'), `Invalid tscn header in ${path}`);
      if (path !== 'scenes/main.tscn') {
        assert.ok(content.includes('standalone_preview = true'), `Missing standalone_preview in ${path}`);
      }
    }
  }
  const builtinSignals = new Set(['pressed', 'button_down', 'button_up', 'value_changed', 'text_changed', 'timeout', 'toggled', 'item_selected', 'draw', 'gui_input']);
  for (const s of usedSignals) {
    assert.ok(declaredSignals.has(s.sig) || builtinSignals.has(s.sig), `Unknown signal ${s.sig} at ${s.path}:${s.line}`);
  }

  // Verify Web-parity features across exported GDScript modules
  assert.ok(files['scripts/player.gd'].includes('1.95'));
  assert.ok(files['scripts/player.gd'].includes('scarf_trail'));
  assert.ok(files['scripts/room_controller.gd'].includes('ShaderMaterial'));
  assert.ok(files['scripts/dialogue_ui.gd'].includes('QUAN SÁT'));
  assert.ok(files['scripts/dialogue_ui.gd'].includes('HÀNH ĐỘNG'));
  assert.ok(files['scripts/dialogue_ui.gd'].includes('TƯ LIỆU'));
  assert.ok(files['scripts/dialogue_ui.gd'].includes('NHÚN NHƯỜNG'));
  assert.ok(files['scripts/dialogue_ui.gd'].includes('Gõ lên cửa'));
  assert.ok(files['scripts/dialogue_ui.gd'].includes('Rút cờ giương cao!'));
  assert.ok(files['scripts/dialogue_ui.gd'].includes('Kéo dây ròng rọc lên!'));
  assert.ok(files['scripts/cinematic_ui.gd'].includes('rally_17_8'));
  assert.ok(files['scripts/cinematic_ui.gd'].includes('hoist_palace'));
  assert.ok(files['scripts/cinematic_ui.gd'].includes('declaration_2_9'));
  assert.ok(files['scripts/hud_ui.gd'].includes('FOCUS_NONE'));
  assert.ok(files['scripts/hud_ui.gd'].includes('_room_has_guards'));
  assert.ok(files['scripts/hud_ui.gd'].includes('_draw_minimap'));
  assert.ok(files['scripts/game_state.gd'].includes('wall_banyan'));
  assert.ok(files['scripts/game_state.gd'].includes('npc_moods'));
  assert.ok(files['project.godot'].includes('Ngọn Lửa Dưới Tro Tàn'));
  assert.ok(files['scripts/guard.gd'].includes('DETECTION_GRACE_SECONDS'));
  assert.ok(files['scripts/player.gd'].includes('silent_hide'));
  assert.ok(files['scripts/room_controller.gd'].includes('mm_sight_r'));
  assert.ok(files['scripts/sound_engine.gd'].includes('set_water_proximity'));
  assert.ok(files['scripts/sound_engine.gd'].includes('distract_clatter'));
  assert.ok(files['scripts/guard.gd'].includes('ai_state'));
  assert.ok(files['scripts/room_controller.gd'].includes('_draw_objective_edge_arrow'));
  assert.ok(files['scripts/chapter_history_ui.gd'].includes('HISTORY_DATA'));
  assert.ok(files['scripts/chapter_history_ui.gd'].includes('history_ch3_badinh.jpg'));
  assert.ok(files['project.godot'].includes('SoundEngine="*res://scripts/sound_engine.gd"'));
  assert.ok(files['scripts/sound_engine.gd'].includes('AudioStreamWAV'));
  assert.ok(files['scripts/game_state.gd'].includes('sfx_enabled'));
  assert.ok(files['scripts/hud_ui.gd'].includes('sfx_volume'));
  assert.ok(files['scripts/player.gd'].includes('step_plank'));
  assert.equal(files['scripts/room_controller.gd'].includes('_pump_ambience'), false);
  assert.ok(files['scripts/guard.gd'].includes('0.8'));
  assert.ok(files['scripts/guard.gd'].includes('det_scale'));
  assert.ok(files['scripts/room_controller.gd'].includes('_get_world_vis_rect'));
  assert.equal(files['scripts/room_controller.gd'].includes('begin_commit'), false);
  assert.ok(files['scripts/hud_ui.gd'].includes('toast_timer = 5.0'));
  assert.ok(files['scripts/hud_ui.gd'].includes('show_stats'));
  assert.ok(files['scripts/game_state.gd'].includes('CH1_DEFAULT_FLAGS'));
  assert.ok(files['scripts/game_state.gd'].includes('free_roam_mode'));
  assert.ok(files['scripts/game_state.gd'].includes('sync_inventory_with_flags'));
  assert.ok(files['scripts/game_state.gd'].includes('auto_save_on_room_change'));
  assert.ok(files['scripts/route_map_ui.gd'].includes('signal room_selected'));
  assert.ok(files['scripts/ambient_npc.gd'].includes('player_ref'));
  assert.ok(files['scripts/guard.gd'].includes('DETECTION_GRACE_SECONDS: float = 0.8'));
  assert.ok(files['scripts/guard.gd'].includes('has_shown_detection_tutorial'));
  assert.ok(files['scripts/guard.gd'].includes('quiet_relief'));
  assert.ok(files['scripts/room_controller.gd'].includes('ambush_rects'));
  assert.ok(files['scripts/room_controller.gd'].includes('rumor_timer'));
  assert.ok(files['scripts/game_state.gd'].includes('get_effective_night_gamma'));
  assert.ok(files['scripts/game_state.gd'].includes('CHAPTER_RUMORS'));
  assert.ok(files['scripts/hud_ui.gd'].includes('[Bắt buộc]'));
});

test('getCameraZoom tightens framing and roomNeedsNoiseMeter hides noise bar on safe rooms', () => {
  assert.equal(getCameraZoom(1280), 1.95);
  assert.equal(getCameraZoom(390), 1.6);
  assert.equal(roomNeedsNoiseMeter(ROOMS.ch1_gac_tro), false);
  assert.equal(roomNeedsNoiseMeter(ROOMS.ch1_pho_dem), true);
  assert.equal(roomNeedsNoiseMeter(ROOMS.ch1_ngo_cho), true);
  assert.equal(roomNeedsNoiseMeter(ROOMS.ch2_cho_hom), false);
  assert.equal(roomNeedsNoiseMeter(ROOMS.ch3_ba_dinh), false);
});

test('stealth grace period, proximity step volume, crowded rooms, silent hide, corridor patrol, and objective targets', () => {
  assert.equal(DETECTION_GRACE_SECONDS, 0.8);
  assert.equal(computeProximityStepVolume(500, 460), 0);
  assert.ok(computeProximityStepVolume(60, 460) > computeProximityStepVolume(300, 460));
  assert.ok(computeProximityStepVolume(0, 460) <= 1);

  assert.equal(isCrowdedRoomId('ch2_cho_hom'), true);
  assert.equal(isCrowdedRoomId('ch3_ba_dinh'), true);
  assert.equal(isCrowdedRoomId('ch1_pho_dem'), false);

  const [guard] = initGuardRuntimes([
    {
      id: 'g_test',
      label: 'Lính test',
      kind: 'nhat',
      speed: 80,
      fovAngle: Math.PI / 3,
      fovRange: 180,
      waypoints: [{ x: 100, y: 100 }, { x: 260, y: 100 }],
    },
  ]);

  // Inside flashlight beam but Q silent hiding shields the player
  const silentRes = evaluateGuardDetection({
    playerPos: { x: 160, y: 100 },
    isMoving: false,
    holdingBreath: false,
    silentHide: true,
    breathStamina: 1,
    inShadow: false,
    guard,
    walls: [],
    hazards: [],
    noiseLevel: 0,
    moveStance: 'walk',
  });
  assert.equal(silentRes.spotted, false);

  // Corridor patrol stays clear of surrounding walls
  const walls: Rect[] = [{ x: 150, y: 60, w: 40, h: 120 }];
  let patrolled = guard;
  for (let i = 0; i < 40; i++) {
    patrolled = stepGuardPatrol(patrolled, 0.1, walls, 400, 300);
    for (const w of walls) {
      assert.equal(circleIntersectsRect(patrolled.pos.x, patrolled.pos.y, 8, w), false);
    }
  }

  // Active objective target resolves cleanly per progress stage
  const st = createNewGameState('Minh', 'nam');
  const t1 = getActiveObjectiveTarget(ROOMS.ch1_gac_tro, st);
  assert.ok(t1 && t1.label.includes('Chị Hạnh'));
  st.flags.talkedChiHanhCh1 = true;
  const t2 = getActiveObjectiveTarget(ROOMS.ch1_gac_tro, st);
  assert.ok(t2 && t2.label.toLowerCase().includes('truyền đơn'));
  st.flags.tookLeafletsCh1 = true;
  st.roomId = 'ch1_pho_dem';
  const t3 = getActiveObjectiveTarget(ROOMS.ch1_pho_dem, st);
  assert.ok(t3);
  st.roomId = 'ch3_ba_dinh';
  st.chapter = 3;
  const t4 = getActiveObjectiveTarget(ROOMS.ch3_ba_dinh, st);
  assert.ok(t4);
});

test('getRoomAmbienceProfile maps all 15 rooms to distinct soundscapes and getSurfaceStepKind resolves terrain/stance', () => {
  const roomIds = Object.keys(ROOMS) as Array<keyof typeof ROOMS>;
  assert.equal(roomIds.length, 15);
  const profiles = roomIds.map((id) => getRoomAmbienceProfile(id));
  assert.equal(new Set(profiles).size, 15);
  assert.equal(profiles.includes('quiet'), false);

  const hazards = [
    { id: 'hz_puddle', label: 'Vũng nước', kind: 'puddle' as const, x: 100, y: 100, r: 22 },
    { id: 'hz_gravel', label: 'Sỏi vỡ', kind: 'gravel' as const, x: 220, y: 100, r: 22 },
    { id: 'hz_plank', label: 'Ván gỗ', kind: 'plank' as unknown as 'puddle', x: 340, y: 100, r: 22 },
  ];
  assert.equal(getSurfaceStepKind(hazards, { x: 105, y: 100 }, 'walk', false), 'puddle');
  assert.equal(getSurfaceStepKind(hazards, { x: 225, y: 100 }, 'sprint', false), 'gravel');
  assert.equal(getSurfaceStepKind(hazards, { x: 345, y: 100 }, 'walk', false), 'plank');
  assert.equal(getSurfaceStepKind(hazards, { x: 500, y: 500 }, 'walk', true), 'plank');
  assert.equal(getSurfaceStepKind(hazards, { x: 500, y: 500 }, 'sneak', true), 'sneak');
  assert.equal(getSurfaceStepKind(hazards, { x: 500, y: 500 }, 'sprint', false), 'sprint');
  assert.equal(getSurfaceStepKind(hazards, { x: 500, y: 500 }, 'walk', false), 'player');
});

test('Ch1 guard fovAngle tightened to 0.8 rad and computeHiddenInShadow enforces stamina safeguard', () => {
  for (const roomId of ['ch1_pho_dem', 'ch1_ngo_cho'] as const) {
    assert.ok(ROOMS[roomId].guards.length > 0);
    for (const g of ROOMS[roomId].guards) {
      assert.ok(g.fovAngle <= 0.85, `Expected ${roomId}:${g.id} fovAngle <= 0.85, got ${g.fovAngle}`);
    }
  }
  assert.equal(computeHiddenInShadow({ inShadow: true, holdingBreath: true, isMoving: false, silentHide: false, breathStamina: 0.5 }), true);
  assert.equal(computeHiddenInShadow({ inShadow: true, holdingBreath: true, isMoving: false, silentHide: false, breathStamina: 0 }), false);
  assert.equal(computeHiddenInShadow({ inShadow: false, holdingBreath: false, isMoving: false, silentHide: true, breathStamina: 0 }), true);
  assert.equal(computeHiddenInShadow({ inShadow: true, holdingBreath: true, isMoving: true, silentHide: false, breathStamina: 0.8 }), false);
});

test('Test 2 enrichment: all rooms populated, ambushZones, progressive night gamma, rumors, and mandatory objectives', () => {
  const allRooms = Object.values(ROOMS);
  assert.equal(allRooms.length, 15);
  for (const rm of allRooms) {
    assert.ok((rm.scenery?.length ?? 0) >= 3, `Expected ${rm.id} scenery >= 3, got ${rm.scenery?.length ?? 0}`);
    assert.ok(rm.props.length >= 2, `Expected ${rm.id} props >= 2, got ${rm.props.length}`);
  }
  assert.ok(ROOMS.ch1_pho_dem.posterSpots.length >= 5);
  assert.ok((ROOMS.ch1_pho_dem.ambushZones?.length ?? 0) >= 1);
  assert.ok((ROOMS.ch1_ngo_cho.ambushZones?.length ?? 0) >= 1);
  assert.ok((ROOMS.ch3_bao_an_binh.ambushZones?.length ?? 0) >= 1);

  assert.equal(getEffectiveNightGamma(0.85, 1), 0.85);
  assert.ok(Math.abs(getEffectiveNightGamma(0.85, 2) - 0.8) < 1e-6);
  assert.ok(Math.abs(getEffectiveNightGamma(0.85, 3) - 0.75) < 1e-6);
  assert.equal(getEffectiveNightGamma(0.55, 3), 0.55);

  const az = ROOMS.ch1_pho_dem.ambushZones![0];
  assert.equal(isPlayerInAmbushZone({ x: az.x + 10, y: az.y + 10 }, ROOMS.ch1_pho_dem.ambushZones), true);
  assert.equal(isPlayerInAmbushZone({ x: -100, y: -100 }, ROOMS.ch1_pho_dem.ambushZones), false);
  const normalFog = computeFogRadius(ROOMS.ch1_pho_dem, 0.85, false);
  const ambushFog = computeFogRadius(ROOMS.ch1_pho_dem, 0.85, true);
  assert.ok(ambushFog < normalFog);

  assert.ok(getChapterRumor(1, 0).length > 10);
  assert.ok(getChapterRumor(2, 1).length > 10);
  assert.ok(getChapterRumor(3, 2).length > 10);

  const ch1 = createNewGameState('Minh', 'nam');
  assert.equal(getActiveObjectives(ch1).some((o) => o.mandatory === true), true);

  const ch2 = skipMapState(skipMapState(skipMapState(ch1).nextState).nextState).nextState;
  assert.equal(ch2.chapter, 2);
  ch2.flags.heardSpeakerCh2 = true;
  assert.equal(getActiveObjectives(ch2).some((o) => o.id === 'ch2_brief' && o.mandatory === true), true);

  ch2.chapter = 3;
  ch2.roomId = 'ch3_ba_dinh';
  const bdObjs = getActiveObjectives(ch2);
  assert.equal(bdObjs.find((o) => o.id === 'ch3_bd_reunions')?.mandatory, false);
  assert.equal(bdObjs.find((o) => o.id === 'ch3_badinh')?.mandatory, true);
});

test('sprint stamina lasts 3s, exhausts into 5s lockout, recovers at 3s scale, and never drains when stationary', () => {
  assert.equal(SPRINT_MAX_SECONDS, 3.0);
  assert.equal(SPRINT_EXHAUSTED_RECOVERY_SECONDS, 5.0);
  assert.equal(SPRINT_PARTIAL_RECOVERY_SECONDS, 3.0);

  let st = { value: 1, exhausted: false };

  // Holding Shift while NOT actually moving must never drain stamina
  const idleHold = stepSprintStamina(st, true, false, 1.5);
  assert.equal(idleHold.state.value, 1);
  assert.equal(idleHold.state.exhausted, false);

  // Sprint for 1.5s -> half remaining, still allowed
  for (let i = 0; i < 15; i++) {
    const res = stepSprintStamina(st, true, true, 0.1);
    st = res.state;
    assert.equal(res.canSprint, true);
  }
  assert.ok(Math.abs(st.value - 0.5) < 0.02, `Expected ~0.5 left, got ${st.value}`);
  assert.equal(st.exhausted, false);

  // Stop sprinting for 1.5s -> proportional partial refill back to full at 3s max scale
  const partial = stepSprintStamina(st, false, false, SPRINT_PARTIAL_RECOVERY_SECONDS * 0.5);
  assert.ok(partial.state.value >= 0.99);
  assert.equal(partial.state.exhausted, false);

  // Drain fully over 3.0s -> enters exhausted lockout
  st = { value: 1, exhausted: false };
  const drained = stepSprintStamina(st, true, true, SPRINT_MAX_SECONDS);
  assert.equal(drained.state.value, 0);
  assert.equal(drained.state.exhausted, true);
  assert.equal(drained.canSprint, false);

  // After 2.5s of rest while exhausted -> only 50% refilled and STILL locked out
  const halfway = stepSprintStamina(drained.state, true, true, SPRINT_EXHAUSTED_RECOVERY_SECONDS * 0.5);
  assert.ok(Math.abs(halfway.state.value - 0.5) < 0.02);
  assert.equal(halfway.state.exhausted, true);
  assert.equal(halfway.canSprint, false);

  // After full 5s rest -> unlocked cleanly
  const full = stepSprintStamina(halfway.state, false, false, SPRINT_EXHAUSTED_RECOVERY_SECONDS * 0.5);
  assert.equal(full.state.value, 1);
  assert.equal(full.state.exhausted, false);
  assert.equal(full.canSprint, true);
});

test('turnGuardsOnNearbySprint immediately turns guards within radius toward player', () => {
  const gDef: GuardPatrol = {
    id: 'g_sprint_turn',
    label: 'Lính tuần',
    kind: 'nhat',
    waypoints: [{ x: 200, y: 200 }, { x: 400, y: 200 }],
    speed: 60,
    fovAngle: 0.8,
    fovRange: 170,
  };
  const guards = initGuardRuntimes([gDef]); // facing +x (0 rad)
  const playerBehind = { x: 80, y: 200 }; // 120px behind guard
  const res = turnGuardsOnNearbySprint(guards, playerBehind, 220);
  assert.equal(res.turnedAny, true);
  assert.ok(Math.abs(Math.abs(res.guards[0].facing) - Math.PI) < 0.05);
  assert.ok((res.guards[0].alertTimer ?? 0) > 1.5);

  const far = turnGuardsOnNearbySprint(guards, { x: 900, y: 200 }, 220);
  assert.equal(far.turnedAny, false);
});

test('3 escapes are free, the next detection gets the player caught', () => {
  let used = 0;
  for (let i = 1; i <= MAX_ESCAPES; i++) {
    const res = resolveDetection(used);
    assert.deepEqual(res, { caught: false, escapesUsed: i });
    used = res.escapesUsed;
  }
  assert.equal(resolveDetection(used).caught, true);
});

test('Ch3 join-column recruit NPCs walk to leader, pick up red flag, and march out carrying flag', () => {
  const room = ROOMS.ch3_xuat_quan;
  const recruitDefs = (room.ambientNpcs ?? []).filter((n) => n.id.startsWith('amb_xq_recruit'));
  assert.ok(recruitDefs.length >= 4, `Expected >=4 recruits in ch3_xuat_quan, got ${recruitDefs.length}`);

  let runtimes = initAmbientNpcRuntimes(recruitDefs);
  let sawJoin = false;
  let sawFlagPickup = false;
  for (let i = 0; i < 650; i++) {
    runtimes = stepAmbientNpcs(runtimes, 0.1, room.walls, room.width, room.height, false, i * 0.1);
    if (runtimes.some((n) => n.rallyStage === 'joining')) sawJoin = true;
    if (runtimes.some((n) => n.hasFlag)) sawFlagPickup = true;
    if (sawJoin && sawFlagPickup) break;
  }
  assert.equal(sawJoin, true, 'Expected recruits to reach leader and ask to join');
  assert.equal(sawFlagPickup, true, 'Expected recruits to grab a red flag and carry it');
});

test('live minimap sight radius is smaller at night than daytime and water proximity scales smoothly', () => {
  const dayR = computeMinimapSightRadius(ROOMS.ch2_pho_noi_thanh, 0.85, false);
  const nightR = computeMinimapSightRadius(ROOMS.ch1_pho_dem, 0.85, false);
  assert.ok(nightR < dayR, `Expected night minimap radius (${nightR}) < day (${dayR})`);

  const lakeNear = computeNearestWaterVolume({ x: 180, y: 580 }, ROOMS.ch2_pho_noi_thanh.scenery, 300);
  const lakeFar = computeNearestWaterVolume({ x: 1800, y: 200 }, ROOMS.ch2_pho_noi_thanh.scenery, 300);
  assert.ok(lakeNear > 0.8);
  assert.equal(lakeFar, 0);
});

test('guard AI supports investigate, lost_sight, smoke_break, and sabotage speed reduction', () => {
  const gDef: GuardPatrol = {
    id: 'g_ai',
    label: 'Lính tuần',
    kind: 'nhat',
    waypoints: [{ x: 100, y: 100 }, { x: 400, y: 100 }],
    speed: 100,
    fovAngle: 0.8,
    fovRange: 180,
  };
  const g0 = initGuardRuntimes([gDef])[0];
  assert.equal(g0.state, 'patrol');

  // Sabotage slows patrol by 20%
  const normalStep = stepGuardPatrol(g0, 0.5);
  const slowStep = stepGuardPatrol(g0, 0.5, [], 9999, 9999, { sideQuestSabotageInProgress: true });
  assert.ok(Math.abs((normalStep.pos.x - 100) - 50) < 0.1);
  assert.ok(Math.abs((slowStep.pos.x - 100) - 40) < 0.1);

  // Alerting moves to investigate -> reaching target shifts to lost_sight
  const alerted = alertNearestGuard([g0], { x: 130, y: 100 }, 400)[0];
  assert.equal(alerted.state, 'investigate');
  const arrived = stepGuardPatrol(alerted, 0.1);
  assert.equal(arrived.state, 'lost_sight');

  // Periodic smoke break activates when cooldown hits zero in walled room
  const wall: Rect = { x: 0, y: 0, w: 10, h: 400 };
  const tired = { ...g0, smokeCooldown: 0 };
  const smoking = stepGuardPatrol(tired, 0.1, [wall], 600, 400);
  assert.equal(smoking.state, 'smoke_break');
});

test('Ch1 posterSpots are mounted flush on walls and all 4 side quests + distract props exist', () => {
  const pho = ROOMS.ch1_pho_dem;
  for (const spot of pho.posterSpots) {
    const touchesWall = pho.walls.some(
      (w) =>
        Math.abs((w.y + w.h) - (spot.y + spot.h)) <= 2 ||
        Math.abs((w.x + w.w) - (spot.x + spot.w)) <= 2
    );
    assert.equal(touchesWall, true, `Poster spot ${spot.id} should sit flush against a wall edge`);
  }
  assert.ok(pho.props.some((p) => p.kind === 'distract'));
  assert.ok(ENCOUNTERS.enc_sq_sabotage);
  assert.ok(ENCOUNTERS.enc_sq_courier);
  assert.ok(ENCOUNTERS.enc_sq_food_donate);
  assert.ok(ENCOUNTERS.enc_sq_cafe_cipher);
  assert.ok(ENCOUNTERS.enc_secret_door_cipher);
  assert.ok(ROOMS.ch2_pho_noi_thanh.props.some((p) => p.id === 'p2_sq_courier' && p.x === 420 && p.y === 390));
  assert.ok(ROOMS.ch2_cho_hom.props.some((p) => p.id === 'mkt_sq_food'));
  assert.ok(ROOMS.ch2_rap_hat.props.some((p) => p.id === 'rap_sq_cipher'));
  assert.ok(ROOMS.ch3_xuat_quan.props.some((p) => p.id === 'secret_door_cipher'));
});





