import { loadFont as almarai } from '@remotion/google-fonts/Almarai';
import { loadFont as cairo } from '@remotion/google-fonts/Cairo';
import { loadFont as cinzel } from '@remotion/google-fonts/Cinzel';
import { loadFont as ibmArabic } from '@remotion/google-fonts/IBMPlexSansArabic';
import { loadFont as inter } from '@remotion/google-fonts/Inter';
import { loadFont as montserrat } from '@remotion/google-fonts/Montserrat';
import { loadFont as playfair } from '@remotion/google-fonts/PlayfairDisplay';
import { loadFont as poppins } from '@remotion/google-fonts/Poppins';
import { loadFont as tajawal } from '@remotion/google-fonts/Tajawal';

type Loader = (style?: string, options?: Record<string, unknown>) => { fontFamily: string };

const LOADERS: Record<string, { load: Loader; weights: string[]; subsets: string[] }> = {
  Cinzel: { load: cinzel as Loader, weights: ['600', '700', '800'], subsets: ['latin'] },
  'Playfair Display': { load: playfair as Loader, weights: ['600', '700', '800'], subsets: ['latin'] },
  Montserrat: { load: montserrat as Loader, weights: ['500', '700', '800', '900'], subsets: ['latin'] },
  Poppins: { load: poppins as Loader, weights: ['500', '700', '800', '900'], subsets: ['latin'] },
  Inter: { load: inter as Loader, weights: ['500', '700', '800', '900'], subsets: ['latin'] },
  Tajawal: { load: tajawal as Loader, weights: ['500', '700', '800', '900'], subsets: ['arabic', 'latin'] },
  Cairo: { load: cairo as Loader, weights: ['500', '700', '800', '900'], subsets: ['arabic', 'latin'] },
  Almarai: { load: almarai as Loader, weights: ['400', '700', '800'], subsets: ['arabic'] },
  'IBM Plex Sans Arabic': { load: ibmArabic as Loader, weights: ['500', '600', '700'], subsets: ['arabic', 'latin'] },
};

const loaded = new Map<string, string>();

/** Load a Google font by display name (idempotent) and return its CSS family. */
export const loadFontFamily = (name: string): string => {
  const cached = loaded.get(name);
  if (cached) return cached;
  const entry = LOADERS[name];
  if (!entry) return name;
  const { fontFamily } = entry.load('normal', { weights: entry.weights, subsets: entry.subsets, ignoreTooManyRequestsWarning: true });
  loaded.set(name, fontFamily);
  return fontFamily;
};

export const fontStack = (latin: string, arabic: string) =>
  `${loadFontFamily(latin)}, ${loadFontFamily(arabic)}, system-ui, sans-serif`;
