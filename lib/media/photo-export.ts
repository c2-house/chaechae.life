import { canvasBlob } from './browser';
import { validatePhotoFile, type CleanPhoto, type Mask } from './photo-privacy';
import {
  cropLayout,
  mergeLayout,
  outputError,
  placeMask,
  type Rectangle,
  type Size,
} from './photo-layout';
import { encodeAtTarget } from './resize-image';

export type SourcePhoto = CleanPhoto & { file: File };
export type MergePhoto = SourcePhoto & { id: number; masks: Mask[] };
export type OutputSettings = { format: 'jpg' | 'png'; limit: string };

function createSurface({ width, height }: Size) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('사진을 그릴 수 없어요. 크기를 줄여 보세요.');
  ctx.imageSmoothingQuality = 'high';
  return ctx;
}

async function decode(file: File) {
  try {
    return await createImageBitmap(file, { imageOrientation: 'from-image' });
  } catch {
    throw new Error('사진을 읽을 수 없어요. 다른 파일을 선택해 주세요.');
  }
}

export async function openSource(file: File, signal: AbortSignal): Promise<SourcePhoto> {
  await validatePhotoFile(file);
  signal.throwIfAborted();
  const bitmap = await decode(file);
  try {
    signal.throwIfAborted();
    const { width, height } = bitmap;
    if (Math.max(width, height) > 16384 || width * height > 32_000_000)
      throw new Error('한 변 16,384px, 3,200만 화소 이하로 줄여 주세요.');

    // Freeze the same oriented frame for the editor without holding a full decoded photo per file.
    const scale = Math.min(1, 1200 / Math.max(width, height));
    const context = createSurface({
      width: Math.max(1, Math.round(width * scale)),
      height: Math.max(1, Math.round(height * scale)),
    });
    const { canvas } = context;
    try {
      context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
      return { width, height, file, blob: await canvasBlob(canvas, 'image/png') };
    } finally {
      canvas.width = canvas.height = 0;
    }
  } finally {
    bitmap.close();
  }
}

async function exportPhoto(
  size: Size,
  output: OutputSettings,
  signal: AbortSignal,
  paint: (ctx: CanvasRenderingContext2D) => Promise<void>,
): Promise<CleanPhoto> {
  const error = outputError(size);
  if (error) throw new Error(error);
  const ctx = createSurface(size);
  const { canvas } = ctx;
  let blob: Blob;
  try {
    await paint(ctx);
    signal.throwIfAborted();
    blob =
      output.format === 'png'
        ? await canvasBlob(canvas, 'image/png')
        : await encodeAtTarget(
            canvas,
            'image/jpeg',
            output.limit ? Number(output.limit) * 1024 : undefined,
            signal,
          );
  } finally {
    canvas.width = canvas.height = 0;
  }
  signal.throwIfAborted();
  const result = await createImageBitmap(blob);
  try {
    if (result.width !== size.width || result.height !== size.height)
      throw new Error('저장본의 픽셀 크기가 달라졌어요. 사진 크기를 확인해 주세요.');
    return { width: result.width, height: result.height, blob };
  } finally {
    result.close();
  }
}

function drawNumber(ctx: CanvasRenderingContext2D, placement: Rectangle, index: number) {
  const size = Math.min(48, Math.floor(Math.min(placement.width, placement.height) / 6));
  const { x, y } = placement;
  ctx.fillStyle = '#11112c';
  ctx.fillRect(x, y, size, size);
  ctx.font = `bold ${Math.floor(size * 0.6)}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff';
  ctx.fillText(String(index + 1), x + size / 2, y + size / 2, size);
}

export function mergePhotos(
  photos: MergePhoto[],
  layout: ReturnType<typeof mergeLayout>,
  output: OutputSettings & { background: string; numbered: boolean },
  signal: AbortSignal,
  report: (message: string) => void,
) {
  return exportPhoto(layout, output, signal, async (ctx) => {
    ctx.fillStyle = output.background;
    ctx.fillRect(0, 0, layout.width, layout.height);
    for (const [index, photo] of photos.entries()) {
      signal.throwIfAborted();
      report(`사진을 합치고 있어요. ${index + 1} / ${photos.length}장`);
      const placement = layout.placements[index];
      const bitmap = await decode(photo.file);
      try {
        signal.throwIfAborted();
        ctx.drawImage(bitmap, placement.x, placement.y, placement.width, placement.height);
      } finally {
        bitmap.close();
      }
      ctx.fillStyle = '#000';
      for (const mask of photo.masks) {
        const rect = placeMask(mask, photo, placement);
        ctx.fillRect(rect.x, rect.y, rect.width, rect.height);
      }
      if (output.numbered) drawNumber(ctx, placement, index);
    }
    report('저장할 파일을 만들고 있어요.');
  });
}

export function cropPhoto(
  photo: SourcePhoto,
  target: Size,
  layout: ReturnType<typeof cropLayout>,
  output: OutputSettings,
  signal: AbortSignal,
) {
  return exportPhoto(target, output, signal, async (ctx) => {
    const bitmap = await decode(photo.file);
    try {
      signal.throwIfAborted();
      const { width, height, crop, turns, scale } = layout;
      if (output.format === 'jpg') {
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, target.width, target.height);
      }
      ctx.scale(scale, scale);
      ctx.translate(width / 2 - crop.x, height / 2 - crop.y);
      ctx.rotate((turns * Math.PI) / 2);
      ctx.drawImage(bitmap, -photo.width / 2, -photo.height / 2);
    } finally {
      bitmap.close();
    }
  });
}
