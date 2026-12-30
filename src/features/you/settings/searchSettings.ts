import { plainText } from '@/domain/text'
import type { MessageKey, T } from '@/i18n'
import { pageHref, type PageId, PAGES } from './pageList'

const MOST_HITS = 20

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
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
  ...pageWith('plan', 'diet cut bulk régime sèche prise de masse targets goal check-in but objectif bilan', [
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
  ]),
  ...pageWith('how', 'tdee maintenance expert engine calculation formulas moteur formules paramètres', [
    ['resting', 'you.set.resting', 'bmr rmr mifflin harris cunningham katch formula formule'],
    ['learned', 'you.how.learned', 'burn tdee adaptive dépense'],
    ['protein', 'you.set.proteinPerKg', 'lean mass masse maigre'],
    ['fat', 'you.set.fatPerKg'],
    ['checkInEvery', 'you.set.checkInEvery', 'week days semaine jours'],
  ]),
  ...pageWith('history', 'old previous versions past check-ins anciens bilans'),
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
  ...pageWith(
    'meals',
    'breakfast lunch dinner snacks start hour reminder petit déjeuner dîner collation début heure rappel',
  ),
  ...pageWith('notifications', 'notifications alerts alarm push alertes', [
    ['weigh', 'you.remind.weigh', 'scale weight balance poids'],
    ['water', 'you.remind.water', 'drink hydration boire'],
  ]),
  { href: '/library', key: 'you.library', also: 'library recipes products mine bibliothèque produits' },
  ...pageWith('look', 'design style display affichage', [
    ['theme', 'you.theme', 'dark mode light night mode sombre clair nuit'],
    ['accent', 'you.accent', 'colour color couleur'],
    ['text', 'you.text', 'font bigger letters police grandes lettres'],
    ['motion', 'you.motion', 'animation reduce réduire'],
  ]),
  ...pageWith('general', 'preferences préférences', [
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
  ]),
  ...pageWith('food', 'databases aliments', [
    ['glassSmall', 'you.set.glassSmall', 'water drink cup size eau boisson taille'],
    ['glassLarge', 'you.set.glassLarge', 'water drink cup bottle size eau boisson bouteille taille'],
    ['country', 'you.country', 'open food facts search recherche pays country'],
    ['nutrientSystem', 'you.nutrientSystem', 'efsa rda dri micronutrients minerals minéraux'],
  ]),
  ...pageWith('sources', 'open food facts usda ciqual swiss database table country search recherche base suisse'),
  ...pageWith('allergens', 'gluten milk nuts lait noix allergy allergie'),
  ...pageWith('data', 'backup save copy sauvegarde copie', [
    ['restore', 'you.backup.restore', 'import importer backup'],
    ['auto', 'you.auto', 'folder schedule daily weekly dossier'],
    ['health', 'you.health', 'sync google fit samsung health santé'],
    ['healthRead', 'you.health.read', 'scale balance weight health connect'],
    ['import', 'you.import', 'gpx fitotrack activities routes other app activités parcours autre application'],
    ['export', 'you.export', 'csv json gpx table activities activités'],
    ['erase', 'you.erase', 'delete reset wipe supprimer'],
  ]),
  ...pageWith('maps', 'offline download map storage hors ligne télécharger carte stockage'),
  ...pageWith('help', 'version update info mise à jour', [
    ['setup', 'you.help.setup', 'welcome onboarding bienvenue'],
    ['privacy', 'you.privacy', 'data tracking données suivi'],
  ]),
  ...pageWith('licences', 'license credits open source agpl usda open food facts crédits'),
  { href: '/wiki', key: 'you.wiki', also: 'learn articles studies science apprendre études' },
]

interface FoundSetting {
  href: string
  key: MessageKey
  page?: MessageKey
  also?: string
}

type SettingOnPage = [row: string, key: MessageKey, also?: string]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function searchSettings(query: string, t: T): FoundSetting[] {
  const words = plainText(query).split(/\s+/).filter(Boolean)
  const byRank: FoundSetting[][] = [[], [], []]
  for (const setting of words.length ? SETTINGS_INDEX : []) byRank[rankOf(setting, words, t)]?.push(setting)
  return byRank.flat().slice(0, MOST_HITS)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function rankOf({ key, also = '', page }: FoundSetting, words: string[], t: T): number {
  const said = [t(key), also, page ? t(page) : ''].map(plainText)
  return said.findIndex((_, i) => {
    const soFar = said.slice(0, i + 1).join(' ')
    return words.every((word) => soFar.includes(word))
  })
}
