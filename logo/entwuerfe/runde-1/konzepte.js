// Jedes Konzept: Zeichen in 64er-Raster. Farben: P = Hauptton, D = dunkler Ton, A = heller Ton.
// Bei "mono" werden alle Töne zu currentColor.
window.KONZEPTE = [
 { id:'A', name:'Bewegungsbogen', idee:'Ein Bogen, der dünn beginnt und kräftig wird, wie ein Arm, der sich streckt. Der Punkt ist der Kopf und zugleich das „Jetzt“.',
   svg:(P,D,A)=>`<path d="M9 50 C 13 25, 40 14, 56 33 C 44 25, 23 30, 9 50 Z" fill="${P}"/><circle cx="47" cy="14" r="6.5" fill="${D}"/>` },
 { id:'B', name:'Lücke im Kalender', idee:'Ein Raster aus Terminen, eins davon ist frei und wird zum Punkt: die Lücke, die gefüllt wird.',
   svg:(P,D,A)=>[0,1,2].flatMap(r=>[0,1,2].map(c=>{const x=8+c*17,y=8+r*17; return (r===1&&c===2)?`<circle cx="${x+7}" cy="${y+7}" r="8" fill="${D}"/>`:`<rect x="${x}" y="${y}" width="14" height="14" rx="4" fill="${P}" opacity="${(r+c)%2?1:.55}"/>`})).join('') },
 { id:'C', name:'Uhr mit Haken', idee:'Ein Zifferblatt, dessen Zeiger einen Haken bilden: Termin gefunden, bestätigt.',
   svg:(P,D,A)=>`<circle cx="32" cy="32" r="23" fill="none" stroke="${P}" stroke-width="7"/><path d="M21 33 L29 41 L44 22" fill="none" stroke="${D}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>` },
 { id:'D', name:'tn-Ligatur', idee:'Kleines t und n aus einem Zug, die Buchstaben von „Thera“ und „Now“ hängen zusammen.',
   svg:(P,D,A)=>`<path d="M19 10 V42 Q19 52 29 52" fill="none" stroke="${P}" stroke-width="8" stroke-linecap="round"/><path d="M10 23 H29" stroke="${P}" stroke-width="8" stroke-linecap="round"/><path d="M37 52 V32 Q37 23 46 23 Q55 23 55 32 V52" fill="none" stroke="${D}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>` },
 { id:'E', name:'Gelenk', idee:'Zwei Glieder und ein Gelenk, leicht gebeugt nach oben: Beweglichkeit, um die es in der Therapie geht.',
   svg:(P,D,A)=>`<path d="M13 51 L29 32" stroke="${P}" stroke-width="11" stroke-linecap="round"/><path d="M29 32 L53 21" stroke="${P}" stroke-width="11" stroke-linecap="round" opacity=".6"/><circle cx="29" cy="32" r="8.5" fill="${D}"/>` },
 { id:'F', name:'Ort und Zeit', idee:'Eine Ortsmarke mit einem Viertel Zifferblatt: in der Nähe, zur passenden Zeit.',
   svg:(P,D,A)=>`<path d="M32 59 C 32 59 11 39 11 26 A21 21 0 0 1 53 26 C 53 39 32 59 32 59 Z" fill="${P}"/><circle cx="32" cy="26" r="12" fill="${A}"/><path d="M32 26 V14 A12 12 0 0 1 44 26 Z" fill="${D}"/>` },
 { id:'G', name:'Aufrichtung', idee:'Drei Segmente, die nach rechts oben wachsen, wie eine Wirbelsäule, die sich aufrichtet. Eher schwach: wirkt wie ein Diagramm.',
   svg:(P,D,A)=>`<rect x="10" y="44" width="30" height="10" rx="5" fill="${P}" opacity=".5"/><rect x="17" y="30" width="30" height="10" rx="5" fill="${P}" opacity=".75"/><rect x="24" y="16" width="30" height="10" rx="5" fill="${P}"/><circle cx="54" cy="47" r="6" fill="${D}"/>` },
 { id:'H', name:'T mit Schwung', idee:'Das bisherige T weiterentwickelt: der Querbalken wird zum Bogen, der Punkt rechts ist das „Now“.',
   svg:(P,D,A)=>`<path d="M8 22 C 18 13, 32 13, 44 19 C 32 17, 20 19, 8 22 Z" fill="${P}"/><path d="M27 19 V50" stroke="${P}" stroke-width="9" stroke-linecap="round"/><circle cx="51" cy="21" r="6.5" fill="${D}"/>` },
 { id:'I', name:'Tagesbogen', idee:'Ein Bogen wie der Lauf der Sonne, ein Abschnitt hervorgehoben: Vormittag, Nachmittag, Abend. Eher schwach: ähnelt Wetter-Apps.',
   svg:(P,D,A)=>`<path d="M8 46 A24 24 0 0 1 56 46" fill="none" stroke="${P}" stroke-width="7" stroke-linecap="round" opacity=".45"/><path d="M32 22 A24 24 0 0 1 52.8 34" fill="none" stroke="${D}" stroke-width="7" stroke-linecap="round"/><rect x="6" y="50" width="52" height="7" rx="3.5" fill="${P}"/>` },
];
