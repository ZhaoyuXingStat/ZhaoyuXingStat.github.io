import type { Photo } from '../data/photos';

export function PhotoPicture({ photo, eager = false, className = '', sizes = '(max-width: 720px) 100vw, 50vw' }: { photo: Photo; eager?: boolean; className?: string; sizes?: string }) {
  return (
    <picture>
      <source
        type="image/avif"
        srcSet={`${photo.sources.avif.medium} 960w, ${photo.sources.avif.large} 1600w`}
        sizes={sizes}
      />
      <source
        type="image/webp"
        srcSet={`${photo.sources.webp.small} 480w, ${photo.sources.webp.medium} 960w, ${photo.sources.webp.large} 1600w`}
        sizes={sizes}
      />
      <img
        className={className}
        src={photo.sources.webp.medium}
        alt={photo.alt}
        width={photo.width}
        height={photo.height}
        loading={eager ? 'eager' : 'lazy'}
        {...{ fetchpriority: eager ? 'high' : 'auto' }}
        decoding="async"
        style={{ objectPosition: photo.focalPoint }}
      />
    </picture>
  );
}
