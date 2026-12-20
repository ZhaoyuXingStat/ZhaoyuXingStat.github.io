export type Photo = {
  id: string;
  originalHref: string;
  title: string;
  caption: string;
  alt: string;
  date: string;
  year: string;
  sequence: number;
  width: number;
  height: number;
  sources: {
    webp: { small: string; medium: string; large: string };
    avif: { medium: string; large: string };
  };
};

export async function loadPhotos(signal?: AbortSignal): Promise<Photo[]> {
  const response = await fetch('/generated/photos/manifest.json?v=5', { signal, cache: 'no-cache' });
  if (!response.ok) throw new Error(`Unable to load photographs (${response.status})`);
  const photos: unknown = await response.json();
  if (!Array.isArray(photos) || photos.some((photo) => !photo || typeof photo.id !== 'string' || typeof photo.title !== 'string' || !photo.sources?.webp || !photo.sources?.avif)) {
    throw new Error('The photograph list is invalid.');
  }
  return photos as Photo[];
}
