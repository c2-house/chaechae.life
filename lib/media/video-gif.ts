import { canvasBlob } from './browser';
import { planFrames, seekVideo, withLocalVideo } from './video-frames';
import type { GifFrame } from './gif.worker';

export type MaskPercent = { x: number; y: number; width: number; height: number };
export type GifOptions = {
  width: number;
  start: number;
  end: number;
  fps: number;
  repeat: boolean;
  mask?: MaskPercent;
};
export type VideoInfo = { width: number; height: number; duration: number };

export function planGif(info: VideoInfo, options: GifOptions) {
  const { start, end, fps, width, mask } = options;
  if (!Number.isInteger(width) || width < 64 || width > 1280)
    throw new Error('출력 폭은 64~1,280px 사이의 정수로 입력하세요.');
  const height = Math.max(1, Math.round((info.height * width) / info.width));
  const times = planFrames(start, end, fps, info.duration);
  if (height > 2160 || width * height * times.length > 48_000_000)
    throw new Error(
      '출력 높이 2,160px, 전체 프레임 합계 4,800만 화소까지 지원해요. 폭이나 구간을 줄여 주세요.',
    );
  if (
    mask &&
    (Object.values(mask).some((x) => !Number.isFinite(x)) ||
      mask.x < 0 ||
      mask.y < 0 ||
      mask.width <= 0 ||
      mask.height <= 0 ||
      mask.x + mask.width > 100 ||
      mask.y + mask.height > 100)
  )
    throw new Error('가림 영역이 영상 안에 들어오도록 위치와 크기를 조정하세요.');
  return { height, times };
}

function encodeFrame(worker: Worker, data: GifFrame, signal: AbortSignal) {
  return new Promise<Blob | undefined>((resolve, reject) => {
    signal.throwIfAborted();
    const abort = () => reject(signal.reason);
    signal.addEventListener('abort', abort, { once: true });
    worker.onmessage = (event) => {
      signal.removeEventListener('abort', abort);
      if (event.data.error) reject(new Error(event.data.error));
      else resolve(event.data.gif);
    };
    worker.onerror = () => {
      signal.removeEventListener('abort', abort);
      reject(new Error('GIF 변환기를 불러오지 못했어요. 다시 시도해 주세요.'));
    };
    worker.postMessage(data, [data.pixels.buffer]);
  });
}

export async function makeGif(
  file: File,
  options: GifOptions,
  signal: AbortSignal,
  progress: (number: number) => void,
) {
  return withLocalVideo(file, signal, async (video) => {
    const { width, repeat, fps, mask } = options;
    const { times, height } = planGif(
      { width: video.videoWidth, height: video.videoHeight, duration: video.duration },
      options,
    );
    const box = mask && {
      left: Math.floor((mask.x * width) / 100),
      top: Math.floor((mask.y * height) / 100),
      right: Math.ceil(((mask.x + mask.width) * width) / 100),
      bottom: Math.ceil(((mask.y + mask.height) * height) / 100),
    };
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error('영상 화면을 그릴 수 없어요.');
    const worker = new Worker(new URL('./gif.worker.ts', import.meta.url));
    let poster: Blob | undefined;
    let gif: Blob | undefined;
    try {
      for (const [i, time] of times.entries()) {
        // At an exact frame boundary Chromium can truncate the seek to the preceding frame.
        const sample = time + Math.min(0.0001, (options.end - time) / 2);
        await seekVideo(video, sample, signal);
        context.drawImage(video, 0, 0, width, height);
        if (box) context.fillRect(box.left, box.top, box.right - box.left, box.bottom - box.top);
        if (!i) poster = await canvasBlob(canvas, 'image/png');
        const pixels = context.getImageData(0, 0, width, height).data;
        // GIF uses centiseconds. Round frame boundaries to avoid cumulative drift.
        const until = Math.min((i + 1) / fps, options.end - options.start);
        const delay = Math.max(2, Math.round(until * 100) - Math.round((i * 100) / fps)) * 10;
        gif = await encodeFrame(
          worker,
          { width, height, repeat, pixels, mask: box, delay, last: i === times.length - 1 },
          signal,
        );
        progress(i + 1);
      }
      if (!poster || !gif) throw new Error('저장할 장면을 찾지 못했어요.');
      return { poster, gif };
    } finally {
      worker.terminate();
      canvas.width = canvas.height = 0;
    }
  });
}
