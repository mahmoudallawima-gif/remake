import type { ExportFormat, FormatId } from './types';

export const FPS = 30;

export const EXPORT_FORMATS: Record<FormatId, ExportFormat> = {
  tiktok: { id: 'tiktok', label: 'TikTok 1080×1920', width: 1080, height: 1920, fps: FPS },
  reels: { id: 'reels', label: 'Instagram Reels 1080×1920', width: 1080, height: 1920, fps: FPS },
  shorts: { id: 'shorts', label: 'YouTube Shorts 1080×1920', width: 1080, height: 1920, fps: FPS },
  youtube: { id: 'youtube', label: 'YouTube 1920×1080', width: 1920, height: 1080, fps: FPS },
};

export const compositionIdFor = (format: FormatId) => (format === 'youtube' ? 'RemakeHorizontal' : 'RemakeVertical');
