export type Size = { width: number; height: number };
export type Rectangle = Size & { x: number; y: number };
export type MergeOptions = {
  vertical: boolean;
  matchSize: boolean;
  align: 'start' | 'center' | 'end';
  gap: number;
  margin: number;
};

export function outputError({ width, height }: Size) {
  if (![width, height].every((value) => Number.isInteger(value) && value > 0))
    return '가로와 세로를 1px 이상의 정수로 입력해 주세요.';
  if (Math.max(width, height) > 16384 || width * height > 16_000_000)
    return '결과는 한 변 16,384px, 전체 1,600만 화소까지 만들 수 있어요. 크기를 줄여 주세요.';
}

export function mergeLayout(images: Size[], options: MergeOptions) {
  const { vertical, matchSize, align, gap, margin } = options;
  const axis = vertical ? 'width' : 'height';
  const breadths = images.map((image) => image[axis]);
  const breadth = matchSize ? Math.min(...breadths) : Math.max(...breadths);
  let offset = margin;
  const placements = images.map((image) => {
    const scale = matchSize ? breadth / image[axis] : 1;
    const width = Math.max(1, Math.round(image.width * scale));
    const height = Math.max(1, Math.round(image.height * scale));
    const space = breadth - (vertical ? width : height);
    const inset = margin + Math.round(space * { start: 0, center: 0.5, end: 1 }[align]);
    const x = vertical ? inset : offset;
    const y = vertical ? offset : inset;
    offset += (vertical ? height : width) + gap;
    return { x, y, width, height };
  });
  const length = offset - gap + margin;
  const across = breadth + margin * 2;
  return { width: vertical ? across : length, height: vertical ? length : across, placements };
}

// Round both edges outwards so resampling never leaves a sliver of the selected area visible.
export function placeMask(mask: Rectangle, original: Size, placement: Rectangle) {
  const scaleX = placement.width / original.width;
  const scaleY = placement.height / original.height;
  const x = Math.floor(mask.x * scaleX);
  const y = Math.floor(mask.y * scaleY);
  return {
    x: placement.x + x,
    y: placement.y + y,
    width: Math.ceil((mask.x + mask.width) * scaleX) - x,
    height: Math.ceil((mask.y + mask.height) * scaleY) - y,
  };
}

export type CropSettings = { turns: number; zoom: number; left: number; top: number };

export function cropLayout(image: Size, target: Size, settings: CropSettings) {
  const { turns, zoom, left, top } = settings;
  const width = turns % 2 ? image.height : image.width;
  const height = turns % 2 ? image.width : image.height;
  const scale = Math.max(target.width / width, target.height / height) * zoom;
  const cropWidth = Math.min(width, target.width / scale);
  const cropHeight = Math.min(height, target.height / scale);
  const crop = {
    x: ((width - cropWidth) * left) / 100,
    y: ((height - cropHeight) * top) / 100,
    width: cropWidth,
    height: cropHeight,
  };
  return { width, height, crop, scale, turns };
}
