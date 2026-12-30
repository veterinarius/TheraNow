# Logo neu erzeugen

Python-Umgebung: `~/.venvs/website-bauen` (fonttools, brotli, playwright).

1. Schriftzug-Pfade aus der Original-Schriftdatei lesen (keine Formatumwandlung der Schrift, das verbietet die Lizenz):
   `~/.venvs/website-bauen/bin/python -I logo/werkzeug/wordmark.py assets/fonts/general-sans-700.woff2 TheraNah > /tmp/wm.json`
2. Logo-Familie schreiben (erstes Argument: Ordner mit `wm.json`):
   `~/.venvs/website-bauen/bin/python -I logo/werkzeug/build_logo.py /tmp logo/final TheraNah` (drittes Argument: Name, ergibt auch die Dateinamen)
3. App-Symbol als PNG:
   `~/.venvs/website-bauen/bin/python -I logo/werkzeug/png.py logo/final/app-symbol.svg logo/final/apple-touch-icon.png 180`

Formen des Zeichens (64er-Raster) stehen oben in `build_logo.py`.
