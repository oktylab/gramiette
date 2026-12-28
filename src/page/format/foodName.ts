// What the USDA adds for its own order and nobody says of what is on the plate.
const FOR_THE_RECORD = [
  String.raw`\bbroilers? or fryers?\b`,
  String.raw`\b(?:commercially prepared|meat only|prepared from recipe|ready-to-eat|without salt)\b`,
  // "not further specified", and "not specified as to" something
  String.raw`\bNFS\b|\bNS as to .*`,
  String.raw`\(Alaska Native\)`,
]
const NOISE = new RegExp(FOR_THE_RECORD.join('|'), 'gi')

interface Named {
  name: string
  source: string
  /** by language, where the source has them */
  names?: Partial<Record<string, string>>
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function foodName({ name, source, names }: Named, locale: string): string {
  return names?.[locale] ?? (source === 'usda' ? tidyName(name) : name)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// For lists: "Chicken, broilers or fryers, breast, meat only, raw" is "Chicken, breast, raw". The page of the food keeps
// the official name.
export function tidyName(name: string): string {
  const parts = name.split(',').map((part) => words(part.replace(NOISE, '')))
  return parts.filter(Boolean).join(', ') || name
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function words(text: string): string {
  return text.split(/\s+/).filter(Boolean).join(' ')
}
