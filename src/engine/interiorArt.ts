// Nội thất và cảnh vật riêng của từng màn, cùng vũng nước, sỏi, chỗ nấp và điểm lưu.
import type { GameStateSnapshot, FloorHazard, RoomDef, ShadowZone } from '../types/game';
import { drawStarFlag } from './figures';

type C = CanvasRenderingContext2D;
const INK = '#1C1310';

function box(c: C, x: number, y: number, w: number, h: number, fill: string, line = 1.5) {
  c.fillStyle = fill;
  c.fillRect(x, y, w, h);
  c.strokeStyle = INK;
  c.lineWidth = line;
  c.strokeRect(x, y, w, h);
}
function disc(c: C, x: number, y: number, r: number, fill: string, line = 1.5) {
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fillStyle = fill;
  c.fill();
  if (line) {
    c.strokeStyle = INK;
    c.lineWidth = line;
    c.stroke();
  }
}
function shadow(c: C, x: number, y: number, w: number, h: number) {
  c.fillStyle = 'rgba(20,12,6,0.3)';
  c.fillRect(x + 6, y + 8, w, h);
}
function glow(c: C, x: number, y: number, r: number, rgb: string, a: number) {
  const g = c.createRadialGradient(x, y, 2, x, y, r);
  g.addColorStop(0, `rgba(${rgb},${a})`);
  g.addColorStop(1, `rgba(${rgb},0)`);
  c.fillStyle = g;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
}
function flame(c: C, x: number, y: number, s: number, t: number) {
  const f = 1 + Math.sin(t * 11 + x) * 0.18;
  for (const [k, col] of [[1, '#E2571E'], [0.62, '#F4A62A'], [0.32, '#FFE48A']] as const) {
    c.beginPath();
    c.moveTo(x - s * k * 0.6, y);
    c.quadraticCurveTo(x - s * k * 0.5, y - s * k, x, y - s * k * 1.7 * f);
    c.quadraticCurveTo(x + s * k * 0.5, y - s * k, x + s * k * 0.6, y);
    c.closePath();
    c.fillStyle = col;
    c.fill();
  }
}
function bench(c: C, x: number, y: number, w: number) {
  shadow(c, x, y + 14, w, 22);
  box(c, x, y, w, 12, '#8E6038');
  box(c, x, y + 18, w, 16, '#A9754A');
  for (let px = x + 8; px < x + w - 8; px += 52) box(c, px, y + 34, 7, 12, '#5E3D22', 1);
}
/** Bàn gỗ nhìn chếch: mặt bàn và chân. */
function table(c: C, x: number, y: number, w: number, h: number, top = '#B08250') {
  shadow(c, x, y, w, h);
  for (const lx of [x + 5, x + w - 14]) box(c, lx, y + h - 14, 9, 18, '#5E3D22', 1);
  box(c, x, y, w, h - 12, top);
  box(c, x, y + h - 14, w, 7, '#7A5030');
}
function paper(c: C, x: number, y: number, w = 22, h = 28) {
  box(c, x, y, w, h, '#EFE3C2', 1);
  c.fillStyle = '#9A2E22';
  c.fillRect(x + 3, y + 4, w - 6, 4);
  c.fillStyle = '#6E5A46';
  for (let i = 0; i < 3; i++) c.fillRect(x + 3, y + 12 + i * 5, w - 6, 1.5);
}
function flagpole(c: C, x: number, y: number, r: number, t: number) {
  disc(c, x, y + 4, r, '#8D8272', 2);
  disc(c, x, y, r * 0.68, '#B3A68D');
  box(c, x - 3, y - 96, 6, 96, '#D8CDB4', 1);
  drawStarFlag(c, x + 3, y - 58, 40, 26, t * 5);
  disc(c, x, y - 99, 4, '#F2C86A', 1);
}

function gacTro(c: C, t: number) {
  glow(c, 666, 224, 290, '212,155,66', 0.3);
  // chõng tre trải chiếu
  shadow(c, 112, 100, 160, 108);
  box(c, 112, 100, 160, 108, '#8A6A3C', 2);
  box(c, 120, 108, 144, 92, '#C9A866', 1);
  c.strokeStyle = '#A5854C';
  c.lineWidth = 1;
  for (let x = 128; x < 262; x += 9) {
    c.beginPath();
    c.moveTo(x, 108);
    c.lineTo(x, 200);
    c.stroke();
  }
  box(c, 128, 116, 34, 76, '#B8544A');
  box(c, 168, 128, 90, 66, '#6E7C8C');
  // giá sách
  box(c, 380, 48, 176, 62, '#6E4A2A', 2);
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < 15; i++) {
      const hh = 18 + ((i * 7 + row * 3) % 8);
      box(c, 387 + i * 11, 54 + row * 28 + (26 - hh), 9, hh, ['#8C2A20', '#2F5068', '#C9A04A', '#4E6A3A'][(i + row) % 4], 1);
    }
  }
  // bàn in đá và xấp truyền đơn
  table(c, 580, 104, 196, 104);
  box(c, 596, 118, 74, 52, '#8E9296');
  box(c, 604, 126, 58, 36, '#5A5E64', 1);
  box(c, 632, 108, 8, 24, '#4A3320', 1);
  paper(c, 692, 120);
  paper(c, 718, 126);
  disc(c, 754, 160, 11, '#2B2B30');
  disc(c, 666, 182, 8, '#7A5030');
  flame(c, 666, 176, 9, t);
  // rương gỗ đai sắt
  shadow(c, 116, 352, 156, 124);
  box(c, 116, 380, 156, 96, '#7A5230', 2);
  box(c, 116, 352, 156, 32, '#94673C', 2);
  for (const x of [134, 188, 244]) box(c, x, 352, 9, 124, '#4A4E54', 1);
  box(c, 182, 380, 22, 24, '#D9AE4C', 1);
}

function xuongMay(c: C, t: number) {
  glow(c, 864, 168, 320, '220,78,32', 0.42);
  // lò đúc gạch có miệng lửa và ống khói
  box(c, 930, 62, 38, 70, '#5A4038', 2);
  shadow(c, 740, 120, 248, 96);
  box(c, 740, 120, 248, 96, '#7A4634', 2);
  c.strokeStyle = 'rgba(30,14,8,0.6)';
  c.lineWidth = 1;
  for (let y = 134; y < 216; y += 14) {
    c.beginPath();
    c.moveTo(740, y);
    c.lineTo(988, y);
    c.stroke();
  }
  c.beginPath();
  c.moveTo(808, 208);
  c.lineTo(808, 172);
  c.arc(864, 172, 56, Math.PI, Math.PI * 2);
  c.lineTo(920, 208);
  c.closePath();
  c.fillStyle = '#1E100C';
  c.fill();
  c.strokeStyle = '#C99B48';
  c.lineWidth = 5;
  c.stroke();
  for (let i = 0; i < 4; i++) flame(c, 828 + i * 24, 206, 17, t + i);
  // máy tiện
  shadow(c, 248, 312, 216, 92);
  for (const x of [260, 432]) box(c, x, 366, 20, 40, '#3A4046');
  box(c, 248, 352, 216, 22, '#7C868E', 2);
  box(c, 250, 316, 60, 38, '#55606A', 2);
  box(c, 316, 328, 96, 14, '#B9C1C8');
  box(c, 412, 320, 40, 34, '#55606A', 2);
  for (const [x, r] of [[280, 17], [432, 11]]) {
    disc(c, x, 335, r, '#9EA7B0', 2);
    c.save();
    c.translate(x, 335);
    c.rotate(t * 3);
    c.fillStyle = INK;
    c.fillRect(-r, -1.5, r * 2, 3);
    c.fillRect(-1.5, -r, 3, r * 2);
    c.restore();
    disc(c, x, 335, 3.5, '#3A4046', 1);
  }
  // máy ép
  shadow(c, 1168, 344, 240, 120);
  box(c, 1168, 430, 240, 34, '#4A5058', 2);
  for (const x of [1188, 1366]) box(c, x, 344, 22, 90, '#66707A', 2);
  box(c, 1180, 344, 216, 24, '#7C868E', 2);
  const press = Math.abs(Math.sin(t * 2)) * 16;
  box(c, 1276, 368, 24, 20 + press, '#B9C1C8');
  box(c, 1244, 388 + press, 88, 16, '#55606A', 2);
  box(c, 1240, 418, 96, 12, '#D9762E', 1);
}

function choHom(c: C) {
  const bolts = ['#B0342A', '#2F5C82', '#EAE0C4', '#D49B42', '#5E7A46'];
  for (const s of [{ x: 380, w: 240 }, { x: 960, w: 240 }, { x: 1520, w: 320 }]) {
    shadow(c, s.x, 96, s.w, 320);
    box(c, s.x, 96, s.w, 320, '#8A6540', 2);
    // mái hiên sọc
    const n = Math.round(s.w / 30);
    for (let i = 0; i < n; i++) {
      const col = i % 2 ? '#E5D6B0' : '#A8352B';
      box(c, s.x + (i * s.w) / n, 96, s.w / n, 46, col, 1);
      c.beginPath();
      c.arc(s.x + ((i + 0.5) * s.w) / n, 142, s.w / n / 2, 0, Math.PI);
      c.fillStyle = col;
      c.fill();
      c.stroke();
    }
    // các kệ vải: cuộn vải dựng đứng và xấp vải gấp
    for (let row = 0; row < 3; row++) {
      const y = 172 + row * 78;
      box(c, s.x + 10, y + 52, s.w - 20, 9, '#5E3D22', 1);
      for (let i = 0, x = s.x + 18; x < s.x + s.w - 34; i++, x += 38) {
        const col = bolts[(row * 2 + i) % bolts.length];
        if ((i + row) % 3 === 2) {
          for (let k = 0; k < 4; k++) box(c, x - 2, y + 38 - k * 10, 32, 10, k % 2 ? col : bolts[(i + k) % bolts.length], 1);
        } else {
          box(c, x, y + 4, 26, 48, col, 1);
          c.beginPath();
          c.ellipse(x + 13, y + 4, 13, 5, 0, 0, Math.PI * 2);
          c.fillStyle = col;
          c.fill();
          c.stroke();
          disc(c, x + 13, y + 4, 2.5, '#7A5030', 1);
        }
      }
    }
  }
}

function truongHoc(c: C, t: number) {
  box(c, 376, 126, 328, 46, '#8C6D46', 2);
  box(c, 382, 132, 316, 34, '#24402F', 1);
  c.fillStyle = '#E8E4D4';
  c.font = 'bold 13px "JetBrains Mono", monospace';
  c.textAlign = 'center';
  c.fillText('CHỮ QUỐC NGỮ · 16/8/1945', 540, 154);
  for (const [x, y] of [[220, 240], [220, 344], [880, 240], [880, 344]]) {
    table(c, x, y, 200, 44, '#B68A54');
    for (let i = 0; i < 3; i++) {
      box(c, x + 20 + i * 62, y + 8, 26, 17, '#EFE3C2', 1);
      disc(c, x + 56 + i * 62, y + 12, 3.5, '#2F5068', 1);
    }
    box(c, x + 8, y + 50, 184, 9, '#8E6038', 1);
  }
  flagpole(c, 650, 314, 22, t);
}

function rapHat(c: C) {
  // sân khấu có màn nhung và đèn chân sân khấu
  box(c, 372, 52, 600, 80, '#7E4A2C', 2);
  c.strokeStyle = 'rgba(30,14,8,0.5)';
  c.lineWidth = 1;
  for (let x = 392; x < 972; x += 28) {
    c.beginPath();
    c.moveTo(x, 52);
    c.lineTo(x, 132);
    c.stroke();
  }
  for (const [x0, w] of [[372, 108], [864, 108]]) {
    for (let i = 0; i < 6; i++) box(c, x0 + (i * w) / 6, 52, w / 6, 70 - (i % 2) * 6, i % 2 ? '#7A1E1A' : '#A02A22', 1);
  }
  for (let i = 0; i < 20; i++) {
    c.beginPath();
    c.arc(387 + i * 30, 56, 15, 0, Math.PI);
    c.fillStyle = '#8C241E';
    c.fill();
    c.stroke();
  }
  drawStarFlag(c, 648, 110, 48, 30, 0);
  for (let x = 398; x < 960; x += 46) {
    glow(c, x, 134, 20, '255,214,120', 0.5);
    disc(c, x, 134, 4, '#FFE48A', 1);
  }
  for (const [x, y, w] of [[180, 272, 224], [560, 272, 224], [940, 272, 224], [260, 420, 184], [900, 420, 184]]) bench(c, x, y, w);
}

function demKhoiNghia(c: C, t: number) {
  c.strokeStyle = '#2A1C14';
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(140, 92);
  for (const x of [180, 420, 680, 960, 1220, 1460]) c.quadraticCurveTo(x - 100, 116, x, 96);
  c.stroke();
  for (const x of [180, 420, 680, 960, 1220, 1460]) {
    const sway = Math.sin(t * 2.5 + x) * 2.5;
    glow(c, x + sway, 122, 140, '224,62,42', 0.34);
    c.beginPath();
    c.ellipse(x + sway, 120, 14, 18, 0, 0, Math.PI * 2);
    c.fillStyle = '#D6342A';
    c.fill();
    c.strokeStyle = INK;
    c.stroke();
    for (const dx of [-7, 0, 7]) {
      c.beginPath();
      c.ellipse(x + sway, 120, Math.abs(dx) + 1, 18, 0, 0, Math.PI * 2);
      c.strokeStyle = 'rgba(255,190,120,0.45)';
      c.stroke();
    }
    box(c, x + sway - 8, 99, 16, 5, '#D9AE4C', 1);
    box(c, x + sway - 8, 137, 16, 5, '#D9AE4C', 1);
    box(c, x + sway - 1.5, 142, 3, 13, '#E8C547', 1);
  }
}

function bucPhatBieu(c: C, t: number) {
  shadow(c, 932, 404, 344, 68);
  box(c, 932, 404, 344, 68, '#A9793F', 2);
  c.strokeStyle = '#7A5428';
  c.lineWidth = 1.5;
  for (let x = 956; x < 1276; x += 26) {
    c.beginPath();
    c.moveTo(x, 404);
    c.lineTo(x, 448);
    c.stroke();
  }
  box(c, 932, 448, 344, 24, '#7A5030');
  for (let x = 944; x < 1264; x += 40) {
    c.beginPath();
    c.arc(x + 20, 448, 19, 0, Math.PI);
    c.strokeStyle = '#B8251E';
    c.lineWidth = 5;
    c.stroke();
  }
  // bục diễn thuyết và hai lá cờ
  box(c, 1076, 390, 56, 44, '#6E4A28', 2);
  box(c, 1070, 384, 68, 10, '#8E6038');
  drawStarFlag(c, 946, 428, 38, 24, t * 5);
  drawStarFlag(c, 1224, 428, 38, 24, t * 5 + 2);
}

export function drawInterior(c: C, room: RoomDef, st: GameStateSnapshot, t: number) {
  switch (room.decorHint) {
    case 'gac_tro':
      gacTro(c, t);
      break;
    case 'pho_ngay': {
      const spots = [[460, 292], [860, 292], [1180, 292], [1520, 292], [1840, 292], [640, 544]];
      for (let i = 0; i < Math.min(Math.max(1, st.flags.postedWalls.length), spots.length); i++) paper(c, spots[i][0], spots[i][1]);
      break;
    }
    case 'xuong_may':
      xuongMay(c, t);
      break;
    case 'cho_hom':
      choHom(c);
      break;
    case 'truong_hoc':
      truongHoc(c, t);
      break;
    case 'rap_hat':
      rapHat(c);
      break;
    case 'dem_19_8':
      demKhoiNghia(c, t);
      break;
    case 'nha_hat_lon':
      bucPhatBieu(c, t);
      break;
    case 'phu_kham_sai':
      disc(c, 1206, 430, 40, '#8D8272', 2);
      disc(c, 1206, 426, 28, '#B3A68D');
      break;
  }
}

/** Vũng nước, sỏi lạo xạo và người nằm dưới manh chiếu. */
export function drawHazard(c: C, hz: FloorHazard, t: number) {
  if (hz.kind === 'puddle') {
    c.beginPath();
    c.ellipse(hz.x, hz.y, hz.r, hz.r * 0.62, 0, 0, Math.PI * 2);
    c.fillStyle = 'rgba(96,132,156,0.75)';
    c.fill();
    c.strokeStyle = '#3C4A52';
    c.lineWidth = 2;
    c.stroke();
    const k = (t * 0.5 + hz.x * 0.01) % 1;
    c.strokeStyle = `rgba(226,240,246,${(1 - k) * 0.6})`;
    c.beginPath();
    c.ellipse(hz.x, hz.y, hz.r * k * 0.9, hz.r * 0.55 * k, 0, 0, Math.PI * 2);
    c.stroke();
  } else if (hz.kind === 'gravel') {
    for (let i = 0; i < 16; i++) {
      const a = i * 2.4;
      const d = (((i * 37) % 100) / 100) * hz.r;
      c.beginPath();
      c.ellipse(hz.x + Math.cos(a) * d, hz.y + Math.sin(a) * d * 0.6, 3 + (i % 3), 2 + (i % 2), a, 0, Math.PI * 2);
      c.fillStyle = i % 2 ? '#A99C86' : '#8A7E6C';
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 1;
      c.stroke();
    }
  } else {
    shadow(c, hz.x - 22, hz.y - 10, 44, 20);
    box(c, hz.x - 22, hz.y - 10, 44, 20, '#B89A5E', 1);
    c.strokeStyle = '#8A7040';
    for (let x = hz.x - 18; x < hz.x + 22; x += 5) {
      c.beginPath();
      c.moveTo(x, hz.y - 10);
      c.lineTo(x, hz.y + 10);
      c.stroke();
    }
    box(c, hz.x - 30, hz.y - 4, 8, 7, '#8C6E58', 1);
  }
}

/** Chỗ nấp: mảng tối mềm mép, thêm chum nước ở chỗ nấp sau chum. */
export function drawHideout(c: C, sh: ShadowZone) {
  const cx = sh.x + sh.w / 2;
  const cy = sh.y + sh.h / 2;
  c.save();
  c.translate(cx, cy);
  c.scale(sh.w / 2, sh.h / 2);
  const g = c.createRadialGradient(0, 0, 0.3, 0, 0, 1.25);
  g.addColorStop(0, 'rgba(4,4,8,0.78)');
  g.addColorStop(0.75, 'rgba(4,4,8,0.62)');
  g.addColorStop(1, 'rgba(4,4,8,0)');
  c.fillStyle = g;
  c.fillRect(-1.25, -1.25, 2.5, 2.5);
  c.restore();
  if (sh.kind === 'chum') {
    for (const [dx, s] of [[-12, 1], [12, 0.8]]) {
      c.beginPath();
      c.ellipse(cx + dx, cy + 3, 13 * s, 15 * s, 0, 0, Math.PI * 2);
      c.fillStyle = '#7A4A30';
      c.fill();
      c.strokeStyle = INK;
      c.lineWidth = 1.5;
      c.stroke();
      c.beginPath();
      c.ellipse(cx + dx, cy - 11 * s + 2, 8 * s, 3.5 * s, 0, 0, Math.PI * 2);
      c.fillStyle = '#33505E';
      c.fill();
      c.stroke();
    }
  }
}

/** Điểm lưu: đèn dầu trên bàn con. */
export function drawSavePoint(c: C, x: number, y: number, t: number) {
  glow(c, x, y - 12, 44, '232,197,71', 0.4 + Math.sin(t * 4) * 0.06);
  table(c, x - 22, y - 4, 44, 28);
  box(c, x - 7, y - 12, 14, 9, '#7A8A90', 1);
  c.beginPath();
  c.ellipse(x, y - 19, 6, 9, 0, 0, Math.PI * 2);
  c.fillStyle = 'rgba(230,240,240,0.55)';
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 1;
  c.stroke();
  flame(c, x, y - 14, 5, t);
}

/** Thùng thiếc rỗng: gõ vào để lính tuần quay đi. */
export function drawBucket(c: C, x: number, y: number) {
  c.fillStyle = 'rgba(20,12,6,0.35)';
  c.beginPath();
  c.ellipse(x, y + 14, 15, 5, 0, 0, Math.PI * 2);
  c.fill();
  c.beginPath();
  c.moveTo(x - 13, y - 11);
  c.lineTo(x + 13, y - 11);
  c.lineTo(x + 10, y + 13);
  c.lineTo(x - 10, y + 13);
  c.closePath();
  c.fillStyle = '#9AA6AE';
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 1.5;
  c.stroke();
  c.fillStyle = '#6E7A82';
  c.fillRect(x - 12, y - 4, 24, 3);
  c.fillRect(x - 11, y + 5, 22, 3);
  c.beginPath();
  c.ellipse(x, y - 11, 13, 4, 0, 0, Math.PI * 2);
  c.fillStyle = '#3E464C';
  c.fill();
  c.stroke();
  c.beginPath();
  c.arc(x, y - 11, 11, Math.PI, Math.PI * 2);
  c.stroke();
}

/** Cửa mật mã: cửa gỗ nhỏ trong khung gạch; giải được mã thì hé sáng. */
export function drawSecretDoor(c: C, x: number, y: number, w: number, h: number, open: boolean) {
  shadow(c, x - 6, y - 8, w + 12, h + 8);
  box(c, x - 6, y - 8, w + 12, h + 10, '#9C5A40', 2);
  c.beginPath();
  c.moveTo(x + 3, y + h);
  c.lineTo(x + 3, y + 12);
  c.arc(x + w / 2, y + 12, w / 2 - 3, Math.PI, Math.PI * 2);
  c.lineTo(x + w - 3, y + h);
  c.closePath();
  c.fillStyle = open ? '#F2C868' : '#5A3A22';
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 2;
  c.stroke();
  if (!open) {
    c.lineWidth = 1;
    for (let px = x + 11; px < x + w - 6; px += 8) {
      c.beginPath();
      c.moveTo(px, y + 8);
      c.lineTo(px, y + h);
      c.stroke();
    }
    disc(c, x + w / 2, y + h / 2 + 4, 6, '#D9AE4C');
    c.fillStyle = INK;
    c.fillRect(x + w / 2 - 1, y + h / 2 + 3, 2, 6);
  }
}
