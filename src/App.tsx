import { useEffect, useMemo, useRef, useState } from 'react';
import { profile, publications, research, teaching, talks, type Publication } from './data/site';
import { Navigation } from './components/Navigation';
import { HeroMotif } from './components/HeroMotif';
import { Icon } from './components/Icons';
import { useTheme } from './hooks/useTheme';

function Cover({ slug, className = '' }: { slug: string; className?: string }) {
  const base = `/generated/research/${slug}`;
  return <picture className={className}><source type="image/avif" srcSet={`${base}-720.avif 720w, ${base}-1440.avif 1440w`} sizes="(max-width: 760px) 100vw, 50vw" /><img src={`${base}-720.webp`} alt="" loading="lazy" width="1536" height="1024" /></picture>;
}

function AuthorLine({ authors }: { authors: string }) {
  return <p className="publication-authors">{authors.split(/(Xing,? Z\.)/g).map((part, i) => /^Xing,? Z\.$/.test(part) ? <strong key={i}>{part}</strong> : part)}</p>;
}

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const [query, setQuery] = useState(''); const [type, setType] = useState('All'); const [year, setYear] = useState('All'); const [topic, setTopic] = useState('All');
  const [highlighted, setHighlighted] = useState(''); const [jumpRequest, setJumpRequest] = useState<{id: string} | null>(null); const highlightTimer = useRef(0);
  const years = [...new Set(publications.map(p => p.year))];
  const visible = useMemo(() => publications.filter(p => (type === 'All' || p.type === type) && (year === 'All' || p.year === year) && (topic === 'All' || p.topicIds.includes(topic)) && `${p.title} ${p.authors} ${p.venue} ${p.abstract}`.toLowerCase().includes(query.trim().toLowerCase())), [query, type, year, topic]);
  const reset = () => { setQuery(''); setType('All'); setYear('All'); setTopic('All'); };
  const jumpTo = (id: string) => { reset(); setHighlighted(id); setJumpRequest({ id }); };
  useEffect(() => { if (!jumpRequest) return; const item = document.getElementById(`pub-${jumpRequest.id}`); item?.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); item?.focus({ preventScroll: true }); history.replaceState(null, '', `#pub-${jumpRequest.id}`); window.clearTimeout(highlightTimer.current); highlightTimer.current = window.setTimeout(() => setHighlighted(''), 3500); }, [jumpRequest]);
  useEffect(() => { const id = location.hash.replace(/^#pub-/, ''); if (publications.some(p => p.id === id)) jumpTo(id); return () => window.clearTimeout(highlightTimer.current); }, []);
  const filterTopic = (id: string) => { setTopic(id); setType('All'); setYear('All'); setQuery(''); document.getElementById('publications')?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); };
  const renderPublication = (pub: Publication) => <article key={pub.id} id={`pub-${pub.id}`} className={`publication ${highlighted === pub.id ? 'is-highlighted' : ''}`} tabIndex={-1}>
    <div className="publication-text"><h3><span className="publication-number">{publications.length - publications.findIndex(p => p.id === pub.id)}.</span> {pub.url ? <a href={pub.url} target="_blank" rel="noreferrer">{pub.title}</a> : pub.title}</h3>
      <AuthorLine authors={pub.authors} />
      <div className="publication-meta"><span className={`status-badge ${pub.type.toLowerCase()}`}>{pub.type}</span><span className="venue">{pub.venue}</span><span>{pub.year}</span></div>
      <div className="publication-bottom"><div className="publication-topics">{pub.topicIds.map(id => { const area = research.areas.find(a => a.id === id); return area ? <button key={id} type="button" onClick={() => filterTopic(id)}>{area.title}</button> : null; })}</div>{pub.url && <a className="paper-link" href={pub.url} target="_blank" rel="noreferrer"><Icon name="arrow" />{pub.type === 'Preprint' ? 'arXiv' : 'Article'}</a>}</div>
      {pub.abstract && <details className="abstract"><summary>Overview</summary><p>{pub.abstract}</p></details>}
    </div>{pub.cover && <div className="publication-cover"><Cover slug={pub.cover} /><span>Concept illustration</span></div>}
  </article>;
  return <>
    <a className="skip-link" href="#main-content">Skip to content</a><Navigation theme={theme} onThemeToggle={toggleTheme} />
    <main id="main-content">
      <section className="about-section" id="about"><HeroMotif /><div className="site-width"><div className="about-copy">
        <div className="profile-heading"><picture className="avatar"><source type="image/avif" srcSet="/generated/profile/zhaoyu-xing-480.avif" /><img src="/generated/profile/zhaoyu-xing-480.webp" alt="Zhaoyu Xing" width="480" height="480" {...{fetchpriority:'high'}} /></picture><div><h1>{profile.name}<span>{profile.chineseName}</span></h1><p className="profile-role"><Icon name="scholar" />{profile.role}</p><p className="profile-university"><Icon name="map" />{profile.university}</p><p className="profile-location">{profile.location}</p></div></div>
        <p className="biography" dangerouslySetInnerHTML={{ __html: profile.biographyHtml }} />
        <div className="social-links"><a href={profile.links.scholar} target="_blank" rel="noreferrer"><Icon name="scholar" />Google Scholar</a><a href={profile.links.github} target="_blank" rel="noreferrer"><Icon name="github" />GitHub</a><a href={`mailto:${profile.email}`}><Icon name="mail" />Email</a><a href={profile.links.orcid} target="_blank" rel="noreferrer">ORCID</a><a href={profile.links.researchGate} target="_blank" rel="noreferrer">ResearchGate</a></div>
        <div className="research-interests"><h2>Research Interests</h2><p>{profile.interests.join(' · ')}</p></div>
      </div></div></section>
      <section className="academic-section" id="research"><div className="site-width"><div className="section-heading"><h2>Research</h2><a href="#publications">See full list in Publications <Icon name="arrow" /></a></div><p className="research-intro" dangerouslySetInnerHTML={{ __html: profile.researchHtml }} />
        <div className="research-grid">{research.areas.map(area => <article key={area.id} className="research-card">{area.cover && <div className="research-cover"><Cover slug={area.cover} /><span>Concept illustration</span></div>}<h3>{area.title}</h3><p>{area.summary}</p>{area.topics.filter(t => t !== area.title).length > 0 && <p className="area-topics">{area.topics.filter(t => t !== area.title).join(" · ")}</p>}<div className="research-references">{area.publicationIds.map(id => { const pub = publications.find(p => p.id === id); if (!pub) return null; return <button type="button" key={id} onClick={() => jumpTo(id)}><span>[{publications.length - publications.indexOf(pub)}]</span>{pub.title.split(':')[0]}<Icon name="arrow" /></button>; })}</div>{area.publicationIds.length > 0 && <button className="area-filter" type="button" onClick={() => filterTopic(area.id)}>View publications <Icon name="arrow" /></button>}</article>)}</div>
      </div></section>
      <section className="academic-section publication-section" id="publications"><div className="site-width"><div className="section-heading"><h2>Publications</h2><a href={profile.links.scholarPublications} target="_blank" rel="noreferrer">Google Scholar <Icon name="arrow" /></a></div>
        <div className="publication-filters"><div className="filter-row"><div className="filter-group" role="group" aria-label="Publication type">{['All', 'Journal', 'Preprint'].map(item => <button key={item} type="button" aria-pressed={type === item} onClick={() => setType(item)}>{item}<span>{item === 'All' ? publications.length : publications.filter(p => p.type === item).length}</span></button>)}</div><div className="filter-group" role="group" aria-label="Publication year">{['All', ...years].map(item => <button key={item} type="button" aria-pressed={year === item} onClick={() => setYear(item)}>{item === 'All' ? 'All years' : item}</button>)}</div></div>
          <div className="filter-row"><label className="topic-select"><span>Research area</span><select aria-label="Research area" value={topic} onChange={e => setTopic(e.target.value)}><option value="All">All topics</option>{research.areas.map(a => <option key={a.id} value={a.id}>{a.title}</option>)}</select></label><label className="publication-search"><span className="sr-only">Search publications</span><input type="search" placeholder="Search titles, authors, or keywords" value={query} onChange={e => setQuery(e.target.value)} /></label><button className="reset-button" type="button" onClick={reset}>Reset</button></div>
        </div><p className="result-count" role="status">{visible.length} of {publications.length} publications</p><div className="publication-list">{visible.map(renderPublication)}</div>{!visible.length && <p className="empty-state">No publications match these filters. <button type="button" onClick={reset}>Show all publications</button></p>}
      </div></section>
      <section className="academic-section teaching-section" id="teaching"><div className="site-width"><div className="section-heading"><h2>Teaching Experience</h2></div><div className="teaching-grid">{teaching.filter(t => t.kind === 'Course').map(t => <article className="teaching-card" key={t.id}><div className="teaching-card-top"><h3>{t.url ? <a href={t.url} target="_blank" rel="noreferrer">{t.title}</a> : t.title}</h3><span className="year-badge">{t.term.match(/20\d{2}/)?.[0]}</span></div><div className="course-tags"><span className="role-badge">{t.role}</span>{t.level && <span>{t.level}</span>}{t.code && <span>{t.code}</span>}</div><p className="institution"><Icon name="map" />{t.institution}</p><p className="course-term">{t.term}</p>{t.instructor && <p className="course-instructor">Course instructor: {t.instructor}</p>}{t.description && <p className="course-description">{t.description}</p>}</article>)}</div>
      {teaching.some(t => t.kind !== 'Course') && <div className="teaching-support"><h3>Teaching Support & Mentoring</h3>{teaching.filter(t => t.kind !== 'Course').map(t => <article key={t.id}><span>{t.term}</span><div><h4>{t.title}</h4><p>{t.role} · {t.institution}</p>{t.instructor && <p>{t.instructor}</p>}{t.description && <p>{t.description}</p>}</div></article>)}</div>}
      </div></section>
      <section className="academic-section" id="talks"><div className="site-width"><div className="section-heading"><h2>Talks</h2></div><div className="talk-list">{talks.map(t => <article key={t.id}><time>{t.year}</time><div><h3>{t.url ? <a href={t.url} target="_blank" rel="noreferrer">{t.event}</a> : t.event}</h3><p>{t.place}</p></div></article>)}</div></div></section>
    </main>
    <footer className="academic-footer"><div className="site-width"><p>© {new Date().getFullYear()} {profile.name}</p><div><a href={profile.links.website}>Website</a><a href={profile.links.githubFooter} target="_blank" rel="noreferrer">GitHub</a><a href={`mailto:${profile.email}`}>{profile.email}</a><a className="photography-link" href={profile.links.photography}><Icon name="camera" />Photography<Icon name="arrow" /></a></div></div></footer>
  </>;
}
