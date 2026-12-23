import { SideQuestBar, useFreshQuests } from './SideQuestBar';
import React, { useEffect, useRef, useState } from 'react';
import { Backpack, BookOpen, Map as MapIcon, Pause, SkipForward, Newspaper } from 'lucide-react';
import {
  GameStateSnapshot,
  MoveStance,
  ObjectiveEntry,
  Point,
  RoomDef,
  SettingsState,
} from '../types/game';
import { ActivePromptTarget } from './CanvasStage';
import { MAX_ESCAPES, roomNeedsNoiseMeter } from '../engine/stealth';
import { soundEngine } from '../audio/soundEngine';

// Touch buttons replay the PC keys, so both platforms share one code path.
const sendKey = (type: 'keydown' | 'keyup', code: string) =>
  window.dispatchEvent(new KeyboardEvent(type, { code }));
const tapKey = (code: string) => {
  sendKey('keydown', code);
  sendKey('keyup', code);
};

interface HudOverlayProps {
  room: RoomDef;
  gameState: GameStateSnapshot;
  settings: SettingsState;
  objectives: ObjectiveEntry[];
  nearbyTarget: ActivePromptTarget | null;
  ambientToast: string | null;
  noiseLevel?: number;
  detectionProgress?: number; // 0..1 (fills over 0.5s before an escape is spent)
  moveStance?: MoveStance;
  pastingLabel: string | null;
  pastingProgress: number; // 0..1
  encounterOpen: boolean;
  minimapCanvasRef?: React.RefObject<HTMLCanvasElement | null>;
  onTriggerInteract: (target: ActivePromptTarget) => void;
  onOpenPause: () => void;
  onOpenNews: () => void;
  onSkipMap?: () => void;
  onJoystickChange: (vec: Point) => void;
}

export const HudOverlay: React.FC<HudOverlayProps> = ({
  room,
  gameState,
  settings,
  objectives,
  nearbyTarget,
  ambientToast,
  noiseLevel = 0,
  detectionProgress = 0,
  moveStance = 'walk',
  pastingLabel,
  pastingProgress,
  encounterOpen,
  minimapCanvasRef,
  onTriggerInteract,
  onOpenPause,
  onOpenNews,
  onSkipMap,
  onJoystickChange,
}) => {
  const joyRef = useRef<HTMLDivElement | null>(null);
  const [knobOffset, setKnobOffset] = useState<Point>({ x: 0, y: 0 });
  const [sneaking, setSneaking] = useState(false);
  const [joyRunning, setJoyRunning] = useState(false);

  // Track completed objectives so they animate strikethrough -> fade out -> disappear
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);
  const [fadingIds, setFadingIds] = useState<string[]>([]);
  const seenCompletedRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    setDismissedIds([]);
    setFadingIds([]);
    seenCompletedRef.current = new Set();
  }, [room.id]);

  useEffect(() => {
    const timers: number[] = [];
    for (const obj of objectives) {
      if (obj.completed && !seenCompletedRef.current.has(obj.id)) {
        seenCompletedRef.current.add(obj.id);
        setFadingIds((prev) => (prev.includes(obj.id) ? prev : [...prev, obj.id]));
        const t = window.setTimeout(() => {
          setDismissedIds((prev) => (prev.includes(obj.id) ? prev : [...prev, obj.id]));
          setFadingIds((prev) => prev.filter((id) => id !== obj.id));
        }, 1450);
        timers.push(t);
      }
    }
    return () => {
      timers.forEach((id) => window.clearTimeout(id));
    };
  }, [objectives]);

  const visibleObjectives = objectives.filter(
    (o) => !dismissedIds.includes(o.id) && (!o.completed || fadingIds.includes(o.id))
  );

  const showTouch = settings.touchControlsEnabled;
  const freshQuests = useFreshQuests(gameState, encounterOpen);

  // Sneak is a toggle holding Ctrl; dragging the joystick past its ring holds Shift
  useEffect(() => {
    if (!showTouch || encounterOpen || !sneaking) return;
    sendKey('keydown', 'ControlLeft');
    return () => {
      sendKey('keyup', 'ControlLeft');
    };
  }, [showTouch, encounterOpen, sneaking]);

  useEffect(() => {
    if (!showTouch || encounterOpen || !joyRunning) return;
    sendKey('keydown', 'ShiftLeft');
    return () => {
      sendKey('keyup', 'ShiftLeft');
    };
  }, [showTouch, encounterOpen, joyRunning]);

  useEffect(() => {
    const reset = () => {
      setSneaking(false);
      setJoyRunning(false);
    };
    window.addEventListener('blur', reset);
    return () => window.removeEventListener('blur', reset);
  }, []);

  // The joystick and action buttons unmount while a panel is open: release them
  useEffect(() => {
    if (!encounterOpen) return;
    resetJoy();
  }, [encounterOpen]);

  const actionClass = (on: boolean) =>
    `w-16 h-12 rounded-md border text-xs font-semibold leading-tight touch-none ${
      on ? 'bg-[#B8251E] border-[#EAE2D0] text-[#EAE2D0]' : 'bg-[#0B0A09]/85 border-[#EAE2D0]/45 text-[#EAE2D0]'
    }`;

  const topButton = (label: string, Icon: typeof Pause, onPress: () => void) => (
    <button
      type="button"
      tabIndex={-1}
      aria-label={label}
      onClick={(e) => {
        e.currentTarget.blur();
        soundEngine.playUiClick();
        onPress();
      }}
      className="flex flex-col items-center justify-center gap-0.5 w-12 h-11 bg-[#0B0A09]/85 border border-[#EAE2D0]/30 text-[9px] text-[#EAE2D0]"
    >
      <Icon className="w-4 h-4" />
      {label}
    </button>
  );

  const objectiveList = (
    <ul className="space-y-1 text-xs">
      {visibleObjectives.map((obj) => {
        const isCompleting = obj.completed && fadingIds.includes(obj.id);
        return (
          <li
            key={obj.id}
            className={`flex items-start gap-2 ${
              isCompleting ? 'objective-fade-out text-[#9E9382]' : obj.mandatory ? 'text-[#EAE2D0]' : 'text-[#EAE2D0]/70'
            }`}
          >
            <span
              className="shrink-0 text-[#D49B42]"
              title={obj.mandatory ? 'Bắt buộc' : 'Tùy chọn'}
              aria-label={obj.mandatory ? 'Bắt buộc' : 'Tùy chọn'}
            >
              {obj.mandatory ? '◆' : '◇'}
            </span>
            <span className="relative flex-1 leading-snug">
              {obj.label}
              {isCompleting && (
                <span className="objective-strike-line absolute left-0 right-0 top-1/2 h-[1.5px] bg-[#E8C547]" />
              )}
            </span>
            <span className="font-mono-tabular shrink-0 text-[#D49B42]">
              {isCompleting ? '✓' : obj.progressText || ''}
            </span>
          </li>
        );
      })}
    </ul>
  );

  const handleJoyMove = (clientX: number, clientY: number) => {
    if (!joyRef.current) return;
    const rect = joyRef.current.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width * 0.38;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const d = Math.hypot(dx, dy);
    setJoyRunning(d > rect.width * 0.48); // finger near / beyond the outer ring
    if (d > maxR) {
      dx = (dx / d) * maxR;
      dy = (dy / d) * maxR;
    }
    setKnobOffset({ x: dx, y: dy });
    onJoystickChange({ x: dx / maxR, y: dy / maxR });
  };

  const resetJoy = () => {
    setJoyRunning(false);
    setKnobOffset({ x: 0, y: 0 });
    onJoystickChange({ x: 0, y: 0 });
  };

  return (
    <div className="fixed inset-0 z-20 pointer-events-none select-none">
      {/* Subtle crimson edge flash while being illuminated by guard flashlight */}
      {detectionProgress > 0.04 && !encounterOpen && (
        <div
          className="fixed inset-0 pointer-events-none transition-opacity duration-75"
          style={{
            boxShadow: `inset 0 0 ${Math.round(35 + detectionProgress * 75)}px rgba(214, 52, 42, ${(detectionProgress * 0.65).toFixed(2)})`,
          }}
        />
      )}

      {/* Top HUD Bar (on phones the dialogue box needs this space) */}
      {!(showTouch && encounterOpen) && (
      <div className="absolute top-3 inset-x-3 sm:top-5 sm:inset-x-5 flex flex-col gap-2">
        <div className="flex items-start justify-between gap-2 sm:gap-4">
          {/* Top-Left Location & Chapter */}
          <div className="min-w-0 sm:max-w-sm bg-[#0B0A09]/80 border-l-2 border-[#B8251E] px-3 py-1.5">
            <div className="text-[10px] font-mono-tabular uppercase tracking-wider text-[#D49B42] leading-tight">
              Chương {room.chapter} · {room.dateLabel}
              {gameState.freeRoamMode && <span className="text-[#7BB875]"> · Dạo Phố Tự Do</span>}
            </div>
            <div className="font-display font-bold text-sm sm:text-base text-[#EAE2D0] leading-tight mt-0.5">
              {room.title}
            </div>
            <div className="flex flex-wrap items-center gap-x-3 text-[11px] font-mono-tabular text-[#9E9382]">
              <span className={gameState.caughtCount >= MAX_ESCAPES - 1 ? 'text-[#D6342A] font-semibold' : ''}>
                Lượt thoát còn {Math.max(0, MAX_ESCAPES - gameState.caughtCount)}/{MAX_ESCAPES}
              </span>
              {gameState.flags.tookLeafletsCh1 && <span>Truyền đơn {gameState.leafletsRemaining}</span>}
            </div>
            <SideQuestBar gameState={gameState} fresh={freshQuests} />
          </div>

          {/* Top-Right Compact Controls (Lộ trình / Ký ức / Túi vải tucked cleanly inside Pause Menu) */}
          <div className="flex flex-col items-end gap-2.5 shrink-0 sm:max-w-[420px]">
            {showTouch ? (
              <div className="flex items-center gap-1 pointer-events-auto">
                {topButton('Lộ trình', MapIcon, () => tapKey('KeyM'))}
                {topButton('Ký ức', BookOpen, () => tapKey('KeyC'))}
                {topButton('Túi vải', Backpack, () => tapKey('KeyI'))}
                {topButton('Báo', Newspaper, onOpenNews)}
                {onSkipMap && topButton('Qua map', SkipForward, onSkipMap)}
                {topButton('Dừng', Pause, onOpenPause)}
              </div>
            ) : (
            <div className="flex items-center gap-1.5 pointer-events-auto">
              <button
                type="button"
                tabIndex={-1}
                aria-label="Lộ trình (M)"
                title="Lộ trình [M]"
                onClick={(e) => {
                  e.currentTarget.blur();
                  soundEngine.playUiClick();
                  tapKey('KeyM');
                }}
                className="flex items-center justify-center gap-1.5 px-2.5 py-2 bg-[#0B0A09]/70 text-xs text-[#EAE2D0] hover:text-[#E8C547] shrink-0"
              >
                <MapIcon className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">Lộ trình</span>
              </button>

              <button
                type="button"
                tabIndex={-1}
                aria-label="Đọc báo (B)"
                title="Đọc báo (B)"
                onClick={(e) => {
                  e.currentTarget.blur();
                  soundEngine.playUiClick();
                  onOpenNews();
                }}
                className="flex items-center justify-center gap-1.5 px-2.5 py-2 bg-[#0B0A09]/70 text-xs text-[#EAE2D0] hover:text-[#E8C547] shrink-0"
              >
                <Newspaper className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">Báo</span>
              </button>

              {onSkipMap && (
              <button
                type="button"
                tabIndex={-1}
                aria-label="Qua map sau và hoàn thành nhiệm vụ map hiện tại"
                title="Qua map sau (hoàn thành luôn nhiệm vụ map này)"
                onClick={(e) => {
                  e.currentTarget.blur();
                  soundEngine.playUiClick();
                  onSkipMap();
                }}
                className="hidden sm:flex items-center justify-center gap-1.5 px-2.5 py-2 bg-[#0B0A09]/70 text-xs text-[#9E9382] hover:text-[#E8C547] transition-colors shrink-0"
              >
                <SkipForward className="w-3.5 h-3.5 shrink-0" />
                <span className="whitespace-nowrap">Qua map</span>
              </button>
              )}

              <button
                type="button"
                tabIndex={-1}
                aria-label="Tạm dừng (Esc)"
                title="Tạm dừng [Esc] — Ký ức, Túi vải"
                onClick={(e) => {
                  e.currentTarget.blur();
                  soundEngine.playUiClick();
                  onOpenPause();
                }}
                className="flex items-center justify-center gap-1.5 min-w-[38px] min-h-[38px] sm:min-w-0 sm:min-h-0 px-2.5 py-2 bg-[#0B0A09]/90 border border-[#EAE2D0]/35 text-xs text-[#EAE2D0] hover:border-[#D49B42] shrink-0"
              >
                <Pause className="w-4 h-4 sm:w-3.5 sm:h-3.5 text-[#EAE2D0] shrink-0" />
                <span className="hidden sm:inline">Esc</span>
              </button>
            </div>
            )}

            {!showTouch && visibleObjectives.length > 0 && !encounterOpen && (
              <div className="bg-[#0B0A09]/80 px-3 py-2 w-full max-w-[320px]">{objectiveList}</div>
            )}
          </div>
        </div>

        {showTouch && visibleObjectives.length > 0 && !encounterOpen && (
          <div className="bg-[#0B0A09]/80 px-3 py-1.5 w-full max-w-[260px]">{objectiveList}</div>
        )}
      </div>
      )}

      {/* Circular Fog-of-War Minimap (desktop bottom-right) */}
      {!encounterOpen && (
        <div
          className={`absolute pointer-events-none ${
            showTouch
              ? `top-[62px] ${settings.leftHanded ? 'left-1/2' : 'right-3 sm:right-5'} w-[84px] h-[84px]`
              : 'bottom-4 right-4 w-[124px] h-[124px]'
          }`}
        >
          <div className="relative w-full h-full rounded-full border-2 border-[#D49B42]/55 bg-[#060505] shadow-[0_6px_22px_rgba(0,0,0,0.85)] overflow-hidden">
            <canvas
              ref={minimapCanvasRef}
              width={124}
              height={124}
              className="w-full h-full block"
              aria-label="Bản đồ nhỏ"
            />
            <span className="absolute top-1 left-1/2 -translate-x-1/2 text-[9px] font-mono-tabular text-[#E8C547]/90">B</span>
          </div>
        </div>
      )}

      {/* Stance & Acoustic Noise Meter Indicator (only on rooms with guards) */}
      {!encounterOpen && roomNeedsNoiseMeter(room) && (
        <div className={`absolute flex items-center gap-2.5 whitespace-nowrap ${
          showTouch ? 'bottom-3 left-1/2 -translate-x-1/2 scale-90' : 'bottom-4 left-4'
        } bg-[#0B0A09]/88 border border-[#EAE2D0]/20 px-3 py-1.5 text-xs font-mono-tabular`}>
          <span
            className={
              moveStance === 'sprint'
                ? 'text-[#E8C547] font-semibold'
                : moveStance === 'sneak'
                ? 'text-[#7AA874] font-semibold'
                : 'text-[#EAE2D0]/85'
            }
          >
            {moveStance === 'sprint' ? 'Chạy' : moveStance === 'sneak' ? 'Rón rén' : 'Đi bộ'}
          </span>
          <span className="text-[#EAE2D0]/25">|</span>
          <span
            className={
              noiseLevel >= 68
                ? 'text-[#D6342A] font-bold animate-pulse'
                : noiseLevel >= 40
                ? 'text-[#E8C547]'
                : 'text-[#7AA874]'
            }
          >
            {Math.round(noiseLevel)}%
          </span>
          <div className="relative w-20 h-2 bg-[#1F1C18] border border-[#EAE2D0]/15 overflow-hidden">
            <div
              className={`h-full transition-all duration-100 ${
                noiseLevel >= 68
                  ? 'bg-[#D6342A]'
                  : noiseLevel >= 40
                  ? 'bg-[#E8C547]'
                  : 'bg-[#7AA874]'
              }`}
              style={{ width: `${Math.min(100, Math.round(noiseLevel))}%` }}
            />
            <div
              className="absolute inset-y-0 w-[2px] bg-[#EAE2D0]/80"
              style={{ left: '68%' }}
              title="Ngưỡng lính nghe thấy (68%)"
            />
          </div>
          {detectionProgress > 0.02 && (
            <span className="text-[#D6342A] font-bold">
              · Bị soi {Math.round(detectionProgress * 100)}%
            </span>
          )}
        </div>
      )}

      {/* Ambient Notification / Hazard Whisper */}
      {ambientToast && !encounterOpen && (
        <div className="absolute max-sm:top-36 sm:bottom-20 left-1/2 -translate-x-1/2 bg-[#0B0A09]/92 border border-[#D49B42]/60 px-4 py-2 text-xs sm:text-sm text-[#EAE2D0] text-center max-w-[calc(100vw-24px)] sm:max-w-md shadow-lg">
          {ambientToast}
        </div>
      )}

      {/* Pasting Poster Progress Bar */}
      {pastingLabel && !encounterOpen && (
        <div
          className={`absolute left-1/2 -translate-x-1/2 bg-[#0B0A09]/95 border border-[#D49B42] px-5 py-3 w-72 text-center ${
            showTouch ? 'bottom-14' : 'bottom-24'
          }`}
        >
          <div className="text-xs text-[#EAE2D0] mb-2">{pastingLabel}</div>
          <div className="w-full h-2 bg-[#1F1C18]">
            <div
              className="h-full bg-[#B8251E] transition-all duration-75"
              style={{ width: `${Math.round(pastingProgress * 100)}%` }}
            />
          </div>
        </div>
      )}

      {/* Nearby Interaction Action Prompt */}
      {nearbyTarget && !encounterOpen && !pastingLabel && (
        <div
          className={`absolute left-1/2 -translate-x-1/2 pointer-events-auto ${
            showTouch ? 'bottom-14 max-w-[min(260px,calc(100vw-340px))]' : 'bottom-6 max-w-[calc(100vw-24px)]'
          }`}
        >
          <button
            type="button"
            onClick={() => onTriggerInteract(nearbyTarget)}
            className="px-3.5 sm:px-4 py-2.5 bg-[#0B0A09]/95 border border-[#D49B42] text-xs sm:text-sm text-[#EAE2D0] hover:bg-[#B8251E] transition-colors shadow-lg flex items-center max-w-full"
          >
            <span className="font-mono-tabular text-[#D49B42] mr-2 shrink-0">
              {showTouch ? '[Chạm]' : '[Click / E]'}
            </span>
            <span className={showTouch ? 'line-clamp-2 text-left' : 'truncate'}>{nearbyTarget.label}</span>
          </button>
        </div>
      )}

      {/* Virtual Joystick & Touch Buttons */}
      {showTouch && !encounterOpen && (
        <>
          <div
            ref={joyRef}
            style={{
              opacity: settings.joystickOpacity,
              transform: `scale(${settings.joystickSize})`,
              left: settings.leftHanded ? 'auto' : '16px',
              right: settings.leftHanded ? '16px' : 'auto',
            }}
            onPointerDown={(e) => {
              e.currentTarget.setPointerCapture(e.pointerId);
              handleJoyMove(e.clientX, e.clientY);
            }}
            onPointerMove={(e) => {
              if (e.buttons > 0) handleJoyMove(e.clientX, e.clientY);
            }}
            onPointerUp={resetJoy}
            onPointerCancel={resetJoy}
            className={`absolute bottom-4 origin-bottom w-28 h-28 rounded-full border-2 ${
              joyRunning ? 'border-[#E8C547]' : 'border-[#EAE2D0]/40'
            } bg-[#0B0A09]/60 pointer-events-auto touch-none flex items-center justify-center`}
          >
            <div
              style={{ transform: `translate(${knobOffset.x}px, ${knobOffset.y}px)` }}
              className="w-11 h-11 rounded-full bg-[#B8251E]/80 border border-[#EAE2D0]"
            />
          </div>

          <div
            style={{
              opacity: Math.max(0.75, settings.joystickOpacity),
              right: settings.leftHanded ? 'auto' : '16px',
              left: settings.leftHanded ? '16px' : 'auto',
            }}
            className="absolute bottom-4 grid grid-cols-1 gap-2 w-36 pointer-events-auto"
          >
            <button
              type="button"
              aria-pressed={sneaking}
              onClick={() => setSneaking((v) => !v)}
              className={actionClass(sneaking)}
            >
              Rón rén
            </button>
            <button
              type="button"
              disabled={!nearbyTarget}
              onClick={() => nearbyTarget && onTriggerInteract(nearbyTarget)}
              className="h-12 rounded-md bg-[#B8251E] border border-[#EAE2D0] text-sm font-bold text-[#EAE2D0] disabled:opacity-40"
            >
              Tương tác
            </button>
          </div>
        </>
      )}
    </div>
  );
};
