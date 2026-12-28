// The 14 allergens EU and Swiss labels must declare, as Open Food Facts tags them (en:milk, ...).
export const ALLERGENS = [
  'gluten',
  'crustaceans',
  'eggs',
  'fish',
  'peanuts',
  'soybeans',
  'milk',
  'nuts',
  'celery',
  'mustard',
  'sesame-seeds',
  'sulphur-dioxide-and-sulphites',
  'lupin',
  'molluscs',
] as const
export type Allergen = (typeof ALLERGENS)[number]

// How people write them by hand in the languages of the products sold here, without accents. Open Food Facts turns what
// it recognises into the names above and leaves the rest as typed: "fr:lait-de-vache", "en:lait".
const WRITTEN: Record<Allergen, string> = {
  gluten:
    'wheat rye barley oats oat spelt kamut cereals ble seigle orge avoine epeautre froment cereales weizen roggen gerste hafer dinkel getreide trigo centeno cebada avena espelta grano frumento segale orzo farro tarwe rogge gerst haver spelt centeio cevada aveia',
  crustaceans:
    'crustacean shellfish shrimp shrimps prawn prawns crab lobster crustaces crustace crevette crevettes crabe homard krebstiere krustentiere garnelen crustaceos crustaceo gambas crostacei schaaldieren garnalen',
  eggs: 'egg oeuf oeufs ei eier huevo huevos uovo uova eieren ovo ovos',
  fish: 'poisson poissons fisch fische pescado pescados pesce vis peixe peixes',
  peanuts:
    'peanut groundnuts groundnut arachide arachides cacahuete cacahuetes erdnuss erdnusse erdnuesse cacahuates arachidi pinda pindas amendoim amendoins',
  soybeans: 'soy soya soybean soja soia sojabohnen sojabohne graines-de-soja sojabonen',
  milk: 'dairy lactose lait lait-de-vache produits-laitiers beurre creme fromage milch laktose leche lactosa latte lattosio melk lactose leite whey butter cream cheese',
  nuts: 'nut tree-nuts tree-nut almonds almond hazelnuts hazelnut walnuts walnut cashews cashew pecans pistachios macadamia fruits-a-coque fruit-a-coque amande amandes noisette noisettes noix noix-de-cajou pistache pistaches schalenfruchte schalenfruechte nusse nuesse mandeln haselnusse haselnuesse walnusse frutos-de-cascara frutos-secos almendras avellanas nueces frutta-a-guscio mandorle nocciole noci noten amandelen hazelnoten frutos-de-casca-rija amendoas avelas nozes',
  celery: 'celeri sellerie apio sedano selderij selderie aipo celeriac',
  mustard: 'moutarde senf mostaza senape mosterd mostarda',
  'sesame-seeds': 'sesame graines-de-sesame sesam sesamsamen sesamo semi-di-sesamo sesamzaad sesame-seed',
  'sulphur-dioxide-and-sulphites':
    'sulphites sulphite sulfites sulfite sulphur-dioxide sulfur-dioxide sulfur-dioxide-and-sulfites anhydride-sulfureux anhydride-sulfureux-et-sulfites e220 schwefeldioxid schwefeldioxid-und-sulfite sulfiti sulfitos solfiti sulfiet sulfieten',
  lupin: 'lupine lupins lupinen altramuces altramuz lupini lupino tremoco',
  molluscs:
    'mollusc mollusks mollusk squid mussels oysters mollusque mollusques moules huitres weichtiere moluscos molusco molluschi weekdieren',
}

const BY_WORD = new Map<string, Allergen>(
  ALLERGENS.flatMap((id) => [id, ...WRITTEN[id].split(' ')].map((word) => [word, id] as const)),
)
const MOST = { tags: 40, letters: 80 }

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// One of the 14, or the tag as it is written: a name the app does not know may still be what somebody avoids.
// "en:none" is no allergen, and says no more than an empty list.
export function allergensFromTags(tags: unknown): string[] {
  if (!Array.isArray(tags)) return []
  const names = tags.flatMap((tag) => {
    const word = typeof tag === 'string' ? plainWord(tag) : ''
    return word && word !== 'none' ? (BY_WORD.get(word) ?? String(tag).slice(0, MOST.letters)) : []
  })
  return [...new Set(names)].slice(0, MOST.tags)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// "fr:Œufs" as "oeufs", "de:Erdnüsse" as "erdnusse".
function plainWord(tag: string): string {
  return withoutLanguage(tag)
    .toLowerCase()
    .replaceAll('œ', 'oe')
    .replaceAll('ß', 'ss')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-|-$/g, '')
}

const withoutLanguage = (tag: string): string => tag.replace(/^[a-z]{2,3}:/, '').trim()

export const knownAllergen = (id: string): Allergen | undefined => ALLERGENS.find((known) => known === id)

// "fr:truc-rare" as "truc rare"
export const asWritten = (tag: string): string => withoutLanguage(tag).replaceAll('-', ' ')
