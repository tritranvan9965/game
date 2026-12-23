import React, { useEffect, useState } from 'react';
import { Gender, GameStateSnapshot } from '../types/game';
import { soundEngine } from '../audio/soundEngine';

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
}) => {
  // Ô tên và giới tính chỉ hiện sau khi bấm Bắt Đầu Mới
  const [choosing, setChoosing] = useState(false);
  const begin = () => (choosing ? onNewGame() : setChoosing(true));

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (disabledHotkeys || introPhase !== 'none') return;
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'Escape') setChoosing(false);
      // Đang đứng trên một nút thì để nút tự xử lý
      if ((e.key === 'Enter' || e.key === ' ') && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        soundEngine.unlock();
        soundEngine.playPaperRustle();
        begin();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onNewGame, choosing, disabledHotkeys, introPhase]);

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
            <rect className="title-bar" x="0" y="6" width="7" height="94" fill="#B8251E" />
            <text className="title-line" x="22" y="44" fill="#EAE2D0" fontFamily="Playfair Display, Georgia, serif" fontWeight="800" fontSize="42">
              NGỌN LỬA
            </text>
            <text className="title-line title-line-2" x="22" y="94" fill="#EAE2D0" fontFamily="Playfair Display, Georgia, serif" fontWeight="700" fontSize={38}>
              DƯỚI TRO TÀN
            </text>
          </svg>
        </div>

        <div>
        {choosing ? (
          <div className="flex flex-col gap-2">
            <h2 className="font-display font-bold text-xl text-[#EAE2D0]">Nhân vật của bạn</h2>
            <p className="text-xs text-[#9E9382] mb-1">Đặt tên cho nhân vật trong truyện (không phải tên đăng nhập).</p>
        <div className="flex items-stretch gap-2 mb-1">
          <input
            id="hero-name"
            type="text"
            onKeyDown={(e) => e.key === 'Enter' && onNewGame()}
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
            <button
              type="button"
              data-start="true"
              onClick={(e) => {
                e.currentTarget.blur();
                soundEngine.unlock();
                soundEngine.playPaperRustle();
                onNewGame();
              }}
              className="w-full px-4 py-3 bg-[#B8251E] hover:bg-[#D6342A] text-lg font-display font-bold tracking-wide text-[#EAE2D0] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D49B42]"
            >
              Vào Game
            </button>
            <button type="button" onClick={() => setChoosing(false)} className="py-2 text-sm text-[#EAE2D0]/80 hover:text-[#EAE2D0] hover:underline underline-offset-4 decoration-[#B8251E] decoration-2 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D49B42]">
              ← Quay lại
            </button>
          </div>
        ) : (
          <nav aria-label="Menu chính" className="menu-stagger flex flex-col gap-2">
            {hasAnySave && (
              <button
                type="button"
                onMouseEnter={hoverCue}
                onClick={() => {
                  soundEngine.unlock();
                  soundEngine.playUiClick();
                  onOpenContinue();
                }}
                className="w-full px-4 py-3 bg-[#B8251E] hover:bg-[#D6342A] text-lg font-display font-bold tracking-wide text-[#EAE2D0] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D49B42]"
              >
                Tiếp Tục
              </button>
            )}
            <button
              type="button"
              onMouseEnter={hoverCue}
              onClick={(e) => {
                e.currentTarget.blur();
                soundEngine.unlock();
                soundEngine.playPaperRustle();
                setChoosing(true);
              }}
              className={hasAnySave ? 'w-full px-4 py-2.5 border border-[#EAE2D0]/35 text-base text-[#EAE2D0] hover:border-[#D49B42] transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D49B42]' : 'w-full px-4 py-3 bg-[#B8251E] hover:bg-[#D6342A] text-lg font-display font-bold tracking-wide text-[#EAE2D0] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#D49B42]'}
            >
              Bắt Đầu Mới
            </button>
            <div className="flex flex-wrap justify-between gap-x-4 pt-2">
              {([
                [accountName ? `Tài Khoản: ${accountName}` : 'Đăng Nhập', onOpenAccount],
                ['Thiết Lập', onOpenSettings],
                ['Nguồn Lịch Sử', onOpenCredits],
              ] as [string, () => void][]).map(([label, open]) => (
                <button
                  key={label}
                  type="button"
                  onMouseEnter={hoverCue}
                  onClick={() => {
                    soundEngine.unlock();
                    soundEngine.playUiClick();
                    open();
                  }}
                  className="py-2 text-sm text-[#EAE2D0]/80 hover:text-[#EAE2D0] hover:underline underline-offset-4 decoration-[#B8251E] decoration-2 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-[#D49B42]"
                >
                  {label}
                </button>
              ))}
            </div>
          </nav>
        )}
        </div>
      </div>

      {/* Keyboard hint (not needed on touch screens) */}
      {!isTouchControls && (
        <div className="hidden sm:block [@media(max-height:500px)]:hidden shrink-0 text-[11px] text-[#9E9382]/80 font-mono-tabular">
          WASD Di chuyển · Shift Chạy · Ctrl Rón rén · E Tương tác · Esc Tạm dừng
        </div>
      )}
    </div>
  );
};

