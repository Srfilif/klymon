import { useEffect, useRef, useState } from 'react';
import type { KlymonClient, SkinModel } from '@klymon/api-client';
import { useSession } from '../../core/session';
import { drawSkin, SKIN_GRID } from './skinRender';

const cache = new Map<string, Promise<HTMLImageElement>>();

export function loadTexture(client: KlymonClient, skinId: string): Promise<HTMLImageElement> {
  let pending = cache.get(skinId);
  if (!pending) {
    pending = client.skinTexture(skinId).then(
      (blob) =>
        new Promise<HTMLImageElement>((resolve, reject) => {
          const image = new Image();
          image.onload = () => resolve(image);
          image.onerror = () => reject(new Error('Textura no válida.'));
          image.src = URL.createObjectURL(blob);
        }),
    );
    // A failed load must not poison the cache for the rest of the session.
    pending.catch(() => cache.delete(skinId));
    cache.set(skinId, pending);
  }
  return pending;
}

/** Forget a cached texture after its owner changes it (visibility flips, deletion). */
export const forgetSkinTexture = (skinId: string): void => {
  cache.delete(skinId);
};

interface SkinPreviewProps {
  /** Library skin id, fetched with the session token (so private skins work for their owner). */
  skinId?: string;
  /** Already-loaded image, e.g. the file being uploaded. */
  image?: HTMLImageElement | null;
  model: SkinModel;
  /** Canvas pixels per skin pixel. */
  scale?: number;
  /** Only the head and torso. */
  bust?: boolean;
  label: string;
}

/** Front-facing render of a skin on a canvas, sharp at any size. */
export function SkinPreview({ skinId, image, model, scale = 6, bust = false, label }: SkinPreviewProps): React.JSX.Element {
  const { client } = useSession();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [loaded, setLoaded] = useState<HTMLImageElement | null>(image ?? null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    if (image !== undefined) {
      setLoaded(image);
      return undefined;
    }
    if (!skinId) return undefined;
    let cancelled = false;
    setFailed(false);
    loadTexture(client, skinId).then(
      (texture) => !cancelled && setLoaded(texture),
      () => !cancelled && setFailed(true),
    );
    return () => {
      cancelled = true;
    };
  }, [client, skinId, image]);

  useEffect(() => {
    const context = canvas.current?.getContext('2d');
    if (context && loaded) drawSkin(context, loaded, model, scale);
  }, [loaded, model, scale]);

  const height = (bust ? 16 : SKIN_GRID.height) * scale;
  return (
    <canvas
      ref={canvas}
      className={failed ? 'skin-canvas is-failed' : 'skin-canvas'}
      width={SKIN_GRID.width * scale}
      height={SKIN_GRID.height * scale}
      style={{ width: SKIN_GRID.width * scale, height, objectFit: 'cover', objectPosition: 'top' }}
      role="img"
      aria-label={label}
    />
  );
}
