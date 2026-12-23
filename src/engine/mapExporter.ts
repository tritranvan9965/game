import {
  computeFlashlightPolygon,
  initAmbientNpcRuntimes,
  initGuardRuntimes,
} from './stealth';
import {
  drawAmbientNpc,
  drawRoomScenery,
  getDoorArrow,
} from './sceneryRenderer';
import { GameStateSnapshot, Point, RoomDef } from '../types/game';

export interface MapExportLayout {
  pad: number;
  topHeader: number;
  scale: number;
  canvasWidth: number;
  canvasHeight: number;
}

export function computeMapExportLayout(roomWidth: number, roomHeight: number): MapExportLayout {
  const pad = 28;
  const topHeader = 78;
  const targetInnerW = Math.max(960, Math.min(1600, roomWidth * 1.4));
  const scale = targetInnerW / roomWidth;
  const canvasWidth = Math.round(roomWidth * scale + pad * 2);
  const canvasHeight = Math.round(roomHeight * scale + topHeader + pad);
  return { pad, topHeader, scale, canvasWidth, canvasHeight };
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

export function exportRoomMapImage(options: {
  room: RoomDef;
  gameState: GameStateSnapshot;
  playerPos: Point;
}): { dataUrl: string; filename: string } {
  const { room, gameState, playerPos } = options;
  const layout = computeMapExportLayout(room.width, room.height);

  const canvas = document.createElement('canvas');
  canvas.width = layout.canvasWidth;
  canvas.height = layout.canvasHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Không thể khởi tạo Canvas để xuất bản đồ.');
  }

  // Outer woodcut ink background
  ctx.fillStyle = '#0B0A09';
  ctx.fillRect(0, 0, layout.canvasWidth, layout.canvasHeight);

  // Subtle outer frame
  ctx.strokeStyle = 'rgba(234, 226, 208, 0.25)';
  ctx.lineWidth = 2;
  ctx.strokeRect(8, 8, layout.canvasWidth - 16, layout.canvasHeight - 16);

  // === FULL MAP WORLD ===
  ctx.save();
  ctx.translate(layout.pad, layout.topHeader);
  ctx.scale(layout.scale, layout.scale);

  const bgColors: Record<RoomDef['lightingMode'], string> = {
    lantern: '#1D1813',
    tunnel: '#12100E',
    dusk: '#2B241D',
    day: '#3C3326',
    sunlit: '#4A3F2D',
  };
  ctx.fillStyle = bgColors[room.lightingMode];
  ctx.fillRect(0, 0, room.width, room.height);

  // Grid lines
  ctx.strokeStyle = 'rgba(234,226,208,0.08)';
  ctx.lineWidth = 1;
  for (let gx = 40; gx < room.width; gx += 48) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, room.height);
    ctx.stroke();
  }
  for (let gy = 40; gy < room.height; gy += 48) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(room.width, gy);
    ctx.stroke();
  }

  // Walls (drawn before landmark details so furnace, lathe, fabric bolts & leaflets render atop)
  for (const wall of room.walls) {
    ctx.fillStyle = room.isNight ? '#24201B' : '#322C24';
    ctx.fillRect(wall.x, wall.y, wall.w, wall.h);
    ctx.strokeStyle = '#7C7062';
    ctx.lineWidth = 2;
    ctx.strokeRect(wall.x, wall.y, wall.w, wall.h);
  }

  drawRoomScenery(ctx, room.scenery, room.isNight, 0);

  // Room-specific architecture landmarks
  if (room.decorHint === 'gac_tro') {
    const lampGlow = ctx.createRadialGradient(666, 224, 14, 666, 224, 290);
    lampGlow.addColorStop(0, 'rgba(212, 155, 66, 0.34)');
    lampGlow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = lampGlow;
    ctx.fillRect(360, 48, 720, 480);

    // Giường
    ctx.fillStyle = '#3B3022';
    ctx.fillRect(112, 100, 160, 108);
    ctx.strokeStyle = '#6B573D';
    ctx.lineWidth = 1.5;
    for (let bx = 124; bx < 268; bx += 16) {
      ctx.beginPath();
      ctx.moveTo(bx, 100);
      ctx.lineTo(bx, 208);
      ctx.stroke();
    }
    // Tủ sách
    ctx.fillStyle = '#423326';
    ctx.fillRect(380, 48, 176, 60);
    ctx.strokeStyle = '#7C6245';
    ctx.strokeRect(380, 48, 176, 60);
    // Bàn in
    ctx.fillStyle = '#53402A';
    ctx.fillRect(580, 104, 196, 104);
    ctx.strokeStyle = '#B89558';
    ctx.lineWidth = 2;
    ctx.strokeRect(580, 104, 196, 104);
    // Rương
    ctx.fillStyle = '#453528';
    ctx.fillRect(116, 352, 156, 124);
    ctx.strokeStyle = '#7E6446';
    ctx.strokeRect(116, 352, 156, 124);
    // Lamp flame
    ctx.fillStyle = '#D49B42';
    ctx.beginPath();
    ctx.arc(666, 224, 6, 0, Math.PI * 2);
    ctx.fill();
  } else if (room.decorHint === 'pho_ngay') {
    // Visual continuity: Ch1 pasted red leaflets visible on sunlit Ch2 boulevard walls
    const leafletCount = Math.max(1, gameState.flags.postedWalls.length);
    const leafletCoords = [
      { x: 460, y: 292 },
      { x: 860, y: 292 },
      { x: 1180, y: 292 },
      { x: 1520, y: 292 },
      { x: 1840, y: 292 },
      { x: 640, y: 544 },
    ];
    for (let i = 0; i < Math.min(leafletCount, leafletCoords.length); i++) {
      const pt = leafletCoords[i];
      ctx.fillStyle = '#EAE2D0';
      ctx.fillRect(pt.x, pt.y, 18, 22);
      ctx.fillStyle = '#B8251E';
      ctx.fillRect(pt.x + 2, pt.y + 3, 14, 6);
    }
  } else if (room.decorHint === 'xuong_may') {
    const furn = ctx.createRadialGradient(864, 168, 18, 864, 168, 320);
    furn.addColorStop(0, 'rgba(220, 78, 32, 0.44)');
    furn.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = furn;
    ctx.fillRect(480, 48, 768, 520);
    // Lò đúc
    ctx.fillStyle = '#332924';
    ctx.fillRect(740, 120, 248, 96);
    ctx.fillStyle = '#E05324';
    ctx.fillRect(796, 152, 136, 42);
    ctx.strokeStyle = '#C99B48';
    ctx.lineWidth = 2;
    ctx.strokeRect(740, 120, 248, 96);
    // Máy tiện
    ctx.fillStyle = '#4B525A';
    ctx.fillRect(248, 312, 216, 92);
    ctx.strokeStyle = '#9EA7B0';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(248, 312, 216, 92);
    ctx.beginPath();
    ctx.arc(308, 358, 16, 0, Math.PI * 2);
    ctx.arc(404, 358, 16, 0, Math.PI * 2);
    ctx.stroke();
    // Máy ép
    ctx.fillStyle = '#3D4249';
    ctx.fillRect(1168, 344, 240, 120);
    ctx.strokeStyle = '#8F9AA6';
    ctx.strokeRect(1168, 344, 240, 120);
  } else if (room.decorHint === 'cho_hom') {
    const boltColors = ['#B8251E', '#2A4D69', '#EAE2D0', '#D49B42'];
    const stallRows = [
      { x: 380, y: 96, w: 240, h: 320 },
      { x: 960, y: 96, w: 240, h: 320 },
      { x: 1520, y: 96, w: 320, h: 320 },
    ];
    for (const s of stallRows) {
      ctx.fillStyle = '#5A4632';
      ctx.fillRect(s.x, s.y, s.w, s.h);
      ctx.strokeStyle = '#9E7D57';
      ctx.lineWidth = 2;
      ctx.strokeRect(s.x, s.y, s.w, s.h);
      const cols = Math.floor((s.w - 32) / 52);
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < cols; c++) {
          ctx.fillStyle = boltColors[(r + c) % boltColors.length];
          ctx.fillRect(s.x + 20 + c * 52, s.y + 24 + r * 72, 36, 48);
        }
      }
    }
  } else if (room.decorHint === 'truong_hoc') {
    // Blackboard under Dãy lớp học
    ctx.fillStyle = '#1D3326';
    ctx.fillRect(380, 148, 320, 20);
    ctx.strokeStyle = '#8C6D46';
    ctx.lineWidth = 2;
    ctx.strokeRect(380, 148, 320, 20);
    const deskRows = [
      { x: 220, y: 240 },
      { x: 220, y: 344 },
      { x: 880, y: 240 },
      { x: 880, y: 344 },
    ];
    for (const d of deskRows) {
      ctx.fillStyle = '#6E5233';
      ctx.fillRect(d.x, d.y, 200, 44);
      ctx.strokeStyle = '#A68358';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(d.x, d.y, 200, 44);
    }
    ctx.fillStyle = '#73685A';
    ctx.beginPath();
    ctx.arc(650, 314, 24, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#D49B42';
    ctx.lineWidth = 2;
    ctx.stroke();
  } else if (room.decorHint === 'rap_hat') {
    ctx.fillStyle = '#4B1513';
    ctx.fillRect(372, 52, 600, 80);
    ctx.strokeStyle = '#D49B42';
    ctx.lineWidth = 2;
    ctx.strokeRect(372, 52, 600, 80);
    const rows = [
      { x: 180, y: 272, w: 224 },
      { x: 560, y: 272, w: 224 },
      { x: 940, y: 272, w: 224 },
      { x: 260, y: 420, w: 184 },
      { x: 900, y: 420, w: 184 },
    ];
    for (const r of rows) {
      ctx.fillStyle = '#4A3528';
      ctx.fillRect(r.x, r.y, r.w, 44);
      ctx.strokeStyle = '#7A5B40';
      ctx.strokeRect(r.x, r.y, r.w, 44);
    }
  } else if (room.decorHint === 'dem_19_8') {
    const lanternSpots = [180, 420, 680, 960, 1220, 1460];
    for (const lx of lanternSpots) {
      const glow = ctx.createRadialGradient(lx, 128, 8, lx, 128, 140);
      glow.addColorStop(0, 'rgba(214, 52, 42, 0.36)');
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(lx - 140, 48, 280, 240);
      ctx.fillStyle = '#D6342A';
      ctx.beginPath();
      ctx.arc(lx, 120, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#E8C547';
      ctx.fillRect(lx - 4, 130, 8, 5);
    }
  } else if (room.decorHint === 'ba_dinh') {
    ctx.fillStyle = '#4A3A28';
    ctx.fillRect(860, 56, 584, 140);
    ctx.strokeStyle = '#D49B42';
    ctx.lineWidth = 3;
    ctx.strokeRect(860, 56, 584, 140);
    ctx.fillStyle = '#B8251E';
    ctx.fillRect(1110, 84, 84, 54);
    ctx.fillStyle = '#E8C547';
    ctx.beginPath();
    ctx.arc(1152, 111, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(234, 226, 208, 0.16)';
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 7; col++) {
        ctx.beginPath();
        ctx.arc(430 + col * 24, 370 + row * 26, 6, 0, Math.PI * 2);
        ctx.arc(1690 + col * 24, 370 + row * 26, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.strokeStyle = 'rgba(232, 197, 71, 0.72)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(1152, 520, 62, 0, Math.PI * 2);
    ctx.stroke();
  } else if (room.decorHint === 'nha_hat_lon') {
    ctx.fillStyle = '#53412C';
    ctx.fillRect(932, 404, 344, 68);
    ctx.strokeStyle = '#E8C547';
    ctx.lineWidth = 2;
    ctx.strokeRect(932, 404, 344, 68);
  } else if (room.decorHint === 'bao_an_binh') {
    ctx.fillStyle = '#3C4238';
    ctx.fillRect(1032, 360, 144, 112);
    ctx.strokeStyle = '#C99B48';
    ctx.lineWidth = 2;
    ctx.strokeRect(1032, 360, 144, 112);
    ctx.fillStyle = '#4F574A';
    ctx.fillRect(1068, 384, 72, 64);
    ctx.fillStyle = '#252923';
    ctx.fillRect(994, 410, 74, 12);
  } else if (room.decorHint === 'phu_kham_sai') {
    ctx.fillStyle = '#73685A';
    ctx.beginPath();
    ctx.arc(1206, 426, 36, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#E8C547';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  }

  // Shadow hiding zones
  for (const sh of room.shadows) {
    ctx.fillStyle = 'rgba(4, 4, 5, 0.72)';
    ctx.fillRect(sh.x, sh.y, sh.w, sh.h);
    ctx.strokeStyle = 'rgba(158, 147, 130, 0.42)';
    ctx.setLineDash([4, 4]);
    ctx.strokeRect(sh.x, sh.y, sh.w, sh.h);
    ctx.setLineDash([]);
    if (sh.kind === 'chum') {
      ctx.fillStyle = '#4A3A2C';
      ctx.beginPath();
      ctx.arc(sh.x + sh.w * 0.5, sh.y + sh.h * 0.5, 16, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#9E9382';
      ctx.stroke();
    }
  }

  // Hazards
  for (const hz of room.hazards) {
    if (hz.kind === 'puddle') {
      ctx.fillStyle = 'rgba(110, 140, 155, 0.45)';
      ctx.beginPath();
      ctx.ellipse(hz.x, hz.y, hz.r, hz.r * 0.65, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (hz.kind === 'gravel') {
      ctx.fillStyle = 'rgba(170, 155, 130, 0.5)';
      for (let k = 0; k < 6; k++) {
        ctx.fillRect(hz.x - 10 + ((k * 7) % 20), hz.y - 6 + ((k * 5) % 12), 3, 3);
      }
    } else {
      ctx.fillStyle = '#2B2622';
      ctx.fillRect(hz.x - 16, hz.y - 8, 32, 14);
    }
  }

  // Poster spots
  for (const spot of room.posterSpots) {
    const posted = gameState.flags.postedWalls.includes(spot.id);
    ctx.fillStyle = posted ? '#B8251E' : spot.surface === 'moss' ? '#43543F' : '#736658';
    ctx.fillRect(spot.x, spot.y, spot.w, spot.h);
    ctx.strokeStyle = posted ? '#EAE2D0' : '#D49B42';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(spot.x, spot.y, spot.w, spot.h);
  }

  // Props & labels
  ctx.font = '600 10px "JetBrains Mono", monospace';
  ctx.textAlign = 'center';
  for (const prop of room.props) {
    if (prop.id === 'bd_beggar' && !gameState.flags.sharedTaroCh1) continue;
    if (prop.id === 'bd_child' && !gameState.flags.helpedChildCh3) continue;

    const cx = prop.x + prop.w / 2;
    const cy = prop.y + prop.h / 2;

    if (prop.kind === 'door') {
      const isBack = prop.doorRole === 'back';
      ctx.fillStyle = isBack ? '#343A40' : '#664E2D';
      ctx.fillRect(prop.x, prop.y, prop.w, prop.h);
      ctx.strokeStyle = isBack ? '#9EABB8' : '#D49B42';
      ctx.lineWidth = 2;
      ctx.strokeRect(prop.x, prop.y, prop.w, prop.h);

      ctx.fillStyle = isBack ? '#C9D2DC' : '#F2D07B';
      ctx.font = 'bold 13px "JetBrains Mono", monospace';
      ctx.fillText(getDoorArrow(prop, room), cx, cy + 4);
      ctx.font = '600 10px "JetBrains Mono", monospace';

      // Ch2 persuasion progress chip on hub doors
      if (room.id === 'ch2_pho_noi_thanh') {
        const done =
          (prop.id === 'door_factory' && gameState.flags.persuadedFactory) ||
          (prop.id === 'door_market' && gameState.flags.persuadedMarket) ||
          (prop.id === 'door_school' && gameState.flags.persuadedSchool);
        if (prop.id === 'door_factory' || prop.id === 'door_market' || prop.id === 'door_school') {
          const status = done ? '✓ Đã xong' : 'Chưa xong';
          const sw = ctx.measureText(status).width + 8;
          ctx.fillStyle = done ? '#1D4D2B' : '#4A2B16';
          ctx.fillRect(cx - sw / 2, prop.y - 16, sw, 13);
          ctx.fillStyle = done ? '#A9F5B8' : '#F5C469';
          ctx.fillText(status, cx, prop.y - 6);
        }
      }
    } else if (prop.kind === 'save') {
      ctx.fillStyle = '#574832';
      ctx.fillRect(prop.x, prop.y, prop.w, prop.h);
      ctx.strokeStyle = '#9E9382';
      ctx.strokeRect(prop.x, prop.y, prop.w, prop.h);
      ctx.fillStyle = '#D49B42';
      ctx.beginPath();
      ctx.moveTo(cx, cy - 10);
      ctx.lineTo(cx + 8, cy);
      ctx.lineTo(cx, cy + 10);
      ctx.lineTo(cx - 8, cy);
      ctx.closePath();
      ctx.fill();
    } else if (prop.kind === 'npc' || prop.kind === 'ba_dinh_spot') {
      ctx.fillStyle = prop.id.includes('chi_hanh') || prop.id.includes('leader') ? '#B8251E' : '#C9BEA8';
      ctx.fillRect(cx - 8, cy - 6, 16, 18);
      ctx.fillStyle = '#EAE2D0';
      ctx.beginPath();
      ctx.arc(cx, cy - 12, 8, 0, Math.PI * 2);
      ctx.fill();
    } else if (prop.kind === 'flag_stack' || prop.kind === 'flagpole') {
      ctx.fillStyle = '#B8251E';
      ctx.fillRect(prop.x + 8, prop.y + 8, prop.w - 16, prop.h - 16);
      ctx.fillStyle = '#E8C547';
      ctx.beginPath();
      ctx.arc(cx, cy, 6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = prop.kind === 'secret' ? '#362D23' : '#4A3F32';
      ctx.fillRect(prop.x, prop.y, prop.w, prop.h);
      ctx.strokeStyle = prop.kind === 'secret' ? '#D49B42' : '#9E9382';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(prop.x, prop.y, prop.w, prop.h);
    }

    // Full short prop label for doors / NPCs / save spots (zero ellipsis truncation)
    if (prop.kind === 'door' || prop.kind === 'npc' || prop.kind === 'ba_dinh_spot') {
      const fullLabel = prop.label.trim();
      const labelY = prop.y + prop.h + 13 < room.height - 6 ? prop.y + prop.h + 13 : prop.y - 6;
      const tw = ctx.measureText(fullLabel).width + 8;
      const labelCx = Math.max(tw / 2 + 8, Math.min(room.width - tw / 2 - 8, cx));
      ctx.fillStyle = 'rgba(11, 10, 9, 0.88)';
      ctx.fillRect(labelCx - tw / 2, labelY - 10, tw, 13);
      ctx.fillStyle =
        prop.kind === 'door' ? (prop.doorRole === 'back' ? '#B9C4CF' : '#D49B42') : '#EAE2D0';
      ctx.fillText(fullLabel, labelCx, labelY);
    }
  }

  // Roaming non-functional ambient NPCs shown along their routes
  const ambientNpcs = initAmbientNpcRuntimes(room.ambientNpcs);
  for (const npc of ambientNpcs) {
    drawAmbientNpc(ctx, npc.pos, npc.def, 0);
  }

  // Guard patrols + flashlight cones
  const guards = initGuardRuntimes(room.guards);
  for (const g of guards) {
    if (g.def.waypoints.length > 1) {
      ctx.strokeStyle = 'rgba(214, 52, 42, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.setLineDash([5, 5]);
      ctx.beginPath();
      ctx.moveTo(g.def.waypoints[0].x, g.def.waypoints[0].y);
      for (let i = 1; i < g.def.waypoints.length; i++) {
        ctx.lineTo(g.def.waypoints[i].x, g.def.waypoints[i].y);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.setLineDash([]);
    }

    const poly = computeFlashlightPolygon(
      g.pos,
      g.facing,
      g.def.fovAngle,
      g.def.fovRange,
      room.walls,
      20
    );
    if (poly.length > 2) {
      const coneGrad = ctx.createRadialGradient(g.pos.x, g.pos.y, 10, g.pos.x, g.pos.y, g.def.fovRange);
      coneGrad.addColorStop(0, 'rgba(245, 224, 165, 0.42)');
      coneGrad.addColorStop(0.75, 'rgba(212, 155, 66, 0.16)');
      coneGrad.addColorStop(1, 'rgba(212, 155, 66, 0)');
      ctx.fillStyle = coneGrad;
      ctx.beginPath();
      ctx.moveTo(poly[0].x, poly[0].y);
      for (let i = 1; i < poly.length; i++) {
        ctx.lineTo(poly[i].x, poly[i].y);
      }
      ctx.closePath();
      ctx.fill();
    }

    ctx.fillStyle = g.def.kind === 'mat_tham' ? '#4C4338' : '#333829';
    ctx.beginPath();
    ctx.arc(g.pos.x, g.pos.y, 12, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#D6342A';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  // Player character + bright location marker
  const px = playerPos.x;
  const py = playerPos.y;

  // Beacon ring around player position
  ctx.strokeStyle = 'rgba(212, 155, 66, 0.9)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(px, py, 22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(184, 37, 30, 0.95)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(px, py, 27, 0, Math.PI * 2);
  ctx.stroke();

  // Player sprite
  ctx.fillStyle = 'rgba(0,0,0,0.5)';
  ctx.beginPath();
  ctx.ellipse(px, py + 14, 12, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = gameState.gender === 'nu' && room.id === 'ch3_ba_dinh' ? '#EAE2D0' : '#2C2A27';
  ctx.fillRect(px - 8, py - 6, 16, 17);
  if (gameState.chapter === 3) {
    ctx.fillStyle = '#B8251E';
    ctx.fillRect(px + 4, py - 2, 5, 5);
  }
  ctx.fillStyle = '#EAE2D0';
  ctx.beginPath();
  ctx.arc(px, py - 12, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#0B0A09';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Player callout badge above sprite
  const playerTag = `${gameState.playerName} (${Math.round(px)}, ${Math.round(py)})`;
  ctx.font = 'bold 11px "JetBrains Mono", monospace';
  const tagW = ctx.measureText(playerTag).width + 14;
  const tagY = py - 38 > 14 ? py - 38 : py + 32;
  ctx.fillStyle = '#B8251E';
  drawRoundedRect(ctx, px - tagW / 2, tagY - 12, tagW, 17, 2);
  ctx.fill();
  ctx.strokeStyle = '#EAE2D0';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = '#EAE2D0';
  ctx.fillText(playerTag, px, tagY);

  // Room boundary border
  ctx.strokeStyle = 'rgba(212, 155, 66, 0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 0, room.width, room.height);
  ctx.restore();

  // === TOP-LEFT MAP NAME & CHAPTER STAMP ===
  const badgeX = layout.pad;
  const badgeY = 16;
  const badgeH = 52;
  const titleText = room.title;
  const subText = `CHƯƠNG ${room.chapter} · ${room.dateLabel.toUpperCase()}`;

  ctx.font = 'bold 20px "Playfair Display", Georgia, serif';
  const titleW = ctx.measureText(titleText).width;
  ctx.font = '600 11px "JetBrains Mono", monospace';
  const subW = ctx.measureText(subText).width;
  const badgeW = Math.max(titleW, subW) + 32;

  ctx.fillStyle = '#14110E';
  ctx.fillRect(badgeX, badgeY, badgeW, badgeH);
  ctx.strokeStyle = '#D49B42';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(badgeX, badgeY, badgeW, badgeH);

  ctx.textAlign = 'left';
  ctx.fillStyle = '#D49B42';
  ctx.font = '600 11px "JetBrains Mono", monospace';
  ctx.fillText(subText, badgeX + 14, badgeY + 19);

  ctx.fillStyle = '#EAE2D0';
  ctx.font = 'bold 20px "Playfair Display", Georgia, serif';
  ctx.fillText(titleText, badgeX + 14, badgeY + 42);

  // === TOP-RIGHT COMPACT LEGEND ===
  const legendText = `Ngọn Lửa Dưới Tro Tàn · Vị trí: (${Math.round(px)}, ${Math.round(py)})`;
  ctx.font = '500 12px "JetBrains Mono", monospace';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#9E9382';
  ctx.fillText(legendText, layout.canvasWidth - layout.pad, 46);

  return {
    dataUrl: canvas.toDataURL('image/png'),
    filename: `bando-${room.id}.png`,
  };
}
