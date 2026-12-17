import { applyPalette, GIFEncoder, quantize } from 'gifenc';

export type GifFrame = {
  pixels: Uint8ClampedArray;
  width: number;
  height: number;
  delay: number;
  repeat: boolean;
  last: boolean;
  mask?: { left: number; top: number; right: number; bottom: number };
};

const gif = GIFEncoder();
self.onmessage = ({ data }: MessageEvent<GifFrame>) => {
  const { pixels, width, height, delay, repeat, last, mask } = data;
  try {
    const palette = quantize(pixels, 255, { format: 'rgb444' });
    const indices = applyPalette(pixels, palette, 'rgb444');
    if (mask) {
      const black = palette.push([0, 0, 0]) - 1;
      for (let y = mask.top; y < mask.bottom; y++) {
        indices.fill(black, y * width + mask.left, y * width + mask.right);
      }
    }
    gif.writeFrame(indices, width, height, { palette, delay, repeat: repeat ? 0 : -1 });
    if (last) {
      gif.finish();
      self.postMessage({ gif: new Blob([gif.bytesView()], { type: 'image/gif' }) });
    } else self.postMessage({});
  } catch {
    self.postMessage({ error: 'GIF를 만들 수 없어요. 출력 폭이나 구간 길이를 줄여 보세요.' });
  }
};
