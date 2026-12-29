import { defineConfig } from 'vite';
import { globSync } from 'node:fs';
import { resolve } from 'node:path';

// Mehrseitige Website: jede HTML-Datei wird automatisch zum Einstiegspunkt.
const pages = globSync('**/*.html', {
  exclude: (p) => /^(node_modules|dist|public|supabase|\.impeccable|referenzen|recherche|archiv|logo)(\/|$)/.test(p),
});

export default defineConfig({
  // Relative Pfade, damit der Build auch in einem Unterordner funktioniert.
  base: './',
  build: {
    rollupOptions: {
      input: Object.fromEntries(pages.map((p) => [p.replace(/\.html$/, ''), resolve(p)])),
    },
  },
});
