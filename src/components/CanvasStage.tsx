import { ENCOUNTERS } from '../data/encounters';
import { burst, drawFigure, drawStarFlag, drawTank, gait, Particle, stepParticles, TANK_RETREAT_DISTANCE, TANK_RETREAT_SECONDS } from '../engine/figures';
import { drawSprite, spriteForGuard, spriteForProp } from '../engine/sprites';
import { drawCharacter, drawObject, fillTile, getTexture } from '../engine/texturePack';
import React, { useEffect, useRef } from 'react';
import {
  alertNearestGuard,
  AmbientNpcRuntime,
  computeFlashlightPolygon,
  computeFogRadius,
  computeMinimapSightRadius,
  computeNearestWaterVolume,
  computeProximityStepVolume,
  DETECTION_GRACE_SECONDS,
  dist,
  evaluateGuardDetection,
  getActiveObjectiveTarget,
  getBlockingGuardTrigger,
  getCameraZoom,
  getChapterRumor,
  getStanceParams,
  getSurfaceStepKind,
  GuardRuntime,
  initAmbientNpcRuntimes,
  initGuardRuntimes,
  isPlayerInAmbushZone,
  isPlayerInShadow,
  moveWithWallCollision,
  NOISE_ALERT_THRESHOLD,
  RUMOR_INTERVAL_SECONDS,
  SPRINT_TURN_GUARD_RADIUS,
  SprintStaminaState,
  stepAmbientNpcs,
  stepGuardPatrol,
  stepNoiseLevel,
  stepSprintStamina,
  turnGuardsOnNearbySprint,
  ESCAPE_GRACE_SECONDS,
} from '../engine/stealth';
import {
  drawAmbientNpc,
  drawRoomScenery,
  getDoorArrow,
  getEmotionOffset,
} from '../engine/sceneryRenderer';
import {
  GameScreenState,
  GameStateSnapshot,
  InteractableProp,
  MoveStance,
  Point,
  PosterWallSpot,
  RoomDef,
  SettingsState,
} from '../types/game';
import { soundEngine } from '../audio/soundEngine';

export interface ActivePromptTarget {
  type: 'prop' | 'poster';
  id: string;
  label: string;
  prop?: InteractableProp;
  poster?: PosterWallSpot;
}

interface CanvasStageProps {
  screenState: GameScreenState;
  room: RoomDef;
  gameState: GameStateSnapshot;
  settings: SettingsState;
  encounterOpen: boolean;
  /** Đang thoại: cảnh vẫn lộ ra sau khung nên phải vẽ đủ khung hình */
  dialogueOpen: boolean;
  joystickVec: Point;
  teleportNonce: number;
  noiseAlertNonce?: number;
  livePosRef?: React.MutableRefObject<Point>;
  minimapCanvasRef?: React.RefObject<HTMLCanvasElement | null>;
  onPlayerPosCommit: (pos: Point) => void;
  onNearbyChange: (target: ActivePromptTarget | null) => void;
  onInteract: (target: ActivePromptTarget) => void;
  onGuardCaught: (guardLabel: string) => void;
  onAutoCallGuard?: (encounterId: string, message: string) => void;
  onAmbientHint: (msg: string) => void;
  onDetectionChange?: (progress01: number) => void;
  onNoiseChange?: (noiseLevel: number) => void;
  onStanceChange?: (stance: MoveStance) => void;
  introPhase?: 'none' | 'zooming_window' | 'blackout' | 'brighten_zoom_character';
}

const isTankWall = (w: { x: number; y: number }) => w.x === 1032 && w.y === 360;

/** Gốc cây chặn người đi: phần giữa tán, để vẫn lách sát mép lá được. */
const treeTrunks = (room: RoomDef) =>
  (room.scenery ?? [])
    .filter((s) => s.kind === 'tree')
    .map((s) => ({ x: s.x + s.w * 0.2, y: s.y + s.h * 0.2, w: s.w * 0.6, h: s.h * 0.6 }));

export const CanvasStage: React.FC<CanvasStageProps> = ({
  screenState,
  room,
  gameState,
  settings,
  encounterOpen,
  dialogueOpen,
  joystickVec,
  teleportNonce,
  noiseAlertNonce = 0,
  livePosRef,
  minimapCanvasRef,
  introPhase = 'none',
  onPlayerPosCommit,
  onNearbyChange,
  onInteract,
  onGuardCaught,
  onAutoCallGuard,
  onAmbientHint,
  onDetectionChange,
  onNoiseChange,
  onStanceChange,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const screenRef = useRef(screenState);
  const roomRef = useRef(room);
  const stateRef = useRef(gameState);
  const settingsRef = useRef(settings);
  const encounterOpenRef = useRef(encounterOpen);
  const joystickRef = useRef(joystickVec);

  const callbacksRef = useRef({
    onPlayerPosCommit,
    onNearbyChange,
    onInteract,
    onGuardCaught,
    onAutoCallGuard,
    onAmbientHint,
    onDetectionChange,
    onNoiseChange,
    onStanceChange,
  });
  callbacksRef.current = {
    onPlayerPosCommit,
    onNearbyChange,
    onInteract,
    onGuardCaught,
    onAutoCallGuard,
    onAmbientHint,
    onDetectionChange,
    onNoiseChange,
    onStanceChange,
  };

  screenRef.current = screenState;
  stateRef.current = gameState;
  settingsRef.current = settings;
  encounterOpenRef.current = encounterOpen;
  const dialogueOpenRef = useRef(dialogueOpen);
  dialogueOpenRef.current = dialogueOpen;
  joystickRef.current = joystickVec;

  const introPhaseRef = useRef(introPhase);
  introPhaseRef.current = introPhase;
  const introStartTimeRef = useRef(performance.now());
  const prevIntroPhaseRef = useRef(introPhase);
  if (prevIntroPhaseRef.current !== introPhase) {
    prevIntroPhaseRef.current = introPhase;
    introStartTimeRef.current = performance.now();
  }

  const escapeGraceRef = useRef<boolean>(false);
  const lastHbPushRef = useRef<number>(0);
  const spotterLabelRef = useRef<string>('Lính tuần');
  const sprintStaminaRef = useRef<SprintStaminaState>({ value: 1, exhausted: false });
  const sprintTurnCooldownRef = useRef<number>(0);
  const npcStepAccumRef = useRef<number>(0);
  const crowdMurmurAccumRef = useRef<number>(0);
  const distractCooldownRef = useRef<number>(0);

  const playerPosRef = useRef<Point>({ ...gameState.playerPos });
  const guardsRef = useRef<GuardRuntime[]>(initGuardRuntimes(room.guards));
  const ambientNpcsRef = useRef<AmbientNpcRuntime[]>(initAmbientNpcRuntimes(room.ambientNpcs));
  const keysRef = useRef<Set<string>>(new Set());
  const noiseLevelRef = useRef<number>(0);
  const lastReportedNoiseRef = useRef<number>(-1);
  const noiseAlertCooldownRef = useRef<number>(0);
  const hoveredTargetIdRef = useRef<string | null>(null);
  const lastReportedStanceRef = useRef<MoveStance>('walk');
  const autoCallCooldownRef = useRef<number>(0);
  const stepAccumRef = useRef<number>(0);
  const guardStepAccumRef = useRef<number>(0);
  const caughtCooldownRef = useRef<number>(0);
  const prevInShadowRef = useRef<boolean>(false);
  const prevShadowRoomIdRef = useRef<string>(room.id);
  const detectionTimerRef = useRef<number>(0);
  const detectionTickAccumRef = useRef<number>(0);
  const lastReportedDetRef = useRef<number>(-1);
  const hasShownDetectionTutorialRef = useRef<boolean>(false);
  const undetectedTimeRef = useRef<number>(0);
  const rumorTimerRef = useRef<number>(0);
  const rumorIndexRef = useRef<number>(0);
  const exploredRef = useRef<{ roomId: string; cols: number; rows: number; cell: number; data: Uint8Array }>({
    roomId: '',
    cols: 1,
    rows: 1,
    cell: 32,
    data: new Uint8Array(1),
  });
  const lastNearbyIdRef = useRef<string | null>(null);
  const nearbyTargetRef = useRef<ActivePromptTarget | null>(null);
  const walkPhaseRef = useRef<number>(0);
  const particlesRef = useRef<Particle[]>([]);
  const shakeRef = useRef(0);
  const flashRef = useRef(0);
  const tankRetreatRef = useRef(0);
  const progressRef = useRef<{ room: string; docs: number; posters: number; flags: number } | null>(null);
  const hazardMessageCooldownRef = useRef<number>(0);
  const noiseRippleRef = useRef<{ x: number; y: number; age: number; duration: number; maxR?: number } | null>(null);
  const playerFacingRef = useRef<Point>({ x: 0, y: 1 });
  const leanRef = useRef(0.07);
  const footPuffsRef = useRef<Array<{ x: number; y: number; age: number; maxAge: number; r: number }>>([]);
  const scarfTrailRef = useRef<Array<Point>>([
    { ...gameState.playerPos },
    { ...gameState.playerPos },
    { ...gameState.playerPos },
    { ...gameState.playerPos },
  ]);
  const dustRef = useRef(
    Array.from({ length: 56 }, () => {
      const roll = Math.random();
      return {
        x: Math.random() * 2400,
        y: Math.random() * 1600,
        s: 0.7 + Math.random() * 2.1,
        v: 4 + Math.random() * 30,
        drift: -0.9 + Math.random() * 1.5,
        sway: 6 + Math.random() * 46,
        freq: 0.35 + Math.random() * 1.7,
        spin: -2.2 + Math.random() * 4.4,
        phase: Math.random() * Math.PI * 2,
        kind: roll < 0.2 ? 'crimson' : roll < 0.45 ? 'petal' : 'ash',
      };
    })
  );

  // Sync room transitions & explicit teleports (retry/load) without snapping mid-walk
  useEffect(() => {
    roomRef.current = room;
    guardsRef.current = initGuardRuntimes(room.guards);
    ambientNpcsRef.current = initAmbientNpcRuntimes(room.ambientNpcs);
    playerPosRef.current = { ...gameState.playerPos };
    if (livePosRef) livePosRef.current = { ...playerPosRef.current };
    caughtCooldownRef.current = escapeGraceRef.current ? ESCAPE_GRACE_SECONDS : 1.1;
    escapeGraceRef.current = false;
    noiseLevelRef.current = 0;
    detectionTimerRef.current = 0;
    detectionTickAccumRef.current = 0;
    lastReportedDetRef.current = 0;
    undetectedTimeRef.current = 0;
    rumorTimerRef.current = 0;
    sprintStaminaRef.current = { value: 1, exhausted: false };
    sprintTurnCooldownRef.current = 0;
    callbacksRef.current.onDetectionChange?.(0);
    lastReportedNoiseRef.current = -1;
    callbacksRef.current.onNoiseChange?.(0);
    const cell = 32;
    const cols = Math.max(1, Math.ceil(room.width / cell));
    const rows = Math.max(1, Math.ceil(room.height / cell));
    exploredRef.current = {
      roomId: room.id,
      cols,
      rows,
      cell,
      data: new Uint8Array(cols * rows),
    };
    noiseRippleRef.current = null;
    footPuffsRef.current = [];
    scarfTrailRef.current = [
      { ...playerPosRef.current },
      { ...playerPosRef.current },
      { ...playerPosRef.current },
      { ...playerPosRef.current },
    ];
    hoveredTargetIdRef.current = null;
    lastNearbyIdRef.current = null;
    nearbyTargetRef.current = null;
    callbacksRef.current.onNearbyChange(null);
  }, [room.id, teleportNonce]);

  // Trigger real guard alert + acoustic ripple when startling civilian NPCs
  useEffect(() => {
    if (noiseAlertNonce <= 0) return;
    const pos = playerPosRef.current;
    noiseRippleRef.current = { x: pos.x, y: pos.y, age: 0, duration: 1.4 };
    guardsRef.current = alertNearestGuard(guardsRef.current, pos, 540);
  }, [noiseAlertNonce]);

  const triggerDistractProp = (prop: InteractableProp) => {
    if (distractCooldownRef.current > 0) {
      callbacksRef.current.onAmbientHint('Đợi một chút trước khi gõ lại vật gây tiếng động.');
      return;
    }
    distractCooldownRef.current = 2.2;
    const center = { x: prop.x + prop.w / 2, y: prop.y + prop.h / 2 };
    soundEngine.playDistractClatter();
    noiseRippleRef.current = {
      x: center.x,
      y: center.y,
      age: 0,
      duration: 1.5,
      maxR: Math.min(280, (prop.distractRadius ?? 420) * 0.62),
    };
    guardsRef.current = alertNearestGuard(guardsRef.current, center, prop.distractRadius ?? 440);
    callbacksRef.current.onAmbientHint(`Keng! Tiếng động từ "${prop.label}" đã đánh lạc hướng lính tuần!`);
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      soundEngine.unlock();
      const code = e.code;
      if ((e.ctrlKey || keysRef.current.has('ControlLeft') || keysRef.current.has('ControlRight')) && ['KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(code)) {
        e.preventDefault();
      }
      keysRef.current.add(code);

      if (screenRef.current === 'playing' && !encounterOpenRef.current) {
        if (code === 'KeyE' || code === 'Enter') {
          if (nearbyTargetRef.current) {
            e.preventDefault();
            if (nearbyTargetRef.current.prop?.kind === 'distract') {
              triggerDistractProp(nearbyTargetRef.current.prop);
            } else {
              callbacksRef.current.onPlayerPosCommit({ ...playerPosRef.current });
              callbacksRef.current.onInteract(nearbyTargetRef.current);
            }
          }
        }
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      keysRef.current.delete(e.code);
    };

    const handlePointerUnlock = () => {
      soundEngine.unlock();
    };

    const clearKeys = () => {
      keysRef.current.clear();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('pointerdown', handlePointerUnlock, { passive: true });
    window.addEventListener('blur', clearKeys);
    document.addEventListener('visibilitychange', clearKeys);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('pointerdown', handlePointerUnlock);
      window.removeEventListener('blur', clearKeys);
      document.removeEventListener('visibilitychange', clearKeys);
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let lastTime = performance.now();
    let lastStaticDraw = 0;

    const handleResize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(window.innerWidth * dpr);
      canvas.height = Math.floor(window.innerHeight * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      lastStaticDraw = 0;
    };

    handleResize();
    window.addEventListener('resize', handleResize);

    const drawTitleDiorama = (w: number, h: number, timeSec: number) => {
      ctx.fillStyle = '#0B0A09';
      ctx.fillRect(0, 0, w, h);

      if (introPhaseRef.current === 'blackout') {
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, w, h);
        return;
      }

      const winW = Math.min(440, w * 0.44);
      const winH = Math.min(480, h * 0.66);
      const winX = w * 0.72 - winW / 2;
      const winY = h * 0.5 - winH / 2;

      ctx.save();
      const isZooming = introPhaseRef.current === 'zooming_window';
      let zoomProgress = 0;
      if (isZooming) {
        zoomProgress = Math.min(1, (performance.now() - introStartTimeRef.current) / 2000);
        const focusX = winX + winW * 0.5;
        const focusY = winY + winH * 0.5;
        const scale = 1.0 + Math.pow(zoomProgress, 1.9) * 4.2;
        ctx.translate(w / 2, h / 2);
        ctx.scale(scale, scale);
        ctx.translate(-focusX, -focusY);
      }

      const skyGrad = ctx.createRadialGradient(winX + winW * 0.5, winY + winH * 0.35, 20, winX + winW * 0.5, winY + winH * 0.5, winW);
      skyGrad.addColorStop(0, '#2B2823');
      skyGrad.addColorStop(0.55, '#171512');
      skyGrad.addColorStop(1, '#0B0A09');
      ctx.fillStyle = skyGrad;
      ctx.fillRect(winX, winY, winW, winH);

      ctx.fillStyle = '#0F0D0B';
      ctx.beginPath();
      ctx.moveTo(winX, winY + winH);
      ctx.lineTo(winX, winY + winH * 0.62);
      ctx.lineTo(winX + winW * 0.22, winY + winH * 0.5);
      ctx.lineTo(winX + winW * 0.42, winY + winH * 0.64);
      ctx.lineTo(winX + winW * 0.66, winY + winH * 0.46);
      ctx.lineTo(winX + winW * 0.88, winY + winH * 0.58);
      ctx.lineTo(winX + winW, winY + winH * 0.52);
      ctx.lineTo(winX + winW, winY + winH);
      ctx.closePath();
      ctx.fill();

      const sweepAngle = Math.sin(timeSec * 0.45) * 0.35 - 1.25;
      ctx.save();
      ctx.beginPath();
      ctx.rect(winX, winY, winW, winH);
      ctx.clip();
      ctx.fillStyle = 'rgba(234, 226, 208, 0.06)';
      ctx.beginPath();
      ctx.moveTo(winX + winW * 0.15, winY + winH * 0.85);
      ctx.lineTo(winX + winW * 0.15 + Math.cos(sweepAngle - 0.12) * 520, winY + winH * 0.85 + Math.sin(sweepAngle - 0.12) * 520);
      ctx.lineTo(winX + winW * 0.15 + Math.cos(sweepAngle + 0.12) * 520, winY + winH * 0.85 + Math.sin(sweepAngle + 0.12) * 520);
      ctx.closePath();
      ctx.fill();

      for (const d of dustRef.current) {
        const px = winX + ((d.x + timeSec * d.v) % winW);
        const py = winY + ((d.y + Math.sin(timeSec + d.x) * 14) % winH);
        ctx.fillStyle = 'rgba(234, 226, 208, 0.22)';
        ctx.fillRect(px, py, d.s, d.s);
      }
      // Trăng, mây, lính tuần đi ngang và tàn lửa bay lên
      const moonX = winX + winW * 0.74;
      ctx.fillStyle = 'rgba(234, 226, 208, 0.55)';
      ctx.beginPath();
      ctx.arc(moonX, winY + winH * 0.17, 15, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 3; i++) {
        const cl = winX - 90 + ((timeSec * (7 + i * 3) + i * 190) % (winW + 180));
        ctx.fillStyle = 'rgba(11, 10, 9, 0.62)';
        ctx.beginPath();
        ctx.ellipse(cl, winY + winH * (0.14 + i * 0.07), 62 - i * 9, 9, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      const walkX = winX - 40 + ((timeSec * 22) % (winW + 260));
      const step = Math.sin(timeSec * 6) * 5;
      ctx.strokeStyle = '#050403';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(walkX, winY + winH - 54);
      ctx.lineTo(walkX - step, winY + winH - 26);
      ctx.moveTo(walkX, winY + winH - 54);
      ctx.lineTo(walkX + step, winY + winH - 26);
      ctx.moveTo(walkX, winY + winH - 54);
      ctx.lineTo(walkX, winY + winH - 80);
      ctx.moveTo(walkX - 7, winY + winH - 60);
      ctx.lineTo(walkX + 12, winY + winH - 96);
      ctx.stroke();
      ctx.fillStyle = '#050403';
      ctx.beginPath();
      ctx.arc(walkX, winY + winH - 87, 7, 0, Math.PI * 2);
      ctx.fill();
      for (let i = 0; i < 22; i++) {
        const age = (timeSec * (0.09 + (i % 5) * 0.014) + i * 0.173) % 1;
        ctx.fillStyle = `rgba(${i % 3 ? '232, 150, 60' : '214, 52, 42'}, ${(1 - age) * 0.8})`;
        ctx.fillRect(winX + ((i * 97) % winW) + Math.sin(timeSec * 1.4 + i) * 16, winY + winH - age * winH, 2.4, 2.4);
      }
      ctx.restore();

      ctx.strokeStyle = '#1B1713';
      ctx.lineWidth = 8;
      ctx.strokeRect(winX, winY, winW, winH);
      ctx.lineWidth = 4;
      for (let i = 1; i <= 3; i++) {
        const lx = winX + (winW * i) / 4;
        ctx.beginPath();
        ctx.moveTo(lx, winY);
        ctx.lineTo(lx, winY + winH);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(winX, winY + winH * 0.45);
      ctx.lineTo(winX + winW, winY + winH * 0.45);
      ctx.stroke();

      const flicker = 0.85 + Math.sin(timeSec * 7.5) * 0.1 + Math.cos(timeSec * 13) * 0.05;
      const lampX = winX + winW * 0.78;
      const lampY = winY + winH - 28;
      const lampGlow = ctx.createRadialGradient(lampX, lampY - 14, 2, lampX, lampY - 14, 110 * flicker);
      lampGlow.addColorStop(0, 'rgba(212, 155, 66, 0.55)');
      lampGlow.addColorStop(0.5, 'rgba(184, 37, 30, 0.12)');
      lampGlow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = lampGlow;
      ctx.beginPath();
      ctx.arc(lampX, lampY - 14, 120, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#33291F';
      ctx.fillRect(lampX - 10, lampY, 20, 14);
      ctx.fillStyle = '#D49B42';
      ctx.beginPath();
      ctx.arc(lampX, lampY - 12, 4.5 * flicker, 0, Math.PI * 2);
      ctx.fill();

      const silX = winX + winW * 0.28;
      const silY = winY + winH + Math.sin(timeSec * 1.7) * 2.2;
      ctx.fillStyle = '#090807';
      ctx.beginPath();
      ctx.ellipse(silX, silY - 118, 22, 26, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(silX - 42, silY);
      ctx.quadraticCurveTo(silX - 36, silY - 92, silX - 10, silY - 94);
      ctx.lineTo(silX + 16, silY - 92);
      ctx.quadraticCurveTo(silX + 42, silY - 60, silX + 34, silY);
      ctx.closePath();
      ctx.fill();

      ctx.fillStyle = '#B8251E';
      ctx.fillRect(silX + 14, silY - 64, 12, 6);

      ctx.restore();

      if (isZooming) {
        if (zoomProgress > 0.6) {
          const fadeAlpha = (zoomProgress - 0.6) / 0.4;
          ctx.fillStyle = `rgba(0, 0, 0, ${fadeAlpha})`;
          ctx.fillRect(0, 0, w, h);
        }
      }
    };

    const drawRoomArchitecture = (rm: RoomDef, st: GameStateSnapshot, timeSec: number) => {
      if (rm.decorHint === 'gac_tro') {
        // Warm oil lamp glow over the printing desk (Bàn in)
        const lampGlow = ctx.createRadialGradient(666, 224, 14, 666, 224, 290);
        lampGlow.addColorStop(0, 'rgba(212, 155, 66, 0.34)');
        lampGlow.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = lampGlow;
        ctx.fillRect(360, 48, 720, 480);

        // Giường (bed)
        ctx.fillStyle = '#3B3022';
        ctx.fillRect(112, 100, 160, 108);
        ctx.strokeStyle = '#6B573D';
        ctx.lineWidth = 1.5;
        for (let bx = 124; bx < 268; bx += 16) {
          ctx.beginPath();
          ctx.moveTo(bx, 100);
          ctx.lineTo(bx, 208);
          ctx.stroke();
        }
        // Tủ sách (bookshelf)
        ctx.fillStyle = '#423326';
        ctx.fillRect(380, 48, 176, 60);
        ctx.strokeStyle = '#7C6245';
        ctx.strokeRect(380, 48, 176, 60);
        // Bàn in (printing table)
        ctx.fillStyle = '#53402A';
        ctx.fillRect(580, 104, 196, 104);
        ctx.strokeStyle = '#B89558';
        ctx.lineWidth = 2;
        ctx.strokeRect(580, 104, 196, 104);
        // Rương (wooden chest)
        ctx.fillStyle = '#453528';
        ctx.fillRect(116, 352, 156, 124);
        ctx.strokeStyle = '#7E6446';
        ctx.strokeRect(116, 352, 156, 124);
        // Glowing oil lamp flame
        const ember = 0.55 + Math.sin(timeSec * 6) * 0.2;
        ctx.fillStyle = `rgba(212, 155, 66, ${ember})`;
        ctx.beginPath();
        ctx.arc(666, 224, 6, 0, Math.PI * 2);
        ctx.fill();
      } else if (rm.decorHint === 'pho_ngay') {
        // Carry over Ch1 pasted leaflets onto Ch2 sunlit boulevard walls
        const leafletCount = Math.max(1, st.flags.postedWalls.length);
        const leafletCoords = [
          { x: 460, y: 292 },
          { x: 860, y: 292 },
          { x: 1180, y: 292 },
          { x: 1520, y: 292 },
          { x: 1840, y: 292 },
          { x: 640, y: 544 },
        ];
        for (let i = 0; i < Math.min(leafletCount, leafletCoords.length); i++) {
          const pt = leafletCoords[i];
          ctx.fillStyle = '#EAE2D0';
          ctx.fillRect(pt.x, pt.y, 18, 22);
          ctx.fillStyle = '#B8251E';
          ctx.fillRect(pt.x + 2, pt.y + 3, 14, 6);
        }
      } else if (rm.decorHint === 'xuong_may') {
        // T-shaped foundry north furnace (Lò đúc) glow
        const furn = ctx.createRadialGradient(864, 168, 18, 864, 168, 320);
        furn.addColorStop(0, 'rgba(220, 78, 32, 0.44)');
        furn.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = furn;
        ctx.fillRect(480, 48, 768, 520);
        ctx.fillStyle = '#332924';
        ctx.fillRect(740, 120, 248, 96);
        const flamePulse = 0.72 + Math.sin(timeSec * 8) * 0.22;
        ctx.fillStyle = `rgba(232, 92, 36, ${flamePulse})`;
        ctx.fillRect(796, 152, 136, 42);
        ctx.strokeStyle = '#C99B48';
        ctx.lineWidth = 2;
        ctx.strokeRect(740, 120, 248, 96);
        // Máy tiện (lathe)
        ctx.fillStyle = '#4B525A';
        ctx.fillRect(248, 312, 216, 92);
        ctx.strokeStyle = '#9EA7B0';
        ctx.lineWidth = 1.5;
        ctx.strokeRect(248, 312, 216, 92);
        ctx.beginPath();
        ctx.arc(308, 358, 16, 0, Math.PI * 2);
        ctx.arc(404, 358, 16, 0, Math.PI * 2);
        ctx.stroke();
        // Máy ép (stamping press)
        ctx.fillStyle = '#3D4249';
        ctx.fillRect(1168, 344, 240, 120);
        ctx.strokeStyle = '#8F9AA6';
        ctx.strokeRect(1168, 344, 240, 120);
      } else if (rm.decorHint === 'cho_hom') {
        const boltColors = ['#B8251E', '#2A4D69', '#EAE2D0', '#D49B42'];
        const stallRows = [
          { x: 380, y: 96, w: 240, h: 320 },
          { x: 960, y: 96, w: 240, h: 320 },
          { x: 1520, y: 96, w: 320, h: 320 },
        ];
        for (const s of stallRows) {
          ctx.fillStyle = '#5A4632';
          ctx.fillRect(s.x, s.y, s.w, s.h);
          ctx.strokeStyle = '#9E7D57';
          ctx.lineWidth = 2;
          ctx.strokeRect(s.x, s.y, s.w, s.h);
          const cols = Math.floor((s.w - 32) / 52);
          for (let r = 0; r < 4; r++) {
            for (let c = 0; c < cols; c++) {
              ctx.fillStyle = boltColors[(r + c) % boltColors.length];
              ctx.fillRect(s.x + 20 + c * 52, s.y + 24 + r * 72, 36, 48);
            }
          }
        }
      } else if (rm.decorHint === 'truong_hoc') {
        // Long blackboard under Dãy lớp học
        ctx.fillStyle = '#1D3326';
        ctx.fillRect(380, 148, 320, 20);
        ctx.strokeStyle = '#8C6D46';
        ctx.lineWidth = 2;
        ctx.strokeRect(380, 148, 320, 20);
        const deskRows = [
          { x: 220, y: 240 },
          { x: 220, y: 344 },
          { x: 880, y: 240 },
          { x: 880, y: 344 },
        ];
        for (const d of deskRows) {
          ctx.fillStyle = '#6E5233';
          ctx.fillRect(d.x, d.y, 200, 44);
          ctx.strokeStyle = '#A68358';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(d.x, d.y, 200, 44);
        }
        // Central schoolyard flagpole plinth (Cột cờ)
        ctx.fillStyle = '#73685A';
        ctx.beginPath();
        ctx.arc(650, 314, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#D49B42';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (rm.decorHint === 'rap_hat') {
        ctx.fillStyle = '#4B1513';
        ctx.fillRect(372, 52, 600, 80);
        ctx.strokeStyle = '#D49B42';
        ctx.lineWidth = 2;
        ctx.strokeRect(372, 52, 600, 80);
        // Wooden seat rows
        const rows = [
          { x: 180, y: 272, w: 224 },
          { x: 560, y: 272, w: 224 },
          { x: 940, y: 272, w: 224 },
          { x: 260, y: 420, w: 184 },
          { x: 900, y: 420, w: 184 },
        ];
        for (const r of rows) {
          ctx.fillStyle = '#4A3528';
          ctx.fillRect(r.x, r.y, r.w, 44);
          ctx.strokeStyle = '#7A5B40';
          ctx.strokeRect(r.x, r.y, r.w, 44);
        }
      } else if (rm.decorHint === 'dem_19_8') {
        const lanternSpots = [180, 420, 680, 960, 1220, 1460];
        for (const lx of lanternSpots) {
          const sway = Math.sin(timeSec * 2.5 + lx) * 2;
          const glow = ctx.createRadialGradient(lx, 128, 8, lx, 128, 140);
          glow.addColorStop(0, 'rgba(214, 52, 42, 0.36)');
          glow.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = glow;
          ctx.fillRect(lx - 140, 48, 280, 240);
          ctx.fillStyle = '#D6342A';
          ctx.beginPath();
          ctx.arc(lx + sway, 120, 12, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#E8C547';
          ctx.fillRect(lx + sway - 4, 130, 8, 5);
        }
      } else if (rm.decorHint === 'ba_dinh') {
        // Towering Lễ đài north center
        ctx.fillStyle = '#4A3A28';
        ctx.fillRect(860, 56, 584, 140);
        ctx.strokeStyle = '#D49B42';
        ctx.lineWidth = 3;
        ctx.strokeRect(860, 56, 584, 140);
        ctx.fillStyle = '#B8251E';
        ctx.fillRect(1110, 84, 84, 54);
        ctx.fillStyle = '#E8C547';
        ctx.beginPath();
        ctx.arc(1152, 111, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(234, 226, 208, 0.16)';
        for (let row = 0; row < 4; row++) {
          for (let col = 0; col < 7; col++) {
            ctx.beginPath();
            ctx.arc(430 + col * 24, 370 + row * 26, 6, 0, Math.PI * 2);
            ctx.arc(1690 + col * 24, 370 + row * 26, 6, 0, Math.PI * 2);
            ctx.fill();
          }
        }
        // Pulsing beacon on final target position (Vị trí hàng ngũ)
        const pulseR = 62 + Math.sin(timeSec * 3.5) * 8;
        ctx.strokeStyle = 'rgba(232, 197, 71, 0.72)';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(1152, 520, pulseR, 0, Math.PI * 2);
        ctx.stroke();
      } else if (rm.decorHint === 'nha_hat_lon') {
        // Speech podium (Bục phát biểu)
        ctx.fillStyle = '#53412C';
        ctx.fillRect(932, 404, 344, 68);
        ctx.strokeStyle = '#E8C547';
        ctx.lineWidth = 2;
        ctx.strokeRect(932, 404, 344, 68);
      } else if (rm.decorHint === 'bao_an_binh') {
        // Hai xe tăng chắn ngã tư; thương lượng xong thì hạ nòng và rút đi
        drawTank(ctx, 1062, 362, timeSec, tankRetreatRef.current, 1);
        drawTank(ctx, 1062, 420, timeSec, tankRetreatRef.current, 3);
      } else if (rm.decorHint === 'phu_kham_sai') {
        // Grand courtyard flagpole plinth
        ctx.fillStyle = '#73685A';
        ctx.beginPath();
        ctx.arc(1206, 426, 36, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#E8C547';
        ctx.lineWidth = 2.5;
        ctx.stroke();
      }
    };

    const drawGameplay = (w: number, h: number, dt: number, timeSec: number) => {
      const rm = roomRef.current;
      const st = stateRef.current;
      const cfg = settingsRef.current;

      const activeSim = screenRef.current === 'playing' && !encounterOpenRef.current;
      let isMoving = false;
      let nearestGuardDist = 9999;
      let maxWarning = 0;

      if (activeSim) {
        if (caughtCooldownRef.current > 0) {
          caughtCooldownRef.current = Math.max(0, caughtCooldownRef.current - dt);
        }
        if (autoCallCooldownRef.current > 0) {
          autoCallCooldownRef.current = Math.max(0, autoCallCooldownRef.current - dt);
        }

        const keys = keysRef.current;
        const shiftHeld = keys.has('ShiftLeft') || keys.has('ShiftRight');
        const ctrlHeld = keys.has('ControlLeft') || keys.has('ControlRight');

        let vx = joystickRef.current.x;
        let vy = joystickRef.current.y;
        if (keys.has('KeyA') || keys.has('ArrowLeft')) vx -= 1;
        if (keys.has('KeyD') || keys.has('ArrowRight')) vx += 1;
        if (keys.has('KeyW') || keys.has('ArrowUp')) vy -= 1;
        if (keys.has('KeyS') || keys.has('ArrowDown')) vy += 1;

        if (distractCooldownRef.current > 0) {
          distractCooldownRef.current = Math.max(0, distractCooldownRef.current - dt);
        }

        const mag = Math.hypot(vx, vy);
        const wantsMove = mag > 0.1;
        const wantsSprint = !ctrlHeld && shiftHeld && wantsMove;

        // First move using stamina availability WITHOUT draining if stationary/blocked by a wall
        const prevStam = sprintStaminaRef.current;
        const canAttemptSprint = !prevStam.exhausted && prevStam.value > 0;
        const effectiveSprint = wantsSprint && canAttemptSprint;
        const moveStance: MoveStance = ctrlHeld ? 'sneak' : effectiveSprint ? 'sprint' : 'walk';

        if (lastReportedStanceRef.current !== moveStance) {
          lastReportedStanceRef.current = moveStance;
          callbacksRef.current.onStanceChange?.(moveStance);
        }
        const stanceCfg = getStanceParams(moveStance);

        if (wantsMove) {
          vx /= Math.max(1, mag);
          vy /= Math.max(1, mag);
          playerFacingRef.current = { x: vx, y: vy };
          const speed = stanceCfg.speed;
          const prev = playerPosRef.current;
          const next = moveWithWallCollision(prev, vx * speed * dt, vy * speed * dt, 13, [...(st.flags.passedBarracksCh3 ? rm.walls.filter((w) => !isTankWall(w)) : rm.walls), ...treeTrunks(rm)], rm.width, rm.height);
          if (dist(prev, next) > 0.2) {
            isMoving = true;
            playerPosRef.current = next;
            if (livePosRef) livePosRef.current = { ...next };
            walkPhaseRef.current += dt * (moveStance === 'sprint' ? 16 : moveStance === 'sneak' ? 6 : 10);
            stepAccumRef.current += dist(prev, next);
            const stepThreshold = moveStance === 'sprint' ? 28 : 42;
            if (stepAccumRef.current > stepThreshold) {
              stepAccumRef.current = 0;
              if (footPuffsRef.current.length < 18) {
                footPuffsRef.current.push({
                  x: next.x + (Math.random() - 0.5) * 6,
                  y: next.y + 13,
                  age: 0,
                  maxAge: moveStance === 'sprint' ? 0.42 : 0.34,
                  r: moveStance === 'sprint' ? 5.5 : 3.5,
                });
              }
              const isWoodFloor = rm.id === 'ch1_gac_tro' || rm.id === 'ch2_rap_hat';
              const stepKind = getSurfaceStepKind(rm.hazards, next, moveStance, isWoodFloor);
              soundEngine.playFootstep(stepKind, moveStance === 'sneak' ? 0.55 : 1);
            }
          }
        }

        // Only drain sprint stamina when the player ACTUALLY moved
        const stamRes = stepSprintStamina(prevStam, wantsSprint, isMoving, dt);
        sprintStaminaRef.current = stamRes.state;

        if (sprintTurnCooldownRef.current > 0) {
          sprintTurnCooldownRef.current = Math.max(0, sprintTurnCooldownRef.current - dt);
        }
        if (moveStance === 'sprint' && isMoving && rm.guards.length > 0 && sprintTurnCooldownRef.current <= 0) {
          const turned = turnGuardsOnNearbySprint(guardsRef.current, playerPosRef.current, SPRINT_TURN_GUARD_RADIUS);
          if (turned.turnedAny) {
            guardsRef.current = turned.guards;
            sprintTurnCooldownRef.current = 0.22;
            noiseRippleRef.current = {
              x: playerPosRef.current.x,
              y: playerPosRef.current.y,
              age: 0,
              duration: 0.65,
              maxR: 130,
            };
          }
        }

        // Update springy scarf / ribbon trail with subtle breeze
        const trail = scarfTrailRef.current;
        const windX = Math.sin(timeSec * 2.2) * 3.8 + (rm.isNight ? -2.4 : -1.5);
        const windY = Math.cos(timeSec * 1.7) * 1.8;
        trail[0] = { x: playerPosRef.current.x - playerFacingRef.current.x * 2, y: playerPosRef.current.y - 5 };
        for (let i = 1; i < trail.length; i++) {
          const prevNode = trail[i - 1];
          const cur = trail[i];
          const targetX = prevNode.x + windX * 0.65 - playerFacingRef.current.x * 3.4;
          const targetY = prevNode.y + windY * 0.4 + 2.6;
          const follow = Math.min(1, dt * (15 - i * 2));
          trail[i] = {
            x: cur.x + (targetX - cur.x) * follow,
            y: cur.y + (targetY - cur.y) * follow,
          };
        }
        // Advance footstep dust puffs
        for (let i = footPuffsRef.current.length - 1; i >= 0; i--) {
          footPuffsRef.current[i].age += dt;
          if (footPuffsRef.current[i].age >= footPuffsRef.current[i].maxAge) {
            footPuffsRef.current.splice(i, 1);
          }
        }

        if (noiseAlertCooldownRef.current > 0) {
          noiseAlertCooldownRef.current = Math.max(0, noiseAlertCooldownRef.current - dt);
        }

        const currentHazardKind = (() => {
          const hit = rm.hazards.find(
            (hz) => (hz.kind === 'puddle' || hz.kind === 'gravel') && dist(playerPosRef.current, { x: hz.x, y: hz.y }) <= hz.r + 4
          );
          return hit ? hit.kind : null;
        })();

        noiseLevelRef.current = stepNoiseLevel(
          noiseLevelRef.current,
          moveStance,
          isMoving,
          currentHazardKind,
          dt
        );
        const roundedNoise = Math.round(noiseLevelRef.current);
        if (Math.abs(roundedNoise - lastReportedNoiseRef.current) >= 2 || (roundedNoise === 0 && lastReportedNoiseRef.current !== 0)) {
          lastReportedNoiseRef.current = roundedNoise;
          callbacksRef.current.onNoiseChange?.(roundedNoise);
        }

        // Only alert guards & emit ripple once noise crosses the high threshold (>= 68%)
        if (noiseLevelRef.current >= NOISE_ALERT_THRESHOLD && rm.guards.length > 0 && noiseAlertCooldownRef.current <= 0) {
          noiseAlertCooldownRef.current = 1.1;
          const pos = playerPosRef.current;
          const rippleR = 140 + (noiseLevelRef.current - NOISE_ALERT_THRESHOLD) * 3.2;
          noiseRippleRef.current = { x: pos.x, y: pos.y, age: 0, duration: 0.9, maxR: rippleR };
          guardsRef.current = alertNearestGuard(guardsRef.current, pos, rippleR + 140);
          if (hazardMessageCooldownRef.current <= 0) {
            hazardMessageCooldownRef.current = 4.2;
            callbacksRef.current.onAmbientHint(
              currentHazardKind === 'puddle'
                ? 'Bì bõm! Tiếng động lớn vượt ngưỡng khiến lính tuần quay đèn!'
                : 'Âm lượng quá lớn — giữ Ctrl đi rón rén hoặc dừng lại để giảm tiếng ồn!'
            );
          }
        }

        if (noiseRippleRef.current) {
          noiseRippleRef.current.age += dt;
          if (noiseRippleRef.current.age >= noiseRippleRef.current.duration) {
            noiseRippleRef.current = null;
          }
        }

        if (hazardMessageCooldownRef.current > 0) {
          hazardMessageCooldownRef.current = Math.max(0, hazardMessageCooldownRef.current - dt);
        }

        const inShadow = isPlayerInShadow(playerPosRef.current, rm.shadows);
        if (prevShadowRoomIdRef.current !== rm.id) {
          prevShadowRoomIdRef.current = rm.id;
          prevInShadowRef.current = inShadow;
        } else {
          if (rm.isNight && rm.guards.length > 0) {
            if (inShadow !== prevInShadowRef.current) {
              prevInShadowRef.current = inShadow;
              soundEngine.playShadowSlip(inShadow);
            }
          } else {
            prevInShadowRef.current = inShadow;
          }
        }
        guardsRef.current = guardsRef.current.map((g) =>
          stepGuardPatrol(g, dt, rm.walls, rm.width, rm.height, {
            sideQuestSabotageInProgress: Boolean(st.flags.sideQuest_SabotageInProgress),
            sideQuestFoodDonated: Boolean(st.flags.sideQuest_FoodDonated),
          })
        );
        ambientNpcsRef.current = stepAmbientNpcs(
          ambientNpcsRef.current,
          dt,
          [...rm.walls, ...treeTrunks(rm)],
          rm.width,
          rm.height,
          rm.isNight,
          timeSec
        );
        for (const prop of rm.props) {
          if (prop.kind !== 'npc' && prop.kind !== 'ba_dinh_spot' && prop.kind !== 'flag_stack') continue;
          const ox = prop.x + prop.w / 2;
          const oy = prop.y + prop.h / 2;
          for (const npc of ambientNpcsRef.current) {
            const d = dist(npc.pos, { x: ox, y: oy });
            if (d >= 34 || d < 0.01) continue;
            npc.pos = { x: ox + ((npc.pos.x - ox) / d) * 34, y: oy + ((npc.pos.y - oy) / d) * 34 };
          }
        }

        // Water proximity lapping ambience (near rivers/lakes/canals)
        soundEngine.setWaterProximity(computeNearestWaterVolume(playerPosRef.current, rm.scenery, 300));

        // Crowd murmur in bustling Hanoi maps
        const isBusyCrowdRoom =
          rm.id === 'ch2_pho_noi_thanh' ||
          rm.id === 'ch2_cho_hom' ||
          rm.id === 'ch2_rap_hat' ||
          rm.id === 'ch2_nha_hat_lon' ||
          rm.id === 'ch3_xuat_quan' ||
          rm.id === 'ch3_trang_tien' ||
          rm.id === 'ch3_ba_dinh';
        if (isBusyCrowdRoom) {
          crowdMurmurAccumRef.current += dt;
          if (crowdMurmurAccumRef.current >= 1.9) {
            crowdMurmurAccumRef.current = 0;
            soundEngine.playCrowdMurmur(rm.id === 'ch2_nha_hat_lon' || rm.id === 'ch3_ba_dinh' ? 0.65 : 0.42);
          }
        }

        // Proximity-scaled footsteps for moving ambient NPCs
        let nearestMovingNpcDist = 9999;
        for (const npc of ambientNpcsRef.current) {
          if (npc.pauseTimer > 0 || npc.def.role === 'poor') continue;
          const nd = dist(playerPosRef.current, npc.pos);
          if (nd < nearestMovingNpcDist) nearestMovingNpcDist = nd;
        }
        if (nearestMovingNpcDist < 320) {
          npcStepAccumRef.current += dt;
          const npcInterval = Math.max(0.32, (nearestMovingNpcDist / 320) * 0.65);
          if (npcStepAccumRef.current >= npcInterval) {
            npcStepAccumRef.current = 0;
            soundEngine.playNpcStepProximity(computeProximityStepVolume(nearestMovingNpcDist, 320));
          }
        }

        // Blocking guard auto-callout when player tries to walk straight past them
        if (!st.freeRoamMode && autoCallCooldownRef.current <= 0) {
          const blocker = getBlockingGuardTrigger(playerPosRef.current, rm.props, st.flags);
          if (blocker && blocker.encounterId) {
            autoCallCooldownRef.current = 2.6;
            soundEngine.playAlertCaught();
            callbacksRef.current.onPlayerPosCommit({ ...playerPosRef.current });
            callbacksRef.current.onAutoCallGuard?.(
              blocker.encounterId,
              blocker.autoCallMessage || `${blocker.label} gọi giật lại!`
            );
          }
        }

        // Courier 60px safe-zone exemption check
        const courierProp = rm.props.find((p) => p.id === 'p2_sq_courier');
        const inCourierSafeZone = courierProp
          ? dist(playerPosRef.current, { x: courierProp.x + courierProp.w / 2, y: courierProp.y + courierProp.h / 2 }) <= 60
          : false;

        let anySpotted = false;
        let spotterLabel = '';
        if (!st.freeRoamMode) {
          for (const g of guardsRef.current) {
            const res = evaluateGuardDetection({
              playerPos: playerPosRef.current,
              isMoving,
              // đứng yên trong bóng tối là tự nấp
              holdingBreath: inShadow && !isMoving,
              silentHide: inCourierSafeZone,
              breathStamina: 1,
              inShadow,
              guard: g,
              walls: rm.walls,
              hazards: rm.hazards,
              moveStance,
              noiseLevel: noiseLevelRef.current,
            });
            nearestGuardDist = Math.min(nearestGuardDist, res.nearestCueDistance);
            maxWarning = Math.max(maxWarning, res.warningLevel);

            if (res.spotted && caughtCooldownRef.current <= 0) {
              anySpotted = true;
              spotterLabel = g.def.label;
            }
          }
        }

        if (anySpotted && !inCourierSafeZone) {

          // Phải bị rọi đủ DETECTION_GRACE_SECONDS mới mất một lượt thoát
          const quietRelief = Math.max(0.82, 1 - Math.floor(undetectedTimeRef.current / 30) * 0.03);
          undetectedTimeRef.current = 0;
          const baseScale = moveStance === 'sneak' ? 0.72 : moveStance === 'walk' ? 0.85 : 1.15;
          // không nhanh hơn mức chuẩn, kể cả khi đang chạy
          const detScale = Math.min(1, baseScale * quietRelief);
          detectionTimerRef.current = Math.min(
            DETECTION_GRACE_SECONDS,
            detectionTimerRef.current + dt * detScale
          );
          if (detectionTimerRef.current > 0 && !hasShownDetectionTutorialRef.current) {
            hasShownDetectionTutorialRef.current = true;
            callbacksRef.current.onAmbientHint(
              '⚠️ Lính tuần đang rọi đèn! Lùi vào bóng tối ngay, bị lộ sẽ mất 1 lượt thoát!'
            );
          }
          const prog = detectionTimerRef.current / DETECTION_GRACE_SECONDS;
          detectionTickAccumRef.current += dt;
          if (detectionTickAccumRef.current >= Math.max(0.16, 0.34 - prog * 0.16)) {
            detectionTickAccumRef.current = 0;
            soundEngine.playDetectionTick(prog);
          }
          if (detectionTimerRef.current >= DETECTION_GRACE_SECONDS) {
            detectionTimerRef.current = 0;
            caughtCooldownRef.current = ESCAPE_GRACE_SECONDS;
            escapeGraceRef.current = true;
            soundEngine.playAlertCaught();
            burst(particlesRef.current, 'alert', playerPosRef.current.x, playerPosRef.current.y);
            shakeRef.current = 0.45;
            flashRef.current = 0.6;
            callbacksRef.current.onGuardCaught(spotterLabel || 'Lính tuần');
          }
        } else {
          undetectedTimeRef.current += dt;
          detectionTimerRef.current = Math.max(0, detectionTimerRef.current - dt * 1.35);
          detectionTickAccumRef.current = 0;
        }
        const detPct = Math.round((detectionTimerRef.current / DETECTION_GRACE_SECONDS) * 100);
        if (detPct !== lastReportedDetRef.current) {
          lastReportedDetRef.current = detPct;
          callbacksRef.current.onDetectionChange?.(detPct / 100);
        }

        // 20-second ambient NPC / chapter rumor clock
        rumorTimerRef.current += dt;
        if (rumorTimerRef.current >= RUMOR_INTERVAL_SECONDS) {
          rumorTimerRef.current = 0;
          const rumorMsg = getChapterRumor(rm.chapter, rumorIndexRef.current);
          rumorIndexRef.current += 1;
          callbacksRef.current.onAmbientHint(rumorMsg);
        }

        // Proximity-scaled guard footsteps (louder as guard nears player)
        if (guardsRef.current.length > 0 && nearestGuardDist < 460) {
          guardStepAccumRef.current += dt;
          const interval = Math.max(0.28, (nearestGuardDist / 460) * 0.78);
          if (guardStepAccumRef.current >= interval) {
            guardStepAccumRef.current = 0;
            soundEngine.playGuardStepProximity(computeProximityStepVolume(nearestGuardDist, 460));
          }
        }

        let bestTarget: ActivePromptTarget | null = null;
        let bestDist = 72;

        for (const spot of rm.posterSpots) {
          if (st.flags.postedWalls.includes(spot.id)) continue;
          const center = { x: spot.x + spot.w / 2, y: spot.y + spot.h / 2 };
          const d = dist(playerPosRef.current, center);
          if (d < bestDist) {
            bestDist = d;
            bestTarget = {
              type: 'poster',
              id: spot.id,
              label: `Dán truyền đơn: ${spot.label}`,
              poster: spot,
            };
          }
        }

        for (const prop of rm.props) {
          if (prop.id === 'bab_tanks' && st.flags.passedBarracksCh3 && tankRetreatRef.current >= 1) continue;
        if (prop.id === 'bd_beggar' && !st.flags.sharedTaroCh1) continue;
          if (prop.id === 'bd_child' && !st.flags.helpedChildCh3) continue;
          const center = { x: prop.x + prop.w / 2, y: prop.y + prop.h / 2 };
          const d = dist(playerPosRef.current, center);
          if (d < bestDist) {
            bestDist = d;
            bestTarget = {
              type: 'prop',
              id: prop.id,
              label: prop.label,
              prop,
            };
          }
        }

        nearbyTargetRef.current = bestTarget;
        const nextId = bestTarget?.id ?? null;
        if (nextId !== lastNearbyIdRef.current) {
          lastNearbyIdRef.current = nextId;
          callbacksRef.current.onNearbyChange(bestTarget);
        }
      }

      // === RENDER SCENE ===
      const bgColors: Record<RoomDef['lightingMode'], string> = {
        lantern: '#1D1813',
        tunnel: '#12100E',
        dusk: '#4F4235',
        day: '#6E5E49',
        sunlit: '#8C7856',
      };
      ctx.fillStyle = rm.isNight ? '#060505' : '#42382B';
      ctx.fillRect(0, 0, w, h);

      // Lock camera dead-center on player with smooth brighten+zoom intro when starting a new game
      const baseZoom = getCameraZoom(w, h);
      let introBrightenProg = 1;
      let zoom = baseZoom;
      if (introPhaseRef.current === 'brighten_zoom_character') {
        introBrightenProg = Math.min(1, (performance.now() - introStartTimeRef.current) / 1400);
        const eased = 1 - Math.pow(1 - introBrightenProg, 3);
        zoom = baseZoom * (0.54 + 0.46 * eased);
      }
      const screenPx = w / 2;
      const screenPy = h / 2;

      ctx.save();
      ctx.translate(screenPx, screenPy);
      ctx.scale(zoom, zoom);
      ctx.translate(-playerPosRef.current.x, -playerPosRef.current.y);

      ctx.fillStyle = bgColors[rm.lightingMode];
      ctx.fillRect(0, 0, rm.width, rm.height);
      fillTile(ctx, `floor_${rm.lightingMode}`, 0, 0, rm.width, rm.height);

      ctx.strokeStyle = rm.isNight ? 'rgba(234,226,208,0.06)' : 'rgba(255,246,220,0.14)';
      ctx.lineWidth = 1;
      for (let gx = 40; gx < rm.width; gx += 48) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, rm.height);
        ctx.stroke();
      }
      for (let gy = 40; gy < rm.height; gy += 48) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(rm.width, gy);
        ctx.stroke();
      }

      for (const wall of rm.walls) {
        if (rm.decorHint === 'bao_an_binh' && isTankWall(wall)) continue;
        if (fillTile(ctx, rm.isNight ? 'wall_night' : 'wall_day', wall.x, wall.y, wall.w, wall.h)) continue;
        ctx.fillStyle = rm.isNight ? '#24201B' : '#574A3A';
        ctx.fillRect(wall.x, wall.y, wall.w, wall.h);
        ctx.strokeStyle = rm.isNight ? '#6A5F52' : '#A89476';
        ctx.lineWidth = 2;
        ctx.strokeRect(wall.x, wall.y, wall.w, wall.h);
      }

      drawRoomScenery(ctx, rm.scenery, rm.isNight, timeSec);
      drawRoomArchitecture(rm, st, timeSec);

      if (rm.lightingMode === 'sunlit') {
        const sunGrad = ctx.createRadialGradient(rm.width * 0.88, 40, 20, rm.width * 0.88, 40, rm.width * 0.75);
        sunGrad.addColorStop(0, 'rgba(212, 155, 66, 0.25)');
        sunGrad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = sunGrad;
        ctx.fillRect(0, 0, rm.width, rm.height);
      }

      for (const sh of rm.shadows) {
        ctx.fillStyle = 'rgba(4, 4, 5, 0.72)';
        ctx.fillRect(sh.x, sh.y, sh.w, sh.h);
        ctx.strokeStyle = 'rgba(158, 147, 130, 0.32)';
        ctx.setLineDash([4, 4]);
        ctx.strokeRect(sh.x, sh.y, sh.w, sh.h);
        ctx.setLineDash([]);
        if (sh.kind === 'chum') {
          ctx.fillStyle = '#4A3A2C';
          ctx.beginPath();
          ctx.arc(sh.x + sh.w * 0.5, sh.y + sh.h * 0.5, 16, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#9E9382';
          ctx.stroke();
        }
      }

      if (rm.ambushZones && rm.ambushZones.length > 0) {
        for (const az of rm.ambushZones) {
          ctx.fillStyle = 'rgba(184, 37, 30, 0.08)';
          ctx.fillRect(az.x, az.y, az.w, az.h);
          ctx.strokeStyle = 'rgba(212, 155, 66, 0.36)';
          ctx.lineWidth = 1.2;
          ctx.setLineDash([5, 4]);
          ctx.strokeRect(az.x, az.y, az.w, az.h);
          ctx.setLineDash([]);
        }
      }

      for (const hz of rm.hazards) {
        if (hz.kind === 'puddle') {
          ctx.fillStyle = 'rgba(110, 140, 155, 0.34)';
          ctx.beginPath();
          ctx.ellipse(hz.x, hz.y, hz.r, hz.r * 0.65, 0, 0, Math.PI * 2);
          ctx.fill();
        } else if (hz.kind === 'gravel') {
          ctx.fillStyle = 'rgba(170, 155, 130, 0.45)';
          for (let k = 0; k < 6; k++) {
            ctx.fillRect(hz.x - 10 + ((k * 7) % 20), hz.y - 6 + ((k * 5) % 12), 3, 3);
          }
        } else {
          ctx.fillStyle = '#2B2622';
          ctx.fillRect(hz.x - 16, hz.y - 8, 32, 14);
        }
      }

      // Flush wall-mounted poster strips (no floating boxes)
      for (const spot of rm.posterSpots) {
        const posted = st.flags.postedWalls.includes(spot.id);
        const vertical = spot.h > spot.w;
        ctx.save();
        if (posted) {
          ctx.fillStyle = '#EAE2D0';
          ctx.fillRect(spot.x + 2, spot.y + 2, spot.w - 4, spot.h - 4);
          ctx.strokeStyle = '#B8251E';
          ctx.lineWidth = 1.2;
          ctx.strokeRect(spot.x + 2, spot.y + 2, spot.w - 4, spot.h - 4);
          ctx.fillStyle = '#B8251E';
          if (vertical) {
            ctx.fillRect(spot.x + 5, spot.y + 8, spot.w - 10, 6);
            ctx.fillRect(spot.x + 5, spot.y + 18, spot.w - 10, 3);
          } else {
            ctx.fillRect(spot.x + 7, spot.y + 5, spot.w - 14, 4);
            ctx.fillRect(spot.x + 10, spot.y + 11, spot.w - 20, 2);
          }
        } else {
          // Subtle chalk mark pasted directly onto the wall face
          const pulse = 0.55 + Math.sin(timeSec * 3.4) * 0.25;
          ctx.fillStyle = spot.surface === 'moss' ? 'rgba(68, 86, 62, 0.78)' : 'rgba(130, 114, 96, 0.68)';
          ctx.fillRect(spot.x, spot.y, spot.w, spot.h);
          ctx.strokeStyle = `rgba(212, 155, 66, ${pulse})`;
          ctx.lineWidth = 1.2;
          ctx.setLineDash([4, 3]);
          ctx.strokeRect(spot.x, spot.y, spot.w, spot.h);
          ctx.setLineDash([]);
        }
        ctx.restore();
      }

      for (const prop of rm.props) {
        if (prop.id === 'bab_tanks' && st.flags.passedBarracksCh3 && tankRetreatRef.current >= 1) continue;
        if (prop.id === 'bd_beggar' && !st.flags.sharedTaroCh1) continue;
        if (prop.id === 'bd_child' && !st.flags.helpedChildCh3) continue;

        const isNear = nearbyTargetRef.current?.id === prop.id;
        const cx = prop.x + prop.w / 2;
        const cy = prop.y + prop.h / 2;

        const skin =
          prop.kind === 'door' ? (prop.doorRole === 'back' ? 'door_back' : 'door_forward')
          : prop.kind === 'save' ? 'save_lamp'
          : prop.kind === 'flag_stack' || prop.kind === 'flagpole' ? prop.kind
          : prop.kind === 'secret' ? 'secret_item'
          : prop.id === 'bab_tanks' ? 'bab_tanks'
          : null;
        const person = prop.kind === 'npc' || prop.kind === 'ba_dinh_spot';
        const npcSkin = prop.id.includes('chi_hanh') ? 'npc_chi_hanh' : prop.id.includes('leader') ? 'npc_leader' : 'npc_civilian_default';

        if (
          (skin && drawObject(ctx, skin, prop.x, prop.y, prop.w, prop.h)) ||
          (person && prop.id !== 'bab_tanks' && drawCharacter(ctx, npcSkin, cx, cy))
        ) {
          // đã vẽ bằng texture
        } else if (prop.kind === 'door') {
          const locked =
            (prop.requiresFlag === 'tookLeafletsCh1' && !st.flags.tookLeafletsCh1) ||
            (prop.requiresFlag === 'passedCheckpointCh1' && !st.flags.passedCheckpointCh1) ||
            (prop.requiresFlag === 'printerUnlockedCh1' && !st.flags.printerUnlockedCh1) ||
            (prop.requiresFlag === 'briefedCh2' && !st.flags.briefedCh2) ||
            (prop.requiresFlag === 'allCh2Persuaded' &&
              !(st.flags.persuadedFactory && st.flags.persuadedMarket && st.flags.persuadedSchool)) ||
            (prop.requiresFlag === 'heartbeatDoneCh2' && !st.flags.heartbeatDoneCh2) ||
            (prop.requiresFlag === 'tookFlagCh3' && !st.flags.tookFlagCh3) ||
            (prop.requiresFlag === 'passedBarracksCh3' && !st.flags.passedBarracksCh3) ||
            (prop.requiresFlag === 'raisedFlagPalaceCh3' && !st.flags.raisedFlagPalaceCh3);

          const isBack = prop.doorRole === 'back';
          ctx.fillStyle = locked ? '#422624' : isBack ? '#343A40' : '#664E2D';
          ctx.fillRect(prop.x, prop.y, prop.w, prop.h);
          ctx.strokeStyle = locked ? '#B8251E' : isBack ? '#9EABB8' : '#D49B42';
          ctx.lineWidth = 2;
          ctx.strokeRect(prop.x, prop.y, prop.w, prop.h);

          // Gentle pulse glow when a gated forward passage unlocks upon mission completion
          if (!locked && !isBack && prop.requiresFlag) {
            const glowAlpha = 0.25 + (Math.sin(timeSec * 4) + 1) * 0.22;
            ctx.strokeStyle = `rgba(242, 208, 123, ${glowAlpha})`;
            ctx.lineWidth = 3;
            ctx.strokeRect(prop.x - 3, prop.y - 3, prop.w + 6, prop.h + 6);
          }

          ctx.fillStyle = locked ? '#D6342A' : isBack ? '#C9D2DC' : '#F2D07B';
          ctx.font = 'bold 13px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(getDoorArrow(prop, rm), cx, cy + 4);

          if (rm.id === 'ch2_pho_noi_thanh') {
            const done =
              (prop.id === 'door_factory' && st.flags.persuadedFactory) ||
              (prop.id === 'door_market' && st.flags.persuadedMarket) ||
              (prop.id === 'door_school' && st.flags.persuadedSchool);
            if (prop.id === 'door_factory' || prop.id === 'door_market' || prop.id === 'door_school') {
              const status = done ? '✓ Đã xong' : 'Chưa xong';
              ctx.font = '600 10px "JetBrains Mono", monospace';
              const sw = ctx.measureText(status).width + 8;
              ctx.fillStyle = done ? '#1D4D2B' : '#4A2B16';
              ctx.fillRect(cx - sw / 2, prop.y - 16, sw, 13);
              ctx.fillStyle = done ? '#A9F5B8' : '#F5C469';
              ctx.fillText(status, cx, prop.y - 6);
            }
          }
        } else if (prop.kind === 'save') {
          ctx.fillStyle = '#574832';
          ctx.fillRect(prop.x, prop.y, prop.w, prop.h);
          ctx.strokeStyle = '#9E9382';
          ctx.strokeRect(prop.x, prop.y, prop.w, prop.h);
          const pulse = 0.8 + Math.sin(timeSec * 4) * 0.2;
          const halo = ctx.createRadialGradient(cx, cy, 2, cx, cy, 26 + Math.sin(timeSec * 3.5) * 4);
          halo.addColorStop(0, `rgba(232, 197, 71, ${0.32 * pulse})`);
          halo.addColorStop(0.6, `rgba(184, 37, 30, ${0.14 * pulse})`);
          halo.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = halo;
          ctx.beginPath();
          ctx.arc(cx, cy, 30, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = `rgba(212, 155, 66, ${pulse})`;
          ctx.beginPath();
          ctx.moveTo(cx, cy - 10 - Math.sin(timeSec * 5) * 1.4);
          ctx.lineTo(cx + 8, cy);
          ctx.lineTo(cx, cy + 10);
          ctx.lineTo(cx - 8, cy);
          ctx.closePath();
          ctx.fill();
          // Rising ember sparks
          for (let sp = 0; sp < 3; sp++) {
            const stAge = (timeSec * 0.8 + sp * 0.33) % 1;
            ctx.fillStyle = `rgba(232, 197, 71, ${(1 - stAge) * 0.8})`;
            ctx.fillRect(cx + Math.sin(timeSec * 3 + sp * 2.1) * 7, cy - 6 - stAge * 20, 2, 2);
          }
        } else if (prop.kind === 'npc' || prop.kind === 'ba_dinh_spot') {
          const effEmotion =
            st.npcMoodOverrides?.[prop.id] ??
            (prop.encounterId ? st.npcMoodOverrides?.[prop.encounterId] : undefined) ??
            prop.emotion;
          const emo = getEmotionOffset(effEmotion, timeSec, cx * 0.03);
          const npcBreath = Math.sin(timeSec * 2.8 + cx * 0.05) * 0.9;
          const npcSway = Math.sin(timeSec * 2.1 + cy * 0.04) * 2.2;
          const isLeader = prop.id.includes('chi_hanh') || prop.id.includes('leader');
          const npcBlink = ((timeSec + cx * 0.017) % 3.8) > 3.66;

          ctx.fillStyle = 'rgba(0,0,0,0.48)';
          ctx.beginPath();
          ctx.ellipse(cx, cy + 14, 13, 6, 0, 0, Math.PI * 2);
          ctx.fill();

          if (prop.id === 'bab_tanks') {
            // Lính Nhật chắn đường, rút cùng xe
            const r = tankRetreatRef.current;
            if (r < 1) {
                            for (const [i, oy] of [-30, 6, 42].entries()) {
                const run = Math.max(0, (r - 0.15) / 0.85);
                const sx = cx + run * run * TANK_RETREAT_DISTANCE;
                if (!drawSprite(ctx, 'linh_nhat', sx, cy + oy, { t: timeSec, seed: i * 2.1, moving: r > 0.15, phase: timeSec * 14 + i, flip: r <= 0.15, side: r > 0.15, lean: 0.24 })) drawFigure(ctx, sx, cy + oy, { coat: '#5B5636', hat: 'mu_linh', hatColor: '#3E3A22', rifle: true },
                  { t: timeSec, seed: i * 2.1, moving: r > 0.25, phase: timeSec * 9 + i, dir: r > 0.25 ? 1 : -1 });
              }
              ctx.globalAlpha = 1;
            }
          } else {
            const talking = isNear && dist(playerPosRef.current, { x: cx, y: cy }) < 90;
            const sprite = spriteForProp(prop.id, st.gender, prop.encounterId ? ENCOUNTERS[prop.encounterId]?.steps[ENCOUNTERS[prop.encounterId].initialStepId]?.portrait : undefined);
            if (!sprite || !drawSprite(ctx, sprite, cx + emo.dx, cy + emo.dy, { t: timeSec, seed: cx * 0.05, wave: talking })) drawFigure(
              ctx,
              cx + emo.dx,
              cy + emo.dy,
              isLeader
                ? { coat: '#B8251E', hat: 'khan' }
                : { coat: prop.id.includes('beggar') ? '#6E6252' : '#C9BEA8', hat: (cx | 0) % 3 === 0 ? 'non_la' : 'toc', hatColor: (cx | 0) % 3 === 0 ? '#C9AE72' : undefined },
              { t: timeSec, seed: cx * 0.05, moving: false, phase: 0, dir: playerPosRef.current.x < cx ? -1 : 1, wave: talking }
            );
          }

          if (effEmotion === 'fear') {
            ctx.strokeStyle = 'rgba(180, 210, 230, 0.78)';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(cx - 12 + emo.dx, cy - 14 + emo.dy);
            ctx.lineTo(cx - 14 + emo.dx, cy - 10 + emo.dy);
            ctx.moveTo(cx + 12 + emo.dx, cy - 14 + emo.dy);
            ctx.lineTo(cx + 14 + emo.dx, cy - 10 + emo.dy);
            ctx.stroke();
          } else if (effEmotion === 'determined') {
            ctx.strokeStyle = 'rgba(232, 197, 71, 0.65)';
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.arc(cx + emo.dx, cy - 12 + emo.dy, 11.5, -Math.PI * 0.8, -Math.PI * 0.2);
            ctx.stroke();
          }

        } else if (prop.kind === 'flag_stack') {
          // Bàn tre xếp cờ mới may
          ctx.fillStyle = 'rgba(0,0,0,0.35)';
          ctx.fillRect(prop.x + 3, prop.y + prop.h - 8, prop.w, 12);
          ctx.fillStyle = '#4A3320';
          for (const lx of [prop.x + 4, prop.x + prop.w - 9]) ctx.fillRect(lx, cy, 5, prop.h / 2 + 2);
          ctx.fillStyle = '#9C7448';
          ctx.fillRect(prop.x - 2, cy - 6, prop.w + 4, 14);
          ctx.fillStyle = '#B98F5C';
          ctx.fillRect(prop.x - 2, cy - 6, prop.w + 4, 4);
          for (let k = 0; k < 2; k++) {
            const sx = prop.x + 4 + k * (prop.w / 2);
            for (let layer = 0; layer < 3; layer++) {
              ctx.fillStyle = layer % 2 ? '#B8251E' : '#D6342A';
              ctx.fillRect(sx, cy - 11 - layer * 4, prop.w / 2 - 10, 5);
            }
          }
          drawStarFlag(ctx, cx + 2, cy - 6, 28, 17, timeSec * 5);
        } else if (prop.kind === 'flagpole') {
          // Bệ đá hai bậc và cột cờ cao
          const base = cy + prop.h / 2;
          ctx.fillStyle = 'rgba(0,0,0,0.3)';
          ctx.beginPath();
          ctx.ellipse(cx, base, prop.w * 0.6, 9, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#8D8272';
          ctx.fillRect(cx - prop.w * 0.42, base - 9, prop.w * 0.84, 9);
          ctx.fillStyle = '#B3A68D';
          ctx.fillRect(cx - prop.w * 0.27, base - 18, prop.w * 0.54, 9);
          ctx.strokeStyle = '#D8CDB4';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(cx, base - 18);
          ctx.lineTo(cx, prop.y - 40);
          ctx.stroke();
          drawStarFlag(ctx, cx, prop.y - 6, 38, 24, timeSec * 5);
          ctx.fillStyle = '#F2C86A';
          ctx.beginPath();
          ctx.arc(cx, prop.y - 50, 3.5, 0, Math.PI * 2);
          ctx.fill();
        } else if (prop.kind === 'distract') {
          // Metallic trash bin / bucket distraction prop
          ctx.fillStyle = 'rgba(0,0,0,0.42)';
          ctx.beginPath();
          ctx.ellipse(cx, cy + 12, 13, 5, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#52595E';
          ctx.fillRect(prop.x + 5, prop.y + 6, prop.w - 10, prop.h - 10);
          ctx.fillStyle = '#7C868D';
          ctx.fillRect(prop.x + 3, prop.y + 4, prop.w - 6, 6);
          ctx.strokeStyle = '#D49B42';
          ctx.lineWidth = 1.2;
          ctx.strokeRect(prop.x + 5, prop.y + 6, prop.w - 10, prop.h - 10);
        } else if (prop.kind === 'secret_door') {
          const unlocked = Boolean(st.flags.sideQuest_CipherSolved);
          ctx.fillStyle = unlocked ? '#3E573B' : '#3B2822';
          ctx.fillRect(prop.x, prop.y, prop.w, prop.h);
          ctx.strokeStyle = unlocked ? '#E8C547' : '#B8251E';
          ctx.lineWidth = 2;
          ctx.strokeRect(prop.x, prop.y, prop.w, prop.h);
          ctx.fillStyle = unlocked ? '#E8C547' : '#D49B42';
          ctx.font = 'bold 12px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(unlocked ? '★' : '⚿', cx, cy + 4);
        } else {
          ctx.fillStyle = prop.kind === 'secret' ? '#362D23' : '#4A3F32';
          ctx.fillRect(prop.x, prop.y, prop.w, prop.h);
          ctx.strokeStyle = prop.kind === 'secret' ? '#D49B42' : '#9E9382';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(prop.x, prop.y, prop.w, prop.h);
          // Flickering tea-house cipher lamp effect
          if (prop.id === 'rap_sq_cipher') {
            const flick = 0.25 + Math.abs(Math.sin(timeSec * 7.8) * Math.cos(timeSec * 3.1)) * 0.45;
            const lamp = ctx.createRadialGradient(cx, cy, 4, cx, cy, 42);
            lamp.addColorStop(0, `rgba(245, 210, 110, ${flick})`);
            lamp.addColorStop(1, 'rgba(245, 210, 110, 0)');
            ctx.fillStyle = lamp;
            ctx.beginPath();
            ctx.arc(cx, cy, 42, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Courier 60px safe-zone visual ring
        if (prop.id === 'p2_sq_courier') {
          ctx.strokeStyle = 'rgba(123, 184, 117, 0.48)';
          ctx.setLineDash([5, 4]);
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(cx, cy, 60, 0, Math.PI * 2);
          ctx.stroke();
          ctx.setLineDash([]);
        }

        if (isNear || hoveredTargetIdRef.current === prop.id) {
          ctx.strokeStyle = hoveredTargetIdRef.current === prop.id ? '#F6D155' : '#EAE2D0';
          ctx.lineWidth = hoveredTargetIdRef.current === prop.id ? 2.5 : 2;
          ctx.strokeRect(prop.x - 3, prop.y - 3, prop.w + 6, prop.h + 6);
        }
      }

      const isRallyScene =
        rm.id === 'ch2_nha_hat_lon' ||
        rm.id === 'ch3_xuat_quan' ||
        rm.id === 'ch3_phu_kham_sai' ||
        rm.id === 'ch3_ba_dinh';
      for (const npc of ambientNpcsRef.current) {
        const npcBob =
          npc.pauseTimer > 0 || npc.chatTimer > 0 || npc.def.role === 'poor'
            ? isRallyScene && npc.def.role !== 'poor'
              ? Math.sin(timeSec * 5.2 + npc.phase) * 0.9
              : 0
            : Math.sin(timeSec * (isRallyScene ? 9.5 : 8) + npc.phase) * (isRallyScene ? 1.8 : 1.4);
        drawAmbientNpc(ctx, npc.pos, npc.def, npcBob, {
          timeSec,
          phase: npc.phase,
          chatLine: npc.chatLine,
          isChatting: npc.chatTimer > 0,
          hasFlag: npc.hasFlag,
        });
      }

      if (noiseRippleRef.current) {
        const rip = noiseRippleRef.current;
        const t = rip.age / rip.duration;
        const maxR = rip.maxR ?? 220;
        const r = 16 + t * maxR;
        ctx.strokeStyle = `rgba(214, 52, 42, ${Math.max(0, 0.85 * (1 - t))})`;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(rip.x, rip.y, r, 0, Math.PI * 2);
        ctx.stroke();
      }

      const globalDetProg = Math.min(1, detectionTimerRef.current / DETECTION_GRACE_SECONDS);
      for (const g of guardsRef.current) {
        const poly = computeFlashlightPolygon(
          g.pos,
          g.facing,
          g.def.fovAngle,
          g.def.fovRange,
          rm.walls,
          20
        );
        if (poly.length > 2) {
          const rStart = Math.round(245 - globalDetProg * 21);
          const gStart = Math.round(224 - globalDetProg * 160);
          const bStart = Math.round(165 - globalDetProg * 117);
          const rMid = Math.round(212 + globalDetProg * 12);
          const gMid = Math.round(155 - globalDetProg * 105);
          const bMid = Math.round(66 - globalDetProg * 28);
          const coneGrad = ctx.createRadialGradient(g.pos.x, g.pos.y, 10, g.pos.x, g.pos.y, g.def.fovRange);
          coneGrad.addColorStop(0, `rgba(${rStart}, ${gStart}, ${bStart}, ${(0.45 + globalDetProg * 0.18).toFixed(2)})`);
          coneGrad.addColorStop(0.7, `rgba(${rMid}, ${gMid}, ${bMid}, ${(0.18 + globalDetProg * 0.14).toFixed(2)})`);
          coneGrad.addColorStop(1, `rgba(${rMid}, ${gMid}, ${bMid}, 0)`);
          ctx.fillStyle = coneGrad;
          ctx.beginPath();
          ctx.moveTo(poly[0].x, poly[0].y);
          for (let i = 1; i < poly.length; i++) {
            ctx.lineTo(poly[i].x, poly[i].y);
          }
          ctx.closePath();
          ctx.fill();

        }

        if (!drawCharacter(ctx, `guard_${g.def.kind}`, g.pos.x, g.pos.y, { flip: Math.cos(g.facing) < 0 })) {
          const step = gait(`${rm.id}:${g.def.id}`, g.pos.x, g.pos.y);
          const plain = g.def.kind === 'mat_tham';
          ctx.fillStyle = 'rgba(0,0,0,0.5)';
          ctx.beginPath();
          ctx.ellipse(g.pos.x, g.pos.y + 14, 11, 5, 0, 0, Math.PI * 2);
          ctx.fill();
          if (!drawSprite(ctx, spriteForGuard(g.def.kind), g.pos.x, g.pos.y, { t: timeSec, seed: g.def.id.length * 1.7, moving: step.moving, phase: step.phase, flip: Math.cos(g.facing) < 0, side: Math.abs(Math.cos(g.facing)) > 0.35 })) drawFigure(
            ctx,
            g.pos.x,
            g.pos.y,
            plain
              ? { coat: '#4C4338', hat: 'mu_phot', hatColor: '#1F1B17' }
              : { coat: '#535C3C', hat: 'mu_linh', hatColor: '#3A4128', rifle: true, torch: rm.isNight },
            { t: timeSec, seed: g.def.id.length * 1.7, moving: step.moving, phase: step.phase, dir: Math.cos(g.facing) < 0 ? -1 : 1 }
          );
        }

        // Multi-state Guard AI indicators
        if (g.state === 'smoke_break') {
          const wispY = (timeSec * 16) % 18;
          ctx.fillStyle = `rgba(215, 212, 204, ${Math.max(0.1, 0.55 - wispY / 28)})`;
          ctx.beginPath();
          ctx.arc(g.pos.x + 7 + Math.sin(timeSec * 4) * 3, g.pos.y - 12 - wispY, 3.2, 0, Math.PI * 2);
          ctx.arc(g.pos.x + 4 + Math.cos(timeSec * 3.5) * 4, g.pos.y - 18 - wispY * 0.7, 2.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#C9BEA8';
          ctx.font = 'bold 10px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText('~', g.pos.x, g.pos.y - 16);
        } else if (g.state === 'alert' || (g.alertTimer && g.alertTimer > 0 && g.state === 'investigate')) {
          ctx.fillStyle = '#D6342A';
          ctx.font = 'bold 16px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(g.state === 'alert' ? '!' : '?!', g.pos.x, g.pos.y - 18);
        } else if (g.state === 'lost_sight' || g.state === 'suspicious') {
          ctx.fillStyle = '#F2C14E';
          ctx.font = 'bold 14px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText('?', g.pos.x, g.pos.y - 18);
        } else if (dist(playerPosRef.current, g.pos) < g.def.fovRange * 1.15) {
          ctx.fillStyle = '#D49B42';
          ctx.font = 'bold 13px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText('?', g.pos.x, g.pos.y - 17);
        }
      }

      const px = playerPosRef.current.x;
      const py = playerPosRef.current.y;
      const facing = playerFacingRef.current;
      const curStance = lastReportedStanceRef.current;
      const isSneak = curStance === 'sneak';
      const isSprint = curStance === 'sprint' && isMoving;
      const stride = isMoving ? Math.sin(walkPhaseRef.current) : 0;
      const bob = isMoving ? Math.abs(Math.sin(walkPhaseRef.current)) * -2.6 : Math.sin(timeSec * 2.6) * 0.9;
      const squat = isSneak ? 2.4 : 0;
      const lean = 0;
      // Độ đổ người tiến dần tới mức chạy, để bấm hay nhả Shift không bị giật
      leanRef.current += ((isSprint ? 0.2 : 0.07) - leanRef.current) * 0.12;
      const sprintTilt = 0;
      const playerBlink = (timeSec % 3.4) > 3.26;

      // Footstep dust puffs
      for (const puff of footPuffsRef.current) {
        const pt = puff.age / puff.maxAge;
        ctx.fillStyle = rm.isNight
          ? `rgba(200, 185, 165, ${0.32 * (1 - pt)})`
          : `rgba(234, 226, 208, ${0.38 * (1 - pt)})`;
        ctx.beginPath();
        ctx.arc(puff.x, puff.y - pt * 4, puff.r * (0.6 + pt * 1.1), 0, Math.PI * 2);
        ctx.fill();
      }

      // Ground contact shadow + subtle ink-crimson rim halo
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.beginPath();
      ctx.ellipse(px, py + 14, isSprint ? 13 : 11.5, 5, 0, 0, Math.PI * 2);
      ctx.fill();

      const playerSkin =
        st.gender === 'nu' ? 'player_minh_nu_ao_dai'
        : st.chapter === 3 && getTexture('characters/player_minh_ch3_armband') ? 'player_minh_ch3_armband'
        : 'player_minh_nam';
      const playerSkinned = drawCharacter(ctx, playerSkin, px + lean, py + bob + squat, {
        flip: facing.x < -0.1,
        step: isMoving ? (Math.sin(walkPhaseRef.current) > 0 ? 1 : 2) : 0,
      });
      const hero =
        st.gender === 'nu'
          ? rm.id === 'ch3_ba_dinh' ? 'minh_nu_ao_dai' : st.chapter === 3 ? 'minh_nu_bang' : 'minh_nu'
          : st.chapter === 3 ? 'minh_nam_bang' : 'minh_nam';
      const heroSprite =
        !playerSkinned &&
        drawSprite(ctx, hero, px + lean, py + squat, {
          t: timeSec, seed: 0, moving: isMoving, phase: walkPhaseRef.current, flip: facing.x < -0.1,
          side: Math.abs(facing.x) > 0.35, lean: leanRef.current,
        });
      if (heroSprite && (st.flags.tookFlagCh3 || st.inventoryIds.includes('item_flag'))) {
        drawStarFlag(ctx, px + 12 + lean, py + 8, 20, 12, timeSec * 7);
      }
      if (!playerSkinned && !heroSprite) {
      // Dynamic flowing scarf / ribbon / áo dài hem trail (inspired by flowing graphic-novel silhouettes)
      const trail = scarfTrailRef.current;
      const isFemale = st.gender === 'nu';
      const isBaDinhNu = isFemale && rm.id === 'ch3_ba_dinh';
      ctx.strokeStyle = isBaDinhNu ? '#EAE2D0' : '#D6342A';
      ctx.lineWidth = isBaDinhNu ? 5.5 : 3.4;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.beginPath();
      ctx.moveTo(trail[0].x, trail[0].y + bob + squat);
      for (let i = 1; i < trail.length; i++) {
        ctx.lineTo(trail[i].x, trail[i].y + bob * 0.4);
      }
      ctx.stroke();

      // Apply slight forward lean tilt when sprinting
      ctx.save();
      if (sprintTilt !== 0) {
        ctx.translate(px, py + 12);
        ctx.rotate(sprintTilt);
        ctx.translate(-px, -(py + 12));
      }

      // Animated alternating legs
      ctx.fillStyle = '#181614';
      const legSwing = stride * (isSprint ? 5.5 : 3.2);
      ctx.fillRect(px - 6 + lean * 0.5, py + 8 + squat + Math.max(0, legSwing * 0.4), 4.5, 6 - squat * 0.4);
      ctx.fillRect(px + 1.5 + lean * 0.5, py + 8 + squat + Math.max(0, -legSwing * 0.4), 4.5, 6 - squat * 0.4);

      // Torso: nam mặc áo khoác vai vuông; nữ mặc áo cánh nâu thắt eo, vạt xòe (áo dài trắng ở Ba Đình)
      const coatColor = isBaDinhNu ? '#EAE2D0' : isFemale ? '#6B3F2A' : '#2C2A27';
      const torsoX = px + lean;
      const torsoY = py - 6 + bob + squat;
      const torsoH = 16 - squat * 0.4;
      ctx.fillStyle = coatColor;
      ctx.strokeStyle = rm.isNight ? 'rgba(214, 52, 42, 0.55)' : '#0B0A09';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      if (isFemale) {
        const hem = isBaDinhNu ? torsoH + 3 : torsoH;
        ctx.moveTo(torsoX - 5.5, torsoY);
        ctx.lineTo(torsoX + 5.5, torsoY);
        ctx.lineTo(torsoX + 4.5, torsoY + 7);
        ctx.lineTo(torsoX + 9.5, torsoY + hem);
        ctx.lineTo(torsoX - 9.5, torsoY + hem);
        ctx.lineTo(torsoX - 4.5, torsoY + 7);
        ctx.closePath();
      } else {
        ctx.rect(torsoX - 8, torsoY, 16, torsoH);
      }
      ctx.fill();
      ctx.stroke();
      if (isFemale) {
        // Thắt lưng vải
        ctx.fillStyle = '#B8251E';
        ctx.fillRect(torsoX - 4.8, torsoY + 6, 9.6, 2);
      }

      // Swinging arm + Chapter 3 red armband
      ctx.fillStyle = isBaDinhNu ? '#DFD6C2' : isFemale ? '#56311F' : '#201E1B';
      const armInset = isFemale ? 2 : 0;
      const armW = isFemale ? 2.6 : 3.2;
      ctx.fillRect(px - 10.5 + armInset + lean, py - 4 + bob + squat - stride * 2.2, armW, 9);
      ctx.fillRect(px + 7.5 - armInset + lean, py - 4 + bob + squat + stride * 2.2, armW, 9);
      if (st.chapter === 3) {
        ctx.fillStyle = '#B8251E';
        ctx.fillRect(px + 6.5 - armInset + lean, py - 1 + bob + squat + stride * 2.2, 4.5, 4.5);
      }
      // Carried Red Flag with Golden Star after taking flag in Chapter 3
      if (st.flags.tookFlagCh3 || st.inventoryIds.includes('item_flag')) {
        const flagWave = Math.sin(timeSec * 7.2) * 2.2 + (isMoving ? Math.sin(walkPhaseRef.current) * 1.4 : 0);
        const poleX = px + 10 + lean;
        const poleTopY = py - 24 + bob + squat;
        ctx.strokeStyle = '#9E7B4F';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(poleX, py + 4 + bob + squat);
        ctx.lineTo(poleX, poleTopY);
        ctx.stroke();
        ctx.fillStyle = '#D6342A';
        ctx.beginPath();
        ctx.moveTo(poleX, poleTopY);
        ctx.lineTo(poleX + 14, poleTopY + 1.5 + flagWave * 0.5);
        ctx.lineTo(poleX + 13, poleTopY + 9.5 + flagWave * 0.65);
        ctx.lineTo(poleX, poleTopY + 8.5);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#E8C547';
        ctx.beginPath();
        ctx.arc(poleX + 6.5, poleTopY + 4.5 + flagWave * 0.3, 1.9, 0, Math.PI * 2);
        ctx.fill();
      }

      // Head with subtle ink rim & directional blinking eyes
      const headX = px + lean * 1.15;
      const headY = py - 12.5 + bob + squat;
      if (isFemale) {
        const hairFlow = Math.sin(timeSec * 2.8) * 0.8 - facing.x * 2;
        ctx.fillStyle = '#18161A';
        ctx.beginPath();
        ctx.moveTo(headX - 9.5, headY - 2);
        ctx.quadraticCurveTo(headX - 12 + hairFlow, headY + 9, headX - 7 + hairFlow, headY + 15);
        ctx.lineTo(headX + 7 + hairFlow, headY + 15);
        ctx.quadraticCurveTo(headX + 12 + hairFlow, headY + 9, headX + 9.5, headY - 2);
        ctx.closePath();
        ctx.fill();
      }
      ctx.fillStyle = '#EAE2D0';
      ctx.beginPath();
      ctx.arc(headX, headY, 8.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#0B0A09';
      ctx.lineWidth = 1.5;
      ctx.stroke();

      // Stylized dark hair tuft / bangs swaying lightly
      const hairSway = Math.sin(timeSec * 3.1) * 1.2 - facing.x * 1.5;
      ctx.fillStyle = '#18161A';
      ctx.beginPath();
      if (isFemale) {
        // Ngôi giữa, hai mái ôm xuống má
        ctx.arc(headX, headY - 1.2, 9, Math.PI * 0.85, Math.PI * 2.15);
        ctx.quadraticCurveTo(headX + 3, headY - 6, headX, headY - 8);
        ctx.quadraticCurveTo(headX - 3, headY - 6, headX - 8, headY + 2.8);
        ctx.fill();
        ctx.beginPath();
        ctx.arc(headX - facing.x * 5, headY - 9.5, 3.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#D6342A';
        ctx.fillRect(headX - facing.x * 5 - 3.5, headY - 7.6, 7, 2);
      } else {
        ctx.arc(headX + hairSway * 0.3, headY - 2.2, 8.2, Math.PI * 0.95, Math.PI * 2.05);
        ctx.fill();
      }

      // Crisp directional eyes (hidden only when facing strongly upward)
      if (facing.y > -0.65) {
        const eyeOffX = facing.x * 2.4;
        const eyeOffY = facing.y * 1.2;
        if (playerBlink) {
          ctx.strokeStyle = '#181614';
          ctx.lineWidth = 1.2;
          ctx.beginPath();
          ctx.moveTo(headX + eyeOffX - 4, headY + eyeOffY + 0.5);
          ctx.lineTo(headX + eyeOffX - 1.5, headY + eyeOffY + 0.5);
          ctx.moveTo(headX + eyeOffX + 1.5, headY + eyeOffY + 0.5);
          ctx.lineTo(headX + eyeOffX + 4, headY + eyeOffY + 0.5);
          ctx.stroke();
        } else {
          // Dark ink eyes always (never red at night)
          ctx.fillStyle = '#181614';
          ctx.fillRect(headX + eyeOffX - 3.6, headY + eyeOffY - 0.6, 2.1, 2.6);
          ctx.fillRect(headX + eyeOffX + 1.5, headY + eyeOffY - 0.6, 2.1, 2.6);
        }
      }
      ctx.restore();
      }

      // Vertical Sprint Stamina Bar right beside player (5s run, 10s exhausted refill, max 5s partial refill)
      const stam = sprintStaminaRef.current;
      if (stam.value < 0.995 || stam.exhausted || isSprint) {
        const barW = 5;
        const barH = 28;
        const barX = px + 18;
        const barY = py - 16;
        const fillH = Math.max(0, Math.min(barH, barH * stam.value));
        const flashExhaust = stam.exhausted && Math.sin(timeSec * 12) > 0;
        ctx.fillStyle = 'rgba(11, 10, 9, 0.88)';
        ctx.fillRect(barX - 1, barY - 1, barW + 2, barH + 2);
        ctx.fillStyle = stam.exhausted
          ? flashExhaust
            ? '#FF6B5B'
            : '#B8251E'
          : stam.value < 0.3
          ? '#D49B42'
          : '#EAE2D0';
        ctx.fillRect(barX, barY + (barH - fillH), barW, fillH);
        ctx.strokeStyle = stam.exhausted ? '#D6342A' : '#D49B42';
        ctx.lineWidth = 0.9;
        ctx.strokeRect(barX - 1, barY - 1, barW + 2, barH + 2);
      }

      // Compute active objective screen position
      const objTarget = getActiveObjectiveTarget(rm, st);
      let targetScreenPos: Point | null = null;
      if (objTarget && !encounterOpenRef.current) {
        targetScreenPos = {
          x: (objTarget.x - px) * zoom + screenPx,
          y: (objTarget.y - py) * zoom + screenPy,
        };
      }

      // Phần thưởng mới nhận thì bung hạt tại chỗ người chơi
      const now = {
        room: rm.id,
        docs: st.unlockedDocs.length + st.foundSecrets.length + st.inventoryIds.length,
        posters: st.flags.postedWalls.length,
        flags: Object.values(st.flags).filter((v) => v === true).length,
      };
      const was = progressRef.current;
      if (!was || was.room !== now.room) {
        tankRetreatRef.current = st.flags.passedBarracksCh3 ? 1 : 0;
      } else {
        const gained = (a: number, b: number) => a > b && a - b <= 8;
        if (gained(now.posters, was.posters)) burst(particlesRef.current, 'paper', px, py);
        if (gained(now.docs, was.docs)) burst(particlesRef.current, 'star', px, py);
        else if (gained(now.flags, was.flags)) burst(particlesRef.current, 'spark', px, py);
      }
      progressRef.current = now;
      if (!st.flags.passedBarracksCh3) tankRetreatRef.current = 0;
      else if (!encounterOpenRef.current && tankRetreatRef.current < 1) {
        tankRetreatRef.current = Math.min(1, tankRetreatRef.current + dt / TANK_RETREAT_SECONDS);
      }
      stepParticles(ctx, particlesRef.current, dt);

      ctx.restore();

      // Clear Day vs Night lighting contrast (with progressive chapter gamma & ambush sight scaling)
      const inAmbush = isPlayerInAmbushZone(playerPosRef.current, rm.ambushZones);
      if (rm.isNight) {
        const fogR = computeFogRadius(rm, cfg.nightGamma, inAmbush) * zoom * 0.88;
        const fogGrad = ctx.createRadialGradient(screenPx, screenPy, fogR * 0.3, screenPx, screenPy, fogR * 1.15);
        fogGrad.addColorStop(0, 'rgba(0, 0, 0, 0)');
        fogGrad.addColorStop(0.55, 'rgba(6, 5, 5, 0.78)');
        fogGrad.addColorStop(0.88, 'rgba(4, 3, 3, 0.985)');
        fogGrad.addColorStop(1, 'rgba(3, 3, 3, 0.995)');
        ctx.fillStyle = fogGrad;
        ctx.fillRect(0, 0, w, h);
      } else {
        // Bright open daytime / dusk lighting with zero heavy darkening vignette
        if (rm.lightingMode === 'sunlit') {
          ctx.fillStyle = 'rgba(255, 224, 150, 0.09)';
          ctx.fillRect(0, 0, w, h);
        }
      }

      // Objective guidance arrow (drawn over fog layer so it stays legible in dark night rooms and clears HUD panels)
      if (objTarget && targetScreenPos && !encounterOpenRef.current) {
        const padX = 56;
        const padTop = 140;
        const padBot = 104;
        const inView =
          targetScreenPos.x > padX &&
          targetScreenPos.x < w - padX &&
          targetScreenPos.y > padTop &&
          targetScreenPos.y < h - padBot;

        if (inView) {
          const arrowBob = Math.sin(timeSec * 5.2) * 5;
          const ax = targetScreenPos.x;
          const ay = Math.max(82, targetScreenPos.y - 38 * (zoom / 1.95) + arrowBob);
          ctx.fillStyle = '#E8C547';
          ctx.strokeStyle = '#0B0A09';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(ax, ay + 14);
          ctx.lineTo(ax - 8.5, ay);
          ctx.lineTo(ax + 8.5, ay);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
        } else {
          const angle = Math.atan2(targetScreenPos.y - screenPy, targetScreenPos.x - screenPx);
          const dx = Math.cos(angle);
          const dy = Math.sin(angle);
          const tX = dx !== 0 ? (dx > 0 ? (w - padX - screenPx) / dx : (padX - screenPx) / dx) : 99999;
          const tY = dy !== 0 ? (dy > 0 ? (h - padBot - screenPy) / dy : (padTop - screenPy) / dy) : 99999;
          const tEdge = Math.min(tX, tY);
          let ex = Math.max(padX, Math.min(w - padX, screenPx + dx * tEdge));
          let ey = Math.max(padTop, Math.min(h - padBot, screenPy + dy * tEdge));
          // Keep clear of top-right objectives panel
          if (w >= 640 && ex > w - 390 && ey < 205) {
            ey = 205;
          }
          const pulse = 1 + Math.sin(timeSec * 5.5) * 0.12;
          ctx.save();
          ctx.translate(ex, ey);
          ctx.rotate(angle);
          ctx.scale(pulse, pulse);
          ctx.fillStyle = '#E8C547';
          ctx.strokeStyle = '#0B0A09';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(14, 0);
          ctx.lineTo(-10, -9);
          ctx.lineTo(-6, 0);
          ctx.lineTo(-10, 9);
          ctx.closePath();
          ctx.fill();
          ctx.stroke();
          ctx.restore();
          const meters = Math.max(1, Math.round(dist({ x: px, y: py }, objTarget) / 24));
          ctx.fillStyle = '#E8C547';
          ctx.font = 'bold 10px "JetBrains Mono", monospace';
          ctx.textAlign = 'center';
          ctx.fillText(`${meters}m`, ex, ey + 20);
        }
      }

      // Live-only circular minimap sight circle (NO persistent fog-of-war memory!)
      const sightWorldR = computeMinimapSightRadius(rm, cfg.nightGamma, inAmbush);

      const mmCanvas = minimapCanvasRef?.current;
      if (mmCanvas && screenRef.current === 'playing' && !encounterOpenRef.current) {
        const mctx = mmCanvas.getContext('2d');
        if (mctx) {
          const mw = mmCanvas.width;
          const mh = mmCanvas.height;
          const mcx = mw / 2;
          const mcy = mh / 2;
          const mr = mw / 2 - 2;
          const scale = 0.145;
          const liveScreenR = Math.min(mr - 2, sightWorldR * scale);
          mctx.clearRect(0, 0, mw, mh);
          mctx.save();
          mctx.beginPath();
          mctx.arc(mcx, mcy, mr, 0, Math.PI * 2);
          mctx.clip();
          // Pitch black base — areas outside live sight return immediately to darkness
          mctx.fillStyle = '#060505';
          mctx.fillRect(0, 0, mw, mh);

          // Clip visible terrain strictly to current live sight circle
          mctx.save();
          mctx.beginPath();
          mctx.arc(mcx, mcy, liveScreenR, 0, Math.PI * 2);
          mctx.clip();

          // Live floor inside sight radius
          mctx.fillStyle = rm.isNight ? '#241F1A' : '#4D4234';
          mctx.fillRect(mcx - liveScreenR, mcy - liveScreenR, liveScreenR * 2, liveScreenR * 2);

          // Water bodies inside live sight radius
          if (rm.scenery) {
            mctx.fillStyle = rm.isNight ? '#193545' : '#2C637C';
            for (const s of rm.scenery) {
              if (s.kind !== 'river') continue;
              mctx.fillRect(mcx + (s.x - px) * scale, mcy + (s.y - py) * scale, Math.max(2, s.w * scale), Math.max(2, s.h * scale));
            }
          }

          // Walls visible only inside live sight radius
          mctx.fillStyle = rm.isNight ? '#5C5246' : '#8A7B64';
          for (const wall of rm.walls) {
            if (st.flags.passedBarracksCh3 && isTankWall(wall)) continue;
            mctx.fillRect(mcx + (wall.x - px) * scale, mcy + (wall.y - py) * scale, Math.max(2, wall.w * scale), Math.max(2, wall.h * scale));
          }

          // Doors & distract props inside live sight radius
          for (const prop of rm.props) {
            if (prop.kind === 'door') {
              mctx.fillStyle = '#D49B42';
              mctx.fillRect(mcx + (prop.x - px) * scale, mcy + (prop.y - py) * scale, 4, 4);
            } else if (prop.kind === 'distract') {
              mctx.fillStyle = '#8FA3B0';
              mctx.fillRect(mcx + (prop.x - px) * scale, mcy + (prop.y - py) * scale, 3, 3);
            }
          }

          // Guards shown ONLY when currently inside live sight radius
          for (const g of guardsRef.current) {
            if (dist(g.pos, { x: px, y: py }) <= sightWorldR) {
              mctx.fillStyle = g.state === 'smoke_break' ? '#A89F91' : '#D6342A';
              mctx.beginPath();
              mctx.arc(mcx + (g.pos.x - px) * scale, mcy + (g.pos.y - py) * scale, 3.1, 0, Math.PI * 2);
              mctx.fill();
            }
          }
          mctx.restore();

          // Soft sight boundary ring showing live vision drop-off
          mctx.strokeStyle = rm.isNight ? 'rgba(212, 155, 66, 0.35)' : 'rgba(234, 226, 208, 0.25)';
          mctx.lineWidth = 1.2;
          mctx.beginPath();
          mctx.arc(mcx, mcy, liveScreenR, 0, Math.PI * 2);
          mctx.stroke();

          // Secret cipher door ping when sideQuest_CipherSolved is unlocked
          if (st.flags.sideQuest_CipherSolved) {
            const secretDoor = rm.props.find((p) => p.id === 'secret_door_cipher');
            if (secretDoor) {
              const sx = (secretDoor.x + secretDoor.w / 2 - px) * scale;
              const sy = (secretDoor.y + secretDoor.h / 2 - py) * scale;
              const sd = Math.hypot(sx, sy);
              const sClamp = sd > mr - 8 ? (mr - 8) / sd : 1;
              mctx.fillStyle = '#7BB875';
              mctx.beginPath();
              mctx.arc(mcx + sx * sClamp, mcy + sy * sClamp, 3.2, 0, Math.PI * 2);
              mctx.fill();
            }
          }

          // Objective ping (clamped to rim if far)
          if (objTarget) {
            const ox = (objTarget.x - px) * scale;
            const oy = (objTarget.y - py) * scale;
            const od = Math.hypot(ox, oy);
            const clamped = od > mr - 8 ? (mr - 8) / od : 1;
            mctx.fillStyle = '#E8C547';
            mctx.beginPath();
            mctx.arc(mcx + ox * clamped, mcy + oy * clamped, 3.5 + Math.sin(timeSec * 6) * 0.6, 0, Math.PI * 2);
            mctx.fill();
          }

          // Player facing cone + center dot
          const fAng = Math.atan2(facing.y, facing.x);
          mctx.fillStyle = 'rgba(232, 197, 71, 0.25)';
          mctx.beginPath();
          mctx.moveTo(mcx, mcy);
          mctx.arc(mcx, mcy, 15, fAng - 0.55, fAng + 0.55);
          mctx.closePath();
          mctx.fill();
          mctx.fillStyle = '#EAE2D0';
          mctx.beginPath();
          mctx.arc(mcx, mcy, 3.2, 0, Math.PI * 2);
          mctx.fill();

          // Soft circular perimeter edge fade
          const mmEdge = mctx.createRadialGradient(mcx, mcy, mr * 0.72, mcx, mcy, mr);
          mmEdge.addColorStop(0, 'rgba(6, 5, 5, 0)');
          mmEdge.addColorStop(1, 'rgba(6, 5, 5, 0.92)');
          mctx.fillStyle = mmEdge;
          mctx.fillRect(0, 0, mw, mh);

          mctx.restore();
        }
      }

      // Diagonal ink-crimson / sunlit atmospheric shafts
      if (!rm.isNight) {
        ctx.save();
        ctx.globalAlpha = 0.08 + Math.sin(timeSec * 0.7) * 0.025;
        ctx.fillStyle = rm.lightingMode === 'sunlit' ? '#F5C469' : '#D65A4F';
        const sunX = w * 0.9;
        const sunY = -h * 0.12;
        const reach = Math.hypot(w, h) * 1.15;
        // góc (so với phương ngang) và độ xoè của từng tia
        [[1.75, 0.07], [2.12, 0.11], [2.5, 0.08]].forEach(([angle, spread], i) => {
          const a0 = angle + Math.sin(timeSec * 0.22 + i * 2) * 0.035;
          const shaft = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, reach);
          shaft.addColorStop(0, ctx.fillStyle as string);
          shaft.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.save();
          ctx.fillStyle = shaft;
          ctx.globalAlpha *= 1.9;
          ctx.beginPath();
          ctx.moveTo(sunX, sunY);
          ctx.lineTo(sunX + Math.cos(a0 - spread) * reach, sunY + Math.sin(a0 - spread) * reach);
          ctx.lineTo(sunX + Math.cos(a0 + spread) * reach, sunY + Math.sin(a0 + spread) * reach);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        });
        const glow = ctx.createRadialGradient(sunX, sunY, 0, sunX, sunY, h * 0.75);
        glow.addColorStop(0, 'rgba(255, 236, 180, 0.9)');
        glow.addColorStop(1, 'rgba(255, 236, 180, 0)');
        ctx.globalAlpha = 0.28;
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }

      // Drifting crimson embers, autumn petals & ash flecks (inspired by graphic-novel atmosphere)
      const isCelebration = rm.id === 'ch3_dem_19_8' || rm.id === 'ch3_ba_dinh';
      for (const p of dustRef.current) {
        const gust = Math.sin(timeSec * p.freq + p.phase) + 0.5 * Math.sin(timeSec * p.freq * 2.3 + p.phase * 3);
        const driftX = (((p.x + timeSec * p.v * p.drift + gust * p.sway) % w) + w) % w;
        const driftY = rm.isNight
          ? (h - ((p.y + timeSec * p.v * 1.1) % h))
          : ((p.y + timeSec * p.v * 0.95) % h);
        const alpha = 0.28 + 0.35 * ((Math.sin(timeSec * 2.2 + p.phase) + 1) * 0.5);
        if (p.kind === 'crimson' || (isCelebration && p.kind === 'petal')) {
          ctx.save();
          ctx.translate(driftX, driftY);
          ctx.rotate(timeSec * p.spin + p.phase);
          ctx.fillStyle = `rgba(214, 52, 42, ${alpha * (isCelebration ? 1.15 : 0.85)})`;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.s * 2.3, p.s * 1.05, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else if (!rm.isNight && p.kind === 'petal') {
          ctx.save();
          ctx.translate(driftX, driftY);
          ctx.rotate(timeSec * p.spin + p.phase);
          ctx.fillStyle = `rgba(232, 197, 71, ${alpha * 0.78})`;
          ctx.beginPath();
          ctx.ellipse(0, 0, p.s * 1.9, p.s * 0.9, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        } else {
          ctx.fillStyle = rm.isNight
            ? `rgba(234, 226, 208, ${alpha * 0.55})`
            : `rgba(245, 224, 165, ${alpha * 0.45})`;
          ctx.fillRect(driftX, driftY, p.s * 1.2, p.s * 1.2);
        }
      }

      if (rm.isNight && nearestGuardDist < 360) {
        const intensity = Math.max(0.15, Math.min(1, 1 - nearestGuardDist / 360));
        const pulse = (Math.sin(timeSec * (4 + intensity * 6)) + 1) * 0.5;
        const danger = maxWarning > 0.65 || nearestGuardDist < 175;
        ctx.strokeStyle = danger
          ? `rgba(214, 52, 42, ${0.35 + pulse * 0.45})`
          : `rgba(234, 226, 208, ${0.15 + pulse * 0.2})`;
        ctx.lineWidth = danger ? 4 : 2;
        ctx.strokeRect(8, 8, w - 16, h - 16);
      }

      if (flashRef.current > 0) {
        flashRef.current = Math.max(0, flashRef.current - dt * 1.3);
        ctx.fillStyle = `rgba(184, 37, 30, ${flashRef.current * 0.55})`;
        ctx.fillRect(0, 0, w, h);
      }
      // Giấy đỏ vàng bay trên các quảng trường ngày khởi nghĩa
      if (rm.id === 'ch3_xuat_quan' || rm.id === 'ch3_phu_kham_sai' || rm.id === 'ch3_ba_dinh') {
        for (let i = 0; i < 46; i++) {
          const fall = (timeSec * (0.06 + (i % 5) * 0.012) + i * 0.137) % 1;
          ctx.fillStyle = i % 3 === 0 ? 'rgba(246, 209, 85, 0.85)' : 'rgba(214, 52, 42, 0.8)';
          const fx = (i * 211 + Math.sin(timeSec * 1.3 + i) * 26) % w;
          ctx.fillRect(fx, fall * h, 4, 3 + Math.abs(Math.sin(timeSec * 7 + i)) * 4);
        }
      }

      // Brighten from pure black overlay during New Game cinematic intro
      if (introPhaseRef.current === 'brighten_zoom_character' && introBrightenProg < 1) {
        ctx.fillStyle = `rgba(0, 0, 0, ${Math.max(0, 1 - introBrightenProg).toFixed(3)})`;
        ctx.fillRect(0, 0, w, h);
      }
    };

    const tick = (now: number) => {
      const timeSec = now / 1000;

      const w = window.innerWidth;
      const h = window.innerHeight;

      // Chỉ giảm nhịp vẽ khi cảnh bị che (tạm dừng, bảng phủ màn hình); lúc thoại vẫn vẽ đủ
      const isPausedOrModal =
        screenRef.current !== 'playing' && screenRef.current !== 'title' ||
        (encounterOpenRef.current && !dialogueOpenRef.current);

      if (isPausedOrModal && now - lastStaticDraw < 80) {
        rafId = window.requestAnimationFrame(tick);
        return;
      }
      lastStaticDraw = now;
      // dt tính từ lần vẽ trước để hiệu ứng không chạy chậm khi giảm nhịp
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      if (screenRef.current === 'title') {
        drawTitleDiorama(w, h, timeSec);
      } else {
        drawGameplay(w, h, dt, timeSec);
      }

      // Rung màn hình khi bị phát hiện
      const canvas = canvasRef.current;
      if (canvas) {
        shakeRef.current = Math.max(0, shakeRef.current - dt);
        const k = window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : shakeRef.current * 18;
        canvas.style.transform = k ? `translate(${(Math.random() - 0.5) * k}px, ${(Math.random() - 0.5) * k}px)` : '';
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  const findTargetAtClientPoint = (clientX: number, clientY: number): ActivePromptTarget | null => {
    if (screenRef.current !== 'playing' || encounterOpenRef.current) return null;
    const w = window.innerWidth;
    const h = window.innerHeight;
    const zoom = getCameraZoom(w, h);
    const wx = (clientX - w / 2) / zoom + playerPosRef.current.x;
    const wy = (clientY - h / 2) / zoom + playerPosRef.current.y;
    const rm = roomRef.current;
    const st = stateRef.current;
    // Bấm chuột chỉ ăn khi đứng sát mép đồ vật hoặc người
    const maxInteractDist = 48;
    const reach = (r: { x: number; y: number; w: number; h: number }) => {
      const p = playerPosRef.current;
      return Math.hypot(p.x - Math.max(r.x, Math.min(p.x, r.x + r.w)), p.y - Math.max(r.y, Math.min(p.y, r.y + r.h)));
    };

    for (const spot of rm.posterSpots) {
      if (st.flags.postedWalls.includes(spot.id)) continue;
      if (wx >= spot.x - 10 && wx <= spot.x + spot.w + 10 && wy >= spot.y - 10 && wy <= spot.y + spot.h + 10) {
        const cx = spot.x + spot.w / 2;
        const cy = spot.y + spot.h / 2;
        if (reach(spot) <= maxInteractDist) {
          return { type: 'poster', id: spot.id, label: `Dán truyền đơn: ${spot.label}`, poster: spot };
        }
      }
    }

    for (const prop of rm.props) {
      if (prop.id === 'bab_tanks' && st.flags.passedBarracksCh3 && tankRetreatRef.current >= 1) continue;
        if (prop.id === 'bd_beggar' && !st.flags.sharedTaroCh1) continue;
      if (prop.id === 'bd_child' && !st.flags.helpedChildCh3) continue;
      if (wx >= prop.x - 10 && wx <= prop.x + prop.w + 10 && wy >= prop.y - 10 && wy <= prop.y + prop.h + 10) {
        const cx = prop.x + prop.w / 2;
        const cy = prop.y + prop.h / 2;
        if (reach(prop) <= maxInteractDist) {
          return { type: 'prop', id: prop.id, label: prop.label, prop };
        }
      }
    }
    return null;
  };

  return (
    <canvas
      ref={canvasRef}
      data-testid="game-canvas"
      onPointerMove={(e) => {
        const hit = findTargetAtClientPoint(e.clientX, e.clientY);
        hoveredTargetIdRef.current = hit?.id ?? null;
        e.currentTarget.style.cursor = hit ? 'pointer' : 'default';
      }}
      onPointerLeave={() => {
        hoveredTargetIdRef.current = null;
      }}
      onClick={(e) => {
        soundEngine.unlock();
        const hit = findTargetAtClientPoint(e.clientX, e.clientY);
        if (hit) {
          if (hit.prop?.kind === 'distract') {
            triggerDistractProp(hit.prop);
          } else {
            callbacksRef.current.onPlayerPosCommit({ ...playerPosRef.current });
            callbacksRef.current.onInteract(hit);
          }
        }
      }}
      className="fixed inset-0 w-full h-full block"
    />
  );
};
