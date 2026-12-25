/* Plan d'étage en image réaliste (logements.html), avec les 4 logements cliquables.
   Même interface que Plan3D : PlanPhoto.mount(boite, options) -> {survol, viser, zoom, fermer}
   Clé = types des logements en position 1-2-3-4. Coordonnées dans un repère de 1613 x 907 (image entière).
   Ajouter une image : déposer img/plans/<image>.webp et <image>-1344.webp, puis la déclarer dans PLANS.
   Nouvelle version d'une image : changer son nom (les navigateurs gardent l'ancienne 7 jours). */
(function () {
  'use strict';
  var L = 1613, H = 907, CADRE = [190, 104, 1290, 803];   // partie utile de l'image
  var ZONES = {   // mêmes contours sur toutes les images : seules les cloisons intérieures changent
    1: { etiq: [600, 128], centre: [640, 290], zone: '348,290 385,250 430,215 475,196 530,185 600,180 640,181 735,196 830,215 930,240 918,290 862,362 757,332 716,404' },
    2: { etiq: [285, 660], centre: [470, 500], zone: '348,290 318,325 285,380 266,425 270,462 293,520 318,552 345,574 378,600 422,627 470,652 533,683 640,725 767,512 672,466 716,404' },
    3: { etiq: [1415, 852], centre: [1010, 650], zone: '640,725 745,768 822,795 895,815 955,824 1015,835 1070,840 1122,840 1175,833 1212,825 1252,812 1290,793 1320,765 1348,735 1375,690 1388,650 1393,622 920,470 868,540 767,512' },
    4: { etiq: [1310, 268], centre: [1130, 390], zone: '1393,622 1395,560 1385,505 1362,458 1325,415 1265,370 1180,325 1120,295 1058,272 930,240 918,290 862,362 962,400 920,470' }
  };
  var PLANS = {   // types en position 1-2-3-4 -> image
    'F4-F3-F2-F3': 'F4-F3-F2-F3-soir',
    'F4-F3-F3-F3': 'F4-F3-F3-F3-soir',
    'F5-F4-F4-F5': 'F5-F4-F4-F5-soir-2',
    'F4-F4-F2-F3': 'F4-F4-F2-F3-soir',
    'F4-F4-F3-F3': 'F4-F4-F3-F3-soir'
  };
  var TERRASSE = { image: 'toit-terrasse-soir-3', lieux: [
    { id: 'ascenseurs', nom: 'Ascenseurs et escalier', texte: 'L’arrivée, au centre du toit', centre: [808, 466], zone: '679,438 748,335 877,366 952,388 886,542 805,517 742,498' },
    { id: 'accueil', nom: 'Entrée et accueil', texte: 'Porte vitrée côté piscine', centre: [1008, 479], zone: '955,391 1093,427 1064,495 1039,532 1002,554 936,525 927,479' },
    { id: 'bar', nom: 'Salon et bar', texte: 'Bar, canapés, table à dîner', centre: [927, 294], zone: '708,307 761,191 842,210 1140,291 1093,426 955,383 877,363 767,332' },
    { id: 'piscine', nom: 'Piscine', texte: 'Bassin éclairé la nuit', centre: [808, 670], zone: '560,506 1149,713 1123,799 1058,795 947,779 808,743 669,693 551,639 482,609' },
    { id: 'solarium', nom: 'Bains de soleil', texte: 'Transats face à la piscine', centre: [1027, 604], zone: '908,537 1174,620 1149,690 884,602' },
    { id: 'jacuzzi', nom: 'Jacuzzi', texte: 'Bain chaud à l’écart', centre: [421, 452], zone: '489,452 486,467 476,481 461,492 442,499 421,501 401,499 382,492 367,481 357,467 354,452 357,437 367,423 382,413 401,406 421,403 442,406 461,413 476,423 486,437' },
    { id: 'feu', nom: 'Salon de feu', texte: 'Grand canapé autour du foyer', centre: [1183, 460], zone: '1124,379 1274,418 1277,466 1252,542 1083,487' },
    { id: 'pergola', nom: 'Pergola', texte: 'Repas sous les guirlandes', centre: [601, 257], zone: '557,171 715,214 708,266 651,335 495,291 487,241' },
    { id: 'douches', nom: 'Vestiaires', texte: 'À deux pas des ascenseurs', centre: [664, 369], zone: '664,306 748,329 679,438 577,410' },
    { id: 'cuisine-ete', nom: 'Cuisine d’été', texte: 'Plan de cuisson en plein air', centre: [1356, 525], zone: '1353,475 1384,483 1365,574 1330,566' },
    { id: 'cabanes', nom: 'Cabanes', texte: 'Lits de repos sous voilages', centre: [1310, 625], centres: [[1310, 625], [349, 350]], zone: '1275,552 1373,577 1366,653 1337,695 1250,667 1256,619 | 288,331 339,292 401,307 410,360 366,409 302,385' }   // deux zones, allumées ensemble
  ] };
  function cle(lots) { return lots.map(function (l) { return l.type; }).join('-'); }   // lots triés par position

  function mount(boite, o) {
    var Z = o.zones || ZONES, base = 'img/plans/' + (o.image || PLANS[cle(o.lots)]), RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var cadre = document.createElement('div'); cadre.className = 'pp' + (RM ? '' : ' entre');
    var etiq = document.createElement('div'); etiq.className = 'p3-lbls';
    cadre.innerHTML = '<img src="' + base + '.webp" srcset="' + base + '-1344.webp 1344w, ' + base + '.webp 2688w" sizes="(max-width: 700px) 100vw, 1300px" alt="" draggable="false">' +
      '<svg viewBox="0 0 ' + L + ' ' + H + '" aria-hidden="true">' + o.lots.map(function (l) {
        return '<path class="pp-z" data-id="' + l.id + '" d="M' + Z[l.position].zone.split(' | ').join('ZM') + 'Z" style="--c:' + o.couleur(l) + '"/>';
      }).join('') + '</svg>';
    boite.appendChild(cadre); boite.appendChild(etiq);
    var img = cadre.firstChild, svg = cadre.lastChild, apts = {};
    var k0 = 1, ech = 1, cx = 0, cy = 0, w = 0, h = 0, actif, tire = null, bouge = false;   // ech = 1 : étage entier ; cx, cy = point de l'image au centre
    o.lots.forEach(function (l) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'p3-lbl' + (o.pale(l) ? ' dim' : ''); b.dataset.id = l.id; b.tabIndex = -1;
      b.setAttribute('aria-hidden', 'true'); b.innerHTML = o.statut(l); etiq.appendChild(b);
      b.addEventListener('click', function () { o.choisir(l.id); });
      b.addEventListener('pointerenter', function () { survol(l.id, true); }); b.addEventListener('pointerleave', function () { survol(null, true); });
      apts[l.id] = { b: b, z: svg.querySelector('[data-id="' + l.id + '"]'), p: Z[l.position] };
    });
    function place() {
      var k = k0 * ech, mx = Math.max(0, (CADRE[2] - w / k) / 2), my = Math.max(0, (CADRE[3] - h / k) / 2), ox = CADRE[0] + CADRE[2] / 2, oy = CADRE[1] + CADRE[3] / 2;
      cx = Math.min(Math.max(cx, ox - mx - decale(k)), ox + mx + decale(k)); cy = Math.min(Math.max(cy, oy - my), oy + my);
      var x = w / 2 - cx * k, y = h / 2 - cy * k;
      cadre.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px) scale(' + k.toFixed(4) + ')';
      Object.keys(apts).forEach(function (i) {
        var a = apts[i], hw = a.b.offsetWidth / 2 + 6, hh = a.b.offsetHeight / 2 + 6, p = ech > 1.05 ? a.p.centre : a.p.etiq, X = x + p[0] * k, Y = y + p[1] * k;
        if (ech <= 1.05) { X = Math.min(Math.max(X, hw), w - hw); Y = Math.min(Math.max(Y, hh), h - hh); }
        a.b.style.transform = 'translate(-50%,-50%) translate(' + X.toFixed(1) + 'px,' + Y.toFixed(1) + 'px)';
      });
      boite.classList.toggle('pp-gros', ech > 1.05);
    }
    function decale(k) { return ech > 1.05 && innerWidth > 900 && !o.sansFiche ? 230 / k : 0; }   // place de la fiche ouverte à droite
    function taille() { w = boite.clientWidth; h = boite.clientHeight; if (!w || !h) return; k0 = Math.min(w / CADRE[2], h / CADRE[3]); if (o.sel && apts[o.sel]) viser(o.sel); else place(); }
    function viser(id) {   // approche un logement ; null : étage entier
      var a = apts[id]; o.sel = a ? id : null; ech = a ? (innerWidth > 900 ? 1.7 : 2) : 1;
      cx = a ? a.p.centre[0] + decale(k0 * ech) * .8 : CADRE[0] + CADRE[2] / 2; cy = a ? a.p.centre[1] : CADRE[1] + CADRE[3] / 2;
      place(); actif = undefined; survol(null);
    }
    function survol(id, dit) {
      if (id === actif) return; actif = id;
      Object.keys(apts).forEach(function (i) { var on = i === id || (!id && i === o.sel); apts[i].z.classList.toggle('on', on); apts[i].b.classList.toggle('on', on); });
      if (dit && o.survol) o.survol(id);
    }
    function vise(e) { var z = e.target.closest('.pp-z'); return z ? z.dataset.id : null; }
    svg.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse' && !e.buttons) survol(vise(e), true); });
    svg.addEventListener('pointerleave', function () { survol(null, true); });
    svg.addEventListener('click', function (e) { var i = vise(e); if (!i || bouge) return;
      var p = apts[i].p, r = svg.getBoundingClientRect(), X = (e.clientX - r.left) / r.width * L, Y = (e.clientY - r.top) / r.height * H;
      function loin(c) { return Math.hypot(c[0] - X, c[1] - Y); }
      if (p.centres) p.centre = p.centres.slice().sort(function (a, b) { return loin(a) - loin(b); })[0];   // approche la zone cliquée
      o.choisir(i); });
    // image agrandie : glisser pour se déplacer
    boite.addEventListener('pointerdown', function (e) { bouge = false; if (ech > 1.05 && !e.target.closest('button')) tire = [e.clientX, e.clientY, cx, cy, e.pointerId]; });
    boite.addEventListener('pointermove', function (e) {
      if (!tire || e.pointerId !== tire[4]) return; var dx = e.clientX - tire[0], dy = e.clientY - tire[1];
      if (!bouge && Math.hypot(dx, dy) < 6) return;
      bouge = true; cadre.classList.add('tire'); cx = tire[2] - dx / (k0 * ech); cy = tire[3] - dy / (k0 * ech); place();
    });
    function lache() { tire = null; cadre.classList.remove('tire'); }
    addEventListener('pointerup', lache); addEventListener('pointercancel', lache);
    var ro = new ResizeObserver(taille); ro.observe(boite); viser(o.sel || null); taille();
    var pret = new Promise(function (ok, ko) { if (img.complete && img.naturalWidth) ok(); else { img.onload = ok; img.onerror = ko; } }).then(function () { void cadre.offsetWidth; cadre.classList.remove('entre'); });
    return {
      pret: pret, survol: function (id) { survol(id, false); }, viser: viser,
      zoom: function (f) { ech = Math.min(3, Math.max(1, ech / f)); if (ech < 1.05) { ech = 1; cx = CADRE[0] + CADRE[2] / 2; cy = CADRE[1] + CADRE[3] / 2; } place(); },
      fermer: function () { ro.disconnect(); removeEventListener('pointerup', lache); removeEventListener('pointercancel', lache); boite.textContent = ''; }
    };
  }
  /* Toit-terrasse : même image cliquable, avec les lieux du toit à la place des logements. */
  function mountTerrasse(boite, o) {
    var zones = {}; TERRASSE.lieux.forEach(function (l) { zones[l.id] = { etiq: l.centre, centre: l.centre, centres: l.centres, zone: l.zone }; });
    return mount(boite, { image: TERRASSE.image, zones: zones, sansFiche: true, sel: o.sel, choisir: o.choisir, survol: o.survol,
      lots: TERRASSE.lieux.map(function (l) { return { id: l.id, position: l.id }; }), couleur: function () { return '#ffd95e'; }, pale: function () { return false; },
      statut: function (l) { var n = TERRASSE.lieux.map(function (x) { return x.id; }).indexOf(l.id); return '<b>' + (n + 1) + '</b><span>' + TERRASSE.lieux[n].nom + '</span>'; } });
  }
  window.PlanPhoto = { lieux: TERRASSE.lieux, mountTerrasse: mountTerrasse, existe: function (lots) { return !!PLANS[cle(lots)]; }, mount: mount };
})();
