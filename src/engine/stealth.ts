import {
  AmbientNpcDef,
  FloorHazard,
  GameProgressFlags,
  GameStateSnapshot,
  Gender,
  GuardPatrol,
  InteractableProp,
  MoveStance,
  ObjectiveEntry,
  Point,
  Rect,
  RoomDef,
  RoomId,
  SettingsState,
  ShadowZone,
  WallSurfaceType,
} from '../types/game';

export const DEFAULT_SETTINGS: SettingsState = {
  textSpeed: 'vua',
  sfxEnabled: true,
  sfxVolume: 0.75,
  bgmEnabled: true,
  bgmVolume: 0.45,
  whisperEnabled: true,
  whisperVolume: 0.65,
  nightGamma: 0.85,
  touchControlsEnabled: false,
  joystickSize: 1,
  joystickOpacity: 0.7,
  leftHanded: false,
};

export function createInitialFlags(): GameProgressFlags {
  return {
    talkedChiHanhCh1: false,
    tookLeafletsCh1: false,
    postedWalls: [],
    sharedTaroCh1: false,
    talkedBaTuCh1: false,
    talkedNewsboyCh1: false,
    passedWatcherCh1: false,
    passedCheckpointCh1: false,
    printerUnlockedCh1: false,
    heardSpeakerCh2: false,
    briefedCh2: false,
    persuadedFactory: false,
    persuadedMarket: false,
    persuadedSchool: false,
    heartbeatDoneCh2: false,
    joinedColumnCh3: false,
    tookFlagCh3: false,
    helpedChildCh3: false,
    checkedChildCh3: false,
    passedBarracksCh3: false,
    raisedFlagPalaceCh3: false,
    nightTransitionSeenCh3: false,
    talkedBaDinhReunions: [],
    sideQuest_SabotageInProgress: false,
    sideQuest_SabotageDone: false,
    sideQuest_CourierRescued: false,
    sideQuest_FoodDonated: false,
    sideQuest_CipherSolved: false,
  };
}

export function createNewGameState(playerName: string, gender: Gender): GameStateSnapshot {
  const cleanName = playerName.trim() || 'Minh';
  return {
    playerName: cleanName,
    gender,
    chapter: 1,
    roomId: 'ch1_gac_tro',
    visitedRooms: ['ch1_gac_tro'],
    playerPos: { x: 240, y: 280 },
    leafletsRemaining: 0,
    caughtCount: 0,
    totalDefeats: 0,
    unlockedDocs: ['doc_01', 'doc_02'],
    foundSecrets: [],
    inventoryIds: ['item_id_card', 'item_taro'],
    flags: createInitialFlags(),
    npcMoodOverrides: {},
    lastSaveLabel: 'Gác trọ Phố Hàng Phèn — Khởi đầu',
    updatedAt: Date.now(),
  };
}

export const NOISE_ALERT_THRESHOLD = 68;
export const DETECTION_GRACE_SECONDS = 0.8;
export const RUMOR_INTERVAL_SECONDS = 20.0;

export const SPRINT_MAX_SECONDS = 3.0;
export const SPRINT_EXHAUSTED_RECOVERY_SECONDS = 5.0;
export const SPRINT_PARTIAL_RECOVERY_SECONDS = 3.0;
export const SPRINT_TURN_GUARD_RADIUS = 220;

/** Số lần được thoát khi bị phát hiện; hết lượt mà lộ tiếp thì bị bắt. */
export const MAX_ESCAPES = 3;
/** Giây bất khả xâm phạm sau mỗi lần thoát. */
export const ESCAPE_GRACE_SECONDS = 3;

export function resolveDetection(escapesUsed: number): { caught: boolean; escapesUsed: number } {
  if (escapesUsed >= MAX_ESCAPES) return { caught: true, escapesUsed: MAX_ESCAPES };
  return { caught: false, escapesUsed: escapesUsed + 1 };
}

export interface SprintStaminaState {
  value: number; // 0..1 (fraction of 3.0s sprint pool)
  exhausted: boolean; // locked out until fully refilled over 5.0s
}

export function stepSprintStamina(
  state: SprintStaminaState,
  wantsSprint: boolean,
  isMoving: boolean,
  dt: number
): { state: SprintStaminaState; canSprint: boolean } {
  const safeDt = Math.max(0, dt);
  if (state.exhausted) {
    const nextVal = clamp(state.value + safeDt / SPRINT_EXHAUSTED_RECOVERY_SECONDS, 0, 1);
    const stillExhausted = nextVal < 1;
    return {
      state: { value: nextVal, exhausted: stillExhausted },
      canSprint: !stillExhausted,
    };
  }

  if (wantsSprint && isMoving) {
    const nextVal = clamp(state.value - safeDt / SPRINT_MAX_SECONDS, 0, 1);
    if (nextVal <= 0) {
      return {
        state: { value: 0, exhausted: true },
        canSprint: false,
      };
    }
    return {
      state: { value: nextVal, exhausted: false },
      canSprint: true,
    };
  }

  const nextVal = clamp(state.value + safeDt / SPRINT_PARTIAL_RECOVERY_SECONDS, 0, 1);
  return {
    state: { value: nextVal, exhausted: false },
    canSprint: true,
  };
}

/**
 * Turns nearby guards immediately toward a sprinting player even before the noise bar fills.
 */
export function turnGuardsOnNearbySprint(
  guards: GuardRuntime[],
  playerPos: Point,
  radius = SPRINT_TURN_GUARD_RADIUS
): { guards: GuardRuntime[]; turnedAny: boolean } {
  let turnedAny = false;
  const next = guards.map((g) => {
    const d = dist(g.pos, playerPos);
    if (d <= radius) {
      const targetAngle = Math.atan2(playerPos.y - g.pos.y, playerPos.x - g.pos.x);
      if (Math.abs(normalizeAngle(targetAngle - g.facing)) > 0.14 || !g.alertTimer) {
        turnedAny = true;
      }
      return {
        ...g,
        facing: targetAngle,
        pauseTimer: 0,
        alertTarget: { ...playerPos },
        alertTimer: Math.max(g.alertTimer ?? 0, 2.2),
      };
    }
    return g;
  });
  return { guards: next, turnedAny };
}

/** Smoothly attenuates guard bootstep volume as distance increases. */
export function computeProximityStepVolume(distance: number, maxRange = 460): number {
  if (distance >= maxRange) return 0;
  const norm = clamp(1 - distance / Math.max(1, maxRange), 0, 1);
  return Math.pow(norm, 1.4);
}

/** Computes gentle water-lapping ambience volume (0..1) from distance to nearest river/lake scenery. */
export function computeNearestWaterVolume(
  pos: Point,
  scenery?: { x: number; y: number; w: number; h: number; kind: string }[],
  maxRange = 280
): number {
  if (!scenery || scenery.length === 0) return 0;
  let minDist = Infinity;
  for (const s of scenery) {
    if (s.kind !== 'river') continue;
    const cx = clamp(pos.x, s.x, s.x + s.w);
    const cy = clamp(pos.y, s.y, s.y + s.h);
    const d = Math.hypot(pos.x - cx, pos.y - cy);
    if (d < minDist) minDist = d;
  }
  if (!Number.isFinite(minDist) || minDist >= maxRange) return 0;
  return Math.pow(clamp(1 - minDist / Math.max(1, maxRange), 0, 1), 1.35);
}

export type AmbienceMode =
  | 'menu_crickets'
  | 'attic_rain_lamp'
  | 'curfew_alley'
  | 'drain_printshop'
  | 'theater_murmur'
  | 'boulevard_day'
  | 'foundry_forge'
  | 'market_bazaar'
  | 'schoolyard_breeze'
  | 'rally_tension'
  | 'uprising_dawn'
  | 'lake_march'
  | 'barricade_standoff'
  | 'palace_courtyard'
  | 'victory_lantern_night'
  | 'ba_dinh_solemn'
  | 'night'
  | 'crowd'
  | 'quiet';

export type StepKind = 'player' | 'sprint' | 'sneak' | 'guard' | 'puddle' | 'gravel' | 'plank';

const ROOM_AMBIENCE_MAP: Record<RoomId, AmbienceMode> = {
  ch1_gac_tro: 'attic_rain_lamp',
  ch1_pho_dem: 'curfew_alley',
  ch1_ngo_cho: 'drain_printshop',
  ch2_rap_hat: 'theater_murmur',
  ch2_pho_noi_thanh: 'boulevard_day',
  ch2_xuong_may: 'foundry_forge',
  ch2_cho_hom: 'market_bazaar',
  ch2_truong_hoc: 'schoolyard_breeze',
  ch2_nha_hat_lon: 'rally_tension',
  ch3_xuat_quan: 'uprising_dawn',
  ch3_trang_tien: 'lake_march',
  ch3_bao_an_binh: 'barricade_standoff',
  ch3_phu_kham_sai: 'palace_courtyard',
  ch3_dem_19_8: 'victory_lantern_night',
  ch3_ba_dinh: 'ba_dinh_solemn',
};

/** Maps all 15 Hanoi 1945 rooms to distinct environmental soundscapes. */
export function getRoomAmbienceProfile(roomId: RoomId): AmbienceMode {
  return ROOM_AMBIENCE_MAP[roomId] ?? 'night';
}

/** Resolves footstep sound profile based on floor hazards, wood floor, and movement stance. */
export function getSurfaceStepKind(
  hazards: FloorHazard[],
  pos: Point,
  stance: MoveStance,
  isWoodFloor = false
): StepKind {
  const hit = hazards.find(
    (hz) =>
      (hz.kind === 'puddle' || hz.kind === 'gravel' || (hz.kind as string) === 'plank') &&
      dist(pos, { x: hz.x, y: hz.y }) <= hz.r + 4
  );
  if (hit) {
    if (hit.kind === 'puddle') return 'puddle';
    if (hit.kind === 'gravel') return 'gravel';
    if ((hit.kind as string) === 'plank') return 'plank';
  }
  if (stance === 'sneak') return 'sneak';
  if (isWoodFloor) return 'plank';
  if (stance === 'sprint') return 'sprint';
  return 'player';
}

/** Identifies busy daytime/theater/square rooms for soft crowd ambience. */
export function isCrowdedRoomId(roomId: RoomId): boolean {
  return (
    roomId === 'ch2_pho_noi_thanh' ||
    roomId === 'ch2_xuong_may' ||
    roomId === 'ch2_cho_hom' ||
    roomId === 'ch2_truong_hoc' ||
    roomId === 'ch2_rap_hat' ||
    roomId === 'ch2_nha_hat_lon' ||
    roomId === 'ch3_xuat_quan' ||
    roomId === 'ch3_trang_tien' ||
    roomId === 'ch3_bao_an_binh' ||
    roomId === 'ch3_phu_kham_sai' ||
    roomId === 'ch3_dem_19_8' ||
    roomId === 'ch3_ba_dinh'
  );
}

/** Shared camera zoom matching both live Web canvas and Godot 4.7 Camera2D. */
export function getCameraZoom(viewportWidth: number, viewportHeight = Infinity): number {
  if (viewportHeight < 500) return 1.35; // phone held in landscape
  return viewportWidth < 768 ? 1.6 : 1.95;
}

/** Noise/acoustic bar is only shown when guards are present and noise matters. */
export function roomNeedsNoiseMeter(room: Pick<RoomDef, 'guards'>): boolean {
  return room.guards.length > 0;
}

export function getStanceParams(stance: MoveStance): {
  speed: number;
  noiseRadius: number;
  label: string;
} {
  switch (stance) {
    case 'sprint':
      return { speed: 235, noiseRadius: 225, label: 'Chạy nhanh [Shift] · Ồn' };
    case 'sneak':
      return { speed: 92, noiseRadius: 0, label: 'Rón rén [Ctrl] · Êm' };
    case 'walk':
    default:
      return { speed: 168, noiseRadius: 88, label: 'Đi bộ' };
  }
}

/**
 * Smoothly updates the player's acoustic noise meter (0..100).
 * Starting to sprint does not immediately alert guards; noise builds over time and only alerts nearby guards once >= NOISE_ALERT_THRESHOLD.
 */
export function stepNoiseLevel(
  current: number,
  stance: MoveStance,
  isMoving: boolean,
  hazardKind: FloorHazard['kind'] | null,
  dt: number
): number {
  const cur = clamp(current, 0, 100);
  if (!isMoving) {
    return clamp(cur - 48 * dt, 0, 100);
  }

  let target = 0;
  let rate = 48;
  if (stance === 'sneak') {
    target = 6;
    rate = 38;
  } else if (stance === 'walk') {
    target = 36;
    rate = 22;
  } else {
    target = 96;
    rate = 52;
  }

  let next = cur;
  if (cur < target) {
    next = Math.min(target, cur + rate * dt);
  } else {
    next = Math.max(target, cur - 32 * dt);
  }

  if (stance !== 'sneak' && hazardKind === 'puddle') {
    next = Math.min(100, next + 32 * Math.min(1, dt * 8));
  } else if (stance !== 'sneak' && hazardKind === 'gravel') {
    next = Math.min(100, next + 26 * Math.min(1, dt * 8));
  }

  return clamp(next, 0, 100);
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

export function dist(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function normalizeAngle(a: number): number {
  let res = a;
  while (res > Math.PI) res -= Math.PI * 2;
  while (res < -Math.PI) res += Math.PI * 2;
  return res;
}

export function pointInRect(p: Point, r: Rect): boolean {
  return p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;
}

export function circleIntersectsRect(cx: number, cy: number, radius: number, r: Rect): boolean {
  const nearestX = clamp(cx, r.x, r.x + r.w);
  const nearestY = clamp(cy, r.y, r.y + r.h);
  const dx = cx - nearestX;
  const dy = cy - nearestY;
  return dx * dx + dy * dy < radius * radius;
}

export function moveWithWallCollision(
  pos: Point,
  dx: number,
  dy: number,
  radius: number,
  walls: Rect[],
  worldW: number,
  worldH: number
): Point {
  let nx = clamp(pos.x + dx, radius + 8, worldW - radius - 8);
  let ny = pos.y;

  for (const w of walls) {
    if (circleIntersectsRect(nx, ny, radius, w)) {
      nx = pos.x;
      break;
    }
  }

  let testY = clamp(ny + dy, radius + 8, worldH - radius - 8);
  for (const w of walls) {
    if (circleIntersectsRect(nx, testY, radius, w)) {
      testY = ny;
      break;
    }
  }

  return { x: nx, y: testY };
}

/**
 * Segment vs AABB intersection using slab method. Returns t in [0, 1] or null.
 */
export function segmentIntersectsRect(a: Point, b: Point, r: Rect): number | null {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  let tmin = 0;
  let tmax = 1;

  if (Math.abs(dx) < 1e-8) {
    if (a.x < r.x || a.x > r.x + r.w) return null;
  } else {
    const invD = 1 / dx;
    let t1 = (r.x - a.x) * invD;
    let t2 = (r.x + r.w - a.x) * invD;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tmin = Math.max(tmin, t1);
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return null;
  }

  if (Math.abs(dy) < 1e-8) {
    if (a.y < r.y || a.y > r.y + r.h) return null;
  } else {
    const invD = 1 / dy;
    let t1 = (r.y - a.y) * invD;
    let t2 = (r.y + r.h - a.y) * invD;
    if (t1 > t2) [t1, t2] = [t2, t1];
    tmin = Math.max(tmin, t1);
    tmax = Math.min(tmax, t2);
    if (tmin > tmax) return null;
  }

  return tmin;
}

export function hasLineOfSight(from: Point, to: Point, walls: Rect[]): boolean {
  for (const w of walls) {
    if (segmentIntersectsRect(from, to, w) !== null) {
      return false;
    }
  }
  return true;
}

/**
 * Computes clipped visibility polygon for a guard's flashlight cone.
 */
export function computeFlashlightPolygon(
  origin: Point,
  facingAngle: number,
  fovAngle: number,
  fovRange: number,
  walls: Rect[],
  rayCount = 24
): Point[] {
  const points: Point[] = [{ x: origin.x, y: origin.y }];
  const startAngle = facingAngle - fovAngle / 2;

  for (let i = 0; i <= rayCount; i++) {
    const angle = startAngle + (fovAngle * i) / rayCount;
    const endPoint: Point = {
      x: origin.x + Math.cos(angle) * fovRange,
      y: origin.y + Math.sin(angle) * fovRange,
    };

    let bestT = 1;
    for (const w of walls) {
      const hitT = segmentIntersectsRect(origin, endPoint, w);
      if (hitT !== null && hitT < bestT) {
        bestT = hitT;
      }
    }

    points.push({
      x: origin.x + (endPoint.x - origin.x) * bestT,
      y: origin.y + (endPoint.y - origin.y) * bestT,
    });
  }

  return points;
}

export type GuardAiState =
  | 'patrol'
  | 'suspicious'
  | 'investigate'
  | 'lost_sight'
  | 'smoke_break'
  | 'alert';

export interface GuardPatrolOptions {
  speedScale?: number;
  sideQuestSabotageInProgress?: boolean;
  sideQuestFoodDonated?: boolean;
}

export interface GuardRuntime {
  def: GuardPatrol;
  pos: Point;
  facing: number;
  waypointIndex: number;
  pauseTimer: number;
  state: GuardAiState;
  suspicion: number; // 0..1
  smokeCooldown: number;
  lostSightTimer: number;
  alertTarget?: Point;
  alertTimer?: number;
  corridorAngle?: number;
  corridorTimer?: number;
  corridorStep?: number;
}

export function initGuardRuntimes(defs: GuardPatrol[]): GuardRuntime[] {
  return defs.map((def, idx) => {
    const p0 = def.waypoints[0] || { x: 0, y: 0 };
    const p1 = def.waypoints[1] || p0;
    const initialAngle = Math.atan2(p1.y - p0.y, p1.x - p0.x);
    return {
      def,
      pos: { x: p0.x, y: p0.y },
      facing: initialAngle,
      waypointIndex: def.waypoints.length > 1 ? 1 : 0,
      pauseTimer: 0,
      state: 'patrol',
      suspicion: 0,
      smokeCooldown: 9.0 + idx * 4.5,
      lostSightTimer: 0,
      alertTimer: 0,
      corridorAngle: initialAngle,
      corridorTimer: 2.2 + idx * 0.7,
      corridorStep: idx + 1,
    };
  });
}

/** Mỗi cuộc trò chuyện gồm các câu đáp qua lại, hai người thay phiên nhau nói. */
const NPC_TALKS_NIGHT = [
  ['Suỵt... nói khẽ thôi!', 'Có lính tuần à?', 'Vừa rọi đèn qua ngõ bên.'],
  ['Mới thấy truyền đơn à?', 'Dán ngay gốc bàng đầu phố.', 'Đọc xong nhớ giữ kín đấy.'],
  ['Đói quá...', 'Còn củ khoai đây, ăn tạm đi.', 'Quý hóa quá, cảm ơn nhé.'],
  ['Cứu quốc sắp rồi...', 'Nghe ai nói thế?', 'Đừng hỏi, cứ chuẩn bị đi.'],
];

const NPC_TALKS_DAY = [
  ['Tin Nhật đầu hàng thật à?', 'Thật rồi, cả phố đang truyền nhau.', 'Thế thì thời cơ đến rồi!'],
  ['Ra quảng trường chứ?', 'Đi chứ, để tôi gọi thêm người.', 'Hẹn gặp ở Nhà hát Lớn nhé.'],
  ['Cờ may xong chưa?', 'Còn vài lá nữa là đủ.', 'Để tôi phụ một tay.'],
  ['Lính Nhật còn gác kìa.', 'Cứ đi đông, đừng gây sự.', 'Ừ, giữ trật tự là trên hết.'],
  ['Cả phố đổ ra đường rồi!', 'Chưa bao giờ đông thế này.', 'Độc lập đến nơi rồi!'],
];

/** Thời gian mỗi câu, tính bằng giây. */
const NPC_TURN_SECONDS = 1.9;

export interface AmbientNpcRuntime {
  def: AmbientNpcDef;
  pos: Point;
  waypointIndex: number;
  pauseTimer: number;
  dirAngle: number;
  decisionTimer: number;
  chatTimer: number;
  chatCooldown: number;
  chatLine?: string;
  /** Lời của riêng người này theo từng lượt; lượt của người kia để trống */
  chatScript?: string[];
  phase: number;
  hasFlag?: boolean;
  rallyStage?: 'to_leader' | 'joining' | 'to_flags' | 'got_flag' | 'marching';
}

function hashSeed(id: string): number {
  let h = 2166136261;
  for (let i = 0; i < id.length; i++) {
    h ^= id.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function initAmbientNpcRuntimes(defs: AmbientNpcDef[] = []): AmbientNpcRuntime[] {
  return defs.map((def, idx) => {
    const p0 = def.waypoints[0] || { x: 120, y: 120 };
    const seed = hashSeed(def.id) + idx * 17;
    return {
      def,
      pos: { x: p0.x, y: p0.y },
      waypointIndex: def.waypoints.length > 1 ? 1 : 0,
      pauseTimer: 0,
      dirAngle: ((seed % 360) * Math.PI) / 180,
      decisionTimer: 1.2 + (seed % 25) * 0.1,
      chatTimer: 0,
      chatCooldown: 1.5 + (seed % 30) * 0.1,
      phase: (seed % 100) * 0.0628,
    };
  });
}

export function stepAmbientNpc(npc: AmbientNpcRuntime, dt: number): AmbientNpcRuntime {
  const wps = npc.def.waypoints;
  if (wps.length <= 1) return npc;

  if (npc.pauseTimer > 0) {
    return {
      ...npc,
      pauseTimer: Math.max(0, npc.pauseTimer - dt),
    };
  }

  const target = wps[npc.waypointIndex];
  const dx = target.x - npc.pos.x;
  const dy = target.y - npc.pos.y;
  const distance = Math.hypot(dx, dy);
  const step = npc.def.speed * dt;

  if (distance <= step || distance < 1) {
    return {
      ...npc,
      pos: { x: target.x, y: target.y },
      waypointIndex: (npc.waypointIndex + 1) % wps.length,
      pauseTimer: npc.def.pauseAtWaypoint ?? 1.2,
    };
  }

  return {
    ...npc,
    pos: {
      x: npc.pos.x + (dx / distance) * step,
      y: npc.pos.y + (dy / distance) * step,
    },
  };
}

/**
 * Steps all ambient NPCs with organic free-roam wandering (no fixed loops) and mutual NPC-to-NPC conversations.
 */
export function stepAmbientNpcs(
  npcs: AmbientNpcRuntime[],
  dt: number,
  walls: Rect[],
  worldW: number,
  worldH: number,
  isNight: boolean,
  timeSec: number
): AmbientNpcRuntime[] {
  if (npcs.length === 0) return npcs;

  const talks = isNight ? NPC_TALKS_NIGHT : NPC_TALKS_DAY;
  const next = npcs.map((n) => ({ ...n, pos: { ...n.pos } }));

  // Update each NPC's independent wandering / pause / chat timers
  for (let i = 0; i < next.length; i++) {
    const npc = next[i];
    npc.chatCooldown = Math.max(0, npc.chatCooldown - dt);

    if (npc.chatTimer > 0) {
      npc.chatTimer = Math.max(0, npc.chatTimer - dt);
      if (npc.chatScript && npc.chatTimer > 0) {
        const turn = npc.chatScript.length - Math.ceil(npc.chatTimer / NPC_TURN_SECONDS);
        npc.chatLine = npc.chatScript[Math.max(0, turn)] || undefined;
      }
      if (npc.chatTimer === 0) {
        npc.chatLine = undefined;
        npc.chatScript = undefined;
        npc.chatCooldown = 5 + ((hashSeed(npc.def.id) + Math.floor(timeSec * 10)) % 5);
        npc.dirAngle += Math.PI * (0.4 + (((i * 37) % 10) * 0.08));
        npc.decisionTimer = 1.6;
      }
      continue;
    }

    if (npc.def.role === 'poor' || npc.def.speed <= 0) {
      npc.pauseTimer = 1;
      continue;
    }

    npc.decisionTimer -= dt;
    if (npc.pauseTimer > 0) {
      npc.pauseTimer = Math.max(0, npc.pauseTimer - dt);
      continue;
    }

    // Dedicated rally procession behavior for recruit NPCs in Chapter 3
    if (npc.def.id.startsWith('amb_xq_recruit')) {
      if (!npc.rallyStage) {
        npc.rallyStage = 'to_leader';
        npc.hasFlag = false;
      }

      if (npc.rallyStage === 'to_leader') {
        const target = { x: 620, y: 540 };
        const d = dist(npc.pos, target);
        if (d < 45) {
          npc.rallyStage = 'joining';
          npc.pauseTimer = 1.6;
          npc.chatTimer = 2.0;
          npc.chatLine = i % 2 === 0 ? 'Xin gia nhập tự vệ đoàn!' : 'Cho tôi đứng vào hàng ngũ!';
        } else {
          npc.dirAngle = Math.atan2(target.y - npc.pos.y, target.x - npc.pos.x);
        }
      } else if (npc.rallyStage === 'joining') {
        if (npc.pauseTimer <= 0) {
          npc.rallyStage = 'to_flags';
        }
      } else if (npc.rallyStage === 'to_flags') {
        const target = { x: 1580, y: 480 };
        const d = dist(npc.pos, target);
        if (d < 45) {
          npc.rallyStage = 'got_flag';
          npc.pauseTimer = 1.2;
          npc.hasFlag = true;
          npc.chatTimer = 1.8;
          npc.chatLine = 'Nhận cờ đỏ sao vàng!';
        } else {
          npc.dirAngle = Math.atan2(target.y - npc.pos.y, target.x - npc.pos.x);
        }
      } else if (npc.rallyStage === 'got_flag') {
        if (npc.pauseTimer <= 0) {
          npc.rallyStage = 'marching';
        }
      } else if (npc.rallyStage === 'marching') {
        npc.hasFlag = true;
        const target = { x: 2112, y: 450 };
        const d = dist(npc.pos, target);
        if (d < 45) {
          npc.pos = { x: 180 + ((i * 70) % 180), y: 480 + ((i * 50) % 180) };
          npc.rallyStage = 'to_leader';
          npc.hasFlag = false;
        } else {
          npc.dirAngle = Math.atan2(target.y - npc.pos.y, target.x - npc.pos.x);
        }
      }
    } else if (npc.decisionTimer <= 0) {
      const rand = Math.sin(timeSec * 13.7 + i * 7.13 + npc.phase) * 0.5 + 0.5;
      if (rand < 0.28) {
        npc.pauseTimer = 0.8 + rand * 3.5;
      } else {
        npc.dirAngle = (rand * Math.PI * 2 + npc.dirAngle + 1.1) % (Math.PI * 2);
      }
      npc.decisionTimer = 1.4 + rand * 2.8;
    }

    const dx = Math.cos(npc.dirAngle) * npc.def.speed * dt;
    const dy = Math.sin(npc.dirAngle) * npc.def.speed * dt;
    const moved = moveWithWallCollision(npc.pos, dx, dy, 10, walls, worldW, worldH);
    const actualMove = Math.hypot(moved.x - npc.pos.x, moved.y - npc.pos.y);

    if (actualMove < npc.def.speed * dt * 0.35) {
      // Blocked by wall -> steer away organically
      npc.dirAngle = (npc.dirAngle + Math.PI * 0.65 + (i % 2 === 0 ? 0.3 : -0.3)) % (Math.PI * 2);
      npc.decisionTimer = 0.6;
    } else {
      npc.pos = moved;
    }
  }

  // Không để hai người đứng đè lên nhau: đẩy nhẹ ra cho đủ khoảng cách
  const GAP = 26;
  for (let i = 0; i < next.length; i++) {
    for (let j = i + 1; j < next.length; j++) {
      const a = next[i];
      const b = next[j];
      let dx = b.pos.x - a.pos.x;
      let dy = b.pos.y - a.pos.y;
      let d = Math.hypot(dx, dy);
      if (d >= GAP) continue;
      if (d < 0.01) {
        dx = Math.cos(j);
        dy = Math.sin(j);
        d = 1;
      }
      const push = (GAP - Math.min(d, GAP)) / 2;
      const ux = dx / d;
      const uy = dy / d;
      a.pos = moveWithWallCollision(a.pos, -ux * push, -uy * push, 10, walls, worldW, worldH);
      b.pos = moveWithWallCollision(b.pos, ux * push, uy * push, 10, walls, worldW, worldH);
    }
  }

  // Pairwise NPC-to-NPC social interactions when two civilians wander close
  for (let i = 0; i < next.length; i++) {
    const a = next[i];
    if (a.chatTimer > 0 || a.chatCooldown > 0 || a.def.role === 'poor') continue;
    for (let j = i + 1; j < next.length; j++) {
      const b = next[j];
      if (b.chatTimer > 0 || b.chatCooldown > 0 || b.def.role === 'poor') continue;
      const d = dist(a.pos, b.pos);
      if (d < 46 && d > 10) {
        const pick = Math.floor(Math.abs(Math.sin(timeSec * 3.1 + i * 19 + j * 7)) * talks.length) % talks.length;
        const talk = talks[pick];
        a.chatScript = talk.map((line, turn) => (turn % 2 === 0 ? line : ''));
        b.chatScript = talk.map((line, turn) => (turn % 2 === 1 ? line : ''));
        a.chatTimer = talk.length * NPC_TURN_SECONDS;
        b.chatTimer = a.chatTimer;
        a.chatLine = a.chatScript[0];
        b.chatLine = undefined;
        a.dirAngle = Math.atan2(b.pos.y - a.pos.y, b.pos.x - a.pos.x);
        b.dirAngle = Math.atan2(a.pos.y - b.pos.y, a.pos.x - b.pos.x);
        break;
      }
    }
  }

  return next;
}

/**
 * Checks if player is trying to sneak/walk past a blocking guard who automatically calls them out.
 */
export function getBlockingGuardTrigger(
  playerPos: Point,
  props: InteractableProp[],
  flags: GameProgressFlags
): InteractableProp | null {
  for (const prop of props) {
    if (!prop.autoCallFlag || !prop.encounterId) continue;
    if (flags[prop.autoCallFlag]) continue;

    if (prop.autoCallAxis && typeof prop.autoCallThreshold === 'number') {
      const crossed =
        (prop.autoCallAxis === 'x>' && playerPos.x >= prop.autoCallThreshold) ||
        (prop.autoCallAxis === 'x<' && playerPos.x <= prop.autoCallThreshold) ||
        (prop.autoCallAxis === 'y>' && playerPos.y >= prop.autoCallThreshold) ||
        (prop.autoCallAxis === 'y<' && playerPos.y <= prop.autoCallThreshold);
      if (crossed) {
        return prop;
      }
    }

    const radius = prop.autoCallRadius ?? 88;
    const cx = prop.x + prop.w / 2;
    const cy = prop.y + prop.h / 2;
    if (dist(playerPos, { x: cx, y: cy }) <= radius) {
      return prop;
    }
  }
  return null;
}

export function alertNearestGuard(
  guards: GuardRuntime[],
  noisePos: Point,
  maxRadius = 480
): GuardRuntime[] {
  if (guards.length === 0) return guards;
  let bestIdx = -1;
  let bestDist = maxRadius;
  for (let i = 0; i < guards.length; i++) {
    const d = dist(guards[i].pos, noisePos);
    if (d <= bestDist) {
      bestDist = d;
      bestIdx = i;
    }
  }
  if (bestIdx === -1) {
    // Even if far away, turn nearest guard toward noise
    bestIdx = 0;
    let minD = dist(guards[0].pos, noisePos);
    for (let i = 1; i < guards.length; i++) {
      const d = dist(guards[i].pos, noisePos);
      if (d < minD) {
        minD = d;
        bestIdx = i;
      }
    }
  }
  return guards.map((g, idx) => {
    if (idx !== bestIdx) return g;
    return {
      ...g,
      state: 'investigate',
      suspicion: Math.max(g.suspicion ?? 0, 0.55),
      facing: Math.atan2(noisePos.y - g.pos.y, noisePos.x - g.pos.x),
      pauseTimer: 0,
      lostSightTimer: 0,
      alertTarget: { ...noisePos },
      alertTimer: 4.8,
    };
  });
}

function measureClearance(
  origin: Point,
  angle: number,
  maxDist: number,
  walls: Rect[],
  worldW: number,
  worldH: number,
  radius = 12
): number {
  const probeStep = 14;
  let cleared = 0;
  const cx = Math.cos(angle);
  const cy = Math.sin(angle);
  for (let d = probeStep; d <= maxDist; d += probeStep) {
    const tx = origin.x + cx * d;
    const ty = origin.y + cy * d;
    if (tx < radius + 12 || ty < radius + 12 || tx > worldW - radius - 12 || ty > worldH - radius - 12) {
      break;
    }
    let blocked = false;
    for (const w of walls) {
      if (circleIntersectsRect(tx, ty, radius, w)) {
        blocked = true;
        break;
      }
    }
    if (blocked) break;
    cleared = d;
  }
  return cleared;
}

function chooseCorridorAngle(
  guard: GuardRuntime,
  walls: Rect[],
  worldW: number,
  worldH: number,
  forceTurn: boolean
): { angle: number; nextStep: number } {
  const baseAngles = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
  const current = guard.corridorAngle ?? guard.facing;
  const seed = (guard.corridorStep ?? 1) + hashSeed(guard.def.id);

  const scored = baseAngles.map((ang, i) => {
    const clearance = measureClearance(guard.pos, ang, 300, walls, worldW, worldH, 12);
    const diff = Math.abs(normalizeAngle(ang - current));
    const isReverse = diff > Math.PI * 0.78;
    const isSame = diff < 0.35;
    let score = clearance;
    if (isReverse) score *= 0.28;
    if (forceTurn && isSame) score *= 0.2;
    // Slight deterministic pseudo-random variety so guards roam naturally along corridors
    const jitter = ((Math.sin(seed * 2.13 + i * 1.71) * 0.5 + 0.5) * 65);
    if (clearance >= 70) score += jitter;
    return { ang, clearance, score };
  });

  scored.sort((a, b) => b.score - a.score);
  return { angle: scored[0].ang, nextStep: (guard.corridorStep ?? 1) + 1 };
}

export function stepGuardPatrol(
  guard: GuardRuntime,
  dt: number,
  walls: Rect[] = [],
  worldW = 9999,
  worldH = 9999,
  options: GuardPatrolOptions = {}
): GuardRuntime {
  const radius = 12;
  const sabotageSlow = options.sideQuestSabotageInProgress ? 0.8 : 1.0;
  const baseSpeed = guard.def.speed * (options.speedScale ?? 1) * sabotageSlow;
  let nextSmokeCooldown = Math.max(0, (guard.smokeCooldown ?? 10) - dt);

  // Lost-sight scanning before returning to patrol
  if (guard.state === 'lost_sight') {
    const remLost = Math.max(0, (guard.lostSightTimer ?? 1.8) - dt);
    const sweep = Math.sin(remLost * 4.2) * 1.15 * dt;
    if (remLost <= 0) {
      return {
        ...guard,
        state: 'patrol',
        suspicion: Math.max(0, (guard.suspicion ?? 0) - 0.35),
        lostSightTimer: 0,
        smokeCooldown: nextSmokeCooldown,
        alertTimer: 0,
        alertTarget: undefined,
      };
    }
    return {
      ...guard,
      facing: guard.facing + sweep,
      lostSightTimer: remLost,
      suspicion: Math.max(0, (guard.suspicion ?? 0) - dt * 0.2),
      smokeCooldown: nextSmokeCooldown,
    };
  }

  // Organic smoke break pause
  if (guard.state === 'smoke_break') {
    const remPause = Math.max(0, guard.pauseTimer - dt);
    if (remPause <= 0) {
      return {
        ...guard,
        state: 'patrol',
        pauseTimer: 0,
        smokeCooldown: 14.0 + ((hashSeed(guard.def.id) + (guard.corridorStep ?? 1) * 7) % 10),
      };
    }
    return {
      ...guard,
      pauseTimer: remPause,
      facing: guard.facing + Math.sin(remPause * 1.6) * 0.28 * dt,
      smokeCooldown: 14.0,
    };
  }

  // Investigating sound / distraction / last-seen alert target
  if (guard.alertTimer && guard.alertTimer > 0 && guard.alertTarget) {
    const remaining = Math.max(0, guard.alertTimer - dt);
    const dx = guard.alertTarget.x - guard.pos.x;
    const dy = guard.alertTarget.y - guard.pos.y;
    const d = Math.hypot(dx, dy);
    const angle = d > 1 ? Math.atan2(dy, dx) : guard.facing;
    if (remaining <= 0) {
      return {
        ...guard,
        state: 'lost_sight',
        lostSightTimer: 2.0,
        alertTimer: 0,
        alertTarget: undefined,
        smokeCooldown: nextSmokeCooldown,
      };
    }
    const investSpeed = guard.state === 'alert' ? baseSpeed * 1.22 : baseSpeed * 1.08;
    const step = investSpeed * dt;
    if (d > 52 && d > step) {
      const moveX = (dx / d) * step;
      const moveY = (dy / d) * step;
      const moved =
        walls.length > 0
          ? moveWithWallCollision(guard.pos, moveX, moveY, radius, walls, worldW, worldH)
          : { x: guard.pos.x + moveX, y: guard.pos.y + moveY };
      const actualDist = Math.hypot(moved.x - guard.pos.x, moved.y - guard.pos.y);

      if (walls.length > 0 && actualDist < step * 0.25) {
        return {
          ...guard,
          state: 'lost_sight',
          lostSightTimer: 1.6,
          facing: angle,
          alertTimer: 0,
          alertTarget: undefined,
          smokeCooldown: nextSmokeCooldown,
        };
      }

      return {
        ...guard,
        state: guard.state === 'alert' ? 'alert' : 'investigate',
        pos: moved,
        facing: actualDist > 0.1 ? Math.atan2(moved.y - guard.pos.y, moved.x - guard.pos.x) : angle,
        alertTimer: remaining,
        smokeCooldown: nextSmokeCooldown,
      };
    }
    return {
      ...guard,
      state: 'lost_sight',
      lostSightTimer: 1.8,
      facing: angle,
      alertTimer: 0,
      alertTarget: undefined,
      smokeCooldown: nextSmokeCooldown,
    };
  }

  // Trigger periodic smoke break in peaceful patrol
  if (guard.state === 'patrol' && walls.length > 0 && nextSmokeCooldown <= 0) {
    return {
      ...guard,
      state: 'smoke_break',
      pauseTimer: 2.8,
      smokeCooldown: 15.0,
    };
  }

  // Dynamic corridor-patrolling mode when map walls are present
  if (walls.length > 0) {
    if (guard.pauseTimer > 0) {
      const scanDir = ((guard.corridorStep ?? 1) % 2 === 0 ? 1 : -1) * 0.65 * dt;
      return {
        ...guard,
        facing: guard.facing + scanDir,
        pauseTimer: Math.max(0, guard.pauseTimer - dt),
        suspicion: Math.max(0, (guard.suspicion ?? 0) - dt * 0.15),
        smokeCooldown: nextSmokeCooldown,
      };
    }

    let cAngle = guard.corridorAngle ?? guard.facing;
    let cTimer = (guard.corridorTimer ?? 2.6) - dt;
    let cStep = guard.corridorStep ?? 1;

    if (cTimer <= 0) {
      const picked = chooseCorridorAngle(guard, walls, worldW, worldH, true);
      cAngle = picked.angle;
      cStep = picked.nextStep;
      cTimer = (options.sideQuestFoodDonated ? 1.8 : 2.4) + ((hashSeed(guard.def.id) + cStep * 13) % 20) * 0.14;
      return {
        ...guard,
        state: 'patrol',
        corridorAngle: cAngle,
        corridorTimer: cTimer,
        corridorStep: cStep,
        pauseTimer: options.sideQuestSabotageInProgress ? 0.72 : 0.48,
        smokeCooldown: nextSmokeCooldown,
      };
    }

    const step = (guard.state === 'suspicious' ? baseSpeed * 0.78 : baseSpeed) * dt;
    const moveX = Math.cos(cAngle) * step;
    const moveY = Math.sin(cAngle) * step;
    const moved = moveWithWallCollision(guard.pos, moveX, moveY, radius, walls, worldW, worldH);
    const actualDist = Math.hypot(moved.x - guard.pos.x, moved.y - guard.pos.y);

    if (actualDist < step * 0.32) {
      const picked = chooseCorridorAngle(guard, walls, worldW, worldH, true);
      return {
        ...guard,
        state: 'patrol',
        corridorAngle: picked.angle,
        corridorStep: picked.nextStep,
        corridorTimer: 2.2 + ((hashSeed(guard.def.id) + picked.nextStep * 17) % 18) * 0.14,
        facing: picked.angle,
        pauseTimer: 0.55,
        smokeCooldown: nextSmokeCooldown,
      };
    }

    const moveAngle = Math.atan2(moved.y - guard.pos.y, moved.x - guard.pos.x);
    const facingDelta = normalizeAngle(moveAngle - guard.facing);
    const smoothFacing = guard.facing + facingDelta * Math.min(1, dt * 6.5);
    return {
      ...guard,
      state: guard.suspicion > 0.25 ? 'suspicious' : 'patrol',
      suspicion: Math.max(0, (guard.suspicion ?? 0) - dt * 0.18),
      pos: moved,
      facing: smoothFacing,
      corridorAngle: cAngle,
      corridorTimer: cTimer,
      corridorStep: cStep,
      smokeCooldown: nextSmokeCooldown,
    };
  }

  // Fallback waypoint loop for wall-less unit test environments
  const baseWps = guard.def.waypoints;
  const wps = options.sideQuestFoodDonated && baseWps.length > 2 ? baseWps.slice(0, 2) : baseWps;
  if (wps.length <= 1) return guard;

  if (guard.pauseTimer > 0) {
    return {
      ...guard,
      pauseTimer: Math.max(0, guard.pauseTimer - dt),
      smokeCooldown: nextSmokeCooldown,
    };
  }

  const target = wps[guard.waypointIndex % wps.length];
  const dx = target.x - guard.pos.x;
  const dy = target.y - guard.pos.y;
  const distance = Math.hypot(dx, dy);
  const step = baseSpeed * dt;

  if (distance <= step || distance < 1) {
    const nextIdx = (guard.waypointIndex + 1) % wps.length;
    const nextTarget = wps[nextIdx];
    return {
      ...guard,
      pos: { x: target.x, y: target.y },
      facing: Math.atan2(nextTarget.y - target.y, nextTarget.x - target.x),
      waypointIndex: nextIdx,
      pauseTimer: guard.def.pauseAtWaypoint ?? 0.6,
      smokeCooldown: nextSmokeCooldown,
    };
  }

  const moveX = (dx / distance) * step;
  const moveY = (dy / distance) * step;
  return {
    ...guard,
    pos: { x: guard.pos.x + moveX, y: guard.pos.y + moveY },
    facing: Math.atan2(dy, dx),
    smokeCooldown: nextSmokeCooldown,
  };
}

export function isPlayerInShadow(pos: Point, shadows: ShadowZone[]): boolean {
  return shadows.some((s) => pointInRect(pos, s));
}

export interface DetectionInput {
  playerPos: Point;
  isMoving: boolean;
  holdingBreath: boolean;
  silentHide?: boolean; // [Q] quiet low-profile stance: flashlight cannot detect
  breathStamina: number; // 0..1
  inShadow: boolean;
  guard: GuardRuntime;
  walls: Rect[];
  hazards: FloorHazard[];
  moveStance?: MoveStance;
  noiseLevel?: number; // 0..100 acoustic volume meter
}

export interface DetectionResult {
  spotted: boolean;
  warningLevel: number; // 0..1
  nearestCueDistance: number;
}

/**
 * Core stealth rule combining flashlight vision + acoustic noise meter + [Q] silent stillness:
 * - Holding/toggling [Q] while staying still shields the player from guard flashlights and footsteps.
 * - Walls occlude guard line-of-sight.
 * - Ctrl (sneak) keeps volume near zero so you can creep close outside the cone.
 * - Sustained Shift (or puddle/gravel) pushing noise >= NOISE_ALERT_THRESHOLD draws nearby guards.
 * - Space (hold breath) standing completely still shields from peripheral flashlight sweep in shadows.
 */
export function evaluateGuardDetection(input: DetectionInput): DetectionResult {
  const {
    playerPos,
    isMoving,
    holdingBreath,
    silentHide = false,
    breathStamina,
    inShadow,
    guard,
    walls,
    hazards,
    moveStance = 'walk',
    noiseLevel,
  } = input;
  const d = dist(playerPos, guard.pos);

  // [Q] silent hiding renders the player undetectable by flashlights and quiet against hearing
  if (silentHide) {
    return {
      spotted: false,
      warningLevel: clamp(1 - d / 260, 0, 0.25),
      nearestCueDistance: d,
    };
  }

  // Check noisy puddle/gravel nearby if moving
  const onNoisyHazard =
    isMoving &&
    moveStance !== 'sneak' &&
    hazards.some(
      (h) => (h.kind === 'puddle' || h.kind === 'gravel') && dist(playerPos, { x: h.x, y: h.y }) <= h.r + 6
    );

  // Acoustic hearing radius check
  const hasNoiseMeter = typeof noiseLevel === 'number';
  const loudByMeter = hasNoiseMeter && noiseLevel >= NOISE_ALERT_THRESHOLD;
  const hearingRange = hasNoiseMeter
    ? loudByMeter
      ? 125 + ((noiseLevel - NOISE_ALERT_THRESHOLD) / (100 - NOISE_ALERT_THRESHOLD)) * 90
      : !isMoving
      ? 0
      : moveStance === 'sneak'
      ? 18
      : 54
    : !isMoving
    ? 0
    : moveStance === 'sprint'
    ? 185
    : moveStance === 'walk'
    ? 78
    : 22;

  if ((isMoving || loudByMeter) && d <= hearingRange) {
    const spotRange = hasNoiseMeter
      ? loudByMeter
        ? 92
        : 42
      : moveStance === 'sprint'
      ? 92
      : 60;
    return {
      spotted: d <= spotRange,
      warningLevel: loudByMeter || moveStance === 'sprint' ? 0.95 : 0.72,
      nearestCueDistance: d,
    };
  }

  const stanceRangeBonus = hasNoiseMeter
    ? loudByMeter
      ? 48
      : moveStance === 'sneak'
      ? -28
      : 0
    : !isMoving
    ? 0
    : moveStance === 'sprint'
    ? 56
    : moveStance === 'sneak'
    ? -28
    : 0;
  const effectiveRange =
    Math.max(48, guard.def.fovRange * (inShadow && !isMoving ? 0.62 : 1) + stanceRangeBonus) +
    (onNoisyHazard ? 36 : 0);

  if (d > effectiveRange) {
    const closeAwareness = clamp(1 - (d - effectiveRange) / 140, 0, 0.45);
    return {
      spotted: false,
      warningLevel: closeAwareness,
      nearestCueDistance: d,
    };
  }

  const angleToPlayer = Math.atan2(playerPos.y - guard.pos.y, playerPos.x - guard.pos.x);
  const deltaAngle = Math.abs(normalizeAngle(angleToPlayer - guard.facing));
  const halfFov = guard.def.fovAngle / 2;

  if (deltaAngle > halfFov && d > 28) {
    return {
      spotted: false,
      warningLevel: clamp(1 - d / (effectiveRange * 1.4), 0.15, 0.6),
      nearestCueDistance: d,
    };
  }

  // Occluded by wall?
  if (!hasLineOfSight(guard.pos, playerPos, walls)) {
    return {
      spotted: false,
      warningLevel: clamp(1 - d / 180, 0.1, 0.35),
      nearestCueDistance: d,
    };
  }

  // Stay completely still & hold breath while hidden in shadow or outer cone (safeguarded when stamina hits 0)
  const canSurviveHoldBreath = computeHiddenInShadow({
    silentHide: Boolean(silentHide),
    inShadow: true,
    holdingBreath,
    isMoving,
    breathStamina,
  });
  if (canSurviveHoldBreath && (inShadow || (d > guard.def.fovRange * 0.42 && deltaAngle > halfFov * 0.45))) {
    return {
      spotted: false,
      warningLevel: 0.88,
      nearestCueDistance: d,
    };
  }

  // Direct close-range flashlights or moving inside cone -> spotted!
  return {
    spotted: true,
    warningLevel: 1,
    nearestCueDistance: d,
  };
}

export function computeHiddenInShadow(params: {
  silentHide: boolean;
  inShadow: boolean;
  holdingBreath: boolean;
  isMoving: boolean;
  breathStamina: number;
}): boolean {
  if (params.breathStamina <= 0) return params.silentHide;
  return (
    params.silentHide ||
    (params.inShadow && params.holdingBreath && !params.isMoving && params.breathStamina > 0.02)
  );
}

export function getPasteDurationForSurface(surface: WallSurfaceType): number {
  switch (surface) {
    case 'moss':
      return 2200; // tường rêu trơn ướt, miết lâu hơn
    case 'plaster':
      return 1650; // vách vôi rộp, cần nhẹ tay
    case 'brick':
    default:
      return 1250;
  }
}

/**
 * Knock code evaluator for Bác thợ in (Ngõ chợ Đông):
 * Expected sequence: 3 slow (>340ms gap), 2 fast (<340ms gap), pause (>480ms), 1 tap => total 6 taps.
 * Wait — taps are intervals between 6 taps = 5 intervals:
 * [slow, slow, fast, fast_or_pause? Wait: "Ba tiếng gõ chậm, hai tiếng gõ nhanh, dừng một nhịp, gõ nhẹ một tiếng"]
 * Let's represent explicitly by button types OR tap intervals!
 * Actually supporting explicit tap-timing intervals for 6 taps:
 * 3 slow taps (gaps between tap 1->2, 2->3 are >= 320ms), then tap 3->4 or 4->5 fast (< 300ms), then pause (>= 450ms) before tap 6.
 * To make it crisp and fair on both keyboard & touch, we evaluate gap pattern of 6 taps:
 * Or allow both timing-based AND clear rhythmic buttons ("Chậm" / "Nhanh" / "Dừng")! Let's evaluate intervals cleanly here for unit tests.
 */
export function evaluateKnockPattern(intervalsMs: number[]): { valid: boolean; reason?: string } {
  // 6 knocks produce 5 intervals: [g1, g2, g3, g4, g5]
  // Tap 1 -(g1 slow)-> Tap 2 -(g2 slow)-> Tap 3 -(g3 pause/switch)-> Tap 4 -(g4 fast)-> Tap 5 -(g5 long pause)-> Tap 6
  if (intervalsMs.length !== 5) {
    return { valid: false, reason: 'Cần gõ đúng 6 tiếng theo nhịp (3 chậm, 2 nhanh, nghỉ, 1 nhẹ).' };
  }
  const [g1, g2, , g4, g5] = intervalsMs;
  if (g1 < 280 || g2 < 280) {
    return { valid: false, reason: 'Ba tiếng đầu phải gõ chậm rãi, cách nhịp rõ ràng.' };
  }
  if (g4 > 320) {
    return { valid: false, reason: 'Hai tiếng giữa phải gõ nhanh liền nhau.' };
  }
  if (g5 < 420) {
    return { valid: false, reason: 'Phải dừng một nhịp rõ trước tiếng gõ nhẹ cuối cùng.' };
  }
  return { valid: true };
}

export function evaluatePersuasionOutcome(trustPoints: number, requiredPoints = 5): boolean {
  return trustPoints >= requiredPoints;
}

export function getActiveObjectives(state: GameStateSnapshot): ObjectiveEntry[] {
  const f = state.flags;
  if (state.chapter === 1) {
    const objs: ObjectiveEntry[] = [];
    if (!f.talkedChiHanhCh1 || !f.tookLeafletsCh1) {
      objs.push({
        id: 'ch1_brief',
        label: 'Nói chuyện với Chị Hạnh và lấy xấp truyền đơn ở đáy giỏ',
        completed: f.talkedChiHanhCh1 && f.tookLeafletsCh1,
        mandatory: true,
      });
      return objs;
    }

    const postedCount = f.postedWalls.length;
    objs.push({
      id: 'ch1_posters',
      label: 'Dán truyền đơn kín đáo trên Phố cũ',
      completed: postedCount >= 5,
      progressText: `${Math.min(postedCount, 5)}/5`,
      mandatory: true,
    });

    if (postedCount >= 5 || state.roomId === 'ch1_ngo_cho') {
      objs.push({
        id: 'ch1_printer',
        label: 'Tìm hiệu in kín ở ngõ chợ phía Đông và báo cáo',
        completed: f.printerUnlockedCh1,
        mandatory: true,
      });
    }

    if (f.printerUnlockedCh1) {
      objs.push({
        id: 'ch1_exit',
        label: 'Rời ngõ chợ qua cửa "Về cơ sở" sang Chương 2',
        completed: false,
        mandatory: true,
      });
    }
    return objs;
  }

  if (state.chapter === 2) {
    const objs: ObjectiveEntry[] = [];
    if (!f.briefedCh2 || state.roomId === 'ch2_rap_hat') {
      objs.push({
        id: 'ch2_speaker',
        label: 'Lắng nghe diễn giả Việt Minh trong rạp hát (15/8)',
        completed: f.heardSpeakerCh2,
      });
      if (f.heardSpeakerCh2) {
        objs.push({
          id: 'ch2_brief',
          label: 'Gặp Chị Hạnh để nhận nhiệm vụ vận động',
          completed: f.briefedCh2,
          mandatory: true,
        });
      }
    }
    if (f.briefedCh2) {
      objs.push(
        {
          id: 'ch2_factory',
          label: 'Thuyết phục công nhân tại Xưởng máy',
          completed: f.persuadedFactory,
          progressText: f.persuadedFactory ? '✓ Xưởng máy' : 'Chưa xong',
        },
        {
          id: 'ch2_market',
          label: 'Thuyết phục tiểu thương tại Chợ Hôm',
          completed: f.persuadedMarket,
          progressText: f.persuadedMarket ? '✓ Chợ Hôm' : 'Chưa xong',
        },
        {
          id: 'ch2_school',
          label: 'Thuyết phục học sinh, sinh viên tại Trường học',
          completed: f.persuadedSchool,
          progressText: f.persuadedSchool ? '✓ Trường học' : 'Chưa xong',
        }
      );
    }
    if (f.persuadedFactory && f.persuadedMarket && f.persuadedSchool) {
      objs.push({
        id: 'ch2_rally',
        label: 'Đến Nhà hát Lớn dự meeting chiều 17/8',
        completed: f.heartbeatDoneCh2,
        mandatory: true,
      });
    }
    if (f.heartbeatDoneCh2) {
      objs.push({
        id: 'ch2_leave',
        label: 'Rời quảng trường chuẩn bị cho sáng 19/8',
        completed: false,
        mandatory: true,
      });
    }
    return objs;
  }

  // Chapter 3
  if (state.roomId === 'ch3_ba_dinh') {
    const totalReunions = 3 + (f.sharedTaroCh1 ? 1 : 0) + (f.helpedChildCh3 ? 1 : 0);
    return [
      {
        id: 'ch3_bd_reunions',
        label: 'Hội ngộ người quen cũ trên Quảng trường (không bắt buộc)',
        completed: f.talkedBaDinhReunions.length >= totalReunions,
        progressText: `${f.talkedBaDinhReunions.length}/${totalReunions}`,
        mandatory: false,
      },
      {
        id: 'ch3_badinh',
        label: 'Vào vị trí hàng ngũ trước Lễ đài Tuyên ngôn (14:00 · 2/9)',
        completed: false,
        mandatory: true,
      },
    ];
  }

  const objs: ObjectiveEntry[] = [
    {
      id: 'ch3_join',
      label: 'Gặp người phụ trách và gia nhập đoàn (19/8)',
      completed: f.joinedColumnCh3,
      mandatory: true,
    },
  ];
  if (f.joinedColumnCh3) {
    objs.push({
      id: 'ch3_flag',
      label: 'Lấy một lá cờ đỏ sao vàng ở chồng cờ',
      completed: f.tookFlagCh3,
      mandatory: true,
    });
  }
  if (f.tookFlagCh3) {
    objs.push({
      id: 'ch3_barracks',
      label: 'Cùng đoàn tiến qua phố Tràng Tiền đến Trại Bảo an binh',
      completed: f.passedBarracksCh3,
      mandatory: true,
    });
  }
  if (f.passedBarracksCh3) {
    objs.push({
      id: 'ch3_palace',
      label: 'Treo cờ lên cột ở Phủ Khâm sai',
      completed: f.raisedFlagPalaceCh3,
      mandatory: true,
    });
  }
  if (f.raisedFlagPalaceCh3) {
    objs.push({
      id: 'ch3_night19',
      label: 'Đi qua phố Đêm 19/8 gặp Cậu bé bán báo & Chị Hạnh tới Ba Đình',
      completed: f.nightTransitionSeenCh3,
      mandatory: true,
    });
  }
  return objs;
}

export interface ObjectiveTarget {
  x: number;
  y: number;
  label: string;
}

function centerOfProp(p: InteractableProp): ObjectiveTarget {
  return { x: p.x + p.w / 2, y: p.y + p.h / 2, label: p.label };
}

/** Resolves the primary active mission target coordinates in the current room for the guidance arrow & minimap. */
export function getActiveObjectiveTarget(
  room: RoomDef,
  state: GameStateSnapshot
): ObjectiveTarget | null {
  const f = state.flags;
  const byEncounter = (encId: string) => room.props.find((p) => p.encounterId === encId);
  const byKind = (kind: InteractableProp['kind']) => room.props.find((p) => p.kind === kind);
  const forwardDoor = room.props.find((p) => p.kind === 'door' && p.doorRole === 'forward')
    ?? room.props.find((p) => p.kind === 'door');

  switch (room.id) {
    case 'ch1_gac_tro': {
      if (!f.talkedChiHanhCh1) {
        const npc = byEncounter('enc_ch1_chi_hanh');
        if (npc) return centerOfProp(npc);
      }
      if (!f.tookLeafletsCh1) {
        const crate = byEncounter('enc_ch1_crate') ?? room.props.find((p) => p.kind === 'crate' || p.id.includes('basket') || p.id.includes('leaflet'));
        if (crate) return centerOfProp(crate);
      }
      return forwardDoor ? centerOfProp(forwardDoor) : null;
    }
    case 'ch1_pho_dem': {
      const nextSpot = room.posterSpots.find((s) => !f.postedWalls.includes(s.id));
      if (nextSpot) {
        return { x: nextSpot.x + nextSpot.w / 2, y: nextSpot.y + nextSpot.h / 2, label: nextSpot.label };
      }
      if (!f.passedCheckpointCh1) {
        const ckpt = byEncounter('enc_ch1_checkpoint');
        if (ckpt) return centerOfProp(ckpt);
      }
      return forwardDoor ? centerOfProp(forwardDoor) : null;
    }
    case 'ch1_ngo_cho': {
      if (!f.printerUnlockedCh1) {
        const printer = byEncounter('enc_ch1_printer') ?? room.props.find((p) => p.encounterId?.includes('printer'));
        if (printer) return centerOfProp(printer);
      }
      return forwardDoor ? centerOfProp(forwardDoor) : null;
    }
    case 'ch2_rap_hat': {
      if (!f.heardSpeakerCh2) {
        const sp = byEncounter('enc_ch2_speaker');
        if (sp) return centerOfProp(sp);
      }
      if (!f.briefedCh2) {
        const hanh = byEncounter('enc_ch2_chi_hanh');
        if (hanh) return centerOfProp(hanh);
      }
      return forwardDoor ? centerOfProp(forwardDoor) : null;
    }
    case 'ch2_pho_noi_thanh': {
      const wantTarget: RoomId | null = !f.persuadedFactory
        ? 'ch2_xuong_may'
        : !f.persuadedMarket
        ? 'ch2_cho_hom'
        : !f.persuadedSchool
        ? 'ch2_truong_hoc'
        : 'ch2_nha_hat_lon';
      const door = room.props.find((p) => p.kind === 'door' && p.targetRoom === wantTarget);
      if (door) return centerOfProp(door);
      return forwardDoor ? centerOfProp(forwardDoor) : null;
    }
    case 'ch2_xuong_may': {
      if (!f.persuadedFactory) {
        const npc = byEncounter('enc_ch2_factory') ?? room.props.find((p) => p.kind === 'npc');
        if (npc) return centerOfProp(npc);
      }
      const back = room.props.find((p) => p.kind === 'door' && p.targetRoom === 'ch2_pho_noi_thanh') ?? forwardDoor;
      return back ? centerOfProp(back) : null;
    }
    case 'ch2_cho_hom': {
      if (!f.persuadedMarket) {
        const npc = byEncounter('enc_ch2_market') ?? room.props.find((p) => p.kind === 'npc');
        if (npc) return centerOfProp(npc);
      }
      const back = room.props.find((p) => p.kind === 'door' && p.targetRoom === 'ch2_pho_noi_thanh') ?? forwardDoor;
      return back ? centerOfProp(back) : null;
    }
    case 'ch2_truong_hoc': {
      if (!f.persuadedSchool) {
        const npc = byEncounter('enc_ch2_school') ?? room.props.find((p) => p.kind === 'npc');
        if (npc) return centerOfProp(npc);
      }
      const back = room.props.find((p) => p.kind === 'door' && p.targetRoom === 'ch2_pho_noi_thanh') ?? forwardDoor;
      return back ? centerOfProp(back) : null;
    }
    case 'ch2_nha_hat_lon': {
      if (!f.heartbeatDoneCh2) {
        const rally = byEncounter('enc_ch2_heartbeat')
          ?? room.props.find((p) => p.kind === 'flagpole' || p.encounterId?.includes('heartbeat') || p.encounterId?.includes('rally'))
          ?? room.props.find((p) => p.kind === 'npc');
        if (rally) return centerOfProp(rally);
      }
      return forwardDoor ? centerOfProp(forwardDoor) : null;
    }
    case 'ch3_xuat_quan': {
      if (!f.joinedColumnCh3) {
        const leader = byEncounter('enc_ch3_join') ?? room.props.find((p) => p.encounterId?.includes('join') || p.kind === 'npc');
        if (leader) return centerOfProp(leader);
      }
      if (!f.tookFlagCh3) {
        const stack = byEncounter('enc_ch3_take_flag') ?? byKind('flag_stack');
        if (stack) return centerOfProp(stack);
      }
      return forwardDoor ? centerOfProp(forwardDoor) : null;
    }
    case 'ch3_trang_tien':
      return forwardDoor ? centerOfProp(forwardDoor) : null;
    case 'ch3_bao_an_binh': {
      if (!f.passedBarracksCh3) {
        const gate = byEncounter('enc_ch3_barracks') ?? room.props.find((p) => p.encounterId?.includes('barrack') || p.kind === 'npc');
        if (gate) return centerOfProp(gate);
      }
      return forwardDoor ? centerOfProp(forwardDoor) : null;
    }
    case 'ch3_phu_kham_sai': {
      if (!f.raisedFlagPalaceCh3) {
        const pole = byEncounter('enc_ch3_hoist_flag') ?? byKind('flagpole') ?? room.props.find((p) => p.encounterId?.includes('flag'));
        if (pole) return centerOfProp(pole);
      }
      return forwardDoor ? centerOfProp(forwardDoor) : null;
    }
    case 'ch3_dem_19_8':
      return forwardDoor ? centerOfProp(forwardDoor) : null;
    case 'ch3_ba_dinh': {
      const spot = byEncounter('enc_bd_finale') ?? byKind('ba_dinh_spot');
      if (spot) return centerOfProp(spot);
      return forwardDoor ? centerOfProp(forwardDoor) : null;
    }
  }
}

export function getTextDelayMs(speed: SettingsState['textSpeed']): number {
  switch (speed) {
    case 'cham':
      return 38;
    case 'vua':
      return 22;
    case 'nhanh':
      return 10;
    case 'ngay':
      return 0;
  }
}

export function getEffectiveNightGamma(baseGamma: number, chapter: 1 | 2 | 3): number {
  const safeBase = Number.isFinite(baseGamma) ? baseGamma : 0.85;
  const offset = chapter === 2 ? -0.05 : chapter === 3 ? -0.1 : 0;
  return clamp(safeBase + offset, 0.55, 1.25);
}

export function isPlayerInAmbushZone(pos: Point, ambushZones?: Rect[]): boolean {
  if (!ambushZones || ambushZones.length === 0) return false;
  return ambushZones.some((z) => pointInRect(pos, z));
}

export const CHAPTER_RUMORS: Record<1 | 2 | 3, string[]> = {
  1: [
    'Tin đồn phố cũ: Lính Nhật vừa siết giới nghiêm, tăng cường kiểm tra giấy tờ quanh Hàng Phèn.',
    'Người qua đường khẽ nhắc: Chốt gác đầu ngõ vừa đổi ca — hãy nấp bóng tối khi đèn pin quét.',
    'Tin ngầm từ ngõ chợ: Có người vừa dán truyền đơn Việt Minh gần tháp đồng hồ trước giờ tuần tra.',
  ],
  2: [
    'Tin nóng khắp phố: Nhật Bản đã đầu hàng Đồng minh! Khí thế chuẩn bị khởi nghĩa dâng cao từng giờ.',
    'Tiểu thương Chợ Hôm rỉ tai: Chiều 17/8 có cuộc meeting lớn trước Quảng trường Nhà hát Lớn.',
    'Tin từ xưởng máy: Công nhân và sinh viên đang hẹn nhau cùng xuống đường đúng hiệu lệnh.',
  ],
  3: [
    'Tin Tổng khởi nghĩa 19/8: Hàng vạn đồng bào đang rầm rập tiến về Trại Bảo an binh và Phủ Khâm sai!',
    'Cán bộ truyền tin: Hãy giữ vững đội ngũ và cờ đỏ sao vàng hướng tới ngày Tuyên ngôn Ba Đình 2/9.',
    'Khắp phố Tràng Tiền vang tin vui: Chính quyền cách mạng đã làm chủ nhiều công sở trọng yếu.',
  ],
};

export function getChapterRumor(chapter: 1 | 2 | 3, index: number): string {
  const pool = CHAPTER_RUMORS[chapter] || CHAPTER_RUMORS[1];
  return pool[Math.abs(index) % pool.length];
}

export function computeFogRadius(room: RoomDef, gamma: number, inAmbush = false): number {
  if (!room.isNight) return 9999;
  const base = room.lightingMode === 'lantern' ? 172 : 126;
  const effGamma = getEffectiveNightGamma(gamma, room.chapter);
  return base * effGamma * (inAmbush ? 0.72 : 1);
}

/**
 * Live-only circular minimap sight radius:
 * - Bright daytime maps show a clear radius around the player (~290px).
 * - Night maps shrink significantly below daytime (~0.72 * fogRadius).
 */
export function computeMinimapSightRadius(room: RoomDef, gamma: number, inAmbush = false): number {
  if (!room.isNight) return 290;
  return Math.max(82, computeFogRadius(room, gamma, inAmbush) * 0.72);
}

export function skipChapterState(prev: GameStateSnapshot): {
  nextState: GameStateSnapshot;
  toEnding: boolean;
  toast: string;
} {
  const ch1Docs = ['doc_01', 'doc_02', 'doc_03', 'doc_04', 'doc_05', 'doc_06', 'doc_07', 'doc_08'];
  const ch2Docs = ['doc_09', 'doc_10', 'doc_11', 'doc_12', 'doc_13', 'doc_14', 'doc_15', 'doc_16'];
  const ch3Docs = ['doc_17', 'doc_18', 'doc_19', 'doc_20', 'doc_21', 'doc_22', 'doc_23'];

  const ch1Rooms: RoomId[] = ['ch1_gac_tro', 'ch1_pho_dem', 'ch1_ngo_cho'];
  const ch2Rooms: RoomId[] = [
    'ch2_rap_hat',
    'ch2_pho_noi_thanh',
    'ch2_xuong_may',
    'ch2_cho_hom',
    'ch2_truong_hoc',
    'ch2_nha_hat_lon',
  ];
  const ch3Rooms: RoomId[] = [
    'ch3_xuat_quan',
    'ch3_trang_tien',
    'ch3_bao_an_binh',
    'ch3_phu_kham_sai',
    'ch3_dem_19_8',
    'ch3_ba_dinh',
  ];

  if (prev.chapter === 1) {
    return {
      toEnding: false,
      toast: 'Đã chuyển sang Chương 2: Rạp hát (Đêm 15/8/1945).',
      nextState: {
        ...prev,
        chapter: 2,
        roomId: 'ch2_rap_hat',
        visitedRooms: Array.from(new Set([...(prev.visitedRooms || []), ...ch1Rooms, 'ch2_rap_hat'])),
        playerPos: { x: 164, y: 480 },
        caughtCount: 0,
        unlockedDocs: Array.from(new Set([...prev.unlockedDocs, ...ch1Docs])),
        flags: {
          ...prev.flags,
          talkedChiHanhCh1: true,
          tookLeafletsCh1: true,
          postedWalls:
            prev.flags.postedWalls.length >= 5
              ? prev.flags.postedWalls
              : ['spot_1', 'spot_2', 'spot_3', 'spot_4', 'spot_5'],
          passedWatcherCh1: true,
          passedCheckpointCh1: true,
          printerUnlockedCh1: true,
        },
        lastSaveLabel: 'Rạp hát bí mật (Đêm 15/8/1945)',
        updatedAt: Date.now(),
      },
    };
  }

  if (prev.chapter === 2) {
    return {
      toEnding: false,
      toast: 'Đã chuyển sang Chương 3: Điểm xuất quân (Sáng 19/8/1945).',
      nextState: {
        ...prev,
        chapter: 3,
        roomId: 'ch3_xuat_quan',
        visitedRooms: Array.from(new Set([...(prev.visitedRooms || []), ...ch1Rooms, ...ch2Rooms, 'ch3_xuat_quan'])),
        playerPos: { x: 148, y: 504 },
        caughtCount: 0,
        unlockedDocs: Array.from(new Set([...prev.unlockedDocs, ...ch1Docs, ...ch2Docs])),
        inventoryIds: Array.from(new Set([...prev.inventoryIds, 'item_student_badge'])),
        flags: {
          ...prev.flags,
          talkedChiHanhCh1: true,
          tookLeafletsCh1: true,
          postedWalls:
            prev.flags.postedWalls.length >= 5
              ? prev.flags.postedWalls
              : ['spot_1', 'spot_2', 'spot_3', 'spot_4', 'spot_5'],
          passedWatcherCh1: true,
          passedCheckpointCh1: true,
          printerUnlockedCh1: true,
          heardSpeakerCh2: true,
          briefedCh2: true,
          persuadedFactory: true,
          persuadedMarket: true,
          persuadedSchool: true,
          heartbeatDoneCh2: true,
        },
        lastSaveLabel: 'Điểm xuất quân (Sáng 19/8/1945)',
        updatedAt: Date.now(),
      },
    };
  }

  return {
    toEnding: true,
    toast: 'Ngày 2/9/1945 — Quảng trường Ba Đình lịch sử!',
    nextState: {
      ...prev,
      chapter: 3,
      roomId: 'ch3_ba_dinh',
      visitedRooms: Array.from(new Set([...ch1Rooms, ...ch2Rooms, ...ch3Rooms])),
      playerPos: { x: 184, y: 540 },
      caughtCount: 0,
      unlockedDocs: Array.from(new Set([...prev.unlockedDocs, ...ch1Docs, ...ch2Docs, ...ch3Docs])),
      inventoryIds: Array.from(new Set([...prev.inventoryIds, 'item_student_badge', 'item_flag'])),
      flags: {
        ...prev.flags,
        talkedChiHanhCh1: true,
        tookLeafletsCh1: true,
        postedWalls:
          prev.flags.postedWalls.length >= 5
            ? prev.flags.postedWalls
            : ['spot_1', 'spot_2', 'spot_3', 'spot_4', 'spot_5'],
        passedWatcherCh1: true,
        passedCheckpointCh1: true,
        printerUnlockedCh1: true,
        heardSpeakerCh2: true,
        briefedCh2: true,
        persuadedFactory: true,
        persuadedMarket: true,
        persuadedSchool: true,
        heartbeatDoneCh2: true,
        joinedColumnCh3: true,
        tookFlagCh3: true,
        passedBarracksCh3: true,
        raisedFlagPalaceCh3: true,
      },
      lastSaveLabel: 'Quảng trường Ba Đình (2/9/1945)',
      updatedAt: Date.now(),
    },
  };
}

export interface SkipMapResult {
  nextState: GameStateSnapshot;
  toEnding: boolean;
  toast: string;
  interlude?: {
    dateTitle: string;
    heading: string;
    quote: string;
  };
}

const NEXT_MAP_ORDER: RoomId[] = [
  'ch1_gac_tro',
  'ch1_pho_dem',
  'ch1_ngo_cho',
  'ch2_rap_hat',
  'ch2_pho_noi_thanh',
  'ch2_xuong_may',
  'ch2_cho_hom',
  'ch2_truong_hoc',
  'ch2_nha_hat_lon',
  'ch3_xuat_quan',
  'ch3_trang_tien',
  'ch3_bao_an_binh',
  'ch3_phu_kham_sai',
  'ch3_dem_19_8',
  'ch3_ba_dinh',
];

const ROOM_SPAWN_DEFAULTS: Record<RoomId, { chapter: 1 | 2 | 3; pos: Point; label: string }> = {
  ch1_gac_tro: { chapter: 1, pos: { x: 240, y: 280 }, label: 'Gác trọ Phố Hàng Phèn' },
  ch1_pho_dem: { chapter: 1, pos: { x: 116, y: 168 }, label: 'Phố cũ về đêm' },
  ch1_ngo_cho: { chapter: 1, pos: { x: 112, y: 164 }, label: 'Ngõ chợ phía Đông & Hiệu in kín' },
  ch2_rap_hat: { chapter: 2, pos: { x: 164, y: 480 }, label: 'Rạp hát đêm 15/8/1945' },
  ch2_pho_noi_thanh: { chapter: 2, pos: { x: 144, y: 432 }, label: 'Phố nội thành 16/8' },
  ch2_xuong_may: { chapter: 2, pos: { x: 148, y: 420 }, label: 'Xưởng máy đúc cơ khí' },
  ch2_cho_hom: { chapter: 2, pos: { x: 1840, y: 540 }, label: 'Sạp vải Chợ Hôm' },
  ch2_truong_hoc: { chapter: 2, pos: { x: 1800, y: 540 }, label: 'Sân trường học' },
  ch2_nha_hat_lon: { chapter: 2, pos: { x: 1104, y: 132 }, label: 'Quảng trường Nhà hát Lớn (17/8)' },
  ch3_xuat_quan: { chapter: 3, pos: { x: 148, y: 504 }, label: 'Nhà hát Lớn — Sáng 19/8' },
  ch3_trang_tien: { chapter: 3, pos: { x: 560, y: 164 }, label: 'Phố Tràng Tiền' },
  ch3_bao_an_binh: { chapter: 3, pos: { x: 152, y: 432 }, label: 'Trước Trại Bảo an binh' },
  ch3_phu_kham_sai: { chapter: 3, pos: { x: 148, y: 440 }, label: 'Phủ Khâm sai Bắc Bộ' },
  ch3_dem_19_8: { chapter: 3, pos: { x: 1480, y: 340 }, label: 'Đêm 19/8' },
  ch3_ba_dinh: { chapter: 3, pos: { x: 184, y: 540 }, label: 'Quảng trường Ba Đình (2/9/1945)' },
};

/**
 * Skips forward exactly one map in campaign order while automatically completing
 * all missions, required flags, items, and documents of the current map.
 */
export function skipMapState(prev: GameStateSnapshot): SkipMapResult {
  const curIdx = NEXT_MAP_ORDER.indexOf(prev.roomId);
  const nextFlags: GameProgressFlags = { ...prev.flags };
  let nextInv = [...prev.inventoryIds];
  let nextDocs = [...prev.unlockedDocs];
  let nextSecrets = [...prev.foundSecrets];
  let nextLeaflets = prev.leafletsRemaining;

  const addDocs = (...ids: string[]) => {
    nextDocs = Array.from(new Set([...nextDocs, ...ids]));
  };
  const addItems = (...ids: string[]) => {
    nextInv = Array.from(new Set([...nextInv, ...ids]));
  };

  // Complete all missions belonging to the map being skipped
  switch (prev.roomId) {
    case 'ch1_gac_tro':
      nextFlags.talkedChiHanhCh1 = true;
      nextFlags.tookLeafletsCh1 = true;
      nextLeaflets = Math.max(nextLeaflets, 6);
      addItems('item_leaflets');
      addDocs('doc_03', 'doc_04');
      break;
    case 'ch1_pho_dem':
      nextFlags.talkedChiHanhCh1 = true;
      nextFlags.tookLeafletsCh1 = true;
      nextFlags.postedWalls = Array.from(
        new Set([
          ...nextFlags.postedWalls,
          'wall_banyan',
          'wall_clock',
          'wall_dept',
          'wall_board',
          'wall_temple',
        ])
      );
      nextFlags.passedWatcherCh1 = true;
      nextFlags.passedCheckpointCh1 = true;
      nextLeaflets = Math.max(nextLeaflets, 1);
      addItems('item_leaflets');
      addDocs('doc_05', 'doc_06', 'doc_07');
      break;
    case 'ch1_ngo_cho':
      nextFlags.talkedChiHanhCh1 = true;
      nextFlags.tookLeafletsCh1 = true;
      nextFlags.postedWalls = Array.from(
        new Set([
          ...nextFlags.postedWalls,
          'wall_banyan',
          'wall_clock',
          'wall_dept',
          'wall_board',
          'wall_temple',
        ])
      );
      nextFlags.passedWatcherCh1 = true;
      nextFlags.passedCheckpointCh1 = true;
      nextFlags.printerUnlockedCh1 = true;
      addDocs('doc_01', 'doc_02', 'doc_03', 'doc_04', 'doc_05', 'doc_06', 'doc_07', 'doc_08');
      break;
    case 'ch2_rap_hat':
      nextFlags.heardSpeakerCh2 = true;
      nextFlags.briefedCh2 = true;
      addDocs('doc_09', 'doc_10');
      break;
    case 'ch2_pho_noi_thanh':
      nextFlags.heardSpeakerCh2 = true;
      nextFlags.briefedCh2 = true;
      nextFlags.persuadedFactory = true;
      nextFlags.persuadedMarket = true;
      nextFlags.persuadedSchool = true;
      addItems('item_student_badge');
      addDocs('doc_11', 'doc_12', 'doc_13', 'doc_14');
      break;
    case 'ch2_xuong_may':
      nextFlags.briefedCh2 = true;
      nextFlags.persuadedFactory = true;
      addDocs('doc_11', 'doc_12');
      break;
    case 'ch2_cho_hom':
      nextFlags.briefedCh2 = true;
      nextFlags.persuadedMarket = true;
      addDocs('doc_13');
      break;
    case 'ch2_truong_hoc':
      nextFlags.briefedCh2 = true;
      nextFlags.persuadedFactory = true;
      nextFlags.persuadedMarket = true;
      nextFlags.persuadedSchool = true;
      addItems('item_student_badge');
      addDocs('doc_14');
      break;
    case 'ch2_nha_hat_lon':
      nextFlags.heardSpeakerCh2 = true;
      nextFlags.briefedCh2 = true;
      nextFlags.persuadedFactory = true;
      nextFlags.persuadedMarket = true;
      nextFlags.persuadedSchool = true;
      nextFlags.heartbeatDoneCh2 = true;
      addItems('item_student_badge');
      addDocs('doc_15', 'doc_16');
      break;
    case 'ch3_xuat_quan':
      nextFlags.joinedColumnCh3 = true;
      nextFlags.tookFlagCh3 = true;
      addItems('item_flag');
      addDocs('doc_17', 'doc_18');
      break;
    case 'ch3_trang_tien':
      nextFlags.joinedColumnCh3 = true;
      nextFlags.tookFlagCh3 = true;
      nextFlags.checkedChildCh3 = true;
      addItems('item_flag');
      addDocs('doc_19');
      break;
    case 'ch3_bao_an_binh':
      nextFlags.joinedColumnCh3 = true;
      nextFlags.tookFlagCh3 = true;
      nextFlags.passedBarracksCh3 = true;
      addItems('item_flag');
      addDocs('doc_20');
      break;
    case 'ch3_phu_kham_sai':
      nextFlags.joinedColumnCh3 = true;
      nextFlags.tookFlagCh3 = true;
      nextFlags.passedBarracksCh3 = true;
      nextFlags.raisedFlagPalaceCh3 = true;
      addItems('item_flag');
      addDocs('doc_21');
      break;
    case 'ch3_dem_19_8':
      nextFlags.nightTransitionSeenCh3 = true;
      addDocs('doc_22');
      nextSecrets = Array.from(new Set([...nextSecrets, 'sec_3_8']));
      break;
    case 'ch3_ba_dinh':
      addDocs('doc_22', 'doc_23');
      nextSecrets = Array.from(new Set([...nextSecrets, 'sec_3_8']));
      return {
        toEnding: true,
        toast: 'Đã hoàn thành hành trình tại Quảng trường Ba Đình (2/9/1945)!',
        nextState: {
          ...prev,
          leafletsRemaining: nextLeaflets,
          inventoryIds: nextInv,
          unlockedDocs: nextDocs,
          foundSecrets: nextSecrets,
          flags: nextFlags,
          caughtCount: 0,
          visitedRooms: Array.from(new Set([...(prev.visitedRooms || [prev.roomId]), 'ch3_ba_dinh'])),
          lastSaveLabel: 'Quảng trường Ba Đình (2/9/1945)',
          updatedAt: Date.now(),
        },
      };
  }

  const targetId: RoomId =
    curIdx >= 0 && curIdx < NEXT_MAP_ORDER.length - 1
      ? NEXT_MAP_ORDER[curIdx + 1]
      : 'ch3_ba_dinh';
  const meta = ROOM_SPAWN_DEFAULTS[targetId];

  const interlude =
    prev.roomId === 'ch1_ngo_cho' && targetId === 'ch2_rap_hat'
      ? {
          dateTitle: 'Đêm 15/8/1945',
          heading: 'Tin Nhật đầu hàng bay về Hà Nội',
          quote: 'Những tờ truyền đơn giấy bản từ Phố cũ đã gieo mầm cho thời cơ ngàn năm có một.',
        }
      : prev.roomId === 'ch2_nha_hat_lon' && targetId === 'ch3_xuat_quan'
      ? {
          dateTitle: 'Sáng 19/8/1945',
          heading: 'Cờ đỏ ngập trời ngày Tổng khởi nghĩa',
          quote: 'Từ ánh đèn dầu leo lét, cả Hà Nội bước ra dưới nắng thu vàng rực.',
        }
      : prev.roomId === 'ch3_dem_19_8' && targetId === 'ch3_ba_dinh'
      ? {
          dateTitle: 'Sáng 2/9/1945',
          heading: 'Năm mươi vạn đồng bào hướng về Ba Đình',
          quote: 'Từ căn gác xép Hàng Phèn tối om, bước chân mình đã đi tới nắng thu Ba Đình.',
        }
      : undefined;

  return {
    toEnding: false,
    toast: `Đã hoàn thành nhiệm vụ và chuyển sang ${meta.label}.`,
    interlude,
    nextState: {
      ...prev,
      chapter: meta.chapter,
      roomId: targetId,
      playerPos: { ...meta.pos },
      leafletsRemaining: nextLeaflets,
      caughtCount: 0,
      inventoryIds: nextInv,
      unlockedDocs: nextDocs,
      foundSecrets: nextSecrets,
      flags: nextFlags,
      visitedRooms: Array.from(new Set([...(prev.visitedRooms || [prev.roomId]), prev.roomId, targetId])),
      lastSaveLabel: meta.label,
      updatedAt: Date.now(),
    },
  };
}

