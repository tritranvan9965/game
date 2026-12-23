import { Fragment } from 'react';

/**
 * Vite gói sẵn jsx-runtime thành một bản riêng, nên không import './index' ở đây
 * (sẽ có hai bản ngôn ngữ lệch nhau). Hàm dịch được lấy qua globalThis.
 */
type Translate = (text: string) => string;

const TEXT_PROPS = ['title', 'aria-label', 'placeholder', 'alt'];

/** Dịch chữ của phần tử DOM ngay trước khi React nhận props. */
export function localize(type: unknown, props: any): any {
  const tr = (globalThis as { __tr?: Translate }).__tr;
  if (!tr || !props || (typeof type !== 'string' && type !== Fragment)) return props;
  const out = { ...props };
  for (const name of TEXT_PROPS) {
    if (typeof out[name] === 'string') out[name] = tr(out[name]);
  }
  const { children } = out;
  if (typeof children === 'string') out.children = tr(children);
  else if (Array.isArray(children)) {
    out.children = children.map((c) => (typeof c === 'string' ? tr(c) : c));
  }
  return out;
}
