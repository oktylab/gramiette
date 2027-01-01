import ts from 'typescript'
import { lineOf, list, nodesOf, parse } from './tree'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const guide = 'docs/guides/backend.md'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const rules = [
  'Read: a column of data that is checked only when it is written stands with its reason in the list of this check',
  'Shape: a column of data never takes any, unknown or custom',
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const broken: Record<string, string>[] = [
  { 'src/backend/database/tables/foods.ts': "const foods = { names: checkedOnWrite('names', Names) }\n" },
  { 'src/backend/database/tables/foods.ts': "const foods = { names: typed('names', z.array(z.any())) }\n" },
]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const ONLY_WRITTEN: Record<string, string> = {
  'diaryEntries.nutrients': 'the history reads a year of them at once, and took a third longer',
  'diaryEntries.nutrient_flags': 'the history reads a year of them at once, and took a third longer',
  'profiles.settings': 'resolve repairs what is old, and the app would not start with a setting nobody knows any more',
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export function problems(root: string): string[] {
  return list(root, 'src/backend/database/tables/*.ts').flatMap((file) => {
    const source = parse(root, file)
    return nodesOf(source)
      .filter(ts.isCallExpression)
      .flatMap((call) => {
        const made = call.expression.getText()
        const [name, shape] = call.arguments
        if (!/^(typed|checkedOnWrite)$/.test(made) || !name || !shape) return []
        const column = `${file.replace(/^.*\/|\.ts$/g, '')}.${name.getText().slice(1, -1)}`
        const at = `${file}:${lineOf(source, call)}`
        const isOpen = /\bz\.(any|unknown|custom)\b/.test(shape.getText())
        return [
          ...(made === 'checkedOnWrite' && !(column in ONLY_WRITTEN)
            ? [`${at}: ${column} is not checked when it is read: take typed, or write the reason into this check`]
            : []),
          ...(isOpen ? [`${at}: ${column} lets everything in: say what it holds`] : []),
        ]
      })
  })
}
