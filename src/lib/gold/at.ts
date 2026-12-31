import type { CSSProperties } from 'react';

/** A thing's place in the order a page comes in (see .gold-in and .row-in). */
export const at = (i: number) => ({ '--i': i }) as CSSProperties;
