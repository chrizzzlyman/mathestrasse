/* Rechenlogik der Mathestraße (ohne Bildschirm, damit sie automatisch geprüft werden kann). */
(function (global) {
  'use strict';
  const MH = global.MH = global.MH || {};
  const L = MH.logik = {};

  L.rng = Math.random;
  L.ganz = (von, bis) => von + Math.floor(L.rng() * (bis - von + 1));
  L.eins = (liste) => liste[Math.floor(L.rng() * liste.length)];
  L.misch = (liste) => {
    const a = liste.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(L.rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  L.stellen = (n) => ({ h: Math.floor(n / 100) % 10, z: Math.floor(n / 10) % 10, e: n % 10 });
  L.zahl = (h, z, e) => h * 100 + z * 10 + e;
  L.zeichen = (a, b) => (a < b ? '<' : a > b ? '>' : '=');
  L.worte = { '<': 'ist kleiner als', '>': 'ist größer als', '=': 'ist gleich viel wie' };
  L.satz = (a, b) => `${a} ${L.worte[L.zeichen(a, b)]} ${b}.`;

  L.entscheidend = (a, b) => {
    const x = L.stellen(a), y = L.stellen(b);
    if (x.h !== y.h) return 'H';
    if (x.z !== y.z) return 'Z';
    if (x.e !== y.e) return 'E';
    return null;
  };

  L.hinweis = (a, b) => {
    const x = L.stellen(a), y = L.stellen(b);
    switch (L.entscheidend(a, b)) {
      case 'H': return `Vergleiche zuerst die Hunderter: links ${x.h}, rechts ${y.h}.`;
      case 'Z': return `Die Hunderter sind gleich. Vergleiche die Zehner: links ${x.z}, rechts ${y.z}.`;
      case 'E': return `Hunderter und Zehner sind gleich. Vergleiche die Einer: links ${x.e}, rechts ${y.e}.`;
      default: return 'Schau genau: Hunderter, Zehner und Einer sind auf beiden Seiten gleich.';
    }
  };

  /* ---------- Zahlenpaare ---------- */
  const anders = (von, bis, nicht) => {
    let v;
    do { v = L.ganz(von, bis); } while (v === nicht);
    return v;
  };

  // art: 'H' | 'Z' | 'E' | '=' ; max begrenzt die Ziffern (für gut zählbares Material)
  L.paar = (art, max = { h: 9, z: 9, e: 9 }) => {
    const h = L.ganz(1, max.h), z = L.ganz(0, max.z), e = L.ganz(0, max.e);
    const a = L.zahl(h, z, e);
    let b = a;
    if (art === 'H') b = L.zahl(anders(1, max.h, h), L.ganz(0, max.z), L.ganz(0, max.e));
    if (art === 'Z') b = L.zahl(h, anders(0, max.z, z), L.ganz(0, max.e));
    if (art === 'E') b = L.zahl(h, z, anders(0, max.e, e));
    return [a, b];
  };

  /* ---------- Zerlegungen ---------- */
  L.summanden = (n) => {
    const s = L.stellen(n);
    return [s.h * 100, s.z * 10, s.e].filter((t) => t > 0);
  };
  L.summe = (teile) => teile.join(' + ');

  // eine falsche Zahl, die der richtigen ähnlich sieht
  L.verwechsler = (n) => {
    const s = L.stellen(n);
    const kandidaten = [
      L.zahl(s.h, s.e, s.z),
      L.zahl(s.h, s.z, (s.e + L.ganz(1, 8)) % 10),
      L.zahl(s.h, (s.z + L.ganz(1, 8)) % 10, s.e),
      L.zahl(s.h === 9 ? 8 : s.h + 1, s.z, s.e),
    ].filter((k) => k !== n && k >= 100);
    return L.eins(kandidaten);
  };

  L.gleichVielEinfach = (n) => {
    const richtig = { text: L.summe(L.summanden(n)), wert: n };
    const w = L.verwechsler(n);
    const falsch = { text: L.summe(L.summanden(w)), wert: w };
    return { art: 'gleichViel', zahl: n, optionen: L.misch([richtig, falsch]) };
  };

  // vertauschte Summanden und Stellenschreibweise
  L.gleichVielKnifflig = () => {
    const h = L.ganz(2, 9);
    const z = L.rng() < 0.25 ? 0 : L.ganz(1, 9);
    const e = z === 0 ? L.ganz(1, 9) : L.ganz(0, 9);
    const n = L.zahl(h, z, e);

    const alsText = (wert, form) => {
      const s = L.stellen(wert);
      if (form === 'summe') {
        const teile = L.summanden(wert);
        let gemischt = L.misch(teile);
        if (teile.length > 1) while (gemischt.join() === teile.join()) gemischt = L.misch(teile);
        return L.summe(gemischt);
      }
      const teile = [[s.h, 'H'], [s.z, 'Z'], [s.e, 'E']].filter(([v]) => v > 0);
      return L.misch(teile).map(([v, k]) => `${v}${k}`).join(' ');
    };

    const anzahlRichtig = L.eins([1, 2, 2, 3]);
    const optionen = [];
    const texte = new Set();
    const nimm = (wert) => {
      const text = alsText(wert, L.eins(['summe', 'stellen']));
      if (texte.has(text)) return;
      texte.add(text);
      optionen.push({ text, wert });
    };
    let sicherung = 0;
    while (optionen.length < anzahlRichtig && sicherung++ < 60) nimm(n);
    while (optionen.length < 4 && sicherung++ < 200) nimm(L.verwechsler(n));
    return { art: 'gleichViel', zahl: n, optionen: L.misch(optionen) };
  };

  /* ---------- Ordnen und Ballons ---------- */
  L.reihe = (anzahl) => {
    const s = L.misch([1, 2, 3, 4, 5, 6, 7, 8, 9]);
    const [a, b, c] = s;
    const pool = L.misch([
      L.zahl(a, b, c), L.zahl(a, c, b), L.zahl(b, a, c),
      L.zahl(b, c, a), L.zahl(c, a, b), L.zahl(c, b, a),
    ]);
    return pool.slice(0, anzahl);
  };

  L.ballonZahlen = (anzahl = 4) =>
    L.misch([1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, anzahl).map((h) => L.zahl(h, L.ganz(0, 9), L.ganz(0, 9)));

  /* ---------- Ziffernkarten ---------- */
  L.permutationen = (z) => {
    const [a, b, c] = z;
    return [[a, b, c], [a, c, b], [b, a, c], [b, c, a], [c, a, b], [c, b, a]]
      .filter((p) => p[0] !== 0)
      .map((p) => L.zahl(p[0], p[1], p[2]));
  };

  L.ziffernAufgabe = (ziel) => {
    for (;;) {
      const ziffern = L.misch([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 3);
      const alle = L.permutationen(ziffern);
      if (ziel === 'groesste') return { art: 'ziffern', ziffern, ziel, loesungen: [Math.max(...alle)] };
      if (ziel === 'kleinste') return { art: 'ziffern', ziffern, ziel, loesungen: [Math.min(...alle)] };
      const von = L.ganz(2, 7) * 100;
      const bis = von + 200;
      const passend = alle.filter((n) => n > von && n < bis);
      if (passend.length >= 1 && passend.length < alle.length) {
        return { art: 'ziffern', ziffern, ziel: 'zwischen', von, bis, loesungen: passend };
      }
    }
  };

  /* ---------- Lückenziffer ---------- */
  L.einsetzen = (muster, d) => Number(muster.replace('_', String(d)));
  L.lueckeLoesungen = (muster, zeichen, rechts) =>
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter((d) => L.zeichen(L.einsetzen(muster, d), rechts) === zeichen);

  L.lueckeAufgabe = () => {
    for (;;) {
      const h = L.ganz(2, 8), z = L.ganz(1, 8), e = L.ganz(0, 9);
      const stelle = L.eins(['z', 'z', 'e']);
      const muster = stelle === 'z' ? `${h}_${e}` : `${h}${z}_`;
      const rechts = stelle === 'z' ? L.zahl(h, L.ganz(2, 7), L.ganz(0, 9)) : L.zahl(h, z, L.ganz(2, 7));
      const zeichen = L.eins(['<', '>']);
      const loesungen = L.lueckeLoesungen(muster, zeichen, rechts);
      if (loesungen.length >= 2 && loesungen.length <= 7) {
        return { art: 'luecke', muster, zeichen, rechts, loesungen };
      }
    }
  };

  /* ---------- Zahlen-Detektiv ---------- */
  L.raetselAufgabe = () => {
    for (;;) {
      const n = L.zahl(L.ganz(2, 8), L.ganz(0, 9), L.ganz(0, 9));
      const von = Math.floor(n / 10) * 10 - L.ganz(1, 4) * 10;
      const bis = von + 80;
      const s = L.stellen(n);
      const verhaeltnis = (x) => {
        const t = L.stellen(x);
        return t.z > t.e ? 'mehr' : t.z < t.e ? 'weniger' : 'gleich';
      };
      const v = verhaeltnis(n);
      const hinweise = [
        { text: `Meine Zahl ist größer als ${von} und kleiner als ${bis}.`, passt: (x) => x > von && x < bis },
        { text: `Bei den Einern steht die ${s.e}.`, passt: (x) => x % 10 === s.e },
        {
          text: v === 'gleich' ? 'Sie hat gleich viele Zehner wie Einer.' : `Sie hat ${v} Zehner als Einer.`,
          passt: (x) => verhaeltnis(x) === v,
        },
      ];
      // Jede falsche Karte verletzt genau einen Hinweis, damit alle Hinweise gebraucht werden.
      const falsche = [];
      for (let i = 0; i < hinweise.length; i++) {
        const pool = [];
        for (let x = Math.max(100, n - 130); x <= Math.min(999, n + 130); x++) {
          if (x !== n && hinweise.every((hw, j) => (j === i ? !hw.passt(x) : hw.passt(x)))) pool.push(x);
        }
        L.misch(pool).slice(0, i === 0 ? 1 : 2).forEach((x) => falsche.push(x));
      }
      const einzig = [...new Set(falsche)];
      if (n >= 100 && von >= 100 && bis <= 999 && einzig.length >= 4) {
        return { art: 'raetsel', hinweise, kandidaten: L.misch([n, ...einzig.slice(0, 5)]), loesung: n };
      }
    }
  };

  /* ---------- Fehler-Detektiv ---------- */
  L.fehlerAufgabe = () => {
    const anzahlFalsch = L.eins([2, 3, 3]);
    const falschAn = new Set(L.misch([0, 1, 2, 3, 4, 5]).slice(0, anzahlFalsch));
    const arten = L.misch(['H', 'Z', 'E', 'dreh', 'dreh', '=']);
    const benutzt = new Set();
    const aussagen = arten.map((art, i) => {
      let a, b;
      do {
        if (art === 'dreh') {
          const [x, y] = L.reihe(2);
          a = x; b = y;
        } else {
          [a, b] = L.paar(art);
        }
      } while (benutzt.has(`${a}-${b}`));
      benutzt.add(`${a}-${b}`);
      const richtig = L.zeichen(a, b);
      const zeichen = falschAn.has(i) ? L.eins(['<', '>', '='].filter((z) => z !== richtig)) : richtig;
      return { a, b, zeichen, stimmt: zeichen === richtig };
    });
    return { art: 'fehler', aussagen };
  };

  /* ---------- Zahlwörter (Haus 9) ---------- */
  const WORT_E = ['', 'ein', 'zwei', 'drei', 'vier', 'fünf', 'sechs', 'sieben', 'acht', 'neun'];
  const WORT_Z = ['', '', 'zwanzig', 'dreißig', 'vierzig', 'fünfzig', 'sechzig', 'siebzig', 'achtzig', 'neunzig'];
  const WORT_ZEHN = {
    10: [['zehn', 'Z']], 11: [['elf', 'ZE']], 12: [['zwölf', 'ZE']], 13: [['drei', 'E'], ['zehn', 'Z']],
    14: [['vier', 'E'], ['zehn', 'Z']], 15: [['fünf', 'E'], ['zehn', 'Z']], 16: [['sech', 'E'], ['zehn', 'Z']],
    17: [['sieb', 'E'], ['zehn', 'Z']], 18: [['acht', 'E'], ['zehn', 'Z']], 19: [['neun', 'E'], ['zehn', 'Z']],
  };
  L.hunderterWort = (h) => WORT_E[h] + 'hundert';
  L.einerWort = (e) => WORT_E[e];
  L.zehnerWort = (z) => WORT_Z[z];

  // Die Bausteine eines Zahlworts mit ihrer Stelle: 'H', 'E', 'Z', 'und' (wie farbig im Booklet)
  L.zahlwortTeile = (n) => {
    const s = L.stellen(n);
    const teile = [];
    const dazu = (text, art) => teile.push({ text, art });
    if (s.h) dazu(L.hunderterWort(s.h), 'H');
    const rest = n % 100;
    if (rest >= 10 && rest < 20) WORT_ZEHN[rest].forEach(([t, art]) => dazu(t, art));
    else if (s.z === 0) { if (s.e) dazu(s.e === 1 ? 'eins' : WORT_E[s.e], 'E'); }
    else {
      if (s.e) { dazu(WORT_E[s.e], 'E'); dazu('und', 'und'); }
      dazu(WORT_Z[s.z], 'Z');
    }
    return teile;
  };
  L.zahlwort = (n) => L.zahlwortTeile(n).map((t) => t.text).join('');

  // Vergleich beim Tippen: Leerzeichen und Großschreibung zählen nicht, „hundert…“ gilt wie „einhundert…“.
  L.schreibweise = (text) => text.toLowerCase().replace(/[\s\-]/g, '').replace(/^hundert/, 'einhundert');
  L.ohneSonderzeichen = (text) => text.replace(/ä/g, 'ae').replace(/ö/g, 'oe').replace(/ü/g, 'ue').replace(/ß/g, 'ss');

  // Was ist am getippten Zahlwort falsch? Gibt null zurück, wenn alles stimmt.
  L.wortHinweis = (n, eingabe) => {
    const ist = L.ohneSonderzeichen(L.schreibweise(eingabe));
    const soll = L.ohneSonderzeichen(L.zahlwort(n));
    if (ist === soll) return null;
    const s = L.stellen(n);
    const anfang = L.ohneSonderzeichen(L.hunderterWort(s.h));
    const es = (anzahl) => (anzahl === 1 ? 'Es ist' : 'Es sind');
    if (!ist.startsWith(anfang)) return `Fang mit den Hundertern an: ${es(s.h)} ${s.h} Hunderter.`;
    const rest = ist.slice(anfang.length);
    if (s.z >= 2 && s.e) {
      if (rest.startsWith(L.ohneSonderzeichen(WORT_Z[s.z]))) return 'Beim Sprechen kommen zuerst die Einer, dann „und“, dann die Zehner.';
      if (!rest.startsWith(L.ohneSonderzeichen(WORT_E[s.e]))) return `Nach „hundert“ kommen die Einer: ${es(s.e)} ${s.e} Einer.`;
      if (!rest.includes('und')) return 'Zwischen Einern und Zehnern steht das Wort „und“.';
      return `Schau auf das Ende: Wie schreibt man ${s.z} Zehner?`;
    }
    return 'Der Anfang stimmt. Sprich den Rest langsam und schreibe genau.';
  };

  /* ---------- Stellenwerte (Haus 9) ---------- */
  // Zahl mit lauter verschiedenen Stellen ohne Null, Zehner mindestens 2: dafür unterscheiden sich Schreib- und Sprechfolge.
  L.sprechZahl = () => {
    for (;;) {
      const h = L.ganz(1, 9), z = L.ganz(2, 9), e = L.ganz(1, 9);
      if (new Set([h, z, e]).size === 3) return L.zahl(h, z, e);
    }
  };

  // verschiedene Zahlen, jede Stelle höchstens `max`
  L.zahlen = (anzahl, max = { h: 9, z: 9, e: 9 }) => {
    const menge = new Set();
    while (menge.size < anzahl) menge.add(L.zahl(L.ganz(1, max.h), L.ganz(0, max.z), L.ganz(0, max.e)));
    return [...menge];
  };

  // eine Zahl mit der richtigen und drei „verdrehten“ Ziffernfolgen
  L.dreherAufgabe = () => {
    const zahl = L.sprechZahl();
    const { h, z, e } = L.stellen(zahl);
    const andere = L.misch(L.permutationen([h, z, e]).filter((n) => n !== zahl));
    const verdreht = L.zahl(h, e, z); // der typische Zahlendreher ist immer dabei
    const optionen = [zahl, verdreht, ...andere.filter((n) => n !== verdreht).slice(0, 2)];
    return { art: 'dreher', zahl, optionen: L.misch(optionen) };
  };

  // mehr als 9 Zehner oder Einer: erst bündeln
  L.buendelAufgabe = (wo) => {
    const h = L.ganz(1, 7);
    const z = wo === 'E' ? L.ganz(0, 7) : L.ganz(10, 16);
    const e = wo === 'Z' ? L.ganz(0, 9) : L.ganz(10, 17);
    return { art: 'buendeln', h, z, e, zahl: h * 100 + z * 10 + e };
  };

  // alle Zahlen, die durch Verschieben genau eines Plättchens entstehen
  L.zuege = ({ h, z, e }) => {
    const start = { h, z, e };
    const ergebnisse = [];
    for (const von of ['h', 'z', 'e']) {
      for (const nach of ['h', 'z', 'e']) {
        if (von === nach || start[von] === 0 || start[nach] === 9) continue;
        const neu = Object.assign({}, start);
        neu[von]--;
        neu[nach]++;
        ergebnisse.push({ von, nach, zahl: L.zahl(neu.h, neu.z, neu.e) });
      }
    }
    return ergebnisse;
  };

  L.schiebeAufgabe = (ziel) => {
    const start = { h: L.ganz(2, 6), z: L.ganz(1, 5), e: L.ganz(1, 5) };
    const moeglich = L.zuege(start).map((x) => x.zahl).filter((n) => n >= 100);
    let soll;
    if (ziel === 'groesste') soll = Math.max(...moeglich);
    else if (ziel === 'kleinste') soll = Math.min(...moeglich);
    else soll = L.eins(moeglich);
    return Object.assign({ art: 'schieben', ziel, soll }, start);
  };

  // Zahlenkarten: In 243 stecken die Karten 200, 40 und 3. Eine Null braucht keine Karte.
  L.zahlenkarten = (n) => { const s = L.stellen(n); return [s.h * 100, s.z * 10, s.e].filter((w) => w > 0); };
  L.kartenStelle = (w) => (w >= 100 ? 'H' : w >= 10 ? 'Z' : 'E');
  // Karten, die nicht in der Zahl stecken: zuerst die verrutschten Ziffern (4 statt 40), dann Nachbarwerte
  L.kartenFalsche = (n, anzahl) => {
    const s = L.stellen(n), ziffern = [s.h, s.z, s.e], werte = [100, 10, 1];
    const echt = new Set(L.zahlenkarten(n));
    const verrutscht = [], daneben = [];
    ziffern.forEach((d, i) => {
      if (d > 0) werte.forEach((w, j) => { if (j !== i) verrutscht.push(d * w); });
      [d - 1, d + 1].forEach((x) => { if (x >= 1 && x <= 9) daneben.push(x * werte[i]); });
    });
    const sortiert = (liste) => L.misch([...new Set(liste)].filter((w) => !echt.has(w)));
    const erste = sortiert(verrutscht);
    const zweite = erste.concat(sortiert(daneben).filter((w) => !erste.includes(w)));
    // Reicht das nicht (z. B. bei 101), kommen beliebige andere Karten dazu
    const rest = sortiert([1, 2, 3, 4, 5, 6, 7, 8, 9].flatMap((d) => werte.map((w) => d * w))).filter((w) => !zweite.includes(w));
    return zweite.concat(rest).slice(0, anzahl);
  };
  // wie: 'bauen' (Karten legen), 'fehlt' (eine Karte fehlt noch), 'lesen' (Karten liegen, Zahl schreiben)
  // mit.nullBei: 'z' oder 'e' macht diese Ziffer zur 0
  L.kartenAufgabe = (wie, mit = {}) => {
    const zahl = mit.zahl || L.zahl(L.ganz(1, 9), mit.nullBei === 'z' ? 0 : L.ganz(1, 9), mit.nullBei === 'e' ? 0 : L.ganz(1, 9));
    const karten = L.zahlenkarten(zahl);
    let vorgelegt = [], bank = [];
    if (wie === 'bauen') bank = L.misch(karten.concat(L.kartenFalsche(zahl, 6 - karten.length)));
    if (wie === 'fehlt') {
      const fehlt = L.eins(karten);
      vorgelegt = karten.filter((w) => w !== fehlt);
      bank = L.misch([fehlt, ...L.kartenFalsche(zahl, 3)]);
    }
    return { art: 'karten', wie, zahl, karten, vorgelegt, bank };
  };

  // Rätsel, deren Hinweise nacheinander die Hunderter, Einer und Zehner festlegen
  L.stellenRaetsel = () => {
    const h = L.ganz(1, 9);
    const einerArten = [
      { e: 2 * h, text: 'Ich habe doppelt so viele Einer wie Hunderter.', passt: (s) => s.e === 2 * s.h },
      { e: h, text: 'Ich habe gleich viele Einer wie Hunderter.', passt: (s) => s.e === s.h },
      { e: h + 2, text: 'Ich habe 2 Einer mehr als Hunderter.', passt: (s) => s.e === s.h + 2 },
      { e: h - 1, text: 'Ich habe 1 Einer weniger als Hunderter.', passt: (s) => s.e === s.h - 1 },
    ].filter((a) => a.e >= 0 && a.e <= 9);
    const einer = L.eins(einerArten);
    const e = einer.e;
    const zehnerArten = [
      { z: 0, text: 'Ich habe keine Zehner.', passt: (s) => s.z === 0 },
      { z: e + 3, text: 'Ich habe 3 Zehner mehr als Einer.', passt: (s) => s.z === s.e + 3 },
      { z: e - 1, text: 'Ich habe 1 Zehner weniger als Einer.', passt: (s) => s.z === s.e - 1 },
      { z: 9 - h, text: 'Meine Hunderter und Zehner sind zusammen 9.', passt: (s) => s.h + s.z === 9 },
    ].filter((a) => a.z >= 0 && a.z <= 9);
    const zehner = L.eins(zehnerArten);
    const hinweise = [
      { text: `Ich habe ${h} Hunderter.`, passt: (x) => L.stellen(x).h === h },
      { text: einer.text, passt: (x) => einer.passt(L.stellen(x)) },
      { text: zehner.text, passt: (x) => zehner.passt(L.stellen(x)) },
    ];
    return { art: 'stellenraetsel', hinweise, zahl: L.zahl(h, zehner.z, e) };
  };

  // Wortkarten für den Baukasten: die passenden und je zwei oder mehr falsche derselben Stelle
  L.wortbank = (n) => {
    const s = L.stellen(n);
    const dazu = (richtig, bereich) => {
      const werte = L.misch(bereich.filter((v) => v !== richtig)).slice(0, 2);
      return [richtig, ...werte].sort((a, b) => a - b);
    };
    return {
      H: dazu(s.h, [1, 2, 3, 4, 5, 6, 7, 8, 9]).map(L.hunderterWort),
      E: dazu(s.e, [2, 3, 4, 5, 6, 7, 8, 9]).map(L.einerWort),
      Z: dazu(s.z, [2, 3, 4, 5, 6, 7, 8, 9]).map(L.zehnerWort),
    };
  };

  /* ---------- Plus und minus ohne Bündeln (Haus 11) ----------
   * Wie im Heft: Es ändert sich nie mehr als eine Stelle durch die Rechnung selbst. */
  L.OP = { '+': '+', '-': '−' }; // das richtige Minuszeichen (in den Schriften enthalten)
  L.rechne = (a, op, b) => (op === '+' ? a + b : a - b);
  const gegen = (op) => (op === '+' ? '-' : '+');
  const opArt = () => L.eins(['+', '-']);

  // zwei Ziffern x und y, so dass x + y höchstens 9 bzw. x − y mindestens 1 ist
  const ziffernpaar = (op) => {
    if (op === '+') { const x = L.ganz(1, 8); return [x, L.ganz(1, 9 - x)]; }
    const x = L.ganz(2, 9); return [x, L.ganz(1, x - 1)];
  };

  // ohne doppelte Paare
  L.kleinePaare = (op, anzahl) => {
    const gewaehlt = new Map();
    while (gewaehlt.size < anzahl) {
      const p = ziffernpaar(op);
      gewaehlt.set(p.join(), p);
    }
    return [...gewaehlt.values()];
  };

  // Hunderterzahl dazu oder weg. art: 'H' glatt (400), 'Z' (330), 'E' (621)
  L.mitHundertern = (op, art) => {
    const [x, y] = ziffernpaar(op);
    const a = L.zahl(x, art === 'H' ? 0 : L.ganz(1, 9), art === 'E' ? L.ganz(1, 9) : 0);
    return { a, op, b: y * 100 };
  };

  // Zehnerzahl dazu oder weg. art: 'Z' (140), 'E' (138)
  L.mitZehnern = (op, art) => {
    const [x, y] = ziffernpaar(op);
    return { a: L.zahl(L.ganz(1, 9), x, art === 'E' ? L.ganz(1, 9) : 0), op, b: y * 10 };
  };

  // Aufgaben zum Legen: höchstens `hoechstens` Teile werden bewegt.
  // stelle: 'H' (Platten) oder 'Z' (Stangen); glatt: nur Hunderterplatten
  L.legeAufgabe = (op, stelle, glatt = false, hoechstens = 5) => {
    let t;
    do {
      t = stelle === 'H' ? L.mitHundertern(op, glatt ? 'H' : 'E') : L.mitZehnern(op, 'E');
    } while (t.b / (stelle === 'H' ? 100 : 10) > hoechstens);
    return t;
  };

  // Rechne erst nur die Ziffern: 8 − 3 hilft bei 80 − 30
  L.helferpaeckchen = (op) => L.kleinePaare(op, 2).flatMap(([x, y]) => [
    { a: x, op, b: y, luecke: 'c' },
    { a: x * 10, op, b: y * 10, luecke: 'c' },
  ]);

  L.platzhalter = (art, op = opArt(), luecke = L.eins(['a', 'b'])) => {
    let t;
    if (art === 'bis100') {
      const [x, y] = ziffernpaar(op);
      t = { a: x * 10, op, b: y * 10 };
    } else if (art === 'H') t = L.mitHundertern(op, L.eins(['H', 'Z', 'E']));
    else t = L.mitZehnern(op, L.eins(['Z', 'E']));
    return Object.assign(t, { luecke });
  };

  // Welche Stelle ändert sich durch b? (b ist eine glatte Hunderter- oder Zehnerzahl)
  L.stelleVon = (b) => (b >= 100 && b % 100 === 0 ? 'H' : b >= 10 && b % 10 === 0 ? 'Z' : 'E');

  // Typische Verwechslungen: falsche Stelle verändert oder falsches Rechenzeichen
  // die echten Verwechslungen stehen vorne, danach knapp daneben
  L.falscheErgebnisse = (a, op, b) => {
    const soll = L.rechne(a, op, b);
    const kandidaten = [
      L.rechne(a, op, b * 10), L.rechne(a, op, Math.floor(b / 10)),
      L.rechne(a, gegen(op), b),
      soll + 100, soll - 100, soll + 10, soll - 10, soll + 1, soll - 1, soll + 200, soll - 200,
    ];
    return [...new Set(kandidaten)].filter((w) => w !== soll && w > 0 && w <= 999);
  };

  L.rechenHinweis = (a, op, b, getippt) => {
    const soll = L.rechne(a, op, b);
    const o = L.OP[op];
    if (getippt === L.rechne(a, gegen(op), b)) {
      return op === '+' ? 'Achtung, hier steht plus: Es kommt etwas dazu.' : 'Achtung, hier steht minus: Es wird etwas weggenommen.';
    }
    if (a < 10) return op === '+' ? `Nimm ${a} Finger und ${b} dazu. Zähle dann.` : `Starte bei ${a} und zähle ${b} zurück.`;
    if (a < 100 && a % 10 === 0 && b % 10 === 0) return `Die kleine Aufgabe hilft: ${a / 10} ${o} ${b / 10}.`;
    const ist = L.stellen(getippt), richtig = L.stellen(soll);
    if (L.stelleVon(b) === 'H') {
      if (ist.z !== richtig.z || ist.e !== richtig.e) return 'Bei Hunderterzahlen ändern sich nur die Hunderter. Zehner und Einer bleiben gleich.';
      return `Rechne die Hunderter: ${L.stellen(a).h} ${o} ${b / 100}.`;
    }
    if (L.stelleVon(b) === 'Z') {
      if (ist.h !== richtig.h || ist.e !== richtig.e) return 'Bei Zehnerzahlen ändern sich nur die Zehner. Hunderter und Einer bleiben gleich.';
      return `Rechne die Zehner: ${L.stellen(a).z} ${o} ${b / 10}.`;
    }
    if (op === '-') return L.halbHinweis(a, b, getippt);
    return 'Rechne noch einmal Stelle für Stelle.';
  };

  // Hinweis, wenn in einer Zeile die Zahl an der Stelle `luecke` gesucht wird
  L.zeilenHinweis = ({ a, op, b, luecke }, getippt) => {
    const c = L.rechne(a, op, b);
    if (luecke === 'b' && op === '-' && b >= 10 && L.stelleVon(b) === 'E') {
      // Platzhalter hinten (Haus 12): die erste Stelle suchen, an der die Zahl nicht stimmt
      const x = L.stellen(a), y = L.stellen(b), g = L.stellen(getippt), z = L.stellen(c);
      const wort = { h: 'Hunderter', z: 'Zehner', e: 'Einer' };
      const falsch = ['h', 'z', 'e'].find((s) => g[s] !== y[s]);
      if (falsch) return `Schau auf die ${wort[falsch]}: ${x[falsch]} − ? = ${z[falsch]}. Welche Zahl fehlt?`;
    }
    if (luecke === 'b') {
      return op === '+'
        ? `Wie viel kommt zu ${a} dazu, damit es ${c} sind? Vergleiche Stelle für Stelle.`
        : `Wie viel wurde von ${a} weggenommen, damit ${c} übrig bleiben? Vergleiche Stelle für Stelle.`;
    }
    if (luecke === 'a') return `Rechne rückwärts: ${c} ${L.OP[gegen(op)]} ${b}.`;
    return L.rechenHinweis(a, op, b, getippt);
  };

  /* ---------- Zahlenmauern ----------
   * Steine 0 bis 2 unten, 3 und 4 in der Mitte, 5 oben. */
  L.MAUER_MUSTER = [[0, 1, 2], [0, 1, 4], [0, 2, 3], [0, 3, 5]]; // welche Steine vorgegeben sind
  // Je Stelle: links + 2 × Mitte + rechts ist höchstens 9, dann muss nie gebündelt werden
  const dreier = (min) => {
    let x, y, z;
    do { x = L.ganz(min, 6); y = L.ganz(min, 3); z = L.ganz(min, 6); } while (x + 2 * y + z > 9);
    return [x, y, z];
  };
  // art: 'H' Hunderter, 'Z' Zehner, 'EH' und 'EZ': links eine gemischte Zahl
  L.mauer = (art, muster) => {
    const wert = art.endsWith('H') ? 100 : 10;
    let unten;
    if (art.length === 1) unten = dreier(1).map((v) => v * wert);
    else {
      const [x, y, z] = dreier(1);
      const links = wert === 100
        ? L.zahl(x, L.ganz(1, 9), L.ganz(1, 9))
        : L.zahl(L.ganz(1, 9), x, L.ganz(1, 9));
      unten = [links, y * wert, z * wert];
    }
    const [p, q, r] = unten;
    return { art: 'mauer', steine: [p, q, r, p + q, q + r, p + 2 * q + r], gegeben: muster };
  };

  /* ---------- Weitere Aufgaben ---------- */
  L.ergebnisBallons = () => {
    const op = opArt();
    const t = L.eins([() => L.mitHundertern(op, L.eins(['H', 'Z', 'E'])), () => L.mitZehnern(op, L.eins(['Z', 'E']))])();
    const richtig = L.rechne(t.a, t.op, t.b);
    const alle = L.falscheErgebnisse(t.a, t.op, t.b);
    const falsch = [...L.misch(alle.slice(0, 5)), ...L.misch(alle.slice(5))].slice(0, 4);
    return Object.assign({ art: 'ergebnisballons', optionen: L.misch([richtig, ...falsch]) }, t);
  };

  // vier Rechnungen von Frieda, zwei davon falsch
  L.friedaFehler = () => {
    const zeilen = L.misch([
      L.mitZehnern('+', 'E'), L.mitZehnern('-', 'E'), L.mitHundertern('+', 'E'), L.mitHundertern('-', 'E'),
    ]);
    const falsch = L.misch([0, 1, 2, 3]).slice(0, 2);
    return {
      art: 'friedafehler',
      zeilen: zeilen.map(({ a, op, b }, i) => {
        const stimmt = !falsch.includes(i);
        // am liebsten Friedas Klassiker: die falsche Stelle verändert
        const andere = L.stelleVon(b) === 'Z' ? b * 10 : b / 10;
        const w = L.rechne(a, op, andere);
        const ergebnis = stimmt ? L.rechne(a, op, b)
          : (w > 0 && w <= 999 ? w : L.eins(L.falscheErgebnisse(a, op, b)));
        return { a, op, b, ergebnis, stimmt };
      }),
    };
  };
  /* ---------- Halbschriftlich subtrahieren (Haus 12) ----------
   * Nie ein Hunderterübergang. Stachelaufgabe: Die Einer des Minuenden reichen nicht.
   * ohne Zerlegung: jede Ziffer des Minuenden ist größer als die des Subtrahenden.
   * mit Zerlegung:  nur bei den Einern reicht es nicht, Zehner und Hunderter sind größer. */
  L.einerReichen = (a, b) => a % 10 >= b % 10;
  L.istStachel = (a, b) => b < 10 && a % 10 < b;

  // zwei Ziffern x > y ≥ 1 (y höchstens 8)
  const groesserKleiner = () => { const y = L.ganz(1, 8); return [L.ganz(y + 1, 9), y]; };

  // Zwerg (7 − 4), Riese (37 − 4), Riesen-Riese (537 − 4): dieselben Einer, nichts ändert sich vorne
  L.zwergRiese = () => {
    const e = L.ganz(3, 9), b = L.ganz(1, e - 1);
    const z = L.ganz(1, 9), h = L.ganz(1, 9);
    return { art: 'zwergriese', zeilen: [{ a: e, b }, { a: z * 10 + e, b }, { a: L.zahl(h, z, e), b }], frage: L.eins(['Z', 'H']) };
  };

  // 243 − 8 wird zu 243 − 3 − 5 (erst bis zum vollen Zehner)
  L.zerlegAufgabe = () => {
    const e = L.ganz(1, 7), b = L.ganz(e + 1, 9);
    return { art: 'zerlegen', a: L.zahl(L.ganz(1, 9), L.ganz(1, 9), e), b };
  };

  // Eine Zahl mit drei Subtrahenden, einer oder zwei davon sind Stachelaufgaben
  L.stachelGruppe = () => {
    const e = L.ganz(2, 7), stachel = L.eins([1, 2]);
    const reicht = L.misch(Array.from({ length: e }, (_, i) => i + 1)).slice(0, 3 - stachel);
    const nicht = L.misch(Array.from({ length: 9 - e }, (_, i) => e + 1 + i)).slice(0, stachel);
    return { art: 'stachel', a: L.zahl(L.ganz(1, 9), L.ganz(1, 9), e), bs: L.misch([...reicht, ...nicht]) };
  };

  // Verändert sich der Zehner? (Stachel ja, sonst nein)
  L.vorhersage = (stachel = L.eins([true, false])) => {
    const e = stachel ? L.ganz(1, 8) : L.ganz(2, 9);
    const b = stachel ? L.ganz(e + 1, 9) : L.ganz(1, e);
    return { art: 'vorhersage', a: L.zahl(L.ganz(1, 9), L.ganz(1, 9), e), b };
  };

  // Subtrahend mit drei Ziffern; mit = true: bei den Einern reicht es nicht
  // zweistellig = true: Subtrahend mit zwei Ziffern (HZE − ZE), die Hunderter ändern sich nicht
  L.halbAufgabe = (mit, zweistellig = false) => {
    const [ah, bh] = zweistellig ? [L.ganz(1, 9), 0] : groesserKleiner(), [az, bz] = groesserKleiner();
    const be = mit ? L.ganz(2, 9) : L.ganz(1, 8);
    const ae = mit ? L.ganz(1, be - 1) : L.ganz(be + 1, 9);
    return { a: L.zahl(ah, az, ae), b: L.zahl(bh, bz, be), mit };
  };

  // n Wahrheitswerte, genau k davon wahr, gemischt: so viele Aufgaben bekommen einen zweistelligen Subtrahenden
  L.zweistellige = (n, k) => L.misch(Array.from({ length: n }, (_, i) => i < k));

  // die einzelnen Schritte: erst Hunderter, dann Zehner, dann Einer (mit Zerlegung in zwei Sprüngen).
  // Bei HZE − ZE gibt es keinen Hunderter-Schritt (y.h = 0, r1 = a).
  L.schrittFolge = (a, b) => {
    const x = L.stellen(a), y = L.stellen(b);
    const r1 = a - y.h * 100, r2 = r1 - y.z * 10;
    const mit = y.e > x.e;
    const e1 = mit ? x.e : y.e; // bis zum vollen Zehner
    return {
      mit, r1, r2, e1, e2: mit ? y.e - x.e : 0,
      zehner: mit ? r2 - x.e : r2 - y.e, // nach dem ersten Sprung
      c: a - b,
    };
  };

  L.schritte = (mit, material, zweistellig) => Object.assign({ art: 'schritte', material }, L.halbAufgabe(mit, zweistellig));

  L.zerlegungswahl = (mit, zweistellig) => Object.assign({ art: 'zerlegungswahl' }, L.halbAufgabe(mit, zweistellig));

  // Platzhalter: a − ? = c, alle Ziffern von c sind kleiner als die von a, also hat b nirgends eine Null.
  // zweistellig: Die Hunderter bleiben gleich, gesucht ist eine Zahl aus Zehnern und Einern (HZE − ? = HZE).
  L.platzAufgabe = (zweistellig = false) => {
    const x = [zweistellig ? L.ganz(1, 9) : L.ganz(2, 9), L.ganz(1, 9), L.ganz(1, 9)];
    const c = x.map((v, i) => (i === 0 ? (zweistellig ? v : L.rng() < 0.15 ? 0 : L.ganz(0, v - 1)) : L.ganz(0, v - 1)));
    const cc = L.zahl(...c);
    const a = L.zahl(...x);
    return cc < 10 ? L.platzAufgabe(zweistellig) : { a, op: '-', b: a - cc, luecke: 'b' };
  };
  // n Zeilen, davon die ersten (gemischt) mit zweistelligem Subtrahenden
  L.platzPaeckchen = (n = 4, zweistellige = 0) => ({
    art: 'paeckchen',
    zeilen: L.misch(Array.from({ length: n }, (_, i) => L.platzAufgabe(i < zweistellige))),
  });
  L.legeLuecke = (zweistellig) => { const t = L.platzAufgabe(zweistellig); return { art: 'legeluecke', a: t.a, b: t.b }; };

  /* ---------- Weitere Formate zu Haus 12: Lösungswort, Kette, Route, Tresor, Geschichten ---------- */

  // Leichte Aufgabe: nur Einer, volle Zehner oder volle Hunderter, nie ein Übergang
  L.einfachAufgabe = () => {
    const art = L.eins(['e', 'e', 'z', 'h']);
    if (art === 'h') { const bh = L.ganz(1, 8); return { a: L.zahl(L.ganz(bh + 1, 9), L.ganz(1, 9), L.ganz(0, 9)), b: bh * 100 }; }
    if (art === 'z') { const bz = L.ganz(1, 8); return { a: L.zahl(L.ganz(1, 9), L.ganz(bz + 1, 9), L.ganz(0, 9)), b: bz * 10 }; }
    const e = L.ganz(3, 9);
    return { a: L.zahl(L.ganz(1, 9), L.ganz(1, 9), e), b: L.ganz(1, e - 1) };
  };
  // nur Einer im Subtrahenden (Lösungswort): 674 − 3, 458 − 6, … Die Einer reichen immer
  L.einerAufgabe = () => {
    const e = L.ganz(3, 9);
    return { a: L.zahl(L.ganz(1, 9), L.ganz(1, 9), e), b: L.ganz(1, e - 1) };
  };
  // Hinweis für diese Aufgaben
  L.einfachHinweis = (a, b, getippt) => (b < 10 ? L.halbHinweis(a, b, getippt) : L.schrittHinweis(a, b, getippt));

  // Lösungswort: jede Rechnung schenkt einen Buchstaben, dazu gehört ein Bild
  L.LOESUNGSWOERTER = [
    ['LUPE', 'magnifying-glass-tilted-left'], ['PAKET', 'package'], ['KRONE', 'crown'], ['STERN', 'star'],
    ['BIENE', 'honeybee'], ['POKAL', 'trophy'], ['WAAGE', 'balance-scale'], ['RAKETE', 'rocket'],
    ['LEITER', 'ladder'], ['ZIEGEL', 'brick'], ['BALLON', 'balloon'], ['PUZZLE', 'puzzle-piece'],
  ];
  // höchstens fünf Buchstaben, damit alle Rechnungen mit dem Ziffernfeld auf den Bildschirm passen
  L.loesungswort = (wunsch) => {
    const [wort, bild] = wunsch ? L.LOESUNGSWOERTER.find((x) => x[0] === wunsch) : L.eins(L.LOESUNGSWOERTER.filter((x) => x[0].length <= 5));
    const zeilen = [];
    wort.split('').forEach((buchstabe) => {
      let t, n = 0;
      do { t = L.einerAufgabe(); n++; } while (n < 30 && zeilen.some((z) => z.a === t.a || z.b === t.b));
      zeilen.push({ a: t.a, b: t.b, buchstabe });
    });
    return { art: 'raetselwort', wort, bild, zeilen };
  };

  // Die Rechenschritte als Karten: 452 − 200 = 252, 252 − 30 = 222, … (mit Zerlegung zwei Einer-Schritte)
  L.kettenSchritte = (a, b) => {
    const f = L.schrittFolge(a, b), y = L.stellen(b);
    // bei HZE − ZE gibt es keinen Hunderter-Schritt
    const teile = (f.mit ? [y.h * 100, y.z * 10, f.e1, f.e2] : [y.h * 100, y.z * 10, y.e]).filter((t) => t > 0);
    let pos = a;
    return teile.map((ab) => { const s = { von: pos, ab, bis: pos - ab, stelle: L.stelleVon(ab) }; pos -= ab; return s; });
  };
  L.kette = (mit, zweistellig) => Object.assign({ art: 'kette' }, L.halbAufgabe(mit, zweistellig));

  // Route: Von a nach a − b mit Sprung-Chips. Dazu ein paar Chips, die verlocken, aber nicht passen
  L.route = (mit, zweistellig) => {
    const t = L.halbAufgabe(mit, zweistellig), y = L.stellen(t.b);
    const noetig = L.kettenSchritte(t.a, t.b).map((s) => s.ab);
    const verbot = new Set([...noetig, y.e]); // y.e: ohne Zerlegung ist es nötig, mit Zerlegung würde es die Zerlegung umgehen
    const kandidaten = L.misch([y.z, y.h * 10, y.e * 10, (y.h + 1) * 100, (y.z + 1) * 10, y.h, y.e + 1, y.z * 100].filter((n) => n > 0 && n < 1000));
    const falsch = [];
    kandidaten.forEach((n) => { if (!verbot.has(n) && !falsch.includes(n) && falsch.length < 3) falsch.push(n); });
    return { art: 'route', a: t.a, b: t.b, mit, chips: L.misch([...noetig, ...falsch]) };
  };

  // Tresor: a − ? = c, der Code ist b (alle Ziffern von c sind kleiner als die von a, also hat b keine Null)
  L.tresor = (zweistellig) => { const t = L.platzAufgabe(zweistellig); return { art: 'tresor', a: t.a, b: t.b, c: t.a - t.b }; };

  /* Rechengeschichten: Es wird immer etwas weniger, also rechnet man a − b.
   * weg:  Am Anfang a, b gehen weg, gefragt ist der Rest (c).  Passende Gleichung: a − b = ?
   * rest: Am Anfang a, viele gehen weg, übrig bleiben b, gefragt ist, wie viele weg sind (c).  Passende Gleichung: a − ? = b
   * Zur Auswahl stehen immer ganze Gleichungen, auch mit Platzhalter. */
  L.GESCHICHTEN = [
    { bild: 'brick',
      weg: 'Auf der Baustelle liegen {a} Ziegelsteine. {b} Ziegelsteine werden verbaut. Wie viele Ziegelsteine liegen noch da?',
      rest: 'Auf der Baustelle lagen {a} Ziegelsteine. Viele Ziegelsteine wurden verbaut. Jetzt liegen noch {b} Ziegelsteine da. Wie viele Ziegelsteine wurden verbaut?',
      satz: { weg: 'Es liegen noch {c} Ziegelsteine da.', rest: 'Es wurden {c} Ziegelsteine verbaut.' } },
    { bild: 'balloon',
      weg: 'Beim Fest gibt es {a} Luftballons. {b} Luftballons fliegen davon. Wie viele Luftballons sind noch da?',
      rest: 'Beim Fest gab es {a} Luftballons. Viele Luftballons sind davongeflogen. Jetzt sind noch {b} Luftballons da. Wie viele Luftballons sind davongeflogen?',
      satz: { weg: 'Es sind noch {c} Luftballons da.', rest: 'Es sind {c} Luftballons davongeflogen.' } },
    { bild: 'honeybee',
      weg: 'Im Bienenstock wohnen {a} Bienen. {b} Bienen fliegen zum Sammeln aus. Wie viele Bienen bleiben im Stock?',
      rest: 'Im Bienenstock waren {a} Bienen und viele sind weggeflogen. Jetzt sind noch {b} Bienen da. Wie viele Bienen sind weggeflogen?',
      satz: { weg: 'Im Stock bleiben {c} Bienen.', rest: 'Es sind {c} Bienen weggeflogen.' } },
    { bild: 'gem-stone',
      weg: 'In der Schatzkiste liegen {a} Edelsteine. Die Piraten nehmen {b} Edelsteine mit. Wie viele Edelsteine bleiben in der Kiste?',
      rest: 'In der Schatzkiste lagen {a} Edelsteine. Die Piraten haben viele Edelsteine mitgenommen. Jetzt liegen noch {b} Edelsteine in der Kiste. Wie viele Edelsteine haben die Piraten mitgenommen?',
      satz: { weg: 'In der Kiste bleiben {c} Edelsteine.', rest: 'Die Piraten haben {c} Edelsteine mitgenommen.' } },
    { bild: 'package',
      weg: 'Im Lager liegen {a} Pakete. Der Lastwagen holt {b} Pakete ab. Wie viele Pakete bleiben im Lager?',
      rest: 'Im Lager lagen {a} Pakete. Der Lastwagen hat viele Pakete abgeholt. Jetzt liegen noch {b} Pakete im Lager. Wie viele Pakete hat der Lastwagen abgeholt?',
      satz: { weg: 'Im Lager bleiben {c} Pakete.', rest: 'Der Lastwagen hat {c} Pakete abgeholt.' } },
    { bild: 'star',
      weg: 'Am Abend leuchten {a} Sterne am Himmel. {b} Sterne verschwinden hinter den Wolken. Wie viele Sterne leuchten noch?',
      rest: 'Am Abend leuchteten {a} Sterne am Himmel. Dann kamen Wolken. Jetzt leuchten nur noch {b} Sterne. Wie viele Sterne sind hinter den Wolken verschwunden?',
      satz: { weg: 'Es leuchten noch {c} Sterne.', rest: 'Es sind {c} Sterne hinter den Wolken verschwunden.' } },
    { bild: 'rocket',
      weg: 'Die Rakete startet mit {a} Litern Treibstoff. Auf dem Flug zum Mond werden {b} Liter verbraucht. Wie viele Liter bleiben im Tank?',
      rest: 'Die Rakete startete mit {a} Litern Treibstoff. Auf dem Flug zum Mond wurde viel Treibstoff verbraucht. Jetzt sind noch {b} Liter im Tank. Wie viele Liter wurden verbraucht?',
      satz: { weg: 'Im Tank bleiben {c} Liter.', rest: 'Es wurden {c} Liter verbraucht.' } },
  ];
  L.GESCHICHTEN_FEHLER = {
    plus: {
      weg: 'Es wird etwas weggenommen. Das heißt minus.',
      rest: 'Es ist etwas weggegangen. Es wurde also weniger. Das heißt minus.',
    },
    umgekehrt: 'Du kannst nicht mehr wegnehmen, als da ist. Die große Zahl steht vorn.',
    // Platzhalter an der falschen Stelle
    luecke: 'Wie viele weggehen, steht schon in der Geschichte. Gesucht ist, wie viele übrig bleiben.',
    anfang: 'Am Anfang waren es mehr. Diese Zahl steht ganz vorn.',
  };
  // Zur Geschichte gehört eine Gleichung: weg → a − b = ?, rest → a − ? = b. Beide ergeben a − b für die Lücke.
  L.geschichte = (mit, zweistellig) => {
    const g = L.eins(L.GESCHICHTEN), typ = L.eins(['weg', 'rest']);
    const t = L.halbAufgabe(mit, zweistellig), c = t.a - t.b, { a, b } = t;
    const M = L.OP['-'];
    const fuelle = (text) => text.replace('{a}', a).replace('{b}', b).replace('{c}', c);
    const gl = (text, ok, tipp) => ({ text, ok, tipp });
    const optionen = L.misch(typ === 'weg'
      ? [
        gl(`${a} ${M} ${b} = ?`, true),
        gl(`${a} + ${b} = ?`, false, L.GESCHICHTEN_FEHLER.plus.weg),
        gl(`${a} ${M} ? = ${b}`, false, L.GESCHICHTEN_FEHLER.luecke),
        gl(`${b} ${M} ${a} = ?`, false, L.GESCHICHTEN_FEHLER.umgekehrt),
      ]
      : [
        gl(`${a} ${M} ? = ${b}`, true),
        gl(`${a} + ? = ${b}`, false, L.GESCHICHTEN_FEHLER.plus.rest),
        gl(`? ${M} ${a} = ${b}`, false, L.GESCHICHTEN_FEHLER.anfang),
        gl(`${b} ${M} ? = ${a}`, false, L.GESCHICHTEN_FEHLER.umgekehrt),
      ]);
    return { art: 'geschichte', a, b, mit, bild: g.bild, typ, text: fuelle(g[typ]), antwort: fuelle(g.satz[typ]), optionen };
  };

  /* ---------- Falsche Ergebnisse, die zu typischen Fehlern gehören ---------- */
  L.halbFalsche = (a, b) => {
    const x = L.stellen(a), y = L.stellen(b), c = a - b;
    const typisch = [];
    if (b < 10) {
      typisch.push(a - b * 10, c - 10, c + 10, a + b);
      if (x.e < b) typisch.push(L.zahl(x.h, x.z, b - x.e));
    } else {
      const r1 = a - y.h * 100, r2 = r1 - y.z * 10;
      typisch.push(r2, r1 - y.e);
      if (y.h) typisch.push(a - y.z * 10 - y.e);
      // HZE − ZE: Zehner und Einer werden verwechselt oder die Zehnerziffer als Einer abgezogen (485 − 37)
      else typisch.push(a - y.z - y.e, a - y.e * 10 - y.z);
      if (y.e > x.e) typisch.push(L.zahl(x.h - y.h, x.z - y.z, y.e - x.e), L.zahl(x.h - y.h, x.z - y.z, 10 + y.e - x.e));
      typisch.push(c + 10, c - 10);
    }
    const gut = (w) => w > 0 && w <= 999 && w !== c;
    const erst = L.misch([...new Set(typisch.filter(gut))]);
    const rest = L.misch([...new Set([c + 1, c - 1, c + 10, c - 10, c + 100, c - 100, c + 11, c - 11].filter(gut))]);
    return [...new Set([...erst.slice(0, 3), ...rest, ...erst.slice(3)])];
  };

  L.halbBallons = (t) => {
    const falsch = L.halbFalsche(t.a, t.b).slice(0, 4);
    return Object.assign({ art: 'ergebnisballons', op: '-', optionen: L.misch([t.a - t.b, ...falsch]) }, t);
  };
  L.ballonZwerg = () => {
    const t = L.zwergRiese().zeilen[L.eins([1, 2])];
    return L.halbBallons({ a: t.a, b: t.b });
  };
  L.ballonSchritte = (mit, zweistellig) => L.halbBallons(L.halbAufgabe(mit, zweistellig));
  // dieselben Aufgaben mit anderer Darstellung: vier Rennautos, nur eines hat die richtige Startnummer
  L.halbRennauto = (t) => Object.assign({ art: 'rennauto', op: '-', optionen: L.misch([t.a - t.b, ...L.halbFalsche(t.a, t.b).slice(0, 3)]) }, t);
  L.rennautoSchritte = (mit, zweistellig) => L.halbRennauto(L.halbAufgabe(mit, zweistellig));
  // dasselbe mit Bogenschießen: fünf Zielscheiben, auf eine davon trifft der Pfeil
  L.halbBogen = (t) => Object.assign({ art: 'bogenschiessen', op: '-', optionen: L.misch([t.a - t.b, ...L.halbFalsche(t.a, t.b).slice(0, 4)]) }, t);
  L.bogenSchritte = (mit, zweistellig) => L.halbBogen(L.halbAufgabe(mit, zweistellig));

  // Friedas Rechnungen mit Schritten: zwei von vier sind falsch
  L.friedaHalb = (mit, zweistellige = 0) => {
    const aufgaben = L.zweistellige(4, zweistellige).map((zw) => L.halbAufgabe(mit === 'mix' ? L.eins([true, false]) : mit, zw));
    const falsch = L.misch([0, 1, 2, 3]).slice(0, 2);
    return {
      art: 'friedafehler', halb: true,
      zeilen: aufgaben.map(({ a, b, mit: m }, i) => {
        const stimmt = !falsch.includes(i);
        return { a, op: '-', b, mit: m, stimmt, ergebnis: stimmt ? a - b : L.halbFalsche(a, b)[0] };
      }),
    };
  };

  // Hinweis zu einem einzelnen Schritt wie 456 − 200 oder 256 − 30 (b ist ein ganzer Hunderter, Zehner oder Einer).
  // Die Rechenhilfe nennt die vollen Zahlen: „Rechne mit den Zehnern: 50 − 30“
  L.schrittHinweis = (a, b, getippt) => {
    const stelle = L.stelleVon(b);
    const wort = { H: 'Hunderter', Z: 'Zehner', E: 'Einer' }[stelle];
    const dativ = { H: 'Hundertern', Z: 'Zehnern', E: 'Einern' }[stelle];
    const k = stelle.toLowerCase();
    const g = L.stellen(getippt), r = L.stellen(a - b), x = L.stellen(a);
    if (getippt === a + b) return 'Achtung, hier steht minus: Es wird etwas weggenommen.';
    if (['h', 'z', 'e'].some((t) => t !== k && g[t] !== r[t])) {
      return `Bei dieser Rechnung ändern sich nur die ${wort}. Die anderen Stellen bleiben gleich.`;
    }
    return `Rechne mit den ${dativ}: ${x[k] * { h: 100, z: 10, e: 1 }[k]} ${L.OP['-']} ${b}.`;
  };

  // Hinweis, wenn bei einer Aufgabe mit Zehnern/Hundertern und Einern das falsche Ergebnis getippt wurde
  L.halbHinweis = (a, b, getippt) => {
    const x = L.stellen(a), y = L.stellen(b);
    if (b < 10) {
      if (x.e >= b) {
        const s = L.stellen(getippt);
        if (s.h !== x.h || s.z !== x.z) return `Nur die Einer ändern sich. Hunderter und Zehner bleiben gleich. Rechne ${x.e} − ${b}.`;
        return `Rechne nur die Einer: ${x.e} − ${b}.`;
      }
      return `Die Einer reichen nicht. Zerlege die ${b}: erst ${x.e} wegnehmen bis ${a - x.e}, dann noch ${b - x.e}.`;
    }
    const r1 = a - y.h * 100, r2 = r1 - y.z * 10;
    const zweistellig = y.h === 0;   // HZE − ZE: kein Hunderter-Schritt
    if (getippt === r2) return `Die Einer fehlen noch. Rechne noch ${y.e} weg: ${r2} − ${y.e}.`;
    if (!zweistellig && getippt === a - y.z * 10 - y.e) return 'Die Hunderter fehlen noch. Rechne zuerst die Hunderter.';
    if (getippt === r1 - y.e) return zweistellig ? 'Die Zehner fehlen noch. Rechne zuerst die Zehner.' : 'Die Zehner fehlen noch. Rechne nach den Hundertern die Zehner.';
    if (zweistellig && getippt === a - y.z - y.e) return `Die ${y.z} steht bei den Zehnern und ist ${y.z * 10} wert. Rechne ${a} − ${y.z * 10}.`;
    if (zweistellig && getippt === a - y.e * 10 - y.z) return `Schau genau: ${b} hat ${y.z} Zehner und ${y.e} Einer.`;
    if (y.e > x.e) {
      return `Bei den Einern geht ${x.e} − ${y.e} nicht. Zerlege die ${y.e}: erst ${x.e}, dann ${y.e - x.e}.`;
    }
    return zweistellig ? 'Rechne in zwei Schritten: erst die Zehner, dann die Einer.' : 'Rechne in drei Schritten: erst die Hunderter, dann die Zehner, dann die Einer.';
  };
})(typeof window !== 'undefined' ? window : globalThis);
