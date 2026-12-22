// Données réelles et contenu des missions. Coordonnées : [latitude, longitude].
const GLACE = [6.935,7.544,6.919,7.171,7.228,6.426,6.492,7.167,6.963,7.126,6.907,6.036,6.302,7.209,6.185,6.961,6.027,7.191,6.627,6.352,5.757,5.978,6.603,5.638,6.007,5.794,5.319,5.774,4.154,4.586,5.120,4.615,4.344,3.387,5.055,5.028,4.433,4.165,4.665,4.656,4.192,3.818,4.772,4.704,4.257,4.252,4.602,4.598]; // 1979-2026
const FORET = [21050,17770,13730,11030,13786,14896,14896,29059,18161,13227,17383,17259,18226,18165,21650,25396,27772,19014,14286,11651,12911,7464,7000,6418,4571,5891,5012,6207,7893,6947,7536,10129,10851,13038,11594,9064,6518,5731,3335]; // 1988-2026

const TYPES = {
  feu:     { nom: 'Feu de forêt', action: 'Pompiers prévenus' },
  glace:   { nom: 'Fonte des glaces', action: 'Suivi de la banquise à jour' },
  foret:   { nom: 'Déforestation', action: 'Contrôle envoyé sur place' },
  methane: { nom: 'Fuite de méthane', action: 'Exploitant alerté' },
  corail:  { nom: 'Corail en stress', action: 'Récif placé sous surveillance' },
  tempete: { nom: 'Cyclone', action: 'Population avertie' },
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
    reel: "Environ 18,4 millions d'hectares ont brûlé en 2023, contre 2,5 lors d'une année moyenne. Un seul feu, près du réservoir La Grande 3 au Québec, a dépassé 1,2 million d'hectares.",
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
    brief: "Le Brésil suit la déforestation de l'Amazonie par satellite depuis 1988. Repère les coupes, transmets les preuves, et garde un œil sur le Congo et Bornéo.",
    graphe: { genre: 'courbe', titre: 'Déforestation annuelle en Amazonie brésilienne, en km²', debut: 1988, v: FORET, reperes: [1995, 2026], u: 0 },
    reel: "Le pic date de 1995, avec 29 059 km² rasés en un an. L'estimation 2026 est de 3 335 km², la plus basse depuis 1988. Ce chiffre est encore provisoire.",
    source: 'INPE, programme PRODES',
    sites: [['São Félix do Xingu', -6.6, -52], ['Porto Velho', -8.8, -63.9], ['Mbandaka, Congo', 0, 18.3], ['Novo Progresso', -7, -55.4], ['Kalimantan, Bornéo', -1.7, 113], ['Feijó, Acre', -8.2, -70.4], ['Chaco paraguayen', -21, -60.5], ['Apuí', -7.2, -59.9]],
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
    id: 'corail', titre: 'Les récifs blanchissent', lieu: 'Océans tropicaux, 2023 à 2025', type: 'corail', rythme: .68, max: 4, debris: 2,
    brief: "Quand l'eau chauffe trop, le corail blanchit. Les satellites mesurent la température de surface et préviennent les équipes sur place. Les récifs sont dispersés : prépare ta route.",
    graphe: { genre: 'barres', titre: 'Part des récifs touchés à chaque épisode mondial, en %', v: [['1998', 21], ['2010', 37], ['2014 à 2017', 68.2], ['2023 à 2025', 84.4]] },
    reel: "De 2023 à 2025, environ 84 % des récifs du monde ont subi une chaleur suffisante pour les faire blanchir. C'est l'épisode le plus étendu jamais mesuré.",
    source: 'NOAA Coral Reef Watch, GCRMN',
    sites: [['Grande Barrière', -18.3, 147.5], ['Ningaloo', -22.6, 113.6], ['Maldives', 3.2, 73.2], ['Florida Keys', 24.7, -81], ['Belize', 17.2, -87.7], ['Hawaï', 21, -157], ['Fidji', -17.8, 178], ['Mayotte', -12.8, 45.2], ['Polynésie', -17.5, -149.8]],
  },
  {
    id: 'direct', titre: 'La Terre en direct', lieu: 'Monde entier, fin 2026', type: 'feu', rythme: .74, max: 4, debris: 3,
    brief: "Dernière mission : de vrais événements suivis par la NASA à l'automne 2026. Feux, cyclones, iceberg, tout arrive en même temps. À toi de choisir les priorités.",
    graphe: { genre: 'barres', titre: 'Événements de cette mission, issus du suivi EONET', v: [['Feux', 6], ['Cyclones', 3], ['Iceberg', 1]] },
    reel: "Chaque point de cette mission était ouvert dans la base EONET de la NASA début décembre 2026. Cette base est publique : n'importe qui peut la consulter ou s'en servir pour un jeu.",
    source: 'NASA EONET, relevé du 9 décembre 2026',
    sites: [['Cyclone 06B', 3.6, 80.8, 'tempete'], ['Dugger, Alabama', 33.9, -85.6, 'feu'], ['Cyclone Bertrand', -5.9, 91.1, 'tempete'], ['Foot Creek, Wyoming', 44.3, -106.9, 'feu'], ['Cyclone Xavier', -9.9, 175.6, 'tempete'], ['Cooley, Californie', 38.8, -123.2, 'feu'], ['Iceberg B22K', -69.8, 163.4, 'glace'], ['Wild River, New Hampshire', 44.3, -71, 'feu'], ['Red Hill, Mississippi', 31.1, -89.1, 'feu'], ['Bras, Montana', 47.3, -114.6, 'feu']],
  },
];

const AMELIOS = [
  { id: 'panneaux', nom: 'Panneaux solaires', d: 'Batterie plus grande, recharge plus rapide' },
  { id: 'capteur', nom: 'Capteur', d: 'Observation plus rapide' },
  { id: 'fauchee', nom: 'Champ de vision', d: 'Zone observée plus large' },
  { id: 'memoire', nom: 'Mémoire', d: 'Plus de relevés à bord' },
  { id: 'moteur', nom: 'Propulsion', d: 'Vitesse et maniabilité' },
  { id: 'antenne', nom: 'Antenne', d: 'Transmission à plus grande distance' },
  { id: 'blindage', nom: 'Blindage', d: 'Absorbe des chocs de débris à chaque mission' },
];
const NIV_MAX = 8;
const prix = n => Math.round(50 * 1.5 ** n / 5) * 5;
