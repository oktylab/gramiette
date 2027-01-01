import type { Fixed } from '@/shared/core/fixed'
import type { MessageKey } from '@/shared/i18n/language/translator'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export interface YouPageAbout {
  title: MessageKey
  icon?: string
  up?: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouSearchedPage {
  page: YouPage
  words: string
  rows?: [row: string, title: MessageKey, words?: string][]
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface YouSearchedLink {
  href: string
  title: MessageKey
  words: string
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export type YouPage = keyof typeof YOU_PAGES

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const YOU_PAGES = {
  plan: { title: 'you.plan.mine' },
  how: { title: 'you.how', up: 'plan' },
  history: { title: 'you.history', up: 'plan' },
  body: { title: 'you.body', icon: 'ruler' },
  meals: { title: 'you.meals', icon: 'utensils' },
  notifications: { title: 'you.remind', icon: 'bell' },
  look: { title: 'you.look', icon: 'sun' },
  general: { title: 'you.general', icon: 'gear' },
  food: { title: 'you.food', icon: 'magnifier' },
  allergens: { title: 'you.allergens', up: 'food' },
  sources: { title: 'you.sources', up: 'food' },
  data: { title: 'you.data', icon: 'database' },
  maps: { title: 'you.maps', up: 'data' },
  developer: { title: 'you.developer', icon: 'terminal' },
  help: { title: 'you.help', icon: 'help' },
  licences: { title: 'you.licences', up: 'help' },
} as const satisfies Record<string, YouPageAbout>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const YOU_SEARCH: Fixed<(YouSearchedPage | YouSearchedLink)[]> = [
  {
    page: 'plan',
    words: 'diet cut bulk régime sèche prise de masse targets goal check-in but objectif bilan',
    rows: [
      ['kind', 'you.goal', 'lose gain hold perdre prendre garder'],
      ['targetKg', 'goal.weight', 'target weight objectif'],
      ['pace', 'goal.pace', 'speed kg week vitesse semaine deficit déficit surplus'],
      ['energy', 'nutrient.energy', 'calories kcal target objectif'],
      ['protein', 'nutrient.protein', 'macros grams grammes'],
      ['carbohydrate', 'nutrient.carbohydrate', 'macros keto low carb cétogène'],
      ['fat', 'nutrient.fat', 'macros lipids'],
      ['water', 'nutrient.water', 'drink glass hydration boire verre hydratation'],
      ['more', 'you.plan.more', 'sodium salt saturated sel saturés'],
      ['weekdays', 'you.plan.week', 'training rest day carb cycling repos sport entraînement'],
    ],
  },
  {
    page: 'how',
    words: 'tdee maintenance expert engine calculation formulas moteur formules paramètres',
    rows: [
      ['resting', 'you.set.resting', 'bmr rmr mifflin harris cunningham katch formula formule'],
      ['learned', 'you.how.learned', 'burn tdee adaptive dépense'],
      ['protein', 'you.set.proteinPerKg', 'lean mass masse maigre'],
      ['fat', 'you.set.fatPerKg'],
      ['checkInEvery', 'you.set.checkInEvery', 'week days semaine jours'],
    ],
  },
  {
    page: 'history',
    words: 'old previous versions past check-ins anciens bilans',
  },
  {
    page: 'body',
    words: 'profile profil',
    rows: [
      ['name', 'you.name'],
      ['height', 'you.height'],
      ['weight', 'you.weight', 'scale balance kg'],
      ['birthYear', 'you.birthYear', 'age âge birthday'],
      ['sex', 'you.sex', 'sex gender sexe genre'],
      ['bodyFat', 'you.bodyFat', 'percentage pourcentage'],
      ['everyday', 'activity.day', 'activity factor pal steps activité facteur pas'],
      ['trainingDays', 'activity.training', 'gym workouts sport séances'],
      ['restingKcal', 'you.restingKcal', 'bmr rmr metabolism métabolisme'],
      ['life', 'you.life', 'pregnant breastfeeding nursing enceinte allaitement'],
    ],
  },
  {
    page: 'meals',
    words: 'breakfast lunch dinner snacks start hour reminder petit déjeuner dîner collation début heure rappel',
  },
  {
    page: 'notifications',
    words: 'notifications alerts alarm push alertes',
    rows: [
      ['weigh', 'you.remind.weigh', 'scale weight balance poids'],
      ['water', 'you.remind.water', 'drink hydration boire'],
    ],
  },
  { href: '/library', title: 'you.library', words: 'library recipes products mine bibliothèque produits' },
  {
    page: 'look',
    words: 'design style display affichage',
    rows: [
      ['theme', 'you.theme', 'dark mode light night mode sombre clair nuit'],
      ['accent', 'you.accent', 'colour color couleur'],
      ['text', 'you.text', 'font bigger letters police grandes lettres'],
      ['motion', 'you.motion', 'animation reduce réduire'],
    ],
  },
  {
    page: 'general',
    words: 'preferences préférences',
    rows: [
      ['showCalories', 'you.showCalories', 'hide numbers kcal masquer cacher chiffres'],
      ['language', 'you.language', 'english français anglais'],
      ['units', 'you.units', 'metric imperial kg lb cm inch pounds métrique impérial livres'],
      ['energyUnit', 'you.energyUnit', 'kcal kj kilojoules calories'],
      ['dayStart', 'you.dayStart', 'midnight night shift minuit nuit'],
      [
        'weekStart',
        'you.weekStart',
        'first day monday sunday saturday calendar premier jour lundi dimanche samedi calendrier',
      ],
    ],
  },
  {
    page: 'food',
    words: 'databases aliments',
    rows: [
      ['glassSmall', 'you.set.glassSmall', 'water drink cup size eau boisson taille'],
      ['glassLarge', 'you.set.glassLarge', 'water drink cup bottle size eau boisson bouteille taille'],
      ['country', 'you.country', 'open food facts search recherche pays country'],
      ['nutrientSystem', 'you.nutrientSystem', 'efsa rda dri micronutrients minerals minéraux'],
    ],
  },
  {
    page: 'sources',
    words: 'open food facts usda ciqual swiss database table country search recherche base suisse',
  },
  {
    page: 'allergens',
    words: 'gluten milk nuts lait noix allergy allergie',
  },
  {
    page: 'data',
    words: 'backup save copy sauvegarde copie',
    rows: [
      ['health', 'you.health', 'sync google fit samsung health santé'],
      ['healthRead', 'you.health.read', 'scale balance weight health connect'],
      ['import', 'you.import', 'gpx fitotrack activities routes other app activités parcours autre application'],
      ['export', 'you.export', 'csv json gpx table activities activités'],
      ['restore', 'you.restore', 'import importer backup'],
      ['logs', 'you.logs', 'log debug problem bug error journal problème erreur'],
      ['erase', 'you.erase', 'delete reset wipe supprimer'],
    ],
  },
  {
    page: 'maps',
    words: 'offline download map storage hors ligne télécharger carte stockage',
  },
  {
    page: 'developer',
    words: 'debug terminal console développeurs',
    rows: [['panel', 'you.developer.panel', 'log logs live direct']],
  },
  {
    page: 'help',
    words: 'version update info mise à jour',
    rows: [
      ['setup', 'you.help.setup', 'welcome onboarding bienvenue'],
      ['privacy', 'you.privacy', 'data tracking données suivi'],
    ],
  },
  {
    page: 'licences',
    words: 'license credits open source agpl usda open food facts crédits',
  },
  { href: '/wiki', title: 'you.wiki', words: 'learn articles studies science apprendre études' },
]
