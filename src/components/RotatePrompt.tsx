import React from 'react';
import { RotateCw } from 'lucide-react';

export const PORTRAIT_TOUCH = '(orientation: portrait) and (pointer: coarse)';

/** Best effort: Android goes fullscreen and locks landscape; iPhone ignores both. */
export const enterLandscape = async () => {
  try {
    await document.documentElement.requestFullscreen?.();
    await (screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> }).lock?.('landscape');
  } catch {
    // unsupported: the player rotates the phone by hand
  }
};

export const RotatePrompt: React.FC = () => (
  <div className="hidden [@media(orientation:portrait)_and_(pointer:coarse)]:flex fixed inset-0 z-[60] flex-col items-center justify-center gap-4 bg-[#0B0A09] px-8 text-center">
    <RotateCw className="w-12 h-12 text-[#E8C547]" />
    <div className="font-display font-bold text-xl text-[#EAE2D0]">Xoay ngang điện thoại để chơi</div>
    <p className="text-sm text-[#9E9382]">Nếu màn hình không xoay, hãy tắt khóa xoay của máy.</p>
    <button type="button" onClick={enterLandscape} className="px-5 py-2.5 bg-[#B8251E] text-sm font-semibold text-[#EAE2D0]">
      Toàn màn hình ngang
    </button>
  </div>
);
