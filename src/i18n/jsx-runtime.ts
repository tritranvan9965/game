import { jsx as baseJsx, jsxs as baseJsxs } from 'react/jsx-runtime';
import { localize } from './localize';

export { Fragment } from 'react/jsx-runtime';
export type { JSX } from 'react/jsx-runtime';

export const jsx = (type: any, props: any, key?: any) => baseJsx(type, localize(type, props), key);
export const jsxs = (type: any, props: any, key?: any) => baseJsxs(type, localize(type, props), key);
