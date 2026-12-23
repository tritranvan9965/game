import React, { useEffect, useRef, useState } from 'react';
import { GameStateSnapshot, RoomId } from '../types/game';
import { soundEngine } from '../audio/soundEngine';

interface RouteNode {
  id: RoomId;
  label: string;
  chapter: 1 | 2 | 3;
  x: number;
  y: number;
  orderIndex: number;
}

const ROUTE_NODES: RouteNode[] = [
  // Chapter 1
  { id: 'ch1_gac_tro', label: 'Gác trọ', chapter: 1, x: 115, y: 78, orderIndex: 0 },
  { id: 'ch1_pho_dem', label: 'Phố cũ về đêm', chapter: 1, x: 370, y: 78, orderIndex: 1 },
  { id: 'ch1_ngo_cho', label: 'Ngõ chợ · Hiệu in', chapter: 1, x: 640, y: 78, orderIndex: 2 },

  // Chapter 2
  { id: 'ch2_rap_hat', label: 'Rạp hát 15/8', chapter: 2, x: 115, y: 192, orderIndex: 3 },
  { id: 'ch2_pho_noi_thanh', label: 'Phố nội thành 16/8', chapter: 2, x: 370, y: 192, orderIndex: 4 },
  { id: 'ch2_xuong_may', label: 'Xưởng máy', chapter: 2, x: 220, y: 250, orderIndex: 5 },
  { id: 'ch2_cho_hom', label: 'Chợ Hôm', chapter: 2, x: 370, y: 250, orderIndex: 5 },
  { id: 'ch2_truong_hoc', label: 'Trường học', chapter: 2, x: 520, y: 250, orderIndex: 5 },
  { id: 'ch2_nha_hat_lon', label: 'Nhà hát 17/8', chapter: 2, x: 660, y: 192, orderIndex: 6 },

  // Chapter 3
  { id: 'ch3_xuat_quan', label: 'Nhà hát 19/8', chapter: 3, x: 76, y: 364, orderIndex: 7 },
  { id: 'ch3_trang_tien', label: 'Tràng Tiền', chapter: 3, x: 196, y: 364, orderIndex: 8 },
  { id: 'ch3_bao_an_binh', label: 'Bảo an binh', chapter: 3, x: 324, y: 364, orderIndex: 9 },
  { id: 'ch3_phu_kham_sai', label: 'Phủ Khâm sai', chapter: 3, x: 456, y: 364, orderIndex: 10 },
  { id: 'ch3_dem_19_8', label: 'Đêm 19/8', chapter: 3, x: 582, y: 364, orderIndex: 11 },
  { id: 'ch3_ba_dinh', label: 'Ba Đình 2/9', chapter: 3, x: 754, y: 364, orderIndex: 12 },
];

interface RouteEdgeDef {
  from: RoomId;
  to: RoomId;
  dashed?: boolean;
  badge?: string;
  customPath?: string;
  badgePos?: { x: number; y: number };
}

const ROUTE_EDGES: RouteEdgeDef[] = [
  { from: 'ch1_gac_tro', to: 'ch1_pho_dem' },
  { from: 'ch1_pho_dem', to: 'ch1_ngo_cho' },
  {
    from: 'ch1_ngo_cho',
    to: 'ch2_rap_hat',
    dashed: true,
    badge: '15/8',
    customPath: 'M 640 78 L 640 120 L 115 120 L 115 192',
    badgePos: { x: 378, y: 120 },
  },
  { from: 'ch2_rap_hat', to: 'ch2_pho_noi_thanh' },
  { from: 'ch2_pho_noi_thanh', to: 'ch2_xuong_may', dashed: true },
  { from: 'ch2_pho_noi_thanh', to: 'ch2_cho_hom', dashed: true },
  { from: 'ch2_pho_noi_thanh', to: 'ch2_truong_hoc', dashed: true },
  { from: 'ch2_pho_noi_thanh', to: 'ch2_nha_hat_lon' },
  {
    from: 'ch2_nha_hat_lon',
    to: 'ch3_xuat_quan',
    dashed: true,
    badge: '19/8',
    customPath: 'M 660 192 L 760 192 L 760 288 L 76 288 L 76 364',
    badgePos: { x: 418, y: 288 },
  },
  { from: 'ch3_xuat_quan', to: 'ch3_trang_tien' },
  { from: 'ch3_trang_tien', to: 'ch3_bao_an_binh' },
  { from: 'ch3_bao_an_binh', to: 'ch3_phu_kham_sai' },
  { from: 'ch3_phu_kham_sai', to: 'ch3_dem_19_8' },
  {
    from: 'ch3_dem_19_8',
    to: 'ch3_ba_dinh',
    dashed: true,
    badge: '2/9',
    badgePos: { x: 668, y: 364 },
  },
];

function getNode(id: RoomId): RouteNode {
  return ROUTE_NODES.find((n) => n.id === id) ?? ROUTE_NODES[0];
}

type Pt = { x: number; y: number };

/** Các điểm gấp khúc của một đoạn đường trên sơ đồ, theo đúng nét vẽ. */
function edgePoints(edge: RouteEdgeDef): Pt[] {
  if (!edge.customPath) return [getNode(edge.from), getNode(edge.to)];
  const n = edge.customPath.match(/-?\d+(\.\d+)?/g)!.map(Number);
  return n.flatMap((v, i) => (i % 2 ? [] : [{ x: v, y: n[i + 1] }]));
}

/** Đường đi ngắn nhất qua các đoạn nối, để chấm đỏ không cắt chéo sơ đồ. */
function routePoints(from: RoomId, to: RoomId): Pt[] {
  const queue: { id: RoomId; points: Pt[] }[] = [{ id: from, points: [getNode(from)] }];
  const seen = new Set<RoomId>([from]);
  while (queue.length) {
    const cur = queue.shift()!;
    if (cur.id === to) return cur.points;
    for (const edge of ROUTE_EDGES) {
      const next = edge.from === cur.id ? edge.to : edge.to === cur.id ? edge.from : null;
      if (!next || seen.has(next)) continue;
      seen.add(next);
      const seg = edge.from === cur.id ? edgePoints(edge) : [...edgePoints(edge)].reverse();
      queue.push({ id: next, points: [...cur.points, ...seg.slice(1)] });
    }
  }
  return [getNode(from), getNode(to)];
}

const pathLength = (points: Pt[]) =>
  points.slice(1).reduce((sum, p, i) => sum + Math.hypot(p.x - points[i].x, p.y - points[i].y), 0);

function pointAt(points: Pt[], distance: number): Pt {
  let left = distance;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1];
    const b = points[i];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    if (left <= len && len > 0) {
      return { x: a.x + ((b.x - a.x) * left) / len, y: a.y + ((b.y - a.y) * left) / len };
    }
    left -= len;
  }
  return points[points.length - 1];
}

function isHubDone(id: RoomId, gameState: GameStateSnapshot): boolean {
  const f = gameState.flags;
  if (id === 'ch2_xuong_may') return f.persuadedFactory;
  if (id === 'ch2_cho_hom') return f.persuadedMarket;
  if (id === 'ch2_truong_hoc') return f.persuadedSchool;
  return false;
}

export const RouteMapModal: React.FC<{
  mode: 'transition' | 'view';
  fromRoomId: RoomId;
  toRoomId: RoomId;
  gameState: GameStateSnapshot;
  dateTitle?: string;
  heading?: string;
  quote?: string;
  onSelectRoom?: (roomId: RoomId) => void;
  onClose: () => void;
}> = ({ mode, fromRoomId, toRoomId, gameState, dateTitle, heading, quote, onSelectRoom, onClose }) => {
  const [progress, setProgress] = useState(mode === 'transition' ? 0 : 1);
  const canJumpRooms = mode === 'view' && Boolean(gameState.freeRoamMode) && Boolean(onSelectRoom);

  const fromNode = getNode(fromRoomId);
  const toNode = getNode(toRoomId);

  // App vẽ lại liên tục và đưa vào hàm onClose mới; giữ bằng ref để hoạt cảnh không chạy lại.
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    if (mode !== 'transition') {
      setProgress(1);
      return;
    }
    setProgress(0);
    const start = performance.now();
    // Đường dài đi lâu hơn một chút
    const duration = Math.min(1700, Math.max(950, pathLength(routePoints(fromRoomId, toRoomId)) * 1.7));
    soundEngine.playMapTravel(duration);
    let raf = 0;

    const step = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      // Smooth easeInOutCubic
      const eased = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
      setProgress(eased);
      if (t < 1) {
        raf = window.requestAnimationFrame(step);
      }
    };
    raf = window.requestAnimationFrame(step);

    const autoTimer = window.setTimeout(() => closeRef.current(), dateTitle ? 3100 : 2400);
    return () => {
      window.cancelAnimationFrame(raf);
      window.clearTimeout(autoTimer);
    };
  }, [mode, fromRoomId, toRoomId, dateTitle]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'KeyZ' || e.code === 'Escape' || e.code === 'KeyM') {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const route = routePoints(fromRoomId, toRoomId);
  const total = pathLength(route);
  const travelled = total * (mode === 'transition' ? progress : 1);
  const cur = pointAt(route, travelled);
  // Đứng phía trên ô tên ở hai đầu, đi sát nét đường ở giữa
  const lift = 19 * Math.max(0, 1 - Math.min(travelled, total - travelled) / 60);
  const trail = [route[0]];
  let walked = 0;
  for (let i = 1; i < route.length; i++) {
    walked += Math.hypot(route[i].x - route[i - 1].x, route[i].y - route[i - 1].y);
    if (walked < travelled) trail.push(route[i]);
  }
  trail.push(cur);

  return (
    <div
      role="dialog"
      aria-label="Sơ đồ lộ trình Hà Nội 1945"
      onClick={mode === 'transition' ? onClose : undefined}
      className="fixed inset-0 z-50 bg-[#0B0A09]/92 flex items-center justify-center p-3 sm:p-6"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-4xl ink-panel p-4 sm:p-6 text-[#EAE2D0] shadow-2xl"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-3 border-b border-[#EAE2D0]/20">
          <div>
            <div className="text-[11px] font-mono-tabular uppercase tracking-[0.2em] text-[#D49B42]">
              {dateTitle || 'Sơ Đồ Lộ Trình · Hà Nội Mùa Thu 1945'}
            </div>
            <h2 className="font-display font-bold text-lg sm:text-2xl mt-0.5">
              {heading ||
                (mode === 'transition'
                  ? `${fromNode.label} → ${toNode.label}`
                  : `Vị trí hiện tại: ${toNode.label}`)}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              soundEngine.playUiClick();
              onClose();
            }}
            className="px-3.5 py-1.5 bg-[#B8251E] text-[#EAE2D0] text-xs font-semibold hover:bg-[#D6342A]"
          >
            {mode === 'transition' ? 'Tiếp tục [Space]' : 'Đóng [Esc]'}
          </button>
        </div>

        {/* Interactive SVG Route Graph matching the PDF diagram */}
        <div className="w-full bg-[#12100D] border border-[#EAE2D0]/20 p-2 sm:p-3 overflow-x-auto">
          <svg
            viewBox="0 0 840 406"
            className="w-full min-w-[580px] h-auto select-none"
            aria-hidden="true"
          >
            {/* Connecting route edges */}
            {ROUTE_EDGES.map((edge) => {
              const a = getNode(edge.from);
              const b = getNode(edge.to);
              const isActiveEdge =
                (edge.from === fromRoomId && edge.to === toRoomId) ||
                (edge.to === fromRoomId && edge.from === toRoomId);
              const mx = edge.badgePos ? edge.badgePos.x : (a.x + b.x) / 2;
              const my = edge.badgePos ? edge.badgePos.y : (a.y + b.y) / 2;
              const dPath = edge.customPath || `M ${a.x} ${a.y} L ${b.x} ${b.y}`;
              return (
                <g key={`${edge.from}-${edge.to}`}>
                  <path
                    d={dPath}
                    fill="none"
                    stroke={isActiveEdge ? '#E8C547' : 'rgba(212, 155, 66, 0.36)'}
                    strokeWidth={isActiveEdge ? 3 : 1.75}
                    strokeDasharray={edge.dashed ? '5 4' : undefined}
                  />
                  {edge.badge && (
                    <g>
                      <rect
                        x={mx - 19}
                        y={my - 9}
                        width={38}
                        height={18}
                        rx={2}
                        fill="#1E1A14"
                        stroke="#D49B42"
                        strokeWidth={1}
                      />
                      <text
                        x={mx}
                        y={my + 3}
                        textAnchor="middle"
                        fill="#E8C547"
                        fontSize="9"
                        fontWeight="700"
                        fontFamily="JetBrains Mono, monospace"
                      >
                        {edge.badge}
                      </text>
                    </g>
                  )}
                </g>
              );
            })}

            {/* Chapter row dividers & readable header labels (drawn above edges) */}
            <line x1="16" y1="120" x2="824" y2="120" stroke="rgba(234,226,208,0.08)" strokeDasharray="3 4" />
            <line x1="16" y1="288" x2="824" y2="288" stroke="rgba(234,226,208,0.08)" strokeDasharray="3 4" />
            <text
              x="16"
              y="24"
              fill="#9E9382"
              fontSize="11"
              fontWeight="700"
              fontFamily="JetBrains Mono, monospace"
              stroke="#12100D"
              strokeWidth="6"
              paintOrder="stroke"
            >
              CHƯƠNG 1 · ĐÊM TRƯỚC CƠN BÃO
            </text>
            <text
              x="16"
              y="140"
              fill="#D49B42"
              fontSize="11"
              fontWeight="700"
              fontFamily="JetBrains Mono, monospace"
              stroke="#12100D"
              strokeWidth="6"
              paintOrder="stroke"
            >
              CHƯƠNG 2 · NHỮNG NGÀY SỤC SÔI (15–17/8)
            </text>
            <text
              x="16"
              y="310"
              fill="#D6342A"
              fontSize="11"
              fontWeight="700"
              fontFamily="JetBrains Mono, monospace"
              stroke="#12100D"
              strokeWidth="6"
              paintOrder="stroke"
            >
              CHƯƠNG 3 · TỔNG KHỞI NGHĨA &amp; ĐỘC LẬP (19/8 – 2/9)
            </text>

            {mode === 'transition' && (
              <polyline
                points={trail.map((p) => `${p.x},${p.y}`).join(' ')}
                fill="none"
                stroke="#B8251E"
                strokeWidth={3.5}
                strokeLinejoin="round"
              />
            )}

            {/* Route nodes */}
            {ROUTE_NODES.map((node) => {
              const isTarget = node.id === toRoomId;
              const isOrigin = mode === 'transition' && node.id === fromRoomId;
              const hubDone = isHubDone(node.id, gameState);
              const visitedList = gameState.visitedRooms || ['ch1_gac_tro'];
              const isVisited =
                Boolean(gameState.freeRoamMode) ||
                visitedList.includes(node.id) ||
                isTarget ||
                isOrigin ||
                hubDone;
              const boxW = node.label.length > 14 ? 116 : 94;
              const boxH = 30;
              return (
                <g
                  key={node.id}
                  className={canJumpRooms ? 'cursor-pointer' : undefined}
                  role={canJumpRooms ? 'button' : undefined}
                  aria-label={canJumpRooms ? `Đi tới ${node.label}` : undefined}
                  onClick={
                    canJumpRooms
                      ? () => {
                          soundEngine.playUiClick();
                          onSelectRoom?.(node.id);
                        }
                      : undefined
                  }
                >
                  <rect
                    x={node.x - boxW / 2}
                    y={node.y - boxH / 2}
                    width={boxW}
                    height={boxH}
                    rx={2}
                    fill={
                      !isVisited
                        ? '#090807'
                        : isTarget
                        ? '#5A221D'
                        : '#2A251D'
                    }
                    stroke={
                      !isVisited
                        ? 'rgba(234,226,208,0.12)'
                        : isTarget
                        ? '#E8C547'
                        : isOrigin
                        ? '#9EABB8'
                        : '#D49B42'
                    }
                    strokeWidth={isTarget ? 2.2 : 1.2}
                  />
                  <text
                    x={node.x}
                    y={node.y + 4}
                    textAnchor="middle"
                    // Tên tiếng Anh dài hơn: ép cho vừa ô
                    fill={!isVisited ? 'rgba(158,147,130,0.32)' : '#EAE2D0'}
                    fontSize="10"
                    fontWeight={isTarget ? '700' : '600'}
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {!isVisited ? '???' : hubDone ? `✓ ${node.label}` : node.label}
                  </text>
                </g>
              );
            })}

            {/* Animated Minh position marker moving from previous location to current location */}
            <g transform={`translate(${cur.x}, ${cur.y - lift})`}>
              <circle r="9" fill="rgba(232, 197, 71, 0.28)" />
              <circle r="5.5" fill="#B8251E" stroke="#EAE2D0" strokeWidth="1.8" />
              <rect
                x={Math.max(20, gameState.playerName.length * 4 + 6) * -1}
                y="-24"
                width={Math.max(40, gameState.playerName.length * 8 + 12)}
                height="14"
                rx="2"
                fill="#12100D"
                stroke="#E8C547"
                strokeWidth="0.9"
              />
              <text
                y="-14"
                textAnchor="middle"
                fill="#E8C547"
                fontSize="8.5"
                fontWeight="700"
                fontFamily="JetBrains Mono, monospace"
              >
                {gameState.playerName}
              </text>
            </g>
          </svg>
        </div>

        {quote ? (
          <p className="mt-3 text-xs sm:text-sm italic text-[#EAE2D0]/85 text-center leading-relaxed">
            “{quote}”
          </p>
        ) : (
          <p className="mt-3 text-[11px] font-mono-tabular text-[#9E9382] text-center">
            {mode === 'transition'
              ? `Đang di chuyển từ ${fromNode.label} tới ${toNode.label} · Hoàn thành nhiệm vụ mỗi khu vực để tự mở lối tiếp theo.`
              : canJumpRooms
              ? 'Chế độ Dạo Phố Tự Do: Nhấn trực tiếp vào bất kỳ địa điểm nào trong 15 điểm trên bản đồ để ghé thăm ngay!'
              : 'Nhấn vào các nút trên màn hình hoặc hoàn thành mục tiêu để mở lối sang chặng kế tiếp.'}
          </p>
        )}
      </div>
    </div>
  );
};
