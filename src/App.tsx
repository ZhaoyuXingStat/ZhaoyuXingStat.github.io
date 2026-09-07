import { useEffect, useMemo, useState } from 'react';
import { Icon } from './components/Icons';
import { PointerGlow, Reveal, TiltCard } from './components/Interactions';
import { Navigation } from './components/Navigation';
import { NetworkField } from './components/NetworkField';
import { PhotoPicture } from './components/PhotoPicture';
import { useTheme } from './hooks/useTheme';
import { loadPhotos, type Photo } from './data/photos';
import { profile, keywords, biographyHtml, researchHtml, scholarHtml, publications, talks, teaching, type Publication } from './data/site';

function ResearchPicture({ publication }: { publication: Publication }) {
  if (!publication.visual) return null;
  const base = `/generated/research/${publication.visual.slug}`;
  return <picture className="work-visual">
    <source type="image/avif" srcSet={`${base}-720.avif 720w, ${base}-1440.avif 1440w`} sizes="(max-width: 820px) 100vw, 50vw" />
    <source type="image/webp" srcSet={`${base}-720.webp 720w, ${base}-1440.webp 1440w`} sizes="(max-width: 820px) 100vw, 50vw" />
    <img src={`${base}-720.webp`} alt="" width="1536" height="1024" loading="lazy" decoding="async" />
  </picture>;
}

function FeaturedWorkCard({ publication, index }: { publication: Publication; index: number }) {
  return <Reveal className="featured-item" delay={index * 55}>
    <TiltCard className="work-card">
      <article aria-label={publication.title}>
        <a className="work-image-wrap" href={publication.url} target="_blank" rel="noreferrer" aria-label={`Download: ${publication.title}`}>
          <ResearchPicture publication={publication} />
          <span className="concept-label">Concept visual</span><span className="work-index" aria-hidden="true">0{index + 1}</span>
        </a>
        <div className="work-copy"><p className="legacy-citation" data-legacy-citation={publication.id} dangerouslySetInnerHTML={{ __html: publication.citationHtml }} /></div>
      </article>
    </TiltCard>
  </Reveal>;
}

function PublicationExplorer() {
  const [year, setYear] = useState('All');
  const [query, setQuery] = useState('');
  const published = publications.filter(item => !item.featured);
  const visible = useMemo(() => published.filter(item => (year === 'All' || item.year === year) && item.citationHtml.toLowerCase().includes(query.trim().toLowerCase())), [year, query]);
  return <>
    <div className="publication-controls">
      <div className="publication-toolbar" role="group" aria-label="Filter publications by year">
        {['All', '2025', '2024'].map(option => <button type="button" key={option} className={year === option ? 'is-active' : ''} aria-pressed={year === option} onClick={() => setYear(option)}>{option}</button>)}
      </div>
      <label className="publication-search"><span className="sr-only">Search publications</span><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search publications" /></label>
    </div>
    <div className="publication-list" aria-live="polite">
      {visible.map(publication => <Reveal key={publication.id}><article className="publication-row">
        <strong className="publication-year">{publication.year}</strong>
        <div className="publication-main"><p className="legacy-citation" data-legacy-citation={publication.id} dangerouslySetInnerHTML={{ __html: publication.citationHtml }} /></div>
        <a className="publication-arrow" href={publication.url} target="_blank" rel="noreferrer" aria-label={`Download: ${publication.title}`}><Icon name="arrow" /></a>
      </article></Reveal>)}
      {!visible.length && <p className="publication-empty">No publications match this search. <button type="button" onClick={() => { setQuery(''); setYear('All'); }}>Reset filters</button></p>}
    </div>
  </>;
}

function PhotographyTeaser() {
  const [photos, setPhotos] = useState<Photo[]>([]);
  useEffect(() => {
    const controller = new AbortController();
    loadPhotos(controller.signal).then(items => {
      const featured = items.filter(item => item.featured);
      setPhotos((featured.length >= 5 ? featured : items).slice(0, 5));
    }).catch(() => {});
    return () => controller.abort();
  }, []);
  if (!photos.length) return null;
  return <div className="photo-teaser-grid">{photos.map((photo, index) => <a key={photo.id} className={`photo-teaser photo-teaser--${index + 1}`} href={`/photography/#${photo.id}`} aria-label={`View ${photo.title}: ${photo.caption}`}>
    <PhotoPicture photo={photo} sizes="(max-width: 720px) 88vw, 36vw" /><span><strong>{photo.title}</strong>{photo.caption}</span>
  </a>)}</div>;
}

export default function App() {
  const { theme, toggleTheme } = useTheme();
  return <>
    <a className="skip-link" href="#main-content">Skip to content</a><PointerGlow /><Navigation theme={theme} onThemeToggle={toggleTheme} />
    <main id="main-content">
      <section className="hero" id="top">
        <NetworkField /><div className="hero-orbit hero-orbit--one" aria-hidden="true" /><div className="hero-orbit hero-orbit--two" aria-hidden="true" />
        <div className="container hero-grid">
          <div className="hero-copy">
            <h1>{profile.name}<em>{profile.chineseName}</em></h1>
            <p className="hero-keywords" data-legacy="keywords">{keywords}</p>
            <p className="hero-description">{profile.role}</p>
            <div className="hero-actions"><a className="button button--primary" href="#working-papers">Working Papers <Icon name="arrow" /></a><a className="button button--ghost" href={`mailto:${profile.email}`}><Icon name="mail" />{profile.email}</a></div>
            <div className="hero-affiliation"><Icon name="map" /><span><strong>{profile.university}</strong>{profile.location}</span></div>
          </div>
          <div className="portrait-stage"><div className="portrait-halo portrait-halo--one" aria-hidden="true" /><div className="portrait-halo portrait-halo--two" aria-hidden="true" /><TiltCard className="portrait-card">
            <picture><source type="image/avif" srcSet="/generated/profile/zhaoyu-xing-480.avif 480w, /generated/profile/zhaoyu-xing-960.avif 960w" sizes="(max-width: 780px) 74vw, 37vw" /><source type="image/webp" srcSet="/generated/profile/zhaoyu-xing-480.webp 480w, /generated/profile/zhaoyu-xing-960.webp 960w" sizes="(max-width: 780px) 74vw, 37vw" /><img src="/generated/profile/zhaoyu-xing-960.webp" alt="Zhaoyu Xing" width="4000" height="4000" {...{ fetchpriority: 'high' }} /></picture>
            <div className="portrait-tag"><span />{profile.university}</div>
          </TiltCard></div>
        </div>
        <a className="scroll-cue" href="#about" aria-label="About"><span>Scroll</span><i /></a>
      </section>
      <section className="section about" id="about"><div className="container about-grid">
        <Reveal className="about-sticky"><h2>About</h2><div className="social-row">
          <a href={profile.links.website}>Website</a><a href={`mailto:${profile.email}`} aria-label="Email"><Icon name="mail" /></a><a href={profile.links.scholar} target="_blank" rel="noreferrer" aria-label="Google Scholar"><Icon name="scholar" /></a><a href={profile.links.github} target="_blank" rel="noreferrer" aria-label="GitHub"><Icon name="github" /></a><a className="orcid-link" href={profile.links.orcid} target="_blank" rel="noreferrer" aria-label="ORCID">iD</a><a className="orcid-link" href={profile.links.researchGate} target="_blank" rel="noreferrer" aria-label="ResearchGate">RG</a>
        </div></Reveal>
        <Reveal className="legacy-biography"><p data-legacy="biography" dangerouslySetInnerHTML={{ __html: biographyHtml }} /><p data-legacy="research" dangerouslySetInnerHTML={{ __html: researchHtml }} /></Reveal>
      </div></section>
      <section className="section featured-work" id="working-papers"><div className="container"><Reveal><div className="section-heading"><h2>Working Papers</h2></div></Reveal><div className="featured-grid">{publications.filter(item => item.featured).map((publication, index) => <FeaturedWorkCard key={publication.id} publication={publication} index={index} />)}</div></div></section>
      <section className="section publications" id="publications"><div className="container"><Reveal><div className="section-heading"><h2>Publications</h2></div></Reveal><PublicationExplorer /><p className="scholar-cta" data-legacy="scholar" dangerouslySetInnerHTML={{ __html: scholarHtml }} /></div></section>
      <section className="section teaching-section" id="teaching"><div className="container"><Reveal><div className="section-heading"><h2>Teaching Experience</h2></div></Reveal><div className="teaching-grid">{teaching.map((item, index) => <Reveal key={index} delay={index * 35}><article className="teaching-card"><p data-legacy-teaching={index} dangerouslySetInnerHTML={{ __html: item }} /></article></Reveal>)}</div>
        <Reveal><div className="talks-block" id="talks"><div className="talks-title"><h3>Talks</h3></div><div className="talks-list">{talks.map((talk, index) => <p className="legacy-talk" data-legacy-talk={index} key={talk}>{talk}</p>)}</div></div></Reveal>
      </div></section>
      <section className="section photography-preview" id="photography"><div className="container"><Reveal><div className="section-heading photography-heading"><h2>Zhaoyu Xing's Photography</h2><p>A collection of moments captured through my lens.</p><a className="button button--primary" href={profile.links.photography}><Icon name="camera" />Photography Exhibition <Icon name="arrow" /></a></div></Reveal><PhotographyTeaser /></div></section>
    </main>
    <footer className="site-footer"><div className="container footer-grid"><a className="brand-mark brand-mark--footer" href="#top">ZX<span>.</span></a><p>{profile.university}</p><div className="footer-links"><a href={`mailto:${profile.email}`}>Email</a><a href={profile.links.scholar} target="_blank" rel="noreferrer">Google Scholar</a><a href={profile.links.githubFooter} target="_blank" rel="noreferrer">GitHub</a><a href={profile.links.photography}>Photography Exhibition</a></div><p className="copyright">© {new Date().getFullYear()} Zhaoyu Xing</p></div></footer>
  </>;
}
