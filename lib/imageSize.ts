interface ImageSize {
  width: number;
  height: number;
}

declare const require: {
  context(
    directory: string,
    recursive: boolean,
    filter: RegExp,
  ): (key: string) => { default: ImageSize };
};

// Like the MDX collection, this context tracks additions and changes during development.
const dimensions = require.context(
  '!!./content/image-size-loader.mjs!../public/images',
  true,
  /^\.\/(blog|projects)\/.+\.webp$/i,
);

export function imageSize(src: string): ImageSize {
  return dimensions(src.replace(/^\/images\//, './')).default;
}
