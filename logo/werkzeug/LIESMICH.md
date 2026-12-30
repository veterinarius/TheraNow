# Logo neu erzeugen

Python-Umgebung: `~/.venvs/website-bauen` (fonttools, brotli, playwright).

1. Schriftzug-Pfade aus den Original-Schriftdateien lesen (keine Formatumwandlung der Schrift, das verbietet die Lizenz). Erster Teil in General Sans, zweiter Teil in Telma (`logo/werkzeug/schriften/telma-500.woff2`, Fontshare FFL):
   `~/.venvs/website-bauen/bin/python -I logo/werkzeug/wordmark.py assets/fonts/general-sans-700.woff2 Thera > /tmp/wm.json`
   `~/.venvs/website-bauen/bin/python -I logo/werkzeug/wordmark.py logo/werkzeug/schriften/telma-500.woff2 Nah > /tmp/wm2.json`
   Ohne `wm2.json` entsteht ein Schriftzug aus einer Schrift. Größe und Abstand des zweiten Teils: `REL` und `GAP` in `build_logo.py`.
2. Logo-Familie schreiben (erstes Argument: Ordner mit `wm.json`):
   `~/.venvs/website-bauen/bin/python -I logo/werkzeug/build_logo.py /tmp logo/final TheraNah` (drittes Argument: Name, ergibt auch die Dateinamen)
3. App-Symbol als PNG:
   `~/.venvs/website-bauen/bin/python -I logo/werkzeug/png.py logo/final/app-symbol.svg logo/final/apple-touch-icon.png 180`

Formen des Zeichens (64er-Raster) stehen oben in `build_logo.py`.
