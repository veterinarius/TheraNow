import json, sys, os
S, OUT = sys.argv[1], sys.argv[2]
NAME = sys.argv[3] if len(sys.argv) > 3 else 'TheraNah'
SLUG = NAME.lower()
wm = json.load(open(f'{S}/wm.json'))
BAR  = 'M7 25C18 15 33 12.5 47 15.5L47 24.5C33 20.5 19 21 7 25Z'
STEM = '<rect x="21" y="14" width="10" height="42" rx="5"/>'
DOT  = (49, 20, 8.5)
def mark(c1, c2):
    return (f'<g fill="{c1}"><path d="{BAR}"/>{STEM}</g>'
            f'<circle cx="{DOT[0]}" cy="{DOT[1]}" r="{DOT[2]}" fill="{c2}"/>')
# Schriftzug: Versalhöhe 25 Einheiten (Zeichen ca. 1,8-mal so hoch), Grundlinie mittig zum Zeichen
cap = 25; s = cap / wm["capHeight"]; base = 46.25; tx = 75.5
# Optionaler zweiter Teil (wm2.json): eigene Schrift und Farbe, z. B. „Nah“ in Telma
wm2 = json.load(open(f'{S}/wm2.json')) if os.path.exists(f'{S}/wm2.json') else None
REL = 1.05   # Schriftgröße des zweiten Teils relativ zum ersten (em zu em)
GAP = 0.012  # Abstand in em des ersten Teils
if wm2:
    em1 = wm['upm'] * s
    s2 = REL * em1 / wm2['upm']
    tx2 = tx + wm['advance'] * s + GAP * em1
def word(c, c2=None):
    out = f'<path transform="translate({tx} {base}) scale({s:.6f})" d="{wm["d"]}" fill="{c}"/>'
    if wm2:
        out += f'<path transform="translate({tx2:.3f} {base}) scale({s2:.6f})" d="{wm2["d"]}" fill="{c2 or c}"/>'
    return out
right = (tx2 + wm2['advance'] * s2) if wm2 else (tx + wm['advance'] * s)
pad = 4
vb_lock = f'{7-pad} {11.5-pad} {right-7+2*pad:.2f} {56-11.5+2*pad}'
vb_mark = f'{7-pad} {11.5-pad} {57.5-7+2*pad} {56-11.5+2*pad}'
def svg(vb, inner, title):
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="{vb}" role="img" aria-label="{title}"><title>{title}</title>{inner}</svg>\n'
G, D, N, W = '#0c7f6d', '#17302c', '#5fd3b8', '#ffffff'
var = {'farbig':(G,D,D,G), 'negativ':(N,W,W,N), 'mono-dunkel':(D,D,D,D), 'mono-hell':(W,W,W,W)}
for k,(c1,c2,ct,ct2) in var.items():
    open(f'{OUT}/{SLUG}-logo-{k}.svg','w').write(svg(vb_lock, mark(c1,c2)+word(ct,ct2), NAME))
    open(f'{OUT}/{SLUG}-zeichen-{k}.svg','w').write(svg(vb_mark, mark(c1,c2), NAME))
# Favicon: eigenes, vereinfachtes Badge (dickere Spitze, kräftigerer Stamm, Punkt verschmilzt)
fav = (f'<rect width="64" height="64" rx="14" fill="{G}"/>'
       f'<g fill="{W}" transform="translate(-1.5 -1.5)">'
       '<path d="M9 26.5C19 16.5 33 13.5 46 16L46 27C33 23 20 23.5 9 30.5Z"/>'
       '<rect x="21" y="18" width="12" height="38" rx="6"/><circle cx="49" cy="21.5" r="9.5"/></g>')
open(f'{OUT}/favicon.svg','w').write(svg('0 0 64 64', fav, NAME))
# App-Symbol (quadratisch, iOS rundet selbst)
app = (f'<rect width="64" height="64" fill="{G}"/><g transform="translate(32 32) scale(.78) translate(-32.25 -33.75)">{mark(W,W)}</g>')
open(f'{OUT}/app-symbol.svg','w').write(svg('0 0 64 64', app, NAME))
print('ok', vb_lock)
