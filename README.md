# SpacialEarth

Jeu 3D en français, jouable dans le navigateur sur ordinateur et téléphone. Tu pilotes un satellite autour d'une Terre réaliste : repère un danger, choisis le bon capteur, observe-le, puis passe au-dessus d'une station au sol pour envoyer l'alerte à temps.

## Jouer

**▶ Jouer en ligne : https://ethanboilot-coder.github.io/SpacialEarth/**

### Installer le jeu (raccourci)

- **Ordinateur (Chrome, Edge)** : ouvre le lien ci-dessus, puis clique sur « Installer le jeu » dans le jeu, ou sur l'icône d'installation dans la barre d'adresse.
- **Android** : même bouton, ou menu ⋮ du navigateur → « Installer l'application » ou « Ajouter à l'écran d'accueil ».
- **iPhone / iPad** : dans Safari, bouton Partager → « Sur l'écran d'accueil ».

Une fois installé, le jeu s'ouvre comme une application et fonctionne hors ligne.

### Sauvegarde

La partie est enregistrée automatiquement dans le navigateur de l'appareil.

## Le jeu

- **Onze missions** : feux au Canada, banquise arctique, forêts tropicales, lacs qui s'assèchent, fuites de méthane, volcans, montée de la mer, récifs coralliens, couche d'ozone, nettoyage de l'orbite, puis des événements suivis par la NASA fin 2026.
- **Quatre capteurs** : optique, thermique, micro-ondes et gaz. Chaque danger demande le bon, comme pour les vrais satellites.
- **Salle d'analyse** : de vraies images de la NASA à comparer, une estimation à faire, l'usage concret des données et les savoir-faire en jeu (science, technique, numérique, création).
- **Garage** : une station spatiale où ton satellite vient s'arrimer. Tu y montes 23 pièces, chacune avec un effet et un défaut, dans cinq emplacements qui s'ouvrent après 1, 2, 4, 6 et 8 missions réussies. La station grandit avec eux, et tu peux t'y ravitailler en pleine mission.
- **Prévisions** : avant de décoller, la lumière, les nuages, les distances et les débris, calculés à partir des données de la mission. Chaque pièce bien choisie rapporte 10 % de crédits en plus, jusqu'à 30 %.
- **Constellation** : jusqu'à trois satellites autonomes, chacun avec son capteur.
- **Album** : 25 vraies images satellite à débloquer en observant les lieux.
- **Atelier d'image** : cinq bandes réelles du capteur MODIS à combiner, avec quatre défis et des images à garder.
- **Carnet** : les analyses déjà ouvertes et les vrais satellites derrière chaque capteur.
- **Mission du jour** : une sélection d'événements réels qui change chaque jour, avec une panne ou une contrainte à gérer.
- **Année 2026** : 106 événements réels dans l'ordre, dont 58 cyclones qui suivent leur vraie trajectoire.
- **Défis, images nettes, appels de la Charte internationale, relais laser et grades** pour varier les parties.
- **Réalisme** : nuages tirés des images satellite de la date de chaque mission, hauteur réelle du Soleil, temps de l'orbite et de la rotation de la Terre à la même échelle, vrais débris du satellite Cosmos 2251.
- **Améliorations** : 8 améliorations de 8 niveaux chacune.
- **Stratégie** : la batterie se recharge au soleil, la mémoire est limitée et il faut éviter les débris spatiaux.
- Tutoriel au premier lancement et sauvegarde automatique dans le navigateur.

## Commandes

| Action | Ordinateur | Téléphone |
|---|---|---|
| Tourner | Flèches | Glisser le doigt |
| Choisir le capteur | Touches 1 à 4 | Boutons en bas |
| Observer | Espace | Bouton « Observer » |
| Accélérer | Maj | Bouton « Accélérer » |
| Relais laser | R | Bouton « Relais » |

## Lancer le jeu chez soi

Il n'y a rien à installer. Lance un petit serveur dans ce dossier, puis ouvre http://localhost:8000. Sans connexion Internet, le jeu fonctionne avec une police de remplacement.

```sh
python3 -m http.server 8000
```

## Fichiers

| Fichier | Rôle |
|---|---|
| `index.html` | Page et styles |
| `donnees.js` | Missions, chiffres réels, stations, améliorations et pièces |
| `archives.js` | Événements de 2026 (NASA EONET) et débris (CelesTrak) |
| `nuages/` | Nuages réels, extraits des images VIIRS et MODIS |
| `jeu.js` | Affichage 3D, règles et sauvegarde |
| `three.min.js` | Bibliothèque 3D Three.js r160 (licence MIT) |
| `images/` | Images satellite de la salle d'analyse |
| `album/`, `labo/` | Photos de l'album et bandes de l'atelier d'image (NASA GIBS) |
| `terre-*.jpg` | Terre de jour, de nuit, et masque (mers, relief, nuages) |

## Données

Les lieux et les chiffres présentés dans les missions viennent des sources indiquées dans le jeu : NASA Earth Observatory et EONET, NSIDC (Sea Ice Index), INPE (PRODES), Carbon Mapper et UCLA, NOAA Coral Reef Watch et GCRMN, ESA et NASA JPL. Les images de la salle d'analyse viennent des Global Imagery Browse Services (GIBS) de la NASA ; le contraste des images de forêt a été renforcé. Les images de la Terre proviennent de la NASA. Les événements de 2026 viennent de NASA EONET et les débris de CelesTrak. Dans l'Année 2026 et la Mission du jour, les nuages sont ceux du 5 décembre 2026. La vitesse à laquelle les dangers grandissent, la reprise des feux, la maniabilité du satellite, la station-garage et la force des pièces sont inventées pour le jeu. Les chiffres sur les volcans viennent du Smithsonian Global Volcanism Program, ceux sur l'ozone de NASA Ozone Watch (1995 n'a pas été mesurée : la courbe prend une valeur intermédiaire) et ceux sur les débris de l'ESA. Les épaves ont leur vraie inclinaison (CelesTrak), mais leur position de départ est choisie par le jeu.

## Publier une nouvelle version

Augmente ensemble le numéro dans `version.json`, `VERSION` dans `raccourci.js`, `CACHE` dans `sw.js` et tous les `?v=` de `index.html`. Les joueurs reçoivent alors la nouvelle version sans rien faire. Garde `raccourci.js`, `sw.js`, `manifest.webmanifest` et `icons/` : ils servent au raccourci et au mode hors ligne.
