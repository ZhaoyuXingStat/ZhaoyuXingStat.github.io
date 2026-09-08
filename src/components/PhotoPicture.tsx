import type { Photo } from '../data/photos';

export function PhotoPicture({ photo, eager = false, className = '', sizes = '(max-width: 720px) 100vw, 50vw' }: { photo: Photo; eager?: boolean; className?: string; sizes?: string }) {
  const width = (target: number) => Math.min(photo.width, target);
  return (
    <picture>
      <source type="image/avif" srcSet={photo.width <= 960 ? photo.sources.avif.medium : `${photo.sources.avif.medium} ${width(960)}w, ${photo.sources.avif.large} ${width(1600)}w`} sizes={sizes} />
      <source type="image/webp" srcSet={photo.width <= 480 ? photo.sources.webp.small : photo.width <= 960 ? `${photo.sources.webp.small} ${width(480)}w, ${photo.sources.webp.medium} ${width(960)}w` : `${photo.sources.webp.small} ${width(480)}w, ${photo.sources.webp.medium} ${width(960)}w, ${photo.sources.webp.large} ${width(1600)}w`} sizes={sizes} />
      <img className={className} src={photo.sources.webp.medium} alt={photo.alt} width={photo.width} height={photo.height} loading={eager ? 'eager' : 'lazy'} {...{ fetchpriority: eager ? 'high' : 'auto' }} decoding="async" />
    </picture>
  );
}
