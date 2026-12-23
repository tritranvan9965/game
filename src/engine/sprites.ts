// Hình nhân vật pixel (public/assets/characters): nét giữ nguyên, chỉ tô màu theo game.
import type { Gender } from '../types/game';

export const spriteUrl = (name: string) => `/assets/characters/${name}.png`;

const student = (gender?: Gender) => (gender === 'nu' ? 'hoc_sinh_2' : 'hoc_sinh_1');

const PORTRAITS: Record<string, string> = {
  chi_hanh: 'chi_hanh',
  ba_tu: 'ba_tu',
  ba_ba: 'ba_ba',
  can_bo: 'can_bo',
  cau_be_bao: 'cau_be',
  bac_tho_ca: 'tho_ca',
  bac_tho_in: 'tho_in',
};

export function spriteForPortrait(id: string, gender?: Gender): string | undefined {
  return id === 'hoc_sinh' ? student(gender) : PORTRAITS[id];
}

const PROPS: Record<string, string> = {
  pho_ba_tu: 'ba_tu', tt_ba_cu: 'ba_tu',
  mkt_baba: 'ba_ba', bd_baba: 'ba_ba',
  nhl_rally: 'can_bo', xq_leader: 'can_bo', tt_tu_ve: 'can_bo',
  pho_cau_be: 'cau_be', p2_sq_courier: 'cau_be', p2_kids: 'cau_be', pks_newsboy: 'cau_be', d19_newsboy: 'cau_be',
  fac_boss: 'tho_ca', bd_bacthoca: 'tho_ca',
  ngo_printer: 'tho_in',
};

export function spriteForProp(id: string, gender?: Gender): string | undefined {
  if (id.includes('chi_hanh')) return 'chi_hanh';
  if (id === 'sch_student' || id === 'bd_student') return student(gender);
  return PROPS[id];
}

export function spriteForAmbient(id: string, label = '', role = ''): string | undefined {
  if (/bé bán báo/i.test(label)) return 'cau_be';
  if (role !== 'student' || /trẻ con/i.test(label)) return undefined;
  if (/nữ/i.test(label)) return 'hoc_sinh_2';
  return id.charCodeAt(id.length - 1) % 2 ? 'hoc_sinh_2' : 'hoc_sinh_1';
}

const images = new Map<string, HTMLImageElement>();

/** Vẽ hình pixel đứng tại (x, y); trả về false khi ảnh chưa tải xong để vẽ tạm bằng mã. */
export function drawSprite(
  ctx: CanvasRenderingContext2D,
  name: string,
  x: number,
  y: number,
  pose: { t: number; seed: number; moving?: boolean; phase?: number; wave?: boolean }
): boolean {
  let img = images.get(name);
  if (!img) {
    img = new Image();
    img.src = spriteUrl(name);
    images.set(name, img);
  }
  if (!img.complete || !img.naturalWidth) return false;
  const size = 50;
  const step = pose.moving ? Math.sin(pose.phase ?? 0) : 0;
  const lift = pose.moving ? Math.abs(step) * 2.4 : pose.wave ? Math.abs(Math.sin(pose.t * 7 + pose.seed)) * 1.8 : 0;
  const breathe = pose.moving ? 1 : 1 + Math.sin(pose.t * 2.4 + pose.seed) * 0.018;
  ctx.save();
  ctx.translate(x, y + 14 - lift);
  ctx.rotate(step * 0.07);
  ctx.scale(1, breathe);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, -size / 2, -size * 0.81, size, size);
  ctx.restore();
  return true;
}
