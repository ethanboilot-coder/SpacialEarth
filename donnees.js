// Données réelles et contenu des missions. Coordonnées : [latitude, longitude].
const GLACE = [6.935,7.544,6.919,7.171,7.228,6.426,6.492,7.167,6.963,7.126,6.907,6.036,6.302,7.209,6.185,6.961,6.027,7.191,6.627,6.352,5.757,5.978,6.603,5.638,6.007,5.794,5.319,5.774,4.154,4.586,5.120,4.615,4.344,3.387,5.055,5.028,4.433,4.165,4.665,4.656,4.192,3.818,4.772,4.704,4.257,4.252,4.602,4.598]; // 1979-2026
const FORET = [21050,17770,13730,11030,13786,14896,14896,29059,18161,13227,17383,17259,18226,18165,21650,25396,27772,19014,14286,11651,12911,7464,7000,6418,4571,5891,5012,6207,7893,6947,7536,10129,10851,13038,11594,9064,6518,5731,3335]; // 1988-2026

const OZONE = [.1,1.4,.6,4.8,7.9,10.1,14.2,11.3,19.3,10,18.7,19.2,18.8,22.3,24.2,23.6,23.2,22.8,22.1,25.9,23.3,24.8,25,12,25.8,19.5,24.4,26.6,22,25.2,22,19.4,24.7,17.8,21,20.9,25.6,20.7,17.4,22.9,9.3,23.5,23.3,23.2,23.1,19.6,18.7]; // 1979-2025, 1995 sans mesure : valeur intermédiaire

const TYPES = {
  feu:     { nom: 'Feu de forêt', action: 'Pompiers prévenus' },
  glace:   { nom: 'Fonte des glaces', action: 'Suivi de la banquise à jour' },
  foret:   { nom: 'Déforestation', action: 'Contrôle envoyé sur place' },
  methane: { nom: 'Fuite de méthane', action: 'Exploitant alerté' },
  corail:  { nom: 'Corail en stress', action: 'Récif placé sous surveillance' },
  tempete: { nom: 'Cyclone', action: 'Population avertie' },
  volcan:  { nom: 'Éruption volcanique', action: 'Avions et habitants prévenus' },
  inondation: { nom: 'Inondation', action: 'Carte des zones inondées envoyée' },
  ozone:   { nom: 'Mesure d’ozone', action: 'Carte de l’ozone à jour' },
  epave:   { nom: 'Épave en orbite', action: 'Épave désorbitée' },
  eau:     { nom: 'Lac qui s’assèche', action: 'Niveau d’eau transmis' },
  mer:     { nom: 'Côte menacée par la mer', action: 'Carte des zones à risque à jour' },
};

const STATIONS = [
  ['Svalbard', 78.2, 15.4], ['Kiruna', 67.9, 21], ['Matera', 40.6, 16.7], ['Maspalomas', 27.8, -15.6],
  ['Inuvik', 68.3, -133.5], ['Wallops', 37.9, -75.5], ['Punta Arenas', -52.9, -70.9], ['Cuiabá', -15.6, -56.1],
  ['Alice Springs', -23.8, 133.9], ['Troll', -72, 2.5], ['Hartebeesthoek', -25.9, 27.7], ['Shadnagar', 17, 78.2],
  ['Hawaï', 19, -155.7], ['Singapour', 1.3, 103.8],
];

const MISSIONS = [
  {
    id: 'feux', titre: 'Le Canada brûle', lieu: 'Canada, 2023', type: 'feu', rythme: .42, max: 2, debris: 0,
    brief: "En 2023, le Canada a vécu la pire saison de feux de son histoire. Repère les foyers depuis l'orbite, puis transmets tes images à une station au sol.",
    graphe: { genre: 'barres', titre: 'Surface brûlée au Canada, en millions d’hectares', v: [['Année moyenne', 2.5], ['2023', 18.4]] },
    reel: "Environ 18,4 millions d'hectares ont brûlé en 2023, contre 2,5 lors d'une année moyenne. Beaucoup de ces feux, allumés par la foudre, ont brûlé des mois dans des régions isolées.",
    source: 'NASA Earth Observatory',
    sites: [['La Grande 3, Québec', 53.7, -75.5], ['Donnie Creek', 57.6, -121.5], ['Behchokǫ̀', 62.6, -115.8], ['Barrington Lake', 43.6, -65.5], ['Kelowna', 49.9, -119.6]],
  },
  {
    id: 'glace', titre: 'La banquise recule', lieu: 'Océan Arctique, 1979 à 2026', type: 'glace', rythme: .5, max: 3, debris: 1,
    brief: "Chaque septembre, la banquise arctique atteint son minimum. Les satellites la mesurent depuis 1979. Survole les mers du Nord et rapporte des relevés avant que la glace ne cède.",
    graphe: { genre: 'courbe', titre: 'Minimum annuel de la banquise arctique, en millions de km²', debut: 1979, v: GLACE, reperes: [2012, 2026], u: 1 },
    reel: "Le minimum est passé de 6,9 millions de km² en 1979 à 4,6 en 2026. Le record bas date de 2012, avec 3,4. Les vingt minimums les plus faibles sont tous postérieurs à 2006.",
    source: 'NSIDC, Sea Ice Index v4',
    sites: [['Mer de Beaufort', 73, -140], ['Mer de Barents', 76, 40], ['Mer de Laptev', 76, 125], ['Détroit de Fram', 79, 0], ['Mer des Tchouktches', 71, -170], ['Ilulissat, Groenland', 69.2, -50], ['Mer de Kara', 75, 70]],
  },
  {
    id: 'foret', titre: 'Sauver la canopée', lieu: 'Forêts tropicales, 1988 à 2026', type: 'foret', rythme: .56, max: 3, debris: 1,
    brief: "Le Brésil suit la déforestation de l'Amazonie par satellite depuis 1988. Repère les coupes, transmets les preuves, et surveille aussi un feu dans le Pantanal.",
    graphe: { genre: 'courbe', titre: 'Déforestation annuelle en Amazonie brésilienne, en km²', debut: 1988, v: FORET, reperes: [1995, 2026], u: 0 },
    reel: "Le pic date de 1995, avec 29 059 km² rasés en un an. L'estimation 2026 est de 3 335 km², la plus basse depuis 1988. Ce chiffre est encore provisoire.",
    source: 'INPE, programme PRODES',
    sites: [['São Félix do Xingu', -6.6, -52], ['Porto Velho', -8.8, -63.9], ['Mbandaka, Congo', 0, 18.3], ['Novo Progresso', -7, -55.4], ['Kalimantan, Bornéo', -1.7, 113], ['Feijó, Acre', -8.2, -70.4], ['Pantanal', -17.7, -57.4, 'feu'], ['Apuí', -7.2, -59.9]],
  },
  {
    id: 'eau', titre: 'Les lacs disparaissent', lieu: 'Mer d’Aral et grands lacs, 1960 à 2020', type: 'eau', rythme: .58, max: 3, debris: 1,
    brief: "Irrigation, sécheresse, chaleur : de grands lacs reculent. Depuis l'orbite, on mesure leur surface sans envoyer personne sur place. Survole-les avant qu'il ne soit trop tard.",
    graphe: { genre: 'barres', titre: 'Surface de la mer d’Aral, en km²', v: [['1960', 68000], ['2000', 26281], ['2020', 9285]] },
    reel: "La mer d'Aral était le quatrième lac du monde. Les fleuves qui l'alimentaient ont été détournés pour l'irrigation, et son lit est devenu un désert. Au nord, un barrage a permis de sauver une petite partie du lac.",
    source: 'ESA et International Journal of Digital Earth',
    sites: [['Mer d’Aral', 45, 60], ['Lac d’Ourmia, Iran', 37.7, 45.4], ['Lac Tchad', 13.2, 14.2], ['Grand Lac Salé, Utah', 41.1, -112.5], ['Lac Mead, Nevada', 36.1, -114.4], ['Mer Morte', 31.4, 35.5], ['Lac Poopó, Bolivie', -18.8, -67]],
  },
  {
    id: 'methane', titre: 'Le gaz invisible', lieu: 'Sites pétroliers et gaziers, 2025', type: 'methane', rythme: .62, max: 3, debris: 2,
    brief: "Le méthane est invisible à l'œil nu, mais pas pour un capteur infrarouge. Trouve les fuites géantes et fais prévenir les exploitants.",
    graphe: { genre: 'barres', titre: 'Fuites de méthane détectées en 2025, en tonnes par heure', v: [['Esenguly, Turkménistan', 10.5], ['Stanton, Texas', 5.5], ['25e site mondial', 3.7]] },
    reel: "Sur un an, une fuite de 5 tonnes par heure réchauffe le climat autant qu'environ un million de SUV. Les plus fortes de 2025 ont été vues près d'Esenguly, au Turkménistan.",
    source: 'Carbon Mapper et UCLA, Stop Methane Project',
    sites: [['Esenguly, Turkménistan', 37.5, 53.9], ['Khouzistan, Iran', 31, 49.5], ['Stanton, Texas', 32.1, -101.8], ['Sindh, Pakistan', 26, 68.7], ['Monagas, Venezuela', 9.7, -63.5], ['Galkynysh', 37.3, 62.3], ['Bassin permien', 31.8, -103.5], ['Est du Venezuela', 9, -64.5]],
  },
  {
    id: 'volcans', titre: 'Les volcans s’éveillent', lieu: 'Volcans actifs, 2026', type: 'volcan', rythme: .6, max: 3, debris: 2,
    brief: "Les cendres d'un volcan peuvent arrêter les moteurs d'un avion. Repère la chaleur des éruptions et les gaz rejetés, puis préviens le trafic aérien. Les volcans sont très éloignés les uns des autres.",
    graphe: { genre: 'barres', titre: 'Volcans en éruption chaque année depuis 2000', v: [['Année la plus calme', 64], ['Moyenne', 78], ['Année la plus active', 89]] },
    reel: "De 40 à 50 volcans sont en éruption en ce moment même. En avril 2010, les cendres de l'Eyjafjallajökull, en Islande, ont fermé le ciel européen pendant six jours. Neuf centres surveillent aujourd'hui les cendres dans le monde entier.",
    source: 'Smithsonian Global Volcanism Program, USGS',
    sites: ['Etna, Italie', 'Piton de la Fournaise, La Réunion', 'Krakatau, Indonésie', 'Mayon, Philippines', 'Kikai, Japon', 'Bezymianny, Kamtchatka', 'Masaya, Nicaragua', 'Láscar, Chili'].map(n => ARCHIVE.find(e => e[0] === n)),
  },
  {
    id: 'mer', titre: 'La mer monte', lieu: 'Côtes du monde, depuis 1993', type: 'mer', rythme: .65, max: 3, debris: 2,
    brief: "Un altimètre envoie des ondes vers l'océan et chronomètre leur retour : on obtient la hauteur de la mer. Relève les côtes les plus exposées, et garde de la mémoire pour un cyclone.",
    graphe: { genre: 'barres', titre: 'Hausse du niveau moyen de la mer, en mm par an', v: [['Début des mesures, 1993', 2], ['2024', 5.9], ['2025, freinée par La Niña', .8], ['Rythme attendu à long terme', 4.4]] },
    reel: "La mer monte pour deux raisons : l'eau se dilate en se réchauffant, et la glace posée sur les terres fond. En 2025, La Niña a ralenti la hausse, car beaucoup de pluie est tombée sur l'Amazonie au lieu de rester dans l'océan.",
    source: 'NASA JPL, mesures de TOPEX/Poseidon à Sentinel-6',
    sites: [['Venise', 45.4, 12.3], ['Alexandrie', 31.2, 29.9], ['Delta du Gange', 22, 90], ['Cyclone Freddy, 2023', -17.9, 36.9, 'tempete'], ['Jakarta', -6.1, 106.8], ['Tuvalu', -8.5, 179.2], ['Miami', 25.8, -80.2], ['Saint-Louis, Sénégal', 16, -16.5]],
  },
  {
    id: 'corail', titre: 'Les récifs blanchissent', lieu: 'Océans tropicaux, 2023 à 2025', type: 'corail', rythme: .68, max: 4, debris: 2,
    brief: "Quand l'eau chauffe trop, le corail blanchit. Les satellites mesurent la température de surface et préviennent les équipes sur place. Les récifs sont dispersés : prépare ta route.",
    graphe: { genre: 'barres', titre: 'Part des récifs touchés à chaque épisode mondial, en %', v: [['1998', 21], ['2010', 37], ['2014 à 2017', 68.2], ['2023 à 2025', 84.4]] },
    reel: "De 2023 à 2025, environ 84 % des récifs du monde ont subi une chaleur suffisante pour les faire blanchir. C'est l'épisode le plus étendu jamais mesuré.",
    source: 'NOAA Coral Reef Watch, GCRMN',
    sites: [['Grande Barrière', -18.3, 147.5], ['Ningaloo', -22.6, 113.6], ['Maldives', 3.2, 73.2], ['Florida Keys', 24.7, -81], ['Belize', 17.2, -87.7], ['Hawaï', 21, -157], ['Fidji', -17.8, 178], ['Mayotte', -12.8, 45.2], ['Polynésie', -17.5, -149.8]],
  },
  {
    id: 'ozone', titre: 'Le bouclier se répare', lieu: 'Antarctique, 1979 à 2025', type: 'ozone', rythme: .75, max: 3, debris: 1,
    brief: "Voici une bonne nouvelle : la couche d'ozone guérit, parce que les pays ont interdit les gaz qui la détruisaient. Survole les bases polaires pour le vérifier. Là-bas, le Soleil est très bas.",
    graphe: { genre: 'courbe', titre: 'Taille moyenne du trou dans la couche d’ozone, en millions de km²', debut: 1979, v: OZONE, reperes: [2006, 2025], u: 1 },
    reel: "Le trou de 2025 est le cinquième plus petit depuis 1992. Le protocole de Montréal, signé en 1987, a fait baisser les gaz qui détruisent l'ozone. La taille du trou varie encore beaucoup d'une année à l'autre, selon la météo.",
    source: 'NASA Ozone Watch, NOAA',
    sites: [['Base Halley', -75.6, -26.6], ['Base Syowa', -69, 39.6], ['Base Vostok', -78.5, 106.9], ['Dumont-d’Urville', -66.7, 140], ['Base McMurdo', -77.8, 166.7], ['Station Palmer', -64.8, -64.1], ['Ushuaïa', -54.8, -68.3], ['Base Concordia', -75.1, 123.3], ['Base Neumayer', -70.7, -8.3], ['Pôle Sud', -88.5, 0]],
  },
  {
    id: 'nettoyage', titre: 'Grand nettoyage', lieu: 'Orbite basse, 2026', type: 'epave', rythme: .8, max: 3, debris: 3,
    brief: "Cette fois, la cible n'est pas sur Terre. De vieux satellites et des étages de fusée tournent sans contrôle. Approche-toi de chaque épave et maintiens Observer pour la capturer, avant qu'une collision ne la brise en mille morceaux.",
    graphe: { genre: 'barres', titre: 'Objets en orbite autour de la Terre', v: [['Satellites en service', 15900], ['Objets suivis un par un', 47270], ['Objets de plus de 10 cm, estimation', 68450]] },
    reel: "Les épaves de cette mission existent, avec leur vraie inclinaison d'orbite. Les étages de fusée Zenit pèsent environ 9 tonnes chacun et comptent parmi les plus dangereux. En 2009, une seule collision entre deux satellites a créé plus de 2 000 débris.",
    source: 'ESA, CelesTrak, NASA Orbital Debris Program',
    sites: [['Envisat', 30, 10, 'epave', 0, 8.2, 0, 98.4], ['Zenit 1992-076B', 5, 45, 'epave', 0, 9, 0, 71], ['Midori II', -20, 80, 'epave', 0, 3.7, 0, 98.8], ['Zenit 1985-097B', 35, 120, 'epave', 0, 9, 0, 71], ['Étage H-2A', 10, 170, 'epave', 0, 3, 0, 98.2], ['Zenit 2007-029B', -30, -140, 'epave', 0, 9, 0, 71], ['Midori', 20, -90, 'epave', 0, 3.5, 0, 98.8], ['Zenit 1990-046B', -10, -40, 'epave', 0, 9, 0, 71]],
  },
  {
    id: 'direct', titre: 'La Terre en direct', lieu: 'Monde entier, fin 2026', type: 'feu', rythme: .58, max: 4, debris: 3,
    brief: "Dernière mission : de vrais événements suivis par la NASA à l'automne 2026. Feux, cyclones, iceberg, tout arrive en même temps, et les cyclones suivent leur vraie trajectoire. À toi de choisir les priorités.",
    graphe: { genre: 'barres', titre: 'Événements de cette mission, issus du suivi EONET', v: [['Feux', 6], ['Cyclones', 3], ['Iceberg', 1]] },
    reel: "Chaque point de cette mission était ouvert dans la base EONET de la NASA début décembre 2026. Cette base est publique : n'importe qui peut la consulter ou s'en servir pour un jeu.",
    source: 'NASA EONET, relevé du 9 décembre 2026',
    sites: [ARCHIVE.find(e => e[0] === 'Cyclone Kaani'), ['Dugger, Alabama', 33.9, -85.6, 'feu'], ARCHIVE.find(e => e[0] === 'Cyclone Bertrand'), ['Foot Creek, Wyoming', 44.3, -106.9, 'feu'], ['Cyclone Xavier', -9.9, 175.6, 'tempete', [[175.6, -9.9], [174.8, -10.3], [174.1, -10.7], [171.5, -11.2], [170.5, -11.3], [169, -11]], 85], ['Cooley, Californie', 38.8, -123.2, 'feu'], ['Iceberg B22K', -69.8, 163.4, 'glace'], ['Wild River, New Hampshire', 44.3, -71, 'feu'], ['Red Hill, Mississippi', 31.1, -89.1, 'feu'], ['Bras, Montana', 47.3, -114.6, 'feu']],
  },
];

const AMELIOS = [
  { id: 'panneaux', nom: 'Panneaux solaires', d: 'Batterie plus grande, recharge plus rapide' },
  { id: 'capteur', nom: 'Capteur', d: 'Observation plus rapide' },
  { id: 'fauchee', nom: 'Champ de vision', d: 'Zone observée plus large' },
  { id: 'memoire', nom: 'Mémoire', d: 'Plus de relevés à bord' },
  { id: 'moteur', nom: 'Propulsion', d: 'Vitesse et maniabilité' },
  { id: 'antenne', nom: 'Antenne', d: 'Transmission à plus grande distance' },
  { id: 'relais', nom: 'Relais laser', d: 'Envoie un relevé sans station, comme le système européen EDRS' },
  { id: 'blindage', nom: 'Blindage', d: 'Absorbe des chocs de débris à chaque mission' },
];
const NIV_MAX = 8;
const prix = n => Math.round(50 * 1.5 ** n / 5) * 5;

// Les quatre familles de capteurs, avec de vrais satellites qui les utilisent
const CAPTEURS = [
  { id: 'optique', nom: 'Optique', coul: '#ffffff', voit: 'Photographie la lumière du Soleil réfléchie par le sol. Ne voit rien la nuit ni sous les nuages.', vrais: 'Sentinel-2, Landsat, MODIS' },
  { id: 'thermique', nom: 'Thermique', coul: '#ff9147', voit: 'Mesure la chaleur en infrarouge, de jour comme de nuit : feux, surface de la mer, sommet des nuages.', vrais: 'Sentinel-3, VIIRS' },
  { id: 'micro', nom: 'Micro-ondes', coul: '#7fe3ff', voit: 'Radar, altimètre et radiomètre. Les micro-ondes traversent les nuages et marchent la nuit.', vrais: 'Sentinel-1, Sentinel-6, AMSR2' },
  { id: 'gaz', nom: 'Gaz', coul: '#d0a5ff', voit: 'Un spectromètre repère les couleurs absorbées par chaque gaz, même invisibles à l’œil.', vrais: 'Sentinel-5P, EMIT, Tanager-1' },
];
// Capteurs qui conviennent, du meilleur au second choix, et pourquoi
const BON = {
  feu: [['thermique'], 'Un feu se repère à sa chaleur, même sous la fumée'],
  glace: [['micro'], 'L’Arctique est souvent couvert de nuages : il faut des ondes qui les traversent'],
  foret: [['optique', 'micro'], 'Une coupe se voit à la couleur du sol. La nuit, prends les micro-ondes'],
  eau: [['optique', 'micro'], 'L’eau se distingue de la terre à sa couleur. La nuit, prends les micro-ondes'],
  methane: [['gaz'], 'Le méthane est invisible : seul un spectromètre le détecte'],
  mer: [['micro'], 'La hauteur de la mer se mesure avec un altimètre à micro-ondes'],
  ozone: [['gaz'], 'L’ozone est un gaz : seul un spectromètre le mesure'],
  epave: [['optique', 'thermique', 'micro', 'gaz'], ''],
  volcan: [['thermique', 'gaz'], 'Une éruption se voit à la chaleur de la lave ou au gaz qu’elle rejette'],
  inondation: [['micro'], 'Une inondation arrive sous les nuages : le radar voit l’eau à travers'],
  corail: [['thermique'], 'Le corail souffre quand l’eau chauffe : mesure la température'],
  tempete: [['thermique', 'micro'], 'Un cyclone se suit à la température de ses nuages ou au radar'],
};

// Salle d'analyse : images réelles, estimation à partir des données, et compétences en jeu
const ANALYSE = {
  feux: {
    a: 'Ce que voit l’œil', b: 'Avec l’infrarouge', img: 'Québec, 22 juin 2023. À gauche, la fumée cache tout. À droite, les points rouges sont les feux détectés par leur chaleur. Satellites Terra et Suomi NPP.',
    q: 'Quelle surface a brûlé le plus grand feu du Québec en 2023, en milliers d’hectares ?', min: 0, max: 2000, pas: 25, v: 1225, ex: 'Il a brûlé environ 1 225 000 hectares près du réservoir La Grande 3.',
    usage: 'Les pompiers reçoivent des cartes de points chauds, utiles surtout dans les régions où personne n’habite.',
    c: ['Tout corps chaud émet de l’infrarouge. Plus il est chaud, plus il en émet.', 'Le capteur VIIRS repère des points chauds sur des carrés de 375 m de côté.', 'Un algorithme compare chaque pixel à ses voisins pour écarter les fausses alertes.', 'Une carte d’urgence doit se lire d’un coup d’œil : ici, un seul rouge suffit.'],
  },
  glace: {
    a: 'Ce que voit l’œil', b: 'Avec les micro-ondes', img: 'Arctique, 30 août 2012, l’année du record. À gauche, des nuages partout. À droite, le radiomètre AMSR2 voit à travers : on distingue enfin les côtes et l’océan. Les couleurs indiquent l’intensité des micro-ondes reçues.',
    q: 'Entre 1979 et 2012, quelle part de la banquise de fin d’été a disparu, en % ?', min: 0, max: 100, pas: 1, v: 51, ex: 'Le minimum est passé de 6,94 à 3,39 millions de km², soit 51 % de moins.',
    usage: 'Ces cartes guident les navires dans les glaces et alimentent les modèles du climat.',
    c: ['La glace et l’eau n’émettent pas les micro-ondes de la même façon.', 'Un radiomètre à micro-ondes fonctionne la nuit, même pendant l’hiver polaire.', 'Près de 50 ans de mesures ont été recalées entre satellites pour rester comparables.', 'Les couleurs sont choisies par des humains : le satellite, lui, n’envoie que des nombres.'],
  },
  foret: {
    a: 'Juillet 2003', b: 'Juillet 2024', img: 'Rondônia, au Brésil, vu par le satellite Terra. Les arêtes de poisson claires sont des coupes le long des routes. Le contraste a été renforcé, et des nuages restent visibles en 2003.',
    q: 'Entre le pic de 1995 et l’estimation de 2026, de combien la déforestation annuelle a-t-elle baissé, en % ?', min: 0, max: 100, pas: 1, v: 89, ex: 'Elle est passée de 29 059 à 3 335 km² par an, soit 89 % de moins.',
    usage: 'L’institut brésilien INPE envoie des alertes aux équipes de contrôle, qui peuvent aller sur place.',
    c: ['Une plante en bonne santé absorbe le rouge et réfléchit beaucoup le proche infrarouge.', 'Sentinel-2 observe 13 couleurs, dont plusieurs invisibles pour nous.', 'L’indice NDVI compare deux couleurs de chaque pixel pour mesurer la végétation.', 'Un avant et après raconte en une seconde ce qu’un tableau dit en une page.'],
  },
  eau: {
    a: '20 août 2000', b: '20 août 2024', img: 'La mer d’Aral, exactement 24 ans plus tard, vue par le même satellite, Terra. Le grand bassin oriental a disparu.',
    q: 'Entre 1960 et 2020, quelle part de sa surface la mer d’Aral a-t-elle perdue, en % ?', min: 0, max: 100, pas: 1, v: 86, ex: 'Elle est passée de 68 000 à environ 9 285 km², soit 86 % de moins.',
    usage: 'Suivre les lacs aide à partager l’eau entre agriculture, villes et nature.',
    c: ['L’eau absorbe l’infrarouge : elle paraît très sombre à côté du sol.', 'Garder le même instrument pendant des années permet une vraie comparaison.', 'Compter les pixels d’eau, puis multiplier par leur taille, donne la surface du lac.', 'Garder le même cadrage aux deux dates rend le changement évident.'],
  },
  methane: {
    a: '', b: '', img: 'La côte du Turkménistan le 12 août 2025, vue par Suomi NPP. Plusieurs des plus grosses fuites de l’année sont dans cette région, et pourtant on ne voit rien.',
    q: 'Une fuite de 5 tonnes par heure dure toute l’année. Combien de tonnes au total ?', min: 0, max: 100000, pas: 200, v: 43800, ex: '5 tonnes × 24 heures × 365 jours = 43 800 tonnes.',
    usage: 'L’ONU prévient les pays et les exploitants quand un satellite repère une grosse fuite.',
    c: ['Chaque gaz absorbe des couleurs précises, comme une empreinte.', 'Un satellite balaie large pour repérer une zone, un autre zoome sur l’installation.', 'Le débit de la fuite se calcule avec la forme du panache et la vitesse du vent.', 'Rendre visible l’invisible demande d’inventer une image : le violet du jeu est un choix.'],
  },
  mer: {
    a: '15 septembre 1993', b: '15 septembre 2018', img: 'Hauteur de la mer par rapport à la moyenne, de l’Afrique au Pacifique. Bleu et violet : plus bas. Jaune et rouge : plus haut. Une partie des écarts vient aussi des courants et de la météo du moment.',
    q: 'De combien la mer a-t-elle monté en moyenne depuis 1993, en cm ?', min: 0, max: 40, pas: 1, v: 10, ex: 'Environ 10 cm depuis 1993, et le rythme a plus que doublé.',
    usage: 'Les villes côtières s’en servent pour prévoir digues, routes et nouveaux quartiers.',
    c: ['L’eau chaude prend plus de place : environ un tiers de la hausse vient de là.', 'L’altimètre mesure le temps d’aller-retour d’une onde, et Sentinel-6 couvre 90 % des océans en 10 jours.', 'Faire la moyenne de millions de mesures efface les vagues et les marées.', 'L’échelle de couleurs change tout : trop forte, elle affole, trop douce, elle cache.'],
  },
  corail: {
    a: 'Ce que voit l’œil', b: 'Température de l’eau', img: 'Grande Barrière de corail, 20 février 2024. À droite, l’écart avec la température habituelle : plus c’est orange, plus l’eau est anormalement chaude.',
    q: 'Dans combien de pays et territoires le blanchissement de 2023 à 2025 a-t-il été observé ?', min: 0, max: 150, pas: 1, v: 83, ex: 'Il a été observé dans au moins 83 pays et territoires.',
    usage: 'Les gestionnaires de récifs reçoivent des alertes et peuvent limiter le tourisme ou la pêche.',
    c: ['Stressé par la chaleur, le corail expulse les algues qui le nourrissent et le colorent.', 'La température de surface se mesure chaque jour depuis l’orbite.', 'On additionne les semaines trop chaudes pour estimer le risque de blanchissement.', 'Les plongeurs complètent les images : la donnée spatiale ne remplace pas le terrain.'],
  },
  volcans: {
    a: 'Ce que voit l’œil', b: 'Avec l’infrarouge', img: 'Islande, 17 avril 2010. Le panache de l’Eyjafjallajökull part vers le sud. À droite, la glace devient bleue, et les cendres, brunes, se distinguent mieux des nuages. Satellite Terra.',
    q: 'Combien de vols ont été annulés à cause de cette éruption, en milliers ?', min: 0, max: 200, pas: 5, v: 100, ex: 'Plus de 100 000 vols ont été annulés en une semaine.',
    usage: 'Les compagnies aériennes reçoivent des cartes de cendres et détournent leurs avions.',
    c: ['La cendre volcanique est faite de minuscules éclats de verre et de roche.', 'L’infrarouge distingue la cendre des nuages d’eau, presque identiques à l’œil.', 'Un modèle de vent calcule où le panache sera dans quelques heures.', 'Une carte pour un pilote montre une seule chose : où ne pas aller.'],
  },
  ozone: {
    a: '2 octobre 2015', b: '2 octobre 2025', img: 'L’ozone au-dessus de l’Antarctique, mesuré par l’instrument OMPS. Bleu-vert : peu d’ozone. Orange : beaucoup. Le pôle est vide, car l’instrument a besoin du Soleil.',
    q: 'Entre 2006, l’année record, et 2025, de combien le trou a-t-il rétréci, en % ?', min: 0, max: 100, pas: 1, v: 30, ex: 'Il est passé de 26,6 à 18,7 millions de km² en moyenne, soit 30 % de moins.',
    usage: 'Ces mesures vérifient que l’accord entre les pays est respecté et qu’il fonctionne.',
    c: ['L’ozone arrête une grande partie des ultraviolets, dangereux pour la peau et les yeux.', 'L’instrument compare la lumière du Soleil avant et après sa traversée de l’air.', 'Depuis 1979, plusieurs satellites se sont relayés, et il a fallu raccorder leurs mesures.', 'Le mot « trou » est une image : la couche s’amincit, elle ne disparaît pas.'],
  },
  nettoyage: {
    a: 'Février 2009', b: 'Décembre 2026', img: 'Schéma calculé avec de vraies orbites. À gauche, celle de Cosmos 2251 avant la collision. À droite, celles de 22 de ses morceaux aujourd’hui : ils entourent toute la planète.',
    q: 'Combien de débris de 1 à 10 cm tournent autour de la Terre, en millions ?', min: 0, max: 5, pas: .1, v: 1.5, ex: 'Environ 1,5 million, d’après le modèle de l’ESA. La plupart sont trop petits pour être suivis.',
    usage: 'Les opérateurs reçoivent des alertes et déplacent leurs satellites pour éviter les chocs.',
    c: ['La Terre n’est pas parfaitement ronde, ce qui fait lentement tourner les orbites.', 'Des radars au sol suivent les objets de plus de 10 cm.', 'Des programmes comparent les trajectoires pour prévoir les rapprochements.', 'Dessiner les orbites rend visible un problème que personne ne voit à l’œil nu.'],
  },
  direct: {
    a: '', b: '', img: 'Le cyclone Bertrand dans l’océan Indien, le 5 décembre 2026, vu par NOAA-20. C’est l’un des événements de la mission que tu viens de jouer.',
    q: 'Un satellite comme Sentinel-2 vole à 786 km d’altitude. Combien de tours de la Terre fait-il par jour ?', min: 1, max: 30, pas: 1, v: 14, ex: 'Il fait un tour en 100 minutes environ, donc un peu plus de 14 tours par jour.',
    usage: 'Suivre un cyclone plusieurs jours à l’avance laisse le temps d’évacuer.',
    c: ['Un cyclone tire son énergie de l’eau chaude de l’océan.', 'Il faut plusieurs satellites, car un seul ne voit pas tout en même temps.', 'La NASA publie ces événements dans une base ouverte, lisible par n’importe quel programme.', 'Transformer une base de données en jeu, c’est aussi une façon de la faire connaître.'],
  },
};

// Album : vraies images satellite, débloquées en observant le lieu. [fichier, titre, légende, source]
const LS = 'Landsat 7, vers 2000', VI = 'VIIRS, NOAA-20';
const ALBUM = {
  'La Grande 3, Québec': ['images/feux-a.jpg', 'Québec sous la fumée', 'Le 22 juin 2023, la fumée couvre une grande partie de la province.', 'MODIS, Terra'],
  'Kelowna': ['album/kelowna.jpg', 'Kelowna et le lac Okanagan', 'La ville touche la forêt. Les taches claires en bandes sont des coupes de bois.', LS],
  'Ilulissat, Groenland': ['album/ilulissat.jpg', 'Le fjord glacé d’Ilulissat', 'Le glacier se jette dans la mer et libère des icebergs. Il recule depuis cette image.', LS],
  'Porto Velho': ['album/porto-velho.jpg', 'Porto Velho au bord du Madeira', 'Autour de la ville, la forêt est découpée en parcelles.', LS],
  'Mer d’Aral': ['images/eau-b.jpg', 'Ce qui reste de la mer d’Aral', 'Le 20 août 2024. Le sol clair au centre était le fond du lac.', 'MODIS, Terra'],
  'Lac Mead, Nevada': ['album/mead.jpg', 'Le lac Mead', 'Un immense réservoir en plein désert, retenu par le barrage Hoover, en bas à gauche.', LS],
  'Lac Tchad': ['album/tchad.jpg', 'Le lac Tchad', 'L’eau libre est au centre. Au nord-est, d’anciennes dunes forment des îles.', LS],
  'Mer Morte': ['album/mer-morte.jpg', 'Le sud de la mer Morte', 'Les bassins turquoise servent à récolter le sel et la potasse.', LS],
  'Grand Lac Salé, Utah': ['album/grand-lac-sale.jpg', 'Le Grand Lac Salé', 'La ligne droite est une voie ferrée. Elle sépare deux eaux de salinité différente.', LS],
  'Esenguly, Turkménistan': ['images/methane-a.jpg', 'La côte d’Esenguly', 'Le méthane s’échappe quelque part dans cette image, mais il est invisible.', 'VIIRS, Suomi NPP'],
  'Stanton, Texas': ['album/stanton.jpg', 'Le bassin permien', 'Entre les champs, chaque petit point clair peut être un puits de pétrole.', LS],
  'Venise': ['album/venise.jpg', 'La lagune de Venise', 'Trois passages relient la lagune à la mer. Des barrages mobiles les ferment depuis 2020.', LS],
  'Alexandrie': ['album/alexandrie.jpg', 'Alexandrie', 'La ville est coincée entre la mer et des terres très basses.', LS],
  'Delta du Gange': ['album/gange.jpg', 'Les Sundarbans', 'La plus grande mangrove du monde protège la côte des tempêtes.', LS],
  'Miami': ['album/miami.jpg', 'Miami', 'À droite, Miami Beach est une fine bande de sable à peine au-dessus de l’eau.', LS],
  'Saint-Louis, Sénégal': ['album/saint-louis.jpg', 'Saint-Louis du Sénégal', 'Une langue de sable étroite sépare le fleuve Sénégal de l’océan.', LS],
  'Cyclone Freddy, 2023': ['album/freddy.jpg', 'Le cyclone Freddy', 'Le 11 mars 2023, son œil arrive sur le Mozambique.', 'VIIRS, Suomi NPP'],
  'Grande Barrière': ['images/corail-a.jpg', 'La Grande Barrière de corail', 'Le 20 février 2024, en plein épisode de blanchissement.', 'VIIRS, Suomi NPP'],
  'Florida Keys': ['album/keys.jpg', 'Les Florida Keys', 'Le récif longe les îles, au sud, juste avant l’eau profonde.', LS],
  'Cyclone Bertrand': ['images/direct-a.jpg', 'Le cyclone Bertrand', 'Dans l’océan Indien, le 5 décembre 2026.', VI],
  'Etna, Italie': ['album/etna.jpg', 'L’Etna', 'Les coulées sombres partent du sommet. En bas, la ville de Catane.', LS],
  'Piton de la Fournaise, La Réunion': ['album/fournaise.jpg', 'Le Piton de la Fournaise', 'Le volcan est au sud-est de l’île, ici en partie sous les nuages.', LS],
  'Super typhon Champi': ['album/champi.jpg', 'Le super typhon Champi', 'Le 19 octobre 2026, avec un œil parfaitement net.', VI],
  'Ouragan Polo': ['album/polo.jpg', 'L’ouragan Polo', 'Au large du Mexique, le 25 septembre 2026.', VI],
  'Super typhon Sinlaku': ['album/sinlaku.jpg', 'Le super typhon Sinlaku', 'Dans le Pacifique, le 13 avril 2026.', VI],
};

// Atelier d'image : cinq bandes réelles du capteur MODIS (deux images de la NASA par scène)
const BANDES = [
  ['bleu', 'Bleu', 'Visible. Montre la fumée et l’eau peu profonde.'], ['vert', 'Vert', 'Visible. Les plantes en renvoient un peu.'], ['rouge', 'Rouge', 'Visible. Les plantes l’absorbent.'],
  ['pir', 'Proche infrarouge', 'Invisible. Les plantes en renvoient énormément, l’eau presque pas.'], ['swir', 'Infrarouge moyen', 'Invisible. Traverse la fumée. Les feux y brillent.'],
];
const SCENES = [
  { id: 'feux', nom: 'Feux au Québec', date: '22 juin 2023', defi: 'La fumée cache les feux. Mets dans le canal rouge la bande qui la traverse, et dans le vert celle que les plantes renvoient le plus.', ok: c => c.r === 'swir' && c.v === 'pir' && c.b !== 'swir', bravo: 'Le sol réapparaît sous la fumée, et les plus gros feux forment des points orangés au pied des panaches. Augmente le contraste pour mieux les voir.' },
  { id: 'foret', nom: 'Forêt du Rondônia', date: '10 juillet 2024', defi: 'Fais apparaître la forêt en rouge vif : c’est l’image classique des spécialistes de la végétation.', ok: c => c.r === 'pir' && c.v !== 'pir' && c.b !== 'pir', bravo: 'On appelle cette image une « infrarouge couleur ». Plus c’est rouge, plus la végétation est dense.' },
  { id: 'eau', nom: 'Mer d’Aral', date: '20 août 2024', defi: 'Rends l’eau noire et le sol clair, pour pouvoir mesurer la surface du lac. Les bandes visibles ne suffisent pas.', ok: c => [c.r, c.v, c.b].every(x => x === 'pir' || x === 'swir'), bravo: 'L’eau absorbe l’infrarouge. Il ne reste plus qu’à compter les pixels noirs.' },
  { id: 'nil', nom: 'Delta du Nil', date: '20 août 2024', defi: 'Affiche l’indice de végétation pour séparer les cultures du désert.', ok: c => c.m === 'ndvi', bravo: 'L’indice compare le rouge et le proche infrarouge. Le vert foncé montre les champs irrigués.' },
];

// ---------- pièces du garage ----------
const FAMILLES = [['energie', 'Énergie', 1], ['moteur', 'Moteur', 2], ['instrument', 'Instrument', 4], ['protection', 'Protection', 6], ['experimental', 'Expérimental', 8]]; // [id, nom, missions réussies pour ouvrir]
// [id, famille, nom, puissance demandée, effet, contrepartie, technologie réelle]
const PIECES = [
  ['panneaux', 'energie', 'Panneaux géants', 2, 'Recharge 80 % plus vite', 'Plus faciles à toucher par les débris', 'Des panneaux souples qui se déroulent équipent déjà la Station spatiale'],
  ['batterie', 'energie', 'Batterie renforcée', 1, '60 unités de batterie en plus', 'Recharge 15 % plus lente', 'Les satellites récents volent avec des batteries lithium-ion'],
  ['rtg', 'energie', 'Générateur nucléaire', 3, 'Recharge même dans l’ombre', 'Recharge 30 % plus lente au soleil', 'Voyager fonctionne ainsi depuis 1977'],
  ['suiveur', 'energie', 'Panneaux orientables', 2, 'Recharge 35 % plus vite', 'Virages 10 % plus larges', 'Un moteur garde les panneaux face au Soleil'],
  ['ionique', 'moteur', 'Moteur ionique', 2, 'Accélérer coûte 4 fois moins', 'Accélération un peu moins forte', 'Le satellite GOCE et les Starlink l’utilisent'],
  ['gyros', 'moteur', 'Gyroscopes de contrôle', 2, 'Virages 60 % plus serrés', 'Vident un peu la batterie en continu', 'Les satellites français Pléiades pivotent grâce à eux'],
  ['hydrazine', 'moteur', 'Propulseur chimique', 1, 'Accélération 60 % plus forte', 'Accélérer coûte 50 % de plus', 'L’hydrazine sert depuis les débuts de la conquête spatiale'],
  ['roues', 'moteur', 'Roues de réaction', 1, 'Ralentit plus pendant l’observation, images nettes plus faciles', 'Virages 15 % plus larges', 'Elles stabilisent Hubble sans carburant'],
  ['radar', 'instrument', 'Radar haute résolution', 3, 'Micro-ondes 80 % plus rapides et plus nettes', 'Observer aux micro-ondes consomme 50 % de plus', 'Le radar de Sentinel-1 mesure 12 mètres de long'],
  ['camera', 'instrument', 'Caméra haute définition', 2, 'Optique 80 % plus rapide, prime des images nettes doublée', 'Ne sert que de jour et sans nuages', 'Certains satellites distinguent des objets de 30 cm'],
  ['refroidi', 'instrument', 'Capteur refroidi', 2, 'Thermique 80 % plus rapide', 'Batterie réduite de 15 unités', 'Un capteur très froid ne s’éblouit pas de sa propre chaleur'],
  ['spectro', 'instrument', 'Spectromètre large', 2, 'Gaz 80 % plus rapide, champ 35 % plus large', 'Les autres capteurs perdent 15 % de vitesse', 'TROPOMI observe une bande de 2 600 km de large'],
  ['angle', 'instrument', 'Objectif grand angle', 2, 'Champ de vision 35 % plus large', 'Images nettes plus difficiles', 'Landsat et MODIS font le même compromis'],
  ['ia', 'instrument', 'Calculateur embarqué', 3, 'Choisit seul le bon capteur', '10 % de crédits et 15 % de vitesse d’observation en moins', 'Le satellite européen Phi-sat-1 triait ses images à bord'],
  ['bouclier', 'protection', 'Bouclier en couches', 2, 'Absorbe 2 chocs de plus', 'Vitesse réduite de 8 %', 'La Station spatiale est protégée par des boucliers Whipple'],
  ['lidar', 'protection', 'Détecteur de débris', 1, 'Évite la moitié des chocs', 'Vide un peu la batterie en continu', 'Les satellites reçoivent aussi des alertes venues du sol'],
  ['filet', 'protection', 'Filet capteur', 2, 'Attrape 3 débris pour 25 crédits chacun, capture les épaves 2 fois plus vite', 'Champ de vision réduit de 10 %', 'La mission RemoveDEBRIS a testé un filet en orbite en 2018'],
  ['radio', 'protection', 'Coque antiradiation', 1, 'Protège des tempêtes solaires et de l’Anomalie de l’Atlantique Sud', 'Ne protège pas des débris', 'Dans cette zone, le champ magnétique terrestre est plus faible'],
  ['laser', 'experimental', 'Double terminal laser', 2, 'Relais rechargé 2 fois plus vite', 'Aucun effet sur les envois aux stations', 'Le système européen EDRS relaie déjà les satellites Sentinel'],
  ['essaim', 'experimental', 'Essaim de nanosatellites', 3, 'Observe tout seul, lentement, ce qui passe dans ton champ', 'Vide la batterie en continu', 'Un CubeSat de base est un cube de 10 cm'],
  ['antenne', 'experimental', 'Antenne déployable', 2, 'Transmet 70 % plus loin', 'Vitesse réduite de 5 %', 'Certaines s’ouvrent comme un parapluie une fois en orbite'],
  ['cristal', 'experimental', 'Mémoire de masse', 1, '3 relevés de plus à bord', 'Transmission 60 % plus lente', 'Chaque Sentinel-2 emporte une mémoire de 2,4 térabits'],
  ['voile', 'experimental', 'Voile solaire', 2, 'Vitesse +25 % au soleil', 'Vitesse −15 % dans l’ombre', 'La lumière pousse : LightSail 2 l’a montré en 2019'],
].map(([id, f, nom, cout, plus, moins, vrai]) => ({ id, f, nom, cout, plus, moins, vrai }));
const PEINTURES = [['Or d’origine', '#d6a243', 0], ['Blanc station', '#e9eef1', 0], ['Vermillon', '#d8432a', 1], ['Bleu océan', '#2467b5', 2], ['Vert forêt', '#2f7d4c', 3], ['Noir carbone', '#23282d', 4], ['Cuivre', '#b9673c', 5], ['Violet aurore', '#7a52c4', 6]]; // [nom, couleur, grade]
