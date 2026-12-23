import React, { useEffect, useState } from 'react';
import { Gender, GameStateSnapshot } from '../types/game';
import { soundEngine } from '../audio/soundEngine';
import { getLang } from '../i18n';

interface TitleScreenProps {
  playerName: string;
  gender: Gender;
  hasAnySave: boolean;
  unlockedDocsCount: number;
  foundSecretsCount: number;
  totalDefeats?: number;
  gameState?: GameStateSnapshot;
  isTouchControls?: boolean;
  introPhase?: 'none' | 'zooming_window' | 'blackout' | 'brighten_zoom_character';
  disabledHotkeys?: boolean;
  onNameChange: (name: string) => void;
  onGenderChange: (g: Gender) => void;
  onNewGame: () => void;
  onOpenContinue: () => void;
  onOpenArchive: () => void;
  onOpenSettings: () => void;
  onOpenCredits: () => void;
  accountName: string | null;
  onOpenAccount: () => void;
  onLeaveStreet: () => void;
  onOpenDeviceModal?: () => void;
}

export const TitleScreen: React.FC<TitleScreenProps> = ({
  playerName,
  gender,
  hasAnySave,
  unlockedDocsCount,
  foundSecretsCount,
  totalDefeats = 0,
  gameState,
  isTouchControls = false,
  introPhase = 'none',
  disabledHotkeys = false,
  onNameChange,
  onGenderChange,
  onNewGame,
  onOpenContinue,
  onOpenArchive,
  onOpenSettings,
  onOpenCredits,
  accountName,
  onOpenAccount,
  onLeaveStreet,
  onOpenDeviceModal,
}) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (disabledHotkeys || introPhase !== 'none') return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        soundEngine.unlock();
        soundEngine.playPaperRustle();
        onNewGame();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onNewGame, disabledHotkeys, introPhase]);

  const hoverCue = () => {
    soundEngine.unlock();
    soundEngine.playPaperRustle();
  };

  return (
    <div
      className={`fixed inset-0 z-20 flex flex-col gap-3 p-6 md:px-16 md:py-8 pointer-events-none transition-opacity duration-700 ${
        introPhase !== 'none' ? 'opacity-0' : 'opacity-100'
      }`}
    >
      <div className="w-full max-w-sm my-auto min-h-0 overflow-y-auto ink-scroll pointer-events-auto px-1 [@media(max-height:500px)]:max-w-2xl [@media(max-height:500px)]:grid [@media(max-height:500px)]:grid-cols-2 [@media(max-height:500px)]:gap-8 [@media(max-height:500px)]:items-center">
        {/* Title lockup */}
        <div className="mb-6 [@media(max-height:500px)]:mb-0">
          <div className="text-[11px] tracking-[0.22em] uppercase text-[#D49B42] mb-3 font-mono-tabular">
            Hà Nội, Mùa Thu 1945
          </div>
          <svg viewBox="0 0 370 104" className="w-full max-w-[340px] h-auto" role="img" aria-label="Ngọn Lửa Dưới Tro Tàn">
            <rect x="0" y="6" width="7" height="94" fill="#B8251E" />
            <text x="22" y="44" fill="#EAE2D0" fontFamily="Playfair Display, Georgia, serif" fontWeight="800" fontSize="42">
              NGỌN LỬA
            </text>
            <text x="22" y="94" fill="#EAE2D0" fontFamily="Playfair Display, Georgia, serif" fontWeight="700" fontSize={getLang() === 'en' ? 28 : 38}>
              DƯỚI TRO TÀN
            </text>
          </svg>
        </div>

        <div>
        {/* Protagonist name & gender */}
        <div className="flex items-stretch gap-2 mb-3">
          <input
            id="hero-name"
            type="text"
            aria-label="Tên nhân vật"
            maxLength={18}
            value={playerName}
            onChange={(e) => onNameChange(e.target.value)}
            placeholder="Tên nhân vật"
            className="flex-1 min-w-0 bg-[#161412]/90 border border-[#EAE2D0]/25 px-3 py-2 text-sm text-[#EAE2D0] focus:outline-none focus:border-[#D49B42]"
          />
          <div className="flex border border-[#EAE2D0]/25 bg-[#161412]/90" role="group" aria-label="Vai diễn">
            {([['nam', 'Nam'], ['nu', 'Nữ']] as const).map(([id, label]) => (
              <button
                key={id}
                type="button"
                aria-pressed={gender === id}
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.playTabSwitch();
                  onGenderChange(id);
                }}
                className={`px-3.5 text-sm transition-colors ${
                  gender === id ? 'bg-[#B8251E] text-[#EAE2D0] font-semibold' : 'text-[#9E9382] hover:text-[#EAE2D0]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <nav aria-label="Menu chính" className="flex flex-col gap-2">
          <button
            type="button"
            data-start="true"
            onMouseEnter={hoverCue}
            onClick={(e) => {
              e.currentTarget.blur();
              soundEngine.unlock();
              soundEngine.playPaperRustle();
              onNewGame();
            }}
            className="w-full px-4 py-3 bg-[#B8251E] hover:bg-[#D6342A] text-lg font-display font-bold tracking-wide text-[#EAE2D0] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D49B42]"
          >
            Bắt Đầu Mới
          </button>
          <button
            type="button"
            disabled={!hasAnySave}
            onMouseEnter={hoverCue}
            onClick={() => {
              soundEngine.unlock();
              soundEngine.playUiClick();
              onOpenContinue();
            }}
            className="w-full px-4 py-2.5 border border-[#EAE2D0]/35 text-base text-[#EAE2D0] hover:border-[#D49B42] disabled:opacity-35 disabled:cursor-not-allowed disabled:hover:border-[#EAE2D0]/35 transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D49B42]"
          >
            Tiếp Tục
          </button>

          <div className="grid grid-cols-2 gap-x-4 pt-2">
            <button
              type="button"
              onMouseEnter={hoverCue}
              onClick={() => {
                soundEngine.unlock();
                soundEngine.playUiClick();
                onOpenAccount();
              }}
              className="col-span-2 py-1.5 text-left text-sm text-[#D49B42] hover:underline underline-offset-4 decoration-[#B8251E] decoration-2 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D49B42]"
            >
              {accountName ? `Tài Khoản: ${accountName}` : 'Đăng Nhập / Đăng Ký'}
            </button>
            <button
              type="button"
              onMouseEnter={hoverCue}
              onClick={() => {
                soundEngine.unlock();
                soundEngine.playUiClick();
                onOpenArchive();
              }}
              className="py-1.5 text-left text-sm text-[#EAE2D0]/80 hover:text-[#EAE2D0] hover:underline underline-offset-4 decoration-[#B8251E] decoration-2 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D49B42]"
            >
              Hồi Ức Đã Qua
            </button>
            <button
              type="button"
              onMouseEnter={hoverCue}
              onClick={() => {
                soundEngine.unlock();
                soundEngine.playUiClick();
                onOpenSettings();
              }}
              className="py-1.5 text-left text-sm text-[#EAE2D0]/80 hover:text-[#EAE2D0] hover:underline underline-offset-4 decoration-[#B8251E] decoration-2 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D49B42]"
            >
              Thiết Lập
            </button>
            {onOpenDeviceModal && (
              <button
                type="button"
                onMouseEnter={hoverCue}
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.playUiClick();
                  onOpenDeviceModal();
                }}
                className="py-1.5 text-left text-sm text-[#EAE2D0]/80 hover:text-[#EAE2D0] hover:underline underline-offset-4 decoration-[#B8251E] decoration-2 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D49B42]"
              >
                Thiết Bị: {isTouchControls ? 'Cảm ứng' : 'PC'}
              </button>
            )}
            <button
              type="button"
              onMouseEnter={hoverCue}
              onClick={() => {
                soundEngine.unlock();
                soundEngine.playUiClick();
                onOpenCredits();
              }}
              className="py-1.5 text-left text-sm text-[#EAE2D0]/80 hover:text-[#EAE2D0] hover:underline underline-offset-4 decoration-[#B8251E] decoration-2 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D49B42]"
            >
              Nguồn Lịch Sử
            </button>
            <button
              type="button"
              onMouseEnter={hoverCue}
              onClick={() => {
                soundEngine.unlock();
                soundEngine.playUiClick();
                onLeaveStreet();
              }}
              className="py-1.5 text-left text-sm text-[#EAE2D0]/80 hover:text-[#EAE2D0] hover:underline underline-offset-4 decoration-[#B8251E] decoration-2 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D49B42]"
            >
              Rời Phố
            </button>
          </div>
        </nav>
        </div>
      </div>

      {/* Keyboard hint (not needed on touch screens) */}
      {!isTouchControls && (
        <div className="hidden sm:block [@media(max-height:500px)]:hidden shrink-0 text-[11px] text-[#9E9382]/80 font-mono-tabular">
          WASD Di chuyển · Shift Chạy · Ctrl Rón rén · Space Nín thở · Z Tương tác · Esc Tạm dừng
        </div>
      )}
    </div>
  );
};

