/* Mer et Soleil — utilitaires partagés (format FR, données, favoris, navigation). */
(function (global) {
  'use strict';

  var nf = new Intl.NumberFormat('fr-FR');
  var fmt = {
    num: function (n) { return nf.format(n); },
    money: function (n) { return nf.format(n) + ' DA'; },
    /* 32 500 000 -> « 32,5 M DA » (pour les filtres et étiquettes courtes) */
    millions: function (n) { return new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 }).format(n / 1e6) + ' M DA'; },
    m2: function (n) { return nf.format(n) + ' m²'; },
    date: function (iso, opts) { return new Date(iso + (iso.length === 10 ? 'T12:00:00' : '')).toLocaleDateString('fr-FR', opts || { day: 'numeric', month: 'long', year: 'numeric' }); },
    month: function (ym) { var s = new Date(ym + '-15T12:00:00').toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }); return s.charAt(0).toUpperCase() + s.slice(1); },
    floor: function (f) { return f === 1 ? '1er étage' : f + 'e étage'; }
  };

  var STATUS = {
    'disponible': { label: 'Disponible', cls: 'ok' },
    'réservé': { label: 'Réservé', cls: 'res' },
    'vendu': { label: 'Vendu', cls: 'sold' }
  };

  function getJSON(url) {
    return fetch(url, { cache: 'no-cache', credentials: 'same-origin' }).then(function (r) {
      if (!r.ok) throw new Error(url + ' ' + r.status); return r.json();
    });
  }

  /* Live data = fichiers JSON + modifications de l'agent (server.py). */
  var Data = {
    live: function () {
      return Promise.resolve({ lots: {}, chantier: null, photos: {} });
    },
    lots: function () {
      return Promise.all([getJSON('data/lots.json'), Data.live()]).then(function (res) {
        var base = res[0], live = res[1];
        base.lots.forEach(function (l) {
          var o = live.lots && live.lots[l.id];
          if (o) { l.status = o.status; l.price = o.price; }
        });
        return base;
      });
    },
    chantier: function () {
      return Promise.all([getJSON('data/chantier.json'), Data.live()]).then(function (res) {
        var c = res[1].chantier || res[0];
        c.photosFound = res[1].photos || {};
        c.edited = !!res[1].chantier;
        return c;
      });
    }
  };

  /* Favoris : personnels, gardés dans ce navigateur. */
  var FAV = 'mes.favoris.v1';
  var Fav = {
    list: function () { try { return JSON.parse(localStorage.getItem(FAV)) || []; } catch (e) { return []; } },
    has: function (id) { return Fav.list().indexOf(id) >= 0; },
    toggle: function (id) {
      var l = Fav.list(), i = l.indexOf(id);
      if (i >= 0) l.splice(i, 1); else l.push(id);
      localStorage.setItem(FAV, JSON.stringify(l)); return i < 0;
    }
  };

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* Menu mobile des pages secondaires (header .nav.solid) */
  function initNav() {
    var burger = document.getElementById('burger'), menu = document.getElementById('menu');
    if (!burger || !menu) return;
    var path = document.getElementById('burgerPath');
    function close() { if (menu.hidden) return; menu.hidden = true; burger.setAttribute('aria-expanded', 'false'); burger.setAttribute('aria-label', 'Ouvrir le menu'); path.setAttribute('d', 'M4 7h16M4 12h16M4 17h16'); }
    function open() { menu.hidden = false; burger.setAttribute('aria-expanded', 'true'); burger.setAttribute('aria-label', 'Fermer le menu'); path.setAttribute('d', 'M6 6l12 12M18 6L6 18'); menu.querySelector('a').focus(); }
    burger.addEventListener('click', function () { if (menu.hidden) open(); else { close(); burger.focus(); } });
    addEventListener('keydown', function (e) { if (e.key === 'Escape' && !menu.hidden) { close(); burger.focus(); } });
    addEventListener('resize', function () { if (innerWidth > 900) close(); });
    menu.addEventListener('click', function (e) { if (e.target.closest('a')) close(); });
  }

  global.MESApp = { fmt: fmt, STATUS: STATUS, Data: Data, Fav: Fav, esc: esc, initNav: initNav };
  if (document.readyState !== 'loading') initNav(); else document.addEventListener('DOMContentLoaded', initNav);
})(window);
