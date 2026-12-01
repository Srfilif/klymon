import { useState, type CSSProperties } from 'react';
import { BANNER_PRESETS, type BannerPreset } from '@klymon/api-client';
import { cx } from './primitives';

/** Banner presets: id (stored by the API) to label and CSS background. Rendered here so the API stays image-free. */
export const BANNERS: Record<BannerPreset, { label: string; background: string }> = {
  aurora: { label: 'Aurora', background: 'linear-gradient(120deg, #3b2bb5 0%, #7c5cff 40%, #2fc4ff 100%)' },
  cubes: { label: 'Cubos', background: 'linear-gradient(135deg, #1b1740 0%, #2a2470 100%)' },
  nebula: { label: 'Nebulosa', background: 'radial-gradient(circle at 20% 30%, #b04bff 0%, transparent 45%), radial-gradient(circle at 80% 70%, #2fc4ff 0%, transparent 45%), #15103a' },
  forest: { label: 'Bosque', background: 'linear-gradient(135deg, #0f3a2a 0%, #1e7a4f 55%, #8fe3a1 100%)' },
  ember: { label: 'Brasa', background: 'linear-gradient(135deg, #3a0f1d 0%, #c2410c 60%, #ffb84d 100%)' },
  ocean: { label: 'Océano', background: 'linear-gradient(135deg, #082a4a 0%, #0e7490 55%, #7de3ff 100%)' },
  mono: { label: 'Grafito', background: 'linear-gradient(135deg, #14122b 0%, #2b2850 100%)' },
};

export const isBannerPreset = (value: string | null): value is BannerPreset => value !== null && (BANNER_PRESETS as readonly string[]).includes(value);

const CUBE_PATTERN =
  "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='72' height='84' viewBox='0 0 72 84'%3E%3Cg fill='none' stroke='%23fff' stroke-opacity='.12'%3E%3Cpath d='M36 4l28 16v32L36 68 8 52V20z'/%3E%3Cpath d='M8 20l28 16 28-16M36 36v32'/%3E%3C/g%3E%3C/svg%3E\")";

export function BannerArt({ preset, className }: { preset: string | null; className?: string }): React.JSX.Element {
  const style: CSSProperties = { background: `${CUBE_PATTERN}, ${BANNERS[isBannerPreset(preset) ? preset : 'aurora'].background}` };
  return <div className={cx('banner-art', className)} style={style} aria-hidden="true" />;
}

/** Minecraft skin render by UUID, falling back to the initial when the image service is unreachable. */
export function SkinImage({ uuid, name, variant = 'bust', size = 96 }: { uuid: string | null; name: string; variant?: 'bust' | 'head'; size?: number }): React.JSX.Element {
  const [failed, setFailed] = useState(false);
  if (!uuid || failed) {
    return (
      <span className="avatar-fallback" style={{ width: size, height: size, fontSize: size * 0.42 }} aria-label={name}>
        {name.slice(0, 1).toUpperCase()}
      </span>
    );
  }
  const clean = uuid.replace(/-/g, '');
  return <img className="skin-image" width={size} height={size} src={`https://mc-heads.net/${variant === 'head' ? 'avatar' : 'body'}/${clean}/${size * 2}`} alt={`Skin de ${name}`} loading="lazy" onError={() => setFailed(true)} />;
}

/** Procedural cosmetic icon: an isometric cube tinted by rarity, with a slot glyph. */
const RARITY_COLORS: Record<string, [string, string, string]> = {
  common: ['#c9ccd9', '#9ea3b8', '#737897'],
  uncommon: ['#9be8b0', '#4cc476', '#2f8f52'],
  rare: ['#8fdcff', '#2fc4ff', '#1f8fc0'],
  epic: ['#c9b6ff', '#7c5cff', '#5238c9'],
  legendary: ['#ffe29a', '#ffb84d', '#e08a1e'],
};

export function CosmeticArt({ rarity, slot }: { rarity: string; slot: string }): React.JSX.Element {
  const [top, left, right] = RARITY_COLORS[rarity] ?? RARITY_COLORS.common!;
  return (
    <svg className="cosmetic-art" viewBox="-16 -16 32 32" role="img" aria-label={`${slot} ${rarity}`}>
      <polygon points="0,-13 11.3,-6.5 0,0 -11.3,-6.5" fill={top} />
      <polygon points="-11.3,-6.5 0,0 0,13 -11.3,6.5" fill={left} />
      <polygon points="0,0 11.3,-6.5 11.3,6.5 0,13" fill={right} />
      <path d="M0 -3 L1.4 -0.4 L4 0 L1.4 0.4 L0 3 L-1.4 0.4 L-4 0 L-1.4 -0.4Z" fill="#fff" fillOpacity=".85" />
    </svg>
  );
}
