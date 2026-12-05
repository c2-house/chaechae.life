export const pngSignature = [137, 80, 78, 71, 13, 10, 26, 10];
const keepsPixels = new Set(['IHDR', 'PLTE', 'tRNS', 'IDAT', 'IEND']);

export function hasSignature(bytes: Uint8Array, signature: number[]) {
  return signature.every((value, index) => bytes[index] === value);
}

export async function pngPixels(blob: Blob) {
  // Canvas encoders can add their own ancillary chunks, such as resolution or a color profile.
  const bytes = new Uint8Array(await blob.arrayBuffer());
  const view = new DataView(bytes.buffer);
  const parts: BlobPart[] = [bytes.subarray(0, 8)];
  if (hasSignature(bytes, pngSignature)) {
    for (let offset = 8; offset + 12 <= bytes.length; ) {
      const end = offset + 12 + view.getUint32(offset);
      if (end > bytes.length) break;
      const type = String.fromCharCode(...bytes.subarray(offset + 4, offset + 8));
      if (keepsPixels.has(type)) parts.push(bytes.subarray(offset, end));
      if (type === 'IEND') return new Blob(parts, { type: 'image/png' });
      offset = end;
    }
  }
  throw new Error('PNG 결과를 확인할 수 없어요. 사진을 다시 선택해 주세요.');
}
