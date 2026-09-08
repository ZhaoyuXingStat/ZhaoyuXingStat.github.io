import profile from '../../content/profile.json';
import research from '../../content/research.json';
import publications from '../../content/publications.json';
import teaching from '../../content/teaching.json';
import talks from '../../content/talks.json';
export { profile, research, publications, teaching, talks };
export type Publication = (typeof publications)[number];
export type ResearchArea = (typeof research.areas)[number];
