import { canvasBlob, fileStem, MiB } from './browser';

const maxFrames = 120;
const maxPixels = 16_000_000;
const maxPendingPngBytes = 32 * MiB;

function waitForVideo(video: HTMLVideoElement, event: string, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    signal.throwIfAborted();

    function cleanup() {
      window.clearTimeout(timeout);
      video.removeEventListener(event, onReady);
      video.removeEventListener('error', onError);
      signal.removeEventListener('abort', onAbort);
    }

    function onReady() {
      cleanup();
      resolve();
    }

    function onError() {
      cleanup();
      reject(
        new Error('영상을 읽을 수 없어요. 브라우저에서 재생되는 MP4 또는 WebM을 선택해 주세요.'),
      );
    }

    function onAbort() {
      cleanup();
      reject(signal.reason);
    }

    const timeout = window.setTimeout(() => {
      cleanup();
      reject(
        new Error(
          '영상을 읽는 데 시간이 오래 걸려요. 다른 파일이나 짧은 구간으로 다시 시도해 주세요.',
        ),
      );
    }, 15_000);
    video.addEventListener(event, onReady, { once: true });
    video.addEventListener('error', onError, { once: true });
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

export function planFrames(start: number, end: number, fps: number, duration: number) {
  if (
    !Number.isFinite(start) ||
    !Number.isFinite(end) ||
    start < 0 ||
    end > duration ||
    start >= end
  ) {
    throw new Error('영상 길이 안에서 시작 시간보다 종료 시간을 크게 입력해 주세요.');
  }

  if (!Number.isInteger(fps) || fps < 1 || fps > 30) {
    throw new Error('초당 추출할 장수를 1~30 사이의 정수로 입력해 주세요.');
  }

  const frameCount = Math.max(1, Math.ceil((end - start) * fps - 1e-9));
  if (frameCount > maxFrames) {
    throw new Error(
      `한 번에 ${maxFrames}장까지 추출할 수 있어요. 구간이나 초당 장수를 줄여 주세요.`,
    );
  }

  return Array.from({ length: frameCount }, (_, index) => start + index / fps);
}

function frameCanvas(video: HTMLVideoElement) {
  const { videoWidth: width, videoHeight: height } = video;
  if (!width || !height) throw new Error('영상에 저장할 화면이 없어요.');
  if (width * height > maxPixels || Math.max(width, height) > 8192) {
    throw new Error('영상 해상도가 너무 커요. 4K 이하의 영상으로 다시 시도해 주세요.');
  }

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

async function encodeFrame(canvas: HTMLCanvasElement, video: HTMLVideoElement) {
  const context = canvas.getContext('2d');
  if (!context) throw new Error('영상 프레임을 그릴 수 없어요.');
  context.drawImage(video, 0, 0, canvas.width, canvas.height);
  return canvasBlob(canvas, 'image/png');
}

export async function captureFrame(video: HTMLVideoElement, signal: AbortSignal) {
  video.pause();
  if (video.seeking) await waitForVideo(video, 'seeked', signal);
  signal.throwIfAborted();
  const canvas = frameCanvas(video);

  try {
    return await encodeFrame(canvas, video);
  } finally {
    canvas.width = canvas.height = 0;
  }
}

export function frameTime(seconds: number) {
  const milliseconds = Math.round(seconds * 1000);
  const minutes = String(Math.floor(milliseconds / 60_000)).padStart(2, '0');
  const remainder = String(Math.floor((milliseconds % 60_000) / 1000)).padStart(2, '0');
  return `${minutes}:${remainder}.${String(milliseconds % 1000).padStart(3, '0')}`;
}

export function frameName(file: File, seconds: number) {
  return `${fileStem(file.name)}-${frameTime(seconds).replace(':', 'm').replace('.', 's')}.png`;
}

export async function seekVideo(video: HTMLVideoElement, time: number, signal: AbortSignal) {
  signal.throwIfAborted();
  if (!video.seeking && video.currentTime === time) return;
  const seek = waitForVideo(video, 'seeked', signal);
  video.currentTime = time;
  await seek;
}

export async function withLocalVideo<T>(
  file: File,
  signal: AbortSignal,
  processVideo: (video: HTMLVideoElement) => Promise<T>,
) {
  const video = document.createElement('video');
  const url = URL.createObjectURL(file);
  video.preload = 'auto';
  video.muted = true;
  video.playsInline = true;
  try {
    const ready = waitForVideo(video, 'loadeddata', signal);
    video.src = url;
    await ready;
    signal.throwIfAborted();
    return await processVideo(video);
  } finally {
    video.removeAttribute('src');
    video.load();
    URL.revokeObjectURL(url);
  }
}

export async function extractFrames(
  file: File,
  times: number[],
  signal: AbortSignal,
  onProgress: (count: number) => void,
) {
  return withLocalVideo(file, signal, async (video) => {
    const canvas = frameCanvas(video);
    try {
      const frames: { name: string; blob: Blob }[] = [];
      const pending: Promise<{ name: string; blob: Blob } | { error: unknown }>[] = [];
      const frameBytes = canvas.width * canvas.height * 4;
      const batchSize = Math.max(1, Math.min(4, Math.floor(maxPendingPngBytes / frameBytes)));
      let bytes = 0;

      for (const [index, time] of times.entries()) {
        await seekVideo(video, time, signal);

        const name = `${String(index + 1).padStart(3, '0')}-${frameName(file, time)}`;
        // toBlob snapshots the canvas before the video moves to the next frame.
        pending.push(
          encodeFrame(canvas, video).then(
            (blob) => ({ name, blob }),
            (error: unknown) => ({ error }),
          ),
        );
        if (pending.length < batchSize && index < times.length - 1) continue;

        const encoded = await Promise.all(pending);
        signal.throwIfAborted();
        for (const result of encoded) {
          if ('error' in result) throw result.error;
          bytes += result.blob.size;
          if (bytes > 128 * MiB) {
            throw new Error('추출한 이미지가 128 MB를 넘어요. 구간이나 초당 장수를 줄여 주세요.');
          }
          frames.push(result);
        }
        pending.length = 0;
        onProgress(frames.length);
      }

      return frames;
    } finally {
      canvas.width = canvas.height = 0;
    }
  });
}
