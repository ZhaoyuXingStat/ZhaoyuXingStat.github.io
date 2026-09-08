import { defineConfig } from 'vite';
import profile from './content/profile.json' with { type: 'json' };
const escapeHtml = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
export default defineConfig({
  base: '/',
  plugins: [{
    name: 'profile-metadata',
    transformIndexHtml(html) {
      const values: Record<string, string> = { NAME: profile.name, CHINESE_NAME: profile.chineseName, DESCRIPTION: profile.description, WEBSITE: profile.links.website.replace(/\/$/, '') };
      return html.replace(/__ZX_(NAME|CHINESE_NAME|DESCRIPTION|WEBSITE)__/g, (_, key: string) => escapeHtml(values[key]));
    },
  }],
  build: {
    rollupOptions: { input: { home: 'index.html', photography: 'photography/index.html' } },
  },
});
