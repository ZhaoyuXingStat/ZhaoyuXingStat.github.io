import { useEffect, useState } from 'react';
import { loadPhotos, type Photo } from '../data/photos';
import photography from '../../content/photography.json';
import { PhotoPicture } from './PhotoPicture';
import { Icon } from './Icons';

export function FeaturedPhotos() {
  const [photos, setPhotos] = useState<Photo[]>([]);
  useEffect(() => {
    const controller = new AbortController();
    loadPhotos(controller.signal).then(items => {
      if (!controller.signal.aborted) setPhotos(photography.featuredIds.flatMap(id => items.filter(photo => photo.id === id)));
    }).catch(() => { /* The gallery link remains available if previews cannot load. */ });
    return () => controller.abort();
  }, []);
  return <section className="academic-section photograph-section" id="photograph"><div className="site-width">
    <div className="section-heading"><h2>Photograph</h2><a href="/photography/">View full gallery <Icon name="arrow" /></a></div>
    <div className="featured-photos">{photos.map(photo => <a className="featured-photo" key={photo.id} href={`/photography/#${encodeURIComponent(photo.id)}`} aria-label={`View ${photo.title}, ${photo.caption} in the gallery`} aria-description={photo.alt} data-photo={photo.id}>
      <figure><PhotoPicture photo={photo} sizes="(max-width: 600px) 44vw, 24vw" /><figcaption><strong>{photo.title}</strong><span>{photo.caption}</span></figcaption></figure>
    </a>)}</div>
  </div></section>;
}
