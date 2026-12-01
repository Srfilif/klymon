import { useId } from 'react';

interface KlymonLogoProps {
  /** Rendered size in px (the mark is square). */
  size?: number;
  /** Drop the cube and sparkles: use below 48 px. */
  simple?: boolean;
  className?: string;
}

/** Klymon Launcher mark: rounded K over a translucent isometric cube, with two sparkles. Source: branding/icons. */
export function KlymonLogo({ size = 36, simple = false, className }: KlymonLogoProps): React.JSX.Element {
  const gradient = useId();
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      className={className}
      role="img"
      aria-label="Klymon"
      shapeRendering="geometricPrecision"
    >
      <defs>
        <linearGradient id={gradient} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#7C5CFF" />
          <stop offset="1" stopColor="#2FC4FF" />
        </linearGradient>
      </defs>
      <rect width="120" height="120" rx="34" fill={`url(#${gradient})`} />
      {simple ? null : (
        <g transform="translate(60 62) scale(4.2)">
          <polygon points="0,-13 11.3,-6.5 0,0 -11.3,-6.5" fill="#fff" fillOpacity=".22" />
          <polygon points="-11.3,-6.5 0,0 0,13 -11.3,6.5" fill="#fff" fillOpacity=".1" />
          <polygon points="0,0 11.3,-6.5 11.3,6.5 0,13" fill="#fff" fillOpacity=".04" />
        </g>
      )}
      <path
        d="M42 32V88M50 60L80 32M50 60L80 88"
        fill="none"
        stroke="#fff"
        strokeWidth={simple ? 15 : 13}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {simple ? null : (
        <>
          <path d="M94 16L96.6 23.4L104 26L96.6 28.6L94 36L91.4 28.6L84 26L91.4 23.4Z" fill="#fff" />
          <path d="M104 39.5L105.2 42.8L108.5 44L105.2 45.2L104 48.5L102.8 45.2L99.5 44L102.8 42.8Z" fill="#fff" fillOpacity=".8" />
        </>
      )}
    </svg>
  );
}
