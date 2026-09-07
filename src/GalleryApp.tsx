import { useCallback, useEffect, useMemo, useRef, useState, type TouchEvent } from 'react';
import { Icon } from './components/Icons';
import { PointerGlow, Reveal } from './components/Interactions';
import { Navigation } from './components/Navigation';
import { PhotoPicture } from './components/PhotoPicture';
import { loadPhotos, type Photo } from './data/photos';
import { useTheme } from './hooks/useTheme';

function readHash() {
  try {
    return decodeURIComponent(window.location.hash.slice(1));
  } catch {
    return '';
  }
}

function PhotoLightbox({ photo, index, count, onClose, onStep }: { photo: Photo; index: number; count: number; onClose: () => void; onStep: (direction: number) => void }) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const openerRef = useRef(document.activeElement instanceof HTMLElement ? document.activeElement : null);
  const restoreFrame = useRef(0);
  const touchStart = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    window.cancelAnimationFrame(restoreFrame.current);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
      restoreFrame.current = window.requestAnimationFrame(() => {
        const opener = openerRef.current;
        if (opener?.isConnected && opener !== document.body) opener.focus({ preventScroll: true });
        else document.getElementById('gallery-grid')?.focus({ preventScroll: true });
      });
    };
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      } else if ((event.key === 'ArrowLeft' || event.key === 'ArrowRight') && !event.altKey && !event.ctrlKey && !event.metaKey) {
        event.preventDefault();
        onStep(event.key === 'ArrowLeft' ? -1 : 1);
      } else if (event.key === 'Tab') {
        const elements = dialogRef.current?.querySelectorAll<HTMLElement>('button:not(:disabled), a[href], [tabindex="0"]');
        if (!elements?.length) return;
        const first = elements[0];
        const last = elements[elements.length - 1];
        const active = document.activeElement;
        if (event.shiftKey && (active === first || !dialogRef.current?.contains(active))) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && (active === last || !dialogRef.current?.contains(active))) {
          event.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose, onStep]);

  const onTouchStart = (event: TouchEvent<HTMLElement>) => {
    touchStart.current = event.touches.length === 1 ? { x: event.touches[0].clientX, y: event.touches[0].clientY } : null;
  };
  const onTouchEnd = (event: TouchEvent<HTMLElement>) => {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start || event.touches.length || event.changedTouches.length !== 1) return;
    const deltaX = event.changedTouches[0].clientX - start.x;
    const deltaY = event.changedTouches[0].clientY - start.y;
    if (Math.abs(deltaX) >= 60 && Math.abs(deltaX) > Math.abs(deltaY) * 1.5) onStep(deltaX < 0 ? 1 : -1);
  };

  return (
    <div ref={dialogRef} className="lightbox" role="dialog" aria-modal="true" aria-label={`${photo.title} photograph`} aria-describedby="lightbox-instructions" tabIndex={-1} onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <p id="lightbox-instructions" className="screen-reader-only">Use left and right arrow keys or swipe to browse. Press Escape to close.</p>
      <button ref={closeRef} className="lightbox-close" type="button" onClick={onClose} aria-label="Close photograph"><Icon name="close" /></button>
      <button className="lightbox-step lightbox-step--previous" type="button" onClick={() => onStep(-1)} disabled={count < 2} aria-label="Previous photograph"><Icon name="arrow" /></button>
      <figure onTouchStart={onTouchStart} onTouchEnd={onTouchEnd} onTouchCancel={() => { touchStart.current = null; }}>
        <PhotoPicture photo={photo} eager sizes="94vw" />
        <figcaption>
          <div><strong>{photo.title}</strong>{photo.caption && <span>{photo.caption}</span>}<a className="lightbox-original" href={photo.originalHref} target="_blank" rel="noreferrer">Open full-size photograph</a></div>
          <small aria-live="polite" aria-atomic="true"><span className="screen-reader-only">{photo.title}, photograph </span>{String(index + 1).padStart(2, '0')} / {String(count).padStart(2, '0')}</small>
        </figcaption>
      </figure>
      <button className="lightbox-step lightbox-step--next" type="button" onClick={() => onStep(1)} disabled={count < 2} aria-label="Next photograph"><Icon name="arrow" /></button>
    </div>
  );
}

export default function GalleryApp() {
  const { theme, toggleTheme } = useTheme();
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [retry, setRetry] = useState(0);
  const [year, setYear] = useState('All');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const contentRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const controller = new AbortController();
    setStatus('loading');
    loadPhotos(controller.signal)
      .then((items) => {
        if (controller.signal.aborted) return;
        setPhotos(items);
        setStatus('ready');
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          console.error(error);
          setStatus('error');
        }
      });
    return () => controller.abort();
  }, [retry]);

  useEffect(() => {
    if (status !== 'ready') return;
    const syncLocation = () => {
      const photo = photos.find((item) => item.id === readHash());
      setSelectedId(photo?.id ?? null);
      if (photo) {
        const savedYear = window.history.state?.zxGalleryYear;
        setYear((current) => {
          if (savedYear === 'All' || savedYear === photo.year) return savedYear;
          return current === 'All' || current === photo.year ? current : 'All';
        });
      }
    };
    syncLocation();
    window.addEventListener('hashchange', syncLocation);
    window.addEventListener('popstate', syncLocation);
    return () => {
      window.removeEventListener('hashchange', syncLocation);
      window.removeEventListener('popstate', syncLocation);
    };
  }, [photos, status]);

  const years = useMemo(() => ['All', ...Array.from(new Set(photos.map((photo) => photo.year).filter(Boolean))).sort((a, b) => b.localeCompare(a))], [photos]);
  const visible = useMemo(() => photos.filter((photo) => year === 'All' || photo.year === year), [photos, year]);
  const selectedIndex = selectedId ? visible.findIndex((photo) => photo.id === selectedId) : -1;
  const selected = selectedIndex >= 0 ? visible[selectedIndex] : null;
  const isOpen = Boolean(selected);

  useEffect(() => {
    const content = contentRef.current;
    if (!content || !isOpen) return;
    content.setAttribute('inert', '');
    return () => content.removeAttribute('inert');
  }, [isOpen]);

  const openPhoto = (photo: Photo) => {
    window.history.pushState({ ...window.history.state, zxGallery: true, zxGalleryYear: year }, '', `#${encodeURIComponent(photo.id)}`);
    setSelectedId(photo.id);
  };
  const closePhoto = useCallback(() => {
    setSelectedId(null);
    if (window.history.state?.zxGallery) {
      window.history.back();
    } else {
      window.history.replaceState(window.history.state, '', `${window.location.pathname}${window.location.search}`);
    }
  }, []);
  const stepPhoto = useCallback((direction: number) => {
    if (visible.length < 2 || selectedIndex < 0) return;
    const next = visible[(selectedIndex + direction + visible.length) % visible.length];
    window.history.replaceState({ ...window.history.state, zxGalleryYear: year }, '', `#${encodeURIComponent(next.id)}`);
    setSelectedId(next.id);
  }, [visible, selectedIndex, year]);

  return (
    <>
      <div ref={contentRef}>
        <a className="skip-link" href="#gallery-grid">Skip to photographs</a>
        <PointerGlow />
        <Navigation theme={theme} onThemeToggle={toggleTheme} page="photography" />
        <main className="gallery-page">
          <header className="gallery-hero">
            <div className="gallery-hero-shape gallery-hero-shape--one" aria-hidden="true" />
            <div className="gallery-hero-shape gallery-hero-shape--two" aria-hidden="true" />
            <div className="container gallery-hero-grid">
              <div>
                <div className="eyebrow"><span /> Zhaoyu Xing</div>
                <h1>Zhaoyu Xing's Photography</h1>
              </div>
              <div className="gallery-intro">
                <p>A collection of moments captured through my lens.</p>
                <div className="gallery-count"><strong>{status === 'ready' ? photos.length : '—'}</strong><span>photographs</span></div>
                <a href="/" className="text-link">Back to homepage <Icon name="arrow" /></a>
              </div>
            </div>
          </header>

          <section className="gallery-section" aria-labelledby="gallery-title">
            <div className="container">
              <div className="gallery-toolbar">
                <h2 id="gallery-title">All photographs</h2>
                <div className="year-filters" role="group" aria-label="Filter photographs by year">
                  {years.map((item) => (
                    <button key={item} type="button" className={year === item ? 'is-active' : ''} aria-pressed={year === item} onClick={() => setYear(item)}>{item}</button>
                  ))}
                </div>
              </div>
              <p className="screen-reader-only" role="status">{status === 'ready' ? `${visible.length} photographs shown${year === 'All' ? '' : ` from ${year}`}.` : ''}</p>
              {status === 'loading' && <div className="gallery-status" role="status"><span aria-hidden="true" /> Loading photographs…</div>}
              {status === 'error' && <div className="gallery-status gallery-status--error" role="alert">The photographs could not be loaded.<button className="button button--ghost" type="button" onClick={() => setRetry((value) => value + 1)}>Try again</button></div>}
              <div className="gallery-grid" id="gallery-grid" tabIndex={-1} aria-busy={status === 'loading'}>
                {status === 'ready' && visible.map((photo, index) => (
                  <Reveal key={photo.id} delay={(index % 6) * 35}>
                    <button
                      className={`gallery-card gallery-card--${(index % 7) + 1}`}
                      type="button"
                      onClick={() => openPhoto(photo)}
                      aria-haspopup="dialog"
                      aria-label={`View ${photo.title}${photo.caption ? `, ${photo.caption}` : ''}`}
                    >
                      <PhotoPicture photo={photo} eager={index < 4} sizes="(max-width: 680px) 94vw, (max-width: 1050px) 48vw, 32vw" />
                      <span className="gallery-card-shine" aria-hidden="true" />
                      <span className="gallery-card-caption"><strong>{photo.title}</strong><small>{photo.caption}</small></span>
                      <span className="gallery-card-number" aria-hidden="true">{String(index + 1).padStart(2, '0')}</span>
                    </button>
                  </Reveal>
                ))}
              </div>
              {status === 'ready' && !visible.length && <p className="gallery-status">No photographs to display.</p>}
            </div>
          </section>
        </main>
        <footer className="site-footer gallery-footer">
          <div className="container footer-grid"><a className="brand-mark brand-mark--footer" href="/" aria-label="Zhaoyu Xing — home">ZX<span>.</span></a><p>Zhaoyu Xing's Photography</p><div className="footer-links"><a href="/">Homepage</a><a href="mailto:zxing@nd.edu">Email</a><a href="https://github.com/ZhaoyuXingStat" target="_blank" rel="noreferrer">GitHub</a></div><p className="copyright">© <a href="mailto:zxing@nd.edu">Zhaoyu Xing</a></p></div>
        </footer>
      </div>
      {selected && <PhotoLightbox photo={selected} index={selectedIndex} count={visible.length} onClose={closePhoto} onStep={stepPhoto} />}
    </>
  );
}
