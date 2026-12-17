import { hasSignature, pngPixels, pngSignature } from './png-pixels';
import { canvasBlob, MiB } from './browser';

export type Mask = { x: number; y: number; width: number; height: number };
export type CleanPhoto = { blob: Blob; width: number; height: number };

export function drawMosaicTile(tile: HTMLCanvasElement, source: CanvasImageSource, mask: Mask) {
  const { x, y, width, height } = mask;
  const blockSize = Math.max(8, Math.ceil(Math.max(width, height) / 8));
  tile.width = Math.ceil(width / blockSize);
  tile.height = Math.ceil(height / blockSize);
  const context = tile.getContext('2d');
  if (!context) throw new Error('이 브라우저에서 모자이크를 그릴 수 없어요.');
  context.imageSmoothingQuality = 'high';
  context.drawImage(source, x, y, width, height, 0, 0, tile.width, tile.height);
}

export async function renderPhoto(source: Blob, masks: Mask[]): Promise<CleanPhoto> {
  const image = new Image();
  const canvas = document.createElement('canvas');
  const url = URL.createObjectURL(source);
  try {
    image.src = url;
    try {
      await image.decode();
    } catch {
      throw new Error('사진을 읽을 수 없어요. 파일 형식을 확인해 주세요.');
    }
    const width = image.naturalWidth;
    const height = image.naturalHeight;
    if (width * height > 32_000_000 || Math.max(width, height) > 16384)
      throw new Error('3,200만 화소 또는 한 변 16,384px를 넘는 사진은 줄인 뒤 선택해 주세요.');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('이 브라우저에서 사진을 편집할 수 없어요.');
    ctx.drawImage(image, 0, 0);
    const tile = document.createElement('canvas');
    ctx.imageSmoothingEnabled = false;
    for (const mask of masks) {
      drawMosaicTile(tile, canvas, mask);
      ctx.clearRect(mask.x, mask.y, mask.width, mask.height);
      ctx.drawImage(tile, mask.x, mask.y, mask.width, mask.height);
    }
    return { width, height, blob: await pngPixels(await canvasBlob(canvas, 'image/png')) };
  } finally {
    canvas.width = canvas.height = 0;
    URL.revokeObjectURL(url);
  }
}

export async function validatePhotoFile(file: File) {
  if (file.size > 32 * MiB) throw new Error('32MB 이하인 사진을 선택해 주세요.');
  const header = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const webp =
    String.fromCharCode(...header.slice(0, 4)) === 'RIFF' &&
    String.fromCharCode(...header.slice(8)) === 'WEBP';
  if (!hasSignature(header, pngSignature) && !hasSignature(header, [255, 216, 255]) && !webp)
    throw new Error('JPG, PNG 또는 WebP 파일을 선택해 주세요.');
}

export async function openPhoto(file: File) {
  await validatePhotoFile(file);
  return renderPhoto(file, []);
}
