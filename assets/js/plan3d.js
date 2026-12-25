/* Plan 3D d'un étage (logements.html). Nécessite vendor/three-0.188.0/three.min.js.
   Plan3D.mount(boite, {lots, rooms, statut, couleur, pale, etage, sel, choisir, survol}) -> {survol(id), fermer()}
   Repère d'un logement : boîte 100 x 70, y = 0 en façade, x = 100 au bout de la tour, coin (0,70) côté ascenseurs. */
(function () {
  'use strict';
  var HW = 17, HD = 11, PUISS = 2.7, MUR = 1.35, CX = 3.4, CZ = 2.67;   // demi-largeur, demi-profondeur, hauteur des murs, palier
  var COIN = { 1: [-1, -1], 2: [-1, 1], 3: [1, 1], 4: [1, -1] };       // place sur le plan : gauche = mer, haut = jardin
  var T;

  function bord(hw, hd, n) {
    var p = [];
    for (var i = 0; i < n; i++) {
      var a = i / n * Math.PI * 2, c = Math.cos(a), s = Math.sin(a);
      p.push([hw * Math.sign(c) * Math.pow(Math.abs(c), 2 / PUISS), hd * Math.sign(s) * Math.pow(Math.abs(s), 2 / PUISS)]);
    }
    return p;
  }
  function dedans(x, z, hw, hd) { return Math.pow(Math.abs(x) / hw, PUISS) + Math.pow(Math.abs(z) / hd, PUISS) <= 1; }
  function decoupe(poly, clip) {   // Sutherland-Hodgman, clip convexe
    var out = poly;
    for (var i = 0; i < clip.length && out.length; i++) {
      var a = clip[i], b = clip[(i + 1) % clip.length], inp = out; out = [];
      var cote = function (p) { return (b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]); };
      for (var j = 0; j < inp.length; j++) {
        var p = inp[j], q = inp[(j + 1) % inp.length], cp = cote(p), cq = cote(q);
        if (cp >= 0) out.push(p);
        if ((cp >= 0) !== (cq >= 0)) { var t = cp / (cp - cq); out.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); }
      }
    }
    return out;
  }
  function centre(poly) {
    var a = 0, x = 0, z = 0;
    poly.forEach(function (p, i) { var q = poly[(i + 1) % poly.length], k = p[0] * q[1] - q[0] * p[1]; a += k; x += (p[0] + q[0]) * k; z += (p[1] + q[1]) * k; });
    return [x / (3 * a), z / (3 * a)];
  }
  function forme(poly) { var s = new T.Shape(); poly.forEach(function (p, i) { if (i) s.lineTo(p[0], -p[1]); else s.moveTo(p[0], -p[1]); }); return s; }

  function texBois() {
    var c = document.createElement('canvas'); c.width = c.height = 256; var g = c.getContext('2d');
    for (var r = 0; r < 8; r++) for (var k = -1; k < 3; k++) {
      var l = 46 + (r * 37 + k * 53 & 15) * .55; g.fillStyle = 'hsl(27 38% ' + l + '%)'; g.fillRect(k * 128 + (r % 2) * 64, r * 32, 127, 31);
      g.strokeStyle = 'rgba(60,30,10,.10)'; for (var v = 6; v < 30; v += 7) { g.beginPath(); g.moveTo(k * 128 + (r % 2) * 64, r * 32 + v); g.lineTo(k * 128 + (r % 2) * 64 + 127, r * 32 + v + (r + v) % 3 - 1); g.stroke(); }
    }
    var t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(.28, .28); t.colorSpace = T.SRGBColorSpace; return t;
  }
  function texCarreau() {
    var c = document.createElement('canvas'); c.width = c.height = 128; var g = c.getContext('2d');
    g.fillStyle = '#c9c6bf'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#e9e6df'; for (var i = 0; i < 2; i++) for (var j = 0; j < 2; j++) g.fillRect(i * 64 + 1, j * 64 + 1, 62, 62);
    var t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(.8, .8); t.colorSpace = T.SRGBColorSpace; return t;
  }

  function mount(boite, o) {
    T = window.THREE;
    var RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var rendu = new T.WebGLRenderer({ antialias: true, alpha: true });   // lève une erreur sans WebGL : la page affiche alors le plan 2D
    rendu.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); rendu.toneMapping = T.ACESFilmicToneMapping; rendu.toneMappingExposure = 1.12;
    rendu.shadowMap.enabled = true; rendu.shadowMap.type = T.PCFShadowMap;
    var cv = rendu.domElement; cv.setAttribute('aria-hidden', 'true'); boite.appendChild(cv);
    var etiq = document.createElement('div'); etiq.className = 'p3-lbls'; boite.appendChild(etiq);
    var scene = new T.Scene(), cam = new T.PerspectiveCamera(36, 1, .5, 200);
    scene.add(new T.HemisphereLight(0xffe9cc, 0x8a6a48, 1.55));
    var sol = new T.DirectionalLight(0xffd9a3, 2.1); sol.position.set(-9, 30, 10); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048);
    var sc = sol.shadow.camera; sc.left = -21; sc.right = 21; sc.top = 17; sc.bottom = -17; sc.far = 70; sol.shadow.bias = -.0006; sol.shadow.normalBias = .03; sol.shadow.radius = 5; scene.add(sol);
    [[-9, -6], [-9, 6], [9, 6], [9, -6]].forEach(function (p) { var h = new T.PointLight(0xffb45e, 46, 15, 1.7); h.position.set(p[0], 3.4, p[1]); scene.add(h); });   // lumière chaude des pièces

    var M = function (c, r, x) { var m = new T.MeshStandardMaterial(Object.assign({ color: c, roughness: r === undefined ? .8 : r }, x || {})); return m; };
    var bois = texBois(), car = texCarreau();
    var mat = {
      mur: M(0xf3efe7), dessus: M(0x2c3f4a, .9), bois: M(0xffffff, .6, { map: bois }), carreau: M(0xffffff, .45, { map: car }), loggia: M(0xb9b4a8, .85), palier: M(0x8d9599, .7),
      dalle: M(0xf1ede5, .7), verre: M(0x9cc4dc, .08, { transparent: true, opacity: .26, side: T.DoubleSide, depthWrite: false }), nuit: M(0x20384a, .25), chassis: M(0x26343d, .5, { metalness: .4 }),
      noyer: M(0x6b4127, .6), tissu: M(0x35404a, .95), cuir: M(0x8a4f2c, .7), drap: M(0xf6f2ea, .95), plaid: M(0x4b3a31, .95), tapis: M(0xb79c7c, 1), blanc: M(0xfafafa, .3), vert: M(0x3f6b3c, .95), terre: M(0xa39482, .9),
      lampe: M(0xffd9a0, .5, { emissive: 0xffa94d, emissiveIntensity: 1.6 }), inox: M(0x98a4aa, .3, { metalness: .6 })
    };
    var etage = new T.Group(); scene.add(etage);
    function boiteM(g, m, w, h, d, x, y, z) { var b = new T.Mesh(new T.BoxGeometry(w, h, d), m); b.position.set(x, y + h / 2, z); b.castShadow = b.receiveShadow = true; g.add(b); return b; }
    function plaque(poly, h, m, y, trou) {
      var s = forme(poly); if (trou) s.holes.push(new T.Path(trou.map(function (p) { return new T.Vector2(p[0], -p[1]); })));
      var b = new T.Mesh(new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: false }), m); b.rotation.x = -Math.PI / 2; b.position.y = y; b.receiveShadow = true; return b;
    }
    var facade = bord(HW, HD, 96), dehors = bord(HW + 1.25, HD + 1.25, 96);

    var dalle = plaque(dehors, .45, mat.dalle, -.45); scene.add(dalle);
    // garde-corps vitré
    function ruban(pts, h, m, y, ferme) {
      var p = [], ix = [], k = pts.length;
      pts.forEach(function (q) { p.push(q[0], y, q[1], q[0], y + h, q[1]); });
      for (var i = 0; i < (ferme ? k : k - 1); i++) { var a = i * 2, b = (i + 1) % k * 2; ix.push(a, b, a + 1, b, b + 1, a + 1); }
      var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); g.setIndex(ix); g.computeVertexNormals(); return new T.Mesh(g, m);
    }
    var gc = bord(HW + 1.15, HD + 1.15, 96); etage.add(ruban(gc, .62, mat.verre, 0, true));
    var mc = ruban(gc, .05, new T.MeshBasicMaterial({ color: 0xdfe6ea, side: T.DoubleSide }), .62, true); etage.add(mc);

    // jardinières le long du balcon
    function plante(g, x, z, k) {
      var pot = new T.Mesh(new T.CylinderGeometry(.26 * k, .19 * k, .42 * k, 14), mat.terre); pot.position.set(x, .21 * k, z); pot.castShadow = true; g.add(pot);
      [[0, .75, 0, .34], [.16, .6, .1, .24], [-.15, .62, -.1, .25]].forEach(function (s) { var f = new T.Mesh(new T.SphereGeometry(s[3] * k, 12, 9), mat.vert); f.position.set(x + s[0] * k, s[1] * k, z + s[2] * k); f.castShadow = true; g.add(f); });
    }
    bord(HW + .62, HD + .62, 26).forEach(function (p, i) { if (i % 13) plante(etage, p[0], p[1], .95 + (i * 7 % 5) * .09); });

    // palier : ascenseurs et escalier
    var pal = new T.Group(); etage.add(pal);
    boiteM(pal, mat.palier, CX * 2, .06, CZ * 2, 0, 0, 0);
    [[-1.1, 0], [1.1, 0]].forEach(function (p) { boiteM(pal, mat.chassis, 1.7, MUR, 1.9, p[0], .06, -1.35); boiteM(pal, mat.inox, 1.2, MUR * .8, .06, p[0], .06, -.38); });
    for (var m = 0; m < 9; m++) boiteM(pal, mat.dalle, .5, .1 + m * .12, 1.3, -2.1 + m * .52, .06, 1.75);

    var apts = {}, cibles = [];
    o.lots.forEach(function (l) {
      var q = COIN[l.position]; if (!q) return;
      var X = function (x) { return q[0] * x / 100 * HW; }, Z = function (y) { return q[1] * (1 - y / 70) * HD; };
      var g = new T.Group(); etage.add(g);
      var pieces = o.rooms[l.type], pale = o.pale(l);
      function carre(r) { var a = [[X(r[1]), Z(r[2])], [X(r[1] + r[3]), Z(r[2])], [X(r[1] + r[3]), Z(r[2] + r[4])], [X(r[1]), Z(r[2] + r[4])]]; if (q[0] * q[1] > 0) a.reverse(); return a; }
      var pol = pieces.map(function (r) { return decoupe(carre(r), facade); });
      pieces.forEach(function (r, i) {
        var k = r[0], f = /Loggia/.test(k) ? mat.loggia : /SdB|WC|Cuisine$/.test(k) ? mat.carreau : mat.bois;
        g.add(plaque(pol[i], .06, f, 0));
        meubler(g, k, pol[i], q);
      });
      murs(g, pieces, X, Z);
      // voile de couleur : statut, puis jaune au survol
      var tout = decoupe((function () { var a = [[X(0), Z(0)], [X(100), Z(0)], [X(100), Z(70)], [X(20), Z(70)], [X(20), Z(53)], [X(0), Z(53)]]; if (q[0] * q[1] > 0) a.reverse(); return a; })(), facade);
      var voile = new T.Mesh(new T.ShapeGeometry(forme(tout)), new T.MeshBasicMaterial({ color: o.couleur(l), transparent: true, opacity: pale ? .05 : .13, depthWrite: false }));
      voile.rotation.x = -Math.PI / 2; voile.position.y = .1; voile.userData.id = l.id; g.add(voile); cibles.push(voile);
      var bande = ruban(tout.concat([tout[0]]), .16, new T.MeshBasicMaterial({ color: o.couleur(l), side: T.DoubleSide }), .07); g.add(bande);
      var c = [X(50), Z(24)];
      var b = document.createElement('button'); b.type = 'button'; b.className = 'p3-lbl' + (pale ? ' dim' : ''); b.dataset.id = l.id; b.tabIndex = -1;
      b.innerHTML = o.statut(l); b.setAttribute('aria-hidden', 'true'); etiq.appendChild(b);
      b.addEventListener('click', function () { o.choisir(l.id); });
      b.addEventListener('pointerenter', function () { survol(l.id, true); }); b.addEventListener('pointerleave', function () { survol(null, true); });
      apts[l.id] = { l: l, g: g, voile: voile, bande: bande, b: b, p: new T.Vector3(c[0], MUR + .7, c[1]), c0: o.couleur(l), op: pale ? .05 : .13 };
    });

    /* Murs : une cloison par frontière entre deux pièces, avec une porte vers l'entrée. */
    function murs(g, R, X, Z) {
      var xs = [], ys = [];
      R.forEach(function (r) { xs.push(r[1], r[1] + r[3]); ys.push(r[2], r[2] + r[4]); });
      var uniq = function (a) { return a.sort(function (p, q) { return p - q; }).filter(function (v, i, t) { return !i || v - t[i - 1] > .01; }); };
      xs = uniq(xs); ys = uniq(ys);
      var de = function (x, y) { for (var i = 0; i < R.length; i++) { var r = R[i]; if (x > r[1] && x < r[1] + r[3] && y > r[2] && y < r[2] + r[4]) return i; } return -1; };
      function mur(x0, y0, x1, y1, h, m, ep) {   // coupé à la façade
        var a = [X(x0), Z(y0)], b = [X(x1), Z(y1)], N = 60, i0 = -1, i1 = -1;
        for (var i = 0; i <= N; i++) { if (dedans(a[0] + (b[0] - a[0]) * i / N, a[1] + (b[1] - a[1]) * i / N, HW - .05, HD - .05)) { if (i0 < 0) i0 = i; i1 = i; } }
        if (i1 <= i0) return;
        var p = [a[0] + (b[0] - a[0]) * i0 / N, a[1] + (b[1] - a[1]) * i0 / N], s = [a[0] + (b[0] - a[0]) * i1 / N, a[1] + (b[1] - a[1]) * i1 / N];
        var w = Math.abs(s[0] - p[0]), dd = Math.abs(s[1] - p[1]);
        boiteM(g, m, Math.max(w, 0) + ep, h, dd + ep, (p[0] + s[0]) / 2, .06, (p[1] + s[1]) / 2);
        if (m === mat.mur) boiteM(g, mat.dessus, w + ep, .03, dd + ep, (p[0] + s[0]) / 2, .06 + h, (p[1] + s[1]) / 2);
      }
      function trace(x0, y0, x1, y1, a, b) {
        var A = a < 0 ? 'mur' : R[a][0], B = b < 0 ? 'mur' : R[b][0], paire = A + '|' + B;
        var ouvert = /S[ée]jour/.test(paire) && /Cuisine/.test(paire) && A !== B; if (ouvert) return;
        var log = /Loggia/.test(paire) && paire.indexOf('mur') < 0, sej = /S[ée]jour/.test(paire), ent = /Entrée/.test(paire);
        var horiz = y0 === y1, unit = horiz ? HW / 100 : HD / 70, L = (horiz ? x1 - x0 : y1 - y0) * unit, porte = 0;
        if (log && sej) porte = Math.min(L * .5, 2.4); else if (ent && paire.indexOf('mur') >= 0) porte = horiz && L > 2 ? 1.1 : 0; else if (ent) porte = Math.min(1, L * .6);
        var m = log ? mat.verre : mat.mur, ep = log ? .05 : .15;
        if (!porte) return mur(x0, y0, x1, y1, MUR, m, ep);
        var w = porte / unit, c = horiz ? (x0 + x1) / 2 : (y0 + y1) / 2;
        if (horiz) { mur(x0, y0, c - w / 2, y0, MUR, m, ep); mur(c + w / 2, y0, x1, y0, MUR, m, ep); }
        else { mur(x0, y0, x0, c - w / 2, MUR, m, ep); mur(x0, c + w / 2, x0, y1, MUR, m, ep); }
      }
      var i, j, a, b, s;
      ys.forEach(function (y) {   // horizontaux
        s = null;
        for (i = 0; i <= xs.length - 1; i++) {
          var mx = i < xs.length - 1 ? (xs[i] + xs[i + 1]) / 2 : null;
          a = mx === null ? -9 : de(mx, y - .1); b = mx === null ? -9 : de(mx, y + .1);
          if (s && (s.a !== a || s.b !== b)) { trace(s.x, y, xs[i], y, s.a, s.b); s = null; }
          if (!s && mx !== null && a !== b && y > .01) s = { x: xs[i], a: a, b: b };
        }
      });
      xs.forEach(function (x) {   // verticaux
        s = null;
        for (j = 0; j <= ys.length - 1; j++) {
          var my = j < ys.length - 1 ? (ys[j] + ys[j + 1]) / 2 : null;
          a = my === null ? -9 : de(x - .1, my); b = my === null ? -9 : de(x + .1, my);
          if (s && (s.a !== a || s.b !== b)) { trace(x, s.y, x, ys[j], s.a, s.b); s = null; }
          if (!s && my !== null && a !== b && x < 99.9) s = { y: ys[j], a: a, b: b };
        }
      });
      // façade vitrée, sauf devant la loggia
      var L_ = R.filter(function (r) { return /Loggia/.test(r[0]); })[0], suite = [], fin = bord(HW - .04, HD - .04, 384);
      fin.concat([fin[0]]).forEach(function (p, i) {
        var bx = p[0] / X(100) * 100, by = (1 - p[1] / Z(0)) * 70;
        var ok = bx >= -.01 && by <= 70.01 && !(bx > L_[1] && by > L_[2]);
        if (ok) { suite.push(p); if (i % 6 === 0) boiteM(g, mat.chassis, .09, MUR, .09, p[0], .06, p[1]); }
        if ((!ok || i === fin.length) && suite.length) { g.add(ruban(suite, MUR, mat.verre, .06)); g.add(ruban(suite, .07, new T.MeshBasicMaterial({ color: 0x26343d, side: T.DoubleSide }), MUR)); suite = []; }
      });
    }

    function meubler(g, k, poly, q) {
      if (poly.length < 3) return;
      var c = centre(poly), x = c[0], z = c[1], sx = q[0], sz = q[1], y = .06;
      var xs = poly.map(function (p) { return p[0]; }), zs = poly.map(function (p) { return p[1]; });
      var x0 = Math.min.apply(0, xs), x1 = Math.max.apply(0, xs), z0 = Math.min.apply(0, zs), z1 = Math.max.apply(0, zs), w = x1 - x0, d = z1 - z0;
      var ext = sz > 0 ? z1 : z0, int = sz > 0 ? z0 : z1;   // côté façade, côté couloir
      if (/Chambre|Ch\.|Suite/.test(k)) {   // tête de lit contre la cloison
        var gr = /Suite|Chambre 1|^Chambre$/.test(k), lw = Math.min(gr ? 1.8 : 1.5, d - 1.6), ll = 2.05, cote = sx > 0 ? x0 + .12 : x1 - .12, s = sx > 0 ? 1 : -1; ll = Math.min(ll, w - .9);
        var bx = cote + s * (ll / 2 + .12), bz = z + sz * .1;
        boiteM(g, mat.tapis, Math.min(ll + .5, w - .4), .02, lw + 1, bx + s * .1, y, bz);
        boiteM(g, mat.noyer, .1, .8, lw + .9, cote + s * .05, y, bz); boiteM(g, mat.noyer, ll, .22, lw, bx, y, bz); boiteM(g, mat.drap, ll - .06, .2, lw - .06, bx, y + .22, bz);
        boiteM(g, mat.plaid, ll * .4, .03, lw, bx + s * ll * .24, y + .41, bz);
        [-1, 1].forEach(function (t) { boiteM(g, mat.blanc, .38, .12, lw * .4, cote + s * .4, y + .42, bz + t * lw * .23); boiteM(g, mat.noyer, .4, .38, .38, cote + s * .3, y, bz + t * (lw / 2 + .24)); lampe(g, cote + s * .3, y + .38, bz + t * (lw / 2 + .24)); });
        boiteM(g, mat.noyer, Math.min(1.8, w * .6), 1.2, .5, sx > 0 ? x1 - Math.min(1.8, w * .6) / 2 - .15 : x0 + Math.min(1.8, w * .6) / 2 + .15, y, int + sz * .36);
      } else if (/S[ée]jour/.test(k)) {
        var ax = x - sx * w * .06, az = z;
        boiteM(g, mat.tapis, 3, .02, 2.2, ax, y, az); boiteM(g, mat.noyer, 1.1, .3, .6, ax, y, az);
        boiteM(g, mat.tissu, 2.3, .4, .85, ax, y, az - sz * 1.35); boiteM(g, mat.tissu, 2.3, .4, .22, ax, y + .4, az - sz * 1.66);
        [-1, 1].forEach(function (t) { boiteM(g, mat.tissu, .2, .58, .85, ax + t * 1.2, y, az - sz * 1.35); boiteM(g, mat.cuir, .75, .38, .75, ax + t * .75, y, az + sz * 1.2); boiteM(g, mat.cuir, .75, .36, .16, ax + t * .75, y + .38, az + sz * 1.5); });
        lampe(g, ax + 1.65, y + .5, az - sz * 1.5); boiteM(g, mat.noyer, .4, .5, .4, ax + 1.65, y, az - sz * 1.5);
        if (/cuisine/i.test(k)) return;
        if (w > 6.5) { var tx = sx > 0 ? x0 + 1.3 : x1 - 1.3; boiteM(g, mat.noyer, 1, .06, 2, tx, y + .62, az); boiteM(g, mat.chassis, .2, .62, 1.2, tx, y, az); [-1, 1].forEach(function (t) { [-.55, .55].forEach(function (r) { boiteM(g, mat.cuir, .42, .42, .42, tx + t * .7, y, az + r); }); }); }
      } else if (/Cuisine/.test(k)) {
        boiteM(g, mat.noyer, w - .3, .75, .6, x, y, int + sz * .4); boiteM(g, mat.blanc, w - .3, .05, .62, x, y + .75, int + sz * .4); boiteM(g, mat.inox, .6, .02, .4, x + w * .2, y + .8, int + sz * .4); boiteM(g, mat.chassis, .55, .02, .42, x - w * .2, y + .8, int + sz * .4);
        if (d > 2.4) { boiteM(g, mat.noyer, Math.min(1.8, w * .55), .75, .6, x, y, ext - sz * .75); boiteM(g, mat.blanc, Math.min(1.9, w * .58), .05, .7, x, y + .75, ext - sz * .75); }
      } else if (/SdB/.test(k)) {
        boiteM(g, mat.blanc, Math.min(1.7, w - .3), .48, .75, x, y, int + sz * .5); boiteM(g, mat.verre, Math.min(1.4, w - .5), .02, .5, x, y + .48, int + sz * .5);
        boiteM(g, mat.noyer, .9, .6, .45, x1 - .62, y, ext - sz * .36); boiteM(g, mat.blanc, .5, .08, .34, x1 - .62, y + .6, ext - sz * .36);
      } else if (/WC/.test(k)) {
        boiteM(g, mat.blanc, .4, .34, .55, x, y, int + sz * .55); boiteM(g, mat.blanc, .42, .62, .2, x, y, int + sz * .22);
      } else if (/Loggia/.test(k)) {
        [-1, 1].forEach(function (t) { boiteM(g, mat.cuir, .7, .34, .7, x, y, z + t * .75); boiteM(g, mat.cuir, .14, .36, .7, x - sx * .32, y + .34, z + t * .75); });
        boiteM(g, mat.noyer, .45, .3, .45, x, y, z);
        var px = x - sx * (w / 2 - .5), pz = z + sz * (d / 2 - .5);
        plante(g, px, pz, 1.1);
      }
    }
    function lampe(g, x, y, z) {
      var a = new T.Mesh(new T.CylinderGeometry(.1, .15, .2, 14), mat.lampe); a.position.set(x, y + .24, z); g.add(a);
      boiteM(g, mat.chassis, .05, .16, .05, x, y, z);
    }

    // plafond : posé au départ, il se soulève et s'efface
    var mToit = new T.MeshStandardMaterial({ color: 0x7fb4d6, roughness: .25, transparent: true, opacity: .9 }), toit = plaque(dehors, .3, mToit, MUR + .1); toit.castShadow = false; scene.add(toit); toit.visible = !RM;
    var but = null;   // déplacement de caméra en cours

    /* caméra et interactions */
    var ctl = new T.OrbitControls(cam, cv); ctl.enableDamping = !RM; ctl.dampingFactor = .09; ctl.enablePan = false; ctl.enableZoom = true; ctl.minPolarAngle = .12; ctl.maxPolarAngle = 1.2; ctl.target.set(0, 0, .4);
    cv.style.touchAction = 'pan-y';   // au doigt : défilement vertical de la page, rotation horizontale
    var debout = false, dist = 40, fini = false, actif = null, sale = true, t0 = performance.now(), intro = !RM, id0 = 0;
    function taille() {
      var w = boite.clientWidth, h = boite.clientHeight; if (!w || !h) return;
      rendu.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
      var f = Math.tan(cam.fov * Math.PI / 360); debout = cam.aspect < .95; dist = debout ? Math.max(15.4 / (f * cam.aspect), 18 / f) : Math.max(19.6 / (f * cam.aspect), 13.8 / f); ctl.minDistance = dist * .3; ctl.maxDistance = dist * 1.35;
      if (!intro) { var v = cam.position.clone().sub(ctl.target); if (v.length() < 1) v.set(0, 1.35, 1); cam.position.copy(ctl.target).add(v.setLength(dist)); }
      sale = true;
    }
    function poser(k) { var a = (debout ? -1.3 : -.42) + (1 - k) * -.9, h = (debout ? .95 : .82) + (1 - k) * .42; cam.position.set(ctl.target.x + dist * Math.cos(h) * Math.sin(a) * -1, dist * Math.sin(h), ctl.target.z + dist * Math.cos(h) * Math.cos(a)); }
    var v3 = new T.Vector3();
    function placer() {
      var w = boite.clientWidth, h = boite.clientHeight;
      Object.keys(apts).forEach(function (i) { var a = apts[i]; v3.copy(a.p); v3.project(cam); var hw = a.b.offsetWidth / 2 + 4; a.b.style.transform = 'translate(-50%,-50%) translate(' + Math.min(Math.max((v3.x + 1) / 2 * w, hw), w - hw).toFixed(1) + 'px,' + ((1 - v3.y) / 2 * h).toFixed(1) + 'px)'; });
    }
    function finIntro() { intro = false; but = null; toit.visible = false; sale = true; }
    function viser(id) {   // approche un logement ; null : vue d'ensemble
      if (intro) finIntro();
      var a = apts[id], dir = cam.position.clone().sub(ctl.target).normalize(), cible = a ? new T.Vector3(a.p.x + (boite.clientWidth > 900 ? 4 : 0), 0, a.p.z) : new T.Vector3(0, 0, .4), loin = dist * (a ? .62 : 1);
      if (dir.y < .5) dir.setY(.5).normalize();
      var arr = cible.clone().add(dir.multiplyScalar(loin)); o.sel = id || null; survol(null);actif = undefined; survol(null);
      if (RM) { ctl.target.copy(cible); cam.position.copy(arr); ctl.update(); sale = true; return; }
      but = { t0: performance.now(), a: ctl.target.clone(), b: cible, c: cam.position.clone(), d: arr };
    }
    function boucle(t) {
      if (fini) return; id0 = requestAnimationFrame(boucle);
      if (intro) { var k = Math.min(1, Math.max(0, (t - t0) / 1500)), s = 1 - Math.pow(1 - k, 3); poser(s); cam.lookAt(ctl.target); var l = Math.max(0, (k - .22) / .78); l = l * l * (3 - 2 * l); toit.position.y = MUR + .1 + l * 7; mToit.opacity = .9 * (1 - l); sale = true; if (k >= 1) finIntro(); }
      else if (but) { var b = Math.min(1, (t - but.t0) / 750), z = b * b * (3 - 2 * b); ctl.target.lerpVectors(but.a, but.b, z); cam.position.lerpVectors(but.c, but.d, z); cam.lookAt(ctl.target); sale = true; if (b >= 1) but = null; }
      else if (ctl.update()) sale = true;
      if (sale) { sale = false; rendu.render(scene, cam); placer(); }
    }
    function survol(id, dit) {
      if (id === actif) return; actif = id;
      Object.keys(apts).forEach(function (i) {
        var a = apts[i], on = i === id || (!id && i === o.sel);
        a.voile.material.color.set(on ? 0xffc92e : a.c0); a.voile.material.opacity = on ? .55 : a.op; a.bande.material.color.set(on ? 0xffc92e : a.c0); a.b.classList.toggle('on', on);
      });
      cv.style.cursor = id ? 'pointer' : 'grab'; sale = true; if (dit && o.survol) o.survol(id);
    }
    var ray = new T.Raycaster(), pt = new T.Vector2(), bas = null;
    function vise(e) { var r = cv.getBoundingClientRect(); pt.set((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2); ray.setFromCamera(pt, cam); var h = ray.intersectObjects(cibles)[0]; return h ? h.object.userData.id : null; }
    cv.addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse' && !e.buttons) survol(vise(e), true); });
    cv.addEventListener('pointerleave', function () { survol(null, true); });
    cv.addEventListener('pointerdown', function (e) { finIntro(); bas = [e.clientX, e.clientY]; sale = true; });
    cv.addEventListener('pointerup', function (e) { if (!bas) return; var m = Math.hypot(e.clientX - bas[0], e.clientY - bas[1]); bas = null; if (m < 6) { var i = vise(e); if (i) o.choisir(i); } });
    cv.addEventListener('wheel', function (e) { if (!e.ctrlKey && !boite.classList.contains('zoom')) e.stopImmediatePropagation(); }, { capture: true, passive: true });   // la molette fait défiler la page
    var ro = new ResizeObserver(taille); ro.observe(boite); taille(); if (!intro) { poser(1); }
    actif = undefined; survol(null); id0 = requestAnimationFrame(boucle);

    return {
      survol: function (id) { survol(id, false); },
      zoom: function (k) { finIntro(); var v = cam.position.clone().sub(ctl.target); cam.position.copy(ctl.target).add(v.setLength(Math.min(ctl.maxDistance, Math.max(ctl.minDistance, v.length() * k)))); ctl.update(); sale = true; },
      tourner: function (a) { finIntro(); var v = cam.position.clone().sub(ctl.target), c = Math.cos(a), s = Math.sin(a); cam.position.set(ctl.target.x + v.x * c + v.z * s, cam.position.y, ctl.target.z - v.x * s + v.z * c); ctl.update(); sale = true; },
      viser: viser,
      dessus: function () { finIntro(); cam.position.set(ctl.target.x, dist * .99, ctl.target.z + dist * .12); ctl.update(); sale = true; },
      fermer: function () {
        fini = true; cancelAnimationFrame(id0); ro.disconnect(); ctl.dispose();
        scene.traverse(function (x) { if (x.geometry) x.geometry.dispose(); if (x.material) x.material.dispose(); });
        bois.dispose(); car.dispose(); rendu.dispose(); rendu.forceContextLoss(); boite.textContent = '';
      }
    };
  }
  window.Plan3D = { mount: mount };
})();
