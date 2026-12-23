import React, { useState } from 'react';
import { soundEngine } from '../audio/soundEngine';

/** Chú thích ẩn sau nút dấu sao ở góc; khung chứa cần có `relative`. */
export const StarNote: React.FC<{ className?: string; children: React.ReactNode }> = ({ className = '', children }) => {
  const [open, setOpen] = useState(false);
  return (
    <div className={`absolute right-2 top-2 z-10 flex flex-col items-end ${className}`}>
      <button
        type="button"
        aria-label="Chú thích"
        aria-expanded={open}
        onClick={(e) => {
          e.currentTarget.blur();
          soundEngine.playUiClick();
          setOpen((v) => !v);
        }}
        className="w-8 h-8 flex items-center justify-center rounded-full border border-current bg-black/70 text-[#E8C547] text-lg leading-none"
      >
        ✱
      </button>
      {open && (
        <div className="mt-1 w-64 max-w-[70vw] p-2.5 bg-[#12100E] border border-[#EAE2D0]/40 text-[11px] leading-relaxed text-[#EAE2D0] text-left shadow-xl">
          {children}
        </div>
      )}
    </div>
  );
};
