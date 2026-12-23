export type Gender = 'nam' | 'nu';

export type ChapterId = 1 | 2 | 3;

export type RoomId =
  | 'ch1_gac_tro'
  | 'ch1_pho_dem'
  | 'ch1_ngo_cho'
  | 'ch2_rap_hat'
  | 'ch2_pho_noi_thanh'
  | 'ch2_xuong_may'
  | 'ch2_cho_hom'
  | 'ch2_truong_hoc'
  | 'ch2_nha_hat_lon'
  | 'ch3_xuat_quan'
  | 'ch3_trang_tien'
  | 'ch3_bao_an_binh'
  | 'ch3_phu_kham_sai'
  | 'ch3_dem_19_8'
  | 'ch3_ba_dinh';

export type GameScreenState =
  | 'title'
  | 'prologue'
  | 'playing'
  | 'paused'
  | 'gameover'
  | 'ending';

export type TextSpeed = 'cham' | 'vua' | 'nhanh' | 'ngay';

export interface SettingsState {
  textSpeed: TextSpeed;
  sfxEnabled: boolean;
  sfxVolume: number;
  bgmEnabled: boolean;
  bgmVolume: number;
  whisperEnabled: boolean;
  whisperVolume: number;
  nightGamma: number; // 0.55 to 1.15 controls fog-of-war darkness radius & depth
  touchControlsEnabled: boolean;
  joystickSize: number; // 0.8 to 1.3
  joystickOpacity: number; // 0.35 to 0.9
  leftHanded: boolean;
}

export type PortraitId =
  | 'minh'
  | 'chi_hanh'
  | 'ba_tu'
  | 'nguoi_doi'
  | 'cau_be_bao'
  | 'ke_dom_ngo'
  | 'linh_gac'
  | 'bac_tho_in'
  | 'dien_gia'
  | 'bac_tho_ca'
  | 'ba_ba'
  | 'hoc_sinh'
  | 'can_bo'
  | 'em_be'
  | 'linh_nhat'
  | 'narrator';

export type PortraitMood = 'neutral' | 'tense' | 'stern' | 'tears' | 'hopeful' | 'hostile';

export type WallSurfaceType = 'brick' | 'moss' | 'plaster';

export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface GuardPatrol {
  id: string;
  label: string;
  kind: 'nhat' | 'bao_an' | 'mat_tham';
  waypoints: Point[];
  speed: number;
  fovAngle: number; // radians
  fovRange: number;
  pauseAtWaypoint?: number;
}

export interface PosterWallSpot {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  surface: WallSurfaceType;
  pasteDurationMs: number;
  docId?: string;
}

export type NpcEmotion = 'calm' | 'fear' | 'determined';

export type MoveStance = 'sneak' | 'walk' | 'sprint';

export interface InteractableProp {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  label: string;
  kind:
    | 'save'
    | 'crate'
    | 'secret'
    | 'doc'
    | 'flavor'
    | 'npc'
    | 'door'
    | 'flag_stack'
    | 'flagpole'
    | 'ba_dinh_spot'
    | 'distract'
    | 'secret_door';
  distractRadius?: number;
  secretCipher?: boolean;
  encounterId?: string;
  secretId?: string;
  docId?: string;
  targetRoom?: RoomId;
  spawnX?: number;
  spawnY?: number;
  doorRole?: 'forward' | 'back';
  requiresFlag?: string;
  lockedMessage?: string;
  genderOnly?: Gender;
  emotion?: NpcEmotion;
  autoCallFlag?: keyof GameProgressFlags;
  autoCallRadius?: number;
  autoCallAxis?: 'x>' | 'x<' | 'y>' | 'y<';
  autoCallThreshold?: number;
  autoCallMessage?: string;
}

export interface ShadowZone {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: 'shadow' | 'chum' | 'alley';
}

export interface FloorHazard {
  id: string;
  x: number;
  y: number;
  r: number;
  kind: 'puddle' | 'gravel' | 'corpse';
  label: string;
}

export interface SceneryPropDef {
  id: string;
  x: number;
  y: number;
  w: number;
  h: number;
  kind:
    | 'house'
    | 'tree'
    | 'lamp'
    | 'pole'
    | 'stall'
    | 'rickshaw'
    | 'banner'
    | 'crowd_cluster'
    | 'poor'
    | 'crates'
    | 'river'
    | 'forest'
    | 'chalk_clue';
  label?: string;
  lit?: boolean;
}

export interface AmbientNpcDef {
  id: string;
  label?: string;
  role: 'civilian' | 'worker' | 'vendor' | 'student' | 'crowd' | 'poor';
  waypoints: Point[];
  speed: number;
  color: string;
  hasRedFlag?: boolean;
  pauseAtWaypoint?: number;
  emotion?: NpcEmotion;
  freeRoam?: boolean;
}

export interface RoomDef {
  id: RoomId;
  chapter: ChapterId;
  title: string;
  dateLabel: string;
  subtitle: string;
  width: number;
  height: number;
  isNight: boolean;
  lightingMode: 'lantern' | 'tunnel' | 'dusk' | 'day' | 'sunlit';
  defaultSpawn: Point;
  walls: Rect[];
  shadows: ShadowZone[];
  hazards: FloorHazard[];
  posterSpots: PosterWallSpot[];
  guards: GuardPatrol[];
  ambushZones?: Rect[];
  scenery?: SceneryPropDef[];
  ambientNpcs?: AmbientNpcDef[];
  props: InteractableProp[];
  ambientLines: string[];
  decorHint:
    | 'gac_tro'
    | 'pho_dem'
    | 'ngo_cho'
    | 'rap_hat'
    | 'pho_ngay'
    | 'xuong_may'
    | 'cho_hom'
    | 'truong_hoc'
    | 'nha_hat_lon'
    | 'xuat_quan'
    | 'trang_tien'
    | 'bao_an_binh'
    | 'phu_kham_sai'
    | 'dem_19_8'
    | 'ba_dinh';
}

export interface ArchiveDoc {
  id: string;
  chapter: ChapterId;
  title: string;
  date: string;
  source: string;
  excerpt: string;
  context: string;
}

export interface SecretItem {
  id: string;
  chapter: ChapterId;
  title: string;
  location: string;
  description: string;
}

export interface InventoryItem {
  id: string;
  name: string;
  sketchType: 'leaflets' | 'paste' | 'newspaper' | 'id_card' | 'taro' | 'armband' | 'matches' | 'flag' | 'satchel';
  memoryNote: string;
  count?: number;
}

export interface ObjectiveEntry {
  id: string;
  label: string;
  completed: boolean;
  progressText?: string;
  mandatory?: boolean;
}

export interface GameProgressFlags {
  talkedChiHanhCh1: boolean;
  tookLeafletsCh1: boolean;
  postedWalls: string[];
  sharedTaroCh1: boolean;
  talkedBaTuCh1: boolean;
  talkedNewsboyCh1: boolean;
  passedWatcherCh1: boolean;
  passedCheckpointCh1: boolean;
  printerUnlockedCh1: boolean;
  heardSpeakerCh2: boolean;
  briefedCh2: boolean;
  persuadedFactory: boolean;
  persuadedMarket: boolean;
  persuadedSchool: boolean;
  heartbeatDoneCh2: boolean;
  joinedColumnCh3: boolean;
  tookFlagCh3: boolean;
  helpedChildCh3: boolean;
  checkedChildCh3: boolean;
  passedBarracksCh3: boolean;
  raisedFlagPalaceCh3: boolean;
  nightTransitionSeenCh3: boolean;
  talkedBaDinhReunions: string[];
  sideQuest_SabotageInProgress?: boolean;
  sideQuest_SabotageDone?: boolean;
  sideQuest_CourierRescued?: boolean;
  sideQuest_FoodDonated?: boolean;
  sideQuest_CipherSolved?: boolean;
}

export interface GameStateSnapshot {
  playerName: string;
  gender: Gender;
  chapter: ChapterId;
  roomId: RoomId;
  visitedRooms: RoomId[];
  playerPos: Point;
  leafletsRemaining: number;
  caughtCount: number; // số lượt thoát đã dùng (0..3)
  totalDefeats: number;
  unlockedDocs: string[];
  foundSecrets: string[];
  inventoryIds: string[];
  flags: GameProgressFlags;
  npcMoodOverrides?: Record<string, NpcEmotion>;
  freeRoamMode?: boolean;
  /** Các số báo đã đọc (theo địa điểm) */
  readNews?: RoomId[];
  /** Nhiệm vụ ẩn đã tìm thấy */
  foundSideQuests?: string[];
  lastSaveLabel: string;
  updatedAt: number;
}

export interface SaveSlotRecord {
  slot: 1 | 2 | 3;
  data: GameStateSnapshot | null;
}

export interface EncounterChoice {
  id: string;
  label: string;
  command: 'QUAN_SAT' | 'HANH_DONG' | 'TU_LIEU' | 'NHUN_NHUONG';
  /** Chỉ hiện với giới tính này */
  gender?: Gender;
  requiresDoc?: string;
  requiresSecret?: string;
  requiresItem?: string;
  lockedHint?: string;
  trustDelta?: number;
  nextStepId?: string;
  failReason?: {
    title: string;
    detail: string;
    historicalNote: string;
    hint: string;
  };
  unlockDocs?: string[];
  unlockSecrets?: string[];
  grantItems?: string[];
  consumeItem?: string;
  setFlags?: Partial<GameProgressFlags>;
  setNpcMood?: Record<string, NpcEmotion>;
  triggersNoiseAlert?: string;
  resultLines?: string[];
  resultMood?: PortraitMood;
  completeEncounter?: boolean;
}

export interface EncounterStep {
  id: string;
  speaker: string;
  portrait: PortraitId;
  mood: PortraitMood;
  flavorText: string;
  lines: string[];
  choices: EncounterChoice[];
}

export interface EncounterDef {
  id: string;
  title: string;
  subtitle: string;
  isPersuasion?: boolean;
  requiredTrust?: number;
  trustSuccessFlag?: keyof GameProgressFlags;
  trustSuccessLines?: string[];
  trustFailLines?: string[];
  specialMode?: 'knock_code' | 'heartbeat_flag' | 'hoist_flag';
  initialStepId: string;
  steps: Record<string, EncounterStep>;
}

export interface ChapterHistorySlide {
  /** Real archival photo at imagePath; absent = text frame only */
  photo?: ArchivePhoto;
  imagePath: string;
  caption: string;
  yearLabel: string;
  detailParagraphs: string[];
}

export interface ArchivePhoto {
  caption: string;
  credit: string;
  pageUrl: string;
}

export interface ChapterHistoryEntry {
  chapter: ChapterId;
  periodLabel: string;
  title: string;
  subtitle: string;
  timeline: { date: string; event: string }[];
  slides: ChapterHistorySlide[];
  summaryQuote: string;
}

