/* Prüft die Rechenlogik und alle Aufgaben aller Häuser.  Start:  node tests/aufgaben.test.js */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const wurzel = path.join(__dirname, '..');

require(path.join(wurzel, 'js/logik.js'));
require(path.join(wurzel, 'haeuser/liste.js'));
require(path.join(wurzel, 'js/abzeichen.js'));
const MH = globalThis.MH;
MH.HAUS_DATEIEN.forEach((d) => require(path.join(wurzel, 'haeuser', d)));
const L = MH.logik;

let geprueft = 0;
const dreistellig = (n) => assert(Number.isInteger(n) && n >= 100 && n <= 999, `keine dreistellige Zahl: ${n}`);
const rechne = (text) => {
  if (/[HZE]/.test(text)) {
    return text.split(' ').reduce((s, t) => s + Number(t.slice(0, -1)) * { H: 100, Z: 10, E: 1 }[t.slice(-1)], 0);
  }
  return text.split('+').reduce((s, t) => s + Number(t.trim()), 0);
};

/* Haus 11: nachrechnen und sicherstellen, dass nie gebündelt oder entbündelt werden muss */
const rechneOp = (a, op, b) => (op === '+' ? a + b : a - b);
const ohneBuendeln = (a, op, b) => {
  const wo = `${a} ${op} ${b}`;
  assert(['+', '-'].includes(op) && Number.isInteger(a) && Number.isInteger(b) && a > 0 && b > 0, wo);
  const c = rechneOp(a, op, b);
  assert(c > 0 && c <= 999, `Ergebnis außerhalb: ${wo} = ${c}`);
  const x = L.stellen(a), y = L.stellen(b);
  for (const s of ['h', 'z', 'e']) {
    if (op === '-') assert(x[s] >= y[s], 'entbündeln nötig: ' + wo);
    // 90 + 10 = 100 und 3 + 7 = 10 stehen so im Heft
    else if (!(c === 100 && a < 100) && !(c === 10 && a < 10)) assert(x[s] + y[s] <= 9, 'bündeln nötig: ' + wo);
  }
};
/* Haus 12: halbschriftlich, nie ein Hunderterübergang */
const stachelig = (a, b) => b < 10 && a % 10 < b;
// Subtrahend mit drei Ziffern (HZE − HZE) oder zwei Ziffern (HZE − ZE), nie mit einer Null darin
const halbSubtrahend = (b) => {
  assert(Number.isInteger(b) && b >= 11 && b <= 999, `kein zwei- oder dreistelliger Subtrahend: ${b}`);
  const y = L.stellen(b);
  assert(y.z >= 1 && y.e >= 1 && (b < 100 ? y.h === 0 : y.h >= 1), `Null im Subtrahenden ${b}`);
};
const ohneZerlegung = (a, b) => {
  dreistellig(a); halbSubtrahend(b);
  const x = L.stellen(a), y = L.stellen(b);
  ['h', 'z', 'e'].forEach((s) => { assert((s === 'h' && b < 100) || (y[s] >= 1 && x[s] > y[s]), `ohne Zerlegung geht nicht: ${a} - ${b}`); });
  assert(x.h >= y.h);
};
const mitZerlegung = (a, b) => {
  dreistellig(a); halbSubtrahend(b);
  const x = L.stellen(a), y = L.stellen(b);
  assert((b < 100 || x.h > y.h) && y.z >= 1 && x.z > y.z && y.e > x.e && x.e >= 1, `mit Zerlegung passt nicht: ${a} - ${b}`);
  assert(L.schrittFolge(a, b).mit);
};
const halbArt = (t, wie = 'egal') => {
  const mit = L.schrittFolge(t.a, t.b).mit;
  if (mit) mitZerlegung(t.a, t.b); else ohneZerlegung(t.a, t.b);
  if (typeof t.mit === 'boolean') assert.strictEqual(t.mit, mit, `mit/ohne falsch markiert: ${t.a} - ${t.b}`);
  if (wie !== 'egal') assert.strictEqual(mit, wie, `falsche Art: ${t.a} - ${t.b}`);
};
// leichte Aufgabe: nur ein Einer-, Zehner- oder Hunderter-Schritt, nie ein Übergang
const einfach = (a, b) => {
  dreistellig(a);
  const x = L.stellen(a);
  if (b < 10) assert(b >= 1 && b < x.e, `Einer reichen nicht: ${a} - ${b}`);
  else if (b < 100) assert(b % 10 === 0 && b / 10 < x.z, `Zehner reichen nicht: ${a} - ${b}`);
  else assert(b % 100 === 0 && b / 100 < x.h, `Hunderter reichen nicht: ${a} - ${b}`);
  dreistellig(a - b);
};
const einTeil = (b) => assert((b >= 100 && b % 100 === 0) || (b >= 10 && b < 100 && b % 10 === 0), 'keine glatte Zahl: ' + b);

const pruefe = {
  vergleich(a) {
    dreistellig(a.a); dreistellig(a.b);
    assert(['waage', 'holz', 'hze', 'zahl'].includes(a.bild));
  },
  merksatz(a) { assert(['Hunderter', 'Zehner', 'Einer'].includes(a.loesung)); },
  entschieden(a) { dreistellig(a.a); dreistellig(a.b); assert.notStrictEqual(a.a, a.b); },
  waageLegen(a) { dreistellig(a.ziel); },
  gleichViel(a) {
    dreistellig(a.zahl);
    a.optionen.forEach((o) => assert.strictEqual(rechne(o.text), o.wert, `Rechnung "${o.text}" ergibt nicht ${o.wert}`));
    assert(a.optionen.some((o) => o.wert === a.zahl), 'keine richtige Rechnung');
    assert(a.optionen.some((o) => o.wert !== a.zahl), 'keine falsche Rechnung');
    assert.strictEqual(new Set(a.optionen.map((o) => o.text)).size, a.optionen.length, 'doppelte Rechnung');
  },
  ballons(a) {
    a.zahlen.forEach(dreistellig);
    assert.strictEqual(new Set(a.zahlen).size, a.zahlen.length, 'doppelte Ballonzahl');
  },
  ordnen(a) {
    assert.strictEqual(a.zahlen.length, 5);
    a.zahlen.forEach(dreistellig);
    assert.strictEqual(new Set(a.zahlen).size, 5, 'doppelte Zahl beim Ordnen');
  },
  ziffern(a) {
    assert.strictEqual(new Set(a.ziffern).size, 3);
    assert(a.loesungen.length >= 1);
    const alle = L.permutationen(a.ziffern);
    alle.forEach(dreistellig);
    let soll;
    if (a.ziel === 'groesste') soll = [Math.max(...alle)];
    else if (a.ziel === 'kleinste') soll = [Math.min(...alle)];
    else soll = alle.filter((n) => n > a.von && n < a.bis);
    assert.deepStrictEqual(a.loesungen.slice().sort(), soll.sort());
  },
  luecke(a) {
    assert(/^\d_\d$|^\d\d_$/.test(a.muster), a.muster);
    const soll = [];
    for (let d = 0; d < 10; d++) {
      const n = Number(a.muster.replace('_', d));
      dreistellig(n);
      if ((a.zeichen === '<' && n < a.rechts) || (a.zeichen === '>' && n > a.rechts)) soll.push(d);
    }
    assert.deepStrictEqual(a.loesungen, soll);
    assert(soll.length >= 2 && soll.length <= 7);
  },
  raetsel(a) {
    dreistellig(a.loesung);
    a.kandidaten.forEach(dreistellig);
    assert.strictEqual(new Set(a.kandidaten).size, a.kandidaten.length);
    assert(a.kandidaten.length >= 5, 'zu wenige Karten');
    const passend = a.kandidaten.filter((n) => a.hinweise.every((h) => h.passt(n)));
    assert.deepStrictEqual(passend, [a.loesung], 'Rätsel ist nicht eindeutig');
  },
  fehler(a) {
    assert.strictEqual(a.aussagen.length, 6);
    a.aussagen.forEach((x) => {
      dreistellig(x.a); dreistellig(x.b);
      assert.strictEqual(x.stimmt, L.zeichen(x.a, x.b) === x.zeichen);
    });
    const falsch = a.aussagen.filter((x) => !x.stimmt).length;
    assert(falsch >= 2 && falsch <= 3);
  },

  /* Haus 9 */
  anzahlen(a) { dreistellig(a.zahl); },
  legen(a) { dreistellig(a.zahl); },
  schreibzahl(a) { dreistellig(a.zahl); assert.strictEqual(typeof a.wirr, 'boolean'); },
  frage(a) {
    assert(a.antworten.includes(a.richtig));
    assert.strictEqual(new Set(a.antworten).size, a.antworten.length);
  },
  aufraeumen(a) {
    dreistellig(a.zahl);
    const { h, z, e } = L.stellen(a.zahl);
    assert(h + z + e <= 30, 'passt nicht ins Streufeld');
  },
  blitz(a) { dreistellig(a.zahl); assert(a.sekunden >= 2); },
  verbinde(a) {
    assert(a.zahlen.length >= 3);
    a.zahlen.forEach(dreistellig);
    assert.strictEqual(new Set(a.zahlen).size, a.zahlen.length, 'doppelte Zahl beim Verbinden');
  },
  stempeln(a) { dreistellig(a.zahl); },
  baukasten(a) {
    dreistellig(a.zahl);
    // jedes Wort, das gebraucht wird, liegt in der passenden Gruppe der Wortbank
    L.zahlwortTeile(a.zahl).forEach((t) => {
      if (t.art !== 'und') assert((a.bank[t.art] || []).includes(t.text), `Baukasten ${a.zahl}: „${t.text}“ fehlt`);
    });
    assert(L.zahlwortTeile(a.zahl).some((t) => t.art === 'und'), 'Baukasten braucht „und“: ' + a.zahl);
    ['H', 'E', 'Z'].forEach((k) => assert.strictEqual(new Set(a.bank[k]).size, a.bank[k].length));
  },
  reihenfolge(a) { assert(['schreibe', 'spreche'].includes(a.wie)); },
  ziffernfolge(a) {
    const { h, z, e } = L.stellen(a.zahl);
    assert(['schreibe', 'spreche'].includes(a.wie));
    assert.strictEqual(new Set([h, z, e]).size, 3, 'gleiche Ziffern: ' + a.zahl);
    assert(z >= 2 && e >= 1, 'Sprechfolge wäre unklar: ' + a.zahl);
  },
  dreher(a) {
    assert.strictEqual(a.optionen.length, 4);
    assert.strictEqual(new Set(a.optionen).size, 4);
    assert(a.optionen.includes(a.zahl));
    a.optionen.forEach(dreistellig);
    assert.strictEqual(new Set(a.optionen.map(L.zahlwort)).size, 4);
  },
  diktat(a) { dreistellig(a.zahl); },
  buendeln(a) {
    dreistellig(a.zahl);
    assert.strictEqual(a.h * 100 + a.z * 10 + a.e, a.zahl);
    assert(a.z >= 10 || a.e >= 10, 'nichts zu bündeln');
    assert(a.z <= 18 && a.e <= 18);
  },
  schieben(a) {
    // alle Möglichkeiten unabhängig nachrechnen
    const start = [a.h, a.z, a.e];
    const ergebnisse = [];
    for (let von = 0; von < 3; von++) {
      for (let nach = 0; nach < 3; nach++) {
        if (von === nach || !start[von] || start[nach] === 9) continue;
        const neu = start.slice();
        neu[von]--; neu[nach]++;
        const n = neu[0] * 100 + neu[1] * 10 + neu[2];
        if (n >= 100) ergebnisse.push(n);
      }
    }
    assert(ergebnisse.includes(a.soll), 'Ziel nicht mit einem Plättchen erreichbar');
    if (a.ziel === 'groesste') assert.strictEqual(a.soll, Math.max(...ergebnisse));
    if (a.ziel === 'kleinste') assert.strictEqual(a.soll, Math.min(...ergebnisse));
  },
  stellenraetsel(a) {
    dreistellig(a.zahl);
    const passend = [];
    for (let x = 100; x <= 999; x++) if (a.hinweise.every((h) => h.passt(x))) passend.push(x);
    assert.deepStrictEqual(passend, [a.zahl], 'Stellen-Rätsel ist nicht eindeutig');
  },
  wortSchreiben(a) { dreistellig(a.zahl); assert.strictEqual(L.wortHinweis(a.zahl, L.zahlwort(a.zahl)), null); },

  /* Haus 11 */
  paeckchen(a) {
    assert(a.zeilen.length >= 2 && a.zeilen.length <= 4);
    a.zeilen.forEach((z) => { ohneBuendeln(z.a, z.op, z.b); assert(['a', 'b', 'c'].includes(z.luecke)); });
    a.zeilen.filter((z) => z.luecke === 'b' && z.b >= 100 && z.b % 10 !== 0).forEach((z) => assert(['h', 'z', 'e'].every((s) => L.stellen(z.b)[s] >= 1), 'Null im Subtrahenden ' + z.b));
  },
  bildrechnung(a) {
    ohneBuendeln(a.a, a.op, a.b);
    einTeil(a.b);
    assert(a.a >= 100 && rechneOp(a.a, a.op, a.b) >= 100 && a.a <= 999);
  },
  legerechnen(a) {
    this.bildrechnung(a);
    assert(a.b / (a.b >= 100 ? 100 : 10) <= 6, `zu viele Teile zu ziehen: ${a.a}${a.op}${a.b}`);
  },
  aendert(a) { this.bildrechnung(a); },
  merkspruch(a) { assert(['H', 'Z'].includes(a.wie)); },
  denkzahl(a) { ohneBuendeln(a.a, a.op, a.b); },
  mauer(a) {
    const s = a.steine;
    assert.strictEqual(s.length, 6);
    assert.strictEqual(s[3], s[0] + s[1]);
    assert.strictEqual(s[4], s[1] + s[2]);
    assert.strictEqual(s[5], s[3] + s[4]);
    [[s[0], s[1]], [s[1], s[2]], [s[3], s[4]]].forEach(([x, y]) => ohneBuendeln(x, '+', y));
    // aus den vorgegebenen Steinen lassen sich alle anderen ausrechnen
    const bekannt = new Set(a.gegeben);
    for (let i = 0; i < 6; i++) {
      for (const d of [[0, 1, 3], [1, 2, 4], [3, 4, 5]]) if (d.filter((x) => bekannt.has(x)).length === 2) d.forEach((x) => bekannt.add(x));
    }
    assert.strictEqual(bekannt.size, 6, 'Mauer nicht lösbar: ' + a.gegeben);
    assert.strictEqual(a.gegeben.length, 3);
  },
  karten(a) {
    assert(['bauen', 'fehlt', 'lesen'].includes(a.wie), 'Art ' + a.wie);
    assert(a.zahl >= 100 && a.zahl <= 999);
    const s = L.stellen(a.zahl);
    assert.deepStrictEqual(a.karten, [s.h * 100, s.z * 10, s.e].filter((w) => w > 0), 'Karten der Zahl');
    const gueltig = (w) => /^[1-9]0{0,2}$/.test(String(w));
    [...a.bank, ...a.karten, ...a.vorgelegt].forEach((w) => assert(gueltig(w), 'Karte ' + w));
    assert.strictEqual(new Set(a.bank).size, a.bank.length, 'Karten doppelt');
    a.vorgelegt.forEach((w) => assert(a.karten.includes(w)));
    if (a.wie === 'lesen') { assert.strictEqual(a.bank.length, 0); assert.strictEqual(a.vorgelegt.length, 0); }
    if (a.wie === 'bauen') {
      assert.strictEqual(a.vorgelegt.length, 0);
      assert.strictEqual(a.bank.length, 6);
      a.karten.forEach((w) => assert.strictEqual(a.bank.filter((x) => x === w).length, 1, 'Karte ' + w + ' fehlt in der Bank'));
    }
    if (a.wie === 'fehlt') {
      const fehlt = a.karten.filter((w) => !a.vorgelegt.includes(w));
      assert.strictEqual(fehlt.length, 1, 'genau eine Karte fehlt');
      assert.strictEqual(a.bank.length, 4);
      assert.deepStrictEqual(a.bank.filter((w) => a.karten.includes(w)), fehlt, 'in der Bank nur die fehlende echte Karte');
    }
    if (a.wie !== 'lesen') a.bank.filter((w) => !a.karten.includes(w)).forEach((w) => assert(!a.karten.includes(w)));
  },
  bogenschiessen(a) {
    halbArt(a);
    assert.strictEqual(a.op, '-');
    assert.strictEqual(a.optionen.length, 5, 'fünf Scheiben');
    assert.strictEqual(new Set(a.optionen).size, 5);
    assert.strictEqual(a.optionen.filter((n) => n === a.a - a.b).length, 1, 'genau eine richtige Scheibe');
    a.optionen.forEach((n) => assert(n > 0 && n <= 999, 'Zahl auf der Scheibe ' + n));
  },
  rennauto(a) {
    halbArt(a);
    assert.strictEqual(a.op, '-');
    assert.strictEqual(a.optionen.length, 4, 'vier Autos');
    assert.strictEqual(new Set(a.optionen).size, 4);
    assert.strictEqual(a.optionen.filter((n) => n === a.a - a.b).length, 1, 'genau ein richtiges Auto');
    a.optionen.forEach((n) => assert(n > 0 && n <= 999, 'Startnummer ' + n));
  },
  ergebnisballons(a) {
    if (a.mit) mitZerlegung(a.a, a.b); else ohneBuendeln(a.a, a.op, a.b);
    assert.strictEqual(a.optionen.length, 5);
    assert.strictEqual(new Set(a.optionen).size, 5);
    assert(a.optionen.includes(rechneOp(a.a, a.op, a.b)));
    a.optionen.forEach((n) => assert(n > 0 && n <= 999, 'Ballonzahl ' + n));
  },
  friedafehler(a) {
    assert.strictEqual(a.zeilen.length, 4);
    a.zeilen.forEach((z) => {
      if (a.halb) halbArt(z); else ohneBuendeln(z.a, z.op, z.b);
      assert.strictEqual(z.stimmt, z.ergebnis === rechneOp(z.a, z.op, z.b));
      assert(z.ergebnis > 0 && z.ergebnis <= 999, 'Friedas Ergebnis ' + z.ergebnis);
    });
    assert.strictEqual(a.zeilen.filter((z) => !z.stimmt).length, 2);
  },

  /* Haus 12 */
  zwergriese(a) {
    assert.strictEqual(a.zeilen.length, 3);
    assert(['Z', 'H'].includes(a.frage));
    const [z, r, g] = a.zeilen;
    assert(z.a < 10 && r.a >= 10 && r.a < 100 && g.a >= 100, 'Zwerg, Riese, großer Riese');
    assert(z.b === r.b && r.b === g.b && z.b >= 0 && z.b <= z.a, 'gleicher Subtrahend');
    assert(z.a % 10 === r.a % 10 && r.a % 10 === g.a % 10 && z.a >= z.b, 'Einer reichen immer');
    assert.strictEqual(g.a % 100, r.a, 'der große Riese verlängert den Riesen nach vorn');
  },
  zerlegen(a) {
    dreistellig(a.a);
    assert(L.stellen(a.a).z >= 1 && a.a % 10 >= 1 && a.b > a.a % 10 && a.b <= 9, `kein Stachel zum Zerlegen: ${a.a} - ${a.b}`);
  },
  stachel(a) {
    dreistellig(a.a);
    assert(L.stellen(a.a).z >= 1);
    assert.strictEqual(a.bs.length, 3);
    assert.strictEqual(new Set(a.bs).size, 3);
    a.bs.forEach((b) => assert(b >= 1 && b <= 9));
    const n = a.bs.filter((b) => stachelig(a.a, b)).length;
    assert(n >= 1 && n <= 2, 'ein oder zwei Stachelaufgaben');
  },
  vorhersage(a) {
    dreistellig(a.a);
    assert(a.b >= 1 && a.b <= 9);
    if (stachelig(a.a, a.b)) assert(L.stellen(a.a).z >= 1);
  },
  zerlegungswahl(a) { halbArt(a); },
  schritte(a) {
    halbArt(a);
    assert.strictEqual(typeof a.material, 'boolean');
    const f = L.schrittFolge(a.a, a.b), y = L.stellen(a.b), x = L.stellen(a.a);
    assert.strictEqual(f.r1, a.a - y.h * 100);
    assert.strictEqual(f.r2, f.r1 - y.z * 10);
    assert.strictEqual(f.c, a.a - a.b);
    assert(f.c >= 100, 'kein Hunderterübergang');
    if (f.mit) {
      assert.strictEqual(f.e1, x.e);
      assert.strictEqual(f.e1 + f.e2, y.e);
      assert(f.e2 >= 1 && f.zehner % 10 === 0 && f.zehner - f.e2 === f.c && L.stellen(f.r2).z >= 1);
    } else assert.strictEqual(f.r2 - y.e, f.c);
  },
  raetselwort(a) {
    assert(a.wort.length >= 4 && a.wort.length <= 5, 'Wortlänge: ' + a.wort);
    assert.strictEqual(a.zeilen.map((z) => z.buchstabe).join(''), a.wort);
    a.zeilen.forEach((z) => { einfach(z.a, z.b); assert(z.b >= 1 && z.b <= 8, 'Lösungswort nur mit Einern: ' + z.b); });
    assert(fs.existsSync(path.join(wurzel, 'assets/bilder', a.bild + '.svg')), 'Bild fehlt: ' + a.bild);
    assert(L.LOESUNGSWOERTER.some(([w, b]) => w === a.wort && b === a.bild));
  },
  kette(a) {
    halbArt(a);
    const k = L.kettenSchritte(a.a, a.b), mit = L.schrittFolge(a.a, a.b).mit;
    // HZE − ZE hat keinen Hunderter-Schritt: eine Karte weniger
    assert.strictEqual(k.length, (mit ? 4 : 3) - (a.b < 100 ? 1 : 0));
    assert.strictEqual(k[0].von, a.a);
    k.forEach((s, i) => {
      assert(s.ab > 0 && s.bis === s.von - s.ab, 'Kettenglied rechnet falsch');
      if (i) assert.strictEqual(s.von, k[i - 1].bis, 'Kette reißt ab');
    });
    assert.strictEqual(k[k.length - 1].bis, a.a - a.b);
    assert.strictEqual(k.reduce((n, s) => n + s.ab, 0), a.b);
    assert.strictEqual(new Set(k.map((s) => `${s.von}-${s.ab}`)).size, k.length, 'doppelte Karte');
  },
  route(a) {
    halbArt(a);
    const noetig = L.kettenSchritte(a.a, a.b).map((s) => s.ab);
    // zwei gleiche Chips gibt es nur, wenn die Rechnung sie zweimal braucht (z. B. 971 − 652 mit 1 und 1)
    const uebrig = a.chips.slice();
    noetig.forEach((n) => { const i = uebrig.indexOf(n); assert(i >= 0, 'Chip fehlt: ' + n); uebrig.splice(i, 1); });
    assert.strictEqual(new Set(uebrig).size, uebrig.length, 'doppelter Lockvogel-Chip');
    uebrig.forEach((n) => assert(!noetig.includes(n), 'Lockvogel gleicht einem nötigen Chip: ' + n));
    assert(a.chips.length >= noetig.length + 2 && a.chips.length <= noetig.length + 3, 'Zahl der Chips');
    a.chips.forEach((n) => assert(Number.isInteger(n) && n >= 1 && n < 1000));
    // jeder Weg zum Ziel ist rechnerisch richtig; es muss mindestens einen geben
    const summen = new Set([0]);
    a.chips.forEach((n) => [...summen].forEach((t) => summen.add(t + n)));
    assert(summen.has(a.b), 'Route nicht lösbar');
    if (a.mit) assert(!a.chips.includes(L.stellen(a.b).e), 'Einer-Chip würde die Zerlegung umgehen');
  },
  tresor(a) {
    dreistellig(a.a); halbSubtrahend(a.b);
    assert.strictEqual(a.c, a.a - a.b);
    const x = L.stellen(a.a), y = L.stellen(a.b), c = L.stellen(a.c);
    ['h', 'z', 'e'].forEach((t) => assert((t === 'h' && a.b < 100 ? c.h === x.h : y[t] >= 1 && c[t] < x[t]) && c[t] === x[t] - y[t], `Tresor ${a.a} - ${a.b}`));
  },
  geschichte(a) {
    halbArt(a);
    assert(['weg', 'rest'].includes(a.typ), 'nur Geschichten, die zu einer Minusaufgabe führen');
    // keine Ergänzungs- oder Vergleichsfragen („fehlen noch“, „mehr“, „dazu“): daraus würde eine Plusaufgabe
    assert(!/fehlen|\bmehr\b|dazu|zusammen|insgesamt/i.test(a.text), 'Geschichte führt zu Plus: ' + a.text);
    if (a.typ === 'rest') assert(/viel/i.test(a.text) || /Dann kamen/.test(a.text), 'rest-Geschichte: Anfang, Weggang, Rest');
    // ganze Gleichungen zur Auswahl, auch mit Platzhalter: weg → a − b = ?, rest → a − ? = b
    assert.strictEqual(a.optionen.length, 4);
    assert.strictEqual(new Set(a.optionen.map((o) => o.text)).size, 4, 'Gleichungen doppelt');
    a.optionen.forEach((o) => assert(/=/.test(o.text), 'Gleichung ohne Gleichheitszeichen: ' + o.text));
    const ok = a.optionen.filter((o) => o.ok);
    assert.strictEqual(ok.length, 1);
    const M = '\u2212';
    assert.strictEqual(ok[0].text, a.typ === 'weg' ? `${a.a} ${M} ${a.b} = ?` : `${a.a} ${M} ? = ${a.b}`, 'passende Gleichung');
    // Mathematisch richtige Gleichungen (Ergänzen b + ? = a, Unterschied a − b = ? bei „rest“) dürfen nie als falsch gelten
    a.optionen.filter((o) => !o.ok).forEach((o) => {
      assert.notStrictEqual(o.text, `${a.b} + ? = ${a.a}`);
      if (a.typ === 'rest') assert.notStrictEqual(o.text, `${a.a} ${M} ${a.b} = ?`);
    });
    a.optionen.filter((o) => !o.ok).forEach((o) => assert(o.tipp && o.tipp.length > 10, 'Tipp fehlt'));
    assert(new RegExp(`\\b${a.a}\\b`).test(a.text) && new RegExp(`\\b${a.b}\\b`).test(a.text), 'Zahlen fehlen im Text');
    assert(new RegExp(`\\b${a.a - a.b}\\b`).test(a.antwort), 'Antwort nennt das Ergebnis nicht');
    assert(!/[{}]/.test(a.text + a.antwort), 'Platzhalter nicht ersetzt');
    assert(fs.existsSync(path.join(wurzel, 'assets/bilder', a.bild + '.svg')));
  },
  legeluecke(a) {
    dreistellig(a.a); halbSubtrahend(a.b);
    const x = L.stellen(a.a), y = L.stellen(a.b), c = L.stellen(a.a - a.b);
    ['h', 'z', 'e'].forEach((s) => assert((s === 'h' && a.b < 100 ? true : y[s] >= 1) && x[s] >= y[s] && c[s] === x[s] - y[s], `Platzhalter ${a.a} - ${a.b}`));
    assert(a.a - a.b >= 10);
  },
};

// Grundregeln
assert.strictEqual(L.satz(214, 321), '214 ist kleiner als 321.');
assert.strictEqual(L.satz(214, 112), '214 ist größer als 112.');
assert.strictEqual(L.satz(214, 214), '214 ist gleich viel wie 214.');
assert.strictEqual(L.entscheidend(236, 415), 'H');
assert.strictEqual(L.entscheidend(573, 528), 'Z');
assert.strictEqual(L.entscheidend(315, 312), 'E');
assert.strictEqual(L.entscheidend(679, 679), null);
assert.strictEqual(L.summe(L.summanden(705)), '700 + 5');

// Zahlenpaare: die gewünschte Stelle entscheidet wirklich
for (let i = 0; i < 20000; i++) {
  for (const art of ['H', 'Z', 'E']) {
    const [a, b] = L.paar(art);
    dreistellig(a); dreistellig(b);
    assert.strictEqual(L.entscheidend(a, b), art);
  }
  const [x, y] = L.paar('=');
  assert.strictEqual(x, y);
}

// Alle Zimmer aller Häuser: Booklet-Durchgang und viele Zufallsdurchgänge
for (const haus of MH.haeuser) {
  const ids = haus.etagen.flatMap((e) => e.raeume.map((r) => r.id));
  assert.strictEqual(new Set(ids).size, ids.length, 'doppelte Zimmer-Kennung');
  ids.forEach((id) => assert(/^[a-z0-9-]{1,40}$/.test(id), 'Kennung passt nicht zur Datenbank: ' + id));
  haus.koennen.forEach((k) => k.raeume.forEach((id) => assert(ids.includes(id), 'unbekanntes Zimmer ' + id)));
  haus.etagen.forEach((e) => assert(['leicht', 'mittel', 'schwer'].includes(e.stufe)));

  for (const raum of haus.etagen.flatMap((e) => e.raeume)) {
    for (let lauf = 0; lauf < 1500; lauf++) {
      const aufgaben = raum.aufgaben(lauf === 0);
      assert(aufgaben.length >= 3, raum.id);
      for (const a of aufgaben) {
        try { pruefe[a.art](a); } catch (e) {
          console.error('Fehler in Zimmer', raum.id, JSON.stringify(a));
          throw e;
        }
        geprueft++;
      }
    }
  }

  // Passen die „Dann die …“-Zimmer zur jeweiligen Stelle?
  const erwartet = haus.nummer === 10 ? { hunderter: 'H', zehner: 'Z', einer: 'E' } : {};
  for (const raum of haus.etagen.flatMap((e) => e.raeume)) {
    if (!erwartet[raum.id]) continue;
    for (let lauf = 0; lauf < 500; lauf++) {
      raum.aufgaben(lauf === 0).filter((a) => a.art === 'vergleich').forEach((a) => {
        const s = L.entscheidend(a.a, a.b);
        assert(s === erwartet[raum.id] || (raum.id === 'einer' && s === null), `${raum.id}: ${a.a}/${a.b}`);
      });
    }
  }
}

// Booklet-Zahlen stichprobenartig
const zimmerIn = (nummer) => (id) => MH.haeuser.find((h) => h.nummer === nummer).etagen.flatMap((e) => e.raeume).find((r) => r.id === id);
const raum = zimmerIn(10);
assert.deepStrictEqual(raum('waage').aufgaben(true).slice(0, 3).map((a) => [a.a, a.b]), [[214, 214], [214, 321], [214, 112]]);
assert.deepStrictEqual(raum('gleich-viel').aufgaben(true).map((a) => a.optionen.filter((o) => o.wert === a.zahl).length), [1, 1, 1, 1, 1, 1]);

// Haus 9: die Zahlen aus dem Booklet
const neun = zimmerIn(9);
const zahlenIn = (id) => neun(id).aufgaben(true).filter((a) => a.zahl).map((a) => a.zahl);
assert.deepStrictEqual(MH.haeuser.map((h) => h.nummer), [9, 10, 11, 12]);
assert.deepStrictEqual(zahlenIn('wie-viele'), [342, 536, 164, 641, 259]);
assert.deepStrictEqual(zahlenIn('lege'), [241, 173, 358, 519, 406, 290]);
assert.deepStrictEqual(zahlenIn('geheimschrift'), [234, 344, 462, 425, 158, 209]);
assert.deepStrictEqual(neun('verbinden').aufgaben(true)[0].zahlen.slice().sort(), [125, 283, 852, 885, 921]);
assert.deepStrictEqual(zahlenIn('malen').slice(0, 2), [236, 529]);
assert.deepStrictEqual(zahlenIn('baukasten'), [243, 674, 444, 525]);

// Haus 11: die Aufgaben aus dem Booklet
const elf = zimmerIn(11);
const alsText = (z) => `${z.a}${z.op}${z.b}`;
const imHeft = (id) => elf(id).aufgaben(true).flatMap((a) => a.zeilen.map(alsText));
assert.strictEqual(imHeft('minus100').length, 15);
['8-3', '60-20', '90-40', '70-30'].forEach((t) => assert(imHeft('minus100').includes(t), t));
['6+2', '90+10', '40+50'].forEach((t) => assert(imHeft('plus100').includes(t), t));
['400-200', '577-300', '100+200', '339+600'].forEach((t) => assert(imHeft('hunderter').includes(t), t));
['140-20', '673-60', '140+20', '633+60'].forEach((t) => assert(imHeft('zehner').includes(t), t));
assert.deepStrictEqual(elf('bild-minus').aufgaben(true).map(alsText), ['500-200', '234-100', '452-300', '356-40']);
assert.deepStrictEqual(elf('bild-plus').aufgaben(true).map(alsText), ['400+200', '131+100', '314+300', '313+40']);
assert.strictEqual(alsText(elf('wegnehmen').aufgaben(true)[0]), '900-400');
assert.strictEqual(alsText(elf('dazulegen').aufgaben(true)[0]), '500+400');
assert.deepStrictEqual(elf('stangen').aufgaben(true).slice(0, 2).map(alsText), ['234-20', '231+10']);

// Haus 12: die Aufgaben aus dem Booklet
const zw = zimmerIn(12);
const paare = (id, n) => zw(id).aufgaben(true).slice(0, n).map((a) => [a.a, a.b]);
assert.deepStrictEqual(zw('zwerg-riese').aufgaben(true).map((a) => a.zeilen.map((z) => z.a)), [[7, 37, 537], [8, 48, 648], [9, 99, 999], [1, 61, 161], [5, 35, 235]]);
assert.deepStrictEqual(zw('zwerg-riese').aufgaben(true).map((a) => a.zeilen[0].b), [4, 5, 7, 0, 3]);
assert.deepStrictEqual(paare('zerlegen', 3), [[243, 8], [491, 3], [812, 5]]);
assert.deepStrictEqual(zw('stachel').aufgaben(true).map((a) => [a.a, a.bs]), [[122, [1, 2, 3]], [216, [7, 8, 5]], [346, [5, 7, 6]], [734, [3, 9, 7]]]);
// Beim ersten Besuch stehen die Booklet-Aufgaben mit dreistelligem Subtrahenden hinter den neuen mit zweistelligem (HZE − ZE)
const paareAb = (id, von, bis) => zw(id).aufgaben(true).slice(von, bis).map((a) => [a.a, a.b]);
assert.deepStrictEqual(paareAb('legen-ohne', 3, 4), [[246, 123]]);
assert.deepStrictEqual(paareAb('schritte-ohne', 3, 4), [[835, 312]]);
assert.deepStrictEqual(paareAb('schritt-ballons', 5, 7), [[326, 113], [785, 364]]);
assert.deepStrictEqual(paareAb('legen-mit', 1, 3), [[231, 122], [452, 235]]);
assert.deepStrictEqual(paareAb('schritte-mit', 1, 4), [[453, 235], [871, 349], [835, 517]]);
assert.deepStrictEqual(paareAb('mit-ballons', 2, 6), [[485, 326], [622, 514], [837, 429], [748, 539]]);
assert.deepStrictEqual(zw('platzhalter').aufgaben(true).slice(0, 2).flatMap((a) => a.zeilen.map((z) => [z.a, z.a - z.b])),
  [[342, 131], [234, 122], [537, 222], [657, 315], [944, 31], [699, 466], [892, 60]]);
assert.deepStrictEqual(zw('platzhalter-legen').aufgaben(true).slice(1, 3).map((a) => [a.a, a.a - a.b]), [[342, 131], [748, 324]]);
assert.deepStrictEqual(zw('kette').aufgaben(true).slice(3).map((a) => [a.a, a.b]), [[452, 235]]);
assert.deepStrictEqual(zw('tresor').aufgaben(true).slice(1).map((a) => [a.a, a.c]), [[342, 131], [748, 324], [932, 621]]);
// Mit oder ohne Zerlegung wird richtig erkannt
assert(L.schrittFolge(246, 123).mit === false && L.schrittFolge(231, 122).mit === true);
assert(stachelig(243, 8) && !stachelig(122, 2) && stachelig(734, 9));
// Haus 12: die neuen Formate und die Verteilung auf die Etagen
const etage = (id) => MH.haeuser.find((h) => h.nummer === 12).etagen.find((e) => e.raeume.some((r) => r.id === id)).name;
assert.strictEqual(etage('zehner-frage'), '1. Stock', 'Ändert sich der Zehner? ist mittelschwer');
assert.deepStrictEqual(['raetselwort', 'zerlegen', 'stachel'].map(etage), ['Erdgeschoss', 'Erdgeschoss', 'Erdgeschoss']);
assert.deepStrictEqual(['kette', 'legen-ohne', 'ohne-oder-mit'].map(etage), ['1. Stock', '1. Stock', '1. Stock']);
assert.deepStrictEqual(['route', 'tresor', 'geschichten'].map(etage), ['Dachgeschoss', 'Dachgeschoss', 'Dachgeschoss']);
assert.strictEqual(MH.haeuser.find((h) => h.nummer === 12).etagen.flatMap((e) => e.raeume).length, 20);
// Haus 9: „Zahlenkarten“ liegt im obersten Stockwerk, damit bei Kindern, die schon weiter sind, keine Etage wieder zugeht
const haus9 = MH.haeuser.find((h) => h.nummer === 9);
assert.strictEqual(haus9.etagen.flatMap((e) => e.raeume).length, 16);
assert.strictEqual(haus9.etagen[2].raeume[haus9.etagen[2].raeume.length - 1].id, 'zahlenkarten');
assert.deepStrictEqual(haus9.etagen[0].raeume.map((r) => r.id), ['wie-viele', 'lege', 'geheimschrift', 'aufraeumen', 'blitzblick']);
assert.deepStrictEqual(haus9.etagen[1].raeume.map((r) => r.id), ['verbinden', 'malen', 'baukasten', 'frieda', 'dreher']);
// Haus 12: Das Zimmer „Schritt-Ballons“ zeigt jetzt Rennautos, behält aber seine Kennung (Fortschritt bleibt)
assert(MH.haeuser.find((h) => h.nummer === 12).etagen.flatMap((e) => e.raeume).some((r) => r.id === 'schritt-ballons' && r.titel === 'Rennauto'));
assert.deepStrictEqual(L.kettenSchritte(452, 235).map((s) => [s.von, s.ab, s.bis]), [[452, 200, 252], [252, 30, 222], [222, 2, 220], [220, 3, 217]]);
assert.deepStrictEqual(L.kettenSchritte(456, 234).map((s) => s.stelle), ['H', 'Z', 'E']);
// Zahlen statt Ziffern in den Hinweisen der Schritte
assert.strictEqual(L.schrittHinweis(456, 30, 486).startsWith('Achtung, hier steht minus'), true);
assert(/Rechne mit den Zehnern: 50 − 30\./.test(L.schrittHinweis(456, 30, 436)), L.schrittHinweis(456, 30, 436));
assert(/Rechne mit den Hundertern: 400 − 200\./.test(L.schrittHinweis(456, 200, 356)), L.schrittHinweis(456, 200, 356));
assert(/Rechne mit den Einern: 6 − 4\./.test(L.schrittHinweis(456, 4, 454)), L.schrittHinweis(456, 4, 454));
assert(/nur die Zehner/.test(L.schrittHinweis(456, 30, 530)), L.schrittHinweis(456, 30, 530));
assert(/nur die Einer/.test(L.schrittHinweis(456, 4, 400)), L.schrittHinweis(456, 4, 400));
assert.strictEqual(L.einfachHinweis(456, 30, 486), L.schrittHinweis(456, 30, 486));
assert.strictEqual(L.einfachHinweis(456, 4, 460), L.halbHinweis(456, 4, 460));
for (let i = 0; i < 3000; i++) { const t = L.einfachAufgabe(); einfach(t.a, t.b); }
// Hinweise bei Schritten
assert(/Zerlege die 5: erst 2, dann 3/.test(L.rechenHinweis(452, '-', 235, 227)));
assert(/Einer fehlen noch/.test(L.rechenHinweis(456, '-', 234, 226)));
assert(/Nur die Einer ändern sich/.test(L.rechenHinweis(537, '-', 4, 500)));
assert(/Schau auf die Zehner: 3 − \? = 2/.test(L.zeilenHinweis({ a: 234, op: '-', b: 112, luecke: 'b' }, 122)));

// Haus 12: Subtrahend mit zwei Ziffern (HZE − ZE), die Hunderter bleiben unberührt
assert.deepStrictEqual(L.kettenSchritte(547, 32).map((s) => [s.von, s.ab, s.bis, s.stelle]), [[547, 30, 517, 'Z'], [517, 2, 515, 'E']]);
assert.deepStrictEqual(L.kettenSchritte(556, 38).map((s) => [s.von, s.ab, s.bis]), [[556, 30, 526], [526, 6, 520], [520, 2, 518]]);
assert.deepStrictEqual(L.schrittFolge(556, 38), { mit: true, r1: 556, r2: 526, e1: 6, e2: 2, zehner: 520, c: 518 });
assert(/Zehner fehlen noch\. Rechne zuerst die Zehner/.test(L.halbHinweis(547, 32, 545)), L.halbHinweis(547, 32, 545));
assert(/Einer fehlen noch/.test(L.halbHinweis(547, 32, 517)));
assert(/3 steht bei den Zehnern und ist 30 wert\. Rechne 547 − 30/.test(L.halbHinweis(547, 32, 542)), L.halbHinweis(547, 32, 542));
assert(/32 hat 3 Zehner und 2 Einer/.test(L.halbHinweis(547, 32, 524)), L.halbHinweis(547, 32, 524));
assert(/in zwei Schritten: erst die Zehner, dann die Einer/.test(L.halbHinweis(547, 32, 999)));
assert(/in drei Schritten/.test(L.halbHinweis(547, 232, 999)));
assert(!/Hunderter/.test(L.halbHinweis(547, 32, 999)));
assert.strictEqual(L.zweistellige(7, 5).filter(Boolean).length, 5);
for (let i = 0; i < 4000; i++) {
  const mit = i % 2 === 0, t = L.halbAufgabe(mit, true);
  assert(t.b >= 11 && t.b <= 99 && t.a - t.b >= 100, `ZE-Aufgabe ${t.a} - ${t.b}`);
  halbArt(t, mit);
  const p = L.platzAufgabe(true);
  assert(p.b >= 11 && p.b <= 99 && L.stellen(p.a).h === L.stellen(p.a - p.b).h, `Platzhalter ZE ${p.a} - ${p.b}`);
  halbSubtrahend(p.b);
}
// Der Subtrahend jeder Aufgabe (für die Verteilung auf die Etagen)
const subtrahenden = (a) => [].concat(a.bs || [], a.zeilen ? a.zeilen.map((z) => z.b) : [], typeof a.b === 'number' ? [a.b] : []);
{
  const haus12 = MH.haeuser.find((h) => h.nummer === 12);
  const zaehle = (etage, erst) => {
    let ze = 0, hze = 0;
    etage.raeume.forEach((r) => r.aufgaben(erst).forEach((a) => subtrahenden(a).forEach((b) => {
      if (b >= 100) hze++; else if (b >= 10) ze++;
    })));
    return [ze, hze];
  };
  for (let lauf = 0; lauf < 300; lauf++) {
    // Erdgeschoss: nur Einer-Subtrahenden
    haus12.etagen[0].raeume.forEach((r) => r.aufgaben(lauf === 0).forEach((a) => subtrahenden(a).forEach((b) => assert(b < 10, `Erdgeschoss mit Subtrahend ${b}`))));
    // 1. Stock: etwa 70 % HZE − ZE, Dachgeschoss: etwa 25 %
    const [z1, h1] = zaehle(haus12.etagen[1], lauf === 0), [z2, h2] = zaehle(haus12.etagen[2], lauf === 0);
    assert.deepStrictEqual([z1, h1], [28, 10], `1. Stock: ${z1} HZE−ZE, ${h1} HZE−HZE`);
    assert.deepStrictEqual([z2, h2], lauf === 0 ? [12, 35] : [12, 36], `Dachgeschoss: ${z2} HZE−ZE, ${h2} HZE−HZE`);
  }
}

// Hinweise nennen die richtige Verwechslung
assert(/nur die Zehner/.test(L.rechenHinweis(345, '+', 20, 545)));
assert(/nur die Hunderter/.test(L.rechenHinweis(345, '+', 200, 365)));
assert(/hier steht minus/.test(L.rechenHinweis(80, '-', 30, 110)));
assert(/kleine Aufgabe/.test(L.rechenHinweis(80, '-', 30, 40)));
assert(/rückwärts: 540 − 200/.test(L.zeilenHinweis({ a: 340, op: '+', b: 200, luecke: 'a' })));
assert(/rückwärts: 100 \+ 30/.test(L.zeilenHinweis({ a: 130, op: '-', b: 30, luecke: 'a' })));

// Zahlwörter
const WOERTER = {
  100: 'einhundert', 101: 'einhunderteins', 110: 'einhundertzehn', 111: 'einhundertelf', 112: 'einhundertzwölf',
  116: 'einhundertsechzehn', 117: 'einhundertsiebzehn', 123: 'einhundertdreiundzwanzig', 125: 'einhundertfünfundzwanzig',
  201: 'zweihunderteins', 236: 'zweihundertsechsunddreißig', 283: 'zweihundertdreiundachtzig', 290: 'zweihundertneunzig',
  361: 'dreihunderteinundsechzig', 406: 'vierhundertsechs', 529: 'fünfhundertneunundzwanzig', 674: 'sechshundertvierundsiebzig',
  852: 'achthundertzweiundfünfzig', 885: 'achthundertfünfundachtzig', 921: 'neunhunderteinundzwanzig', 999: 'neunhundertneunundneunzig',
};
Object.entries(WOERTER).forEach(([n, w]) => assert.strictEqual(L.zahlwort(Number(n)), w));
const alleWoerter = new Set();
for (let n = 100; n <= 999; n++) {
  alleWoerter.add(L.zahlwort(n));
  assert.strictEqual(L.wortHinweis(n, L.zahlwort(n)), null);
}
assert.strictEqual(alleWoerter.size, 900);
assert.strictEqual(L.wortHinweis(243, ' Zweihundert drei und vierzig '), null);
assert.strictEqual(L.wortHinweis(125, 'hundertfünfundzwanzig'), null);
assert.strictEqual(L.wortHinweis(236, 'zweihundertsechsunddreissig'), null);
assert(/Hundertern/.test(L.wortHinweis(243, 'dreihundertzweiundvierzig')));
assert(/zuerst die Einer/.test(L.wortHinweis(243, 'zweihundertvierzigdrei')));
assert(/kommen die Einer/.test(L.wortHinweis(243, 'zweihundertvierunddreißig')));
assert(/„und“/.test(L.wortHinweis(243, 'zweihundertdreivierzig')));
assert(/Ende/.test(L.wortHinweis(243, 'zweihundertdreiundfünfzig')));

// Abzeichen
const abzeichen = (sterne) => MH.abzeichen.berechne(MH.haeuser, sterne);
const leer = abzeichen(() => 0);
assert.strictEqual(leer.length, 25);
assert.strictEqual(new Set(leer.map((a) => a.id)).size, leer.length, 'doppelte Abzeichen-Kennung');
assert(leer.every((a) => !a.verdient && a.ist === 0 && a.soll > 0));
assert(abzeichen(() => 3).every((a) => a.verdient), 'mit allen Sternen muss jedes Abzeichen erreichbar sein');
const einStern = abzeichen((h, r) => (h === 9 && r === 'wie-viele' ? 1 : 0)).filter((a) => a.verdient).map((a) => a.id);
assert.deepStrictEqual(einStern, ['erster-stein']);
const alleMitEinem = abzeichen(() => 1).filter((a) => a.verdient).map((a) => a.id);
assert.deepStrictEqual(alleMitEinem, ['erster-stein', 'fleissige-biene', 'baumeister', 'dachstuermer', 'sternensammler', 'sternenschatz', 'haus9-richtfest', 'haus10-richtfest', 'haus11-richtfest', 'haus12-richtfest']);
for (const h of MH.haeuser) {
  const ids = h.etagen.flatMap((e) => e.raeume.map((r) => r.id));
  (h.abzeichen || []).forEach((a) => a.raeume.forEach((id) => assert(ids.includes(id), 'Abzeichen nennt unbekanntes Zimmer ' + id)));
}

// Jedes Bild, das genannt wird, liegt auch im Projekt
const bilder = leer.map((a) => a.bild).concat(MH.haeuser.flatMap((h) => h.etagen.flatMap((e) => e.raeume.map((r) => r.bild))), 'girl', 'sports-medal', 'trophy');
bilder.filter((b) => !['H', 'Z', 'E'].includes(b)).forEach((b) => assert(fs.existsSync(path.join(wurzel, 'assets/bilder', b + '.svg')), 'Bild fehlt: ' + b));

// Tierliste in der App und in der Datenbank müssen übereinstimmen
globalThis.window = globalThis;
require(path.join(wurzel, 'js/tiere.js'));
const sql = fs.readFileSync(path.join(wurzel, 'supabase/schema.sql'), 'utf8');
const block = sql.match(/tiere constant text\[\] := array\[([\s\S]*?)\];/)[1];
assert.deepStrictEqual([...block.matchAll(/'([^']+)'/g)].map((m) => m[1]), Object.keys(MH.tiere));

console.log(`Alles in Ordnung. ${geprueft} Aufgaben geprüft.`);
