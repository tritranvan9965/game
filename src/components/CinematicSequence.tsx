import React, { useEffect, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';

export type CinematicSequenceId = 'rally_17_8' | 'hoist_palace' | 'declaration_2_9';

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
      <g key={i}>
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
            <path
              d={`M ${x + 22} ${y - 108} Q ${x + 56} ${y - 118} ${x + 88} ${y - 102} L ${x + 84} ${y - 60} Q ${x + 52} ${y - 74} ${x + 22} ${y - 64} Z`}
              fill="#C82820"
            />
            <StarPath cx={x + 54} cy={y - 84} r={12} />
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
        <svg viewBox="0 0 1280 720" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="sky17a" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1B1F34" />
              <stop offset="55%" stopColor="#6D4532" />
              <stop offset="100%" stopColor="#D49B42" />
            </linearGradient>
          </defs>
          <rect width="1280" height="720" fill="url(#sky17a)" />
          <circle cx="640" cy="280" r="150" fill="#F2C166" opacity="0.22" />
          {/* Opera House silhouette */}
          <rect x="240" y="210" width="800" height="270" fill="#2A2018" />
          <polygon points="220,210 640,120 1060,210" fill="#1F1711" />
          <rect x="330" y="250" width="620" height="90" fill="#3B2D20" />
          {[360, 460, 560, 660, 760, 860].map((cx) => (
            <rect key={cx} x={cx} y="250" width="22" height="190" fill="#4B3A2A" />
          ))}
          <rect x="440" y="370" width="400" height="18" fill="#68523B" />
          {/* Front crowd watching silently */}
          <CrowdSilhouettes baseY={705} count={24} color="#110D0A" />
        </svg>
      ),
    },
    {
      speaker: 'Người dân trong hàng ngũ',
      speakerColor: '#EAE2D0',
      line: 'Tiếng trống ngực dồn dập khi lính Bảo an đứng dọc hàng rào. Bàn tay bạn siết chặt cán cờ giấu trong áo.',
      scene: () => (
        <svg viewBox="0 0 1280 720" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="sky17b" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#14131B" />
              <stop offset="100%" stopColor="#4F2A22" />
            </linearGradient>
          </defs>
          <rect width="1280" height="720" fill="url(#sky17b)" />
          {/* Dramatic spotlight on balcony */}
          <polygon points="480,0 800,0 940,560 340,560" fill="#F2D07B" opacity="0.1" />
          {/* Balcony ledge */}
          <rect x="0" y="340" width="1280" height="380" fill="#1F1813" />
          {/* Silhouetted hand gripping folded red cloth */}
          <g transform="translate(560, 290) rotate(-14)">
            <rect x="30" y="40" width="24" height="320" rx="6" fill="#4A321F" />
            <path d="M -25 70 C 40 20, 120 40, 150 110 L 110 210 C 60 190, 20 205, -20 180 Z" fill="#B8251E" />
            <StarPath cx={68} cy={120} r={24} />
            <ellipse cx="42" cy="175" rx="46" ry="30" fill="#140F0C" />
          </g>
          {/* Tension vignette */}
          <rect width="1280" height="720" fill="none" stroke="#B8251E" strokeWidth="18" opacity="0.28" />
        </svg>
      ),
    },
    {
      speaker: 'Tiếng reo dậy đất trời',
      speakerColor: '#D6342A',
      line: 'Một lá cờ đỏ sao vàng khổng lồ đột ngột buông xuống từ ban công Nhà hát Lớn!',
      scene: () => (
        <svg viewBox="0 0 1280 720" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="sky17c" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#3B1A16" />
              <stop offset="60%" stopColor="#8F2E1E" />
              <stop offset="100%" stopColor="#E8A948" />
            </linearGradient>
          </defs>
          <rect width="1280" height="720" fill="url(#sky17c)" />
          {/* Opera House behind */}
          <rect x="180" y="120" width="920" height="340" fill="#2A1C16" />
          <polygon points="150,120 640,36 1130,120" fill="#1E140F" />
          {/* Giant cascading red flag */}
          <g className="animate-pulse">
            <path
              d="M 460 120 L 820 120 L 845 450 Q 640 495 435 446 Z"
              fill="#C82820"
              stroke="#7E1611"
              strokeWidth="4"
            />
            <StarPath cx={640} cy={290} r={78} fill="#F6D155" />
          </g>
          {/* Radiant golden sunbeams */}
          <polygon points="640,280 0,0 240,0" fill="#F6D155" opacity="0.1" />
          <polygon points="640,280 1040,0 1280,0" fill="#F6D155" opacity="0.1" />
          <CrowdSilhouettes baseY={715} count={26} color="#120B08" raisedArms />
        </svg>
      ),
    },
    {
      speaker: 'Minh',
      speakerColor: '#E8C547',
      line: 'Tiến quân ca vang lên khắp quảng trường. Cờ của bạn hòa vào biển cờ đỏ — cuộc meeting đã đổi chủ!',
      scene: () => (
        <svg viewBox="0 0 1280 720" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="sky17d" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#6D231B" />
              <stop offset="45%" stopColor="#B84B2A" />
              <stop offset="100%" stopColor="#F2C86A" />
            </linearGradient>
          </defs>
          <rect width="1280" height="720" fill="url(#sky17d)" />
          <circle cx="640" cy="360" r="240" fill="#F6D155" opacity="0.24" />
          {/* Sea of banners and waving red flags */}
          <CrowdSilhouettes
            baseY={718}
            count={30}
            color="#1A0E0A"
            raisedArms
            flagIndices={[2, 5, 9, 12, 16, 20, 23, 27]}
          />
          {/* Foreground giant fluttering flag */}
          <path d="M 100 720 L 140 160 L 154 160 L 116 720 Z" fill="#4A321F" />
          <path d="M 148 164 Q 360 112 580 182 L 552 382 Q 340 326 144 366 Z" fill="#D12D24" />
          <StarPath cx={350} cy={262} r={54} />
        </svg>
      ),
    },
  ],

  hoist_palace: [
    {
      speaker: 'Sân Phủ Khâm sai Bắc Bộ · Chiều 19/8/1945',
      speakerColor: '#E8C547',
      line: 'Cánh cổng sắt đã mở toang. Dưới chân cột cờ cao vút, hàng ngàn ánh mắt ngước lên bầu trời thu.',
      scene: () => (
        <svg viewBox="0 0 1280 720" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="sky19a" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1E4B78" />
              <stop offset="65%" stopColor="#5D92B6" />
              <stop offset="100%" stopColor="#E6C98E" />
            </linearGradient>
          </defs>
          <rect width="1280" height="720" fill="url(#sky19a)" />
          {/* Palace roof edge */}
          <rect x="0" y="420" width="1280" height="300" fill="#8C6E3B" />
          <rect x="0" y="420" width="1280" height="26" fill="#5E4927" />
          {/* Tall flagpole */}
          <rect x="632" y="80" width="16" height="540" fill="#E6DEC8" />
          <circle cx="640" cy="76" r="14" fill="#F2C86A" />
          {/* Flag starting low */}
          <path d="M 648 410 Q 750 432 850 400 L 836 520 Q 740 546 648 518 Z" fill="#C82820" />
          <StarPath cx={748} cy={466} r={28} />
          <CrowdSilhouettes baseY={718} count={26} color="#17120E" />
        </svg>
      ),
    },
    {
      speaker: 'Minh',
      speakerColor: '#E8C547',
      line: 'Bạn kéo căng sợi dây ròng rọc. Lá cờ đỏ sao vàng lướt nhẹ lên cao giữa tiếng vỗ tay dậy sóng.',
      scene: () => (
        <svg viewBox="0 0 1280 720" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="sky19b" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1B568A" />
              <stop offset="60%" stopColor="#65A1C4" />
              <stop offset="100%" stopColor="#F0D49B" />
            </linearGradient>
          </defs>
          <rect width="1280" height="720" fill="url(#sky19b)" />
          <circle cx="960" cy="180" r="120" fill="#FFF3C4" opacity="0.45" />
          <rect x="632" y="70" width="16" height="650" fill="#EAE2D0" />
          <line x1="658" y1="80" x2="658" y2="720" stroke="#4D3D2A" strokeWidth="3" />
          <circle cx="640" cy="68" r="14" fill="#F2C86A" />
          {/* Flag climbing halfway */}
          <path d="M 648 220 Q 790 190 924 240 L 906 382 Q 770 338 648 370 Z" fill="#C82820" />
          <StarPath cx={782} cy={296} r={38} />
          <CrowdSilhouettes baseY={720} count={28} color="#17120E" raisedArms />
        </svg>
      ),
    },
    {
      speaker: 'Hà Nội · 19/8/1945',
      speakerColor: '#D6342A',
      line: 'Lá cờ đã chạm đỉnh cột, tung bay kiêu hãnh giữa nền trời xanh ngắt. Từ đây, chính quyền đã về tay nhân dân!',
      scene: () => (
        <svg viewBox="0 0 1280 720" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="sky19c" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#144D85" />
              <stop offset="55%" stopColor="#4F96C9" />
              <stop offset="100%" stopColor="#F5DC9F" />
            </linearGradient>
          </defs>
          <rect width="1280" height="720" fill="url(#sky19c)" />
          <polygon points="640,120 0,0 320,0" fill="#FFF3C4" opacity="0.16" />
          <polygon points="640,120 960,0 1280,0" fill="#FFF3C4" opacity="0.16" />
          <circle cx="640" cy="140" r="180" fill="#FFF3C4" opacity="0.22" />
          {/* Flag soaring proudly at the very top */}
          <rect x="420" y="96" width="18" height="624" fill="#F0E8D4" />
          <circle cx="429" cy="92" r="16" fill="#F6D155" />
          <path d="M 438 112 Q 660 58 886 132 L 856 352 Q 640 286 438 334 Z" fill="#D12D24" />
          <StarPath cx={650} cy={222} r={62} />
          <CrowdSilhouettes baseY={720} count={28} color="#17120E" raisedArms flagIndices={[3, 8, 19, 24]} />
        </svg>
      ),
    },
  ],

  declaration_2_9: [
    {
      speaker: 'Quảng trường Ba Đình · 14:00 ngày 2/9/1945',
      speakerColor: '#E8C547',
      line: 'Nắng thu Ba Đình rực rỡ chưa từng thấy. Hàng chục vạn đồng bào tề tựu dưới rừng cờ đỏ sao vàng.',
      scene: () => (
        <svg viewBox="0 0 1280 720" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="skybd1" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1B5A94" />
              <stop offset="58%" stopColor="#77B1D6" />
              <stop offset="100%" stopColor="#F6E0A2" />
            </linearGradient>
          </defs>
          <rect width="1280" height="720" fill="url(#skybd1)" />
          <circle cx="640" cy="180" r="180" fill="#FFF7D6" opacity="0.38" />
          {/* Wooden Independence Platform */}
          <rect x="470" y="310" width="340" height="160" fill="#6E4E2E" />
          <rect x="450" y="294" width="380" height="24" fill="#9E764B" />
          <rect x="598" y="330" width="84" height="54" fill="#C82820" />
          <StarPath cx={640} cy={357} r={14} />
          {/* Towering side flag */}
          <rect x="330" y="70" width="12" height="440" fill="#E8E0CC" />
          <path d="M 342 84 Q 420 62 496 90 L 486 168 Q 412 142 342 162 Z" fill="#D12D24" />
          <StarPath cx={416} cy={124} r={20} />
          <CrowdSilhouettes
            baseY={718}
            count={34}
            color="#1F150E"
            flagIndices={[1, 4, 8, 13, 19, 24, 28, 31]}
          />
        </svg>
      ),
    },
    {
      speaker: 'Lễ đài gỗ · Ba Đình',
      speakerColor: '#EAE2D0',
      line: 'Trên lễ đài cao giữa quảng trường, vị Chủ tịch giản dị trong bộ áo kaki bước ra trước micro.',
      scene: () => (
        <svg viewBox="0 0 1280 720" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="skybd2" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1E5280" />
              <stop offset="65%" stopColor="#94BDD4" />
              <stop offset="100%" stopColor="#F5DBA0" />
            </linearGradient>
          </defs>
          <rect width="1280" height="720" fill="url(#skybd2)" />
          {/* Sun rays fanning out */}
          <polygon points="640,210 0,0 180,0" fill="#FFF7D6" opacity="0.16" />
          <polygon points="640,210 1100,0 1280,0" fill="#FFF7D6" opacity="0.16" />
          {/* Red drape backdrop */}
          <rect x="380" y="180" width="520" height="540" fill="#8C1E18" opacity="0.22" />
          {/* Respectful distant silhouette at podium microphone */}
          <rect x="440" y="420" width="400" height="300" fill="#5D4227" />
          <rect x="420" y="400" width="440" height="28" fill="#8E683E" />
          {/* Leader silhouette */}
          <ellipse cx="640" cy="260" rx="34" ry="42" fill="#2A221B" />
          <path d="M 562 404 Q 568 302 640 298 Q 712 302 718 404 Z" fill="#8E8168" />
          {/* Microphone stand */}
          <rect x="636" y="328" width="8" height="82" fill="#1E1C1A" />
          <ellipse cx="640" cy="318" rx="14" ry="18" fill="#3B3732" stroke="#D49B42" strokeWidth="2" />
        </svg>
      ),
    },
    {
      speaker: 'Chủ tịch Hồ Chí Minh',
      speakerColor: '#F6D155',
      line: '"Tôi nói đồng bào nghe rõ không?" — Biển người hàng chục vạn trái tim đồng thanh hô vang: "RÕ!"',
      scene: () => (
        <svg viewBox="0 0 1280 720" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="skybd3" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#992A1E" />
              <stop offset="50%" stopColor="#D4742E" />
              <stop offset="100%" stopColor="#F6D87E" />
            </linearGradient>
          </defs>
          <rect width="1280" height="720" fill="url(#skybd3)" />
          {/* Expanding soundwave rings */}
          {[140, 240, 350, 470].map((r, i) => (
            <circle
              key={r}
              cx="640"
              cy="280"
              r={r}
              fill="none"
              stroke="#FFF7D6"
              strokeWidth={3}
              opacity={0.38 - i * 0.08}
            />
          ))}
          <StarPath cx={640} cy={220} r={54} fill="#F6D155" />
          <CrowdSilhouettes
            baseY={720}
            count={36}
            color="#1A0D08"
            raisedArms
            flagIndices={[0, 3, 7, 11, 15, 20, 24, 29, 33]}
          />
        </svg>
      ),
    },
    {
      speaker: 'Tuyên ngôn Độc lập (2/9/1945)',
      speakerColor: '#F6D155',
      line: '"Tất cả mọi người đều sinh ra bình đẳng... quyền được sống, quyền tự do và quyền mưu cầu hạnh phúc."',
      scene: () => (
        <svg viewBox="0 0 1280 720" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="skybd4" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#1B4E80" />
              <stop offset="45%" stopColor="#4F96C4" />
              <stop offset="100%" stopColor="#F7E3A8" />
            </linearGradient>
          </defs>
          <rect width="1280" height="720" fill="url(#skybd4)" />
          {/* Radiant soaring birds / doves of freedom */}
          {[
            { x: 240, y: 180 },
            { x: 340, y: 140 },
            { x: 910, y: 160 },
            { x: 1020, y: 210 },
          ].map((b, i) => (
            <path
              key={i}
              d={`M ${b.x - 24} ${b.y} Q ${b.x - 8} ${b.y - 16} ${b.x} ${b.y} Q ${b.x + 8} ${b.y - 16} ${b.x + 24} ${b.y}`}
              fill="none"
              stroke="#FFF9E6"
              strokeWidth="4"
              strokeLinecap="round"
            />
          ))}
          {/* Huge sunlit red flag filling sky */}
          <path d="M 380 110 Q 640 52 910 126 L 882 376 Q 636 306 374 364 Z" fill="#D12D24" />
          <StarPath cx={638} cy={236} r={74} />
          <rect x="372" y="102" width="14" height="618" fill="#EFE6CE" />
        </svg>
      ),
    },
    {
      speaker: 'Minh · Khởi đầu kỷ nguyên Độc lập',
      speakerColor: '#E8C547',
      line: '"Nước Việt Nam có quyền hưởng tự do và độc lập, và sự thực đã thành một nước tự do và độc lập."',
      scene: () => (
        <svg viewBox="0 0 1280 720" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice">
          <defs>
            <linearGradient id="skybd5" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#261C14" />
              <stop offset="35%" stopColor="#9E3B1E" />
              <stop offset="72%" stopColor="#E6A943" />
              <stop offset="100%" stopColor="#FFF0BA" />
            </linearGradient>
          </defs>
          <rect width="1280" height="720" fill="url(#skybd5)" />
          <circle cx="640" cy="400" r="240" fill="#FFF2B8" opacity="0.52" />
          <polygon points="640,400 0,0 260,0" fill="#FFF2B8" opacity="0.16" />
          <polygon points="640,400 500,0 780,0" fill="#FFF2B8" opacity="0.14" />
          <polygon points="640,400 1020,0 1280,0" fill="#FFF2B8" opacity="0.16" />
          <CrowdSilhouettes
            baseY={720}
            count={32}
            color="#24120B"
            raisedArms
            flagIndices={[2, 6, 11, 16, 21, 26, 29]}
          />
        </svg>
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
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowRight' || e.code === 'KeyZ') {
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
        className="absolute inset-0 w-full h-full transition-opacity duration-500 ease-out"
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
      <div className="absolute inset-x-0 bottom-11 sm:bottom-12 px-6 flex flex-col items-center text-center pointer-events-none">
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
