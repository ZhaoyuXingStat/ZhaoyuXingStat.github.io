import data from '../../content/site.json';
export type Publication = {
  id: string; title: string; citationHtml: string; year: string;
  kind: string; url: string; featured: boolean;
  visual: { slug: string; alt: string } | null;
};
export const { profile, keywords, biographyHtml, researchHtml, scholarHtml, teaching, talks } = data;
export const publications: Publication[] = data.publications;
