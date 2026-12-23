import React, { useEffect, useMemo, useState } from 'react';
import { formatText } from '../data/encounters';
import { evaluateKnockPattern, getTextDelayMs } from '../engine/stealth';
import {
  EncounterChoice,
  EncounterDef,
  GameStateSnapshot,
  SettingsState,
} from '../types/game';
import { PortraitArt } from './PortraitArt';
import { WavingFlag } from './CinematicArt';
import { soundEngine } from '../audio/soundEngine';

interface EncounterBoxProps {
  encounter: EncounterDef;
  gameState: GameStateSnapshot;
  settings: SettingsState;
  onChoiceResolved: (choice: EncounterChoice, nextTrust: number) => void;
  onClose: () => void;
  onSpecialSuccess: (mode: 'knock_code' | 'heartbeat_flag' | 'hoist_flag') => void;
  onSpecialFail: (reason: {
    title: string;
    detail: string;
    historicalNote: string;
    hint: string;
  }) => void;
}

export const EncounterBox: React.FC<EncounterBoxProps> = ({
  encounter,
  gameState,
  settings,
  onChoiceResolved,
  onClose,
  onSpecialSuccess,
  onSpecialFail,
}) => {
  const [stepId, setStepId] = useState(encounter.initialStepId);
  const [trustPoints, setTrustPoints] = useState(0);
  const [lineIndex, setLineIndex] = useState(0);
  const [revealedChars, setRevealedChars] = useState(0);
  const [feedbackLines, setFeedbackLines] = useState<string[] | null>(null);
  const [feedbackMood, setFeedbackMood] = useState<EncounterDef['steps'][string]['mood'] | null>(null);
  const [pendingClose, setPendingClose] = useState(false);

  // Special mode states: Knock Code
  const [knockIntervals, setKnockIntervals] = useState<number[]>([]);
  const [lastKnockAt, setLastKnockAt] = useState<number | null>(null);
  const [knockFeedback, setKnockFeedback] = useState<string | null>(null);

  // Special mode states: Heartbeat 17/8 Rally
  const [rallyPhase, setRallyPhase] = useState<0 | 1 | 2 | 3>(0); // 3 = Giant flag drop signal!

  // Special mode states: Hoist Flag at Phủ Khâm sai
  const [hoistProgress, setHoistProgress] = useState(0);

  useEffect(() => {
    setStepId(encounter.initialStepId);
    setTrustPoints(0);
    setLineIndex(0);
    setRevealedChars(0);
    setFeedbackLines(null);
    setFeedbackMood(null);
    setPendingClose(false);
    setKnockIntervals([]);
    setLastKnockAt(null);
    setKnockFeedback(null);
    setRallyPhase(0);
    setHoistProgress(0);
  }, [encounter.id]);

  const currentStep = encounter.steps[stepId] || Object.values(encounter.steps)[0];
  const activeLines = useMemo(() => {
    const raw = feedbackLines ?? currentStep.lines;
    return raw.map((l) => formatText(l, gameState));
  }, [feedbackLines, currentStep.lines, gameState]);

  const fullCurrentLine = activeLines[lineIndex] || '';
  const delayMs = getTextDelayMs(settings.textSpeed);

  // Nhân vật vẫn mấp máy một lúc kể cả khi chữ hiện tức thì
  const [talking, setTalking] = useState(false);
  useEffect(() => {
    setTalking(true);
    const id = window.setTimeout(() => setTalking(false), Math.min(3200, Math.max(800, fullCurrentLine.length * 36)));
    return () => window.clearTimeout(id);
  }, [fullCurrentLine]);

  // Typewriter effect
  useEffect(() => {
    if (delayMs === 0) {
      setRevealedChars(fullCurrentLine.length);
      return;
    }
    setRevealedChars(0);
    const stepSize = delayMs <= 12 ? 4 : delayMs <= 25 ? 3 : 2;
    const tickMs = Math.max(45, delayMs * 2);
    const id = window.setInterval(() => {
      setRevealedChars((prev) => {
        if (prev >= fullCurrentLine.length) {
          window.clearInterval(id);
          return prev;
        }
        soundEngine.playWhisperBlip(currentStep.portrait === 'chi_hanh' || currentStep.portrait === 'ba_ba' ? 370 : 280);
        return Math.min(fullCurrentLine.length, prev + stepSize);
      });
    }, tickMs);
    return () => window.clearInterval(id);
  }, [fullCurrentLine, delayMs, currentStep.portrait]);

  // Heartbeat rally timer when in specialMode === 'heartbeat_flag'
  useEffect(() => {
    if (encounter.specialMode !== 'heartbeat_flag') return;
    const hb = window.setInterval(() => {
      soundEngine.playHeartbeat();
    }, 900);
    const t1 = window.setTimeout(() => setRallyPhase(1), 2100);
    const t2 = window.setTimeout(() => setRallyPhase(2), 4500);
    const t3 = window.setTimeout(() => {
      setRallyPhase(3);
      soundEngine.playStampSuccess();
    }, 7000);
    return () => {
      window.clearInterval(hb);
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [encounter.id, encounter.specialMode]);

  const isLineFinished = revealedChars >= fullCurrentLine.length;
  const isAllLinesFinished = isLineFinished && lineIndex >= activeLines.length - 1;

  const advanceTextOrClose = () => {
    soundEngine.playUiClick();
    if (!isLineFinished) {
      setRevealedChars(fullCurrentLine.length);
      return;
    }
    if (lineIndex < activeLines.length - 1) {
      setLineIndex((i) => i + 1);
      return;
    }
    if (pendingClose) {
      onClose();
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'KeyE' || e.code === 'Space') {
        if (!isAllLinesFinished || pendingClose) {
          e.preventDefault();
          advanceTextOrClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const checkChoiceLocked = (choice: EncounterChoice): string | null => {
    if (choice.requiresDoc && !gameState.unlockedDocs.includes(choice.requiresDoc)) {
      return choice.lockedHint || 'Cần mở khóa tư liệu liên quan trước.';
    }
    if (choice.requiresSecret && !gameState.foundSecrets.includes(choice.requiresSecret)) {
      return choice.lockedHint || 'Cần khám phá chi tiết ẩn liên quan trước.';
    }
    if (choice.requiresItem && !gameState.inventoryIds.includes(choice.requiresItem)) {
      return choice.lockedHint || 'Không có vật phẩm cần thiết trong túi vải.';
    }
    return null;
  };

  const handleSelectChoice = (choice: EncounterChoice) => {
    const lockMsg = checkChoiceLocked(choice);
    if (lockMsg) return;

    soundEngine.playPaperRustle();
    const nextTrust = trustPoints + (choice.trustDelta ?? 0);
    if (choice.trustDelta) {
      setTrustPoints(nextTrust);
    }

    onChoiceResolved(choice, nextTrust);

    if (choice.failReason) {
      return; // Parent opens Game Over modal immediately
    }

    const nextStepId =
      choice.id === 'report_done'
        ? gameState.flags.postedWalls.length >= 5
          ? 'report_ok'
          : 'report_short'
        : choice.nextStepId;

    if (nextStepId && encounter.steps[nextStepId]) {
      setStepId(nextStepId);
      setFeedbackLines(null);
      setFeedbackMood(null);
      setLineIndex(0);
      return;
    }

    if (choice.completeEncounter) {
      // Check persuasion victory/retry check
      if (encounter.isPersuasion && encounter.requiredTrust) {
        const passed = nextTrust >= encounter.requiredTrust;
        const lines = passed
          ? encounter.trustSuccessLines || ['Đã thuyết phục thành công!']
          : encounter.trustFailLines || ['Cần thêm lý lẽ thuyết phục hơn.'];
        setFeedbackLines(lines);
        setFeedbackMood(passed ? 'hopeful' : 'tense');
        setLineIndex(0);
        setPendingClose(true);
        if (passed) soundEngine.playStampSuccess();
        return;
      }

      if (choice.resultLines && choice.resultLines.length > 0) {
        setFeedbackLines(choice.resultLines);
        setFeedbackMood(choice.resultMood || null);
        setLineIndex(0);
        setPendingClose(true);
        return;
      }

      onClose();
      return;
    }

    if (choice.resultLines && choice.resultLines.length > 0) {
      setFeedbackLines(choice.resultLines);
      setFeedbackMood(choice.resultMood || null);
      setLineIndex(0);
    }
  };

  const handleTapDoor = () => {
    const now = performance.now();
    soundEngine.playKnock(knockIntervals.length >= 4);
    if (lastKnockAt === null) {
      setLastKnockAt(now);
      setKnockFeedback('Tiếng thứ 1...');
      return;
    }
    const gap = now - lastKnockAt;
    const next = [...knockIntervals, gap];
    setLastKnockAt(now);
    setKnockIntervals(next);

    if (next.length >= 5) {
      const res = evaluateKnockPattern(next);
      if (res.valid) {
        soundEngine.playStampSuccess();
        setKnockFeedback('Ám hiệu chuẩn xác! Cánh cửa hé mở.');
        setStepId('identity');
        setLineIndex(0);
      } else {
        setKnockFeedback(res.reason || 'Sai nhịp, hãy thử gõ lại.');
        setKnockIntervals([]);
        setLastKnockAt(null);
      }
    } else {
      setKnockFeedback(`Đã gõ ${next.length + 1}/6 tiếng...`);
    }
  };

  const visibleChoices = currentStep.choices.filter((c) => !c.gender || c.gender === gameState.gender);

  // Hotkeys 1, 2, 3, 4 for rapid choice selection matching the 3-button layout
  useEffect(() => {
    const onChoiceKey = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      // special encounters only block hotkeys while their mini-game is on screen
      const inMiniGame = encounter.specialMode && !(encounter.specialMode === 'knock_code' && stepId !== 'knock');
      if (!isAllLinesFinished || pendingClose || inMiniGame) return;
      const num = parseInt(e.key, 10);
      if (!isNaN(num) && num >= 1 && num <= visibleChoices.length) {
        e.preventDefault();
        handleSelectChoice(visibleChoices[num - 1]);
      }
    };
    window.addEventListener('keydown', onChoiceKey);
    return () => window.removeEventListener('keydown', onChoiceKey);
  }, [isAllLinesFinished, pendingClose, encounter.specialMode, visibleChoices, handleSelectChoice]);

  const speakerDisplay = formatText(currentStep.speaker, gameState);
  const flavorDisplay = formatText(currentStep.flavorText, gameState);
  const mood = feedbackMood ?? currentStep.mood;

  return (
    <div
      role="dialog"
      aria-label={formatText(encounter.title, gameState)}
      className="fixed inset-x-0 bottom-0 z-30 px-2.5 pb-3 pt-16 sm:px-5 sm:pb-5 sm:pt-20 [@media(max-height:500px)]:!pt-10 [@media(max-height:500px)]:!pb-1 flex justify-center pointer-events-auto"
    >
      <div
        key={encounter.id}
        className="relative w-full max-w-5xl ink-panel text-[#EAE2D0] animate-dialogue-enter overflow-visible"
      >
        {/* Pop-out Character Portrait positioned on outer overflow-visible panel so mobile never clips it */}
        <div className="pointer-events-none absolute left-3 sm:left-5 -top-[44px] sm:-top-[66px] w-[88px] sm:w-[138px] [@media(max-height:500px)]:!-top-[36px] [@media(max-height:500px)]:!w-[72px] z-30">
          <div
            className={`w-[88px] h-[104px] sm:w-[138px] sm:h-[154px] [@media(max-height:500px)]:!w-[72px] [@media(max-height:500px)]:!h-[84px] border-2 bg-[#14110E] overflow-hidden shadow-[0_8px_22px_rgba(0,0,0,0.72)] transition-colors ${
              mood === 'hostile'
                ? 'border-[#D6342A] animate-crimson-rim'
                : mood === 'hopeful'
                ? 'border-[#D49B42] shadow-[0_0_18px_rgba(212,155,66,0.35)]'
                : mood === 'tears'
                ? 'border-[#8EA4B8]'
                : 'border-[#D9D0BD]'
            }`}
          >
            <PortraitArt
              portrait={currentStep.portrait}
              speaker={formatText(currentStep.speaker, gameState)}
              mood={mood}
              gender={gameState.gender}
              isSpeaking={!isLineFinished || talking}
            />
          </div>
        </div>

        {/* Top-Edge Flush Speaker Nameplate Tab ("Tên nv") directly right of popping portrait */}
        <div className="absolute left-[110px] sm:left-[170px] [@media(max-height:500px)]:!left-[94px] bottom-full z-20 flex items-end gap-2 max-w-[calc(100%-210px)] sm:max-w-[calc(100%-340px)]">
          <div className="px-3.5 sm:px-4 py-1 bg-[#B8251E] border-2 border-b-0 border-[#D9D0BD] font-display font-bold text-xs sm:text-sm text-[#EAE2D0] tracking-wide truncate shadow-[0_-4px_12px_rgba(0,0,0,0.45)]">
            {speakerDisplay}
          </div>
        </div>

        {/* Top-Right Compact Controls Tab flush on top border */}
        <div className="absolute right-2.5 sm:right-4 bottom-full z-20 flex items-center gap-2 text-xs font-mono-tabular">
          {encounter.isPersuasion && (
            <div className="px-2.5 py-1 bg-[#14110E] border-2 border-b-0 border-[#D49B42]/80 text-[#D49B42] font-semibold">
              Tin cậy: {trustPoints}/{encounter.requiredTrust ?? 5}
            </div>
          )}
          <button
            type="button"
            onClick={onClose}
            className="px-2.5 py-1 bg-[#14110E] border-2 border-b-0 border-[#D9D0BD]/80 text-[#9E9382] hover:text-[#EAE2D0] hover:border-[#EAE2D0] transition-colors"
          >
            Đóng [Esc]
          </button>
        </div>

        {/* Main Box Body */}
        <div className="relative px-3 pt-3 pb-3.5 sm:px-5 sm:pt-4 sm:pb-4 max-h-[68vh] overflow-y-auto sm:overflow-visible [@media(max-height:500px)]:!max-h-[calc(100dvh-44px)] [@media(max-height:500px)]:!overflow-y-auto [@media(max-height:500px)]:!pt-2 [@media(max-height:500px)]:!pb-2 ink-scroll">
          {/* Dialogue Text Block offset right of popping portrait */}
          <div className="pl-[98px] sm:pl-[156px] min-h-[70px] sm:min-h-[96px] [@media(max-height:500px)]:!pl-[82px] [@media(max-height:500px)]:!min-h-0 flex flex-col justify-between">
            <div>
              <div className="flex flex-wrap items-baseline justify-between gap-2 mb-1">
                <p className="text-[11px] sm:text-xs italic text-[#9E9382] truncate">
                  {flavorDisplay}
                </p>
              </div>
              <div
                onClick={advanceTextOrClose}
                className="text-sm sm:text-base leading-relaxed text-[#EAE2D0] cursor-pointer min-h-[48px] [@media(max-height:500px)]:!text-[13px] [@media(max-height:500px)]:!leading-snug [@media(max-height:500px)]:!min-h-0"
              >
                {fullCurrentLine.slice(0, revealedChars)}
                {!isLineFinished && (
                  <span className="inline-block w-2 h-4 bg-[#D49B42] ml-1 align-middle opacity-85" />
                )}
              </div>
            </div>

            {!isAllLinesFinished && (
              <div className="mt-1 flex justify-end">
                <button
                  type="button"
                  onClick={advanceTextOrClose}
                  className="text-xs font-mono-tabular text-[#D49B42] hover:underline"
                >
                  Tiếp tục &rarr;
                </button>
              </div>
            )}
          </div>

          {/* SPECIAL MODE 1: KNOCK CODE (Bác thợ in) */}
          {encounter.specialMode === 'knock_code' && stepId === 'knock' && (
            <div className="mt-3 pt-3 border-t border-[#EAE2D0]/15 [@media(max-height:500px)]:!mt-2 [@media(max-height:500px)]:!pt-2 flex flex-wrap items-center justify-between gap-3">
              <div className="text-xs text-[#9E9382]">
                <div className="mb-1 font-semibold text-[#E8C547]">Nhịp chị Hạnh dặn: ● ● ●  ●● — ●  (3 chậm, 2 nhanh, nghỉ, 1 nhẹ)</div>
                {knockFeedback || 'Quan sát các dấu vết cũ trên tường ngõ chợ để tự gõ đúng nhịp.'}
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <div className="flex items-center gap-1.5" aria-hidden="true">
                  {[0, 1, 2, 3, 4, 5].map((idx) => (
                    <span
                      key={idx}
                      className={`w-2.5 h-2.5 rounded-full border ${
                        idx < knockIntervals.length + (lastKnockAt ? 1 : 0)
                          ? 'bg-[#E8C547] border-[#E8C547]'
                          : 'border-[#EAE2D0]/30'
                      }`}
                    />
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleTapDoor}
                  className="px-4 py-2 bg-[#B8251E] text-[#EAE2D0] text-sm font-semibold hover:bg-[#D6342A]"
                >
                  Gõ lên cửa ({knockIntervals.length + (lastKnockAt ? 1 : 0)}/6)
                </button>
                {lastKnockAt !== null && (
                  <button
                    type="button"
                    onClick={() => {
                      setKnockIntervals([]);
                      setLastKnockAt(null);
                      setKnockFeedback(null);
                    }}
                    className="px-2.5 py-2 border border-[#EAE2D0]/25 text-[#9E9382] text-xs hover:text-[#EAE2D0]"
                  >
                    Gõ lại
                  </button>
                )}
              </div>
            </div>
          )}

          {/* SPECIAL MODE 2: HEARTBEAT 17/8 RALLY */}
          {encounter.specialMode === 'heartbeat_flag' && (
            <div className="mt-3 pt-3 border-t border-[#EAE2D0]/15 [@media(max-height:500px)]:!mt-2 [@media(max-height:500px)]:!pt-2">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                <div className="text-sm font-semibold text-[#D49B42]">
                  {rallyPhase === 0 && 'Diễn giả chính quyền cũ đang tiến ra bục...'}
                  {rallyPhase === 1 && 'Lính Bảo an đứng dọc hàng rào, mắt quét qua đám đông...'}
                  {rallyPhase === 2 && 'Tiếng trống ngực dồn dập... Hãy kiên nhẫn chờ hiệu lệnh!'}
                  {rallyPhase === 3 && 'TÍN HIỆU! Cờ đỏ sao vàng khổng lồ buông từ ban công, Tiến quân ca vang lên!'}
                </div>
                <div className="flex items-center gap-2 text-xs font-mono-tabular">
                  <span className={`inline-block w-3 h-3 rounded-full ${rallyPhase === 3 ? 'bg-[#D6342A]' : 'bg-[#D49B42] animate-ping'}`} />
                  <span>{rallyPhase === 3 ? 'GIƯƠNG CỜ NGAY!' : 'ĐANG CHỜ...'}</span>
                </div>
              </div>
              {rallyPhase === 3 && (
                <svg viewBox="0 0 320 70" className="cine-unfurl w-full h-[70px] [@media(max-height:500px)]:!h-[44px] mb-2" style={{ transformOrigin: 'top' }} aria-hidden="true">
                  <rect x="90" y="0" width="140" height="5" fill="#8E683E" />
                  <WavingFlag x={100} y={8} w={120} h={56} />
                </svg>
              )}
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => {
                    if (rallyPhase < 3) {
                      soundEngine.playAlertCaught();
                      onSpecialFail({
                        title: 'Giương cờ sớm trước hiệu lệnh',
                        detail: 'Bạn rút cờ quá sớm khi đội hình chưa sẵn sàng. Lính Bảo an lập tức ập tới bắt giữ và giải tán khu vực.',
                        historicalNote: 'Chiều 17/8/1945, thắng lợi cuộc meeting tại Nhà hát Lớn đến từ kỷ luật chờ đúng thời điểm Tiến quân ca vang lên.',
                        hint: 'Hãy giữ chặt cán cờ trong áo, kiên nhẫn chờ lá cờ lớn buông xuống từ ban công.',
                      });
                    } else {
                      soundEngine.playStampSuccess();
                      onSpecialSuccess('heartbeat_flag');
                    }
                  }}
                  className={`px-5 py-2.5 text-sm font-bold transition-colors ${
                    rallyPhase === 3
                      ? 'bg-[#B8251E] text-[#EAE2D0] hover:bg-[#D6342A]'
                      : 'border border-[#EAE2D0]/40 text-[#EAE2D0] hover:border-[#B8251E]'
                  }`}
                >
                  Rút cờ giương cao!
                </button>
              </div>
            </div>
          )}

          {/* SPECIAL MODE 3: HOIST FLAG AT PHỦ KHÂM SAI */}
          {encounter.specialMode === 'hoist_flag' && (
            <div className="mt-3 pt-3 border-t border-[#EAE2D0]/15 [@media(max-height:500px)]:!mt-2 [@media(max-height:500px)]:!pt-2">
              <div className="w-full h-3 bg-[#1F1C18] border border-[#EAE2D0]/30 mb-3">
                <div
                  className="h-full bg-[#B8251E] transition-all duration-150"
                  style={{ width: `${hoistProgress}%` }}
                />
              </div>
              <svg viewBox="0 0 320 92" className="w-full h-[92px] [@media(max-height:500px)]:!h-[56px] mb-2 bg-gradient-to-b from-[#1B4E80] to-[#D9B572]" aria-hidden="true">
                <rect x="96" y="8" width="5" height="84" fill="#EDE4CC" />
                <circle cx="98.5" cy="7" r="5" fill="#F2C86A" />
                <g style={{ transform: `translateY(${(1 - hoistProgress / 100) * 52}px)`, transition: 'transform 0.6s cubic-bezier(0.3, 1.3, 0.5, 1)' }}>
                  <WavingFlag x={101} y={10} w={82} h={30} />
                </g>
              </svg>
              <div className="flex items-center justify-between gap-3">
                <span className="text-xs text-[#9E9382] font-mono-tabular">
                  Độ cao lá cờ trên cột Phủ Khâm sai: {hoistProgress}%
                </span>
                <button
                  type="button"
                  onClick={() => {
                    const next = Math.min(100, hoistProgress + 25);
                    soundEngine.playPulleyCreak(next / 100);
                    setHoistProgress(next);
                    if (next >= 100) {
                      soundEngine.playStampSuccess();
                      onSpecialSuccess('hoist_flag');
                    }
                  }}
                  className="px-5 py-2 bg-[#B8251E] text-[#EAE2D0] text-sm font-semibold hover:bg-[#D6342A]"
                >
                  Kéo dây ròng rọc lên!
                </button>
              </div>
            </div>
          )}

          {/* Pending Close Action */}
          {(!encounter.specialMode || stepId !== 'knock') && pendingClose && isAllLinesFinished && (
            <div className="mt-3 pt-3 border-t border-[#EAE2D0]/15 [@media(max-height:500px)]:!mt-2 [@media(max-height:500px)]:!pt-2 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  soundEngine.playUiClick();
                  onClose();
                }}
                className="px-5 py-2 bg-[#B8251E] text-[#EAE2D0] text-sm font-semibold hover:bg-[#D6342A]"
              >
                Tiếp tục hành trình
              </button>
            </div>
          )}

          {/* 3-COLUMN HORIZONTAL CHOICE BUTTONS ROW MATCHING USER SKETCH */}
          {(!encounter.specialMode || stepId !== 'knock') && !pendingClose && isAllLinesFinished && currentStep.choices.length > 0 && (
            <div className="mt-3 pt-3 border-t border-[#EAE2D0]/15 [@media(max-height:500px)]:!mt-2 [@media(max-height:500px)]:!pt-2">
              {/* Choices: one row for up to 3, a 2×2 block for 4 — never a lone button on its own row */}
              <div
                className={`grid gap-2 ${
                  visibleChoices.length === 1
                    ? 'grid-cols-1'
                    : visibleChoices.length === 3
                    ? 'grid-cols-1 sm:grid-cols-3'
                    : 'grid-cols-1 sm:grid-cols-2'
                }`}
              >
                {visibleChoices.map((choice, idx) => {
                  const lockMsg = checkChoiceLocked(choice);
                  const commandTag =
                    choice.command === 'QUAN_SAT'
                      ? 'QUAN SÁT'
                      : choice.command === 'HANH_DONG'
                      ? 'HÀNH ĐỘNG'
                      : choice.command === 'TU_LIEU'
                      ? 'TƯ LIỆU'
                      : 'NHÚN NHƯỜNG';
                  return (
                    <button
                      key={choice.id}
                      type="button"
                      disabled={Boolean(lockMsg)}
                      onClick={() => handleSelectChoice(choice)}
                      className={`text-left px-3 py-2.5 border-2 [@media(max-height:500px)]:!py-1.5 [@media(max-height:500px)]:!px-2 flex flex-col justify-start transition-all duration-150 group ${
                        lockMsg
                          ? 'border-[#EAE2D0]/15 text-[#9E9382]/55 bg-[#151210]/60 cursor-not-allowed'
                          : 'border-[#EAE2D0]/45 bg-[#1B1714] hover:border-[#D49B42] hover:bg-[#B8251E]/24 text-[#EAE2D0] hover:-translate-y-0.5'
                      }`}
                    >
                      <div className="flex items-center gap-1.5 mb-1">
                        <span className="w-4 h-4 border border-[#D49B42]/70 text-[10px] font-mono-tabular font-bold flex items-center justify-center shrink-0 bg-[#26201A] text-[#E8C547] group-hover:border-[#E8C547]">
                          {idx + 1}
                        </span>
                        <span className="text-[10px] font-mono-tabular font-bold text-[#D49B42] uppercase tracking-wider truncate">
                          {commandTag}
                        </span>
                      </div>
                      <div className="text-xs sm:text-[13px] leading-snug">
                        {formatText(choice.label, gameState)}
                      </div>
                      {lockMsg && (
                        <div className="text-[10px] text-[#D6342A] mt-1 font-mono-tabular">
                          {lockMsg}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
