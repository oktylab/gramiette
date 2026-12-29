import type { SheetFood } from './sheetFood'

// Its label states only the prepared product: the drink, not the powder. Those values are used when the person says that
// they weigh the drink (WeighedQuestion), so nothing logs such a food without asking.
export function isForPrepared({ qualityFlags }: Pick<SheetFood, 'qualityFlags'>): boolean {
  return !!qualityFlags?.includes('prepared')
}
