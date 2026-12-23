// Hình nhân vật pixel (public/assets/characters). Mỗi nhân vật có thêm khung _talk, _blink, _walk1, _walk2.
import type { Gender } from '../types/game';

export const spriteUrl = (name: string) => `/assets/characters/${name}.png`;

const student = (gender?: Gender) => (gender === 'nu' ? 'chi_lan' : 'anh_lam');

const PORTRAITS: Record<string, string> = {
  chi_hanh: 'chi_hanh',
  ba_tu: 'ba_tu',
  ba_ba: 'ba_ba',
  can_bo: 'can_bo',
  cau_be_bao: 'cau_be',
  bac_tho_ca: 'tho_ca',
  bac_tho_in: 'tho_in',
  linh_gac: 'linh_gac',
  linh_nhat: 'linh_nhat',
  ke_dom_ngo: 'ke_dom_ngo',
  nguoi_doi: 'nguoi_doi',
  dien_gia: 'dien_gia',
  em_be: 'em_be',
};

/** Người nói có dáng riêng dù dùng chung mã chân dung. */
const SPEAKERS: Record<string, string> = {
  'Người phụ trách đoàn': 'phu_trach_doan',
  'Tổ trưởng Tự vệ': 'to_truong_tu_ve',
  'Người tự vệ': 'to_truong_tu_ve',
  'Anh Lâm': 'anh_lam',
  'Chị Lan': 'chi_lan',
  'Liên lạc viên trẻ': 'dua_tin',
  'Thầy giáo già': 'thay_giao',
  'Cụ đồ già': 'cu_do',
};

export function spriteForPortrait(id: string, gender?: Gender, speaker = ''): string | undefined {
  if (SPEAKERS[speaker]) return SPEAKERS[speaker];
  if (id === 'minh') return gender === 'nu' ? 'minh_nu' : 'minh_nam';
  return id === 'hoc_sinh' ? student(gender) : PORTRAITS[id];
}

const PROPS: Record<string, string> = {
  pho_ba_tu: 'ba_tu', tt_ba_cu: 'ba_tu',
  mkt_baba: 'ba_ba', bd_baba: 'ba_ba',
  nhl_rally: 'can_bo', xq_leader: 'phu_trach_doan', tt_tu_ve: 'to_truong_tu_ve',
  pho_cau_be: 'cau_be', p2_sq_courier: 'dua_tin', p2_kids: 'cau_be', pks_newsboy: 'cau_be', d19_newsboy: 'cau_be',
  fac_boss: 'tho_ca', bd_bacthoca: 'tho_ca',
  ngo_printer: 'tho_in',
  p2_cu_do: 'cu_do', sch_thay_giao: 'thay_giao',
  bd_child: 'em_be',
  bd_position: 'to_truong_tu_ve',
};

export function spriteForProp(id: string, gender?: Gender, portrait = ''): string | undefined {
  if (id.includes('chi_hanh')) return 'chi_hanh';
  if (id === 'sch_student' || id === 'bd_student') return student(gender);
  // Còn lại: theo chân dung của cuộc thoại gắn với nhân vật
  return PROPS[id] ?? PORTRAITS[portrait];
}

const hash = (id: string) => [...id].reduce((sum, c) => sum + c.charCodeAt(0), 0);

export function spriteForAmbient(id: string, label = '', role = ''): string | undefined {
  if (/bé bán báo/i.test(label)) return 'cau_be';
  if (/trẻ con|em bé/i.test(label)) return 'em_be';
  if (role === 'poor') return 'nguoi_doi';
  if (role === 'student') {
    // Một nửa số học sinh đeo kính: nam gọng tròn, nữ gọng vuông
    const girl = /nữ/i.test(label) || id.charCodeAt(id.length - 1) % 2 === 1;
    const glasses = hash(id) % 3 !== 0 ? '_kinh' : '';
    return `${girl ? 'hoc_sinh_2' : 'hoc_sinh_1'}${glasses}`;
  }
  return `dan_${(hash(id) % 5) + 1}`;
}

export function spriteForGuard(kind: string): string {
  return kind === 'nhat' ? 'linh_nhat' : kind === 'mat_tham' ? 'ke_dom_ngo' : 'linh_gac';
}

const images = new Map<string, HTMLImageElement>();

function load(name: string): HTMLImageElement {
  let img = images.get(name);
  if (!img) {
    img = new Image();
    img.src = spriteUrl(name);
    images.set(name, img);
  }
  return img;
}
const ready = (img: HTMLImageElement) => img.complete && img.naturalWidth > 0;

/** Ảnh vuông; vẽ cỡ 38 đơn vị cho chiều cao bằng nhân vật vẽ tay trước đây. */
const SIZE = 38;

/** Vẽ hình pixel đứng tại (x, y); trả về false khi ảnh chưa tải xong để vẽ tạm bằng mã. */
export function drawSprite(
  ctx: CanvasRenderingContext2D,
  name: string,
  x: number,
  y: number,
  pose: {
    t: number; seed: number; moving?: boolean; phase?: number; wave?: boolean; flip?: boolean;
    /** Đang chạy ngang: mặt nghếch và người đổ về phía trước (ảnh gốc quay sang phải) */
    side?: boolean; lean?: number;
  }
): boolean {
  const idle = load(name);
  if (!ready(idle)) return false;
  const step = pose.moving ? Math.sin(pose.phase ?? 0) : 0;
  const frame = pose.moving
    ? `${name}_${pose.side ? 'side' : 'walk'}${step > 0 ? 1 : 2}`
    : pose.wave && Math.sin(pose.t * 11 + pose.seed) > 0
      ? `${name}_talk`
      : (pose.t + pose.seed) % 3.6 > 3.45
        ? `${name}_blink`
        : name;
  const alt = load(frame);
  const img = ready(alt) ? alt : idle;
  const lift = pose.moving ? Math.abs(step) * 1.8 : pose.wave ? Math.abs(Math.sin(pose.t * 7 + pose.seed)) * 1.2 : 0;
  const breathe = pose.moving ? 1 : 1 + Math.sin(pose.t * 2.4 + pose.seed) * 0.018;
  ctx.save();
  ctx.translate(x, y + 15 - lift);
  const forward = pose.moving && pose.side ? (pose.flip ? -1 : 1) * (pose.lean ?? 0.14) : 0;
  ctx.rotate(step * 0.05 + forward);
  ctx.scale(pose.flip ? -1 : 1, breathe);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, -SIZE / 2, -SIZE * 0.99, SIZE, SIZE);
  ctx.restore();
  return true;
}
