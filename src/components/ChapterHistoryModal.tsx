import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { ChapterHistoryEntry } from '../types/game';
import { soundEngine } from '../audio/soundEngine';
import { CHAPTER_COMPARE } from '../data/sources';
import { SourceLink } from './SourceLink';
import { DeclarationPlayer } from './DeclarationPlayer';

interface ChapterHistoryModalProps {
  entry: ChapterHistoryEntry;
  continueLabel: string;
  onContinue: () => void;
}

export const ChapterHistoryModal: React.FC<ChapterHistoryModalProps> = ({
  entry,
  continueLabel,
  onContinue,
}) => {
  const [slideIdx, setSlideIdx] = useState(0);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setSlideIdx(0);
    setImgFailed(false);
  }, [entry.chapter]);

  useEffect(() => {
    setImgFailed(false);
  }, [slideIdx]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'ArrowRight') {
        soundEngine.playPaperRustle();
        setSlideIdx((i) => Math.min(entry.slides.length - 1, i + 1));
      } else if (e.code === 'ArrowLeft') {
        soundEngine.playPaperRustle();
        setSlideIdx((i) => Math.max(0, i - 1));
      } else if (e.code === 'Escape' || e.code === 'Enter') {
        e.preventDefault();
        if (slideIdx < entry.slides.length - 1 && e.code === 'Enter') {
          soundEngine.playPaperRustle();
          setSlideIdx((i) => i + 1);
        } else {
          soundEngine.playUiClick();
          onContinue();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [entry.slides.length, slideIdx, onContinue]);

  const slide = entry.slides[slideIdx] || entry.slides[0];

  return (
    <div
      role="dialog"
      aria-label={entry.title}
      className="fixed inset-0 z-50 bg-[#080706]/96 flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
    >
      <div className="w-full max-w-4xl max-h-[92vh] flex flex-col ink-panel text-[#EAE2D0] overflow-hidden animate-dialogue-enter">
        {/* Header */}
        <div className="shrink-0 px-5 py-3.5 [@media(max-height:500px)]:py-1.5 border-b border-[#EAE2D0]/15 bg-[#12100E] flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-[11px] font-mono-tabular uppercase tracking-[0.2em] text-[#D49B42]">
              {entry.periodLabel}
            </div>
            <h2 className="font-display font-bold text-lg sm:text-2xl [@media(max-height:500px)]:text-base text-[#EAE2D0] leading-tight mt-0.5">
              {entry.title}
            </h2>
          </div>
          <div className="text-xs font-mono-tabular text-[#9E9382] shrink-0">
            Trang {slideIdx + 1}/{entry.slides.length}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto ink-scroll p-4 sm:p-6 [@media(max-height:500px)]:py-2 space-y-5">
          {entry.chapter === 3 && <DeclarationPlayer />}

          {/* Archival photo with credit, or a text frame when no real photo was found */}
          {slide.photo && !imgFailed ? (
            <figure className="border border-[#EAE2D0]/30 bg-[#14110E]">
              <div className="relative">
                <img
                  src={slide.imagePath}
                  alt={slide.photo.caption}
                  onError={() => setImgFailed(true)}
                  className="w-full max-h-[52vh] [@media(max-height:500px)]:max-h-[38vh] object-contain bg-black"
                />
                <a
                  href={slide.photo.pageUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="absolute right-0 bottom-0 max-w-full bg-black/75 px-2 py-1 text-[10px] font-mono-tabular text-[#EAE2D0] underline underline-offset-2"
                >
                  {slide.photo.credit}
                </a>
              </div>
              <figcaption className="px-3 py-2 text-xs sm:text-sm">
                {slide.photo.caption}
              </figcaption>
            </figure>
          ) : (
            <div className="border border-[#EAE2D0]/30 p-6 text-center bg-gradient-to-br from-[#231C16] via-[#14110E] to-[#0B0A09]">
              <div className="font-display font-bold text-lg text-[#D49B42] mb-2">{slide.yearLabel}</div>
              <p className="text-sm text-[#EAE2D0]/80 max-w-md mx-auto">{slide.caption}</p>
              <p className="mt-2 text-[11px] text-[#9E9382]">Chưa có ảnh tư liệu được phép dùng cho mốc này.</p>
            </div>
          )}

          {/* Slide Navigation Dots */}
          {entry.slides.length > 1 && (
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                disabled={slideIdx === 0}
                onClick={() => {
                  soundEngine.playPaperRustle();
                  setSlideIdx((i) => Math.max(0, i - 1));
                }}
                className="flex items-center gap-1 px-3 py-1.5 text-xs border border-[#EAE2D0]/25 text-[#EAE2D0] hover:border-[#D49B42] disabled:opacity-35"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Trang trước</span>
              </button>
              <div className="flex items-center gap-2">
                {entry.slides.map((s, idx) => (
                  <button
                    key={s.imagePath}
                    type="button"
                    aria-label={`Xem trang ${idx + 1}`}
                    onClick={() => {
                      soundEngine.playTabSwitch();
                      setSlideIdx(idx);
                    }}
                    className={`h-1.5 transition-all ${
                      idx === slideIdx ? 'w-8 bg-[#D49B42]' : 'w-3 bg-[#EAE2D0]/25 hover:bg-[#EAE2D0]/50'
                    }`}
                  />
                ))}
              </div>
              <button
                type="button"
                disabled={slideIdx >= entry.slides.length - 1}
                onClick={() => {
                  soundEngine.playPaperRustle();
                  setSlideIdx((i) => Math.min(entry.slides.length - 1, i + 1));
                }}
                className="flex items-center gap-1 px-3 py-1.5 text-xs border border-[#EAE2D0]/25 text-[#EAE2D0] hover:border-[#D49B42] disabled:opacity-35"
              >
                <span>Trang sau</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Detailed Narrative */}
          <div className="space-y-3 text-sm sm:text-base leading-relaxed text-[#EAE2D0]/92">
            {slide.detailParagraphs.map((para, i) => (
              <p key={i}>{para}</p>
            ))}
          </div>

          {/* Historical Timeline Strip */}
          <div className="border-t border-[#EAE2D0]/15 pt-4">
            <div className="text-[11px] font-mono-tabular uppercase tracking-[0.18em] text-[#9E9382] mb-2.5">
              Dấu mốc lịch sử chương {entry.chapter}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {entry.timeline.map((item) => (
                <div key={item.date} className="border border-[#EAE2D0]/15 bg-[#161310] p-3">
                  <div className="text-xs font-mono-tabular text-[#D49B42] mb-1">
                    {item.date}
                  </div>
                  <div className="text-xs text-[#EAE2D0]/85 leading-snug">
                    {item.event}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* In game vs. real life */}
          <div className="border-t border-[#EAE2D0]/15 pt-4">
            <div className="text-[11px] font-mono-tabular uppercase tracking-[0.18em] text-[#9E9382] mb-2.5">
              Sổ đối chiếu: trong game và ngoài đời
            </div>
            <div className="space-y-2.5">
              {CHAPTER_COMPARE[entry.chapter].map((row) => (
                <div key={row.game} className="border border-[#EAE2D0]/15 bg-[#161310] p-3 text-xs sm:text-[13px] leading-snug">
                  <span
                    className={`inline-block px-1.5 py-0.5 mb-1.5 border text-[10px] font-mono-tabular uppercase ${
                      row.tag === 'Có thật' ? 'border-[#7BB875] text-[#7BB875]' : 'border-[#D49B42] text-[#D49B42]'
                    }`}
                  >
                    {row.tag}
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1">
                    <div><span className="text-[#9E9382]">Trong game: </span>{row.game}</div>
                    <div><span className="text-[#9E9382]">Ngoài đời: </span>{row.real}</div>
                  </div>
                  {row.sources.length > 0 && (
                    <ul className="mt-2 space-y-0.5 text-[11px] text-[#9E9382]">
                      {row.sources.map((id) => (
                        <li key={id}><SourceLink id={id} /></li>
                      ))}
                      {row.where && <li>Vị trí: {row.where}</li>}
                    </ul>
                  )}
                </div>
              ))}
            </div>
          </div>

          <blockquote className="text-sm italic text-[#D49B42] text-center pt-1">
            “{entry.summaryQuote}”
          </blockquote>
        </div>

        {/* Footer */}
        <div className="shrink-0 px-5 py-3 [@media(max-height:500px)]:py-1.5 border-t border-[#EAE2D0]/15 bg-[#12100E] flex items-center justify-between gap-3">
          <span className="text-[11px] font-mono-tabular text-[#9E9382] hidden sm:inline">
            Mũi tên trái/phải đổi trang · Enter / Esc tiếp tục
          </span>
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              onContinue();
            }}
            className="ml-auto px-5 py-2 bg-[#B8251E] text-[#EAE2D0] text-sm font-semibold hover:bg-[#D6342A] transition-colors"
          >
            {continueLabel}
          </button>
        </div>
      </div>
    </div>
  );
};
