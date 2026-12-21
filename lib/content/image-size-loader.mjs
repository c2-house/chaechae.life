import sharp from 'sharp';

export const raw = true;

// Keep only the intrinsic size in the server bundle. The WebP itself stays in public/.
export default async function imageSizeLoader(buffer) {
  const { width, height } = await sharp(buffer).metadata();
  return `export default ${JSON.stringify({ width, height })};`;
}
