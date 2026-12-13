/* Aufgabenformate zum halbschriftlichen Subtrahieren (Mathehaus 12).
 * Zwerg und Riese, Zerlegen, Stachelaufgaben, Rechnen in Schritten mit und ohne Zerlegung, Platzhalter.
 * Regeln wie in den anderen Formaten: in `feld` zeichnen, dann api.richtig(satz) oder api.falsch(hinweis). */
(function () {
  'use strict';
  const MH = window.MH;
  const { el } = MH;
  const L = MH.logik;
  const Z = MH.zeichne;
  const U = MH.uebungen;
  const { knopf, pruefKnopf, wackeln, WORT } = MH.bausteine;
  const {
    luecke, rechenpult, pultMitBlatt, spaltenBreiten, faerbe, zahl, zeichen, insBild, rechentext, gesprochen,
    anzahlen, TEIL, TEILE, menge,
  } = MH.bausteine.rechnen;
  const MINUS = L.OP['-'];
  const STELLEN = ['H', 'Z', 'E'];
  const MEHRZAHL = { H: 'Hunderterplatten', Z: 'Zehnerstangen', E: 'Einerwürfel' };
  const stelleVonZiffer = { h: 'H', z: 'Z', e: 'E' };

  const farbig = (n, s) => el('span', { class: 'rzahl farbig ' + s.toLowerCase() }, n);
  const nummer = (klasse, text) => el('span', { class: 'schrittnr ' + klasse, 'aria-hidden': 'true' }, text);
  // Die Aufgabe oben: Die Stelle, mit der gerade gerechnet wird, leuchtet in beiden Zahlen
  const stellenKopf = (a, b) => {
    const ziffern = (n) => el('span', { class: 'kopfzahl' }, String(n).split('').map((d, i, t) => el('span', { class: 'd ' + (['e', 'z', 'h'][t.length - 1 - i] || '') }, d)));
    const knoten = el('p', { class: 'rterm gross schrittkopf' }, ziffern(a), ` ${MINUS} `, ziffern(b));
    return { knoten, markiere: (stelle) => { if (stelle) knoten.dataset.stelle = stelle; else delete knoten.dataset.stelle; } };
  };

  // zwei große Antwortknöpfe, der erste Klick entscheidet
  const wahl = (optionen, entscheide) => el('div', { class: 'zweiwege' }, optionen.map((o) => knopf(o.text, (ev) => {
    const k = ev.currentTarget;
    if (entscheide(o, k)) k.classList.add('richtig');
    else { k.classList.add('falsch'); k.disabled = true; }
  }, 'wahl')));

  /* ---------- Zwerg und Riese ---------- */
  const zwerg = (hoehe) => `<svg class="zwerg" style="height:${hoehe / 16}rem" viewBox="0 0 40 64" aria-hidden="true">
    <rect x="9" y="35" width="22" height="20" rx="6" fill="#3b7fe0"/><rect x="9" y="47" width="22" height="3" fill="#2a5db0"/>
    <rect x="10" y="55" width="8" height="6" rx="3" fill="#6b4a2f"/><rect x="22" y="55" width="8" height="6" rx="3" fill="#6b4a2f"/>
    <path d="M10 27q10 30 20 0z" fill="#f3f4f7" stroke="#cdd2de" stroke-width="1"/>
    <circle cx="20" cy="25" r="8" fill="#ffd2a6"/><circle cx="16.8" cy="23.5" r="1.3" fill="#17233f"/><circle cx="23.2" cy="23.5" r="1.3" fill="#17233f"/>
    <path d="M10 20L20 2l10 18z" fill="#e8321f"/><rect x="8" y="18.5" width="24" height="4" rx="2" fill="#b3261d"/></svg>`;
  const HOEHE = [44, 62, 88];
  const NAME = ['Zwerg', 'Riese', 'großer Riese'];

  U.zwergriese = (feld, a, api) => {
    const wort = a.frage === 'Z' ? 'Zehner' : 'Hunderter';
    const vorne = a.zeilen.map((z) => zahl(z.a));
    const gruppen = a.zeilen.map((z, i) => {
      const c = z.a - z.b;
      const l = luecke(c);
      const zeile = el('div', { class: 'rzeile' }, vorne[i], zeichen(MINUS), zahl(z.b), zeichen('='), l.knoten);
      return {
        zeile, luecken: [l], hinweis: (_, [x]) => L.halbHinweis(z.a, z.b, x), geschafft: () => faerbe(l.knoten, c, 'E'),
      };
    });
    const zweiter = el('div', { class: 'zweiter-schritt', hidden: true });
    const pad = rechenpult(api, gruppen, () => {
      api.ruhe();
      MH.ton('plopp');
      pad.hidden = true;
      // Jetzt geht es um den Zehner (oder Hunderter): genau diese Ziffer wird unterstrichen, nicht mehr der Einer
      a.zeilen.forEach((z, i) => {
        faerbe(vorne[i], z.a, a.frage);
        faerbe(gruppen[i].luecken[0].knoten, z.a - z.b, a.frage);
      });
      const letzte = a.zeilen[2];
      zweiter.append(el('p', { class: 'frage' }, `Verändert sich der ${wort}?`), wahl([
        { text: 'Ja, er verändert sich.', ok: false }, { text: 'Nein, er bleibt gleich.', ok: true },
      ], (o) => {
        if (o.ok) {
          api.richtig(`Nur die Einer ändern sich. Bei ${letzte.a} ${MINUS} ${letzte.b} bleibt der ${wort} gleich: ${letzte.a} und ${letzte.a - letzte.b}.`);
          return true;
        }
        api.falsch(`Vergleiche die Zahlen vorher und nachher: Steht beim ${wort} dieselbe Ziffer?`);
        return false;
      }));
      zweiter.hidden = false;
      insBild(zweiter);
    });
    const reihen = gruppen.map((g, i) => el('div', { class: 'zwergzeile' },
      el('span', { class: 'zwergbild', role: 'img', 'aria-label': NAME[i], html: zwerg(HOEHE[i]) }), g.zeile));
    const blatt = el('div', { class: 'rblatt spalten zwergblatt' }, reihen);
    spaltenBreiten(blatt, a.zeilen.map((z) => ({ a: z.a, b: z.b, c: z.a - z.b, luecke: 'c' })));
    feld.append(pultMitBlatt(blatt, pad), zweiter);
  };
  MH.auftraege.zwergriese = () => 'Rechne Zwerg und Riesen!';
  MH.vorlesetexte.zwergriese = (a) => a.zeilen.map((z) => gesprochen(`${z.a} ${MINUS} ${z.b}.`)).join(' ');

  /* ---------- Zerlegen: 243 − 8 = 243 − 3 − 5, mit Zahlenstrahl ---------- */
  const bogen = (text, seite) => {
    const beschriftung = el('span', { class: 'spruch' }, text);
    return { knoten: el('div', { class: 'spr ' + seite }, beschriftung, el('span', { class: 'bogen' })), beschriftung };
  };

  U.zerlegen = (feld, a, api) => {
    const e = a.a % 10, rest = a.b - e, zehn = a.a - e, c = a.a - a.b;
    const l1 = luecke(e, { auto: true, art: 'klein' }), l2 = luecke(rest, { auto: true, art: 'klein' });
    l1.tipp = `Zuerst bis zum vollen Zehner: ${a.a} ${MINUS} ? = ${zehn}.`;
    l2.tipp = `Den Rest von ${a.b} nimmst du danach weg: ${a.b} ${MINUS} ${e}.`;
    // Was die Kinder eintippen, steht sofort auf dem Bogen (grau und gestrichelt, bis es geprüft ist)
    l1.beiAenderung = (w) => { s1.beschriftung.textContent = MINUS + (w || '?'); };
    l2.beiAenderung = (w) => { s2.beschriftung.textContent = MINUS + (w || '?'); };
    // Zerlegungsbaum: oben die Zahl, die zerlegt wird, darunter die beiden Teile
    const ast = '<svg viewBox="0 0 100 40" preserveAspectRatio="none" focusable="false"><path d="M50 0 L25 40 M50 0 L75 40" /></svg>';
    const zerlegt = el('div', { class: 'zerlegbaum', role: 'group', 'aria-label': `Zerlege die ${a.b} in zwei Zahlen` },
      el('span', { class: 'zbzahl' }, a.b),
      el('span', { class: 'zbast', 'aria-hidden': 'true', html: ast }),
      el('div', { class: 'zbteil links' }, l1.knoten, el('span', { class: 'zbname' }, 'bis zum Zehner')),
      el('div', { class: 'zbteil rechts' }, l2.knoten, el('span', { class: 'zbname' }, 'der Rest')));
    const summe = el('p', { class: 'zerlegsumme', hidden: true }, `${a.a} ${MINUS} ${a.b} = ${a.a} ${MINUS} ${e} ${MINUS} ${rest}`);

    const lz = luecke(zehn, { auto: true }), lc = luecke(c, { auto: true });
    const s1 = bogen(`${MINUS}?`, 'rechts'), s2 = bogen(`${MINUS}?`, 'links');
    const strahl = el('div', { class: 'strahl', role: 'group', 'aria-label': 'Zahlenstrahl' },
      el('span', { class: 'linie' }),
      el('div', { class: 'skn k1' }, lc.knoten), s2.knoten, el('div', { class: 'skn k2' }, lz.knoten), s1.knoten, el('div', { class: 'skn k3' }, zahl(a.a)));
    strahl.classList.add('unklar');

    const zweiter = el('div', { class: 'zweiter-schritt', hidden: true });
    const pad = rechenpult(api, [
      { zeile: zerlegt, luecken: [l1, l2], hinweis: (l) => l.tipp, geschafft: () => {
        s1.beschriftung.textContent = MINUS + e;
        s2.beschriftung.textContent = MINUS + rest;
        summe.hidden = false;
        strahl.classList.remove('unklar');
        insBild(strahl);
      } },
      { luecken: [lz], hinweis: () => `Springe von ${a.a} um ${e} zurück: ${a.a} ${MINUS} ${e}.` },
      { luecken: [lc], hinweis: () => `Springe von ${zehn} um ${rest} zurück: ${zehn} ${MINUS} ${rest}.` },
    ], () => {
      api.ruhe();
      MH.ton('plopp');
      pad.hidden = true;
      zweiter.append(el('p', { class: 'frage' }, 'Verändert sich der Zehner?'), wahl([
        { text: 'Ja, er verändert sich.', ok: true }, { text: 'Nein, er bleibt gleich.', ok: false },
      ], (o) => {
        if (o.ok) {
          api.richtig(`${rechentext({ a: a.a, op: '-', b: a.b })} = ${c}. Du bist über den vollen Zehner ${zehn} gesprungen: Aus ${L.stellen(a.a).z} Zehnern wurden ${L.stellen(c).z}.`);
          return true;
        }
        api.falsch(`Vergleiche ${a.a} und ${c}: Steht beim Zehner dieselbe Ziffer?`);
        return false;
      }));
      zweiter.hidden = false;
      insBild(zweiter);
    });
    feld.append(el('p', { class: 'rterm gross' }, `${a.a} ${MINUS} ${a.b}`), pultMitBlatt(el('div', { class: 'rblatt' }, zerlegt, summe, strahl), pad), zweiter);
  };
  MH.auftraege.zerlegen = () => 'Zerlege und rechne!';
  MH.vorlesetexte.zerlegen = (a) => gesprochen(`${a.a} ${MINUS} ${a.b}.`);

  /* ---------- Stachelaufgaben ankreuzen, dann die anderen rechnen ---------- */
  U.stachel = (feld, a, api) => {
    const e = a.a % 10;
    const karten = a.bs.map((b) => {
      const k = el('button', { type: 'button', class: 'knopf aussage', 'aria-pressed': 'false' }, `${a.a} ${MINUS} ${b}`);
      k.addEventListener('click', () => {
        k.setAttribute('aria-pressed', k.getAttribute('aria-pressed') === 'true' ? 'false' : 'true');
        k.classList.remove('falsch');
        MH.ton('plopp');
      });
      return { k, b, stachel: b > e };
    });
    const liste = el('div', { class: 'aussagen stachelliste' }, karten.map((x) => x.k));
    const tipp = el('p', { class: 'tipp' }, 'Tippe die Stachelaufgaben an: Die Einer reichen nicht.');
    const zweiter = el('div', { class: 'zweiter-schritt', hidden: true });

    const pruefe = pruefKnopf(() => {
      const an = (x) => x.k.getAttribute('aria-pressed') === 'true';
      const zuviel = karten.filter((x) => an(x) && !x.stachel);
      const fehlt = karten.filter((x) => !an(x) && x.stachel);
      if (zuviel.length || fehlt.length) {
        zuviel.forEach((x) => { x.k.classList.add('falsch'); x.k.setAttribute('aria-pressed', 'false'); });
        api.falsch(zuviel.length
          ? `Bei ${a.a} ${MINUS} ${zuviel[0].b} reichen die Einer: ${e} ${MINUS} ${zuviel[0].b} geht. Das ist keine Stachelaufgabe.`
          : `Ein Stachel versteckt sich noch. Schau auf die Einer von ${a.a}: Es sind ${e}.`);
        return;
      }
      api.ruhe();
      MH.ton('plopp');
      tipp.hidden = true;
      pruefe.hidden = true;
      karten.forEach((x) => { x.k.disabled = true; x.k.classList.add(x.stachel ? 'stachelmarke' : 'nichtstachel'); });
      const rechnen = karten.filter((x) => !x.stachel);
      const gruppen = rechnen.map((x) => {
        const l = luecke(a.a - x.b);
        return {
          zeile: el('div', { class: 'rzeile' }, zahl(a.a), zeichen(MINUS), zahl(x.b), zeichen('='), l.knoten),
          luecken: [l], hinweis: (_, [t]) => L.halbHinweis(a.a, x.b, t), geschafft: () => faerbe(l.knoten, l.loesung, 'E'),
        };
      });
      const pad = rechenpult(api, gruppen, () => api.richtig(
        `Stark! Bei ${a.a} reichen ${e} Einer für ${rechnen.map((x) => x.b).join(' und ')}. Die Stachelaufgaben zerlegst du später.`));
      const blatt = el('div', { class: 'rblatt spalten' }, gruppen.map((g) => g.zeile));
      spaltenBreiten(blatt, rechnen.map((x) => ({ a: a.a, b: x.b, c: a.a - x.b, luecke: 'c' })));
      zweiter.append(el('p', { class: 'frage' }, 'Rechne nur die Aufgaben, bei denen die Einer reichen!'), pultMitBlatt(blatt, pad));
      zweiter.hidden = false;
      insBild(zweiter);
    });
    feld.append(liste, tipp, pruefe, zweiter);
  };
  MH.auftraege.stachel = () => 'Kreuze die Stachelaufgaben an!';
  MH.vorlesetexte.stachel = (a) => a.bs.map((b) => gesprochen(`${a.a} ${MINUS} ${b}.`)).join(' ');

  /* ---------- Verändert sich der Zehner? Erst raten, dann rechnen ---------- */
  U.vorhersage = (feld, a, api) => {
    const e = a.a % 10, stachel = e < a.b, c = a.a - a.b;
    const x = L.stellen(a.a), y = L.stellen(c);
    const zweiter = el('div', { class: 'zweiter-schritt', hidden: true });
    const frage = el('div', { class: 'zweiter-schritt' },
      el('p', { class: 'frage' }, 'Verändert sich der Zehner?'),
      wahl([{ text: 'Ja, er verändert sich.', ok: stachel }, { text: 'Nein, er bleibt gleich.', ok: !stachel }], (o) => {
        if (!o.ok) {
          api.falsch(`Schau auf die Einer: ${e} ${MINUS} ${a.b}. ${stachel ? 'Das geht nicht, die Einer reichen nicht.' : 'Das geht, die Einer reichen.'}`);
          return false;
        }
        api.ruhe();
        MH.ton('plopp');
        const l = luecke(c);
        const zeile = el('div', { class: 'rzeile' }, zahl(a.a), zeichen(MINUS), zahl(a.b), zeichen('='), l.knoten);
        const pad = rechenpult(api, [{
          zeile, luecken: [l], hinweis: (_, [t]) => L.halbHinweis(a.a, a.b, t), geschafft: () => faerbe(l.knoten, c, stachel ? 'Z' : 'E'),
        }], () => api.richtig(stachel
          ? `${a.a} ${MINUS} ${a.b} = ${c}. Die Einer reichen nicht, darum hat sich der Zehner verändert: ${x.z} wurde ${y.z}.`
          : `${a.a} ${MINUS} ${a.b} = ${c}. Die Einer reichen, darum bleibt der Zehner gleich.`));
        zweiter.append(pultMitBlatt(el('div', { class: 'rblatt' }, zeile), pad));
        zweiter.hidden = false;
        insBild(zweiter);
        return true;
      }));
    feld.append(el('p', { class: 'rterm gross' }, `${a.a} ${MINUS} ${a.b}`), frage, zweiter);
  };
  MH.auftraege.vorhersage = () => 'Verändert sich der Zehner? Dann rechne!';
  MH.vorlesetexte.vorhersage = (a) => gesprochen(`${a.a} ${MINUS} ${a.b}.`);

  /* ---------- Ohne oder mit Zerlegung? ---------- */
  U.zerlegungswahl = (feld, a, api) => {
    const x = L.stellen(a.a), y = L.stellen(a.b);
    const mit = y.e > x.e;
    const reihe = (kopf, werte, klasse = '') => [
      el('span', { class: 'zk ' + klasse }, kopf),
      ...['h', 'z', 'e'].map((s) => el('span', { class: `zf ${s} ${klasse}` }, werte[s])),
    ];
    const urteil = ['h', 'z', 'e'].map((s) => el('span', { class: `zu ${s}`, 'data-stelle': s }));
    const blatt = el('div', { class: 'ziffernblatt', role: 'group', 'aria-label': `${a.a} ${MINUS} ${a.b}` },
      el('span'), ...['H', 'Z', 'E'].map((s) => el('b', { class: 'zkopf ' + s.toLowerCase() }, s)),
      // bei HZE − ZE bleibt das Feld der Hunderter beim Subtrahenden leer
      ...reihe('', x), ...reihe(MINUS, { ...y, h: y.h || '' }), el('span'), ...urteil);
    const zweiter = el('div', { class: 'zweiter-schritt' },
      el('p', { class: 'frage' }, 'Brauchst du eine Zerlegung?'),
      wahl([{ text: 'Nein, ohne Zerlegung', ok: !mit }, { text: 'Ja, mit Zerlegung', ok: mit }], (o) => {
        if (!o.ok) {
          api.falsch(mit
            ? `Schau auf die Einer: ${x.e} ${MINUS} ${y.e} geht nicht.`
            : 'Schau auf jede Stelle: Von oben kann man immer die untere Ziffer wegnehmen.');
          return false;
        }
        ['h', 'z', 'e'].forEach((s, i) => {
          const reicht = x[s] >= y[s];
          urteil[i].textContent = reicht ? 'reicht' : 'reicht nicht';
          urteil[i].classList.add(reicht ? 'reicht' : 'nicht');
        });
        api.richtig(mit
          ? `Bei den Einern reicht es nicht: ${x.e} ${MINUS} ${y.e} geht nicht. Du zerlegst die ${y.e}.`
          : `Bei allen Stellen reicht es. Du rechnest ohne Zerlegung: ${a.a} ${MINUS} ${a.b} = ${a.a - a.b}.`);
        return true;
      }));
    feld.append(el('p', { class: 'rterm gross' }, `${a.a} ${MINUS} ${a.b}`), blatt, zweiter);
  };
  MH.auftraege.zerlegungswahl = () => 'Brauchst du eine Zerlegung?';
  MH.vorlesetexte.zerlegungswahl = (a) => gesprochen(`${a.a} ${MINUS} ${a.b}.`);

  /* ---------- Material: Teile von der Tafel in den Korb ziehen ----------
   * erlaubt(s) liefert '' oder den Grund, warum das Teil jetzt nicht weg darf. */
  function werkstatt(api, start, { erlaubt, beiZug }) {
    const bestand = Object.assign({}, start);
    const weg = { H: 0, Z: 0, E: 0 };
    const fest = { H: 0, Z: 0, E: 0 }; // schon abgeschlossen: bleibt im Korb
    let neu = 0;                        // so viele Einerwürfel sind eben erst entstanden
    let gesperrt = false, tastatur = false, kopf = '';
    let bruch = null;                   // gerade darf eine Zehnerstange zu den Einern gezogen werden
    let versteckt = 0;                  // so viele neue Einerwürfel sind noch unsichtbar (sie fliegen gerade ein)

    const spalten = STELLEN.map((s) => el('div', { class: 'tafelspalte ' + s.toLowerCase(), 'data-stelle': s },
      el('div', { class: 'tafelkopf' }, s), el('div', { class: 'legehaufen' })));
    const matte = el('div', { class: 'tafel legematte' }, spalten);
    const korb = el('div', { class: 'wegkorb' });
    const hinweis = el('p', { class: 'tipp sortierhinweis', role: 'status' });

    const beweglich = (s, nachKorb, klasse = '') => {
      const k = el('button', {
        type: 'button', class: `teilstueck ${s.toLowerCase()} ${klasse}`, 'data-art': s,
        'aria-label': `${TEIL[s]} ${nachKorb ? 'wegnehmen' : 'zurücklegen'}`, html: Z.liegend(s),
      });
      if (bruch && nachKorb) {
        // Aufbrech-Phase: nur die Zehnerstangen lassen sich ziehen, und zwar zu den Einern
        if (s !== 'Z') { k.disabled = true; return k; }
        k.classList.add('bruchreif');
        MH.ziehbar(k, {
          ziele: '.tafelspalte.e',
          ablegen: () => { if (bruch) bruch(); },
          tippen: (ev) => {
            if (ev.detail !== 0) { hinweis.textContent = 'Nicht nur antippen: Ziehe die Zehnerstange zu den Einern.'; return; }
            if (bruch) bruch();
          },
        });
        return k;
      }
      const tun = () => {
        if (gesperrt) return;
        if (nachKorb) {
          const grund = erlaubt(s);
          if (grund === null) return;   // gerade wird gerechnet, das Material ruht
          if (grund) { api.vertan(); hinweis.textContent = grund; wackeln(korb); return; }
          weg[s]++;
        } else {
          weg[s]--;
        }
        hinweis.textContent = '';
        MH.ton('plopp');
        zeige();
        if (tastatur) {
          const nochda = (nachKorb ? matte : korb).querySelector(`button.teilstueck[data-art="${s}"]`)
            || (nachKorb ? korb : matte).querySelector(`button.teilstueck[data-art="${s}"]`);
          if (nochda) nochda.focus();
        }
        beiZug(s, nachKorb);
      };
      MH.ziehbar(k, {
        ziele: nachKorb ? '.wegkorb' : '.legematte',
        ablegen: () => { tastatur = false; tun(); },
        tippen: (ev) => {
          if (ev.detail !== 0) { hinweis.textContent = 'Nicht nur antippen: Ziehe das Teil mit dem Finger oder der Maus.'; return; }
          tastatur = true;
          tun();
        },
      });
      return k;
    };
    const stueck = (s, klasse = '') => el('span', { class: `teilstueck fest ${s.toLowerCase()} ${klasse}`, html: Z.liegend(s) });

    function zeige() {
      STELLEN.forEach((s, i) => {
        const liegt = bestand[s] - weg[s];
        const teile = Array.from({ length: liegt }, (_, j) => {
          const istNeu = s === 'E' && j >= liegt - neu;
          const klasse = (istNeu ? 'neu' : '') + (istNeu && j >= liegt - versteckt ? ' unsichtbar' : '');
          return gesperrt ? stueck(s, klasse) : beweglich(s, true, klasse);
        });
        spalten[i].lastChild.replaceChildren(...teile);
        spalten[i].lastChild.setAttribute('aria-label', menge(s, liegt));
      });
      spalten[2].classList.toggle('bruchziel', Boolean(bruch));
      const imKorb = STELLEN.flatMap((s) => [
        ...Array.from({ length: fest[s] }, () => stueck(s)),
        ...Array.from({ length: weg[s] - fest[s] }, () => (gesperrt ? stueck(s) : beweglich(s, false))),
      ]);
      korb.replaceChildren(el('p', {}, kopf), el('div', { class: 'korbteile' }, imKorb));
    }
    zeige();
    return {
      matte, korb, hinweis, weg, bestand,
      kopf: (text) => { kopf = text; zeige(); },
      festlegen: () => { STELLEN.forEach((s) => { fest[s] = weg[s]; }); zeige(); },
      sperre: (ja = true) => { gesperrt = ja; zeige(); },
      // die Kinder dürfen eine Zehnerstange zu den Einern ziehen (null: Phase vorbei)
      bruchModus: (beim) => { bruch = beim; zeige(); },
      // eine Zehnerstange bricht in 10 Einerwürfel auseinander, die zu den Einern fliegen
      aufbrechen: () => new Promise((fertig) => {
        const haufen = spalten[1].lastChild;
        const stange = haufen.lastElementChild;
        const tausche = () => { bestand.Z--; bestand.E += 10; neu = 10; };
        const still = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (!stange || !stange.animate || still) {
          tausche(); zeige(); hinweis.textContent = '1 Zehnerstange = 10 Einerwürfel'; fertig();
          return;
        }
        const von = stange.getBoundingClientRect();
        stange.classList.add('bricht');
        setTimeout(() => {
          tausche();
          versteckt = 10;
          zeige();
          hinweis.textContent = '1 Zehnerstange = 10 Einerwürfel';
          const m = matte.getBoundingClientRect();
          const ziele = [...spalten[2].lastChild.querySelectorAll('.teilstueck.unsichtbar')];
          const waagrecht = von.width >= von.height;
          const fluege = ziele.map((ziel, i) => {
            const nach = ziel.getBoundingClientRect();
            const fl = el('span', { class: 'teilstueck fest e flug', 'aria-hidden': 'true', html: Z.liegend('E') });
            fl.style.left = (nach.left - m.left) + 'px';
            fl.style.top = (nach.top - m.top) + 'px';
            fl.style.width = nach.width + 'px';
            fl.style.height = nach.height + 'px';
            matte.append(fl);
            const x0 = waagrecht ? von.left + (i + 0.5) * von.width / 10 : von.left + von.width / 2;
            const y0 = waagrecht ? von.top + von.height / 2 : von.top + (i + 0.5) * von.height / 10;
            const dx = x0 - (nach.left + nach.width / 2), dy = y0 - (nach.top + nach.height / 2);
            return fl.animate(
              [{ transform: `translate(${dx}px, ${dy}px) scale(.7)` }, { transform: `translate(${dx * 0.55}px, ${dy * 0.55 - 26}px) scale(1.2)`, offset: 0.35 }, { transform: 'none' }],
              { duration: 900, delay: i * 70, easing: 'ease-in-out', fill: 'backwards' },
            );
          });
          Promise.all(fluege.map((f) => f.finished)).catch(() => {}).then(() => {
            versteckt = 0;
            matte.querySelectorAll('.flug').forEach((f) => f.remove());
            zeige();
            fertig();
          });
        }, 650);
      }),
      liegt: (s) => bestand[s] - weg[s],
    };
  }

  /* ---------- Rechnen in Schritten, mit Material oder nur mit Zahlen ---------- */
  const SCHRITTFOLGE = 'Erst die Hunderter, dann die Zehner, dann die Einer.';
  const SCHRITTFOLGE_ZE = 'Erst die Zehner, dann die Einer.';
  U.schritte = (feld, a, api) => {
    const f = L.schrittFolge(a.a, a.b);
    const x = L.stellen(a.a), y = L.stellen(a.b);
    const { mit } = f;
    const ohneH = y.h === 0;   // HZE − ZE: Die Hunderter bleiben, es gibt keine Hunderter-Zeile

    // Zeilen je Abschnitt
    const hRow = { typ: 'rechne', nr: 'h', stelle: 'H', a: a.a, b: y.h * 100, c: f.r1 };
    const zRow = { typ: 'rechne', nr: 'z', stelle: 'Z', a: f.r1, b: y.z * 10, c: f.r2 };
    const eRows = mit
      ? [
        { typ: 'teile', nr: 'e', summe: y.e, e1: f.e1, e2: f.e2 },
        { typ: 'rechne', nr: 'e', stelle: 'E', teil: 1, a: f.r2, b: f.e1, c: f.zehner },
        { typ: 'rechne', nr: 'e', stelle: 'E', teil: 2, a: f.zehner, b: f.e2, c: f.c, ueber: true },
      ]
      : [{ typ: 'rechne', nr: 'e', stelle: 'E', a: f.r2, b: y.e, c: f.c }];
    const alle = [...(ohneH ? [] : [hRow]), zRow, ...eRows];
    // Nur echte Rechenschritte werden nummeriert (1, 2, 3 und mit Zerlegung 4). Das Zerlegen ist ein Zwischenschritt ohne Nummer.
    alle.filter((r) => r.typ === 'rechne').forEach((r, i) => { r.num = i + 1; });

    const baue = (r) => {
      if (r.typ === 'teile') {
        const l1 = luecke(r.e1, { auto: true, art: 'klein' }), l2 = luecke(r.e2, { auto: true, art: 'klein' });
        l1.tipp = `Zuerst bis zum vollen Zehner: ${f.r2} ${MINUS} ? = ${f.zehner}.`;
        l2.tipp = `Den Rest nimmst du danach weg: ${r.summe} ${MINUS} ${r.e1}.`;
        // Zerlege-Karte: erst die Frage („Warum?“), dann der Baum mit den zwei Portionen, danach geht es in zwei Schritten weiter
        const ast = '<svg viewBox="0 0 100 40" preserveAspectRatio="none" focusable="false"><path class="p1" d="M50 0 L25 40" /><path class="p2" d="M50 0 L75 40" /></svg>';
        const baum = el('div', { class: 'zerlegbaum portionen', role: 'group', 'aria-label': `Zerlege die ${r.summe} in zwei Portionen` },
          el('span', { class: 'zbzahl' }, r.summe),
          el('span', { class: 'zbast', 'aria-hidden': 'true', html: ast }),
          el('div', { class: 'zbteil links' }, l1.knoten, el('span', { class: 'zbname p1' }, '1. Portion')),
          el('div', { class: 'zbteil rechts' }, l2.knoten, el('span', { class: 'zbname p2' }, '2. Portion')));
        const weiter = el('p', { class: 'zerlegweiter', hidden: true }, `Jetzt nimmst du erst ${r.e1} weg und dann ${r.e2}.`);
        return {
          zeile: el('div', { class: 'zerlegkarte', hidden: true },
            el('span', { class: 'zerlegmarke' }, 'Zerlege'),
            el('p', { class: 'zerlegfrage' }, `Bei den Einern sind nur ${L.stellen(f.r2).e} da. Nimm die ${r.summe} in zwei Portionen weg: erst bis zum vollen Zehner, dann den Rest.`),
            baum, weiter),
          luecken: [l1, l2], hinweis: (l) => l.tipp, geschafft: () => { weiter.hidden = false; },
        };
      }
      const l = luecke(r.c);
      return {
        zeile: el('div', { class: 'rzeile schritt', hidden: true }, nummer(r.nr, String(r.num)), zahl(r.a), zeichen(MINUS), farbig(r.b, r.teil ? 'teil' + r.teil : r.stelle), zeichen('='), l.knoten),
        luecken: [l],
        hinweis: (_, [t]) => (r.ueber
          ? `Du springst über den vollen Zehner. Von ${r.a} gehen ${r.b} zurück. Denk an 10 ${MINUS} ${r.b} = ${10 - r.b}.`
          : L.schrittHinweis(r.a, r.b, t)),
        geschafft: () => faerbe(l.knoten, r.c, r.stelle),
      };
    };
    const gruppeVon = new Map(alle.map((r) => [r, baue(r)]));
    const blatt = el('div', { class: 'rblatt schrittblatt' }, alle.map((r) => gruppeVon.get(r).zeile));
    spaltenBreiten(blatt, alle.filter((r) => r.typ === 'rechne').map((r) => ({ a: r.a, b: r.b, c: r.c, luecke: 'c' })));
    const kopf = stellenKopf(a.a, a.b);
    const zeigeZeile = (r) => { const z = gruppeVon.get(r).zeile; z.hidden = false; kopf.markiere(r.nr); return z; };
    const schluss = () => {
      kopf.markiere(null);
      api.richtig(mit
        ? `${a.a} ${MINUS} ${a.b} = ${f.c}. Bei den Einern hast du die ${y.e} zerlegt: ${f.e1} und ${f.e2}.`
        : `${a.a} ${MINUS} ${a.b} = ${f.c}. ${ohneH ? SCHRITTFOLGE_ZE : SCHRITTFOLGE}`);
    };

    /* nur Zahlen: ein Rechenpult, die Zeilen erscheinen nacheinander */
    if (!a.material) {
      const gruppen = alle.map((r, i) => {
        const g = gruppeVon.get(r);
        const fertig = g.geschafft;
        g.geschafft = () => {
          if (fertig) fertig();
          if (alle[i + 1]) insBild(zeigeZeile(alle[i + 1]));
        };
        return g;
      });
      zeigeZeile(alle[0]);
      const pad = rechenpult(api, gruppen, schluss);
      feld.append(kopf.knoten, pultMitBlatt(blatt, pad));
      return;
    }

    /* mit Material: erst ziehen, dann rechnen */
    let stufe = null, weg = false;
    MH.beimVerlassen(() => { weg = true; });
    const w = werkstatt(api, anzahlen(a.a), {
      erlaubt: (s) => (!stufe ? null : s === stufe.erlaubt ? '' : `Jetzt sind die ${MEHRZAHL[stufe.erlaubt]} dran.`),
      beiZug: (s, nachKorb) => {
        if (stufe && nachKorb && w.weg[stufe.erlaubt] === stufe.ziel) fertigStufe();
      },
    });
    let bruchLaeuft = false;
    const brechen = () => {
      if (bruchLaeuft || weg) return;
      bruchLaeuft = true;
      bruchKnopf.hidden = true;
      w.bruchModus(null);
      w.hinweis.textContent = '';
      w.aufbrechen().then(() => {
        if (weg) return;
        bruchLaeuft = false;
        MH.ton('plopp');
        weiter(++nr);
      });
    };
    const bruchKnopf = knopf('Zehnerstange aufbrechen', brechen, 'haupt bruchknopf');
    bruchKnopf.hidden = true;
    const padBox = el('div', { class: 'schrittpad' });

    const eRowTeile = eRows.find((r) => r.typ === 'teile');
    const eReihen = eRows.filter((r) => r.typ === 'rechne');
    const stufen = [
      ...(ohneH ? [] : [{ erlaubt: 'H', ziel: y.h, kopf: `Zieh ${menge('H', y.h)} in den Korb.`, rows: [hRow] }]),
      { erlaubt: 'Z', ziel: y.z, kopf: `Zieh ${menge('Z', y.z)} in den Korb.`, rows: [zRow] },
    ];
    if (mit) {
      stufen.push(
        { typ: 'zerlege', rows: [eRowTeile] },
        { erlaubt: 'E', ziel: f.e1, kopf: `Zieh ${menge('E', f.e1)} in den Korb.`, rows: [eReihen[0]] },
        { typ: 'bruch' },
        { erlaubt: 'E', ziel: y.e, kopf: `Jetzt liegen 10 neue Einerwürfel da. Zieh noch ${menge('E', f.e2)} in den Korb.`, rows: [eReihen[1]] },
      );
    } else {
      stufen.push({ erlaubt: 'E', ziel: y.e, kopf: `Zieh ${menge('E', y.e)} in den Korb.`, rows: eRows });
    }
    let nr = 0;

    // Nach den Rechenzeilen (die Zerlege-Karte ist hoch) muss das Material wieder im Blick sein
    const zumMaterial = (unten) => requestAnimationFrame(() => {
      if (weg) return;
      const m = w.matte.getBoundingClientRect(), u = (unten || w.korb).getBoundingClientRect();
      const k = MH.skala();
      const ziel = m.top < 70 * k ? m.top - 76 * k : Math.min(Math.max(u.bottom - window.innerHeight + 8, 0), m.top - 76 * k);
      if (Math.abs(ziel) > 2) window.scrollBy({ top: ziel, behavior: 'smooth' });
    });

    // Das Material ruht, jetzt wird gerechnet
    function rechneStufe(aktuell) {
      w.sperre();
      w.korb.hidden = true;
      w.hinweis.hidden = true;
      api.ruhe();
      MH.ton('plopp');
      const gruppen = aktuell.rows.map((r) => gruppeVon.get(r));
      const letzte = zeigeZeile(aktuell.rows[0]);
      aktuell.rows.slice(1).forEach((r, i) => {
        const g = gruppen[i];
        const fertig = g.geschafft;
        g.geschafft = () => { if (fertig) fertig(); zeigeZeile(r); };
      });
      const pad = rechenpult(api, gruppen, () => {
        pad.remove();
        if (nr + 1 >= stufen.length) { w.sperre(); schluss(); return; }
        weiter(++nr);
      });
      padBox.replaceChildren(pad);
      insBild(letzte);
    }

    function fertigStufe() {
      const aktuell = stufe;
      stufe = null;
      w.festlegen();
      rechneStufe(aktuell);
    }

    function weiter(i) {
      nr = i;
      const s = stufen[i];
      if (!s) return;
      if (s.typ === 'zerlege') {
        stufe = null;
        kopf.markiere('e');
        rechneStufe(s);
        return;
      }
      w.korb.hidden = false;
      w.hinweis.hidden = false;
      if (s.typ === 'bruch') {
        stufe = null;
        kopf.markiere('e');
        w.sperre(false);
        w.kopf('Du brauchst noch Einerwürfel, aber es liegen keine mehr da.');
        w.hinweis.textContent = 'Zieh eine Zehnerstange zu den Einern. Sie bricht in 10 Einerwürfel auseinander.';
        w.bruchModus(brechen);
        bruchKnopf.hidden = false;
        zumMaterial(w.hinweis);
        return;
      }
      kopf.markiere(s.erlaubt.toLowerCase());
      w.sperre(false);
      stufe = s;
      w.hinweis.textContent = '';
      w.kopf(s.kopf);
      if (i > 0) zumMaterial();
    }
    feld.append(kopf.knoten, w.matte, w.korb, bruchKnopf, w.hinweis, blatt, padBox);
    weiter(0);
    const rollen = requestAnimationFrame(() => {
      const ueberstand = w.korb.getBoundingClientRect().bottom - window.innerHeight + 8;
      if (ueberstand > 0) window.scrollBy(0, Math.min(ueberstand, w.matte.getBoundingClientRect().top - 8));
    });
    MH.beimVerlassen(() => cancelAnimationFrame(rollen));
  };
  MH.auftraege.schritte = (a) => {
    const mit = L.schrittFolge(a.a, a.b).mit;
    if (a.material) return mit ? 'Lege und rechne mit Zerlegung!' : 'Lege und rechne in der Schrittfolge!';
    return mit ? 'Rechne in Schritten mit Zerlegung!' : 'Rechne in Schritten ohne Zerlegung!';
  };
  MH.vorlesetexte.schritte = (a) => gesprochen(`${a.a} ${MINUS} ${a.b}.`)
    + ` ${a.b < 100 ? SCHRITTFOLGE_ZE : SCHRITTFOLGE}`;

  /* ---------- Platzhalter mit Material: Wie viel wurde weggenommen? ---------- */
  U.legeluecke = (feld, a, api) => {
    const c = a.a - a.b;
    const soll = anzahlen(c);
    const w = werkstatt(api, anzahlen(a.a), {
      erlaubt: () => '',
      beiZug: () => {
        const zuViel = STELLEN.find((s) => w.liegt(s) < soll[s]);
        if (zuViel) {
          w.hinweis.textContent = `Das sind schon zu viele ${MEHRZAHL[zuViel]}. Lege welche zurück.`;
          return;
        }
        if (!STELLEN.every((s) => w.liegt(s) === soll[s])) return;
        w.festlegen();
        w.sperre();
        // Der Korb bleibt sichtbar: Daran sehen die Kinder, wie viel sie weggenommen haben
        w.kopf('Das hast du weggenommen:');
        w.korb.classList.add('weggenommen');
        w.hinweis.hidden = true;
        api.ruhe();
        MH.ton('plopp');
        const l = luecke(a.b);
        const zeile = el('div', { class: 'rzeile' }, zahl(a.a), zeichen(MINUS), l.knoten, zeichen('='), zahl(c));
        const pad = rechenpult(api, [{
          zeile, luecken: [l], hinweis: (_, [t]) => L.zeilenHinweis({ a: a.a, op: '-', b: a.b, luecke: 'b' }, t),
        }], () => api.richtig(`${a.a} ${MINUS} ${a.b} = ${c}. Du hast ${a.b} weggenommen.`));
        zweiter.append(el('p', { class: 'frage' }, 'Wie viel hast du weggenommen?'), pultMitBlatt(el('div', { class: 'rblatt' }, zeile), pad));
        zweiter.hidden = false;
        // Korb und Frage sollen zusammen im Bild sein, damit man die Teile im Korb zählen kann
        requestAnimationFrame(() => {
          const oben = w.korb.getBoundingClientRect().top;
          if (oben > 90 || oben < 60) window.scrollBy({ top: oben - 76, behavior: 'smooth' });
        });
      },
    });
    const zweiter = el('div', { class: 'zweiter-schritt', hidden: true });
    w.kopf(`Zieh Teile in den Korb, bis nur noch ${c} auf der Tafel liegt.`);
    feld.append(el('p', { class: 'rterm gross' }, `${a.a} ${MINUS} ? = ${c}`), w.matte, w.korb, w.hinweis, zweiter);
    const rollen = requestAnimationFrame(() => {
      const ueberstand = w.korb.getBoundingClientRect().bottom - window.innerHeight + 8;
      if (ueberstand > 0) window.scrollBy(0, Math.min(ueberstand, w.matte.getBoundingClientRect().top - 8));
    });
    MH.beimVerlassen(() => cancelAnimationFrame(rollen));
  };
  MH.auftraege.legeluecke = () => 'Wie musst du abziehen? Lege mit Material!';
  MH.vorlesetexte.legeluecke = (a) => `${a.a} minus Platzhalter gleich ${a.a - a.b}.`;
})();
