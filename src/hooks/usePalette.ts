import { useEffect, useState } from 'react';
export const palettes = [{ id: 'paper', name: 'Paper' }, { id: 'sage', name: 'Sage' }, { id: 'mist', name: 'Mist' }] as const;
export type Palette = typeof palettes[number]['id'];
export function usePalette() {
  const [palette, setPalette] = useState<Palette>(() => {
    try { const saved = localStorage.getItem('zx-palette'); return palettes.some(p => p.id === saved) ? saved as Palette : 'paper'; } catch { return 'paper'; }
  });
  useEffect(() => { document.documentElement.dataset.palette = palette; try { localStorage.setItem('zx-palette', palette); } catch {} }, [palette]);
  return { palette, setPalette };
}
