import type { Fixed } from '@/shared/core/fixed'
import type { Allergen } from '@/shared/enums/allergens'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const ALLERGEN_WORDS: Fixed<Record<Allergen, string>> = {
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
