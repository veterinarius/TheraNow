import { defineConfig, loadEnv } from 'vite';
import { globSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { writeLocalLoader } from './scripts/lokal.js';

// Mehrseitige Website: jede HTML-Datei wird automatisch zum Einstiegspunkt.
// Ausnahme: dev.html (Testübersicht) gibt es nur im Entwicklungsserver.
const pages = globSync('**/*.html', {
  exclude: (p) => /^(node_modules|dist|public|supabase|\.impeccable|referenzen|recherche|archiv|logo)(\/|$)|^dev\.html$/.test(p),
});

// Klassische Skripte (ohne type="module") bündelt Vite nicht. Sie liegen in assets/, damit sie auch
// per Live Server oder Doppelklick laden, und werden beim Build unverändert mitkopiert.
const classicScripts = ['assets/password-toggle.js'];
const copyClassicScripts = {
  name: 'copy-classic-scripts',
  apply: 'build',
  generateBundle() {
    for (const fileName of classicScripts) {
      this.emitFile({ type: 'asset', fileName, source: readFileSync(resolve(fileName)) });
    }
  },
};

// assets/lokal.js lässt die Seiten auch über Live Server und per Doppelklick laufen (siehe scripts/lokal.js).
// Hier wird die Datei aktuell gehalten; in den von Vite ausgelieferten Seiten wird sie nicht gebraucht.
const localLoader = {
  name: 'local-loader',
  buildStart() {
    writeLocalLoader();
  },
  configureServer(server) {
    const update = (file) => {
      if (/[\\/]assets[\\/][^\\/]+\.js$/.test(file) && !file.endsWith('lokal.js')) writeLocalLoader();
    };
    server.watcher.on('add', update).on('change', update).on('unlink', update);
  },
  transformIndexHtml: {
    order: 'pre',
    handler: (html) => html.replace(/[ \t]*<script src="[./]*assets\/lokal\.js"><\/script>\r?\n?/, ''),
  },
};

// Nur im Entwicklungsserver: gibt die Demo-Konten aus .env.demo an dev.html (Anmelden per Klick).
// Andere Websites und andere lokale Ports bekommen keine Antwort.
const demoAccounts = {
  name: 'demo-accounts',
  apply: 'serve',
  configureServer(server) {
    server.middlewares.use('/__demo-konten', (req, res) => {
      if (req.headers['sec-fetch-site'] !== 'same-origin') {
        res.statusCode = 403;
        res.end();
        return;
      }
      const env = loadEnv('demo', server.config.root, 'DEMO_');
      const account = (name) => {
        const email = env[`DEMO_${name}_EMAIL`];
        const password = env[`DEMO_${name}_PASSWORD`];
        return email && password ? { email, password } : null;
      };
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Cache-Control', 'no-store');
      res.end(JSON.stringify({ patient: account('PATIENT'), practice: account('PRAXIS'), admin: account('ADMIN') }));
    });
  },
};

export default defineConfig({
  plugins: [localLoader, copyClassicScripts, demoAccounts],
  // Fester Port: Supabase erlaubt Rücksprünge aus E-Mails nur auf localhost:5173.
  server: { port: 5173, strictPort: true },
  // Relative Pfade, damit der Build auch in einem Unterordner funktioniert.
  base: './',
  build: {
    rollupOptions: {
      input: Object.fromEntries(pages.map((p) => [p.replace(/\.html$/, ''), resolve(p)])),
    },
  },
});
