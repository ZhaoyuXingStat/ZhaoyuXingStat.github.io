import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import GalleryApp from './GalleryApp';
import './styles.css';
import './reading.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <GalleryApp />
  </StrictMode>,
);
