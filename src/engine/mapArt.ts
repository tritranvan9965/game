// Đồ họa bản đồ: nhà ống mái ngói, nền gạch, cây tán lá, Nhà hát Lớn và lễ đài.
// Nhà, cây, nền được vẽ sẵn một lần rồi dùng lại nên không tốn thêm mỗi khung hình.
import type { RoomDef, SceneryPropDef } from '../types/game';

const INK = '#1C1310';
const cache = new Map<string, HTMLCanvasElement>();

function cached(key: string, w: number, h: number, paint: (c: CanvasRenderingContext2D) => void): HTMLCanvasElement {
  let canvas = cache.get(key);
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.width = Math.ceil(w);
    canvas.height = Math.ceil(h);
    paint(canvas.getContext('2d')!);
    cache.set(key, canvas);
  }
  return canvas;
}

/** Số giả ngẫu nhiên ổn định theo hạt giống, để hình không đổi giữa các lần vẽ. */
function rng(seed: string) {
  let h = 2166136261;
  for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822519);
    h ^= h >>> 13;
    return ((h >>> 0) % 10000) / 10000;
  };
}

function shade(hex: string, k: number) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(v * k)));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}

function box(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fill: string, line = 1.5) {
  c.fillStyle = fill;
  c.fillRect(x, y, w, h);
  c.strokeStyle = INK;
  c.lineWidth = line;
  c.strokeRect(x, y, w, h);
}

// ---------------- Nền và tường ----------------
const GROUND: Record<RoomDef['lightingMode'], string> = {
  lantern: '#342A22',
  tunnel: '#2B2521',
  dusk: '#6B5949',
  day: '#927C62',
  sunlit: '#B0966C',
};

function bricks(key: string, base: string, size: number, mortar: number) {
  return cached(key, size * 4, size * 4, (c) => {
    const r = rng(key);
    c.fillStyle = shade(base, mortar);
    c.fillRect(0, 0, size * 4, size * 4);
    for (let row = 0; row < 4; row++) {
      for (let col = -1; col < 5; col++) {
        const x = col * size + (row % 2) * (size / 2);
        c.fillStyle = shade(base, 0.93 + r() * 0.14);
        // cột lặp ở hai mép phải cùng màu để mẫu ghép không lộ đường nối
        const wrap = rng(`${key}:${row}:${((col % 4) + 4) % 4}`);
        c.fillStyle = shade(base, 0.93 + wrap() * 0.14);
        c.fillRect(x + 1, row * size + 1, size - 2, size - 2);
      }
    }
  });
}

function grass(key: string) {
  return cached(key, 96, 96, (c) => {
    const r = rng(key);
    for (let y = 0; y < 96; y += 12) {
      for (let x = 0; x < 96; x += 12) {
        c.fillStyle = shade('#7F9355', 0.93 + r() * 0.13);
        c.fillRect(x, y, 12, 12);
      }
    }
    c.fillStyle = shade('#7F9355', 1.2);
    for (let i = 0; i < 40; i++) c.fillRect(r() * 92, r() * 92, 2, 4);
  });
}

export function drawGround(ctx: CanvasRenderingContext2D, room: RoomDef) {
  const tile =
    room.decorHint === 'ba_dinh'
      ? grass('grass')
      : bricks(`ground-${room.lightingMode}`, GROUND[room.lightingMode], 30, 0.84);
  ctx.fillStyle = ctx.createPattern(tile, 'repeat')!;
  ctx.fillRect(0, 0, room.width, room.height);
  if (room.decorHint === 'ba_dinh') {
    // Lối đi lát đá dẫn thẳng lên lễ đài
    ctx.fillStyle = '#C6B48C';
    ctx.beginPath();
    ctx.moveTo(1080, 196);
    ctx.lineTo(1224, 196);
    ctx.lineTo(1300, room.height - 48);
    ctx.lineTo(1004, room.height - 48);
    ctx.fill();
    ctx.strokeStyle = '#A39070';
    ctx.lineWidth = 2;
    for (let y = 220; y < room.height - 48; y += 34) {
      const k = ((y - 196) / (room.height - 244)) * 76;
      ctx.beginPath();
      ctx.moveTo(1080 - k, y);
      ctx.lineTo(1224 + k, y);
      ctx.stroke();
    }
  }
}

export function drawWall(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, isNight: boolean) {
  const tile = bricks(isNight ? 'wall-night' : 'wall-day', isNight ? '#41342A' : '#8A6B4E', 20, 0.68);
  ctx.fillStyle = ctx.createPattern(tile, 'repeat')!;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = isNight ? '#5C4C3E' : '#B8946E';
  ctx.fillRect(x, y, w, Math.min(6, h));
  ctx.strokeStyle = INK;
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
}

// ---------------- Nhà ống ----------------
const ROOFS = ['#96462E', '#70402E', '#A45230', '#604434', '#8E422C'];
const WALLS = ['#C4A672', '#AC9878', '#D0AA6C', '#969480', '#BC926C', '#C8A070'];

/** Một gian nhà: mái ngói phía trên, mặt tiền với cửa sổ và cửa ra vào phía dưới. */
function unit(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: () => number, lit: boolean, night: boolean, sign?: string) {
  const k = night ? 0.66 : 1;
  const roof = ROOFS[Math.floor(r() * ROOFS.length)];
  const wall = WALLS[Math.floor(r() * WALLS.length)];
  const roofH = Math.round(h * 0.42);
  c.beginPath();
  c.moveTo(x + 6, y);
  c.lineTo(x + w - 6, y);
  c.lineTo(x + w, y + roofH);
  c.lineTo(x, y + roofH);
  c.closePath();
  c.fillStyle = shade(roof, k);
  c.fill();
  c.save();
  c.clip();
  c.strokeStyle = shade(roof, k * 0.66);
  c.lineWidth = 1.2;
  for (let ry = y + 5, row = 0; ry < y + roofH; ry += 7, row++) {
    for (let rx = x + (row % 2) * 5; rx < x + w; rx += 10) {
      c.beginPath();
      c.arc(rx + 5, ry - 3, 5, 0, Math.PI);
      c.stroke();
    }
  }
  c.restore();
  c.strokeStyle = INK;
  c.lineWidth = 1.5;
  c.stroke();

  const top = y + roofH;
  const wallH = h - roofH;
  box(c, x + 2, top, w - 4, wallH, shade(wall, k));
  c.fillStyle = shade(wall, k * 0.68);
  c.fillRect(x + 3, top + 1, w - 6, 5);

  const doorH = Math.min(30, wallH * 0.45);
  const floors = Math.max(1, Math.floor((wallH - doorH - 12) / 28));
  const cols = Math.max(1, Math.floor((w - 12) / 34));
  for (let f = 0; f < floors; f++) {
    for (let i = 0; i < cols; i++) {
      const wx = x + 8 + (i * (w - 16)) / cols;
      const ww = (w - 16) / cols - 8;
      const wy = top + 10 + f * 28;
      const on = lit && r() < 0.55;
      box(c, wx + 2, wy, ww, Math.min(18, wallH - doorH - 14), on ? '#F2C060' : '#2C221D', 1);
      c.beginPath();
      c.moveTo(wx + 2 + ww / 2, wy);
      c.lineTo(wx + 2 + ww / 2, wy + Math.min(18, wallH - doorH - 14));
      c.stroke();
    }
  }
  const dw = Math.min(26, w * 0.34);
  box(c, x + w / 2 - dw / 2, top + wallH - doorH, dw, doorH, shade('#4A3224', k), 1);
  c.beginPath();
  c.moveTo(x + w / 2, top + wallH - doorH);
  c.lineTo(x + w / 2, top + wallH);
  c.stroke();

  if (sign) {
    c.font = 'bold 11px "JetBrains Mono", monospace';
    const tw = Math.min(w - 8, c.measureText(sign).width + 12);
    box(c, x + w / 2 - tw / 2, top + 7, tw, 17, '#E2D0A6', 1);
    c.fillStyle = INK;
    c.textAlign = 'center';
    c.fillText(sign, x + w / 2, top + 20, tw - 6);
  }
}

function paintHouses(c: CanvasRenderingContext2D, w: number, h: number, seed: string, lit: boolean, night: boolean, sign?: string) {
  const r = rng(seed);
  // Dãy dài được chia thành nhiều gian rộng hẹp, cao thấp khác nhau
  const count = Math.max(1, Math.round(w / 120));
  const widths = Array.from({ length: count }, () => 0.75 + r() * 0.5);
  const total = widths.reduce((a, b) => a + b, 0);
  let x = 0;
  const labelled = Math.floor(count / 2);
  widths.forEach((part, i) => {
    const uw = (part / total) * w;
    const drop = count > 1 ? Math.round(r() * Math.min(18, h * 0.12)) : 0;
    unit(c, x, drop, uw, h - drop, r, lit, night, i === labelled ? sign : undefined);
    x += uw;
  });
}

// ---------------- Nhà hát Lớn ----------------
const OPERA_RISE = 66;

function paintOpera(c: CanvasRenderingContext2D, w: number, h: number) {
  const top = OPERA_RISE;
  const cream = '#E0C68E';
  const trim = '#BC9C68';
  const dark = '#2E211E';
  const wing = w * 0.2;
  box(c, 0, top, w, h, cream, 2);
  for (const x0 of [0, w - wing]) {
    const mid = x0 + wing / 2;
    box(c, x0, top - 18, wing, h + 18, cream, 2);
    c.beginPath();
    c.ellipse(mid, top - 18, wing * 0.34, 44, 0, Math.PI, Math.PI * 2);
    c.fillStyle = '#4C545A';
    c.fill();
    c.stroke();
    c.lineWidth = 1;
    for (let k = -3; k <= 3; k++) {
      c.beginPath();
      c.moveTo(mid + k * wing * 0.1, top - 18);
      c.lineTo(mid, top - 62);
      c.stroke();
    }
    c.fillStyle = INK;
    c.fillRect(mid - 1, top - 66, 2, 8);
  }
  c.beginPath();
  c.moveTo(wing, top);
  c.lineTo(w / 2, top - 46);
  c.lineTo(w - wing, top);
  c.closePath();
  c.fillStyle = trim;
  c.fill();
  c.lineWidth = 2;
  c.stroke();
  c.beginPath();
  c.arc(w / 2, top - 17, 11, 0, Math.PI * 2);
  c.fillStyle = cream;
  c.fill();
  c.stroke();
  box(c, 0, top, w, 12, trim);
  box(c, 0, top + h * 0.5, w, 10, trim);
  const inner = w - wing * 2;
  const bays = Math.max(3, Math.round(inner / 66));
  const bw = inner / bays;
  const arch = (x: number, y: number, aw: number, ah: number) => {
    c.beginPath();
    c.moveTo(x, y + ah);
    c.lineTo(x, y + aw / 2);
    c.arc(x + aw / 2, y + aw / 2, aw / 2, Math.PI, Math.PI * 2);
    c.lineTo(x + aw, y + ah);
    c.closePath();
    c.fillStyle = dark;
    c.fill();
    c.lineWidth = 1.5;
    c.stroke();
  };
  for (let i = 0; i < bays; i++) {
    const x = wing + i * bw;
    arch(x + bw * 0.24, top + 18, bw * 0.56, h * 0.5 - 24);
    arch(x + bw * 0.24, top + h * 0.5 + 16, bw * 0.56, h * 0.5 - 16);
  }
  for (let i = 0; i <= bays; i++) box(c, wing + i * bw - 6, top + 12, 12, h - 12, '#EEDAA8');
  for (const x0 of [0, w - wing]) {
    for (const fx of [0.22, 0.62]) {
      arch(x0 + wing * fx, top + 14, wing * 0.16, h * 0.5 - 20);
      arch(x0 + wing * fx, top + h * 0.5 + 16, wing * 0.16, h * 0.5 - 16);
    }
  }
}

/** Vẽ một dãy nhà đúng khuôn va chạm cũ; riêng Nhà hát Lớn có vòm nhô lên trên. */
export function drawHouse(ctx: CanvasRenderingContext2D, item: SceneryPropDef, isNight: boolean) {
  const opera = /Nhà hát/i.test(item.label ?? '') && item.w > 400;
  const img = cached(`house|${item.id}|${item.w}x${item.h}|${isNight}|${item.lit}|${item.label ?? ''}`, item.w + 2, item.h + 2, (c) => {
    c.translate(1, 1);
    if (opera) paintOpera(c, item.w, item.h - OPERA_RISE);
    else paintHouses(c, item.w, item.h, item.id, Boolean(item.lit), isNight, item.label);
  });
  ctx.fillStyle = 'rgba(20,12,6,0.3)';
  ctx.fillRect(item.x + 6, item.y + item.h - 4, item.w, 9);
  ctx.drawImage(img, item.x - 1, item.y - 1);
}

// ---------------- Cây ----------------
function treeLayer(item: SceneryPropDef, isNight: boolean, layer: 'base' | 'crown') {
  const R = item.w * 0.5;
  const size = Math.ceil(R * 2.8);
  return cached(`tree|${layer}|${item.w}|${isNight}|${item.id}`, size, size, (c) => {
    const r = rng(item.id);
    const cx = size / 2;
    const cy = size / 2 - R * 0.2;
    const leaf = isNight ? '#2C4330' : '#4E7636';
    if (layer === 'base') {
    c.fillStyle = 'rgba(20,12,6,0.32)';
    c.beginPath();
    c.ellipse(cx + R * 0.15, cy + R * 0.95, R, R * 0.34, 0, 0, Math.PI * 2);
    c.fill();
    box(c, cx - R * 0.13, cy + R * 0.3, R * 0.26, R * 0.75, isNight ? '#3A2A1E' : '#6E4E32', 1);
    return;
    }
    const blobs = [[0, -0.42, 0.78], [-0.56, 0.02, 0.58], [0.58, -0.04, 0.56], [0, 0.18, 0.58]];
    for (const [bx, by, br] of blobs) {
      c.beginPath();
      c.arc(cx + bx * R, cy + by * R, br * R, 0, Math.PI * 2);
      c.fillStyle = leaf;
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 1.5;
      c.stroke();
    }
    for (let i = 0; i < R * 2.4; i++) {
      const a = r() * Math.PI * 2;
      const d = Math.sqrt(r()) * R * 0.92;
      const px = cx + Math.cos(a) * d;
      const py = cy - R * 0.14 + Math.sin(a) * d * 0.72;
      c.fillStyle = shade(leaf, py < cy - R * 0.1 ? 1.36 : 1.16);
      c.beginPath();
      c.ellipse(px, py, 3.4, 2.4, 0, 0, Math.PI * 2);
      c.fill();
    }
  });
}

function stamp(ctx: CanvasRenderingContext2D, img: HTMLCanvasElement, item: SceneryPropDef) {
  ctx.drawImage(img, item.x + item.w / 2 - img.width / 2, item.y + item.h / 2 - img.height / 2);
}

/** Bóng và thân cây; tán được vẽ riêng sau nhân vật. */
export function drawTree(ctx: CanvasRenderingContext2D, item: SceneryPropDef, isNight: boolean) {
  stamp(ctx, treeLayer(item, isNight, 'base'), item);
}

export function drawTreeCanopies(
  ctx: CanvasRenderingContext2D,
  scenery: SceneryPropDef[] = [],
  isNight: boolean,
  player?: { x: number; y: number }
) {
  for (const item of scenery) {
    if (item.kind !== 'tree') continue;
    // Người chơi đứng sau tán thì tán mờ đi để vẫn thấy mình
    const behind = player && Math.hypot(player.x - (item.x + item.w / 2), player.y - item.h * 0.2 - (item.y + item.h / 2)) < item.w * 0.75;
    ctx.globalAlpha = behind ? 0.55 : 1;
    stamp(ctx, treeLayer(item, isNight, 'crown'), item);
  }
  ctx.globalAlpha = 1;
}

// ---------------- Cột đèn ----------------
export function drawLamp(ctx: CanvasRenderingContext2D, x: number, y: number, lit: boolean, t: number) {
  if (lit) {
    const r = 76 * (0.94 + Math.sin(t * 6 + x) * 0.06);
    const glow = ctx.createRadialGradient(x, y - 24, 3, x, y - 24, r);
    glow.addColorStop(0, 'rgba(255, 200, 100, 0.42)');
    glow.addColorStop(1, 'rgba(255, 190, 90, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y - 24, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = 'rgba(20,12,6,0.35)';
  ctx.beginPath();
  ctx.ellipse(x, y + 8, 9, 3.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#2A211B';
  ctx.fillRect(x - 2, y - 24, 4, 32);
  ctx.beginPath();
  ctx.moveTo(x - 8, y - 34);
  ctx.lineTo(x + 8, y - 34);
  ctx.lineTo(x + 5, y - 22);
  ctx.lineTo(x - 5, y - 22);
  ctx.closePath();
  ctx.fillStyle = lit ? '#FFDC8A' : '#6A6156';
  ctx.fill();
  ctx.strokeStyle = INK;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillRect(x - 10, y - 37, 20, 3);
}

// ---------------- Lễ đài Ba Đình ----------------
export function drawRostrum(ctx: CanvasRenderingContext2D) {
  const img = cached('rostrum', 604, 160, (c) => {
    c.translate(10, 4);
    const tiers: [number, number, number, number][] = [
      [0, 78, 584, 62],
      [52, 40, 480, 42],
      [160, 4, 264, 40],
    ];
    for (const [x, y, w, h] of tiers) {
      box(c, x, y, w, h, '#CCA970', 2);
      box(c, x, y, w, 9, '#EEDCB2');
      c.strokeStyle = '#94744A';
      c.lineWidth = 1.5;
      for (let px = x + 18; px < x + w - 6; px += 22) {
        c.beginPath();
        c.moveTo(px, y + 10);
        c.lineTo(px, y + h - 1);
        c.stroke();
      }
    }
    c.strokeStyle = '#B8251E';
    c.lineWidth = 6;
    for (let x = 16; x < 560; x += 46) {
      c.beginPath();
      c.arc(x + 23, 88, 22, 0, Math.PI);
      c.stroke();
    }
    box(c, 208, 92, 168, 32, '#B0241C', 2);
    c.fillStyle = '#FAE282';
    c.font = 'bold 17px "JetBrains Mono", monospace';
    c.textAlign = 'center';
    c.fillText('ĐỘC LẬP', 292, 114);
  });
  ctx.fillStyle = 'rgba(20,12,6,0.3)';
  ctx.fillRect(866, 190, 584, 12);
  ctx.drawImage(img, 850, 52);
}

// ---------------- Sạp hàng, thùng gỗ, cột điện, xe tay ----------------
export function drawSmallScenery(c: CanvasRenderingContext2D, item: SceneryPropDef, isNight: boolean) {
  const { x, y, w, h } = item;
  const k = isNight ? 0.66 : 1;
  c.fillStyle = 'rgba(20,12,6,0.3)';
  c.fillRect(x + 6, y + h - 3, w, 8);
  if (item.kind === 'stall') {
    box(c, x + 3, y + h * 0.5, w - 6, h * 0.5, shade('#8A5F36', k));
    const goods = ['#D69A3C', '#6E8A3E', '#B8543A'];
    for (let i = 0; i * 14 < w - 20; i++) {
      c.beginPath();
      c.arc(x + 13 + i * 14, y + h * 0.52, 6, 0, Math.PI * 2);
      c.fillStyle = shade(goods[i % 3], k);
      c.fill();
      c.stroke();
    }
    for (const px of [x + 4, x + w - 8]) box(c, px, y + 8, 4, h * 0.5, '#5A3F26', 1);
    const n = Math.max(3, Math.round(w / 20));
    for (let i = 0; i < n; i++) box(c, x + (i * w) / n, y - 2, w / n, h * 0.3, shade(i % 2 ? '#E5D6B0' : '#B0342A', k), 1);
  } else if (item.kind === 'crates') {
    const crate = (bx: number, by: number, bw: number, bh: number) => {
      box(c, bx, by, bw, bh, shade('#A9793F', k));
      c.strokeStyle = shade('#6E4A28', k);
      c.lineWidth = 2;
      c.beginPath();
      c.moveTo(bx + 3, by + 3);
      c.lineTo(bx + bw - 3, by + bh - 3);
      c.moveTo(bx + bw - 3, by + 3);
      c.lineTo(bx + 3, by + bh - 3);
      c.stroke();
    };
    crate(x, y + h * 0.3, w * 0.56, h * 0.7);
    crate(x + w * 0.52, y + h * 0.1, w * 0.46, h * 0.62);
  } else if (item.kind === 'pole') {
    const cx = x + w / 2;
    box(c, cx - 3, y + h / 2 - 40, 6, 46, shade('#6E4E32', k), 1);
    box(c, cx - 14, y + h / 2 - 36, 28, 4, shade('#5A3F26', k), 1);
    c.fillStyle = '#C9D2D6';
    for (const dx of [-12, 8]) c.fillRect(cx + dx, y + h / 2 - 41, 4, 5);
  } else {
    // xe tay: thùng ngồi, mui và hai bánh
    const cy = y + h / 2;
    box(c, x + w * 0.3, cy - 10, w * 0.5, 16, shade('#7C2F22', k));
    c.beginPath();
    c.arc(x + w * 0.68, cy - 10, w * 0.18, Math.PI, Math.PI * 2);
    c.fillStyle = shade('#3A332C', k);
    c.fill();
    c.strokeStyle = INK;
    c.stroke();
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(x + w * 0.32, cy - 2);
    c.lineTo(x + 2, cy + 8);
    c.stroke();
    for (const wx of [x + w * 0.45, x + w * 0.72]) {
      c.beginPath();
      c.arc(wx, cy + 10, Math.min(12, h * 0.26), 0, Math.PI * 2);
      c.lineWidth = 3;
      c.stroke();
      c.beginPath();
      c.arc(wx, cy + 10, 2.5, 0, Math.PI * 2);
      c.fillStyle = INK;
      c.fill();
    }
  }
}

export function drawBanner(c: CanvasRenderingContext2D, item: SceneryPropDef) {
  const { x, y, w, h } = item;
  for (const px of [x - 8, x + w + 2]) box(c, px, y - 8, 6, h + 30, '#9C7448', 1);
  c.beginPath();
  c.moveTo(x - 2, y);
  c.quadraticCurveTo(x + w / 2, y + 7, x + w + 2, y);
  c.lineTo(x + w + 2, y + h);
  c.quadraticCurveTo(x + w / 2, y + h + 7, x - 2, y + h);
  c.closePath();
  c.fillStyle = '#B8251E';
  c.fill();
  c.strokeStyle = '#E8C547';
  c.lineWidth = 2;
  c.stroke();
  if (!item.label) return;
  c.fillStyle = '#F6E6B0';
  c.font = `bold ${Math.min(15, h * 0.55)}px "JetBrains Mono", monospace`;
  c.textAlign = 'center';
  c.fillText(item.label, x + w / 2, y + h / 2 + 8, w - 14);
}
