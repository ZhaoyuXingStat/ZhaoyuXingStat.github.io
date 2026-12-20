import { useEffect, useRef, useState } from 'react';
import { profile } from '../data/site';
import { Icon } from './Icons';
import { palettes, usePalette } from '../hooks/usePalette';
const items = [['About', '#about'], ['Research', '#research'], ['Publications', '#publications'], ['Teaching', '#teaching'], ['Talks', '#talks'], ['Photograph', '#photograph']];
export function Navigation({ theme, onThemeToggle }: { theme: 'light' | 'dark'; onThemeToggle: () => void }) {
  const [open, setOpen] = useState(false); const [current, setCurrent] = useState('#about');
  const nav = useRef<HTMLElement>(null); const toggle = useRef<HTMLButtonElement>(null);
  const { palette, setPalette } = usePalette();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && open) { setOpen(false); toggle.current?.focus(); } };
    const outside = (e: PointerEvent) => { if (e.target instanceof Node && !nav.current?.contains(e.target)) setOpen(false); };
    document.addEventListener('keydown', onKey); document.addEventListener('pointerdown', outside);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('pointerdown', outside); };
  }, [open]);
  useEffect(() => {
    if (open) nav.current?.querySelector<HTMLAnchorElement>('.academic-links a')?.focus();
  }, [open]);
  useEffect(() => {
    const sections = items.map(([, href]) => document.querySelector<HTMLElement>(href));
    const header = nav.current?.parentElement;
    const drawing = document.querySelector<SVGSVGElement>('.hero-motif');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let previousDepth = -1;
    const update = () => {
      frame = 0;
      const range = Math.max(document.documentElement.scrollHeight - window.innerHeight, 1);
      const y = Math.max(0, window.scrollY);
      const progress = Math.min(1, y / range);
      const depth = reduce.matches ? 0 : Math.min(1, y / (sections[0]?.offsetHeight || 640));
      let active = '#about';
      sections.forEach((section, i) => {
        if (section && section.getBoundingClientRect().top <= 150) active = items[i][1];
      });
      setCurrent(y >= range - 2 ? '#photograph' : active);
      header?.style.setProperty('--read', progress.toFixed(5));
      if (drawing && previousDepth !== depth) {
        drawing.style.setProperty('--depth', depth.toFixed(4));
        previousDepth = depth;
      }
    };
    const scroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(scroll);
    resize?.observe(document.body);
    window.addEventListener('scroll', scroll, { passive: true });
    window.addEventListener('resize', scroll);
    reduce.addEventListener('change', scroll);
    update();
    return () => {
      window.removeEventListener('scroll', scroll);
      window.removeEventListener('resize', scroll);
      reduce.removeEventListener('change', scroll);
      resize?.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);
  const navigate = (href: string) => { setOpen(false); setCurrent(href); const section = document.querySelector<HTMLElement>(href); if (section) { section.tabIndex = -1; requestAnimationFrame(() => section.focus({ preventScroll: true })); } };
  return <header className="academic-header"><nav className="site-width nav-inner" aria-label="Primary navigation" ref={nav}>
    <a className="site-name" href="#about" onClick={() => navigate('#about')}>{profile.name} <span>{profile.chineseName}</span></a>
    <div className={`academic-links ${open ? 'is-open' : ''}`} id="main-navigation">{items.map(([label, href]) => <a key={href} href={href} aria-current={current === href ? 'location' : undefined} onClick={() => navigate(href)}>{label}</a>)}</div>
    <div className="nav-controls"><label className="palette-control"><span className="sr-only">Color palette</span><select aria-label="Color palette" value={palette} onChange={e => setPalette(e.target.value as typeof palette)}>{palettes.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label><button type="button" className="icon-button" onClick={onThemeToggle} aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}><Icon name={theme === 'light' ? 'moon' : 'sun'} /></button><button ref={toggle} type="button" className="icon-button mobile-toggle" aria-controls="main-navigation" aria-expanded={open} aria-label={open ? 'Close menu' : 'Open menu'} onClick={() => setOpen(v => !v)}><Icon name={open ? 'close' : 'menu'} /></button></div>
  </nav></header>;
}
