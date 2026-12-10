import React from 'react';
import type { IconName } from '../../shared/types';

/** Original line-icon set (24×24 grid, stroke based) so we ship no third-party artwork. */
const PATHS: Record<IconName, React.ReactNode> = {
  lightbulb: (
    <>
      <path d="M9 18h6M10 21h4" />
      <path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2V16h5v-.1c0-.8.4-1.5 1-2A6 6 0 0 0 12 3z" />
    </>
  ),
  book: (
    <>
      <path d="M3 5.5C5.5 4 8.5 4 12 6c3.5-2 6.5-2 9-.5V19c-2.5-1.5-5.5-1.5-9 .5-3.5-2-6.5-2-9-.5z" />
      <path d="M12 6v13.5" />
    </>
  ),
  target: (
    <>
      <circle cx="12" cy="12" r="8.5" />
      <circle cx="12" cy="12" r="5" />
      <circle cx="12" cy="12" r="1.5" />
      <path d="M12 12 20 4M17 4h3v3" />
    </>
  ),
  chart: (
    <>
      <path d="M4 20h16" />
      <path d="M6 20v-5M11 20v-8M16 20v-11" />
      <path d="m5 11 5-4 4 3 6-6M17 4h3v3" />
    </>
  ),
  check: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m7.5 12.5 3 3 6-6.5" />
    </>
  ),
  cross: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="m9 9 6 6M15 9l-6 6" />
    </>
  ),
  warning: (
    <>
      <path d="M12 3.5 2.8 19.5h18.4z" />
      <path d="M12 10v4.5M12 17.2v.3" />
    </>
  ),
  question: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M9.5 9.5a2.5 2.5 0 1 1 3.6 2.2c-.7.4-1.1 1-1.1 1.8v.5M12 17v.3" />
    </>
  ),
  star: <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />,
  clock: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3.5 2" />
    </>
  ),
  globe: (
    <>
      <circle cx="12" cy="12" r="9" />
      <path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9S9.5 5.6 12 3z" />
    </>
  ),
  chat: (
    <>
      <path d="M4 5h16v10H9l-5 4z" />
      <path d="M8 9h8M8 12h5" />
    </>
  ),
  brain: (
    <>
      <path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 6 1V5a2 2 0 0 0-3-1z" />
      <path d="M15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-6 1" />
    </>
  ),
  rocket: (
    <>
      <path d="M14 4c3-1 5-1 6 0 1 1 1 3 0 6l-6 6-6-6z" />
      <path d="M8 10 5 11l-2 3 4 1M14 16l-1 3-3 2-1-4" />
      <circle cx="15.5" cy="8.5" r="1.5" />
    </>
  ),
  heart: <path d="M12 20s-7.5-4.4-8.6-9.6A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8.6 3.4C19.5 15.6 12 20 12 20z" />,
  pencil: (
    <>
      <path d="m4 20 1-4L16 5l3 3L8 19z" />
      <path d="m14 7 3 3" />
    </>
  ),
  mic: (
    <>
      <rect x="9" y="3" width="6" height="11" rx="3" />
      <path d="M5.5 11a6.5 6.5 0 0 0 13 0M12 17.5V21M8.5 21h7" />
    </>
  ),
  trophy: (
    <>
      <path d="M7 4h10v5a5 5 0 0 1-10 0z" />
      <path d="M7 6H4v1a3 3 0 0 0 3 3M17 6h3v1a3 3 0 0 1-3 3M12 14v3M8 21h8l-1-4H9z" />
    </>
  ),
};

export const Icon: React.FC<{ name: IconName; size: number; color: string; strokeWidth?: number; progress?: number }> = ({
  name,
  size,
  color,
  strokeWidth = 1.6,
  progress = 1,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke={color}
    strokeWidth={strokeWidth}
    strokeLinecap="round"
    strokeLinejoin="round"
    // "Draw-on" effect: stroke dash animation driven by progress.
    style={{ strokeDasharray: 120, strokeDashoffset: 120 * (1 - progress) }}
  >
    {PATHS[name] ?? PATHS.lightbulb}
  </svg>
);
