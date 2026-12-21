// Les listes du socle fonctionnel §5, en données. Les libellés sont ceux du
// socle, mot pour mot ; les id servent au stockage et ne changent jamais.
const g = (id, label, items) => ({ id, label, items: items.map(([iid, l]) => ({ id: iid, label: l })) });

const CATALOG = {
  aspect: [
    g('structure', 'Structure', [['aeree', 'aérée'], ['compacte', 'compacte'], ['pierre', 'dure comme la pierre'],
      ['golf_balls', 'golf balls'], ['colas_empiles', 'colas empilés'], ['queues_renard', 'queues de renard'], ['popcorn', 'popcorn']]),
    g('resine', 'Résine', [['givre', 'givré'], ['collant', 'collant/gras'], ['trichomes_brillants', 'trichomes brillants']]),
    g('couleurs', 'Couleurs', [['vert_clair', 'vert clair'], ['vert_fonce', 'vert foncé'], ['violet', 'violet'],
      ['rose_rouge', 'rose/rouge'], ['dore', 'doré'], ['pistils_orange', 'pistils orange']]),
    g('finition', 'Finition', [['manucure_propre', 'manucure propre'], ['feuilles_restantes', 'feuilles restantes'],
      ['trop_sec', 'trop sec'], ['humide', 'humide']]),
  ],
  defects: [
    { id: 'graines', label: 'graines' }, { id: 'moisissure', label: 'moisissure' },
    { id: 'herbe_coupee', label: 'odeur d\'herbe coupée' },
  ],
  aromas: [
    g('fruite', 'Fruité', [['agrumes', 'Agrumes'], ['tropical', 'Tropical (mangue, ananas)'], ['baies', 'Baies (fraise, myrtille)'],
      ['fruits', 'Fruits (raisin, pêche, poire)'], ['acidule', 'Acidulé']]),
    g('sucre', 'Sucré', [['bonbon', 'Bonbon'], ['cremeux', 'Crémeux/vanille'], ['patisserie', 'Pâtisserie/gâteau']]),
    g('vegetal', 'Végétal', [['herbes_aromatiques', 'Herbes aromatiques'], ['menthe', 'Menthe/camphre'],
      ['herbe_verte', 'Herbe verte/citronnelle'], ['foin', 'Foin/paille'], ['pin', 'Pin/résineux'],
      ['bois', 'Bois (cèdre, santal)'], ['the_noir', 'Thé noir'], ['floral', 'Floral']]),
    g('epice_terre', 'Épicé & terre', [['poivre', 'Poivre'], ['epices_douces', 'Épices douces'], ['encens', 'Encens/Haze'],
      ['terreux', 'Terreux'], ['grille', 'Grillé/noisette']]),
    g('funk', 'Funk', [['gaz', 'Gaz/carburant'], ['skunk', 'Skunk'], ['fromage', 'Fromage/animal'],
      ['chimique', 'Chimique/plastique'], ['renferme', 'Renfermé/moisi']]),
  ],
  effects: [
    g('tete', 'Tête', [['euphorique', 'euphorique'], ['rieur', 'rieur'], ['energisant', 'énergisant'], ['motive', 'motivé'],
      ['creatif', 'créatif'], ['concentre', 'concentré'], ['sociable', 'sociable/bavard'],
      ['cerebral', 'cérébral/pensées qui fusent'], ['reveur', 'rêveur'], ['planant', 'planant/psyché'],
      ['tete_embrumee', 'tête embrumée']]),
    g('corps', 'Corps', [['picotements', 'picotements'], ['muscles_detendus', 'muscles détendus'],
      ['corps_lourd', 'corps lourd/fondu'], ['couchlock', 'couchlock'], ['somnolent', 'somnolent'], ['fringale', 'fringale']]),
    g('negatifs', 'Négatifs', [['anxieux', 'anxieux/paranoïa'], ['coeur_rapide', 'cœur rapide'], ['bouche_seche', 'bouche sèche'],
      ['yeux_secs', 'yeux secs/rouges'], ['mal_de_tete', 'mal de tête'], ['fatigue_apres', 'fatigue après coup']]),
  ],
  methods: ['vapo', 'joint', 'pipe', 'bang', 'autre'].map((id) => ({ id, label: { vapo: 'Vapo', joint: 'Joint', pipe: 'Pipe', bang: 'Bang', autre: 'Autre' }[id] })),
  textures: ['douce', 'crémeuse', 'sèche', 'âpre/gratte', 'piquante', 'fait tousser'],
  persistence: ['courte', 'moyenne', 'longue'],
  ash: ['blanche', 'grise', 'noire'],
  onset: ['moins de 5 min', '5-15 min', 'plus de 15 min'],
  comedown: ['nette', 'douce', 'fatigue'],
  usage: ['journée', 'fonctionnel', 'soirée', 'coucher'],
  regrow: ['oui', 'peut-être', 'non'],
  sliders: [
    { id: 'tete_corps', left: 'tête', right: 'corps' },
    { id: 'energie_sedation', left: 'énergie', right: 'sédation' },
    { id: 'clarte_brouillard', left: 'clarté', right: 'brouillard' },
  ],
};

export function getCatalog() {
  return CATALOG;
}
