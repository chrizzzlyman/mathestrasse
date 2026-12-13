/* Mathehaus 12 (blau mit rotem Dach): Ich subtrahiere halbschriftlich mit leichten Zahlen bis 1000.
 * Beim ersten Besuch eines Zimmers kommen die Aufgaben aus dem Booklet (erst === true),
 * bei jeder Wiederholung werden neue Zahlen gewürfelt. Es gibt nie einen Hunderterübergang.
 * Wie im Booklet wird es von Zwerg und Riese über das Zerlegen und die Schritte bis zu den Platzhaltern schwieriger.
 * Der Subtrahend hat in den Schritt-Zimmern zwei Ziffern (HZE − ZE, leichter) oder drei (HZE − HZE):
 * im 1. Stock überwiegt HZE − ZE (etwa 70 %), im Dachgeschoss HZE − HZE (etwa 75 %). Das Erdgeschoss übt Einer-Subtrahenden. */
(function (global) {
  'use strict';
  const MH = global.MH;
  const L = MH.logik;

  const wiederhole = (n, f) => Array.from({ length: n }, (_, i) => f(i));
  const imHeft = (liste, zufall, anzahl) => liste.concat(wiederhole(anzahl - liste.length, zufall));
  // Ein Zimmer mit n Aufgaben, davon zw mit zweistelligem Subtrahenden (HZE − ZE); die leichteren stehen vorn.
  // Beim ersten Besuch stehen für die Aufgaben mit dreistelligem Subtrahenden (HZE − HZE) die Booklet-Aufgaben (heft).
  const gemischt = (n, zw, neu, heft = []) => [
    ...wiederhole(zw, () => neu(true)),
    ...imHeft(heft.slice(0, n - zw), () => neu(false), n - zw),
  ];

  // Zwerg, Riese und noch ein Riese mit denselben Einern: [7, 37, 537] − 4
  const zwerge = (zahlen, b) => ({ art: 'zwergriese', zeilen: zahlen.map((a) => ({ a, b })), frage: 'Z' });
  const stachel = (a, bs) => ({ art: 'stachel', a, bs });
  const zerlege = (a, b) => ({ art: 'zerlegen', a, b });
  const vorher = (a, b) => ({ art: 'vorhersage', a, b });
  const schritte = (material) => (text) => {
    const [a, b] = text.split('-').map(Number);
    return { art: 'schritte', material, a, b, mit: L.schrittFolge(a, b).mit };
  };
  const bogen = (text) => {
    const [a, b] = text.split('-').map(Number);
    return L.halbBogen({ a, b, mit: L.schrittFolge(a, b).mit });
  };
  const rennen = (text) => {
    const [a, b] = text.split('-').map(Number);
    return L.halbRennauto({ a, b, mit: L.schrittFolge(a, b).mit });
  };
  // a − □ = c: gesucht ist, was abgezogen wird
  const luecke = (a, c) => ({ a, op: '-', b: a - c, luecke: 'b' });
  const paeckchen = (...paare) => ({ art: 'paeckchen', zeilen: paare.map(([a, c]) => luecke(a, c)) });
  const kette = (mit) => (text) => { const [a, b] = text.split('-').map(Number); return { art: 'kette', a, b, mit }; };
  const tresor = (a, c) => ({ art: 'tresor', a, b: a - c, c });

  MH.haus({
    nummer: 12,
    titel: 'Halbschriftlich minus',
    untertitel: 'Ich subtrahiere halbschriftlich mit leichten Zahlen bis 1000.',
    // Wie auf dem Deckblatt: rotes Dach, kräftig blaue Wände und blaues Nummernschild
    farbe: { dach: '#e8321f', wand: '#4a98ee', hell: '#e3f0ff', akzent: '#1a73d9', rand: '#1a73d9', schatten: '#07264f', ring: 'tiefblau' },

    // Die Liste vom Deckblatt des Booklets
    koennen: [
      { text: 'Ich rechne Zwerg- und Riesenaufgaben.', raeume: ['zwerg-riese', 'riesen-ballons', 'raetselwort'] },
      { text: 'Ich zerlege den Subtrahenden.', raeume: ['zerlegen'] },
      { text: 'Ich erkenne Stachelaufgaben.', raeume: ['stachel', 'zehner-frage', 'ohne-oder-mit'] },
      { text: 'Ich subtrahiere ohne Zerlegung.', raeume: ['legen-ohne', 'schritte-ohne', 'schritt-ballons', 'kette'] },
      { text: 'Ich subtrahiere mit Zerlegung.', raeume: ['legen-mit', 'schritte-mit', 'mit-ballons', 'route', 'geschichten'] },
      { text: 'Ich löse Platzhalteraufgaben.', raeume: ['platzhalter', 'platzhalter-legen', 'tresor'] },
    ],

    // Besondere Abzeichen dieses Hauses: alle genannten Zimmer mit 3 Sternen
    abzeichen: [
      { id: 'stachel', titel: 'Stachel-Experte', text: '3 Sterne in „Zerlegen“, „Stachelaufgaben“, „Ändert sich der Zehner?“ und „Mit oder ohne?“.', bild: 'high-voltage', raeume: ['zerlegen', 'stachel', 'zehner-frage', 'ohne-oder-mit'] },
      { id: 'schritte', titel: 'Schritt-Profi', text: '3 Sterne in allen Zimmern, in denen du in Schritten rechnest.', bild: 'ladder', raeume: ['legen-ohne', 'schritte-ohne', 'kette', 'legen-mit', 'schritte-mit', 'route'] },
      { id: 'raetsel', titel: 'Rätselmeister', text: '3 Sterne in „Lösungswort“, „Tresor knacken“ und „Rechengeschichten“.', bild: 'old-key', raeume: ['raetselwort', 'tresor', 'geschichten'] },
    ],

    etagen: [
      {
        name: 'Erdgeschoss', stufe: 'leicht',
        raeume: [
          {
            id: 'zwerg-riese', bild: 'artist-palette', titel: 'Zwerg und Riese', auftrag: 'Rechne Zwerg und Riesen!',
            aufgaben: (erst) => (erst
              ? [zwerge([7, 37, 537], 4), zwerge([8, 48, 648], 5), zwerge([9, 99, 999], 7), zwerge([1, 61, 161], 0), zwerge([5, 35, 235], 3)]
              : wiederhole(5, () => L.zwergRiese())),
          },
          {
            id: 'riesen-ballons', bild: 'balloon', titel: 'Riesen-Ballons', auftrag: 'Lass den richtigen Ballon platzen!',
            aufgaben: () => wiederhole(7, () => L.ballonZwerg()),
          },
          {
            id: 'zerlegen', bild: 'brick', titel: 'Zerlegen', auftrag: 'Zerlege und rechne!',
            aufgaben: (erst) => imHeft(erst ? [zerlege(243, 8), zerlege(491, 3), zerlege(812, 5)] : [], () => L.zerlegAufgabe(), 5),
          },
          {
            id: 'stachel', bild: 'high-voltage', titel: 'Stachelaufgaben', auftrag: 'Kreuze die Stachelaufgaben an!',
            aufgaben: (erst) => imHeft(erst
              ? [stachel(122, [1, 2, 3]), stachel(216, [7, 8, 5]), stachel(346, [5, 7, 6]), stachel(734, [3, 9, 7])] : [],
            () => L.stachelGruppe(), 4),
          },
          {
            id: 'raetselwort', bild: 'input-latin-letters', titel: 'Lösungswort', auftrag: 'Rechne und finde das Lösungswort!',
            aufgaben: () => wiederhole(3, () => L.loesungswort()),
          },
        ],
      },
      {
        name: '1. Stock', stufe: 'mittel',
        raeume: [
          {
            id: 'zehner-frage', bild: 'eyes', titel: 'Ändert sich der Zehner?', auftrag: 'Verändert sich der Zehner? Dann rechne!',
            aufgaben: (erst) => (erst
              ? [vorher(122, 3), vorher(122, 2), vorher(216, 7), vorher(346, 6), vorher(734, 3), vorher(734, 9)]
              : L.misch([true, true, true, false, false, false]).map((s) => L.vorhersage(s))),
          },
          {
            id: 'legen-ohne', bild: 'Z', titel: 'Lege in Schritten', auftrag: 'Lege und rechne in der Schrittfolge!',
            aufgaben: (erst) => gemischt(4, 3, (zw) => L.schritte(false, true, zw), erst ? ['246-123'].map(schritte(true)) : []),
          },
          {
            id: 'schritte-ohne', bild: 'ladder', titel: 'Schritt für Schritt', auftrag: 'Rechne in Schritten ohne Zerlegung!',
            aufgaben: (erst) => gemischt(4, 3, (zw) => L.schritte(false, false, zw), erst ? ['835-312'].map(schritte(false)) : []),
          },
          {
            // Kennung bleibt „schritt-ballons“, damit der Fortschritt der Kinder erhalten bleibt; gespielt wird mit Rennautos
            id: 'schritt-ballons', bild: 'racing-car', titel: 'Rennauto', auftrag: 'Lass das richtige Auto losfahren!',
            aufgaben: (erst) => gemischt(7, 5, (zw) => L.rennautoSchritte(false, zw), erst ? ['326-113', '785-364'].map(rennen) : []),
          },
          {
            id: 'schritt-fehler', bild: 'detective', titel: 'Friedas Schritte', auftrag: 'Welche Rechnungen von Frieda sind falsch?',
            // zwölf Rechnungen, davon neun mit zweistelligem Subtrahenden
            aufgaben: () => [4, 3, 2].map((zw) => L.friedaHalb(false, zw)),
          },
          {
            id: 'ohne-oder-mit', bild: 'balance-scale', titel: 'Mit oder ohne?', auftrag: 'Brauchst du eine Zerlegung?',
            aufgaben: () => {
              const zw = L.zweistellige(7, 5);
              return L.misch([true, true, true, false, false, false, L.eins([true, false])]).map((m, i) => L.zerlegungswahl(m, zw[i]));
            },
          },
          {
            id: 'kette', bild: 'link', titel: 'Rechenkette', auftrag: 'Ordne die Rechenschritte!',
            aufgaben: (erst) => [L.kette(false, true), L.kette(false, true), L.kette(true, true), erst ? kette(true)('452-235') : L.kette(true, false)],
          },
        ],
      },
      {
        name: 'Dachgeschoss', stufe: 'schwer',
        raeume: [
          {
            id: 'legen-mit', bild: 'package', titel: 'Lege mit Zerlegung', auftrag: 'Lege und rechne mit Zerlegung!',
            aufgaben: (erst) => gemischt(4, 1, (zw) => L.schritte(true, true, zw), erst ? ['231-122', '452-235'].map(schritte(true)) : []),
          },
          {
            id: 'schritte-mit', bild: 'rocket', titel: 'Schritte mit Zerlegung', auftrag: 'Rechne in Schritten mit Zerlegung!',
            aufgaben: (erst) => gemischt(4, 1, (zw) => L.schritte(true, false, zw), erst ? ['453-235', '871-349', '835-517'].map(schritte(false)) : []),
          },
          {
            // Kennung bleibt „mit-ballons“, damit der Fortschritt der Kinder erhalten bleibt; gespielt wird Bogenschießen
            id: 'mit-ballons', bild: 'bow-and-arrow', titel: 'Bogenschießen', auftrag: 'Schieße auf das richtige Ergebnis!',
            aufgaben: (erst) => gemischt(7, 2, (zw) => L.bogenSchritte(true, zw), erst ? ['485-326', '622-514', '837-429', '748-539'].map(bogen) : []),
          },
          {
            id: 'platzhalter', bild: 'puzzle-piece', titel: 'Platzhalter', auftrag: 'Welche Zahl wird abgezogen?',
            aufgaben: (erst) => (erst
              ? [
                paeckchen([342, 131], [234, 122], [537, 222], [657, 315]),
                paeckchen([944, 31], [699, 466], [892, 60]),
                L.platzPaeckchen(4, 2),
                L.platzPaeckchen(4, 2),
              ]
              : wiederhole(4, () => L.platzPaeckchen(4, 1))),
          },
          {
            id: 'platzhalter-legen', bild: 'magnifying-glass-tilted-left', titel: 'Platzhalter legen', auftrag: 'Wie musst du abziehen? Lege mit Material!',
            aufgaben: (erst) => gemischt(4, 1, (zw) => L.legeLuecke(zw),
              erst ? [{ art: 'legeluecke', a: 342, b: 211 }, { art: 'legeluecke', a: 748, b: 424 }] : []),
          },
          {
            id: 'route', bild: 'round-pushpin', titel: 'Raketenroute', auftrag: 'Baue die Route zum Ziel!',
            aufgaben: () => [L.route(false, true), L.route(false, false), L.route(true, false), L.route(true, false), L.route(true, false)],
          },
          {
            id: 'tresor', bild: 'old-key', titel: 'Tresor knacken', auftrag: 'Knacke den Tresor!',
            aufgaben: (erst) => gemischt(4, 1, (zw) => L.tresor(zw), erst ? [tresor(342, 131), tresor(748, 324), tresor(932, 621)] : []),
          },
          {
            id: 'geschichten', bild: 'thinking-face', titel: 'Rechengeschichten', auftrag: 'Löse die Rechengeschichte!',
            aufgaben: () => [L.geschichte(false, true), L.geschichte(false, false), L.geschichte(true, false), L.geschichte(true, false)],
          },
        ],
      },
    ],
  });
})(typeof window !== 'undefined' ? window : globalThis);
