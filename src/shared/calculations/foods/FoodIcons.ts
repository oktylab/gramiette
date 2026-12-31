import file from '@/shared/config/foods/foodWords.json'
import { ASIDE_WORDS, ICON_OF_GROUP, ICONS_NOT_IN, REST_WORDS } from '@/shared/config/foods/foodIcons'
import { FOOD_GROUPS } from '@/shared/enums/foodGroups'
import { FOOD_ICONS, type FoodIcon } from '@/shared/enums/foodIcons'
import { plainText } from '@/shared/utils/text'
import { nameParts, plainWord } from './foodNames'
import { IconFinder, type IconWords } from './IconFinder'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
class FoodIcons {
  private readonly deciding = new IconFinder(file.deciding, ASIDE_WORDS)
  private readonly naming = new IconFinder(file.naming, REST_WORDS)
  private readonly shelf = new IconFinder(file.shelves, REST_WORDS)
  private readonly aside = new IconFinder({ ...file.naming, milk: '', oil: '', salt: '', sauce: '', water: '' }, [])
  private readonly words = FOOD_ICONS.map((icon) => ({ icon, words: this.wordsOf(icon) }))

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  of(name: string, category?: string | null): FoodIcon {
    const group = FOOD_GROUPS.find((known) => known === category)
    if (group) return this.iconIn(name, ICONS_NOT_IN[group]) ?? ICON_OF_GROUP[group]
    return this.iconIn(category ?? '') ?? this.iconIn(name) ?? 'dish'
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  named(text: string): FoodIcon[] {
    const typed = plainText(text).trim()
    if (!typed) return []
    const hits = this.words
      .map(({ icon, words }) => ({ icon, at: words.findIndex((word) => ` ${word}`.includes(` ${typed}`)) }))
      .filter(({ at }) => at >= 0)
      .toSorted((a, b) => a.at - b.at)
      .map(({ icon }) => icon)
    const best = this.of(typed)
    const isKnown = best !== 'dish' || hits.includes('dish')
    return isKnown ? [best, ...hits.filter((icon) => icon !== best)] : hits
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private iconIn(name: string, not: readonly FoodIcon[] = []): FoodIcon | null {
    const parts = nameParts(name)
    return (
      this.first(parts, (part) => this.deciding.find(part, not) ?? this.naming.find(part, not)) ??
      this.first(parts, (part) => this.shelf.find(part, not)) ??
      this.first(parts, (part) => this.aside.find(part, not))
    )
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private first(parts: string[], find: (part: string) => FoodIcon | null): FoodIcon | null {
    for (const part of parts) {
      const icon = find(part)
      if (icon) return icon
    }
    return null
  }

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  private wordsOf(icon: FoodIcon): string[] {
    const lists: IconWords[] = [file.naming, file.deciding, file.shelves]
    return [icon, ...lists.flatMap((list) => list[icon]?.split(',') ?? []).map(plainWord)].filter(Boolean)
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const foodIcons = new FoodIcons()
