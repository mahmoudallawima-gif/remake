import type { AnimationSettings, Brand, CaptionSettings } from './types';

export interface Template {
  id: string;
  name: string;
  nameAr: string;
  description: string;
  brand: Omit<Brand, 'templateId'>;
  captionSettings: Partial<CaptionSettings>;
  animation: Partial<AnimationSettings>;
}

/**
 * Dedicated template for the "Allawi English" page.
 * Palette and type are taken from the Allawi brand board: deep navy, warm gold,
 * ivory; a classical serif for the wordmark and a clean sans for reading.
 */
export const ALLAWI_ENGLISH: Template = {
  id: 'allawi-english',
  name: 'Allawi English',
  nameAr: 'علاوي إنجلش',
  description: 'Navy & gold academic look for the Allawi English page. Learn • Grow • Succeed.',
  brand: {
    name: 'ALLAWI',
    handle: '@allawi.english',
    tagline: 'LEARN • GROW • SUCCEED',
    logoUrl: '',
    colors: {
      background: '#0E1A33',
      backgroundAlt: '#16264A',
      primary: '#1F3566',
      accent: '#C9A45C',
      text: '#F7F3EA',
      mutedText: '#AFB8CC',
      highlight: '#C9A45C',
      keyword: '#F2CF7E',
    },
    fonts: { display: 'Cinzel', latin: 'Montserrat', arabic: 'Tajawal' },
    watermark: { enabled: true, position: 'top-right', opacity: 0.85 },
  },
  captionSettings: { animation: 'karaoke', position: 'lower-third' },
  animation: { intensity: 0.65 },
};

export const TEMPLATES: Template[] = [
  ALLAWI_ENGLISH,
  {
    id: 'modern-edu',
    name: 'Modern Edu',
    nameAr: 'تعليمي عصري',
    description: 'Vibrant violet & teal, energetic captions for fast explainers.',
    brand: {
      name: 'Edu Studio',
      handle: '@edu.studio',
      tagline: 'Learn something new every day',
      logoUrl: '',
      colors: {
        background: '#120F2B',
        backgroundAlt: '#221B4F',
        primary: '#6C4CF5',
        accent: '#22D3B6',
        text: '#FFFFFF',
        mutedText: '#B9B4DA',
        highlight: '#6C4CF5',
        keyword: '#22D3B6',
      },
      fonts: { display: 'Poppins', latin: 'Poppins', arabic: 'Cairo' },
      watermark: { enabled: true, position: 'top-left', opacity: 0.8 },
    },
    captionSettings: { animation: 'pop' },
    animation: { intensity: 0.85 },
  },
  {
    id: 'clean-light',
    name: 'Clean Light',
    nameAr: 'فاتح أنيق',
    description: 'Bright, minimal classroom whiteboard style.',
    brand: {
      name: 'Classroom',
      handle: '@classroom',
      tagline: 'Simple. Clear. Useful.',
      logoUrl: '',
      colors: {
        background: '#F5F7FB',
        backgroundAlt: '#E4EAF6',
        primary: '#2457F5',
        accent: '#FF7A45',
        text: '#111827',
        mutedText: '#4B5563',
        highlight: '#2457F5',
        keyword: '#FF7A45',
      },
      fonts: { display: 'Montserrat', latin: 'Inter', arabic: 'IBM Plex Sans Arabic' },
      watermark: { enabled: true, position: 'bottom-right', opacity: 0.7 },
    },
    captionSettings: { animation: 'highlight-box' },
    animation: { intensity: 0.5 },
  },
  {
    id: 'neon-tech',
    name: 'Neon Tech',
    nameAr: 'نيون تقني',
    description: 'Dark background with neon accents for tech & tips content.',
    brand: {
      name: 'Tech Tips',
      handle: '@tech.tips',
      tagline: 'Level up fast',
      logoUrl: '',
      colors: {
        background: '#05060A',
        backgroundAlt: '#111827',
        primary: '#00E5FF',
        accent: '#FF2E88',
        text: '#F9FAFB',
        mutedText: '#9CA3AF',
        highlight: '#FF2E88',
        keyword: '#00E5FF',
      },
      fonts: { display: 'Poppins', latin: 'Inter', arabic: 'Almarai' },
      watermark: { enabled: true, position: 'top-right', opacity: 0.8 },
    },
    captionSettings: { animation: 'bounce' },
    animation: { intensity: 1 },
  },
];

export const FONT_CHOICES = {
  display: ['Cinzel', 'Playfair Display', 'Montserrat', 'Poppins', 'Inter'],
  latin: ['Montserrat', 'Poppins', 'Inter'],
  arabic: ['Tajawal', 'Cairo', 'Almarai', 'IBM Plex Sans Arabic'],
} as const;

export const DEFAULT_CAPTION_SETTINGS: CaptionSettings = {
  enabled: true,
  animation: 'karaoke',
  position: 'lower-third',
  wordsPerPage: 4,
  fontSize: 64,
  uppercaseLatin: false,
  showTranslation: false,
  language: 'en',
};

export const DEFAULT_ANIMATION: AnimationSettings = {
  intensity: 0.7,
  zoomStrength: 0.12,
  transitionFrames: 12,
  sfxEnabled: true,
  sfxVolume: 0.35,
  progressBar: true,
  backgroundMotion: true,
  removeSilences: true,
  minSilenceMs: 450,
  silencePaddingMs: 120,
  hookDurationMs: 3000,
  ctaDurationMs: 3500,
};

export const brandFromTemplate = (t: Template): Brand => ({ templateId: t.id, ...structuredClone(t.brand) });

export const applyTemplate = (
  t: Template,
  current: { captionSettings: CaptionSettings; animation: AnimationSettings },
) => ({
  brand: brandFromTemplate(t),
  captionSettings: { ...current.captionSettings, ...t.captionSettings },
  animation: { ...current.animation, ...t.animation },
});
