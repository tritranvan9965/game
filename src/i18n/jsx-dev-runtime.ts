import { jsxDEV as baseJsxDEV } from 'react/jsx-dev-runtime';
import { localize } from './localize';

export { Fragment } from 'react/jsx-dev-runtime';
export type { JSX } from 'react/jsx-dev-runtime';

export const jsxDEV = (type: any, props: any, key: any, isStatic: boolean, source?: any, self?: any) =>
  (baseJsxDEV as any)(type, localize(type, props), key, isStatic, source, self);
