import type { MessageKey } from '@/i18n'
import { pageHref, type PageId, PAGES } from '@/features/you/addresses'

export interface FoundSetting {
  /** where a tap goes, with the row after the # */
  href: string
  key: MessageKey
  /** the page it is on; absent for a page itself */
  page?: MessageKey
  /** what else people call it, in both languages */
  also?: string
}

type SettingOnPage = [row: string, key: MessageKey, also?: string]

function pageWith(id: PageId, also: string, rows: SettingOnPage[] = []): FoundSetting[] {
  const { title } = PAGES[id]
  const settings = rows.map(([row, key, words]) => ({
    href: `${pageHref(id)}#${row}`,
    key,
    page: title,
    also: words,
  }))
  return [{ href: pageHref(id), key: title, also }, ...settings]
}

export const SETTINGS_INDEX: FoundSetting[] = [
  ...pageWith('goal', 'diet cut bulk régime sèche prise de masse', [
    ['pace', 'goal.pace', 'speed kg week vitesse semaine deficit déficit surplus'],
    ['targetKg', 'goal.weight', 'target weight objectif'],
  ]),
  ...pageWith('how', 'tdee burn maintenance formula calcul dépense formule'),
  ...pageWith('maths', 'expert engine formula formulas moteur calcul formule', [
    ['resting', 'you.set.resting', 'bmr rmr mifflin harris cunningham katch'],
    ['useWaist', 'you.set.useWaist', 'tape ruban ventre'],
    ['floor', 'you.set.floor', 'minimum least limit calories'],
    ['maxDeficit', 'you.set.maxDeficit', 'limit limite'],
    ['onChange', 'you.set.onChange', 'recalculate recalculer'],
    ['proteinBasis', 'you.set.proteinBasis', 'lean mass masse maigre'],
    ['proteinPerKg', 'you.set.proteinPerKg'],
    ['fatPerKg', 'you.set.fatPerKg'],
    ['checkInEvery', 'you.set.checkInEvery', 'week days semaine jours'],
    ['holdEarly', 'you.set.holdEarly', 'water weight eau'],
    ['logCheck', 'you.set.logCheck', 'forgotten missing manque'],
    ['lowDayShare', 'you.set.lowDayShare', 'forgotten missing oublis'],
  ]),
  ...pageWith(
    'targets',
    'calories macros kcal protein carbs fat fibre sodium sugar protéines glucides lipides sel sucre',
    [
      ['style', 'you.targets.style', 'keto low carb balanced preset cétogène'],
      ['training', 'you.training', 'rest day carb cycling repos sport'],
      ['split', 'you.split', 'budget share breakfast lunch dinner petit déjeuner dîner'],
      [
        'more',
        'you.targets.more',
        'fibre sugar salt water drink glass hydration sucre sel eau boire verre hydratation',
      ],
    ],
  ),
  ...pageWith('history', 'old previous versions'),
  ...pageWith('body', 'profile profil', [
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
  ]),
  ...pageWith('meals', 'breakfast lunch dinner snacks start hour petit déjeuner dîner collation début heure'),
  { href: '/supplements', key: 'supplements.title', also: 'vitamins pills creatine vitamines gélules créatine' },
  ...pageWith('notifications', 'notifications alerts alarm push alertes', [
    ['supplements', 'you.remind.supplements', 'vitamins doses vitamines'],
    ['weigh', 'you.remind.weigh', 'scale weight balance poids'],
    ['log', 'you.remind.log'],
    ['protein', 'you.remind.protein'],
    ['week', 'you.remind.week', 'report bilan'],
    ['water', 'you.remind.water', 'drink hydration boire'],
    ['meals', 'you.remind.meals', 'breakfast lunch dinner petit déjeuner dîner'],
    ['quiet', 'you.remind.quiet', 'night silence do not disturb nuit ne pas déranger'],
  ]),
  ...pageWith('general', 'appearance design style look apparence affichage', [
    ['theme', 'you.theme', 'dark mode light night mode sombre clair nuit'],
    ['accent', 'you.accent', 'colour color couleur'],
    ['text', 'you.text', 'font bigger letters police grandes lettres'],
    ['motion', 'you.motion', 'animation reduce réduire'],
    ['language', 'you.language', 'english français anglais'],
    ['units', 'you.units', 'metric imperial kg lb cm inch pounds métrique impérial livres'],
    ['energyUnit', 'you.energyUnit', 'kcal kj kilojoules calories'],
    ['dayStart', 'you.dayStart', 'midnight night shift minuit nuit'],
    [
      'weekStart',
      'you.weekStart',
      'first day monday sunday saturday calendar premier jour lundi dimanche samedi calendrier',
    ],
  ]),
  ...pageWith('food', 'search recherche', [
    ['glassSmall', 'you.set.glassSmall', 'water drink cup size eau boisson taille'],
    ['glassLarge', 'you.set.glassLarge', 'water drink cup bottle size eau boisson bouteille taille'],
    ['country', 'you.country', 'open food facts search recherche pays country'],
    ['nutrientSystem', 'you.nutrientSystem', 'efsa rda dri micronutrients minerals minéraux'],
  ]),
  ...pageWith('sources', 'open food facts usda ciqual swiss database table country search recherche base suisse'),
  ...pageWith('allergens', 'gluten milk nuts lait noix allergy allergie'),
  ...pageWith('data', 'backup save copy sauvegarde copie', [
    ['restore', 'you.backup.restore', 'import importer'],
    ['auto', 'you.auto', 'folder schedule daily weekly dossier'],
    ['health', 'you.health', 'sync google fit samsung health santé'],
    ['healthRead', 'you.health.read', 'scale balance weight health connect'],
    ['export', 'you.export', 'csv json table'],
    ['erase', 'you.erase', 'delete reset wipe supprimer'],
  ]),
  ...pageWith('help', 'version update info mise à jour', [
    ['setup', 'you.help.setup', 'welcome onboarding bienvenue'],
    ['privacy', 'you.privacy', 'data tracking données suivi'],
  ]),
  ...pageWith('licences', 'license credits open source agpl usda open food facts crédits'),
  { href: '/wiki', key: 'you.wiki', also: 'learn articles studies science apprendre études' },
  // these live on the screen they change
  {
    href: '/?edit=cards',
    key: 'today.menu.edit',
    page: 'tab.today',
    also: 'layout order hide cards widgets rings disposition ordre cartes',
  },
  {
    href: '/?edit=calories',
    key: 'today.edit.calories',
    page: 'tab.today',
    also: 'hide numbers kcal masquer cacher chiffres',
  },
  {
    href: '/progress?edit=1',
    key: 'progress.edit',
    page: 'tab.progress',
    also: 'layout order hide cards disposition ordre cartes',
  },
  {
    href: '/add?menu=order',
    key: 'you.search.order',
    page: 'tab.add',
    also: 'recent latest often sort tri récents fréquents',
  },
  { href: '/add?menu=keyboard', key: 'food.keyboard', page: 'tab.add' },
]
