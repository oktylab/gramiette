import { NAME_NOISE } from '@/shared/config/foods/foodIcons'
import { plainText } from '@/shared/utils/text'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function nameParts(name: string): string[] {
  const plain = plainText(name).replaceAll(NAME_NOISE, ' ')
  const inside = [...plain.matchAll(/\(([^)]*)/g)].map(([, text = '']) => text)
  return [plain.replaceAll(/\([^)]*\)?/g, ' '), ...inside]
    .flatMap((text) => text.split(/[,;:/]/))
    .map((part) =>
      part
        .replaceAll(/[^a-z&]/g, ' ')
        .replaceAll(/\s+/g, ' ')
        .trim(),
    )
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const plainWord = (word: string): string =>
  word
    .replaceAll(/\[[^\]]*\]\*?/g, '')
    .replaceAll(/\(\?:([^|)]*)[^)]*\)\??/g, '$1')
    .replaceAll(' ?', ' ')
    .replaceAll(/.\?/g, '')
    .trim()
