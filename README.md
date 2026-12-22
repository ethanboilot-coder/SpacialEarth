# SpacialEarth

Jeu 3D en français, jouable dans le navigateur sur ordinateur et téléphone. Tu pilotes un satellite autour d'une Terre réaliste : repère un danger, observe-le, puis passe au-dessus d'une station au sol pour envoyer l'alerte à temps.

**▶ Jouer en ligne : https://ethanboilot-coder.github.io/SpacialEarth/**

## Le jeu

- **Six missions** : feux au Canada, banquise arctique, forêts tropicales, fuites de méthane, récifs coralliens, puis des événements suivis par la NASA fin 2026.
- **Mode sans fin**, avec un record à battre.
- **Atelier** : 7 améliorations de 8 niveaux chacune.
- **Stratégie** : la batterie se recharge au soleil, la mémoire est limitée et il faut éviter les débris spatiaux.
- Tutoriel au premier lancement et sauvegarde automatique dans le navigateur.

## Commandes

| Action | Ordinateur | Téléphone |
|---|---|---|
| Tourner | Flèches | Glisser le doigt |
| Observer | Espace | Bouton « Observer » |
| Accélérer | Maj | Bouton « Accélérer » |

## Lancer le jeu chez soi

Il n'y a rien à installer. Lance un petit serveur dans ce dossier, puis ouvre http://localhost:8000. Il faut une connexion Internet pour charger Three.js et les polices.

```sh
python3 -m http.server 8000
```

## Fichiers

| Fichier | Rôle |
|---|---|
| `index.html` | Page et styles |
| `donnees.js` | Missions, chiffres réels, stations et améliorations |
| `jeu.js` | Affichage 3D, règles et sauvegarde |
| `terre-*.jpg` | Terre de jour, de nuit, et masque (mers, relief, nuages) |

## Données

Les lieux et les chiffres présentés dans les missions viennent des sources indiquées dans le jeu : NASA Earth Observatory et EONET, NSIDC (Sea Ice Index), INPE (PRODES), Carbon Mapper et UCLA, NOAA Coral Reef Watch et GCRMN. Les images de la Terre proviennent de la NASA. La vitesse à laquelle les dangers grandissent et les nuages sont inventés pour le jeu.

À vérifier avant de le citer : le chiffre de 37 % de récifs touchés en 2010.

## Publier une nouvelle version

Augmente le numéro `?v=` de `donnees.js` et `jeu.js` à la fin de `index.html`, pour que les navigateurs ne gardent pas les anciens fichiers.
