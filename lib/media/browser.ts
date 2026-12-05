import { Zip, ZipPassThrough } from 'fflate';

export const MiB = 1024 * 1024;

export function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < MiB) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / MiB).toFixed(1)} MB`;
}

export function fileStem(name: string) {
  const stem = name
    .replace(/\.[^.]+$/, '')
    .replace(/[<>:"/\\|?*]/g, '_')
    .trim();
  return Array.from(stem).slice(0, 100).join('') || 'media';
}

export function canvasBlob(canvas: HTMLCanvasElement, type: string, quality?: number) {
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob?.type === type) resolve(blob);
        else reject(new Error('이 브라우저에서 선택한 형식으로 저장할 수 없어요.'));
      },
      type,
      quality,
    );
  });
}

export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  // Give the browser time to start reading the object URL.
  window.setTimeout(() => URL.revokeObjectURL(url), 30_000);
}

export async function createZip(entries: { name: string; blob: Blob }[], signal?: AbortSignal) {
  const total = entries.reduce((size, entry) => size + entry.blob.size, 0);
  if (total > 128 * MiB) throw new Error('ZIP으로 묶을 파일이 128 MB를 넘어요.');

  const parts: BlobPart[] = [];
  const archive = new Zip((error, data) => {
    if (error) throw error;
    parts.push(data);
  });

  for (const { name, blob } of entries) {
    signal?.throwIfAborted();
    const data = new Uint8Array(await blob.arrayBuffer());
    signal?.throwIfAborted();
    const entry = new ZipPassThrough(name);
    archive.add(entry);
    entry.push(data, true);
  }

  archive.end();
  return new Blob(parts, { type: 'application/zip' });
}
