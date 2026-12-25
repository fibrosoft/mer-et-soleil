/* Visite 360° — construit le viewer Pannellum + l'interface (liste des pièces, plein écran, gyroscope, chargement). */
(function (global) {
  'use strict';

  var ARROW = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 19V5M5 12l7-7 7 7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  function hotspotTooltip(div, args) {
    div.innerHTML = '<span class="hs-dot">' + ARROW + '</span><span class="hs-label">' + args.label + '</span>';
    div.setAttribute('title', 'Aller : ' + args.label);
  }

  /**
   * @param {object} o
   *  o.root      élément racine de la visite (contient .tour-view, .tour-rooms, etc.)
   *  o.property  objet de window.MES_TOURS
   */
  function Tour(o) {
    var root = o.root, prop = o.property, self = this;
    var viewEl = root.querySelector('.tour-view');
    var roomsEl = root.querySelector('.tour-rooms');
    var nameEl = root.querySelector('.tour-room-name');
    var loader = root.querySelector('.tour-loader');
    var errEl = root.querySelector('.tour-error');
    var fsBtn = root.querySelector('[data-act="fullscreen"]');
    var gyroBtn = root.querySelector('[data-act="gyro"]');
    var planBtn = root.querySelector('[data-act="plan"]'), planEl = root.querySelector('.mini-plan'), planRaf = 0, planActif = function () {};
    var RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
    var interacted = false;
    var debug = /[?&]debug=1/.test(location.search);

    var scenes = {};
    Object.keys(prop.scenes).forEach(function (id) {
      var s = prop.scenes[id];
      scenes[id] = {
        title: s.title, type: 'equirectangular', panorama: s.file,
        yaw: s.yaw || 0, pitch: s.pitch || 0, hfov: 105,
        minPitch: s.minPitch == null ? (prop.minPitch == null ? -90 : prop.minPitch) : s.minPitch,
        maxPitch: s.maxPitch == null ? 90 : s.maxPitch,
        hotSpots: s.hotspots.map(function (h) {
          return {
            type: 'scene', sceneId: h.to, yaw: h.yaw, pitch: h.pitch,
            targetYaw: h.targetYaw == null ? 'sameAzimuth' : h.targetYaw, targetPitch: 0,
            cssClass: 'hs', createTooltipFunc: hotspotTooltip,
            createTooltipArgs: { label: prop.scenes[h.to].title }
          };
        })
      };
    });

    viewEl.innerHTML = '';
    this.viewer = pannellum.viewer(viewEl, {
      default: {
        firstScene: prop.first,
        sceneFadeDuration: RM ? 0 : 900,
        autoLoad: true,
        autoRotate: RM ? 0 : -2,
        compass: false,
        showFullscreenCtrl: false,
        showZoomCtrl: false,
        keyboardZoom: true,
        mouseZoom: true,
        minHfov: 50, maxHfov: 120,
        strings: {
          loadButtonLabel: 'Cliquer pour<br>charger la vue',
          loadingLabel: 'Chargement…',
          bylineLabel: '',
          noPanoramaError: 'Aucune image panoramique.',
          fileAccessError: 'Le fichier %s est inaccessible.',
          malformedURLError: 'Adresse de l’image incorrecte.',
          iOS8WebGLError: 'WebGL indisponible sur cet appareil.',
          genericWebGLError: 'Votre navigateur ne prend pas en charge WebGL.',
          textureSizeError: 'Image trop grande pour cet appareil (max %s px).',
          unknownError: 'Erreur inconnue. Vérifiez la console.'
        }
      },
      scenes: scenes
    });
    var v = this.viewer;
    Tour.current = this; // accès pratique depuis la console : MESTour.current.viewer

    // ----- room list -----
    roomsEl.innerHTML = '';
    Object.keys(prop.scenes).forEach(function (id) {
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'room'; b.dataset.scene = id;
      b.textContent = prop.scenes[id].title;
      b.addEventListener('click', function () {
        stopRotate();
        if (v.getScene() !== id) v.loadScene(id);
      });
      roomsEl.appendChild(b);
    });
    roomsEl.hidden = Object.keys(prop.scenes).length < 2;

    function setActive(id) {
      nameEl.textContent = prop.scenes[id].title; planActif(id);
      roomsEl.querySelectorAll('.room').forEach(function (b) {
        if (b.dataset.scene === id) { b.setAttribute('aria-current', 'true'); b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }
        else b.removeAttribute('aria-current');
      });
    }
    function showLoader(on) { loader.hidden = !on; root.setAttribute('aria-busy', on ? 'true' : 'false'); }
    function stopRotate() { interacted = true; v.stopAutoRotate(); }

    if (planBtn && planEl) {
      planBtn.hidden = !prop.plan; planEl.hidden = true; planEl.innerHTML = '';
      if (prop.plan) miniPlan(prop.plan);
    }
    setActive(prop.first);
    showLoader(true);
    v.on('scenechange', function (id) { setActive(id); showLoader(true); errEl.hidden = true; });
    v.on('load', function () { showLoader(false); if (interacted) v.stopAutoRotate(); });
    v.on('error', function (msg) { showLoader(false); errEl.hidden = false; errEl.textContent = 'La vue n’a pas pu être chargée. ' + (msg || ''); });
    ['mousedown', 'touchstart', 'pointerdown', 'keydown', 'wheel'].forEach(function (ev) {
      viewEl.addEventListener(ev, stopRotate, { passive: true });
    });
    if (debug) v.on('mousedown', function (e) { var c = v.mouseEventToCoords(e); console.log('[debug] pitch', c[0].toFixed(1), 'yaw', c[1].toFixed(1)); });

    // ----- mini-plan : pièce actuelle, cône de vue, clic pour changer de pièce (données : tours.js, champ plan) -----
    function miniPlan(plan) {
      var ids = Object.keys(plan.pieces).filter(function (id) { return prop.scenes[id]; }), actif = null, dernier = '';
      function oeil(id) { var p = plan.pieces[id]; return p.oeil || [p.r[0] + p.r[2] / 2, p.r[1] + p.r[3] / 2]; }
      var rot = {};   // angle à ajouter au yaw pour obtenir la direction sur le plan (0 = haut, sens horaire)
      ids.forEach(function (id) {
        var h = prop.scenes[id].hotspots.filter(function (x) { return x.to === plan.ref; })[0], a = oeil(id), b = oeil(plan.ref);
        rot[id] = plan.pieces[id].rot != null ? plan.pieces[id].rot : id === plan.ref || !h ? 0 : Math.atan2(b[0] - a[0], a[1] - b[1]) * 180 / Math.PI - h.yaw;
      });
      planEl.innerHTML = '<svg viewBox="' + plan.vue.join(' ') + '" role="group" aria-label="Plan schématique de l’appartement">' +
        ids.map(function (id) {
          var p = plan.pieces[id], r = p.r;
          return '<g class="mp-p" data-scene="' + id + '" role="button" tabindex="0" aria-label="' + prop.scenes[id].title + '"><rect x="' + r[0] + '" y="' + r[1] + '" width="' + r[2] + '" height="' + r[3] + '"/></g>';
        }).join('') + '<path class="mp-cone"/><circle class="mp-oeil" r="2.2"/>' +
        ids.map(function (id) {
          var p = plan.pieces[id], r = p.r, haut = r[3] > r[2] * 1.5, x = r[0] + r[2] / 2, y = haut ? r[1] + r[3] / 2 : r[1] + r[3] - 3.4;
          return '<text data-scene="' + id + '" x="' + x + '" y="' + y + '"' + (haut ? ' transform="rotate(-90 ' + x + ' ' + y + ')" dy="1.6"' : '') + '>' + p.nom + '</text>';
        }).join('') + '</svg><p>Plan schématique</p>';
      var cone = planEl.querySelector('.mp-cone'), pt = planEl.querySelector('.mp-oeil');
      function aller(id) { stopRotate(); if (v.getScene() !== id) v.loadScene(id); }
      planEl.querySelectorAll('.mp-p').forEach(function (g) {
        g.addEventListener('click', function () { aller(g.dataset.scene); });
        g.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); aller(g.dataset.scene); } });
      });
      function dessiner() {
        planRaf = requestAnimationFrame(dessiner);
        if (planEl.hidden || !actif) return;
        var a = v.getYaw() + rot[actif], d = Math.min(v.getHfov(), 110) / 2, cle = actif + a.toFixed(1) + d.toFixed(1); if (cle === dernier) return; dernier = cle;
        var o = oeil(actif), L = 19, p = [-1, -.5, 0, .5, 1].map(function (k) { var t = (a + k * d) * Math.PI / 180; return (o[0] + L * Math.sin(t)).toFixed(2) + ' ' + (o[1] - L * Math.cos(t)).toFixed(2); });
        cone.setAttribute('d', 'M' + o.join(' ') + 'L' + p.join('L') + 'Z'); pt.setAttribute('cx', o[0]); pt.setAttribute('cy', o[1]);
      }
      planActif = function (id) {
        actif = plan.pieces[id] ? id : null;
        planEl.querySelectorAll('[data-scene]').forEach(function (g) { var on = g.dataset.scene === id; g.classList.toggle('on', on); if (g.classList.contains('mp-p')) { if (on) g.setAttribute('aria-current', 'true'); else g.removeAttribute('aria-current'); } });
      };
      ouvrirPlan(!matchMedia('(max-width:640px),(max-height:560px)').matches);
      dessiner();
    }
    function ouvrirPlan(on) { planEl.hidden = !on; planBtn.setAttribute('aria-expanded', on ? 'true' : 'false'); }
    function onPlan() { ouvrirPlan(planEl.hidden); }
    if (planBtn) planBtn.addEventListener('click', onPlan);

    // ----- fullscreen (whole tour UI, CSS fallback for iPhone) -----
    function isFull() { return document.fullscreenElement === root || root.classList.contains('is-full'); }
    function updateFs() {
      var on = isFull();
      fsBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
      fsBtn.querySelector('.lbl').textContent = on ? 'Quitter le plein écran' : 'Plein écran';
      setTimeout(function () { v.resize(); }, 60);
    }
    function exitCssFull() { root.classList.remove('is-full'); document.body.style.overflow = ''; updateFs(); }
    function onFs() {
      if (isFull()) {
        if (document.fullscreenElement) document.exitFullscreen(); else exitCssFull();
      } else if (root.requestFullscreen && document.fullscreenEnabled) {
        root.requestFullscreen().catch(function () { root.classList.add('is-full'); updateFs(); });
      } else { root.classList.add('is-full'); document.body.style.overflow = 'hidden'; updateFs(); }
    }
    function onKey(e) { if (e.key === 'Escape' && root.classList.contains('is-full')) exitCssFull(); }
    fsBtn.addEventListener('click', onFs);
    document.addEventListener('fullscreenchange', updateFs);
    document.addEventListener('keydown', onKey);
    updateFs();

    // ----- gyroscope (mobile only) -----
    var canGyro = 'DeviceOrientationEvent' in global && matchMedia('(pointer: coarse)').matches;
    gyroBtn.hidden = !canGyro;
    gyroBtn.setAttribute('aria-pressed', 'false');
    function onGyro() {
      stopRotate();
      if (v.isOrientationActive()) { v.stopOrientation(); gyroBtn.setAttribute('aria-pressed', 'false'); return; }
      var go = function () { v.startOrientation(); gyroBtn.setAttribute('aria-pressed', 'true'); };
      if (typeof DeviceOrientationEvent.requestPermission === 'function') {
        DeviceOrientationEvent.requestPermission().then(function (s) { if (s === 'granted') go(); }).catch(function () {});
      } else go();
    }
    gyroBtn.addEventListener('click', onGyro);

    this.destroy = function () {
      cancelAnimationFrame(planRaf); if (planBtn) planBtn.removeEventListener('click', onPlan);
      try { v.destroy(); } catch (e) {}
      fsBtn.removeEventListener('click', onFs);
      gyroBtn.removeEventListener('click', onGyro);
      document.removeEventListener('fullscreenchange', updateFs);
      document.removeEventListener('keydown', onKey);
    };
  }

  global.MESTour = Tour;
})(window);
