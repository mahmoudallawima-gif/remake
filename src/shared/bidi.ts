import { isArabic } from './timeline';

/**
 * Group items into bidi runs. In an RTL line, consecutive Latin words must stay
 * together in LTR order (e.g. "لا تقل I am agree"), otherwise per-word flex
 * layout would reverse them.
 */
export const bidiRuns = <T>(items: T[], textOf: (t: T) => string, rtl: boolean): { ltr: boolean; items: { item: T; index: number }[] }[] => {
  const runs: { ltr: boolean; items: { item: T; index: number }[] }[] = [];
  items.forEach((item, index) => {
    const text = textOf(item);
    const latin = rtl && !isArabic(text) && /\p{L}/u.test(text);
    const last = runs[runs.length - 1];
    if (latin && last?.ltr) last.items.push({ item, index });
    else runs.push({ ltr: latin, items: [{ item, index }] });
  });
  return runs;
};
