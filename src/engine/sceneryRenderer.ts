import { drawCharacter, drawScenery } from './texturePack';
import { AmbientNpcDef, GuardPatrol, InteractableProp, NpcEmotion, Point, RoomDef, SceneryPropDef } from '../types/game';

/**
 * Computes the directional arrow for a door based on which perimeter edge it sits on.
 */
export function getDoorArrow(prop: InteractableProp, room: RoomDef): string {
  if (prop.y <= 72) return '↑';
  if (prop.y + prop.h >= room.height - 72) return '↓';
  if (prop.x <= 72) return '←';
  if (prop.x + prop.w >= room.width - 72) return '→';
  return prop.doorRole === 'back' ? '←' : '→';
}

/**
 * Computes expressive offset for NPC emotions: trembling shiver when scared, rhythmic jump when determined.
 */
export function getEmotionOffset(
  emotion: NpcEmotion | undefined,
  timeSec: number,
  phase = 0
): { dx: number; dy: number } {
  if (emotion === 'fear') {
    return {
      dx: Math.sin(timeSec * 32 + phase * 3) * 1.65,
      dy: Math.cos(timeSec * 27 + phase) * 0.45,
    };
  }
  if (emotion === 'determined') {
    return {
      dx: 0,
      dy: -Math.abs(Math.sin(timeSec * 5.2 + phase)) * 6.5,
    };
  }
  return { dx: 0, dy: 0 };
}

/**
 * Draws dashed movement paths for guards only (ambient civilians now roam freely without fixed paths).
 */
export function drawNpcMovementPaths(
  ctx: CanvasRenderingContext2D,
  guards: GuardPatrol[],
  _ambientNpcs: AmbientNpcDef[] = [],
  isNight: boolean
): void {
  for (const g of guards) {
    if (g.waypoints.length < 2) continue;
    ctx.save();
    ctx.strokeStyle = isNight ? 'rgba(214, 52, 42, 0.34)' : 'rgba(184, 37, 30, 0.38)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([6, 6]);
    ctx.beginPath();
    ctx.moveTo(g.waypoints[0].x, g.waypoints[0].y);
    for (let i = 1; i < g.waypoints.length; i++) {
      ctx.lineTo(g.waypoints[i].x, g.waypoints[i].y);
    }
    if (g.waypoints.length > 2) ctx.closePath();
    ctx.stroke();
    ctx.setLineDash([]);

    for (const wp of g.waypoints) {
      ctx.fillStyle = 'rgba(214, 52, 42, 0.48)';
      ctx.beginPath();
      ctx.arc(wp.x, wp.y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

/**
 * Draws neighborhood architecture (tiled houses, trees, utility poles, lamps, rickshaws, stalls, crates, poor figures, banners, crowd clusters).
 */
export function drawRoomScenery(
  ctx: CanvasRenderingContext2D,
  scenery: SceneryPropDef[] = [],
  isNight: boolean,
  timeSec = 0
): void {
  for (const item of scenery) {
    if (drawScenery(ctx, item, isNight)) continue;
    const cx = item.x + item.w / 2;
    const cy = item.y + item.h / 2;

    if (item.kind === 'house') {
      ctx.fillStyle = isNight ? '#2E231D' : '#4C3629';
      ctx.fillRect(item.x + 4, item.y + 4, item.w - 8, item.h - 14);

      ctx.strokeStyle = isNight ? 'rgba(130, 98, 76, 0.25)' : 'rgba(170, 118, 86, 0.32)';
      ctx.lineWidth = 1;
      for (let ry = item.y + 12; ry < item.y + item.h - 16; ry += 10) {
        ctx.beginPath();
        ctx.moveTo(item.x + 6, ry);
        ctx.lineTo(item.x + item.w - 6, ry);
        ctx.stroke();
      }
      ctx.strokeStyle = isNight ? '#5C4B3E' : '#96775C';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(item.x + 12, item.y + item.h * 0.42);
      ctx.lineTo(item.x + item.w - 12, item.y + item.h * 0.42);
      ctx.stroke();

      const winY = item.y + item.h - 14;
      const winCount = item.w >= 180 ? 3 : 2;
      const stepX = item.w / (winCount + 1);
      for (let i = 1; i <= winCount; i++) {
        const wx = item.x + stepX * i - 7;
        const isDoor = i === Math.ceil(winCount / 2);
        if (isDoor) {
          ctx.fillStyle = '#3B281B';
          ctx.fillRect(wx - 2, winY - 2, 18, 16);
          ctx.strokeStyle = '#7D634A';
          ctx.lineWidth = 1;
          ctx.strokeRect(wx - 2, winY - 2, 18, 16);
        } else {
          ctx.fillStyle = item.lit ? (isNight ? 'rgba(212, 155, 66, 0.52)' : 'rgba(232, 197, 71, 0.45)') : '#171310';
          ctx.fillRect(wx, winY, 14, 9);
          ctx.strokeStyle = '#6E5A46';
          ctx.lineWidth = 1;
          ctx.strokeRect(wx, winY, 14, 9);
        }
      }
    } else if (item.kind === 'stall') {
      ctx.fillStyle = '#4B3A2A';
      ctx.fillRect(item.x + 4, item.y + 4, item.w - 8, item.h - 8);
      const stripes = Math.max(4, Math.floor(item.w / 24));
      const sw = (item.w - 8) / stripes;
      for (let s = 0; s < stripes; s++) {
        ctx.fillStyle = s % 2 === 0 ? 'rgba(184, 37, 30, 0.55)' : 'rgba(234, 226, 208, 0.25)';
        ctx.fillRect(item.x + 4 + s * sw, item.y + 4, sw, 18);
      }
      ctx.strokeStyle = '#7A634A';
      ctx.lineWidth = 1;
      ctx.strokeRect(item.x + 4, item.y + 4, item.w - 8, item.h - 8);
    } else if (item.kind === 'crates') {
      ctx.fillStyle = '#4E3B28';
      ctx.fillRect(item.x, item.y + 4, item.w * 0.56, item.h - 6);
      ctx.strokeStyle = '#856B4E';
      ctx.lineWidth = 1;
      ctx.strokeRect(item.x, item.y + 4, item.w * 0.56, item.h - 6);
      ctx.fillStyle = '#614A34';
      ctx.fillRect(item.x + item.w * 0.48, item.y, item.w * 0.48, item.h - 10);
      ctx.strokeRect(item.x + item.w * 0.48, item.y, item.w * 0.48, item.h - 10);
    } else if (item.kind === 'poor') {
      // Huddled destitute person trembling subtly in an alley corner (non-interactive scenery)
      const shiver = Math.sin(timeSec * 24 + item.x) * 1.1;
      ctx.fillStyle = 'rgba(0,0,0,0.42)';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 9, 13, 6, 0, 0, Math.PI * 2);
      ctx.fill();
      // Ragged burlap/straw mat
      ctx.fillStyle = '#3F372D';
      ctx.fillRect(cx - 14, cy - 2, 28, 12);
      // Curled hunched figure
      ctx.fillStyle = '#544B40';
      ctx.beginPath();
      ctx.ellipse(cx + shiver, cy + 1, 9, 7, -0.15, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#CFC3B0';
      ctx.beginPath();
      ctx.arc(cx - 5 + shiver, cy - 4, 4.5, 0, Math.PI * 2);
      ctx.fill();
      // Empty cracked bowl nearby
      ctx.strokeStyle = '#807465';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx + 12, cy + 5, 3, 0, Math.PI * 2);
      ctx.stroke();
    } else if (item.kind === 'tree') {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.beginPath();
      ctx.ellipse(cx + 4, cy + 8, item.w * 0.45, item.h * 0.35, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = isNight ? '#1E2C1B' : '#314D2A';
      ctx.beginPath();
      ctx.arc(cx, cy, item.w * 0.44, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = isNight ? '#2B3E26' : '#456B3A';
      ctx.beginPath();
      ctx.arc(cx - 4, cy - 4, item.w * 0.28, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = isNight ? '#3D5237' : '#658F56';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, item.w * 0.44, 0, Math.PI * 2);
      ctx.stroke();
    } else if (item.kind === 'pole') {
      ctx.fillStyle = '#524436';
      ctx.beginPath();
      ctx.arc(cx, cy, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#9E9382';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(cx - 9, cy);
      ctx.lineTo(cx + 9, cy);
      ctx.stroke();
    } else if (item.kind === 'lamp') {
      if (item.lit) {
        const flicker = 0.9 + Math.sin(timeSec * 6 + item.x) * 0.1;
        const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, 54 * flicker);
        glow.addColorStop(0, 'rgba(232, 175, 72, 0.34)');
        glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(cx, cy, 58, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#2B251F';
      ctx.beginPath();
      ctx.arc(cx, cy, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = item.lit ? '#E8C547' : '#554E45';
      ctx.beginPath();
      ctx.arc(cx, cy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (item.kind === 'rickshaw') {
      ctx.fillStyle = '#3B2F23';
      ctx.fillRect(item.x + 10, item.y + 4, item.w - 14, item.h - 8);
      ctx.strokeStyle = '#8C7A64';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(item.x + 10, item.y + 4, item.w - 14, item.h - 8);
      ctx.strokeStyle = '#B8A890';
      ctx.beginPath();
      ctx.arc(item.x + item.w - 10, item.y + 2, 4, 0, Math.PI * 2);
      ctx.arc(item.x + item.w - 10, item.y + item.h - 2, 4, 0, Math.PI * 2);
      ctx.moveTo(item.x + 10, item.y + 7);
      ctx.lineTo(item.x, item.y + 7);
      ctx.moveTo(item.x + 10, item.y + item.h - 7);
      ctx.lineTo(item.x, item.y + item.h - 7);
      ctx.stroke();
    } else if (item.kind === 'banner') {
      ctx.fillStyle = '#B8251E';
      ctx.fillRect(item.x, item.y, item.w, item.h);
      ctx.strokeStyle = '#E8C547';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(item.x, item.y, item.w, item.h);
      if (item.label) {
        ctx.fillStyle = '#EAE2D0';
        ctx.font = 'bold 9px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        ctx.fillText(item.label, cx, cy + 3);
      }
    } else if (item.kind === 'crowd_cluster') {
      const cols = Math.max(3, Math.floor(item.w / 22));
      const rows = Math.max(2, Math.floor(item.h / 20));
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const px = item.x + 12 + c * 22 + ((r % 2) * 8);
          const py = item.y + 10 + r * 18;
          ctx.fillStyle = 'rgba(0,0,0,0.3)';
          ctx.beginPath();
          ctx.ellipse(px, py + 7, 6, 3, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = (c + r) % 3 === 0 ? '#B8251E' : '#9E9382';
          ctx.beginPath();
          ctx.arc(px, py, 5.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (item.kind === 'river') {
      // Natural lake/river boundary with stone embankment & animated jade-blue ripples
      ctx.fillStyle = isNight ? '#16272E' : '#1E4652';
      ctx.fillRect(item.x, item.y, item.w, item.h);
      ctx.fillStyle = isNight ? '#1C323B' : '#285A68';
      ctx.fillRect(item.x + 4, item.y + 4, Math.max(0, item.w - 8), Math.max(0, item.h - 8));

      // Animated water shimmer ripples
      ctx.strokeStyle = isNight ? 'rgba(130, 185, 200, 0.22)' : 'rgba(202, 232, 238, 0.34)';
      ctx.lineWidth = 1.5;
      for (let ry = item.y + 16; ry < item.y + item.h - 10; ry += 22) {
        const waveShift = Math.sin(timeSec * 1.8 + ry * 0.1) * 14;
        for (let rx = item.x + 18; rx < item.x + item.w - 30; rx += 64) {
          ctx.beginPath();
          ctx.moveTo(rx + waveShift, ry);
          ctx.quadraticCurveTo(rx + waveShift + 14, ry - 4, rx + waveShift + 28, ry);
          ctx.stroke();
        }
      }
      // Subtle lotus leaves / reeds along embankment
      ctx.fillStyle = isNight ? '#1F3A26' : '#35663C';
      for (let lx = item.x + 28; lx < item.x + item.w - 24; lx += 88) {
        ctx.beginPath();
        ctx.arc(lx, item.y + Math.min(20, item.h * 0.35), 7, 0, Math.PI * 2);
        ctx.fill();
      }
      // Stone embankment rim
      ctx.strokeStyle = isNight ? '#4E4A42' : '#8A7E6E';
      ctx.lineWidth = 3;
      ctx.strokeRect(item.x + 1, item.y + 1, item.w - 2, item.h - 2);
    } else if (item.kind === 'forest') {
      // Dense overlapping tree-canopy barrier
      ctx.fillStyle = isNight ? '#141F13' : '#21381E';
      ctx.fillRect(item.x, item.y, item.w, item.h);
      const step = 30;
      for (let fy = item.y + 16; fy <= item.y + item.h - 12; fy += step) {
        for (let fx = item.x + 16; fx <= item.x + item.w - 12; fx += step) {
          const jitter = Math.sin(fx * 0.37 + fy * 0.53) * 5;
          const r = 18 + ((Math.round(fx + fy) % 7) - 2);
          ctx.fillStyle = isNight ? '#1B2B18' : '#2B4A26';
          ctx.beginPath();
          ctx.arc(fx + jitter, fy - jitter * 0.5, r, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = isNight ? '#263D22' : '#3E6835';
          ctx.beginPath();
          ctx.arc(fx + jitter - 4, fy - jitter * 0.5 - 4, r * 0.58, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.strokeStyle = isNight ? '#2F462A' : '#4E7543';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(item.x, item.y, item.w, item.h);
    } else if (item.kind === 'chalk_clue') {
      // Subtle chalk rhythm marks on the alley wall/stall (•  •  •   ••  —  •)
      ctx.save();
      ctx.fillStyle = 'rgba(234, 226, 208, 0.72)';
      const sy = item.y + item.h / 2;
      const sx = item.x + 8;
      // 3 spaced slow dots
      [0, 14, 28].forEach((ox) => {
        ctx.beginPath();
        ctx.arc(sx + ox, sy, 3.2, 0, Math.PI * 2);
        ctx.fill();
      });
      // 2 tight fast dots
      [48, 55].forEach((ox) => {
        ctx.beginPath();
        ctx.arc(sx + ox, sy, 2.3, 0, Math.PI * 2);
        ctx.fill();
      });
      // pause dash + 1 light dot
      ctx.fillStyle = 'rgba(212, 155, 66, 0.65)';
      ctx.fillRect(sx + 66, sy - 1, 10, 2);
      ctx.fillStyle = 'rgba(234, 226, 208, 0.78)';
      ctx.beginPath();
      ctx.arc(sx + 84, sy, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
}

/**
 * Draws a single roaming non-functional ambient NPC with emotion animation and optional conversation speech bubble.
 */
export function drawAmbientNpc(
  ctx: CanvasRenderingContext2D,
  pos: Point,
  def: AmbientNpcDef,
  bob = 0,
  opts?: {
    timeSec?: number;
    phase?: number;
    chatLine?: string;
    isChatting?: boolean;
    hasFlag?: boolean;
  }
): void {
  const emo = getEmotionOffset(def.emotion, opts?.timeSec ?? 0, opts?.phase ?? 0);
  const dx = emo.dx;
  const dy = bob + emo.dy;

  ctx.fillStyle = 'rgba(0,0,0,0.38)';
  ctx.beginPath();
  ctx.ellipse(pos.x, pos.y + 12, 10, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();

  const skin = def.role === 'crowd' ? 'ambient_crowd_flag' : `ambient_${def.role}`;
  const skinned = drawCharacter(ctx, skin, pos.x + dx, pos.y + dy);

  if (!skinned && def.role === 'poor') {
    ctx.fillStyle = '#4A4137';
    ctx.beginPath();
    ctx.ellipse(pos.x + dx, pos.y + 4 + dy, 8.5, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#CFC3B0';
    ctx.beginPath();
    ctx.arc(pos.x - 3 + dx, pos.y - 2 + dy, 4.5, 0, Math.PI * 2);
    ctx.fill();
    return;
  }

  if (!skinned) {
    ctx.fillStyle = def.color;
    ctx.fillRect(pos.x - 6 + dx, pos.y - 5 + dy, 12, 15);
    ctx.fillStyle = '#EAE2D0';
    ctx.beginPath();
    ctx.arc(pos.x + dx, pos.y - 10 + dy, 6.5, 0, Math.PI * 2);
    ctx.fill();
  }

  if (def.emotion === 'fear') {
    // Tiny tremor lines beside head
    ctx.strokeStyle = 'rgba(180, 210, 230, 0.72)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pos.x - 10 + dx, pos.y - 13 + dy);
    ctx.lineTo(pos.x - 12 + dx, pos.y - 10 + dy);
    ctx.moveTo(pos.x + 10 + dx, pos.y - 13 + dy);
    ctx.lineTo(pos.x + 12 + dx, pos.y - 10 + dy);
    ctx.stroke();
  }

  if (def.hasRedFlag || opts?.hasFlag) {
    ctx.strokeStyle = '#9E7B4F';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(pos.x + 7 + dx, pos.y + 6 + dy);
    ctx.lineTo(pos.x + 7 + dx, pos.y - 17 + dy);
    ctx.stroke();
    ctx.fillStyle = '#D6342A';
    ctx.fillRect(pos.x + 7 + dx, pos.y - 17 + dy, 10, 7);
    ctx.fillStyle = '#E8C547';
    ctx.fillRect(pos.x + 11 + dx, pos.y - 15 + dy, 2, 2);
  }

  // Dynamic speech bubble when talking with another NPC
  if (opts?.chatLine) {
    ctx.save();
    ctx.font = '600 9px "JetBrains Mono", monospace';
    const tw = ctx.measureText(opts.chatLine).width + 10;
    const bx = pos.x - tw / 2;
    const by = pos.y - 34 + dy;
    ctx.fillStyle = 'rgba(15, 13, 11, 0.9)';
    ctx.fillRect(bx, by, tw, 14);
    ctx.strokeStyle = 'rgba(212, 155, 66, 0.65)';
    ctx.lineWidth = 1;
    ctx.strokeRect(bx, by, tw, 14);
    ctx.fillStyle = '#EAE2D0';
    ctx.textAlign = 'center';
    ctx.fillText(opts.chatLine, pos.x, by + 10);
    ctx.restore();
  } else if (opts?.isChatting) {
    ctx.fillStyle = 'rgba(212, 155, 66, 0.8)';
    ctx.font = 'bold 9px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    ctx.fillText('...', pos.x, pos.y - 21 + dy);
  }
}
