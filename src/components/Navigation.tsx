import { useEffect, useRef, useState } from 'react';
import { Icon } from './Icons';
import '../interaction-fixes.css';

const links = [
  { label: 'Working Papers', href: '#working-papers' },
  { label: 'Publications', href: '#publications' },
  { label: 'About', href: '#about' },
  { label: 'Teaching', href: '#teaching' },
  { label: 'Photography Exhibition', href: 'https://zhaoyuxingstat.github.io/photography' },
];

export function Navigation({ theme, onThemeToggle, page = 'home' }: { theme: 'light' | 'dark'; onThemeToggle: () => void; page?: 'home' | 'photography' }) {
  const [open, setOpen] = useState(false);
  const [mobile, setMobile] = useState(() => window.matchMedia('(max-width: 820px)').matches);
  const [activeSection, setActiveSection] = useState('');
  const navRef = useRef<HTMLElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const linksRef = useRef<HTMLDivElement>(null);
  const prefix = page === 'photography' ? '/' : '';

  useEffect(() => {
    const media = window.matchMedia('(max-width: 820px)');
    const onResize = () => {
      setMobile(media.matches);
      if (!media.matches) setOpen(false);
    };
    media.addEventListener('change', onResize);
    return () => media.removeEventListener('change', onResize);
  }, []);

  useEffect(() => {
    if (!open) return;
    linksRef.current?.querySelector('a')?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      setOpen(false);
      toggleRef.current?.focus();
    };
    const onOutside = (event: PointerEvent | FocusEvent) => {
      if (event.target instanceof Node && !navRef.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onOutside);
    document.addEventListener('focusin', onOutside);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onOutside);
      document.removeEventListener('focusin', onOutside);
    };
  }, [open]);

  useEffect(() => {
    if (page !== 'home') return;
    let frame = 0;
    const update = () => {
      const threshold = Math.max(130, window.innerHeight * 0.3);
      let current = '';
      let nearestTop = -Infinity;
      for (const link of links) {
        if (!link.href.startsWith('#')) continue;
        const section = document.getElementById(link.href.slice(1));
        const top = section?.getBoundingClientRect().top;
        if (top !== undefined && top <= threshold && top > nearestTop) {
          current = link.href;
          nearestTop = top;
        }
      }
      setActiveSection(current);
      frame = 0;
    };
    const schedule = () => { if (!frame) frame = window.requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    window.addEventListener('hashchange', schedule);
    return () => {
      window.cancelAnimationFrame(frame);
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      window.removeEventListener('hashchange', schedule);
    };
  }, [page]);

  const onNavigate = (href: string) => {
    setOpen(false);
    if (page !== 'home' || !href.startsWith('#')) return;
    setActiveSection(href);
    const section = document.getElementById(href.slice(1));
    if (section) {
      section.tabIndex = -1;
      window.requestAnimationFrame(() => section.focus({ preventScroll: true }));
    }
  };

  return (
    <header className="site-header">
      <nav ref={navRef} className="nav-shell" aria-label="Primary navigation">
        <a className="brand-mark" href={page === 'home' ? '#top' : '/'} aria-label="Zhaoyu Xing — home" onClick={() => onNavigate('#top')}>
          ZX<span>.</span>
        </a>
        <div ref={linksRef} id="mobile-navigation" className={`nav-links ${open ? 'is-open' : ''}`} hidden={mobile && !open}>
          {links.map((link) => (
            <a
              key={link.label}
              href={link.href.startsWith('#') ? `${prefix}${link.href}` : link.href}
              onClick={() => onNavigate(link.href)}
              aria-current={page === 'photography' && link.label === 'Photography Exhibition' ? 'page' : page === 'home' && activeSection === link.href ? 'location' : undefined}
            >
              {link.label}
            </a>
          ))}
        </div>
        <div className="nav-actions">
          <button className="icon-button theme-toggle" type="button" onClick={onThemeToggle} aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}>
            <Icon name={theme === 'light' ? 'moon' : 'sun'} />
          </button>
          <button ref={toggleRef} className="icon-button menu-toggle" type="button" onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-controls="mobile-navigation" aria-label={open ? 'Close navigation' : 'Open navigation'}>
            <Icon name={open ? 'close' : 'menu'} />
          </button>
        </div>
      </nav>
    </header>
  );
}
