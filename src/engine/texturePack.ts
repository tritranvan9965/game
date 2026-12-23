import JSZip from 'jszip';
import { useSyncExternalStore } from 'react';
import { SceneryPropDef } from '../types/game';

/**
 * Gói texture do người dùng cung cấp: tệp .zip theo cấu trúc characters/, objects/, portraits/, items/, tiles/.
 * Hình nào có ảnh thì dùng ảnh, còn lại vẫn vẽ bằng mã. Gói được lưu trong IndexedDB của trình duyệt;
 * nếu chưa nhập gì, game thử nạp gói đi kèm ở public/assets/textures/pack.zip.
 */
const ENTRY = /(?:^|\/)(characters|objects|portraits|items|tiles)\/([a-z0-9_]+)\.(png|jpe?g|webp|svg)$/i;
const MIME: Record<string, string> = { png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', webp: 'image/webp', svg: 'image/svg+xml' };

let images = new Map<string, HTMLImageElement>();
let version = 0;
let imported = false;
const listeners = new Set<() => void>();
const emit = () => {
  version++;
  listeners.forEach((l) => l());
};

export const getTexture = (key: string): HTMLImageElement | undefined => images.get(key);

/** Cho React: vẽ lại khi đổi gói. */
export function useTexture(key: string): HTMLImageElement | undefined {
  const v = useSyncExternalStore(
    (l) => (listeners.add(l), () => void listeners.delete(l)),
    () => version,
    () => 0
  );
  return v ? images.get(key) : undefined;
}

export function useTexturePackInfo(): { count: number; imported: boolean } {
  useTexture('');
  return { count: images.size, imported };
}

async function decode(blob: Blob): Promise<Map<string, HTMLImageElement>> {
  const zip = await JSZip.loadAsync(blob);
  const found = new Map<string, HTMLImageElement>();
  // PNG được ưu tiên khi một tên có cả SVG lẫn PNG
  const files = Object.values(zip.files)
    .filter((f) => !f.dir && ENTRY.test(f.name))
    .sort((a, b) => Number(/\.png$/i.test(a.name)) - Number(/\.png$/i.test(b.name)));
  for (const file of files) {
    const [, folder, name, ext] = ENTRY.exec(file.name)!;
    const data = await file.async('arraybuffer');
    const url = URL.createObjectURL(new Blob([data], { type: MIME[ext.toLowerCase()] }));
    const img = new Image();
    img.src = url;
    try {
      await img.decode();
      found.set(`${folder.toLowerCase()}/${name.toLowerCase()}`, img);
    } catch {
      URL.revokeObjectURL(url);
    }
  }
  return found;
}

function store<T>(mode: IDBTransactionMode, run: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open('nldt_textures', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('pack');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => {
      const req = run(open.result.transaction('pack', mode).objectStore('pack'));
      req.onsuccess = () => {
        resolve(req.result);
        open.result.close();
      };
      req.onerror = () => reject(req.error);
    };
  });
}

/** Trả về số ảnh đã nhận; 0 nghĩa là gói không có ảnh nào đúng tên. */
export async function importTexturePack(file: Blob): Promise<number> {
  const found = await decode(file);
  if (!found.size) return 0;
  images = found;
  imported = true;
  emit();
  await store('readwrite', (s) => s.put(file, 'zip')).catch(() => {});
  return found.size;
}

export async function clearTexturePack(): Promise<void> {
  await store('readwrite', (s) => s.delete('zip')).catch(() => {});
  images = new Map();
  imported = false;
  emit();
  await loadTexturePack();
}

export async function loadTexturePack(): Promise<void> {
  try {
    let blob = await store<Blob | undefined>('readonly', (s) => s.get('zip')).catch(() => undefined);
    imported = Boolean(blob);
    if (!blob) {
      const res = await fetch('/assets/textures/pack.zip');
      if (!res.ok || res.headers.get('content-type')?.includes('html')) return;
      blob = await res.blob();
    }
    images = await decode(blob);
    emit();
  } catch {
    // Không có gói hoặc gói hỏng: giữ hình vẽ bằng mã
  }
}

/** Nhân vật: ảnh vuông 128×128 của bộ mẫu ứng với 49,2 đơn vị trong game. */
export function drawCharacter(
  ctx: CanvasRenderingContext2D,
  id: string,
  x: number,
  y: number,
  opts: { flip?: boolean; step?: number } = {}
): boolean {
  // Khung bước đi (tùy chọn): <tên>_walk1, <tên>_walk2
  const img = (opts.step ? getTexture(`characters/${id}_walk${opts.step}`) : undefined) ?? getTexture(`characters/${id}`);
  if (!img) return false;
  const size = 128 / 2.6;
  ctx.save();
  ctx.translate(x, y);
  if (opts.flip) ctx.scale(-1, 1);
  ctx.drawImage(img, -64 / 2.6, -70 / 2.6, size, size);
  ctx.restore();
  return true;
}

/** Kích thước gốc [rộng, cao, lề] của ảnh mẫu, để co giãn theo đồ vật thật. */
const SCENERY_BASE: Record<string, [number, number, number]> = {
  house: [180, 120, 16], stall: [120, 64, 16], crates: [84, 56, 16], poor: [48, 40, 20], tree: [72, 72, 20],
  forest: [160, 112, 16], river: [220, 96, 12], pole: [32, 32, 24], lamp: [24, 24, 24], rickshaw: [96, 56, 16],
  banner: [168, 36, 16], crowd_cluster: [128, 80, 16], chalk_clue: [108, 24, 12],
};

export function drawScenery(ctx: CanvasRenderingContext2D, item: SceneryPropDef, isNight: boolean): boolean {
  const name =
    item.kind === 'house' ? (item.lit ? 'house_lit' : 'house_dark')
    : item.kind === 'tree' ? (isNight ? 'tree_night' : 'tree_day')
    : item.kind === 'river' ? (isNight ? 'river_night' : 'river_day')
    : item.kind === 'lamp' ? (item.lit ? 'lamp_lit' : 'lamp_off')
    : item.kind === 'poor' ? 'poor_corner'
    : item.kind;
  const img = getTexture(`objects/${name}`);
  const base = SCENERY_BASE[item.kind];
  if (!img || !base) return false;
  const [w, h, pad] = name === 'lamp_lit' ? [24, 24, 56] : base;
  const sx = item.w / w;
  const sy = item.h / h;
  ctx.drawImage(img, item.x - pad * sx, item.y - pad * sy, item.w + pad * 2 * sx, item.h + pad * 2 * sy);
  return true;
}

/** Đồ vật tương tác: ảnh 128×128 của bộ mẫu, hình chính chiếm khoảng 2/3 khung. */
export function drawObject(ctx: CanvasRenderingContext2D, id: string, x: number, y: number, w: number, h: number): boolean {
  const img = getTexture(`objects/${id}`);
  if (!img) return false;
  const size = Math.max(w, h) * 1.45;
  ctx.drawImage(img, x + w / 2 - size / 2, y + h / 2 - size / 2, size, size);
  return true;
}

export function fillTile(ctx: CanvasRenderingContext2D, id: string, x: number, y: number, w: number, h: number): boolean {
  const img = getTexture(`tiles/${id}`);
  const pattern = img && ctx.createPattern(img, 'repeat');
  if (!pattern) return false;
  ctx.fillStyle = pattern;
  ctx.fillRect(x, y, w, h);
  return true;
}
