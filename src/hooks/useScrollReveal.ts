import { useEffect } from 'react';

// Animate only on first entry. Content stays visible by default, including
// during anchor jumps, keyboard focus and unsupported browser fallbacks.
const targets = [
  '.section-heading', '.research-intro', '.research-card', '.publication',
  '.teaching-card', '.talk-list article', '.featured-photo', '.gallery-card',
].join(',');

export function useScrollReveal() {
  useEffect(() => {
    const root = document.getElementById('root');
    if (!root || !('IntersectionObserver' in window)) return;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)');
    const observer = new IntersectionObserver(entries => {
      for (const { isIntersecting, target } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        if (!reduced.matches) target.classList.add('entered');
      }
    });
    const watch = (node: Element) => {
      if (node.matches(targets)) observer.observe(node);
      node.querySelectorAll(targets).forEach(el => observer.observe(el));
    };
    watch(root);
    // Gallery images arrive after fetch; filtering also mounts fresh rows.
    const changes = new MutationObserver(records => {
      for (const record of records) {
        record.addedNodes.forEach(node => { if (node instanceof Element) watch(node); });
        record.removedNodes.forEach(node => {
          if (!(node instanceof Element) || node.isConnected) return;
          observer.unobserve(node);
          node.querySelectorAll(targets).forEach(el => observer.unobserve(el));
        });
      }
    });
    changes.observe(root, { childList: true, subtree: true });
    return () => { changes.disconnect(); observer.disconnect(); };
  }, []);
}
