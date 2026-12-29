// Runde 2: Konzept H „T mit Schwung“ in fünf Varianten. P = Hauptton, D = dunkler Ton, K = Ausspar-Farbe (Hintergrund).
window.KONZEPTE = [
 { id:'H', name:'Ausgangspunkt (Runde 1)', idee:'Zum Vergleich. Der Punkt schwebt neben dem Balken und wirkt wie ein Versehen.',
   svg:(P,D,K)=>`<path d="M8 22 C 18 13, 32 13, 44 19 C 32 17, 20 19, 8 22 Z" fill="${P}"/><path d="M27 19 V50" stroke="${P}" stroke-width="9" stroke-linecap="round"/><circle cx="51" cy="21" r="6.5" fill="${D}"/>` },
 { id:'H1', name:'Schwung endet im Punkt', idee:'Der Querbalken wird nach rechts kräftiger und läuft in den Punkt hinein. Eine Bewegung, die ankommt: „jetzt“.',
   svg:(P,D,K)=>`<path d="M7 25 C 18 15, 33 12.5, 47 15.5 L 47 24.5 C 33 20.5, 19 21, 7 25 Z" fill="${P}"/><path d="M26 19 V51" stroke="${P}" stroke-width="10" stroke-linecap="round"/><circle cx="49" cy="20" r="8.5" fill="${D}"/>` },
 { id:'H2', name:'In Bewegung', idee:'Der Fuß des T schwingt nach rechts aus, der Punkt fliegt dem Bogen voraus. Wirkt wie eine Figur, die sich streckt.',
   svg:(P,D,K)=>`<path d="M7 26 C 17 16, 31 13, 44 16 C 31 18, 19 20, 7 26 Z" fill="${P}"/><path d="M25 18.5 V42 Q25 52 35 52 H39" fill="none" stroke="${P}" stroke-width="9.5" stroke-linecap="round" stroke-linejoin="round"/><circle cx="52" cy="13" r="7" fill="${D}"/>` },
 { id:'H3', name:'Kräftig, zweifarbig', idee:'Breitere Formen, damit es auch mit 16 Pixeln trägt. Balken heller, Stamm und Punkt dunkler. Der Punkt sitzt auf Höhe des Balkens.',
   svg:(P,D,K)=>`<path d="M6 24 C 18 13, 33 11, 46 14 L 46 25 C 33 21, 18 21, 6 24 Z" fill="${P}" opacity=".62"/><path d="M26 18 V51" stroke="${P}" stroke-width="12" stroke-linecap="round"/><circle cx="53.5" cy="19.5" r="6.5" fill="${D}"/>` },
 { id:'H4', name:'Ausgespart im Feld', idee:'Das Zeichen ist selbst ein Feld, T und Punkt sind ausgespart. Ist automatisch App-Symbol und Favicon, bleibt nah am bisherigen Logo.',
   self:true,
   svg:(P,D,K)=>`<rect x="2" y="2" width="60" height="60" rx="15" fill="${P}"/><path d="M11 25 C 21 16, 33 14, 44 17 L 44 25 C 33 21.5, 21 22, 11 25 Z" fill="${K}"/><path d="M27 20 V50" stroke="${K}" stroke-width="9" stroke-linecap="round"/><circle cx="48.5" cy="21" r="6.5" fill="${K}"/>` },
 { id:'H5', name:'Kleines t im Takt', idee:'Ein kleines t mit runder Ferse. Balken und Punkt liegen auf einer Linie, wie „t–·“: ein Rhythmus statt eines losen Punkts.',
   svg:(P,D,K)=>`<path d="M22 10 V42 Q22 52 32 52 H35" fill="none" stroke="${P}" stroke-width="9.5" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 26 C 18 21, 30 20, 41 21.5 L 41 28 C 30 27, 18 27.5, 8 26 Z" fill="${P}"/><circle cx="51" cy="25" r="6.5" fill="${D}"/>` },
];
