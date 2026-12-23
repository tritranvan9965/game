import React, { useEffect, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { Art, Confetti, FlagPole, Motes, Stage, TankScene, WavingFlag } from './CinematicArt';

export type CinematicSequenceId = 'rally_17_8' | 'hoist_palace' | 'declaration_2_9' | 'tanks_retreat';

interface CinematicFrame {
  speaker: string;
  speakerColor?: string;
  line: string;
  scene: () => React.ReactNode;
}

const OUTLINE_TEXT_STYLE: React.CSSProperties = {
  textShadow:
    '-2px -2px 0 #0B0A09, 2px -2px 0 #0B0A09, -2px 2px 0 #0B0A09, 2px 2px 0 #0B0A09, 0 3px 12px rgba(0,0,0,0.95)',
};

const SPEAKER_OUTLINE_STYLE: React.CSSProperties = {
  textShadow:
    '-1.5px -1.5px 0 #0B0A09, 1.5px -1.5px 0 #0B0A09, -1.5px 1.5px 0 #0B0A09, 1.5px 1.5px 0 #0B0A09, 0 2px 10px rgba(0,0,0,0.95)',
};

const StarPath = ({ cx, cy, r, fill = '#F6D155' }: { cx: number; cy: number; r: number; fill?: string }) => {
  const pts: string[] = [];
  for (let i = 0; i < 10; i++) {
    const rad = i % 2 === 0 ? r : r * 0.39;
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    pts.push(`${(cx + Math.cos(ang) * rad).toFixed(1)},${(cy + Math.sin(ang) * rad).toFixed(1)}`);
  }
  return <polygon points={pts.join(' ')} fill={fill} />;
};

const CrowdSilhouettes = ({
  baseY,
  count = 28,
  color = '#120E0B',
  raisedArms = false,
  flagIndices = [] as number[],
}: {
  baseY: number;
  count?: number;
  color?: string;
  raisedArms?: boolean;
  flagIndices?: number[];
}) => {
  const items = [];
  for (let i = 0; i < count; i++) {
    const x = (1280 / (count - 1)) * i + Math.sin(i * 3.7) * 14;
    const h = 76 + ((i * 23) % 44);
    const y = baseY - h;
    items.push(
      <g key={i} className="cine-bob" style={{ animationDelay: `${-(i % 7) * 0.21}s`, animationDuration: `${raisedArms ? 0.9 : 2.8}s` }}>
        <ellipse cx={x} cy={y + 12} rx={17} ry={20} fill={color} />
        <path
          d={`M ${x - 28} ${baseY + 20} Q ${x - 26} ${y + 28} ${x} ${y + 26} Q ${x + 26} ${y + 28} ${x + 28} ${baseY + 20} Z`}
          fill={color}
        />
        {raisedArms && i % 2 === 0 && (
          <path
            d={`M ${x + (i % 4 === 0 ? 12 : -12)} ${y + 34} L ${x + (i % 4 === 0 ? 22 : -22)} ${y - 36 - (i % 3) * 10}`}
            stroke={color}
            strokeWidth={11}
            strokeLinecap="round"
          />
        )}
        {flagIndices.includes(i) && (
          <g>
            <line x1={x + 18} y1={y + 30} x2={x + 22} y2={y - 108} stroke="#5B3F22" strokeWidth={4} />
            <WavingFlag x={x + 22} y={y - 108} w={62} h={42} dur={1.4 + (i % 4) * 0.2} />
          </g>
        )}
      </g>
    );
  }
  return <g>{items}</g>;
};

const SEQUENCES: Record<CinematicSequenceId, CinematicFrame[]> = {
  rally_17_8: [
    {
      speaker: 'Quảng trường Nhà hát Lớn · Chiều 17/8/1945',
      speakerColor: '#E8C547',
      line: 'Hàng vạn người đứng kín mặt sân dưới ánh chiều vàng rực. Ai nấy đều nín thở chờ đợi.',
      scene: () => (
        <Stage><Art name="nha_hat_lon"><Motes /></Art><CrowdSilhouettes baseY={718} count={22} color="#110D0A" /></Stage>
      ),
    },
    {
      speaker: 'Người dân trong hàng ngũ',
      speakerColor: '#EAE2D0',
      line: 'Tiếng trống ngực dồn dập khi lính Bảo an đứng dọc hàng rào. Bàn tay bạn siết chặt cán cờ giấu trong áo.',
      scene: () => (
        <Stage>
          <rect width="1280" height="720" fill="#14131B" />
          <Art name="nha_hat_lon" move="left" />
          <rect width="1280" height="720" fill="#0B0A09" opacity="0.62" />
          <polygon points="480,0 800,0 940,560 340,560" fill="#F2D07B" opacity="0.14" />
          <g className="cine-tremble" stroke="#140B06" strokeWidth="6" strokeLinejoin="round">
            {/* cán tre ló ra khỏi áo */}
            <path d="M 664 520 L 742 120 L 772 126 L 694 526 Z" fill="#8A6338" />
            <path d="M 708 300 L 737 306 M 728 196 L 757 202" fill="none" strokeWidth="5" />
            {/* lá cờ cuộn quanh đầu cán */}
            <path d="M 738 128 C 790 140, 812 190, 796 250 C 786 292, 752 330, 712 352 L 690 300 C 718 262, 726 190, 738 128 Z" fill="#A8261C" />
            <path d="M 752 150 C 772 204, 750 270, 706 322 M 784 196 C 786 250, 756 300, 718 336" fill="none" stroke="#5E0F0B" strokeWidth="7" />
            <path d="M 764 196 l 8 18 20 2 -15 13 5 20 -18 -11 -17 11 5 -20 -15 -13 20 -2 Z" fill="#E9C45A" strokeWidth="3" />
            {/* thân áo nâu, vạt trái đè lên lá cờ */}
            <path d="M 330 720 C 350 500, 420 350, 560 300 L 640 250 L 720 300 C 870 350, 940 500, 960 720 Z" fill="#4E3726" />
            <path d="M 640 250 L 712 300 L 668 470 L 648 720 L 600 720 L 590 420 Z" fill="#62462F" />
            <path d="M 640 250 L 566 312 L 592 420 Z" fill="#D9C9A8" />
            {/* bàn tay siết cán cờ */}
            <path d="M 560 560 C 590 480, 636 448, 690 442 L 744 452 C 760 460, 758 484, 738 486 L 704 484 L 738 494 C 754 502, 748 526, 728 524 L 694 518 L 722 532 C 734 542, 724 562, 706 558 L 676 548 C 660 574, 636 590, 606 594 Z" fill="#D9A87C" />
            <path d="M 704 484 L 668 480 M 694 518 L 660 510" fill="none" strokeWidth="4" />
          </g>
        </Stage>
      ),
    },
    {
      speaker: 'Tiếng reo dậy đất trời',
      speakerColor: '#D6342A',
      line: 'Một lá cờ đỏ sao vàng khổng lồ đột ngột buông xuống từ ban công Nhà hát Lớn!',
      scene: () => (
        <Stage>
          <Art name="nha_hat_lon">
            <Motes />
          </Art>
          <CrowdSilhouettes baseY={718} count={26} color="#120B08" raisedArms />
          <Confetti />
        </Stage>
      ),
    },
    {
      speaker: 'Minh',
      speakerColor: '#E8C547',
      line: 'Tiến quân ca vang lên khắp quảng trường. Cờ của bạn hòa vào biển cờ đỏ — cuộc meeting đã đổi chủ!',
      scene: () => (
        <Stage>
          <Art name="nha_hat_lon" move="out" />
          <CrowdSilhouettes baseY={718} count={30} color="#1A0E0A" raisedArms flagIndices={[2, 5, 9, 12, 16, 20, 23, 27]} />
          <Confetti />
        </Stage>
      ),
    },
  ],
  hoist_palace: [
    {
      speaker: 'Sân Phủ Khâm sai Bắc Bộ · Chiều 19/8/1945',
      speakerColor: '#E8C547',
      line: 'Cánh cổng sắt đã mở toang. Dưới chân cột cờ cao vút, hàng ngàn ánh mắt ngước lên bầu trời thu.',
      scene: () => (
        <Stage><Art name="phu_kham_sai"><FlagPole x={640} top={60} bottom={660} w={96} h={64} low /></Art><CrowdSilhouettes baseY={718} count={26} color="#17120E" /></Stage>
      ),
    },
    {
      speaker: 'Minh',
      speakerColor: '#E8C547',
      line: 'Bạn kéo căng sợi dây ròng rọc. Lá cờ đỏ sao vàng lướt nhẹ lên cao giữa tiếng vỗ tay dậy sóng.',
      scene: () => (
        <Stage><Art name="phu_kham_sai" move="left"><FlagPole x={560} top={60} bottom={700} w={120} h={80} rise={6} /></Art><CrowdSilhouettes baseY={718} count={28} color="#17120E" raisedArms /></Stage>
      ),
    },
    {
      speaker: 'Hà Nội · 19/8/1945',
      speakerColor: '#D6342A',
      line: 'Lá cờ đã chạm đỉnh cột, tung bay kiêu hãnh giữa nền trời xanh ngắt. Từ đây, chính quyền đã về tay nhân dân!',
      scene: () => (
        <Stage><Art name="phu_kham_sai" move="out"><FlagPole x={470} top={50} bottom={720} w={135} h={90} /></Art><CrowdSilhouettes baseY={718} count={28} color="#17120E" raisedArms flagIndices={[3, 8, 19, 24]} /><Confetti count={90} /></Stage>
      ),
    },
  ],
  declaration_2_9: [
    {
      speaker: 'Quảng trường Ba Đình · 14:00 ngày 2/9/1945',
      speakerColor: '#E8C547',
      line: 'Nắng thu Ba Đình rực rỡ chưa từng thấy. Hàng chục vạn đồng bào tề tựu dưới rừng cờ đỏ sao vàng.',
      scene: () => (
        <Stage><Art name="dong_bao" move="out"><Motes /></Art></Stage>
      ),
    },
    {
      speaker: 'Lễ đài gỗ · Ba Đình',
      speakerColor: '#EAE2D0',
      line: 'Trên lễ đài cao giữa quảng trường, vị Chủ tịch giản dị trong bộ áo kaki bước ra trước micro.',
      scene: () => (
        <Stage><Art name="le_dai"><Motes /></Art></Stage>
      ),
    },
    {
      speaker: 'Chủ tịch Hồ Chí Minh',
      speakerColor: '#F6D155',
      line: '"Tôi nói đồng bào nghe rõ không?" — Biển người hàng chục vạn trái tim đồng thanh hô vang: "RÕ!"',
      scene: () => (
        <Stage>
          <Art name="hang_ngu">
            {[140, 240, 350, 470].map((r, i) => (
              <circle key={r} className="cine-ring" cx="640" cy="240" r={r} fill="none" stroke="#FFF7D6" strokeWidth="4" style={{ animationDelay: `${i * 0.35}s`, transformOrigin: '640px 240px' }} />
            ))}
          </Art>
          <CrowdSilhouettes baseY={718} count={36} color="#1A0D08" raisedArms flagIndices={[0, 3, 7, 11, 15, 20, 24, 29, 33]} />
        </Stage>
      ),
    },
    {
      speaker: 'Tuyên ngôn Độc lập (2/9/1945)',
      speakerColor: '#F6D155',
      line: '"Tất cả mọi người đều sinh ra bình đẳng... quyền được sống, quyền tự do và quyền mưu cầu hạnh phúc."',
      scene: () => (
        <Stage>
          <Art name="le_dai" move="out">
            {[[760, 170], [860, 120], [990, 165], [1100, 220]].map(([x, y], i) => (
              <path key={i} className="cine-bird" style={{ animationDelay: `${i * 0.4}s` }} d={`M ${x - 24} ${y} Q ${x - 8} ${y - 16} ${x} ${y} Q ${x + 8} ${y - 16} ${x + 24} ${y}`} fill="none" stroke="#FFF9E6" strokeWidth="5" strokeLinecap="round" />
            ))}
          </Art>
        </Stage>
      ),
    },
    {
      speaker: 'Minh · Khởi đầu kỷ nguyên Độc lập',
      speakerColor: '#E8C547',
      line: '"Nước Việt Nam có quyền hưởng tự do và độc lập, và sự thực đã thành một nước tự do và độc lập."',
      scene: () => (
        <Stage><Art name="dong_bao"><Confetti count={90} /></Art><CrowdSilhouettes baseY={718} count={32} color="#24120B" raisedArms flagIndices={[2, 6, 11, 16, 21, 26, 29]} /></Stage>
      ),
    },
  ],
  tanks_retreat: [
    {
      speaker: 'Trước Trại Bảo an binh · Trưa 19/8/1945',
      speakerColor: '#E8C547',
      line: 'Nòng pháo đen ngòm chĩa thẳng ra đường. Cả hàng người nắm chặt tay nhau, không ai lùi bước.',
      scene: () => (
        <TankScene phase="aim"><CrowdSilhouettes baseY={718} count={24} color="#120E0B" flagIndices={[2, 7, 12]} /></TankScene>
      ),
    },
    {
      speaker: 'Đại diện cách mạng',
      speakerColor: '#EAE2D0',
      line: 'Sau cuộc thương lượng kiên trì, viên chỉ huy Nhật hạ kiếm lệnh. Nòng pháo từ từ chúc xuống.',
      scene: () => (
        <TankScene phase="droop"><CrowdSilhouettes baseY={718} count={24} color="#120E0B" flagIndices={[2, 7, 12]} /></TankScene>
      ),
    },
    {
      speaker: 'Minh',
      speakerColor: '#E8C547',
      line: 'Xích sắt nghiến trên đá, xe tăng Nhật lùi dần rồi rút khỏi ngã tư. Cánh cổng trại mở toang!',
      scene: () => (
        <TankScene phase="leave"><CrowdSilhouettes baseY={718} count={28} color="#17120E" raisedArms flagIndices={[1, 6, 11, 17]} /><Confetti /></TankScene>
      ),
    },
  ],
};

interface CinematicSequenceProps {
  sequenceId: CinematicSequenceId;
  onComplete: () => void;
}

export const CinematicSequence: React.FC<CinematicSequenceProps> = ({ sequenceId, onComplete }) => {
  const frames = SEQUENCES[sequenceId];
  const [frameIdx, setFrameIdx] = useState(0);

  useEffect(() => {
    setFrameIdx(0);
  }, [sequenceId]);

  const handleAdvance = () => {
    soundEngine.playPaperRustle();
    if (frameIdx < frames.length - 1) {
      setFrameIdx((prev) => prev + 1);
    } else {
      soundEngine.playStampSuccess();
      onComplete();
    }
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowRight') {
        e.preventDefault();
        handleAdvance();
      } else if (e.code === 'Escape') {
        e.preventDefault();
        onComplete();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const frame = frames[frameIdx];

  return (
    <div
      role="dialog"
      aria-label={frame.speaker}
      onClick={handleAdvance}
      className="fixed inset-0 z-50 bg-[#0B0A09] overflow-hidden cursor-pointer select-none"
    >
      {/* Full-viewport animated illustrated artwork */}
      <div
        key={`${sequenceId}_${frameIdx}`}
        className="absolute inset-0 w-full h-full cine-frame"
      >
        {frame.scene()}
      </div>

      {/* Gentle bottom gradient purely for subtitle readability (no box) */}
      <div
        className="absolute inset-x-0 bottom-0 h-56 pointer-events-none"
        style={{
          background:
            'linear-gradient(to top, rgba(11,10,9,0.78) 0%, rgba(11,10,9,0.34) 48%, rgba(11,10,9,0) 100%)',
        }}
      />

      {/* Clean visual-novel bottom-centered speaker & outlined subtitle (modeled after reference image) */}
      <div key={`t_${frameIdx}`} className="cine-caption absolute inset-x-0 bottom-11 sm:bottom-12 px-6 flex flex-col items-center text-center pointer-events-none">
        <div
          className="font-display font-bold text-lg sm:text-2xl tracking-wide mb-1.5"
          style={{ color: frame.speakerColor || '#E8C547', ...SPEAKER_OUTLINE_STYLE }}
        >
          {frame.speaker}
        </div>
        <p
          className="max-w-3xl text-base sm:text-xl font-medium text-[#FFFFFF] leading-snug"
          style={OUTLINE_TEXT_STYLE}
        >
          {frame.line}
        </p>
      </div>

      {/* Faint unobtrusive bottom utility controls */}
      <div
        className="absolute inset-x-0 bottom-3 flex items-center justify-center gap-6 text-[11px] sm:text-xs font-mono-tabular text-[#EAE2D0]/75"
        onClick={(e) => e.stopPropagation()}
      >
        <span className="flex items-center gap-1.5" aria-hidden="true">
          {frames.map((_, idx) => (
            <span
              key={idx}
              className={`w-1.5 h-1.5 rounded-full transition-colors ${
                idx === frameIdx ? 'bg-[#F6D155]' : 'bg-[#EAE2D0]/35'
              }`}
            />
          ))}
        </span>
        <button
          type="button"
          onClick={handleAdvance}
          className="hover:text-[#F6D155] transition-colors"
          style={SPEAKER_OUTLINE_STYLE}
        >
          {frameIdx < frames.length - 1 ? 'Tiếp tục' : 'Hoàn tất'}
        </button>
        <button
          type="button"
          onClick={onComplete}
          className="hover:text-[#EAE2D0] text-[#EAE2D0]/60 transition-colors"
          style={SPEAKER_OUTLINE_STYLE}
        >
          Bỏ qua
        </button>
      </div>
    </div>
  );
};
