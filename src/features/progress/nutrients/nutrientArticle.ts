import type { WikiSlug } from '@/components/wiki/slugs.gen'
import type { DriCode } from '@/domain/nutrients'

const ARTICLES: Partial<Record<DriCode, WikiSlug>> = {
  iron: 'iron',
  calcium: 'calcium-and-magnesium',
  magnesium: 'calcium-and-magnesium',
  vitamin_d: 'vitamin-d',
  sodium: 'sodium-and-potassium',
  potassium: 'sodium-and-potassium',
  iodine: 'iodine-and-selenium',
  selenium: 'iodine-and-selenium',
  caffeine: 'caffeine',
}

export function nutrientArticle(code: DriCode): WikiSlug {
  return ARTICLES[code] ?? 'how-to-read-your-micronutrients'
}
