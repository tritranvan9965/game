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
      if (['Enter', 'Escape', 'Space', 'KeyB'].includes(e.code)) {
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
      <div className="old-paper relative w-full max-w-3xl max-h-full flex flex-col text-[#241A0E] shadow-2xl">
        <StarNote>Bản tin do nhóm viết lại từ sách, không phải báo in năm 1945.</StarNote>
        <div className="shrink-0 mx-4 sm:mx-6 pt-3 [@media(max-height:500px)]:pt-1.5 text-center">
          <div className="flex items-center justify-between gap-2 text-[10px] sm:text-[11px] italic border-b border-[#241A0E] pb-0.5">
            <span>Số {index + 1}</span>
            <span className="uppercase not-italic tracking-[0.25em]">Hà Nội</span>
            <span className="mr-10">{issue.date}</span>
          </div>
          <div className="font-bold uppercase tracking-[0.04em] leading-none py-2 [@media(max-height:500px)]:py-1 text-[34px] sm:text-5xl [@media(max-height:500px)]:!text-2xl">
            Bản Tin Phố Cũ
          </div>
          <div className="border-y-4 border-double border-[#241A0E] py-0.5 text-[10px] sm:text-[11px] uppercase tracking-[0.3em] [@media(max-height:500px)]:border-y-2">
            ❖ Tin trong nước · Tin thế giới ❖
          </div>
        </div>
        <div className="min-h-0 overflow-y-auto px-4 sm:px-6 py-2">
          <h2 className="font-bold uppercase text-base sm:text-2xl [@media(max-height:500px)]:!text-base leading-tight text-center">{issue.headline}</h2>
          <div className="text-center text-sm leading-none my-1.5" aria-hidden="true">— ❦ —</div>
          <div className="sm:columns-2 gap-6" style={{ columnRule: '1px solid rgba(36,26,14,0.55)' }}>
            {issue.items.map((item, i) => (
              <article key={item.title} className="break-inside-avoid mb-2.5">
                <h3 className="font-bold text-[13px] uppercase text-center border-b border-[#241A0E]/60 pb-0.5">{item.title}</h3>
                <p className={`text-[13px] sm:text-sm leading-snug mt-1 text-justify hyphens-auto ${i === 0 ? 'drop-cap' : 'indent-4'}`}>{item.body}</p>
                <p className="text-[10px] italic text-right opacity-75">
                  <span>Nguồn: </span>
                  <span>{item.source}</span>
                </p>
              </article>
            ))}
          </div>
        </div>
        <div className="shrink-0 flex items-center justify-between gap-2 mx-4 sm:mx-6 py-2 [@media(max-height:500px)]:py-1 border-t-4 border-double border-[#241A0E] text-xs font-bold uppercase tracking-wide">
          <button type="button" disabled={index === 0} onClick={() => setIndex(index - 1)} className="disabled:opacity-30 py-1">← Số trước</button>
          <button type="button" onClick={onClose} className="px-3.5 py-1 border-2 border-[#241A0E] hover:bg-[#241A0E] hover:text-[#EBDFBE]">Gấp báo</button>
          <button type="button" disabled={index >= issues.length - 1} onClick={() => setIndex(index + 1)} className="disabled:opacity-30 py-1">Số sau →</button>
        </div>
      </div>
    </div>
  );
};
