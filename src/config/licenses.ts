import type { LicenseInfo } from '@/domain/food'

export const LICENSES = {
  off: {
    id: 'ODbL-1.0',
    name: 'Open Database License 1.0',
    url: 'https://opendatacommons.org/licenses/odbl/1-0/',
    attribution: 'Open Food Facts contributors, openfoodfacts.org',
    imageLicense: 'CC-BY-SA-3.0',
  },
  usda: {
    id: 'CC0-1.0',
    name: 'Public domain (CC0 1.0)',
    url: 'https://fdc.nal.usda.gov/',
    attribution: 'U.S. Department of Agriculture, Agricultural Research Service. FoodData Central.',
  },
  ciqual: {
    id: 'etalab-2.0',
    name: 'Licence Ouverte 2.0 (Etalab), CC BY 4.0',
    url: 'https://doi.org/10.5281/zenodo.17550133',
    attribution: 'Anses. 2025. Ciqual French food composition table, version of 2025-11-03',
  },
  swiss: {
    id: 'FSVO',
    name: 'Free use, source named',
    url: 'https://naehrwertdaten.ch/en/',
    attribution:
      'Swiss Food Composition Database, version 7.1 (2026-07-01). Federal Food Safety and Veterinary Office (FSVO), Switzerland',
  },
  bls: {
    id: 'CC-BY-4.0',
    name: 'CC BY 4.0',
    url: 'https://www.blsdb.de/',
    attribution:
      'Max Rubner-Institut (2025): Bundeslebensmittelschlüssel (BLS), Version 4.0. Deutsche Nährstoffdatenbank. Karlsruhe. DOI 10.25826/Data20251217-134202-0',
  },
  norway: {
    id: 'CC-BY-4.0',
    name: 'CC BY 4.0',
    url: 'https://www.matvaretabellen.no/en/',
    attribution: 'Matvaretabellen 2026, www.matvaretabellen.no. Norwegian Food Safety Authority',
  },
  sweden: {
    id: 'CC-BY-4.0',
    name: 'CC BY 4.0',
    url: 'https://www.livsmedelsverket.se/en/about-us/open-data/food-composition-data/',
    attribution: 'Swedish Food Agency (Livsmedelsverket), food composition database, 2026-06-29',
  },
  tfda: {
    id: 'OGDL-Taiwan-1.0',
    name: 'Open Government Data License 1.0',
    url: 'https://data.gov.tw/license',
    // the notice the licence prescribes: agency, year, dataset and version, the statement and the link
    attribution:
      '衛生福利部食品藥物管理署 2026 食品營養成分資料集 (2026-10-05). 此開放資料依政府資料開放授權條款 (Open Government Data License) 進行公眾釋出，使用者於遵守本條款各項規定之前提下，得利用之。 政府資料開放授權條款：https://data.gov.tw/license',
  },
  dsld: {
    id: 'US-PD',
    name: 'U.S. Government work (public domain)',
    url: 'https://dsld.od.nih.gov/',
    attribution: 'NIH Office of Dietary Supplements, Dietary Supplement Label Database (DSLD)',
  },
  user: {
    id: 'own',
    name: 'Entered by you',
    url: '',
    attribution: 'Entered by you',
  },
} satisfies Record<string, LicenseInfo>
