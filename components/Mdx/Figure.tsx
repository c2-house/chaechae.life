import clsx from 'clsx';
import Image from 'next/image';
import { imageSize } from '@/lib/imageSize';
import ImageZoom from './ImageZoom';
import styles from './ImageZoom.module.css';

interface VideoProps {
  src: string;
  caption?: string;
}

interface ImageProps extends VideoProps {
  alt: string;
  fullWidth?: boolean;
  path?: string;
  className?: string;
}

export const NextImage = ({
  src,
  alt,
  caption,
  className,
  fullWidth = true,
  path = '/blog',
}: ImageProps) => {
  const url = `/images${path}${src}`;
  const size = imageSize(url);
  const image = <Image src={url} alt={alt} {...size} className={clsx(styles.image, className)} />;
  return (
    <figure className={clsx(styles.figure, !fullWidth && styles.compact)}>
      {path === '/blog' && (size.width > 320 || size.height > 480) ? (
        <ImageZoom src={url} alt={alt} caption={caption} {...size}>
          {image}
        </ImageZoom>
      ) : (
        image
      )}
      {caption && <figcaption className="text-center">{caption}</figcaption>}
    </figure>
  );
};

export const Video = ({ src, caption }: VideoProps) => {
  return (
    <figure>
      <iframe
        className="aspect-video w-full"
        src={src}
        title="YouTube video player"
        frameBorder="0"
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
        allowFullScreen
      />
      {caption && <figcaption className="text-center">{caption}</figcaption>}
    </figure>
  );
};
