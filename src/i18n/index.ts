/**
 * Ngôn ngữ hiển thị. Chữ trong mã nguồn giữ nguyên tiếng Việt; khi chọn tiếng Anh,
 * `tr()` tra bản dịch trong en.json ngay lúc vẽ (JSX qua jsx-runtime.ts, canvas qua fillText).
 * Thêm chữ tiếng Việt mới thì thêm một dòng "tiếng Việt": "English" vào en.json.
 * Mẫu có biến dùng {0}, {1}: "Đã lưu vào Ô {0}.": "Saved to Slot {0}."
 */
import dict from './en.json';

export type Lang = 'vi' | 'en';

const EN = dict as Record<string, string>;
let lang: Lang = 'vi';

export const getLang = () => lang;
export const setLang = (next: Lang) => {
  lang = next;
};

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const patterns = Object.entries(EN)
  .filter(([vi]) => /\{\d\}/.test(vi) && vi.replace(/\{\d\}/g, '').trim().length >= 3)
  .sort((a, b) => b[0].replace(/\{\d\}/g, '').length - a[0].replace(/\{\d\}/g, '').length)
  .map(([vi, en]) => ({
    re: new RegExp('^' + vi.split(/\{\d\}/).map(escapeRe).join('(.*?)') + '$'),
    order: [...vi.matchAll(/\{(\d)\}/g)].map((m) => Number(m[1])),
    en,
  }));

const upper = new Map(Object.entries(EN).map(([vi, en]) => [vi.toLocaleUpperCase('vi'), en.toUpperCase()]));
const cache = new Map<string, string>();

function lookup(key: string): string {
  const exact = EN[key] ?? upper.get(key);
  if (exact !== undefined) return exact;

  for (const p of patterns) {
    const m = p.re.exec(key);
    if (!m) continue;
    const values: string[] = [];
    p.order.forEach((slot, i) => (values[slot] = tr(m[i + 1])));
    return p.en.replace(/\{(\d)\}/g, (_, n) => values[Number(n)] ?? '');
  }

  // Chuỗi ghép: "✓ X", "X (Y)", "X — Y", "X · Y", "X: Y"
  const mark = /^([✓⚠️*•→←\s]+)(.+)$/u.exec(key);
  if (mark) return mark[1] + lookup(mark[2]);
  const paren = /^(.+) \(([^()]+)\)$/.exec(key);
  if (paren) return `${tr(paren[1])} (${tr(paren[2])})`;
  for (const sep of [' → ', ' — ', ' · ', ': ']) {
    if (key.includes(sep)) return key.split(sep).map(tr).join(sep);
  }
  return key;
}

export function tr(text: string): string {
  if (lang !== 'en' || !text) return text;
  let out = cache.get(text);
  if (out === undefined) {
    const key = text.replace(/\s+/g, ' ').trim();
    out = key ? (/^\s*/.exec(text)![0] && ' ') + lookup(key) + (/\s$/.test(text) ? ' ' : '') : text;
    if (cache.size > 4000) cache.clear();
    cache.set(text, out);
  }
  return out;
}

(globalThis as { __tr?: typeof tr }).__tr = tr;

if (typeof CanvasRenderingContext2D !== 'undefined') {
  const proto = CanvasRenderingContext2D.prototype;
  const { fillText, strokeText, measureText } = proto;
  proto.fillText = function (text, ...rest) {
    return fillText.call(this, tr(String(text)), ...rest);
  };
  proto.strokeText = function (text, ...rest) {
    return strokeText.call(this, tr(String(text)), ...rest);
  };
  proto.measureText = function (text) {
    return measureText.call(this, tr(String(text)));
  };
}
