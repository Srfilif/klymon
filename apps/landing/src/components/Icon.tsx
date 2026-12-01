/** Minimal stroke icons (24×24, currentColor). Decorative: always aria-hidden at the call site. */
const PATHS: Record<string, string> = {
  bolt: 'M13 2 4 14h6l-1 8 9-12h-6l1-8z',
  layers: 'M12 2 2 8l10 6 10-6-10-6zM2 13l10 6 10-6',
  puzzle: 'M10 3h4v3h3v4h-3v2a2 2 0 1 0 2 2h3v4h-4v2a2 2 0 1 1-4 0v-2H7v-2H5a2 2 0 1 1 0-4h2V8h3V3z',
  shield: 'M12 2l8 3v6c0 5-3.5 8.5-8 11-4.5-2.5-8-6-8-11V5l8-3zm-1.2 13.6l6-6-1.4-1.4-4.6 4.6-2-2L7.4 12l3.4 3.6z',
  wrench: 'M21 6.5a5 5 0 0 1-6.8 6.8L7 20.5a2.1 2.1 0 0 1-3-3l7.2-7.2A5 5 0 0 1 17.5 3l-2.6 2.6 2.5 2.5L20 5.5c.6.3 1 .6 1 1z',
  code: 'M8 6L2 12l6 6 1.5-1.5L5 12l4.5-4.5L8 6zm8 0l-1.5 1.5L19 12l-4.5 4.5L16 18l6-6-6-6z',
  download: 'M12 2v12m0 0l-5-5m5 5l5-5M4 20h16',
  check: 'M4 12.5l5 5L20 6.5',
  cross: 'M6 6l12 12M18 6L6 18',
  play: 'M7 4l13 8-13 8V4z',
  music: 'M9 18V5l10-2v13M9 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0zm10-2a3 3 0 1 1-6 0 3 3 0 1 1 6 0z',
  trophy: 'M7 4h10v5a5 5 0 0 1-10 0V4zm-3 1H2v2a4 4 0 0 0 4 4M18 5h2v2a4 4 0 0 1-4 4M12 14v4m-4 3h8m-8 0l1-3h6l1 3',
  github: 'M12 2a10 10 0 0 0-3.2 19.5c.5.1.7-.2.7-.5v-1.7c-2.8.6-3.4-1.2-3.4-1.2-.5-1.2-1.1-1.5-1.1-1.5-.9-.6.1-.6.1-.6 1 .1 1.5 1 1.5 1 .9 1.6 2.4 1.1 3 .9.1-.7.4-1.1.6-1.4-2.2-.3-4.6-1.1-4.6-5 0-1.1.4-2 1-2.7-.1-.2-.4-1.3.1-2.6 0 0 .8-.3 2.7 1a9.4 9.4 0 0 1 5 0c1.9-1.3 2.7-1 2.7-1 .5 1.3.2 2.4.1 2.6.6.7 1 1.6 1 2.7 0 3.9-2.4 4.7-4.6 5 .4.3.7.9.7 1.9v2.8c0 .3.2.6.7.5A10 10 0 0 0 12 2z',
};

export function Icon({ name, className }: { name: keyof typeof PATHS | string; className?: string }): React.JSX.Element {
  const d = PATHS[name] ?? PATHS.bolt;
  const filled = name === 'github' || name === 'play';
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      width="1em"
      height="1em"
      aria-hidden="true"
      fill={filled ? 'currentColor' : 'none'}
      stroke={filled ? 'none' : 'currentColor'}
      strokeWidth={filled ? 0 : 2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={d} />
    </svg>
  );
}
