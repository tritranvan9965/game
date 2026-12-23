import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { ActivePromptTarget, CanvasStage } from './components/CanvasStage';
import { ChapterHistoryModal } from './components/ChapterHistoryModal';
import { CinematicSequence, CinematicSequenceId } from './components/CinematicSequence';
import { EncounterBox } from './components/EncounterBox';
import { HudOverlay } from './components/HudOverlay';
import { RotatePrompt, PORTRAIT_TOUCH, enterLandscape } from './components/RotatePrompt';
import {
  ArchiveModal,
  CreditsModal,
  EndingOverlay,
  GameOverModal,
  InventoryModal,
  PauseModal,
  PrologueOverlay,
  SaveLoadModal,
  SettingsModal,
} from './components/Modals';
import { RouteMapModal } from './components/RouteMapModal';
import { NewspaperModal } from './components/NewspaperModal';
import { NEWS_ISSUES } from './data/news';
import { TitleScreen } from './components/TitleScreen';
import { getChapterHistory } from './data/chapterHistory';
import { ROOMS } from './data/chapters';
import { AccountModal } from './components/AccountModal';
import {
  ApiError,
  Progress,
  Session,
  loadSession,
  login,
  logout,
  mergeArchive,
  mergeSaves,
  register,
  storeSession,
  syncProgress,
} from './cloud/account';
import { ENCOUNTERS } from './data/encounters';
import {
  createNewGameState,
  DEFAULT_SETTINGS,
  getActiveObjectives,
  getRoomAmbienceProfile,
  MAX_ESCAPES,
  resolveDetection,
  skipMapState,
} from './engine/stealth';
import {
  ChapterId,
  EncounterChoice,
  GameScreenState,
  GameStateSnapshot,
  Gender,
  MoveStance,
  NpcEmotion,
  Point,
  RoomId,
  SaveSlotRecord,
  SettingsState,
} from './types/game';

/** Điện thoại, máy tính bảng: màn hình chạm là con trỏ chính. */
const isTouchDevice = () => window.matchMedia('(pointer: coarse)').matches;

const SKIP_MAP_ACCOUNT = 'hungtnk';
const STORAGE_SETTINGS_KEY = 'nldt_settings_v1';
const STORAGE_SAVES_KEY = 'nldt_saves_v1';
const STORAGE_ARCHIVE_KEY = 'nldt_archive_v1';

interface DefeatReason {
  title: string;
  detail: string;
  historicalNote: string;
  hint: string;
  restartFromBeginning?: boolean;
}

function loadSettings(): SettingsState {
  try {
    const raw = localStorage.getItem(STORAGE_SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS, touchControlsEnabled: isTouchDevice() };
    const merged = { ...DEFAULT_SETTINGS, ...JSON.parse(raw), touchControlsEnabled: isTouchDevice() };
    const safeGamma =
      typeof merged.nightGamma === 'number' && Number.isFinite(merged.nightGamma)
        ? Math.min(1.25, Math.max(0.55, merged.nightGamma))
        : DEFAULT_SETTINGS.nightGamma;
    return { ...merged, nightGamma: safeGamma };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function loadSaveSlots(): SaveSlotRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_SAVES_KEY);
    if (!raw) {
      return [
        { slot: 1, data: null },
        { slot: 2, data: null },
        { slot: 3, data: null },
      ];
    }
    const parsed = JSON.parse(raw) as SaveSlotRecord[];
    return [1, 2, 3].map((slot) => ({
      slot: slot as 1 | 2 | 3,
      data: parsed.find((r) => r.slot === slot)?.data ?? null,
    }));
  } catch {
    return [
      { slot: 1, data: null },
      { slot: 2, data: null },
      { slot: 3, data: null },
    ];
  }
}

function loadGlobalArchive(): { docs: string[]; secrets: string[]; totalDefeats: number } {
  try {
    const raw = localStorage.getItem(STORAGE_ARCHIVE_KEY);
    if (!raw) return { docs: ['doc_01', 'doc_02'], secrets: [], totalDefeats: 0 };
    const parsed = JSON.parse(raw);
    return {
      docs: Array.isArray(parsed.docs) ? parsed.docs : ['doc_01', 'doc_02'],
      secrets: Array.isArray(parsed.secrets) ? parsed.secrets : [],
      totalDefeats: typeof parsed.totalDefeats === 'number' ? parsed.totalDefeats : 0,
    };
  } catch {
    return { docs: ['doc_01', 'doc_02'], secrets: [], totalDefeats: 0 };
  }
}

export default function App() {
  const isAutostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const [settings, setSettings] = useState<SettingsState>(() => loadSettings());
  const [saveSlots, setSaveSlots] = useState<SaveSlotRecord[]>(() => loadSaveSlots());
  const [globalArchive, setGlobalArchive] = useState(() => loadGlobalArchive());

  const [draftName, setDraftName] = useState('Minh');
  const [draftGender, setDraftGender] = useState<Gender>('nam');

  const [screenState, setScreenState] = useState<GameScreenState>(
    isAutostart ? 'playing' : 'title'
  );
  const [gameState, setGameState] = useState<GameStateSnapshot>(() =>
    createNewGameState('Minh', 'nam')
  );
  const [checkpointState, setCheckpointState] = useState<GameStateSnapshot>(() =>
    createNewGameState('Minh', 'nam')
  );
  const [teleportNonce, setTeleportNonce] = useState(0);
  const [noiseAlertNonce, setNoiseAlertNonce] = useState(0);
  const [routeTransition, setRouteTransition] = useState<{
    fromRoomId: RoomId;
    toRoomId: RoomId;
    dateTitle?: string;
    heading?: string;
    quote?: string;
  } | null>(null);

  const [activeEncounterId, setActiveEncounterId] = useState<string | null>(null);
  const [nearbyTarget, setNearbyTarget] = useState<ActivePromptTarget | null>(null);
  const [ambientToast, setAmbientToast] = useState<string | null>(null);
  const [defeatReason, setDefeatReason] = useState<DefeatReason | null>(null);

  const [detectionProgress, setDetectionProgress] = useState(0);
  const [noiseLevel, setNoiseLevel] = useState(0);
  const [activeCinematic, setActiveCinematic] = useState<CinematicSequenceId | null>(null);
  const [activeHistory, setActiveHistory] = useState<{
    chapter: ChapterId;
    nextAction: 'continue_play' | 'to_ending';
    pendingTransition?: {
      fromRoomId: RoomId;
      toRoomId: RoomId;
      dateTitle?: string;
      heading?: string;
      quote?: string;
    };
  } | null>(null);
  const [moveStance, setMoveStance] = useState<MoveStance>('walk');
  const [joystickVec, setJoystickVec] = useState<Point>({ x: 0, y: 0 });

  const [pastingState, setPastingState] = useState<{
    label: string;
    progress: number;
  } | null>(null);

  const [activeModal, setActiveModal] = useState<
    'none' | 'archive' | 'settings' | 'inventory' | 'save' | 'load' | 'credits' | 'route_map' | 'account'
  >('none');

  const [introPhase, setIntroPhase] = useState<
    'none' | 'zooming_window' | 'blackout' | 'brighten_zoom_character'
  >('none');
  const [sceneFadeKey, setSceneFadeKey] = useState(0);
  const [sceneFadeVisible, setSceneFadeVisible] = useState(false);

  // ===== Tài khoản: đồng bộ tiến trình với Cloudflare =====
  const [session, setSession] = useState(() => loadSession());
  // Nút Qua map dành cho tài khoản trình diễn (máy chủ đã kiểm mật khẩu khi đăng nhập)
  const canSkipMap = session?.username === SKIP_MAP_ACCOUNT;
  const [syncStatus, setSyncStatus] = useState('');
  const progressRef = useRef({ saves: saveSlots, archive: globalArchive });
  progressRef.current = { saves: saveSlots, archive: globalArchive };

  const applyProgress = useCallback((remote: Progress) => {
    const saves = mergeSaves(progressRef.current.saves, remote.saves);
    const archive = mergeArchive(progressRef.current.archive, remote.archive);
    progressRef.current = { saves, archive };
    setSaveSlots(saves);
    setGlobalArchive(archive);
    try {
      localStorage.setItem(STORAGE_SAVES_KEY, JSON.stringify(saves));
      localStorage.setItem(STORAGE_ARCHIVE_KEY, JSON.stringify(archive));
    } catch {
      // ignore
    }
  }, []);

  const pushProgress = useCallback(
    async (who: Session) => {
      try {
        applyProgress(await syncProgress(who, progressRef.current));
        setSyncStatus('Tiến trình đã được lưu vào tài khoản.');
      } catch (e) {
        if (e instanceof ApiError && e.code === 'expired') {
          storeSession(null);
          setSession(null);
        }
        setSyncStatus(e instanceof Error ? e.message : String(e));
        throw e;
      }
    },
    [applyProgress]
  );

  // Gửi lên máy chủ sau mỗi thay đổi (chờ 1,5 giây để gom lại)
  useEffect(() => {
    if (!session) return;
    const timer = window.setTimeout(() => void pushProgress(session).catch(() => {}), 1500);
    return () => window.clearTimeout(timer);
  }, [session, saveSlots, globalArchive, pushProgress]);

  const handleAccountSubmit = async (mode: 'login' | 'register', username: string, password: string) => {
    const who = await (mode === 'login' ? login : register)(username, password);
    storeSession(who);
    setSession(who);
    await pushProgress(who).catch(() => {});
  };

  const handleLogout = async () => {
    if (!session) return;
    // Lưu lần cuối trước; lỗi mạng thì dừng lại để không mất tiến trình
    await pushProgress(session);
    await logout(session).catch(() => {});
    storeSession(null);
    setSession(null);
    try {
      localStorage.removeItem(STORAGE_SAVES_KEY);
      localStorage.removeItem(STORAGE_ARCHIVE_KEY);
    } catch {
      // ignore
    }
    setSaveSlots(loadSaveSlots());
    setGlobalArchive(loadGlobalArchive());
    setGameState(createNewGameState('Minh', 'nam'));
    setCheckpointState(createNewGameState('Minh', 'nam'));
  };

  const livePlayerPosRef = useRef<Point>({ ...gameState.playerPos });
  const minimapCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const pasteTimerRef = useRef<number | null>(null);
  const introTimersRef = useRef<number[]>([]);
  const sceneFadeTimerRef = useRef<number | null>(null);

  const triggerSceneFade = useCallback(() => {
    if (sceneFadeTimerRef.current !== null) {
      window.clearTimeout(sceneFadeTimerRef.current);
    }
    setSceneFadeKey((k) => k + 1);
    setSceneFadeVisible(true);
    sceneFadeTimerRef.current = window.setTimeout(() => {
      setSceneFadeVisible(false);
      sceneFadeTimerRef.current = null;
    }, 620);
  }, []);

  const currentRoom = ROOMS[gameState.roomId];
  const objectives = useMemo(() => getActiveObjectives(gameState), [gameState]);

  // Sync body[data-state] for accessibility & testing contract
  useEffect(() => {
    const mapped =
      screenState === 'title'
        ? 'title'
        : screenState === 'paused'
        ? 'paused'
        : screenState === 'gameover' || screenState === 'ending'
        ? 'gameover'
        : 'playing';
    document.body.dataset.state = mapped;
  }, [screenState]);

  // Phone turned upright mid-game: pause so guards cannot catch the player behind the rotate prompt
  useEffect(() => {
    const mq = window.matchMedia(PORTRAIT_TOUCH);
    const pauseIfUpright = () => {
      if (mq.matches) setScreenState((prev) => (prev === 'playing' ? 'paused' : prev));
    };
    pauseIfUpright();
    mq.addEventListener('change', pauseIfUpright);
    return () => mq.removeEventListener('change', pauseIfUpright);
  }, [screenState]);

  // Sync settings to sound engine & localStorage
  useEffect(() => {
    soundEngine.updateSettings(settings);
    try {
      localStorage.setItem(STORAGE_SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // ignore storage errors
    }
  }, [settings]);

  // Merge newly discovered docs/secrets into persistent global archive
  useEffect(() => {
    setGlobalArchive((prev) => {
      const nextDocs = Array.from(new Set([...prev.docs, ...gameState.unlockedDocs]));
      const nextSecrets = Array.from(new Set([...prev.secrets, ...gameState.foundSecrets]));
      if (nextDocs.length === prev.docs.length && nextSecrets.length === prev.secrets.length) {
        return prev;
      }
      const updated = { ...prev, docs: nextDocs, secrets: nextSecrets };
      try {
        localStorage.setItem(STORAGE_ARCHIVE_KEY, JSON.stringify(updated));
      } catch {
        // ignore
      }
      return updated;
    });
  }, [gameState.unlockedDocs, gameState.foundSecrets]);

  const prevModalRef = useRef<typeof activeModal>('none');
  useEffect(() => {
    if (prevModalRef.current === 'none' && activeModal !== 'none') {
      soundEngine.playModalToggle(true);
    } else if (prevModalRef.current !== 'none' && activeModal === 'none') {
      soundEngine.playModalToggle(false);
    }
    prevModalRef.current = activeModal;
  }, [activeModal]);

  // Manage BGM mood and 16-mode environmental ambience per screen / room
  useEffect(() => {
    if (screenState === 'title') {
      soundEngine.stopBgm();
      soundEngine.setAmbienceMode('menu_crickets');
    } else if (screenState === 'playing') {
      const mode =
        gameState.chapter === 1 ? 'night' : gameState.chapter === 2 ? 'tense' : 'anthem';
      soundEngine.startAmbientBgm(mode);
      soundEngine.setAmbienceMode(getRoomAmbienceProfile(gameState.roomId));
    } else if (screenState === 'paused' || screenState === 'gameover') {
      soundEngine.stopBgm();
      soundEngine.setAmbienceMode('quiet');
    }
  }, [screenState, gameState.chapter, gameState.roomId]);

  const showToast = useCallback((msg: string, duration = 5000) => {
    setAmbientToast(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setAmbientToast(null);
    }, duration);
  }, []);

  const autoSaveToSlot1 = useCallback((snapshot: GameStateSnapshot) => {
    const rm = ROOMS[snapshot.roomId];
    const cleanSnap: GameStateSnapshot = {
      ...snapshot,
      caughtCount: Math.min(MAX_ESCAPES, Math.max(0, snapshot.caughtCount ?? 0)),
      lastSaveLabel: `${rm.title} (${rm.dateLabel})`,
      updatedAt: Date.now(),
    };
    setSaveSlots((prevSlots) => {
      const nextSlots = prevSlots.map((r) => (r.slot === 1 ? { slot: 1 as const, data: cleanSnap } : r));
      try {
        localStorage.setItem(STORAGE_SAVES_KEY, JSON.stringify(nextSlots));
      } catch {
        // ignore
      }
      return nextSlots;
    });
  }, []);

  // Báo hằng ngày: tự mở khi tới một mốc mới, bấm B hoặc nút Báo để đọc lại
  const [newsRequested, setNewsRequested] = useState(false);
  const readNews = gameState.readNews ?? [];
  const newsReady =
    screenState === 'playing' && introPhase === 'none' && !activeEncounterId && activeModal === 'none' &&
    !routeTransition && !activeCinematic && !activeHistory;
  const freshNews = NEWS_ISSUES.some((n) => n.room === gameState.roomId && !readNews.includes(n.room));
  const newsOpen = newsReady && (freshNews || newsRequested);
  const visited = [...(gameState.visitedRooms ?? []), gameState.roomId];
  const lastIssue = NEWS_ISSUES.reduce((last, n, i) => (visited.includes(n.room) ? i : last), 0);
  const closeNews = useCallback(() => {
    setNewsRequested(false);
    setGameState((prev) =>
      prev.readNews?.includes(prev.roomId) ? prev : { ...prev, readNews: [...(prev.readNews ?? []), prev.roomId] }
    );
  }, []);

  useEffect(() => {
    if (!newsReady) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'KeyB' && !e.repeat) setNewsRequested(true);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [newsReady]);

  // Mở một nhiệm vụ ẩn là đã nhận, thanh góc trái sẽ theo dõi
  useEffect(() => {
    if (!activeEncounterId?.startsWith('enc_sq_')) return;
    setGameState((prev) =>
      prev.foundSideQuests?.includes(activeEncounterId)
        ? prev
        : { ...prev, foundSideQuests: [...(prev.foundSideQuests ?? []), activeEncounterId] }
    );
  }, [activeEncounterId]);

  // Global keyboard shortcuts (C, I, Esc, P)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (screenState !== 'playing' && screenState !== 'paused') return;

      if (e.code === 'Escape' || (e.code === 'KeyP' && !activeEncounterId)) {
        e.preventDefault();
        if (routeTransition) {
          setRouteTransition(null);
          return;
        }
        if (activeModal !== 'none') {
          setActiveModal('none');
          return;
        }
        if (activeEncounterId) {
          setActiveEncounterId(null);
          return;
        }
        setScreenState((prev) => (prev === 'playing' ? 'paused' : 'playing'));
      } else if (e.code === 'KeyC' && screenState === 'playing' && !activeEncounterId && !routeTransition) {
        e.preventDefault();
        setActiveModal((m) => (m === 'archive' ? 'none' : 'archive'));
      } else if (e.code === 'KeyI' && screenState === 'playing' && !activeEncounterId && !routeTransition) {
        e.preventDefault();
        setActiveModal((m) => (m === 'inventory' ? 'none' : 'inventory'));
      } else if (e.code === 'KeyM' && screenState === 'playing' && !activeEncounterId && !routeTransition) {
        e.preventDefault();
        setActiveModal((m) => (m === 'route_map' ? 'none' : 'route_map'));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [screenState, activeEncounterId, activeModal, routeTransition]);

  useEffect(() => {
    return () => {
      introTimersRef.current.forEach((id) => window.clearTimeout(id));
      introTimersRef.current = [];
      if (sceneFadeTimerRef.current !== null) {
        window.clearTimeout(sceneFadeTimerRef.current);
      }
    };
  }, []);

  const handleStartNewGame = useCallback(() => {
    if (introPhase !== 'none') return;
    introTimersRef.current.forEach((id) => window.clearTimeout(id));
    introTimersRef.current = [];

    const fresh = createNewGameState(draftName, draftGender);
    setGameState(fresh);
    setCheckpointState(fresh);
    setTeleportNonce((n) => n + 1);
    setActiveEncounterId(null);
    setActiveModal('none');
    if (isTouchDevice()) void enterLandscape();
    setDefeatReason(null);

    if (isAutostart) {
      setScreenState('playing');
      setIntroPhase('none');
      return;
    }

    // 2.0s zoom into attic window -> 1.5s pure blackout -> 1.4s brighten & zoom into player
    soundEngine.unlock();
    soundEngine.playDoorOpen();
    setIntroPhase('zooming_window');

    const t1 = window.setTimeout(() => {
      setIntroPhase('blackout');
    }, 2000);
    const t2 = window.setTimeout(() => {
      setScreenState('playing');
      setIntroPhase('brighten_zoom_character');
    }, 3500);
    const t3 = window.setTimeout(() => {
      setIntroPhase('none');
      showToast('Cuối tháng 7/1945 · Gác trọ Phố Hàng Phèn — Gặp Chị Hạnh để nhận truyền đơn.', 4500);
    }, 4900);
    introTimersRef.current = [t1, t2, t3];
  }, [draftName, draftGender, introPhase, isAutostart, showToast]);

  const handleTriggerDefeat = useCallback((reason: DefeatReason) => {
    setActiveEncounterId(null);
    setDefeatReason(reason);
    setGameState((prev) => ({
      ...prev,
      totalDefeats: prev.totalDefeats + 1,
    }));
    setCheckpointState((prev) => ({
      ...prev,
      totalDefeats: prev.totalDefeats + 1,
    }));
    setGlobalArchive((prev) => {
      const updated = { ...prev, totalDefeats: (prev.totalDefeats || 0) + 1 };
      try {
        localStorage.setItem(STORAGE_ARCHIVE_KEY, JSON.stringify(updated));
      } catch {
        // ignore
      }
      return updated;
    });
    setScreenState('gameover');
  }, []);

  const handleRetryCheckpoint = useCallback(() => {
    if (defeatReason?.restartFromBeginning) {
      const fresh = createNewGameState(gameState.playerName, gameState.gender);
      setGameState(fresh);
      setCheckpointState(fresh);
      setTeleportNonce((n) => n + 1);
      setDefeatReason(null);
      setActiveEncounterId(null);
      setScreenState('playing');
      showToast('Đã bắt đầu lại từ Gác trọ Hàng Phèn.');
      return;
    }
    setGameState({
      ...checkpointState,
      caughtCount: 0,
      updatedAt: Date.now(),
    });
    setTeleportNonce((n) => n + 1);
    setDefeatReason(null);
    setActiveEncounterId(null);
    setScreenState('playing');
    showToast('Đã quay lại điểm lưu gần nhất.');
  }, [checkpointState, defeatReason, gameState.gender, gameState.playerName, showToast]);

  const handleSkipMap = useCallback(() => {
    if (pasteTimerRef.current) {
      window.clearInterval(pasteTimerRef.current);
      pasteTimerRef.current = null;
    }
    setPastingState(null);
    setActiveEncounterId(null);
    setActiveModal('none');

    const prevRoomId = gameState.roomId;
    const { nextState, toEnding, toast, interlude } = skipMapState(gameState);
    setGameState(nextState);
    setCheckpointState(nextState);
    autoSaveToSlot1(nextState);
    setTeleportNonce((n) => n + 1);
    soundEngine.playStampSuccess();

    if (toEnding) {
      setRouteTransition(null);
      setActiveHistory({ chapter: 3, nextAction: 'to_ending' });
    } else {
      setScreenState('playing');
      const nextCh = nextState.chapter;
      const trans = {
        fromRoomId: prevRoomId,
        toRoomId: nextState.roomId,
        ...(interlude || {}),
      };
      if (nextCh > gameState.chapter) {
        setActiveHistory({
          chapter: gameState.chapter,
          nextAction: 'continue_play',
          pendingTransition: trans,
        });
      } else {
        setRouteTransition(trans);
      }
    }
    showToast(toast, 4500);
  }, [gameState, showToast, autoSaveToSlot1]);

  const handleGuardCaught = useCallback(
    (guardLabel: string) => {
      const { caught, escapesUsed } = resolveDetection(gameState.caughtCount);
      if (caught) {
        handleTriggerDefeat({
          title: 'Hết lượt thoát — bị lính tuần bắt giữ',
          detail: `Ánh đèn pin của ${guardLabel} đã khóa chặt bóng dáng bạn. Bạn đã dùng hết 3 lượt thoát, cơ sở phải tạm rút để bảo toàn lực lượng.`,
          historicalNote:
            'Hoạt động bí mật đêm tháng 7/1945 đòi hỏi sự kiên nhẫn tuyệt đối: đứng bất động trong bóng tối khi đèn pin quét qua.',
          hint: 'Hãy nấp vào các vùng tối hoặc sau chum nước rồi đứng yên khi lính tuần quét đèn qua.',
        });
        return;
      }

      // Send back to room safe spawn with warning
      const safeSpawn = ROOMS[gameState.roomId].defaultSpawn;
      setGameState((prev) => ({
        ...prev,
        caughtCount: escapesUsed,
        playerPos: { ...safeSpawn },
      }));
      setTeleportNonce((n) => n + 1);
      showToast(
        `Thoát khỏi ${guardLabel}! Còn ${MAX_ESCAPES - escapesUsed}/${MAX_ESCAPES} lượt thoát. Giữ Ctrl để rón rén, đứng yên trong bóng tối để nấp.`,
        4200
      );
    },
    [gameState.caughtCount, gameState.roomId, handleTriggerDefeat, showToast]
  );

  const handleAutoCallGuard = useCallback(
    (encounterId: string, message: string) => {
      showToast(message, 4200);
      setActiveEncounterId(encounterId);
    },
    [showToast]
  );

  const checkFlagUnlocked = (req: string | undefined, st: GameStateSnapshot): boolean => {
    if (!req) return true;
    const f = st.flags;
    switch (req) {
      case 'tookLeafletsCh1':
        return f.tookLeafletsCh1;
      case 'passedCheckpointCh1':
        return f.passedCheckpointCh1;
      case 'printerUnlockedCh1':
        return f.printerUnlockedCh1;
      case 'briefedCh2':
        return f.briefedCh2;
      case 'allCh2Persuaded':
        return f.persuadedFactory && f.persuadedMarket && f.persuadedSchool;
      case 'heartbeatDoneCh2':
        return f.heartbeatDoneCh2;
      case 'tookFlagCh3':
        return f.tookFlagCh3;
      case 'passedBarracksCh3':
        return f.passedBarracksCh3;
      case 'raisedFlagPalaceCh3':
        return f.raisedFlagPalaceCh3;
      case 'sideQuest_CipherSolved':
        return Boolean(f.sideQuest_CipherSolved);
      case 'sideQuest_SabotageDone':
        return Boolean(f.sideQuest_SabotageDone);
      default:
        return true;
    }
  };

  const handleInteract = useCallback(
    (target: ActivePromptTarget) => {
      if (pastingState) return;

      if (target.type === 'poster' && target.poster) {
        const spot = target.poster;
        if (gameState.leafletsRemaining <= 0) {
          soundEngine.playLockedDoor();
          showToast('Bạn đã hết truyền đơn! Có thể tìm thêm ở Hòm giấy trong Ngõ chợ phía Đông.');
          return;
        }
        // Start pasting animation timer & attract nearest guard with paste sound
        soundEngine.playPaperRustle();
        setNoiseAlertNonce((n) => n + 1);
        const surfaceNote =
          spot.surface === 'moss'
            ? 'Tường rêu trơn ướt — đang miết kỹ...'
            : spot.surface === 'plaster'
            ? 'Vách vôi rộp — đang dán thật nhẹ tay...'
            : `Đang dán truyền đơn tại ${spot.label}...`;
        setPastingState({ label: surfaceNote, progress: 0 });
        showToast('Tiếng miết giấy vang nhẹ — lính tuần gần nhất đang chú ý!', 2600);
        const start = performance.now();
        let brushTick = 0;
        if (pasteTimerRef.current) window.clearInterval(pasteTimerRef.current);
        pasteTimerRef.current = window.setInterval(() => {
          const pct = Math.min(1, (performance.now() - start) / spot.pasteDurationMs);
          brushTick += 1;
          if (pct < 1 && brushTick % 5 === 1) {
            soundEngine.playPasteBrush();
          }
          setPastingState({ label: surfaceNote, progress: pct });
          if (pct >= 1) {
            if (pasteTimerRef.current) window.clearInterval(pasteTimerRef.current);
            pasteTimerRef.current = null;
            setPastingState(null);
            soundEngine.playStampSuccess();
            setNoiseAlertNonce((n) => n + 1);

            setGameState((prev) => {
              const nextWalls = prev.flags.postedWalls.includes(spot.id)
                ? prev.flags.postedWalls
                : [...prev.flags.postedWalls, spot.id];
              const nextDocs =
                spot.docId && !prev.unlockedDocs.includes(spot.docId)
                  ? [...prev.unlockedDocs, spot.docId]
                  : prev.unlockedDocs;
              const nextRemaining = Math.max(0, prev.leafletsRemaining - 1);
              if (nextWalls.length >= 5) {
                showToast('✓ Hoàn thành dán 5/5 truyền đơn! Hãy tới Ngõ chợ phía Đông báo cáo Bác thợ in.');
              } else {
                showToast(`Đã dán tại ${spot.label} (${nextWalls.length}/5 chỗ).`);
              }
              return {
                ...prev,
                leafletsRemaining: nextRemaining,
                unlockedDocs: nextDocs,
                flags: {
                  ...prev.flags,
                  postedWalls: nextWalls,
                },
              };
            });
          }
        }, 45);
        return;
      }

      if (target.type === 'prop' && target.prop) {
        const prop = target.prop;
        if (prop.kind === 'door' && prop.targetRoom) {
          if (!checkFlagUnlocked(prop.requiresFlag, gameState)) {
            soundEngine.playLockedDoor();
            showToast(prop.lockedMessage || 'Lối này hiện đang khóa.');
            return;
          }

          soundEngine.playDoorOpen();
          const nextRoom = ROOMS[prop.targetRoom];
          const spawnPos = {
            x: prop.spawnX ?? nextRoom.defaultSpawn.x,
            y: prop.spawnY ?? nextRoom.defaultSpawn.y,
          };

          setGameState((prev) => {
            const extraDocs =
              nextRoom.id === 'ch3_ba_dinh'
                ? Array.from(new Set([...prev.unlockedDocs, 'doc_21', 'doc_22']))
                : prev.unlockedDocs;
            const extraSecrets =
              nextRoom.id === 'ch3_ba_dinh'
                ? Array.from(new Set([...prev.foundSecrets, 'sec_3_8']))
                : prev.foundSecrets;
            const updated: GameStateSnapshot = {
              ...prev,
              chapter: nextRoom.chapter,
              roomId: nextRoom.id,
              caughtCount: !nextRoom.isNight || nextRoom.guards.length === 0 || prev.freeRoamMode ? 0 : prev.caughtCount,
              visitedRooms: Array.from(
                new Set([...(prev.visitedRooms || [prev.roomId]), prev.roomId, nextRoom.id])
              ),
              playerPos: spawnPos,
              unlockedDocs: extraDocs,
              foundSecrets: extraSecrets,
              lastSaveLabel: `${nextRoom.title} (${nextRoom.dateLabel})`,
              updatedAt: Date.now(),
            };
            // Save automatic checkpoint & silent slot 1 save on entering new area
            setCheckpointState(updated);
            autoSaveToSlot1(updated);
            return updated;
          });

          if (gameState.roomId === 'ch1_ngo_cho' && nextRoom.id === 'ch2_rap_hat') {
            setActiveHistory({
              chapter: 1,
              nextAction: 'continue_play',
              pendingTransition: {
                fromRoomId: gameState.roomId,
                toRoomId: nextRoom.id,
                dateTitle: 'Đêm 15/8/1945',
                heading: 'Tin Nhật đầu hàng bay về Hà Nội',
                quote: 'Những tờ truyền đơn giấy bản từ Phố cũ đã gieo mầm cho thời cơ ngàn năm có một.',
              },
            });
          } else if (gameState.roomId === 'ch2_nha_hat_lon' && nextRoom.id === 'ch3_xuat_quan') {
            setActiveHistory({
              chapter: 2,
              nextAction: 'continue_play',
              pendingTransition: {
                fromRoomId: gameState.roomId,
                toRoomId: nextRoom.id,
                dateTitle: 'Sáng 19/8/1945',
                heading: 'Cờ đỏ ngập trời ngày Tổng khởi nghĩa',
                quote: 'Sau cuộc meeting đổi chủ chiều 17/8, cả Hà Nội bước vào bình minh mới.',
              },
            });
          } else if (gameState.roomId === 'ch3_dem_19_8' && nextRoom.id === 'ch3_ba_dinh') {
            setRouteTransition({
              fromRoomId: gameState.roomId,
              toRoomId: nextRoom.id,
              dateTitle: 'Sáng 2/9/1945',
              heading: 'Năm mươi vạn đồng bào hướng về Ba Đình',
              quote: 'Từ căn gác xép Hàng Phèn tối om, bước chân mình đã đi tới nắng thu Ba Đình.',
            });
          } else {
            setRouteTransition({
              fromRoomId: gameState.roomId,
              toRoomId: nextRoom.id,
            });
          }

          triggerSceneFade();
          if (nextRoom.id === 'ch3_ba_dinh') {
            showToast('Sáng 2/9/1945 — Năm mươi vạn đồng bào hội tụ tại Quảng trường Ba Đình!', 4500);
          } else {
            showToast(`${nextRoom.title} · ${nextRoom.dateLabel}`);
          }
          return;
        }

        if (prop.kind === 'secret_door' && !checkFlagUnlocked(prop.requiresFlag, gameState)) {
          soundEngine.playLockedDoor();
          showToast(prop.lockedMessage || 'Cánh cửa bí mật hiện đang khóa.');
          return;
        }

        if (prop.encounterId && ENCOUNTERS[prop.encounterId]) {
          // Auto-checkpoint right before risky Ch1 street encounters or Ch3 barracks
          if (
            prop.encounterId === 'enc_ch1_watcher' ||
            prop.encounterId === 'enc_ch1_checkpoint' ||
            prop.encounterId === 'enc_ch3_barracks' ||
            prop.encounterId === 'enc_ch2_heartbeat'
          ) {
            setCheckpointState({
              ...gameState,
              playerPos: { ...gameState.playerPos },
              updatedAt: Date.now(),
            });
          }
          soundEngine.playPaperRustle();
          setActiveEncounterId(prop.encounterId);
        }
      }
    },
    [gameState, pastingState, showToast, autoSaveToSlot1]
  );

  const handleChoiceResolved = useCallback(
    (choice: EncounterChoice, nextTrust: number) => {
      if (choice.failReason) {
        soundEngine.playAlertCaught();
        handleTriggerDefeat(choice.failReason);
        return;
      }

      setGameState((prev) => {
        let nextDocs = prev.unlockedDocs;
        if (choice.unlockDocs) {
          nextDocs = Array.from(new Set([...nextDocs, ...choice.unlockDocs]));
        }

        let nextSecrets = prev.foundSecrets;
        if (choice.unlockSecrets) {
          nextSecrets = Array.from(new Set([...nextSecrets, ...choice.unlockSecrets]));
        }

        let nextInv = prev.inventoryIds;
        if (choice.grantItems) {
          nextInv = Array.from(new Set([...nextInv, ...choice.grantItems]));
        }
        if (choice.consumeItem) {
          nextInv = nextInv.filter((id) => id !== choice.consumeItem);
        }

        let nextLeaflets = prev.leafletsRemaining;
        if (choice.id === 'take_pack') {
          nextLeaflets = 6;
        } else if (choice.id === 'extra_take') {
          nextLeaflets = Math.max(nextLeaflets, 5);
        } else if (choice.id === 'sq_sabotage_act') {
          nextLeaflets += 1;
        } else if (choice.id === 'sq_food_share') {
          nextLeaflets += 2;
        }

        const nextFlags = {
          ...prev.flags,
          ...(choice.setFlags || {}),
        };

        // Track Ba Đình reunions automatically when concluding reunion encounters
        const reunionEncounters = ['enc_bd_bacthoca', 'enc_bd_baba', 'enc_bd_student', 'enc_bd_beggar', 'enc_bd_child'];
        if (activeEncounterId && reunionEncounters.includes(activeEncounterId) && choice.completeEncounter) {
          nextFlags.talkedBaDinhReunions = Array.from(
            new Set([...nextFlags.talkedBaDinhReunions, activeEncounterId])
          );
        }

        // Special verification when reporting to Bác thợ in (Ch1)
        if (choice.id === 'report_done') {
          if (prev.flags.postedWalls.length >= 5) {
            nextFlags.printerUnlockedCh1 = true;
            nextDocs = Array.from(new Set([...nextDocs, 'doc_08']));
            soundEngine.playStampSuccess();
          }
        }

        // Dynamic NPC emotional state updates
        const nextMoods: Record<string, NpcEmotion> = { ...(prev.npcMoodOverrides || {}) };
        if (choice.setNpcMood) {
          Object.assign(nextMoods, choice.setNpcMood);
        }
        if (activeEncounterId) {
          if (choice.resultMood === 'hopeful') {
            nextMoods[activeEncounterId] = 'determined';
          } else if (choice.resultMood === 'tears' || choice.resultMood === 'hostile' || choice.resultMood === 'tense') {
            nextMoods[activeEncounterId] = 'fear';
          } else if (typeof choice.trustDelta === 'number') {
            if (choice.trustDelta >= 2) nextMoods[activeEncounterId] = 'determined';
            else if (choice.trustDelta > 0) nextMoods[activeEncounterId] = 'calm';
            else if (choice.trustDelta < 0) nextMoods[activeEncounterId] = 'fear';
          }
        }

        // Persuasion evaluation for Chapter 2 hubs
        const activeEnc = activeEncounterId ? ENCOUNTERS[activeEncounterId] : null;
        if (activeEnc?.isPersuasion && choice.completeEncounter && activeEnc.trustSuccessFlag) {
          if (nextTrust >= (activeEnc.requiredTrust ?? 5)) {
            (nextFlags as Record<string, unknown>)[activeEnc.trustSuccessFlag] = true;
            if (activeEncounterId) nextMoods[activeEncounterId] = 'determined';
          } else if (activeEncounterId) {
            nextMoods[activeEncounterId] = 'fear';
          }
        }

        // Notify clear mission-driven passage unlocks
        if (!prev.flags.tookLeafletsCh1 && nextFlags.tookLeafletsCh1) {
          soundEngine.playStampSuccess();
          showToast('✓ Đã lấy xấp truyền đơn! Lối xuống Phố cũ phía Nam đã mở.', 4200);
        } else if (!prev.flags.passedCheckpointCh1 && nextFlags.passedCheckpointCh1) {
          soundEngine.playStampSuccess();
          showToast('✓ Đã qua chốt gác! Lối sang Ngõ chợ phía Đông đã thông.', 4200);
        } else if (!prev.flags.briefedCh2 && nextFlags.briefedCh2) {
          soundEngine.playStampSuccess();
          showToast('✓ Đã nhận chỉ thị! Lối sang Phố nội thành 16/8 đã mở.', 4200);
        } else if (
          !(prev.flags.persuadedFactory && prev.flags.persuadedMarket && prev.flags.persuadedSchool) &&
          nextFlags.persuadedFactory &&
          nextFlags.persuadedMarket &&
          nextFlags.persuadedSchool
        ) {
          soundEngine.playStampSuccess();
          showToast('✓ Đã vận động đủ 3 giới! Cửa tiến tới Quảng trường Nhà hát Lớn đã mở.', 4800);
        } else if (!prev.flags.tookFlagCh3 && nextFlags.tookFlagCh3) {
          soundEngine.playStampSuccess();
          showToast('✓ Đã nhận cờ Tổ quốc! Cửa xuất quân tiến về Phố Tràng Tiền đã mở.', 4200);
        } else if (!prev.flags.passedBarracksCh3 && nextFlags.passedBarracksCh3) {
          soundEngine.playStampSuccess();
          showToast('✓ Đoàn biểu tình đã vượt qua Trại Bảo an binh! Lối tới Phủ Khâm sai đã mở.', 4600);
        }

        if (choice.grantItems && choice.grantItems.length > 0) {
          soundEngine.playItemPickup();
        } else if (choice.id === 'take_pack' || choice.id === 'extra_take' || (choice.unlockSecrets && choice.unlockSecrets.length > 0)) {
          soundEngine.playItemPickup();
        }

        const updated: GameStateSnapshot = {
          ...prev,
          leafletsRemaining: nextLeaflets,
          unlockedDocs: nextDocs,
          foundSecrets: nextSecrets,
          inventoryIds: nextInv,
          flags: nextFlags,
          npcMoodOverrides: nextMoods,
          updatedAt: Date.now(),
        };

        if (choice.id === 'save_confirm' || choice.id === 'save_ch2' || choice.id === 'save_nhl_ok' || choice.id === 'save_tt_ok') {
          updated.lastSaveLabel = `${ROOMS[prev.roomId].title}`;
          setCheckpointState(updated);
          soundEngine.playSaveChime();
        }

        return updated;
      });

      // Áp dụng kết quả trước rồi mới báo động, để phần thưởng không bị mất
      if (choice.triggersNoiseAlert) {
        soundEngine.playAlertCaught();
        setNoiseAlertNonce((n) => n + 1);
        setActiveEncounterId(null);
        showToast(choice.triggersNoiseAlert, 4800);
      }
    },
    [activeEncounterId, handleTriggerDefeat, showToast]
  );

  const handleCloseEncounter = useCallback(() => {
    const closingId = activeEncounterId;
    setActiveEncounterId(null);
    if (closingId === 'enc_ch3_barracks' && gameState.flags.passedBarracksCh3 && !gameState.freeRoamMode) {
      setActiveCinematic('tanks_retreat');
    }
    if (closingId === 'enc_bd_finale') {
      soundEngine.playStampSuccess();
      setActiveCinematic('declaration_2_9');
    }
    // Report accepted: go straight on to the chapter 1 recap and chapter 2
    if (
      closingId === 'enc_ch1_printer' &&
      gameState.flags.printerUnlockedCh1 &&
      gameState.roomId === 'ch1_ngo_cho' &&
      !gameState.freeRoamMode
    ) {
      const exit = ROOMS.ch1_ngo_cho.props.find((p) => p.id === 'ngo_exit_ch2');
      if (exit) handleInteract({ type: 'prop', id: exit.id, label: exit.label, prop: exit });
    }
  }, [activeEncounterId, gameState, handleInteract]);

  const handleSpecialSuccess = useCallback(
    (mode: 'knock_code' | 'heartbeat_flag' | 'hoist_flag') => {
      if (mode === 'heartbeat_flag') {
        setGameState((prev) => ({
          ...prev,
          unlockedDocs: Array.from(new Set([...prev.unlockedDocs, 'doc_15', 'doc_16'])),
          foundSecrets: Array.from(
            new Set([...prev.foundSecrets, 'sec_2_14', 'sec_2_15', 'sec_2_16'])
          ),
          flags: {
            ...prev.flags,
            heartbeatDoneCh2: true,
          },
          updatedAt: Date.now(),
        }));
        setActiveEncounterId(null);
        setActiveCinematic('rally_17_8');
      } else if (mode === 'hoist_flag') {
        setGameState((prev) => ({
          ...prev,
          unlockedDocs: Array.from(new Set([...prev.unlockedDocs, 'doc_21'])),
          foundSecrets: Array.from(new Set([...prev.foundSecrets, 'sec_3_7', 'sec_3_8'])),
          flags: {
            ...prev.flags,
            raisedFlagPalaceCh3: true,
          },
          updatedAt: Date.now(),
        }));
        setActiveEncounterId(null);
        setActiveCinematic('hoist_palace');
      }
    },
    []
  );

  const handleSaveToSlot = (slot: 1 | 2 | 3) => {
    const snapshot: GameStateSnapshot = {
      ...gameState,
      lastSaveLabel: `${ROOMS[gameState.roomId].title} (${ROOMS[gameState.roomId].dateLabel})`,
      updatedAt: Date.now(),
    };
    const nextSlots = saveSlots.map((r) => (r.slot === slot ? { slot, data: snapshot } : r));
    setSaveSlots(nextSlots);
    setCheckpointState(snapshot);
    try {
      localStorage.setItem(STORAGE_SAVES_KEY, JSON.stringify(nextSlots));
    } catch {
      // ignore
    }
    soundEngine.playSaveChime();
    setActiveModal('none');
    showToast(`Đã lưu vào Ô ${slot}.`);
  };

  const handleLoadFromSlot = (slot: 1 | 2 | 3) => {
    const found = saveSlots.find((r) => r.slot === slot)?.data;
    if (!found) return;
    const normalized: GameStateSnapshot = {
      ...found,
      caughtCount: Math.min(MAX_ESCAPES, Math.max(0, found.caughtCount ?? 0)),
      visitedRooms: found.visitedRooms?.length ? found.visitedRooms : [found.roomId],
    };
    setGameState(normalized);
    setCheckpointState(normalized);
    setTeleportNonce((n) => n + 1);
    setActiveEncounterId(null);
    setActiveModal('none');
    setScreenState('playing');
    soundEngine.playPaperRustle();
    showToast(`Đã mở lại hành trình từ Ô ${slot}.`);
  };

  const handleEnterFreeRoam = useCallback(() => {
    const allRooms = Object.keys(ROOMS) as RoomId[];
    const spawn = ROOMS.ch3_ba_dinh.defaultSpawn;
    const nextState: GameStateSnapshot = {
      ...gameState,
      chapter: 3,
      roomId: 'ch3_ba_dinh',
      caughtCount: 0,
      freeRoamMode: true,
      visitedRooms: allRooms,
      playerPos: { ...spawn },
      lastSaveLabel: 'Dạo Phố Tự Do — Hà Nội 1945',
      updatedAt: Date.now(),
    };
    setGameState(nextState);
    setCheckpointState(nextState);
    setTeleportNonce((n) => n + 1);
    setActiveEncounterId(null);
    setScreenState('playing');
    setActiveModal('route_map');
    showToast('Chế độ Dạo Phố Tự Do: Lính tuần không bắt giữ. Chọn bất kỳ địa điểm nào trên Lộ trình [M] để khám phá!');
  }, [gameState, showToast]);

  const handleJumpFreeRoamRoom = useCallback(
    (targetId: RoomId) => {
      const target = ROOMS[targetId];
      if (!target) return;
      const nextState: GameStateSnapshot = {
        ...gameState,
        chapter: target.chapter,
        roomId: target.id,
        caughtCount: 0,
        freeRoamMode: true,
        playerPos: { ...target.defaultSpawn },
        visitedRooms: Array.from(new Set([...(gameState.visitedRooms || []), target.id])),
        lastSaveLabel: `${target.title} (${target.dateLabel})`,
        updatedAt: Date.now(),
      };
      setGameState(nextState);
      setCheckpointState(nextState);
      setTeleportNonce((n) => n + 1);
      setActiveEncounterId(null);
      setActiveModal('none');
      setScreenState('playing');
      soundEngine.playDoorOpen();
      showToast(`Dạo Phố Tự Do: ${target.title} (${target.dateLabel})`);
    },
    [gameState, showToast]
  );

  const hasAnySave = saveSlots.some((s) => s.data !== null);
  const activeEncounter = activeEncounterId ? ENCOUNTERS[activeEncounterId] : null;

  return (
    <main className="relative w-screen h-screen overflow-hidden bg-[#0B0A09] select-none">
      {/* Persistent 60fps Canvas2D Stage */}
      <CanvasStage
        screenState={screenState}
        room={currentRoom}
        gameState={gameState}
        settings={settings}
        encounterOpen={
          Boolean(activeEncounter) ||
          activeModal !== 'none' ||
          Boolean(routeTransition) ||
          Boolean(activeCinematic) ||
          Boolean(activeHistory) ||
          newsOpen
        }
        dialogueOpen={screenState === 'playing' && Boolean(activeEncounter)}
        joystickVec={joystickVec}
        teleportNonce={teleportNonce}
        noiseAlertNonce={noiseAlertNonce}
        introPhase={introPhase}
        livePosRef={livePlayerPosRef}
        minimapCanvasRef={minimapCanvasRef}
        onPlayerPosCommit={(pos) => setGameState((prev) => ({ ...prev, playerPos: pos }))}
        onNearbyChange={setNearbyTarget}
        onInteract={handleInteract}
        onGuardCaught={handleGuardCaught}
        onAutoCallGuard={handleAutoCallGuard}
        onAmbientHint={(msg) => showToast(msg)}
        onDetectionChange={setDetectionProgress}
        onNoiseChange={setNoiseLevel}
        onStanceChange={setMoveStance}
      />

      {/* Crisp matching scene fade overlay on room transitions (auto-unmounts after 620ms) */}
      {sceneFadeVisible && screenState === 'playing' && introPhase === 'none' && (
        <div
          key={sceneFadeKey}
          aria-hidden="true"
          className="fixed inset-0 z-10 bg-black pointer-events-none animate-scene-fade"
        />
      )}

      {/* Atmospheric date caption during intentional 1.5s blackout transition */}
      {introPhase === 'blackout' && (
        <div
          aria-live="polite"
          className="fixed inset-0 z-30 flex flex-col items-center justify-center bg-black pointer-events-none px-6 text-center animate-fade-in"
        >
          <span className="text-xs font-mono-tabular uppercase tracking-[0.28em] text-[#D49B42] mb-2">
            Đêm cuối tháng 7 · 1945
          </span>
          <span className="font-display text-2xl sm:text-3xl font-bold text-[#EAE2D0] tracking-wide">
            Gác trọ Phố Hàng Phèn
          </span>
        </div>
      )}

      {/* Title Screen */}
      {screenState === 'title' && (
        <TitleScreen
          playerName={draftName}
          gender={draftGender}
          hasAnySave={hasAnySave}
          unlockedDocsCount={globalArchive.docs.length}
          foundSecretsCount={globalArchive.secrets.length}
          totalDefeats={globalArchive.totalDefeats}
          gameState={gameState}
          isTouchControls={settings.touchControlsEnabled}
          introPhase={introPhase}
          disabledHotkeys={activeModal !== 'none'}
          onNameChange={setDraftName}
          onGenderChange={setDraftGender}
          onNewGame={handleStartNewGame}
          onOpenContinue={() => {
            if (isTouchDevice()) void enterLandscape();
            setActiveModal('load');
          }}
          onOpenArchive={() => setActiveModal('archive')}
          onOpenSettings={() => setActiveModal('settings')}
          onOpenCredits={() => setActiveModal('credits')}
          accountName={session?.username ?? null}
          onOpenAccount={() => setActiveModal('account')}
          onLeaveStreet={() => showToast('Đêm Hà Nội vẫn còn chờ bước chân bạn quay lại.')}
        />
      )}

      {activeModal === 'account' && (
        <AccountModal
          username={session?.username ?? null}
          status={syncStatus}
          onSubmit={handleAccountSubmit}
          onLogout={handleLogout}
          onClose={() => setActiveModal('none')}
        />
      )}

      {/* Prologue (9/3/1945 & Controls) */}
      {screenState === 'prologue' && (
        <PrologueOverlay
          playerName={gameState.playerName}
          onContinue={() => {
            soundEngine.playPaperRustle();
            setScreenState('playing');
          }}
        />
      )}

      {/* Global Toast */}
      {ambientToast && !activeEncounter && (
        <div className="fixed max-sm:top-36 sm:bottom-20 left-1/2 -translate-x-1/2 z-50 bg-[#0B0A09]/95 border border-[#D49B42]/70 px-4 py-2 text-xs sm:text-sm text-[#EAE2D0] text-center max-w-[calc(100vw-24px)] sm:max-w-md shadow-lg pointer-events-none">
          {ambientToast}
        </div>
      )}

      {/* In-Game Minimal HUD */}
      {screenState === 'playing' && (
        <HudOverlay
          room={currentRoom}
          gameState={gameState}
          settings={settings}
          objectives={objectives}
          nearbyTarget={nearbyTarget}
          ambientToast={null}
          noiseLevel={noiseLevel}
          detectionProgress={detectionProgress}
          moveStance={moveStance}
          pastingLabel={pastingState?.label ?? null}
          pastingProgress={pastingState?.progress ?? 0}
          encounterOpen={Boolean(activeEncounter) || activeModal !== 'none' || Boolean(routeTransition) || Boolean(activeCinematic) || Boolean(activeHistory) || newsOpen}
          onOpenNews={() => setNewsRequested(true)}
          minimapCanvasRef={minimapCanvasRef}
          onTriggerInteract={handleInteract}
          onOpenPause={() => setScreenState('paused')}
          onSkipMap={canSkipMap ? handleSkipMap : undefined}
          onJoystickChange={setJoystickVec}
        />
      )}

      {/* Undertale-style Lower-Third Social Encounter Panel */}
      {screenState === 'playing' && activeEncounter && (
        <EncounterBox
          encounter={activeEncounter}
          gameState={gameState}
          settings={settings}
          onChoiceResolved={handleChoiceResolved}
          onClose={handleCloseEncounter}
          onSpecialSuccess={handleSpecialSuccess}
          onSpecialFail={handleTriggerDefeat}
        />
      )}

      {/* Pause Menu */}
      {screenState === 'paused' && activeModal === 'none' && (
        <PauseModal
          chapter={gameState.chapter}
          isFinalMap={gameState.roomId === 'ch3_ba_dinh'}
          gameState={gameState}
          onResume={() => setScreenState('playing')}
          onSkipMap={canSkipMap ? handleSkipMap : undefined}
          onOpenSave={() => setActiveModal('save')}
          onOpenRouteMap={() => setActiveModal('route_map')}
          onOpenArchive={() => setActiveModal('archive')}
          onOpenInventory={() => setActiveModal('inventory')}
          onOpenSettings={() => setActiveModal('settings')}
          onReturnTitle={() => {
            setActiveEncounterId(null);
            setScreenState('title');
          }}
        />
      )}

      {/* Game Over Modal */}
      {screenState === 'gameover' && defeatReason && (
        <GameOverModal
          reason={defeatReason}
          onRetry={handleRetryCheckpoint}
          onReturnTitle={() => {
            setDefeatReason(null);
            setScreenState('title');
          }}
        />
      )}

      {/* Final 2/9/1945 Ending Summary */}
      {screenState === 'ending' && (
        <EndingOverlay
          gameState={gameState}
          onPlayAgain={handleStartNewGame}
          onFreeRoam={handleEnterFreeRoam}
          onReturnTitle={() => setScreenState('title')}
        />
      )}

      {/* Modals: Archive / Settings / Inventory / Save / Load / Credits */}
      {activeModal === 'archive' && (
        <ArchiveModal
          unlockedDocs={screenState === 'title' ? globalArchive.docs : gameState.unlockedDocs}
          foundSecrets={screenState === 'title' ? globalArchive.secrets : gameState.foundSecrets}
          totalDefeats={screenState === 'title' ? globalArchive.totalDefeats : gameState.totalDefeats}
          onClose={() => setActiveModal('none')}
        />
      )}
      {activeModal === 'settings' && (
        <SettingsModal
          settings={settings}
          gameState={gameState}
          onChange={setSettings}
          onClose={() => setActiveModal('none')}
        />
      )}
      {activeModal === 'inventory' && (
        <InventoryModal gameState={gameState} onClose={() => setActiveModal('none')} />
      )}
      {activeModal === 'save' && (
        <SaveLoadModal
          mode="save"
          slots={saveSlots}
          onSelectSlot={handleSaveToSlot}
          onClose={() => setActiveModal('none')}
        />
      )}
      {activeModal === 'load' && (
        <SaveLoadModal
          mode="load"
          slots={saveSlots}
          onSelectSlot={handleLoadFromSlot}
          onClose={() => setActiveModal('none')}
        />
      )}
      {activeModal === 'credits' && <CreditsModal onClose={() => setActiveModal('none')} />}
      {activeModal === 'route_map' && (
        <RouteMapModal
          mode="view"
          fromRoomId={gameState.roomId}
          toRoomId={gameState.roomId}
          gameState={gameState}
          onSelectRoom={gameState.freeRoamMode ? handleJumpFreeRoamRoom : undefined}
          onClose={() => setActiveModal('none')}
        />
      )}

      {/* Animated Route Map Diagram on Every Room / Chapter Transition */}
      {routeTransition && (
        <RouteMapModal
          mode="transition"
          fromRoomId={routeTransition.fromRoomId}
          toRoomId={routeTransition.toRoomId}
          gameState={gameState}
          dateTitle={routeTransition.dateTitle}
          heading={routeTransition.heading}
          quote={routeTransition.quote}
          onClose={() => setRouteTransition(null)}
        />
      )}
      {/* Animated Multi-Frame Cinematic Cutscene Overlay */}
      {activeCinematic && (
        <CinematicSequence
          sequenceId={activeCinematic}
          onComplete={() => {
            const finished = activeCinematic;
            setActiveCinematic(null);
            if (finished === 'rally_17_8') {
              showToast(
                'Cờ đỏ sao vàng rợp quảng trường Nhà hát Lớn! Hãy rời quảng trường chuẩn bị cho sáng 19/8.',
                5000
              );
            } else if (finished === 'hoist_palace') {
              showToast(
                'Gió thu lật tung lá cờ đỏ sao vàng trên nóc Phủ Khâm sai! Cửa tiến tới Quảng trường Ba Đình đã mở.',
                5000
              );
            } else if (finished === 'declaration_2_9') {
              setActiveHistory({ chapter: 3, nextAction: 'to_ending' });
            }
          }}
        />
      )}

      {/* End-of-Chapter Illustrated Historical Narrative Modal */}
      {activeHistory && (
        <ChapterHistoryModal
          entry={getChapterHistory(activeHistory.chapter)}
          continueLabel={
            activeHistory.nextAction === 'to_ending'
              ? 'Xem tổng kết hành trình →'
              : `Bước sang Chương ${activeHistory.chapter + 1} →`
          }
          onContinue={() => {
            const pending = activeHistory.pendingTransition;
            const action = activeHistory.nextAction;
            setActiveHistory(null);
            if (action === 'to_ending') {
              setScreenState('ending');
            } else if (pending) {
              setRouteTransition(pending);
            }
          }}
        />
      )}
      {newsOpen && <NewspaperModal issues={NEWS_ISSUES.slice(0, lastIssue + 1)} onClose={closeNews} />}
      <RotatePrompt />
    </main>
  );
}
