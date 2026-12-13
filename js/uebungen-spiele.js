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
    luecke, rechenpult, pultMitBlatt, spaltenBreiten, faerbe, zahl, zeichen, gesprochen, rechentext,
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

  /* ---------- Raketenroute: Die Rakete springt in Bögen von Planet zu Planet ---------- */
  U.route = (feld, a, api) => {
    const ziel = a.a - a.b;
    const klasse = (n) => (n >= 100 ? 'h' : n >= 10 ? 'z' : 'e');
    const farben = ['#ffb08f', '#b9a8ff', '#7fe0c4', '#ffd36b', '#8cc8ff', '#ff9ccb'];
    const ruhig = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const fahrt = []; // ein Eintrag je Sprung: { chip, wert, von, bis }
    const stand = () => (fahrt.length ? fahrt[fahrt.length - 1].bis : a.a);
    const timer = [];
    const spaeter = (ms, fn) => { timer.push(setTimeout(fn, ms)); };
    MH.beimVerlassen(() => timer.forEach(clearTimeout));

    const planet = (wert, klassen, name, i) => {
      const k = el('div', { class: 'halt ' + klassen },
        el('span', { class: 'planet' + (i % 3 === 1 ? ' ring' : ''), style: i === undefined ? '' : `--pf:${farben[i % farben.length]}` }, el('b', {}, wert)),
        el('span', { class: 'haltname' }, name || ''));
      return k;
    };
    const zielHalt = planet(ziel, 'ziel', 'Ziel');
    const rakete = el('img', { class: 'routenrakete', src: bildSrc('rocket'), alt: '' });
    const hopper = el('span', { class: 'routenhop' }, rakete);
    const flug = el('div', { class: 'routenflug' }, hopper);
    const spur = el('div', { class: 'routenspur' }, zielHalt, flug);
    const bahn = el('div', { class: 'routenbahn', role: 'img' }, spur);
    const status = el('p', { class: 'tipp routenstatus', role: 'status' });
    const planeten = []; // { knoten }
    const boegen = [];   // { knoten, zahl }

    const chips = a.chips.map((wert) => {
      const k = knopf(MINUS + wert, () => spring(k, wert), 'sprungchip ' + klasse(wert));
      k.setAttribute('aria-label', `minus ${wert}`);
      return k;
    });
    const zurueck = knopf('Letzten Sprung zurücknehmen', () => {
      const z = fahrt.pop();
      if (!z) return;
      z.chip.disabled = false;
      MH.ton('plopp');
      zeige(z.wert);
    }, 'leise');

    // Kann man mit den übrigen Chips noch genau auf das Ziel kommen?
    const geht = () => {
      const frei = chips.filter((k) => !k.disabled).map((k) => Number(k.getAttribute('aria-label').replace('minus ', '')));
      const summen = new Set([0]);
      frei.forEach((n) => [...summen].forEach((s) => summen.add(s + n)));
      return summen.has(stand() - ziel);
    };
    // Sprung in einem Bogen: Höhe nach Länge des Sprungs
    const bogenHoehe = (wert) => 1.1 + 1.5 * Math.sqrt(wert / a.b);
    const hopp = (wert) => {
      if (ruhig || !hopper.animate) return;
      const h = bogenHoehe(wert) + 0.9;
      hopper.animate([
        { transform: 'translateY(0) rotate(0deg)' },
        { transform: `translateY(${-h * 0.8}rem) rotate(24deg)`, offset: 0.25 },
        { transform: `translateY(${-h}rem) rotate(0deg)`, offset: 0.5 },
        { transform: `translateY(${-h * 0.8}rem) rotate(-24deg)`, offset: 0.75 },
        { transform: 'translateY(0) rotate(0deg)' },
      ], { duration: 760, easing: 'ease-in-out' });
    };
    const landen = (knoten) => {
      if (!knoten || ruhig) return;
      knoten.classList.remove('landung');
      void knoten.offsetWidth;
      knoten.classList.add('landung');
    };

    // alles passend zum Stand zeichnen; Planeten und Bögen sitzen gleichmäßig verteilt
    function zeige(hoppWert, landung) {
      const halte = [a.a, ...fahrt.map((f) => f.bis)];
      const erreicht = stand() === ziel;
      const m = erreicht ? halte.length - 1 : halte.length; // Planeten ohne das Ziel
      const x = (i) => (erreicht && i === halte.length - 1 ? 0 : 1 - i / m);
      while (planeten.length < m) {
        const i = planeten.length;
        const knoten = planet(halte[i], i === 0 ? 'start' : 'zwischen', i === 0 ? 'Start' : '', i);
        if (i > 0) knoten.classList.add('neu');
        spur.append(knoten);
        planeten.push({ knoten });
      }
      while (planeten.length > m) planeten.pop().knoten.remove();
      planeten.forEach((p, i) => { p.knoten.style.left = `${100 * x(i)}%`; });
      while (boegen.length < fahrt.length) {
        const zahl = el('span', { class: 'bogenzahl routenchip' });
        const knoten = el('div', { class: 'routenbogen' }, zahl);
        spur.append(knoten);
        boegen.push({ knoten, zahl });
      }
      while (boegen.length > fahrt.length) boegen.pop().knoten.remove();
      boegen.forEach((bg, j) => {
        const links = x(j + 1), rechts = x(j);
        bg.knoten.style.left = `${100 * links}%`;
        bg.knoten.style.width = `${100 * (rechts - links)}%`;
        bg.knoten.style.setProperty('--bh', `${bogenHoehe(fahrt[j].wert)}rem`);
        bg.zahl.textContent = MINUS + fahrt[j].wert;
        bg.zahl.className = 'bogenzahl routenchip ' + klasse(fahrt[j].wert);
      });
      flug.style.left = `${100 * x(halte.length - 1)}%`;
      zielHalt.classList.toggle('erreicht', erreicht);
      bahn.classList.toggle('eng', m > 5);
      bahn.setAttribute('aria-label', `Die Rakete ist bei ${stand()}. Das Ziel ist ${ziel}.`);
      zurueck.hidden = !fahrt.length || erreicht;
      if (hoppWert) hopp(hoppWert);
      if (landung) spaeter(ruhig ? 0 : 640, () => landen(erreicht ? zielHalt.querySelector('.planet') : planeten[planeten.length - 1].knoten.querySelector('.planet')));
      if (erreicht) { status.textContent = ''; return; }
      status.textContent = fahrt.length && !geht()
        ? 'Mit den übrigen Chips kommst du nicht mehr genau zum Ziel. Nimm einen Sprung zurück.'
        : `Noch ${stand() - ziel} bis zum Ziel.`;
    }
    function spring(k, wert) {
      const neu = stand() - wert;
      if (neu < ziel) {
        wackeln(k);
        hopp(wert);
        api.falsch(`Zu weit! Mit ${MINUS}${wert} wärst du bei ${neu}. Das Ziel ist ${ziel}. Nimm einen kleineren Sprung.`);
        return;
      }
      api.ruhe();
      MH.ton('plopp');
      k.disabled = true;
      fahrt.push({ chip: k, wert, von: stand(), bis: neu });
      zeige(wert, true);
      if (neu === ziel) {
        chips.forEach((c) => { c.disabled = true; });
        spaeter(ruhig ? 0 : 1000, () => {
          rakete.classList.add('gelandet');
          api.richtig(`${a.a} ${MINUS} ${a.b} = ${ziel}. Deine Sprünge: ${fahrt.map((z) => MINUS + z.wert).join(', ')}.`);
        });
      }
    }
    feld.append(
      el('p', { class: 'rterm gross' }, `${a.a} ${MINUS} ${a.b}`),
      el('p', { class: 'frage' }, `Die Rakete startet bei ${a.a} und soll genau bei ${ziel} landen. Wähle ihre Sprünge von Planet zu Planet!`),
      bahn, status, el('div', { class: 'chipkasten' }, chips), zurueck);
    zeige();
  };
  MH.auftraege.route = () => 'Baue die Route zum Ziel!';
  MH.vorlesetexte.route = (a) => `${gesprochen(`${a.a} ${MINUS} ${a.b}.`)} Die Rakete startet bei ${a.a} und soll genau bei ${a.a - a.b} landen. Wähle ihre Sprünge.`;

  /* ---------- Rennauto: Das Auto mit dem richtigen Ergebnis fährt los ---------- */
  const AUTO = '<svg viewBox="0 0 64 30" focusable="false" aria-hidden="true">'
    + '<path class="spoiler" d="M3 8h9v2.4H3zM6 10v6"/>'
    + '<path class="karo" d="M2 22.5Q2 17 7.5 16L18 14Q22 6 30 6H43Q49 6 51.5 12L58 15Q62 16 62 21v2.5H2z"/>'
    + '<path class="fenster" d="M22.5 13.2Q25.5 8.4 30.5 8.4H42.5Q45.6 8.4 46.8 12.6z"/>'
    + '<path class="streifen" d="M3 19.4h58v1.8H3z"/>'
    + '<g class="rad"><circle cx="16" cy="23.5" r="6"/><circle class="nabe" cx="16" cy="23.5" r="2.2"/><path d="M16 18.5v10M11 23.5h10"/></g>'
    + '<g class="rad"><circle cx="48" cy="23.5" r="6"/><circle class="nabe" cx="48" cy="23.5" r="2.2"/><path d="M48 18.5v10M43 23.5h10"/></g></svg>';

  U.rennauto = (feld, a, api) => {
    const richtig = L.rechne(a.a, a.op, a.b);
    const farben = ['#e8334a', '#2f8ae6', '#f2a516', '#2fae4f', '#8b53d6'];
    const ruhig = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const timer = [];
    MH.beimVerlassen(() => timer.forEach(clearTimeout));
    const loch = el('span', { class: 'loch' }, '?');
    const autos = [];
    const spuren = a.optionen.map((n, j) => {
      const k = el('button', {
        type: 'button', class: 'rennauto', style: `--farbe:${farben[j % farben.length]};--takt:${j * -0.17}s`,
        'aria-label': `Auto mit der Nummer ${n}`,
      }, el('span', { class: 'autobild', html: AUTO }), el('b', { class: 'startnummer' }, n));
      autos.push(k);
      const spur = el('div', { class: 'rennspur' }, k);
      k.addEventListener('click', () => {
        if (n === richtig) {
          autos.forEach((x) => { x.disabled = true; });
          k.classList.add('faehrt');
          loch.textContent = n;
          loch.classList.add('gefunden');
          MH.ton('plopp');
          timer.push(setTimeout(() => api.richtig(`${rechentext(a)} = ${richtig}.`), ruhig ? 0 : 2000));
        } else {
          wackeln(k);
          k.disabled = true;
          k.classList.add('daneben');
          spur.append(el('span', { class: 'rauch', 'aria-hidden': 'true' }));
          api.falsch(L.rechenHinweis(a.a, a.op, a.b, n));
        }
      });
      return spur;
    });
    feld.append(el('p', { class: 'rterm gross' }, `${rechentext(a)} = `, loch), el('div', { class: 'rennbahn', role: 'group', 'aria-label': 'Rennstraße' }, el('span', { class: 'zielraum', 'aria-hidden': 'true' }), spuren));
  };
  MH.auftraege.rennauto = () => 'Lass das richtige Auto losfahren!';
  MH.vorlesetexte.rennauto = (a) => gesprochen(rechentext(a)) + '.';

  /* ---------- Bogenschießen: Der Pfeil fliegt zur Zielscheibe mit dem Ergebnis ---------- */
  const PFEIL = '<svg viewBox="0 0 64 14" focusable="false" aria-hidden="true"><path d="M3 7H55" stroke="#8a5a2b" stroke-width="2.6" stroke-linecap="round"/>'
    + '<path d="M54 2.2L64 7L54 11.8Z" fill="#59627a"/><path d="M3 7L10 1.6M3 7L10 12.4M9 7L16 1.6M9 7L16 12.4" stroke="#e8334a" stroke-width="2.4" stroke-linecap="round" fill="none"/></svg>';
  const BOGEN = '<svg viewBox="0 0 44 96" focusable="false" aria-hidden="true"><path d="M12 6Q42 48 12 90" fill="none" stroke="#8a5a2b" stroke-width="5" stroke-linecap="round"/>'
    + '<path d="M12 6V90" stroke="#efe8d6" stroke-width="1.6"/><rect x="23" y="42" width="9" height="12" rx="3" fill="#c98a4a"/></svg>';
  const SCHEIBE = '<svg viewBox="0 0 100 100" focusable="false" aria-hidden="true"><circle cx="50" cy="50" r="48" fill="#9a6a3a"/><circle cx="50" cy="50" r="43" fill="#f6f1e1"/>'
    + '<circle cx="50" cy="50" r="35" fill="#2b3a67"/><circle cx="50" cy="50" r="27" fill="#2f8ae6"/><circle cx="50" cy="50" r="19" fill="#e8334a"/><circle cx="50" cy="50" r="10" fill="#ffd23f"/></svg>';

  U.bogenschiessen = (feld, a, api) => {
    const richtig = L.rechne(a.a, a.op, a.b);
    const ruhig = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let weg = false, laeuft = false;
    const flug = new Set();
    MH.beimVerlassen(() => { weg = true; flug.forEach((f) => f.cancel()); });
    const loch = el('span', { class: 'loch' }, '?');
    const bereit = el('span', { class: 'pfeil bereit', html: PFEIL, 'aria-hidden': 'true' });
    const schuetze = el('div', { class: 'schuetze', 'aria-hidden': 'true' }, el('span', { class: 'bogenbild', html: BOGEN }), bereit);
    const scheiben = [];
    const platz = el('div', { class: 'schiessplatz', role: 'group', 'aria-label': 'Schießstand' });

    // Der Pfeil fliegt in einem Bogen von der Sehne zur Mitte der Scheibe. Rückgabe: Winkel beim Aufprall.
    const schiesse = (scheibe) => new Promise((fertig) => {
      const szene = platz.getBoundingClientRect();
      const bild = scheibe.querySelector('.scheibenbild').getBoundingClientRect();
      const nock = bereit.getBoundingClientRect();
      const von = { x: nock.right - szene.left, y: nock.top + nock.height / 2 - szene.top };
      const ziel = { x: bild.left + bild.width / 2 - szene.left, y: bild.top + bild.height / 2 - szene.top };
      const entfernung = Math.hypot(ziel.x - von.x, ziel.y - von.y);
      const steuer = { x: (von.x + ziel.x) / 2, y: Math.min(von.y, ziel.y) - (Math.min(entfernung * 0.3, 130) + 14) };
      const punkt = (t) => ({
        x: (1 - t) ** 2 * von.x + 2 * (1 - t) * t * steuer.x + t * t * ziel.x,
        y: (1 - t) ** 2 * von.y + 2 * (1 - t) * t * steuer.y + t * t * ziel.y,
      });
      const winkel = (t) => Math.atan2(
        2 * (1 - t) * (steuer.y - von.y) + 2 * t * (ziel.y - steuer.y),
        2 * (1 - t) * (steuer.x - von.x) + 2 * t * (ziel.x - steuer.x));
      const aufprall = Math.max(-1.05, Math.min(1.05, winkel(1)));
      if (ruhig || !platz.animate) { fertig(aufprall); return; }
      const pfeil = el('span', { class: 'pfeil fliegt', html: PFEIL, 'aria-hidden': 'true' });
      platz.append(pfeil);
      const w = pfeil.getBoundingClientRect().width, h = pfeil.getBoundingClientRect().height;
      const lage = (p, ang) => ({ transform: `translate(${p.x - w}px, ${p.y - h / 2}px) rotate(${ang}rad)` });
      const stufen = Array.from({ length: 26 }, (_, i) => { const t = i / 25; return lage(punkt(t), winkel(t)); });
      bereit.classList.add('weg');
      const f = pfeil.animate([lage(von, 0), lage(von, winkel(0)), ...stufen],
        { duration: 650 + Math.min(entfernung, 700) * 0.7, easing: 'linear', fill: 'forwards' });
      flug.add(f);
      const ende = () => { flug.delete(f); pfeil.remove(); fertig(aufprall); };
      f.onfinish = ende;
      f.oncancel = () => { flug.delete(f); pfeil.remove(); };
    });

    a.optionen.forEach((n) => {
      const bildKnoten = el('span', { class: 'scheibenbild', html: SCHEIBE });
      const scheibe = el('button', {
        type: 'button', class: 'scheibe', 'aria-label': `Zielscheibe mit der Zahl ${n}`,
      }, bildKnoten, el('b', { class: 'scheibenschild' }, n));
      scheibe.addEventListener('click', () => {
        if (laeuft || weg) return;
        laeuft = true;
        scheibe.disabled = true;
        schiesse(scheibe).then((ang) => {
          if (weg) return;
          const stecker = el('span', { class: 'steckpfeil', html: PFEIL, 'aria-hidden': 'true', style: `--w:${ang}rad` });
          bildKnoten.append(stecker);
          if (stecker.animate && !ruhig) {
            const stand = (d) => ({ transform: `translate(-100%, -50%) rotate(${ang + d}rad)` });
            stecker.animate([stand(0), stand(0.07), stand(-0.05), stand(0.03), stand(0)], { duration: 420, easing: 'ease-out' });
          }
          MH.ton('plopp');
          if (n === richtig) {
            scheiben.forEach((x) => { x.disabled = true; });
            scheibe.classList.add('treffer');
            loch.textContent = n;
            loch.classList.add('gefunden');
            const t = setTimeout(() => { if (!weg) api.richtig(`${rechentext(a)} = ${richtig}.`); }, ruhig ? 0 : 550);
            MH.beimVerlassen(() => clearTimeout(t));
          } else {
            scheibe.classList.add('daneben');
            bereit.classList.remove('weg');
            laeuft = false;
            wackeln(scheibe);
            api.falsch(L.rechenHinweis(a.a, a.op, a.b, n));
          }
        });
      });
      scheiben.push(scheibe);
    });
    platz.append(el('div', { class: 'scheibenreihe' }, scheiben), schuetze);
    feld.append(el('p', { class: 'rterm gross' }, `${rechentext(a)} = `, loch), platz);
  };
  MH.auftraege.bogenschiessen = () => 'Schieße auf das richtige Ergebnis!';
  MH.vorlesetexte.bogenschiessen = (a) => gesprochen(rechentext(a)) + '.';

  /* ---------- Tresor: Drehe die Räder auf den Code, der in die Lücke gehört ---------- */
  U.tresor = (feld, a, api) => {
    const soll = L.stellen(a.b);
    // Ist der Code zweistellig (HZE − ? = HZE mit gleichen Hunderten), gibt es nur Räder für Zehner und Einer
    const raeder = (soll.h === 0 ? ['Z', 'E'] : ['H', 'Z', 'E']).map((s) => {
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
      const falsche = raeder.filter((r) => r.wert !== soll[r.s.toLowerCase()]);
      if (!falsche.length) {
        raeder.forEach((r) => { r.fest = true; r.knoten.classList.add('fest'); });
        kasten.classList.add('offen');
        pruefe.hidden = true;
        api.richtig(`${a.a} ${MINUS} ${a.b} = ${a.c}. Der Tresor ist offen!`);
        return;
      }
      raeder.forEach((r) => {
        if (r.wert === soll[r.s.toLowerCase()]) { r.fest = true; r.knoten.classList.add('fest'); r.hoch.disabled = true; r.runter.disabled = true; }
      });
      falsche.forEach((r) => { r.zahl.classList.add('falsch'); wackeln(r.knoten); });
      const getippt = raeder.reduce((n, r) => n * 10 + r.wert, 0);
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
    const rest = a.typ === 'rest';   // gesucht ist, wie viele weg sind: a − ? = b
    const bilder = el('div', { class: 'erzaehlbilder', 'aria-hidden': 'true' }, Array.from({ length: 4 }, () => el('img', { src: bildSrc(a.bild), alt: '' })));
    const text = el('p', { class: 'erzaehlung' }, a.text);
    const rechnen = el('div', { class: 'zweiter-schritt', hidden: true });
    const wahl = el('div', { class: 'rechnungswahl' }, a.optionen.map((o) => {
      const k = knopf(o.text, () => {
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
        const zeile = el('div', { class: 'rzeile' }, rest
          ? [zahl(a.a), zeichen(MINUS), l.knoten, zeichen('='), zahl(a.b)]
          : [zahl(a.a), zeichen(MINUS), zahl(a.b), zeichen('='), l.knoten]);
        const pad = rechenpult(api, [{
          zeile, luecken: [l],
          hinweis: (_, [t]) => (rest ? `Die fehlende Zahl ist der Unterschied: Rechne ${a.a} ${MINUS} ${a.b}. ` : '') + L.halbHinweis(a.a, a.b, t),
          geschafft: () => faerbe(l.knoten, c, 'E'),
        }], () => api.richtig(`${rest ? `${a.a} ${MINUS} ${c} = ${a.b}` : `${a.a} ${MINUS} ${a.b} = ${c}`}. ${a.antwort}`));
        rechnen.append(el('p', { class: 'frage' }, rest ? 'Welche Zahl fehlt? Rechne in Schritten!' : 'Rechne in Schritten!'), pultMitBlatt(el('div', { class: 'rblatt' }, zeile), pad));
        rechnen.hidden = false;
        insBild(rechnen);
      }, 'wahl rechnung');
      return k;
    }));
    feld.append(bilder, text, el('p', { class: 'frage' }, 'Welche Gleichung passt zur Geschichte?'), wahl, rechnen);
  };
  MH.auftraege.geschichte = () => 'Löse die Rechengeschichte!';
  MH.vorlesetexte.geschichte = (a) => a.text;
})();
