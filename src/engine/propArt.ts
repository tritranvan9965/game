// Hình vẽ cửa chuyển khu vực, đồ vật tương tác và mũi tên đánh dấu nhân vật.
import type { InteractableProp } from '../types/game';

const INK = '#1C1310';

function box(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, fill: string, line = 1.5) {
  c.fillStyle = fill;
  c.fillRect(x, y, w, h);
  c.strokeStyle = INK;
  c.lineWidth = line;
  c.strokeRect(x, y, w, h);
}

/** Cổng gỗ trong khung đá; khóa thì đỏ và có ổ khóa, lối đi tiếp thì hé sáng. */
export function drawDoorArt(c: CanvasRenderingContext2D, prop: InteractableProp, arrow: string, locked: boolean, t: number) {
  const { x, y, w, h } = prop;
  const back = prop.doorRole === 'back';
  const tall = h >= w;
  const cx = x + w / 2;
  const cy = y + h / 2;
  box(c, x - 6, y - 6, w + 12, h + 12, '#A2927A', 2);
  c.strokeStyle = '#6F6351';
  c.lineWidth = 1;
  for (let k = 14; k < (tall ? h : w); k += 18) {
    c.beginPath();
    if (tall) {
      c.moveTo(x - 6, y - 6 + k);
      c.lineTo(x, y - 6 + k);
      c.moveTo(x + w, y - 6 + k);
      c.lineTo(x + w + 6, y - 6 + k);
    } else {
      c.moveTo(x - 6 + k, y - 6);
      c.lineTo(x - 6 + k, y);
      c.moveTo(x - 6 + k, y + h);
      c.lineTo(x - 6 + k, y + h + 6);
    }
    c.stroke();
  }
  box(c, x, y, w, h, locked ? '#5A2A22' : back ? '#4F4A44' : '#7A5230');
  // ván gỗ và đinh sắt
  c.strokeStyle = 'rgba(20,10,4,0.55)';
  c.lineWidth = 1.5;
  const planks = Math.max(3, Math.round((tall ? h : w) / 18));
  for (let i = 1; i < planks; i++) {
    c.beginPath();
    if (tall) {
      c.moveTo(x, y + (i * h) / planks);
      c.lineTo(x + w, y + (i * h) / planks);
    } else {
      c.moveTo(x + (i * w) / planks, y);
      c.lineTo(x + (i * w) / planks, y + h);
    }
    c.stroke();
  }
  c.fillStyle = '#2A1F18';
  for (const [dx, dy] of [[5, 5], [w - 8, 5], [5, h - 8], [w - 8, h - 8]]) c.fillRect(x + dx, y + dy, 3, 3);
  if (!locked && !back) {
    const a = 0.3 + Math.sin(t * 3) * 0.12;
    c.fillStyle = `rgba(255, 214, 120, ${a})`;
    if (tall) c.fillRect(cx - 3, y + 3, 6, h - 6);
    else c.fillRect(x + 3, cy - 3, w - 6, 6);
  }
  // bảng gỗ chỉ hướng
  c.beginPath();
  c.arc(cx, cy, 13, 0, Math.PI * 2);
  c.fillStyle = locked ? '#B8251E' : '#EBD9B0';
  c.fill();
  c.strokeStyle = INK;
  c.lineWidth = 2;
  c.stroke();
  c.fillStyle = locked ? '#F4EEDD' : INK;
  if (locked) {
    c.fillRect(cx - 5, cy - 1, 10, 8);
    c.strokeStyle = '#F4EEDD';
    c.beginPath();
    c.arc(cx, cy - 2, 3.5, Math.PI, Math.PI * 2);
    c.stroke();
  } else {
    c.font = 'bold 16px "JetBrains Mono", monospace';
    c.textAlign = 'center';
    c.fillText(arrow, cx, cy + 5.5);
  }
}

/** Đồ vật ẩn và đồ lặt vặt: chọn hình theo tên gọi, kèm đốm sáng báo có thể xem. */
export function drawItemArt(c: CanvasRenderingContext2D, prop: InteractableProp, t: number) {
  const cx = prop.x + prop.w / 2;
  const cy = prop.y + prop.h / 2;
  const name = prop.label.toLowerCase();
  const has = (words: RegExp) => words.test(name);
  c.fillStyle = 'rgba(20,12,6,0.35)';
  c.beginPath();
  c.ellipse(cx, cy + 13, 20, 6, 0, 0, Math.PI * 2);
  c.fill();
  if (has(/gạch|vách|tường|hốc/)) {
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 2; col++) {
        const loose = row === 1 && col === 1;
        box(c, cx - 19 + col * 20 + (row % 2) * 4 + (loose ? 4 : 0), cy - 15 + row * 10 + (loose ? 2 : 0), 18, 8, loose ? '#C06A44' : '#9C5238', 1);
      }
    }
  } else if (has(/giỏ|rổ|thúng|nón/)) {
    box(c, cx - 14, cy - 2, 28, 15, '#B8874A');
    c.strokeStyle = '#7A5428';
    for (let i = -10; i <= 10; i += 5) {
      c.beginPath();
      c.moveTo(cx + i, cy - 1);
      c.lineTo(cx + i, cy + 12);
      c.stroke();
    }
    c.strokeStyle = INK;
    c.lineWidth = 2;
    c.beginPath();
    c.arc(cx, cy - 2, 11, Math.PI, Math.PI * 2);
    c.stroke();
  } else if (has(/giấy|thư|vở|sổ|cáo thị|truyền đơn|báo|mảnh|trang|bản/)) {
    for (const [dx, dy, tilt] of [[-6, 2, -0.2], [4, -3, 0.14]]) {
      c.save();
      c.translate(cx + dx, cy + dy);
      c.rotate(tilt);
      box(c, -10, -12, 20, 24, '#EFE3C2', 1);
      c.fillStyle = '#8C2A20';
      c.fillRect(-7, -8, 14, 3);
      c.fillStyle = '#6E5A46';
      for (let i = 0; i < 3; i++) c.fillRect(-7, -2 + i * 4, 14, 1.5);
      c.restore();
    }
  } else if (has(/bàn|ghế|chõng|bệ|đe/)) {
    box(c, cx - 19, cy - 6, 38, 9, '#A9793F');
    for (const lx of [cx - 16, cx + 11]) box(c, lx, cy + 3, 5, 12, '#6E4A28', 1);
    box(c, cx - 6, cy - 14, 12, 8, '#7D8A90', 1);
  } else if (has(/chum|vại|hũ|ống|ấm/)) {
    c.beginPath();
    c.ellipse(cx, cy + 1, 13, 14, 0, 0, Math.PI * 2);
    c.fillStyle = '#8A5434';
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 1.5;
    c.stroke();
    box(c, cx - 8, cy - 15, 16, 5, '#5E3822', 1);
  } else if (has(/hòm|hộp|rương|kho|khe|cửa/)) {
    box(c, cx - 17, cy - 8, 34, 22, '#8A6038');
    box(c, cx - 18, cy - 13, 36, 8, '#A87A46');
    box(c, cx - 3, cy - 6, 6, 8, '#E0B44C', 1);
  } else {
    // tay nải vải nâu
    c.beginPath();
    c.ellipse(cx, cy + 3, 15, 11, 0, 0, Math.PI * 2);
    c.fillStyle = '#8C6A48';
    c.fill();
    c.strokeStyle = INK;
    c.lineWidth = 1.5;
    c.stroke();
    box(c, cx - 4, cy - 13, 8, 8, '#A8845C', 1);
  }
  // đốm sáng
  const s = 3 + Math.sin(t * 4 + cx) * 1.8;
  const sx = cx + 16;
  const sy = cy - 17;
  c.fillStyle = '#FFE48A';
  c.beginPath();
  c.moveTo(sx, sy - s * 1.8);
  c.lineTo(sx + s * 0.5, sy - s * 0.5);
  c.lineTo(sx + s * 1.8, sy);
  c.lineTo(sx + s * 0.5, sy + s * 0.5);
  c.lineTo(sx, sy + s * 1.8);
  c.lineTo(sx - s * 0.5, sy + s * 0.5);
  c.lineTo(sx - s * 1.8, sy);
  c.lineTo(sx - s * 0.5, sy - s * 0.5);
  c.fill();
}

/** Mũi tên xanh trên đầu nhân vật có thể nói chuyện. */
export function drawNpcArrow(c: CanvasRenderingContext2D, x: number, y: number, t: number) {
  const top = y - 40 + Math.sin(t * 4 + x) * 3;
  c.beginPath();
  c.moveTo(x - 4, top - 9);
  c.lineTo(x + 4, top - 9);
  c.lineTo(x + 4, top - 2);
  c.lineTo(x + 9, top - 2);
  c.lineTo(x, top + 8);
  c.lineTo(x - 9, top - 2);
  c.lineTo(x - 4, top - 2);
  c.closePath();
  c.fillStyle = '#5FD36A';
  c.fill();
  c.strokeStyle = '#0E3315';
  c.lineWidth = 2;
  c.stroke();
}
