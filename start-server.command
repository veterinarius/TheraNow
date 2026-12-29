#!/bin/bash
# Startet TheraNow lokal und öffnet die Testübersicht (http://localhost:5173/dev.html).
# Doppelklick im Finder oder im Terminal: open start-server.command
# Fenster offen lassen, solange du testest; mit Ctrl+C beenden.
cd "$(dirname "$0")" || exit 1
PORT=5173
URL="http://localhost:$PORT/dev.html"

if lsof -iTCP:$PORT -sTCP:LISTEN >/dev/null 2>&1; then
    if curl -s -m 5 "$URL" | grep -q "TheraNow Testübersicht"; then
        echo "TheraNow läuft bereits – öffne nur die Seite."
        open "$URL"
        exit 0
    fi
    echo "Port $PORT ist von einem anderen Programm belegt. Bitte beende es und starte erneut."
    exit 1
fi

if ! command -v npm >/dev/null 2>&1; then
    echo "Node.js fehlt. Bitte Version 22 oder neuer installieren: https://nodejs.org"
    exit 1
fi
if [ ! -f .env ]; then
    echo "Die Datei .env fehlt. Bitte .env.example nach .env kopieren und ausfüllen."
    exit 1
fi
if [ ! -d node_modules ]; then
    echo "Die Pakete fehlen. Bitte einmal in diesem Ordner ausführen: npm install"
    exit 1
fi

echo "TheraNow startet auf $URL (beenden mit Ctrl+C)"
exec npm run dev -- --open /dev.html
