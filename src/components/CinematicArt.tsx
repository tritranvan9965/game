import React from 'react';

/** Khung SVG 1280×720 dùng chung cho mọi cảnh cắt. */
export const Stage: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <svg viewBox="0 0 1280 720" className="w-full h-full object-cover" preserveAspectRatio="xMidYMid slice">
    {children}
  </svg>
);

/** Tranh vẽ lại từ ảnh tư liệu (phạm vi công cộng), máy quay lia và phóng chậm. */
export const Art: React.FC<{ name: string; move?: 'in' | 'out' | 'left'; children?: React.ReactNode }> = ({
  name,
  move = 'in',
  children,
}) => (
  <>
    <g className={`cine-pan-${move}`}>
      <image href={`/assets/history/art_${name}.webp`} width="1280" height="720" preserveAspectRatio="xMidYMid slice" />
    </g>
    {children}
    <text x="1262" y="24" textAnchor="end" fontSize="15" fill="#F4EEDD" opacity="0.75" stroke="#0B0A09" strokeWidth="3" paintOrder="stroke">
      Tranh vẽ lại từ ảnh tư liệu
    </text>
  </>
);

const star = (cx: number, cy: number, r: number) =>
  Array.from({ length: 10 }, (_, i) => {
    const rad = i % 2 === 0 ? r : r * 0.39;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    return `${(cx + Math.cos(a) * rad).toFixed(1)},${(cy + Math.sin(a) * rad).toFixed(1)}`;
  }).join(' ');

/** Ngôi sao cánh phình của lá cờ giai đoạn 1945–1955. */
const plumpStar = (cx: number, cy: number, r: number) =>
  Array.from({ length: 10 }, (_, i) => {
    const rad = i % 2 === 0 ? r : r * 0.5;
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    return `${(cx + Math.cos(a) * rad).toFixed(1)},${(cy + Math.sin(a) * rad).toFixed(1)}`;
  }).join(' ');

/**
 * Cờ vải phấp phới kiểu tranh tư liệu: màu đỏ trầm, nếp gấp đậm nhạt, viền mực, sao cánh phình.
 * Góc trên bên trái (phía cán cờ) tại (x, y).
 */
export const WavingFlag: React.FC<{ x: number; y: number; w: number; h: number; dur?: number }> = ({ x, y, w, h, dur = 1.8 }) => {
  // Mép trên và dưới gợn sóng, biên độ tăng dần về phía đuôi cờ
  const wave = (t: number, k: number) => Math.sin(t * Math.PI * 2.2) * h * 0.11 * t * k;
  const at = (t: number, edge: number, k: number) => `${(x + w * t).toFixed(1)} ${(y + edge * h + wave(t, k) + h * 0.05 * t).toFixed(1)}`;
  const band = (from: number, to: number, k: number) => {
    const steps = Array.from({ length: 7 }, (_, i) => from + ((to - from) * i) / 6);
    return `M ${steps.map((t) => at(t, 0, k)).join(' L ')} L ${[...steps].reverse().map((t) => at(t, 1, k)).join(' L ')} Z`;
  };
  const flap = (d: (k: number) => string) => (
    <animate attributeName="d" dur={`${dur}s`} repeatCount="indefinite" values={`${d(1)};${d(-1)};${d(1)}`} />
  );
  const cloth = (k: number) => band(0, 1, k);
  const dark = (k: number) => band(0.3, 0.48, k);
  const light = (k: number) => band(0.66, 0.82, k);
  const ink = Math.max(1.5, h * 0.028);
  return (
    <g>
      <path d={cloth(1)} fill="#A8261C">{flap(cloth)}</path>
      <path d={dark(1)} fill="#5E0F0B" opacity="0.38">{flap(dark)}</path>
      <path d={light(1)} fill="#F08A5A" opacity="0.22">{flap(light)}</path>
      <polygon points={plumpStar(x + w * 0.47, y + h * 0.53, h * 0.31)} fill="#E9C45A" stroke="#6B3A10" strokeWidth={ink * 0.6}>
        <animateTransform attributeName="transform" type="translate" dur={`${dur}s`} repeatCount="indefinite" values={`0 ${h * 0.025};0 ${-h * 0.025};0 ${h * 0.025}`} />
      </polygon>
      <path d={cloth(1)} fill="none" stroke="#2A0B07" strokeWidth={ink} strokeLinejoin="round">{flap(cloth)}</path>
    </g>
  );
};

/** Cột cờ; rise > 0: lá cờ được kéo từ chân lên đỉnh trong chừng ấy giây. */
export const FlagPole: React.FC<{ x: number; top: number; bottom: number; w: number; h: number; rise?: number; low?: boolean }> = ({
  x,
  top,
  bottom,
  w,
  h,
  rise = 0,
  low = false,
}) => (
  <g>
    <rect x={x - 6} y={top} width="12" height={bottom - top} fill="#EDE4CC" stroke="#4D3D2A" strokeWidth="2" />
    <circle cx={x} cy={top - 6} r="11" fill="#F2C86A" />
    <line x1={x + 12} y1={top + 4} x2={x + 12} y2={bottom} stroke="#4D3D2A" strokeWidth="2.5" />
    <g>
      {rise > 0 && (
        <animateTransform attributeName="transform" type="translate" dur={`${rise}s`} fill="freeze" calcMode="spline" keySplines="0.3 0 0.4 1" keyTimes="0;1" values={`0 ${bottom - top - h - 40};0 0`} />
      )}
      <WavingFlag x={x + 6} y={low ? bottom - h - 40 : top + 10} w={w} h={h} />
    </g>
  </g>
);

/** Giấy đỏ vàng và lá rơi. */
export const Confetti: React.FC<{ count?: number }> = ({ count = 60 }) => (
  <g>
    {Array.from({ length: count }, (_, i) => (
      <rect
        key={i}
        className="cine-fall"
        x={(i * 197) % 1280}
        y={-24}
        width={6 + (i % 4) * 2}
        height={10 + (i % 3) * 3}
        fill={i % 3 === 0 ? '#F6D155' : '#D6342A'}
        style={{ animationDelay: `${-((i * 0.47) % 6)}s`, animationDuration: `${4.5 + (i % 5) * 0.7}s` }}
      />
    ))}
  </g>
);

/** Bụi nắng lơ lửng. */
export const Motes: React.FC = () => (
  <g fill="#FFF3C4">
    {Array.from({ length: 34 }, (_, i) => (
      <circle
        key={i}
        className="cine-mote"
        cx={(i * 383) % 1280}
        cy={120 + ((i * 131) % 540)}
        r={1.5 + (i % 3)}
        style={{ animationDelay: `${-(i % 9)}s`, animationDuration: `${7 + (i % 4)}s` }}
      />
    ))}
  </g>
);

// ================= CẢNH XE TĂNG =================
const SideTank: React.FC<{ x: number; y: number; k: number; droop: boolean; leaving: boolean }> = ({ x, y, k, droop, leaving }) => (
  <g transform={`translate(${x} ${y}) scale(${k})`}>
    <g className={leaving ? 'cine-drive' : 'cine-idle'}>
      {leaving && (
        <g fill="#8A7E6A">
          {[0, 1, 2, 3, 4].map((i) => (
            <circle key={i} className="cine-smoke" cx={20} cy={120} r={24} style={{ animationDelay: `${-i * 0.3}s` }} />
          ))}
        </g>
      )}
      <rect x="0" y="100" width="400" height="76" rx="38" fill="#1C1D18" />
      {[40, 120, 200, 280, 360].map((cx) => (
        <g key={cx} transform={`translate(${cx} 138)`}>
          <circle r="28" fill="#4A4B40" />
          <g>
            {leaving && <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="0.8s" repeatCount="indefinite" />}
            <path d="M-24 0H24M0 -24V24" stroke="#1C1D18" strokeWidth="7" />
          </g>
          <circle r="8" fill="#9E9382" />
        </g>
      ))}
      <path d="M 10 104 L 40 52 L 370 52 L 396 104 Z" fill="#545C46" stroke="#1E2018" strokeWidth="4" />
      <g transform="translate(200 52)">
        <g className={droop ? 'cine-droop' : leaving ? '' : 'cine-aim'} transform={leaving ? 'rotate(-13)' : undefined}>
          <rect x="-250" y="-40" width="180" height="18" fill="#23261D" />
          <rect x="-262" y="-44" width="20" height="26" fill="#23261D" />
        </g>
        <path d="M -82 0 L -66 -62 L 62 -62 L 90 0 Z" fill="#66704F" stroke="#1E2018" strokeWidth="4" />
        <rect x="-12" y="-80" width="50" height="20" rx="8" fill="#3B412F" />
        <circle cx="30" cy="-28" r="15" fill="#B8251E" />
      </g>
    </g>
  </g>
);

export const TankScene: React.FC<{ phase: 'aim' | 'droop' | 'leave'; children?: React.ReactNode }> = ({ phase, children }) => (
  <Stage>
    <rect width="1280" height="720" fill={phase === 'leave' ? '#D9A55B' : '#7C6A58'} />
    <circle cx="640" cy="230" r="190" fill="#FFF0BA" opacity={phase === 'aim' ? 0.18 : 0.45} />
    {/* Trại Bảo an binh và cánh cổng */}
    <path d="M 300 470 V 210 L 640 120 L 980 210 V 470 Z" fill="#3B2D22" />
    {[350, 440, 800, 890].map((x) => (
      <rect key={x} x={x} y="260" width="50" height="86" fill="#17110D" />
    ))}
    <rect x="540" y="290" width="200" height="180" fill="#17110D" />
    <g className={phase === 'leave' ? 'cine-gate-l' : ''} style={{ transformOrigin: '540px 380px' }}>
      <rect x="540" y="290" width="100" height="180" fill="#6B5139" stroke="#1E140F" strokeWidth="5" />
    </g>
    <g className={phase === 'leave' ? 'cine-gate-r' : ''} style={{ transformOrigin: '740px 380px' }}>
      <rect x="640" y="290" width="100" height="180" fill="#6B5139" stroke="#1E140F" strokeWidth="5" />
    </g>
    <rect y="470" width="1280" height="250" fill="#4E4032" />
    <SideTank x={520} y={400} k={0.8} droop={phase === 'droop'} leaving={phase === 'leave'} />
    <SideTank x={760} y={440} k={1.05} droop={phase === 'droop'} leaving={phase === 'leave'} />
    {children}
  </Stage>
);
