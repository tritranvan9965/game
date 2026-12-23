import React, { useEffect, useState } from 'react';
import { NewsIssue } from '../data/news';
import { StarNote } from './StarNote';
import { soundEngine } from '../audio/soundEngine';

/** Tờ báo trong ngày; lật lại được các số đã phát hành. */
export const NewspaperModal: React.FC<{ issues: NewsIssue[]; onClose: () => void }> = ({ issues, onClose }) => {
  const [index, setIndex] = useState(issues.length - 1);
  const issue = issues[Math.min(index, issues.length - 1)];

  useEffect(() => {
    soundEngine.playPaperRustle();
  }, [index]);

  // Bắt phím trước game để Enter / Esc chỉ gấp tờ báo
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      e.stopImmediatePropagation();
      if (['Enter', 'Escape', 'Space', 'KeyZ', 'KeyB'].includes(e.code)) {
        e.preventDefault();
        if (!e.repeat) onClose();
      } else if (e.code === 'ArrowLeft') setIndex((i) => Math.max(0, i - 1));
      else if (e.code === 'ArrowRight') setIndex((i) => Math.min(issues.length - 1, i + 1));
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [issues.length, onClose]);

  return (
    <div role="dialog" aria-label="Bản Tin Phố Cũ" className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-3">
      <div className="relative w-full max-w-2xl max-h-full flex flex-col bg-[#E9DFC8] text-[#1E1A14] shadow-2xl">
        <StarNote>Bản tin do nhóm viết lại từ sách, không phải báo in năm 1945.</StarNote>
        <div className="shrink-0 mx-4 sm:mx-6 pt-4 [@media(max-height:500px)]:pt-2 pb-2 border-b-4 border-double border-[#1E1A14] text-center">
          <div className="font-display font-bold text-2xl sm:text-3xl [@media(max-height:500px)]:text-xl uppercase tracking-wide">Bản Tin Phố Cũ</div>
          <div className="text-[11px] font-mono-tabular uppercase tracking-[0.2em]">{issue.date}</div>
        </div>
        <div className="min-h-0 overflow-y-auto px-4 sm:px-6 py-3">
          <h2 className="font-display font-bold text-lg sm:text-xl leading-tight mb-3 text-center">{issue.headline}</h2>
          <div className="sm:columns-2 gap-5">
            {issue.items.map((item) => (
              <article key={item.title} className="break-inside-avoid mb-3 pb-2 border-b border-[#1E1A14]/25">
                <h3 className="font-bold text-xs uppercase tracking-wide">{item.title}</h3>
                <p className="text-[13px] leading-snug mt-1">{item.body}</p>
                <p className="text-[10px] italic text-[#5A4F3E] mt-1">
                  <span>Nguồn: </span>
                  <span>{item.source}</span>
                </p>
              </article>
            ))}
          </div>
        </div>
        <div className="shrink-0 flex items-center justify-between gap-2 px-4 sm:px-6 py-2.5 border-t border-[#1E1A14]/30 text-xs font-semibold">
          <button type="button" disabled={index === 0} onClick={() => setIndex(index - 1)} className="disabled:opacity-30 py-1">← Số trước</button>
          <button type="button" onClick={onClose} className="px-3.5 py-1.5 bg-[#B8251E] text-[#EAE2D0]">Gấp báo [Enter]</button>
          <button type="button" disabled={index >= issues.length - 1} onClick={() => setIndex(index + 1)} className="disabled:opacity-30 py-1">Số sau →</button>
        </div>
      </div>
    </div>
  );
};
