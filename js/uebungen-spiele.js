/* Spielformate zum halbschriftlichen Subtrahieren (Mathehaus 12):
 * Lösungswort, Rechenkette ordnen, Raketenroute, Tresor, Rechengeschichten.
 * Regeln wie in den anderen Formaten: in `feld` zeichnen, dann api.richtig(satz) oder api.falsch(hinweis). */
(function () {
  'use strict';
  const MH = window.MH;
  const { el } = MH;
  const L = MH.logik;
  const U = MH.uebungen;
  const { knopf, pruefKnopf, wackeln, legespiel, WORT } = MH.bausteine;
  const {
    luecke, rechenpult, pultMitBlatt, spaltenBreiten, faerbe, zahl, zeichen, gesprochen,
  } = MH.bausteine.rechnen;
  const MINUS = L.OP['-'];
  const farbig = (n, s) => el('span', { class: 'rzahl farbig ' + s.toLowerCase() }, n);
  const bildSrc = (name) => `assets/bilder/${name}.svg`;
  const insBild = (knoten) => knoten.scrollIntoView({ block: 'nearest', behavior: 'smooth' });

  /* ---------- Lösungswort: Jede Rechnung schenkt einen Buchstaben ---------- */
  U.raetselwort = (feld, a, api) => {
    const felder = a.zeilen.map(() => el('span', { class: 'wortfeld' }));
    const bild = el('img', { class: 'wortbild', src: bildSrc(a.bild), alt: '', hidden: true });
    const wort = el('div', { class: 'loesungswort', role: 'img', 'aria-label': `Lösungswort mit ${a.wort.length} Buchstaben` }, felder, bild);
    const kacheln = a.zeilen.map(() => el('span', { class: 'buchstabenkachel', 'aria-hidden': 'true' }, '?'));
    const gruppen = a.zeilen.map((z, i) => {
      const c = z.a - z.b;
      const l = luecke(c);
      return {
        zeile: el('div', { class: 'rzeile buchstabenzeile' }, zahl(z.a), zeichen(MINUS), zahl(z.b), zeichen('='), l.knoten, kacheln[i]),
        luecken: [l],
        hinweis: (_, [x]) => L.einfachHinweis(z.a, z.b, x),
        geschafft: () => {
          faerbe(l.knoten, c, L.stelleVon(z.b));
          kacheln[i].textContent = z.buchstabe;
          kacheln[i].classList.add('da');
          felder[i].textContent = z.buchstabe;
          felder[i].classList.add('da');
        },
      };
    });
    const pad = rechenpult(api, gruppen, () => {
      bild.hidden = false;
      wort.classList.add('fertig');
      api.richtig(`Das Lösungswort heißt ${a.wort}!`);
    });
    const blatt = el('div', { class: 'rblatt spalten' }, gruppen.map((g) => g.zeile));
    spaltenBreiten(blatt, a.zeilen.map((z) => ({ a: z.a, b: z.b, c: z.a - z.b, luecke: 'c' })));
    feld.append(wort, pultMitBlatt(blatt, pad));
  };
  MH.auftraege.raetselwort = () => 'Rechne und finde das Lösungswort!';
  MH.vorlesetexte.raetselwort = (a) => `Jede Rechnung schenkt dir einen Buchstaben. ${a.zeilen.map((z) => gesprochen(`${z.a} ${MINUS} ${z.b}.`)).join(' ')}`;

  /* ---------- Rechenkette: Die Schritt-Karten in die richtige Reihenfolge legen ---------- */
  U.kette = (feld, a, api) => {
    const schritte = L.kettenSchritte(a.a, a.b);
    const texte = schritte.map((s) => `${s.von} ${MINUS} ${s.ab} = ${s.bis}`);
    let mischung;
    do { mischung = L.misch(texte.slice()); } while (mischung.every((t, i) => t === texte[i]));
    const felder = schritte.map((_, i) => el('div', { class: 'platz kettenplatz', 'aria-label': `Schritt ${i + 1}` }));
    const spiel = legespiel({ werte: mischung, felder, beimAendern: (voll) => { pruefe.disabled = !voll; } });
    // Karten mit farbigem Subtrahenden: Hunderter grün, Zehner rot, Einer blau
    spiel.karten.forEach((k, i) => {
      const s = schritte[texte.indexOf(mischung[i])];
      k.classList.add('kettenkarte');
      k.replaceChildren(zahl(s.von), ` ${MINUS} `, farbig(s.ab, s.stelle), ' = ', zahl(s.bis));
      k.setAttribute('aria-label', mischung[i]);
    });
    const pruefe = pruefKnopf(() => {
      const ist = spiel.inhalt();
      const falsch = ist.findIndex((t, i) => t !== texte[i]);
      if (falsch < 0) {
        spiel.sperre();
        spiel.karten.forEach((k) => k.classList.add('richtig'));
        api.richtig(`${a.a} ${MINUS} ${a.b} = ${a.a - a.b}. Jede Rechnung beginnt mit dem Ergebnis der Rechnung davor.`);
        return;
      }
      ist.forEach((t, i) => { if (t !== texte[i]) spiel.karten[spiel.belegung[i]].classList.add('falsch'); });
      api.falsch(falsch === 0
        ? `Die erste Rechnung beginnt mit der Startzahl ${a.a}.`
        : `Die Rechnung in Feld ${falsch + 1} beginnt mit ${schritte[falsch].von}. Das ist das Ergebnis der Rechnung davor.`);
    });
    pruefe.disabled = true;
    const zeilen = felder.map((f, i) => el('div', { class: 'kettenzeile' }, el('span', { class: 'schrittnr neutral', 'aria-hidden': 'true' }, String(i + 1)), f));
    feld.append(
      el('p', { class: 'rterm gross' }, `${a.a} ${MINUS} ${a.b}`),
      el('p', { class: 'frage' }, `Starte bei ${a.a}. Lege die Karten der Reihe nach.`),
      el('div', { class: 'kette' }, zeilen),
      spiel.vorrat, pruefe);
  };
  MH.auftraege.kette = () => 'Ordne die Rechenschritte!';
  MH.vorlesetexte.kette = (a) => `${gesprochen(`${a.a} ${MINUS} ${a.b}.`)} Starte bei ${a.a}. Jede Rechnung beginnt mit dem Ergebnis der Rechnung davor.`;

  /* ---------- Raketenroute: Wähle Sprünge, die genau beim Ziel landen ---------- */
  U.route = (feld, a, api) => {
    const ziel = a.a - a.b;
    let pos = a.a;
    const gegangen = []; // { chip, von, bis }
    const klasse = (n) => (n >= 100 ? 'h' : n >= 10 ? 'z' : 'e');
    const rakete = el('img', { class: 'routenrakete', src: bildSrc('rocket'), alt: '' });
    const flug = el('div', { class: 'routenflug' }, rakete, el('span', { class: 'routenstand' }));
    flug.style.setProperty('--p', '1');
    const bahn = el('div', { class: 'routenbahn', role: 'img', 'aria-label': `Zahlenstrahl von ${a.a} zum Ziel ${ziel}` },
      el('div', { class: 'routenspur' }, el('span', { class: 'routenlinie' }), flug,
        el('span', { class: 'routenmarke ziel' }, el('b', {}, ziel), 'Ziel'),
        el('span', { class: 'routenmarke start' }, el('b', {}, a.a), 'Start')));
    const folge = el('div', { class: 'routenfolge', 'aria-live': 'polite' });
    const status = el('p', { class: 'tipp routenstatus', role: 'status' });
    const chips = a.chips.map((wert) => {
      const k = knopf(MINUS + wert, () => spring(k, wert), 'sprungchip ' + klasse(wert));
      k.setAttribute('aria-label', `minus ${wert}`);
      return k;
    });
    const zurueck = knopf('Letzten Sprung zurücknehmen', () => {
      const z = gegangen.pop();
      if (!z) return;
      z.chip.disabled = false;
      MH.ton('plopp');
      pos = z.von;
      zeige();
    }, 'leise');

    // Kann man mit den übrigen Chips noch genau auf das Ziel kommen?
    const geht = () => {
      const frei = chips.filter((k, i) => !k.disabled).map((k) => Number(k.getAttribute('aria-label').replace('minus ', '')));
      const rest = pos - ziel;
      const summen = new Set([0]);
      frei.forEach((n) => [...summen].forEach((s) => summen.add(s + n)));
      return summen.has(rest);
    };
    function zeige() {
      flug.style.setProperty('--p', String((pos - ziel) / a.b));
      flug.querySelector('.routenstand').textContent = pos;
      folge.replaceChildren(
        el('span', { class: 'routenzahl' }, a.a),
        ...gegangen.flatMap((z) => [el('span', { class: 'routenchip ' + klasse(z.wert) }, MINUS + z.wert), el('span', { class: 'routenzahl' }, z.bis)]));
      zurueck.hidden = !gegangen.length;
      if (pos === ziel) { status.textContent = ''; return; }
      status.textContent = gegangen.length && !geht()
        ? 'Mit den übrigen Chips kommst du nicht mehr genau zum Ziel. Nimm einen Sprung zurück.'
        : `Noch ${pos - ziel} bis zum Ziel.`;
    }
    function spring(k, wert) {
      const neu = pos - wert;
      if (neu < ziel) {
        wackeln(k);
        api.falsch(`Zu weit! Mit ${MINUS}${wert} wärst du bei ${neu}. Das Ziel ist ${ziel}. Nimm einen kleineren Sprung.`);
        return;
      }
      api.ruhe();
      MH.ton('plopp');
      k.disabled = true;
      gegangen.push({ chip: k, wert, von: pos, bis: neu });
      pos = neu;
      zeige();
      if (pos === ziel) {
        rakete.classList.add('gelandet');
        api.richtig(`${a.a} ${MINUS} ${a.b} = ${ziel}. Deine Sprünge: ${gegangen.map((z) => MINUS + z.wert).join(', ')}.`);
      }
    }
    feld.append(
      el('p', { class: 'rterm gross' }, `${a.a} ${MINUS} ${a.b}`),
      el('p', { class: 'frage' }, `Die Rakete startet bei ${a.a} und soll genau bei ${ziel} landen. Wähle ihre Sprünge!`),
      bahn, folge, el('div', { class: 'chipkasten' }, chips), status, zurueck);
    zeige();
  };
  MH.auftraege.route = () => 'Baue die Route zum Ziel!';
  MH.vorlesetexte.route = (a) => `${gesprochen(`${a.a} ${MINUS} ${a.b}.`)} Die Rakete startet bei ${a.a} und soll genau bei ${a.a - a.b} landen. Wähle ihre Sprünge.`;

  /* ---------- Tresor: Drehe die Räder auf den Code, der in die Lücke gehört ---------- */
  U.tresor = (feld, a, api) => {
    const soll = L.stellen(a.b);
    const raeder = ['H', 'Z', 'E'].map((s) => {
      const r = { s, wert: 0, fest: false };
      r.zahl = el('span', { class: 'radzahl', 'aria-live': 'polite' }, '0');
      const dreh = (d) => () => {
        if (r.fest) return;
        r.wert = (r.wert + d + 10) % 10;
        r.zahl.textContent = r.wert;
        r.zahl.classList.remove('rollt');
        void r.zahl.offsetWidth;
        r.zahl.classList.add('rollt');
        r.zahl.classList.remove('falsch');
        MH.ton('plopp');
      };
      r.hoch = el('button', { type: 'button', class: 'radknopf', 'aria-label': `${WORT[s]} erhöhen`, html: MH.symbol('hoch'), onclick: dreh(1) });
      r.runter = el('button', { type: 'button', class: 'radknopf', 'aria-label': `${WORT[s]} verkleinern`, html: MH.symbol('runter'), onclick: dreh(-1) });
      r.knoten = el('div', { class: 'rad ' + s.toLowerCase() }, el('b', { class: 'radkopf' }, s), r.hoch, r.zahl, r.runter);
      return r;
    });
    const tuer = el('div', { class: 'tresortuer' }, el('div', { class: 'raeder' }, raeder.map((r) => r.knoten)), el('span', { class: 'tresorgriff', 'aria-hidden': 'true' }));
    const innen = el('div', { class: 'tresorinnen', 'aria-hidden': 'true' },
      el('img', { class: 'schatz', src: bildSrc('gem-stone'), alt: '' }), el('span', { class: 'funkel f1' }), el('span', { class: 'funkel f2' }), el('span', { class: 'funkel f3' }));
    const kasten = el('div', { class: 'tresorkasten' }, innen, tuer);
    const pruefe = pruefKnopf(() => {
      const ziffern = ['h', 'z', 'e'];
      const falsche = raeder.filter((r, i) => r.wert !== soll[ziffern[i]]);
      if (!falsche.length) {
        raeder.forEach((r) => { r.fest = true; r.knoten.classList.add('fest'); });
        kasten.classList.add('offen');
        pruefe.hidden = true;
        api.richtig(`${a.a} ${MINUS} ${a.b} = ${a.c}. Der Tresor ist offen!`);
        return;
      }
      raeder.forEach((r, i) => {
        if (r.wert === soll[ziffern[i]]) { r.fest = true; r.knoten.classList.add('fest'); r.hoch.disabled = true; r.runter.disabled = true; }
      });
      falsche.forEach((r) => { r.zahl.classList.add('falsch'); wackeln(r.knoten); });
      const getippt = L.zahl(raeder[0].wert, raeder[1].wert, raeder[2].wert);
      api.falsch(L.zeilenHinweis({ a: a.a, op: '-', b: a.b, luecke: 'b' }, getippt));
    });
    feld.append(
      el('p', { class: 'rterm gross' }, `${a.a} ${MINUS} `, el('span', { class: 'codeloch' }, '?'), ` = ${a.c}`),
      el('p', { class: 'frage' }, 'Welche Zahl fehlt? Das ist der Code für den Tresor.'),
      kasten, pruefe);
  };
  MH.auftraege.tresor = () => 'Knacke den Tresor!';
  MH.vorlesetexte.tresor = (a) => `${a.a} minus Platzhalter gleich ${a.c}. Drehe die Räder auf den Code.`;

  /* ---------- Rechengeschichte: erst die passende Rechnung wählen, dann rechnen ---------- */
  U.geschichte = (feld, a, api) => {
    const c = a.a - a.b;
    const bilder = el('div', { class: 'erzaehlbilder', 'aria-hidden': 'true' }, Array.from({ length: 4 }, () => el('img', { src: bildSrc(a.bild), alt: '' })));
    const text = el('p', { class: 'erzaehlung' }, a.text);
    const rechnen = el('div', { class: 'zweiter-schritt', hidden: true });
    const wahl = el('div', { class: 'rechnungswahl' }, a.optionen.map((o) => {
      const k = knopf(`${o.a} ${o.op === '-' ? MINUS : '+'} ${o.b}`, () => {
        if (!o.ok) {
          k.classList.add('falsch');
          k.disabled = true;
          api.falsch(o.tipp);
          return;
        }
        api.ruhe();
        MH.ton('plopp');
        k.classList.add('richtig');
        wahl.querySelectorAll('button').forEach((b) => { b.disabled = true; });
        const l = luecke(c);
        const zeile = el('div', { class: 'rzeile' }, zahl(a.a), zeichen(MINUS), zahl(a.b), zeichen('='), l.knoten);
        const pad = rechenpult(api, [{
          zeile, luecken: [l], hinweis: (_, [t]) => L.halbHinweis(a.a, a.b, t), geschafft: () => faerbe(l.knoten, c, 'E'),
        }], () => api.richtig(`${a.a} ${MINUS} ${a.b} = ${c}. ${a.antwort}`));
        rechnen.append(el('p', { class: 'frage' }, 'Rechne in Schritten!'), pultMitBlatt(el('div', { class: 'rblatt' }, zeile), pad));
        rechnen.hidden = false;
        insBild(rechnen);
      }, 'wahl rechnung');
      return k;
    }));
    feld.append(bilder, text, el('p', { class: 'frage' }, 'Welche Rechnung passt zur Geschichte?'), wahl, rechnen);
  };
  MH.auftraege.geschichte = () => 'Löse die Rechengeschichte!';
  MH.vorlesetexte.geschichte = (a) => a.text;
})();
