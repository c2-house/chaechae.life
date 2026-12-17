import { canvasBlob, fileStem } from './browser';

export const imageFormats = {
  jpg: 'image/jpeg',
  webp: 'image/webp',
} as const;

export type ImageFormat = keyof typeof imageFormats;

type Dimensions = { width: number; height: number };

export type ResizedImage = {
  file: File;
  name: string;
  blob: Blob;
  original: Dimensions;
  output: Dimensions;
  targetBytes?: number;
};

const minimumQuality = 0.15;
const maximumQuality = 0.9;

function dimensionsAtScale({ width, height }: Dimensions, scale: number) {
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

export async function encodeAtTarget(
  canvas: HTMLCanvasElement,
  type: string,
  targetBytes?: number,
  signal?: AbortSignal,
) {
  signal?.throwIfAborted();
  const high = await canvasBlob(canvas, type, maximumQuality);
  if (targetBytes === undefined || high.size <= targetBytes) return high;

  signal?.throwIfAborted();
  let best = await canvasBlob(canvas, type, minimumQuality);
  if (best.size > targetBytes) return best;

  let lowQuality = minimumQuality;
  let highQuality = maximumQuality;
  for (let step = 0; step < 6; step += 1) {
    signal?.throwIfAborted();
    const quality = (lowQuality + highQuality) / 2;
    const candidate = await canvasBlob(canvas, type, quality);
    if (candidate.size <= targetBytes) {
      lowQuality = quality;
      best = candidate;
    } else {
      highQuality = quality;
    }
  }

  return best;
}

export async function resizeImage(
  file: File,
  { maxEdge, format, targetBytes }: { maxEdge: number; format: ImageFormat; targetBytes?: number },
): Promise<ResizedImage> {
  const url = URL.createObjectURL(file);
  const image = new Image();
  const canvas = document.createElement('canvas');

  try {
    image.src = url;
    try {
      await image.decode();
    } catch {
      throw new Error('이 이미지를 읽을 수 없어요. 다른 이미지 파일을 선택해 주세요.');
    }

    const original = { width: image.naturalWidth, height: image.naturalHeight };
    const longestEdge = Math.max(original.width, original.height);
    let output = dimensionsAtScale(original, Math.min(1, maxEdge / longestEdge));
    const context = canvas.getContext('2d', { alpha: format !== 'jpg' });
    if (!context) throw new Error('이미지를 그릴 수 없어요.');

    while (true) {
      canvas.width = output.width;
      canvas.height = output.height;
      context.imageSmoothingQuality = 'high';
      if (format === 'jpg') {
        context.fillStyle = '#fff';
        context.fillRect(0, 0, output.width, output.height);
      }
      context.drawImage(image, 0, 0, output.width, output.height);
      const blob = await encodeAtTarget(canvas, imageFormats[format], targetBytes);

      if (
        targetBytes === undefined ||
        blob.size <= targetBytes ||
        Math.max(output.width, output.height) <= 16
      ) {
        return {
          file,
          name: `${fileStem(file.name)}.${format}`,
          blob,
          original,
          output,
          targetBytes,
        };
      }

      const scale = Math.max(0.25, Math.min(0.85, Math.sqrt(targetBytes / blob.size)));
      output = dimensionsAtScale(output, scale);
    }
  } finally {
    canvas.width = canvas.height = 0;
    URL.revokeObjectURL(url);
  }
}
