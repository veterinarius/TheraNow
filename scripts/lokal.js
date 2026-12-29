// Erzeugt assets/lokal.js, damit alle Seiten auch ohne Vite laufen: über Live Server und per Doppelklick
// bzw. `open` (file://). Läuft automatisch bei `npm run dev` und `npm run build`, einzeln mit `npm run lokal`.
//
// lokal.js enthält das Supabase-Paket und die öffentlichen Werte aus .env (deshalb nicht im Repository)
// und lenkt die Importe der Seiten per Import-Map um:
// - Live Server: nur assets/supabase.js, alles andere kommt frisch aus den echten Dateien.
// - file://: alle Module aus assets/, weil Browser dort keine Modul-Dateien laden.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadEnv } from 'vite';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const target = resolve(root, 'assets/lokal.js');

/** Wird unverändert in lokal.js geschrieben und läuft im Browser. */
function installImportMap(modules) {
  const base = new URL('.', document.currentScript.src).href;
  const names = location.protocol === 'file:' ? Object.keys(modules) : ['supabase.js'];
  const imports = {};
  for (const name of names) {
    const code = modules[name]
      .replace(/(from\s*|import\s*)(['"])\.\/([\w-]+\.js)\2/g, (_, keyword, quote, file) => keyword + JSON.stringify(base + file))
      .replace(/\bimport\.meta\.url\b/g, JSON.stringify(base + name));
    imports[base + name] = 'data:text/javascript;charset=utf-8,' + encodeURIComponent(code);
  }
  const map = document.createElement('script');
  map.type = 'importmap';
  map.textContent = JSON.stringify({ imports });
  document.currentScript.after(map);
}

/** Schreibt assets/lokal.js neu, falls sich etwas geändert hat. Gibt false zurück, wenn .env fehlt. */
export function writeLocalLoader() {
  const env = loadEnv('development', root, 'VITE_SUPABASE_');
  const url = env.VITE_SUPABASE_URL;
  const key = env.VITE_SUPABASE_ANON_KEY;
  if (!url || !key) return false;

  const modules = {};
  for (const name of readdirSync(resolve(root, 'assets')).sort()) {
    if (!name.endsWith('.js') || name === 'lokal.js') continue;
    const code = readFileSync(resolve(root, 'assets', name), 'utf8');
    if (/^\s*(import|export)\b/m.test(code)) modules[name] = code;
  }
  modules['supabase.js'] = `export const supabase = globalThis.supabase.createClient(${JSON.stringify(url)}, ${JSON.stringify(key)});`;

  const library = readFileSync(resolve(root, 'node_modules/@supabase/supabase-js/dist/umd/supabase.js'), 'utf8');
  const output = `// Automatisch erzeugt von scripts/lokal.js. Nicht bearbeiten.\n${library}\n;(${installImportMap})(${JSON.stringify(modules)});\n`;
  if (!existsSync(target) || readFileSync(target, 'utf8') !== output) writeFileSync(target, output);
  return true;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  if (writeLocalLoader()) {
    console.log('assets/lokal.js ist aktuell.');
  } else {
    console.error('In .env fehlen VITE_SUPABASE_URL oder VITE_SUPABASE_ANON_KEY (siehe .env.example).');
    process.exitCode = 1;
  }
}
