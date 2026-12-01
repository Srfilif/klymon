/** Largest accepted skin file. A 64x64 skin is normally 1-6 KB; this leaves room for metadata chunks. */
export const MAX_SKIN_BYTES = 32 * 1024;

const SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const IEND = Buffer.from([0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82]);

export interface SkinImageInfo {
  width: number;
  height: number;
}

/**
 * Cheap structural check of an uploaded skin: PNG signature, an IHDR first
 * chunk with Minecraft skin dimensions (64x64 modern, 64x32 legacy) and a
 * proper IEND trailer. The pixels are never decoded on the server.
 * Throws a plain Error with a user-facing message.
 */
export function inspectSkinPng(bytes: Buffer): SkinImageInfo {
  if (bytes.length > MAX_SKIN_BYTES) throw new Error(`The skin file is too large (max ${MAX_SKIN_BYTES / 1024} KB).`);
  if (bytes.length < 33 || !bytes.subarray(0, 8).equals(SIGNATURE)) throw new Error('The file is not a PNG image.');
  if (bytes.subarray(12, 16).toString('ascii') !== 'IHDR') throw new Error('The PNG file is corrupted.');
  if (!bytes.subarray(bytes.length - 12).equals(IEND)) throw new Error('The PNG file is truncated.');
  const width = bytes.readUInt32BE(16);
  const height = bytes.readUInt32BE(20);
  if (width !== 64 || (height !== 64 && height !== 32)) {
    throw new Error('Skins must be 64x64 (or legacy 64x32) pixels.');
  }
  return { width, height };
}
