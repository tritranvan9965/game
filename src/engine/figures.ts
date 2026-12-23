// Hình người, xe tăng và hiệu ứng hạt vẽ bằng canvas (dùng khi không có gói texture).

/** Nhịp bước suy ra từ quãng đường đã đi giữa hai khung hình. */
const gaits = new Map<string, { x: number; y: number; phase: number; dir: number; still: number; side?: boolean }>();

export function gait(id: string, x: number, y: number) {
  const g = gaits.get(id) ?? { x, y, phase: 0, dir: 1, still: 99 };
  const dx = x - g.x;
  const d = Math.hypot(dx, y - g.y);
  if (d > 0.05 && d < 60) {
    g.phase += d * 0.22;
    g.still = 0;
    g.side = Math.abs(dx) > Math.abs(y - g.y) * 0.6;
    if (Math.abs(dx) > 0.15) g.dir = Math.sign(dx);
  } else g.still++;
  g.x = x;
  g.y = y;
  gaits.set(id, g);
  return { moving: g.still < 6, phase: g.phase, dir: g.dir, side: g.side };
}

export interface FigureLook {
  coat: string;
  legs?: string;
  hat?: 'non_la' | 'mu_linh' | 'mu_phot' | 'khan' | 'toc';
  hatColor?: string;
  rifle?: boolean;
  torch?: boolean;
}

/** Người nhìn từ trên chéo: chân bước, tay vung, thở và chớp mắt. */
export function drawFigure(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  look: FigureLook,
  pose: { t: number; seed: number; moving: boolean; phase: number; dir: number; wave?: boolean }
) {
  const { t, seed, moving, phase, dir } = pose;
  const s = moving ? Math.sin(phase) : 0;
  const bob = moving ? -Math.abs(s) * 2 : Math.sin(t * 2.4 + seed) * 0.8;
  const top = y - 6 + bob;

  ctx.save();
  ctx.fillStyle = look.legs ?? '#1B1815';
  ctx.fillRect(x - 5.5 + s * 2.6, y + 7 - Math.max(0, s) * 2.5, 4.2, 7);
  ctx.fillRect(x + 1.3 - s * 2.6, y + 7 - Math.max(0, -s) * 2.5, 4.2, 7);

  // Tay sau
  ctx.strokeStyle = look.coat;
  ctx.lineCap = 'round';
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.moveTo(x - 6, top + 3);
  ctx.lineTo(x - 8.5 - s * 3, top + 11 + Math.abs(s));
  ctx.stroke();

  ctx.fillStyle = look.coat;
  ctx.strokeStyle = '#0B0A09';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(x - 7, top);
  ctx.lineTo(x + 7, top);
  ctx.lineTo(x + 8.5, top + 15);
  ctx.lineTo(x - 8.5, top + 15);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  if (look.rifle) {
    ctx.strokeStyle = '#5A3F26';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(x - dir * 8, top + 14);
    ctx.lineTo(x + dir * 9, top - 7);
    ctx.stroke();
    ctx.strokeStyle = '#8F9498';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x + dir * 9, top - 7);
    ctx.lineTo(x + dir * 12, top - 11);
    ctx.stroke();
  }

  // Tay trước: giơ lên vẫy khi đang trò chuyện
  ctx.strokeStyle = look.coat;
  ctx.lineWidth = 3.6;
  ctx.beginPath();
  ctx.moveTo(x + 6, top + 3);
  if (pose.wave) ctx.lineTo(x + 11 + Math.sin(t * 7 + seed) * 2, top - 3 + Math.cos(t * 7 + seed) * 2);
  else ctx.lineTo(x + 8.5 + s * 3, top + 11 + Math.abs(s));
  ctx.stroke();

  const hy = top - 6;
  ctx.fillStyle = '#E4D3B5';
  ctx.strokeStyle = '#0B0A09';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(x, hy, 6.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#181614';
  if ((t + seed) % 3.6 > 3.45) {
    ctx.fillRect(x + dir * 1.4 - 3, hy + 0.4, 2.2, 0.8);
    ctx.fillRect(x + dir * 1.4 + 1, hy + 0.4, 2.2, 0.8);
  } else {
    ctx.fillRect(x + dir * 1.4 - 2.8, hy - 0.6, 1.7, 2.2);
    ctx.fillRect(x + dir * 1.4 + 1.2, hy - 0.6, 1.7, 2.2);
  }

  const hat = look.hat ?? 'toc';
  ctx.fillStyle = look.hatColor ?? '#18161A';
  ctx.beginPath();
  if (hat === 'non_la') {
    ctx.moveTo(x - 11, hy - 1);
    ctx.lineTo(x, hy - 12);
    ctx.lineTo(x + 11, hy - 1);
    ctx.quadraticCurveTo(x, hy - 4, x - 11, hy - 1);
  } else if (hat === 'mu_linh') {
    ctx.arc(x, hy - 2, 7.4, Math.PI, Math.PI * 2);
    ctx.rect(x - 7.4 + dir * 2, hy - 3, 14.8, 2);
  } else if (hat === 'mu_phot') {
    ctx.rect(x - 9.5, hy - 5, 19, 2.4);
    ctx.rect(x - 5.5, hy - 11, 11, 6.5);
  } else {
    ctx.arc(x, hy - 1.5, 7, Math.PI * 0.95, Math.PI * 2.05);
    if (hat === 'khan') ctx.arc(x - dir * 5, hy - 6, 3.2, 0, Math.PI * 2);
  }
  ctx.fill();

  if (look.torch) {
    ctx.fillStyle = `rgba(255, 228, 150, ${0.75 + Math.sin(t * 9 + seed) * 0.2})`;
    ctx.beginPath();
    ctx.arc(x + dir * 10, top + 10, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// ================= XE TĂNG =================
export const TANK_RETREAT_SECONDS = 2.6;
/** Quãng lùi đủ xa để khuất hẳn khỏi màn hình. */
export const TANK_RETREAT_DISTANCE = 1500;

/**
 * Xe tăng nhìn từ trên, nòng quay về phía Tây.
 * retreat 0 → 1: hạ nòng, lùi về phía Đông rồi khuất vào sương bụi.
 */
export function drawTank(ctx: CanvasRenderingContext2D, x: number, y: number, t: number, retreat: number, seed: number) {
  if (retreat >= 1) return;
  const droop = Math.min(1, retreat / 0.15);
  const move = Math.max(0, (retreat - 0.15) / 0.85);
  const ox = x + move * move * TANK_RETREAT_DISTANCE;
  const idle = retreat === 0 || move > 0 ? Math.sin(t * 38 + seed) * 0.5 : 0;
  const oy = y + idle;
  const tread = move > 0 ? (move * TANK_RETREAT_DISTANCE) % 10 : 0;

  ctx.save();
  // Khói xả và bụi xích
  for (let i = 0; i < 6; i++) {
    const a = (t * (move > 0 ? 1.8 : 0.6) + i / 6 + seed * 0.1) % 1;
    ctx.fillStyle = `rgba(120, 110, 96, ${(1 - a) * (move > 0 ? 0.55 : 0.25)})`;
    ctx.beginPath();
    ctx.arc(move > 0 ? ox - 8 - a * 46 : ox + 118 + a * 34, oy + 26 - a * 18 + Math.sin(i * 7) * 14, 4 + a * (move > 0 ? 16 : 9), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.fillRect(ox + 4, oy + 8, 118, 50);
  // Hai dải xích
  for (const ty of [oy - 4, oy + 40]) {
    ctx.fillStyle = '#1C1D18';
    ctx.fillRect(ox, ty, 112, 14);
    ctx.fillStyle = '#4A4B40';
    for (let lx = -tread; lx < 112; lx += 10) if (lx >= 0) ctx.fillRect(ox + lx, ty + 2, 4, 10);
  }
  ctx.fillStyle = '#545C46';
  ctx.strokeStyle = '#1E2018';
  ctx.lineWidth = 2;
  ctx.fillRect(ox + 6, oy + 6, 100, 38);
  ctx.strokeRect(ox + 6, oy + 6, 100, 38);
  // Tháp pháo lia chậm khi đang chĩa vào đám đông
  ctx.translate(ox + 58, oy + 25);
  ctx.rotate(retreat === 0 ? Math.sin(t * 0.9 + seed) * 0.09 : 0);
  const barrel = 66 - droop * 30;
  ctx.fillStyle = '#23261D';
  ctx.fillRect(-18 - barrel, -3.5, barrel, 7);
  ctx.fillRect(-20 - barrel, -5, 7, 10);
  ctx.fillStyle = '#66704F';
  ctx.beginPath();
  ctx.arc(0, 0, 21, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#3B412F';
  ctx.beginPath();
  ctx.arc(7, -4, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#B8251E';
  ctx.beginPath();
  ctx.arc(-9, 8, 3.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ================= HẠT HIỆU ỨNG =================
export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
  color: string;
  gravity: number;
}

export type BurstKind = 'paper' | 'spark' | 'star' | 'alert';

export function burst(list: Particle[], kind: BurstKind, x: number, y: number) {
  const colors = {
    paper: ['#EAE2D0', '#D9CDB0', '#F4EEDD'],
    spark: ['#F6D155', '#D49B42', '#FFF3C4'],
    star: ['#D6342A', '#F6D155', '#B8251E'],
    alert: ['#D6342A', '#FF6B5B', '#8E1B16'],
  }[kind];
  const count = kind === 'alert' ? 26 : 34;
  for (let i = 0; i < count && list.length < 220; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = 30 + Math.random() * (kind === 'alert' ? 150 : 95);
    list.push({
      x,
      y: y - 8,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - (kind === 'alert' ? 0 : 55),
      age: 0,
      life: 0.7 + Math.random() * 0.8,
      size: kind === 'paper' ? 3 + Math.random() * 3 : 1.6 + Math.random() * 2.4,
      color: colors[i % colors.length],
      gravity: kind === 'alert' ? 0 : kind === 'paper' ? 90 : 160,
    });
  }
}

export function stepParticles(ctx: CanvasRenderingContext2D, list: Particle[], dt: number) {
  for (let i = list.length - 1; i >= 0; i--) {
    const p = list[i];
    p.age += dt;
    if (p.age >= p.life) {
      list.splice(i, 1);
      continue;
    }
    p.vy += p.gravity * dt;
    p.vx *= 1 - 1.4 * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    ctx.globalAlpha = 1 - p.age / p.life;
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x, p.y, p.size, p.size * (0.4 + Math.abs(Math.sin(p.age * 11 + i)) * 0.8));
  }
  ctx.globalAlpha = 1;
}

/** Cờ đỏ sao vàng nhỏ, bay theo gió; (x, y) là chân cán cờ. */
export function drawStarFlag(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, t: number) {
  const top = y - h - 18;
  const wave = (i: number) => Math.sin(t - i * 1.1) * i * 0.35;
  ctx.save();
  ctx.strokeStyle = '#6B4A2E';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x, top - 1);
  ctx.stroke();
  ctx.fillStyle = '#D6342A';
  ctx.beginPath();
  for (let i = 0; i <= 4; i++) ctx.lineTo(x + (w * i) / 4, top + wave(i));
  for (let i = 4; i >= 0; i--) ctx.lineTo(x + (w * i) / 4, top + h + wave(i));
  ctx.fill();
  const cx = x + w / 2;
  const cy = top + h / 2 + wave(2);
  const r = h * 0.36;
  ctx.fillStyle = '#FFD94A';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5;
    const k = i % 2 ? r * 0.42 : r;
    ctx.lineTo(cx + Math.cos(a) * k, cy + Math.sin(a) * k);
  }
  ctx.fill();
  ctx.restore();
}
