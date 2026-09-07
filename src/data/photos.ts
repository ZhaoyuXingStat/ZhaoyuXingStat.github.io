export type Photo = {
  id: string;
  originalHref: string;
  title: string;
  caption: string;
  alt: string;
  year: string;
  featured: boolean;
  order: number;
  focalPoint: string;
  width: number;
  height: number;
  sources: {
    webp: { small: string; medium: string; large: string };
    avif: { medium: string; large: string };
  };
};

export async function loadPhotos(signal?: AbortSignal): Promise<Photo[]> {
  const response = await fetch('/generated/photos/manifest.json', { signal });
  if (!response.ok) throw new Error(`Unable to load photography manifest (${response.status})`);
  return response.json() as Promise<Photo[]>;
}
