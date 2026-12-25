/* Mer et Soleil — contact de l'agence (version statique, sans serveur). */
(function (global) {
  'use strict';

  // Numéro WhatsApp de l'agence (format international, chiffres uniquement)
  var WHATSAPP_AGENCE = '213553875398';
  var TEL_AGENCE = '+213 553 87 53 98';

  var BIENS = {
    F4: { id: 'F4', label: 'Appartement F4', tour: 'f4' },
    F3: { id: 'F3', label: 'Appartement F3', tour: 'f3' },
    F1: { id: 'F1', label: 'Studio F1', tour: 'f1' }
  };
  // Version statique : chaque formulaire ouvre WhatsApp avec le message prêt à envoyer.
  function viaWhatsApp(lines) {
    global.open(api.agencyWa(lines.filter(Boolean).join('\n')), '_blank', 'noopener');
    return Promise.resolve({ ok: true });
  }

  var api = {
    BIENS: BIENS,
    VALID_DAYS: 7,
    WHATSAPP_AGENCE: WHATSAPP_AGENCE,
    TEL_AGENCE: TEL_AGENCE,
    agencyWa: function (text) { return 'https://wa.me/' + WHATSAPP_AGENCE + (text ? '?text=' + encodeURIComponent(text) : ''); },

    subscribe: function (d) {
      return viaWhatsApp(['Bonjour, je souhaite recevoir les nouvelles du chantier Mer et Soleil.', 'Nom : ' + d.nom,
        (d.canal === 'email' ? 'Email : ' : 'WhatsApp : ') + d.contact]);
    },
    contact: function (d) {
      return viaWhatsApp(['Bonjour, je souhaite visiter la résidence Mer et Soleil.', 'Nom : ' + d.nom, 'Téléphone : ' + d.tel,
        'Appartement : ' + d.sujet, d.ref && 'Logement : ' + d.ref, d.date && 'Date souhaitée : ' + d.date]);
    },

    /* helpers */
    waNumber: function (tel) {
      var d = String(tel || '').replace(/[^\d+]/g, '');
      if (d.indexOf('+') === 0) return d.slice(1);
      if (d.indexOf('00') === 0) return d.slice(2);
      if (d.indexOf('0') === 0) return '213' + d.slice(1);
      return d;
    },
    waLink: function (tel, text) { return 'https://wa.me/' + api.waNumber(tel) + '?text=' + encodeURIComponent(text); },
    fmtDate: function (ts, withTime) {
      var o = { day: '2-digit', month: '2-digit', year: 'numeric' };
      if (withTime) { o.hour = '2-digit'; o.minute = '2-digit'; }
      return new Date(ts).toLocaleString('fr-FR', o);
    }
  };

  global.MES = api;
})(window);
