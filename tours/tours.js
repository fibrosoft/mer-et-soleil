/* Configuration des visites 360°.
   yaw  : angle horizontal en degrés (0 = centre de l'image, -180 = bord gauche, +180 = bord droit)
   pitch: angle vertical (0 = horizon, négatif = vers le sol)
   Pour trouver un angle : yaw = (x / largeur - 0.5) * 360 ; pitch = (0.5 - y / hauteur) * 180
   Astuce : ouvrez visite.html?code=VOTRE-CODE&debug=1 puis cliquez dans l'image, l'angle s'affiche dans la console. */
window.MES_TOURS = {
  F4: {
    label: 'Appartement F4',
    first: 'salon',
    /* Mini-plan schématique (sans échelle), affiché dans la visite.
       pieces : x, y, largeur, hauteur ; oeil : place du visiteur (centre de la pièce si absent).
       ref : pièce dont le haut du plan correspond à yaw 0. Pour les autres pièces, le cône est orienté pour que
       leur flèche vers cette pièce la montre aussi sur le plan (réglage manuel possible : rot, en degrés). */
    plan: {
      vue: [0, 0, 112, 98], ref: 'salon',
      pieces: {
        salon:    { nom: 'Salon',         r: [22, 18, 48, 46], oeil: [40, 41] },
        cuisine:  { nom: 'Cuisine',       r: [70, 6, 38, 22] },
        chambre1: { nom: 'Ch. parentale', r: [70, 28, 38, 20] },
        sdb:      { nom: 'Bains',         r: [70, 48, 38, 18] },
        chambre2: { nom: 'Chambre 2',     r: [34, 64, 36, 28] },
        balcon:   { nom: 'Loggia',        r: [4, 10, 18, 54] }
      }
    },
    scenes: {
      salon: {
        title: 'Salon', file: 'tours/f4/salon-soir.jpg', yaw: 0,
        hotspots: [
          { to: 'cuisine',  yaw: 50,  pitch: -4, targetYaw: 2 },
          { to: 'chambre1', yaw: 98,  pitch: -3, targetYaw: 34 },
          { to: 'sdb',      yaw: 110, pitch: -15, targetYaw: 94 },
          { to: 'chambre2', yaw: 152, pitch: -5, targetYaw: 11 },
          { to: 'balcon',   yaw: -59, pitch: -6, targetYaw: 45 }
        ]
      },
      cuisine: {
        title: 'Cuisine', file: 'tours/f4/cuisine-soir.jpg', yaw: 2,
        hotspots: [{ to: 'salon', yaw: -148, pitch: -6, targetYaw: -130 }]
      },
      chambre1: {
        title: 'Chambre parentale', file: 'tours/f4/chambre1-soir.jpg', yaw: 34,
        hotspots: [{ to: 'salon', yaw: 172, pitch: -6, targetYaw: -60 }]
      },
      chambre2: {
        title: 'Chambre 2', file: 'tours/f4/chambre2-soir.jpg', yaw: 11,
        hotspots: [{ to: 'salon', yaw: 172, pitch: -6, targetYaw: -30 }]
      },
      sdb: {
        title: 'Salle de bains', file: 'tours/f4/sdb-soir.jpg', yaw: 94,
        hotspots: [{ to: 'salon', yaw: 0, pitch: -6, targetYaw: -60 }]
      },
      balcon: {
        title: 'Loggia', file: 'tours/f4/balcon-soir.jpg', yaw: 45, pitch: -8,
        hotspots: [{ to: 'salon', yaw: -108, pitch: -10, targetYaw: 126 }]
      }
    }
  },
  /* F3 — logement C-14-02 (même plan pour les F3 en position 2).
     minPitch -55 : le bas des panoramas (zone du trépied, floutée) n'est jamais visible. */
  F3: {
    label: 'Appartement F3 — C-14-02',
    first: 'sejour',
    minPitch: -55,
    scenes: {
      sejour: {
        title: 'Séjour & cuisine', file: 'tours/f3/sejour-soir.jpg', yaw: 0,
        hotspots: [
          { to: 'balcon', yaw: -128, pitch: -6, targetYaw: -25 },
          { to: 'entree', yaw: 153,  pitch: -6, targetYaw: 0 }
        ]
      },
      entree: {
        title: 'Entrée', file: 'tours/f3/entree-soir.jpg', yaw: 0,
        hotspots: [
          { to: 'sejour',   yaw: -100, pitch: -5,  targetYaw: 0 },
          { to: 'chambre1', yaw: 2,    pitch: 3,   targetYaw: 0 },
          { to: 'chambre2', yaw: 18,   pitch: -10, targetYaw: 0 },
          { to: 'sdb',      yaw: -8,   pitch: -10, targetYaw: 0 }
        ]
      },
      chambre1: {
        title: 'Chambre parentale', file: 'tours/f3/chambre1-soir.jpg', yaw: 0,
        hotspots: [
          { to: 'entree', yaw: 93,  pitch: -3, targetYaw: -140 },
          { to: 'balcon', yaw: -96, pitch: -5, targetYaw: -25 }
        ]
      },
      chambre2: {
        title: 'Chambre 2', file: 'tours/f3/chambre2-soir.jpg', yaw: 0,
        hotspots: [{ to: 'entree', yaw: 94, pitch: -3, targetYaw: -140 }]
      },
      sdb: {
        title: 'Salle de bain', file: 'tours/f3/sdb-soir.jpg', yaw: 0,
        hotspots: [{ to: 'entree', yaw: 178, pitch: -4, targetYaw: -140 }]
      },
      balcon: {
        title: 'Balcon', file: 'tours/f3/balcon-soir.jpg', yaw: -25, pitch: -12,
        hotspots: [{ to: 'sejour', yaw: 146, pitch: -8, targetYaw: 20 }]
      }
    }
  },
  F1: {
    label: 'Studio F1',
    first: 'studio',
    scenes: {
      studio: { title: 'Studio', file: 'tours/f1/studio-soir.jpg', yaw: 20, hotspots: [] }
    }
  }
};
