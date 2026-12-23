import React, { useEffect, useRef, useState } from 'react';
import { GameStateSnapshot } from '../types/game';

export const SIDE_QUESTS = [
  { id: 'enc_sq_sabotage', title: 'Chuông báo động giả', task: 'Phố cũ: xử lý hộp chuông', flag: 'sideQuest_SabotageDone' },
  { id: 'enc_sq_courier', title: 'Người đưa tin hụt hơi', task: 'Phố nội thành: giữ hộ tư liệu', flag: 'sideQuest_CourierRescued' },
  { id: 'enc_sq_food_donate', title: 'Sẻ chia khó khăn', task: 'Chợ Hôm: góp lương thực', flag: 'sideQuest_FoodDonated' },
  { id: 'enc_sq_cafe_cipher', title: 'Mật mã quán trà', task: 'Rạp hát: giải mảnh mật mã', flag: 'sideQuest_CipherSolved' },
] as const;

/**
 * Nhiệm vụ vừa làm xong, để thanh còn hiện ✓ vài giây. Đặt ở HudOverlay vì thanh bị gỡ khi mở thoại trên
 * điện thoại; đồng hồ chỉ chạy khi thanh đang nhìn thấy được.
 */
export function useFreshQuests(gameState: GameStateSnapshot, hidden: boolean): string[] {
  const doneKey = SIDE_QUESTS.filter((q) => gameState.flags[q.flag]).map((q) => q.id).join(',');
  // Việc đã xong từ trước (khi mở lại ván) thì không báo lại
  const seen = useRef(new Set(doneKey.split(',').filter(Boolean)));
  const [fresh, setFresh] = useState<string[]>([]);

  useEffect(() => {
    const added = doneKey.split(',').filter((id) => id && !seen.current.has(id));
    if (!added.length) return;
    added.forEach((id) => seen.current.add(id));
    setFresh((f) => [...f, ...added]);
  }, [doneKey]);

  useEffect(() => {
    if (hidden || !fresh.length) return;
    const timer = window.setTimeout(() => setFresh([]), 7000);
    return () => window.clearTimeout(timer);
  }, [hidden, fresh]);

  return fresh;
}

/** Thanh nhiệm vụ ẩn: hiện khi đã tìm thấy; làm xong thì đánh dấu ✓ rồi ẩn. */
export const SideQuestBar: React.FC<{ gameState: GameStateSnapshot; fresh: string[] }> = ({ gameState, fresh }) => {
  const found = SIDE_QUESTS.filter((q) => gameState.foundSideQuests?.includes(q.id));
  const rows = found.filter((q) => !gameState.flags[q.flag] || fresh.includes(q.id));
  if (!rows.length) return null;

  return (
    <div className="mt-2 pt-1.5 border-t border-[#EAE2D0]/15 max-w-[240px]">
      <div className="text-[10px] font-mono-tabular uppercase tracking-[0.18em] text-[#D49B42]">Nhiệm vụ ẩn</div>
      {rows.map((q) => {
        const done = gameState.flags[q.flag];
        return (
          <div key={q.id} className={`mt-1 text-xs leading-snug ${done ? 'text-[#7BB875]' : 'text-[#EAE2D0]'}`}>
            <div className="font-semibold">{done ? '✓' : '◇'} {q.title}</div>
            <div className="pl-3.5 text-[11px] text-[#9E9382]">{done ? 'Hoàn thành' : q.task}</div>
          </div>
        );
      })}
    </div>
  );
};
