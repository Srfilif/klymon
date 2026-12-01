import type { SkinModel } from '@klymon/api-client';

type Region = [sx: number, sy: number, w: number, h: number, dx: number, dy: number];

/** Front view of a skin in a 16x32 pixel grid. `mirrorFrom` reuses the right limb for legacy 64x32 skins. */
function layout(model: SkinModel, legacy: boolean): { base: Array<Region & { flip?: boolean }>; overlay: Array<Region & { flip?: boolean }> } {
  const aw = model === 'slim' ? 3 : 4;
  const base: Array<Region & { flip?: boolean }> = [
    [8, 8, 8, 8, 4, 0], // head
    [20, 20, 8, 12, 4, 8], // body
    [44, 20, aw, 12, 4 - aw, 8], // right arm (screen left)
    legacy ? [44, 20, aw, 12, 12, 8] : [36, 52, aw, 12, 12, 8], // left arm
    [4, 20, 4, 12, 4, 20], // right leg
    legacy ? [4, 20, 4, 12, 8, 20] : [20, 52, 4, 12, 8, 20], // left leg
  ];
  if (legacy) {
    base[3] = Object.assign([44, 20, aw, 12, 12, 8] as Region, { flip: true });
    base[5] = Object.assign([4, 20, 4, 12, 8, 20] as Region, { flip: true });
  }
  const overlay: Array<Region & { flip?: boolean }> = [[40, 8, 8, 8, 4, 0]];
  if (!legacy) {
    overlay.push([20, 36, 8, 12, 4, 8], [44, 36, aw, 12, 4 - aw, 8], [52, 52, aw, 12, 12, 8], [4, 36, 4, 12, 4, 20], [4, 52, 4, 12, 8, 20]);
  }
  return { base, overlay };
}

export const SKIN_GRID = { width: 16, height: 32 } as const;

/** Draws a front-facing figure. `scale` is canvas pixels per skin pixel. */
export function drawSkin(ctx: CanvasRenderingContext2D, image: CanvasImageSource & { width: number; height: number }, model: SkinModel, scale: number): void {
  const legacy = image.height === 32;
  const { base, overlay } = layout(model, legacy);
  ctx.imageSmoothingEnabled = false;
  ctx.clearRect(0, 0, SKIN_GRID.width * scale, SKIN_GRID.height * scale);
  for (const region of [...base, ...overlay]) {
    const [sx, sy, w, h, dx, dy] = region;
    if (region.flip) {
      ctx.save();
      ctx.translate((dx + w) * scale, dy * scale);
      ctx.scale(-1, 1);
      ctx.drawImage(image, sx, sy, w, h, 0, 0, w * scale, h * scale);
      ctx.restore();
    } else {
      ctx.drawImage(image, sx, sy, w, h, dx * scale, dy * scale, w * scale, h * scale);
    }
  }
}

/** Reads a PNG file as an image plus the base64 payload the API expects. */
export async function readSkinFile(file: File): Promise<{ image: HTMLImageElement; base64: string; url: string }> {
  const buffer = await file.arrayBuffer();
  let binary = '';
  new Uint8Array(buffer).forEach((byte) => {
    binary += String.fromCharCode(byte);
  });
  const url = URL.createObjectURL(file);
  const image = new Image();
  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = () => reject(new Error('No se pudo leer la imagen.'));
    image.src = url;
  });
  return { image, base64: btoa(binary), url };
}
