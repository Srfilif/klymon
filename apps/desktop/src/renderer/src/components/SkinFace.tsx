import { useEffect, useRef, useState } from 'react';
import { invoke } from '../lib/api';

/** Resolves an absolute skin path into an `klymon-media://` URL. */
export function useSkinAssetUrl(path: string | null): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let cancelled = false;
    if (!path) {
      setUrl(null);
      return;
    }
    invoke('app:asset-url', { path })
      .then((value) => {
        if (!cancelled) setUrl(value);
      })
      .catch(() => {
        if (!cancelled) setUrl(null);
      });
    return () => {
      cancelled = true;
    };
  }, [path]);
  return url;
}

/** Renders the 8x8 head (with its hat overlay) from a skin texture, pixel-crisp. */
export function SkinFace({ filePath }: { filePath: string }): React.JSX.Element {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const url = useSkinAssetUrl(filePath);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !url) return;
    const context = canvas.getContext('2d');
    if (!context) return;
    const image = new Image();
    image.onload = () => {
      context.imageSmoothingEnabled = false;
      context.clearRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 8, 8, 8, 8, 0, 0, canvas.width, canvas.height);
      // Hat/head overlay; absent or transparent on skins without one.
      context.drawImage(image, 40, 8, 8, 8, 0, 0, canvas.width, canvas.height);
    };
    image.src = url;
  }, [url]);

  return <canvas ref={canvasRef} width={48} height={48} className="size-12 shrink-0 rounded border border-border/60 bg-muted" aria-hidden />;
}
