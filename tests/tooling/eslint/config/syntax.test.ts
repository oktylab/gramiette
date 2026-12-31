import { Linter } from 'eslint'
import { describe, expect, it as base } from 'vitest'
import { BUTTONS, COLUMNS, DATA, MARKS } from '../../../../tooling/eslint/config/syntax'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend('refusals', () => (code: string): string[] => {
  const parserOptions = { ecmaFeatures: { jsx: true } }
  const languageOptions = { ecmaVersion: 'latest', sourceType: 'module', parserOptions } as const
  return new Linter()
    .verify(code, {
      languageOptions,
      rules: { 'no-restricted-syntax': ['error', ...DATA, ...COLUMNS, MARKS, ...BUTTONS] },
    })
    .map(({ message }) => message.replace(/:.*/, ''))
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('how data is asked for and changed', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['a change that says nothing', 'useMutation({ mutationFn: save })', 'Say what this change makes old'],
    [
      'one question after another',
      'function useDay() { const a = useSuspenseQuery(day)\nconst b = useSuspenseQuery(plan).data\nreturn a + b }',
      'The second question waits for the first',
    ],
    [
      'one question after several',
      'function useDay() { const [a, b] = useSuspenseQueries(both)\nconst c = useSuspenseQuery(plan).data\nreturn a + b + c }',
      'The second question waits for the first',
    ],
  ] as const)('refuses %s', ([, code, message], { refusals }) => {
    expect(refusals(code)).toEqual([message])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['a change with its meta', 'useMutation({ mutationFn: save, meta })'],
    ['a change that asks again by itself', 'mutationOptions({ mutationFn: save, onSettled: ask })'],
    ['an entry of a table', 'useMutation({ ...foodMutations.save(), onSuccess: close })'],
    [
      'two parts with a question each',
      'function useA() { return useSuspenseQuery(a) }\nfunction useB() { return useSuspenseQuery(b) }',
    ],
  ])('and has nothing against %s', ([, code = ''], { refusals }) => {
    expect(refusals(code)).toEqual([])
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('how a column of data is written', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    [
      'a column without a shape',
      "import { jsonb, text } from 'drizzle-orm/pg-core'",
      'A column of data names its shape',
    ],
    ['the same through the callback', "pgTable('a', (t) => ({ a: t.jsonb('a') }))", 'A column of data names its shape'],
    [
      'a mark as a free word',
      "sql`${foods.qualityFlags} ? 'odd'`",
      'Ask for a mark of a food with isMarked of src/backend/core/Repository.ts',
    ],
  ] as const)('refuses %s', ([, code, message], { refusals }) => {
    expect(refusals(code)).toEqual([message])
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('how a button and a choice of a screen are drawn', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['a button with a look written out', '<button type="button" className="rounded-pill bg-soft" />', 'Take UiButton'],
    ['a button without a look', '<b title={<button type="button" />} />', 'Take UiButton'],
    ['the look of the kit on a button', '<button type="button" className={UI_CHIP_LOOK} />', 'Take UiButton'],
    [
      'one of many',
      'days.map((day) => <button role="radio" aria-checked={day === now} className={SETUP_DAY_LOOK} />)',
      'Take UiChoice',
    ],
    [
      'several of many',
      'Array.from({ length: 8 }, (_, day) => <button aria-pressed={on} className={SETUP_DAY_LOOK} />)',
      'Take UiChoice',
    ],
  ] as const)('refuses %s', ([, code, start], { refusals }) => {
    expect(refusals(code)).toEqual([expect.stringMatching(new RegExp(`^${start}`))])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['a thing with a look of its own', '<button className={uiLooks("grid", ACTIVITY_ADD_LOOKS[side])} />'],
    ['the frame of a shared part', '<UiButton as={<button type="submit" className="-me-12" />} />'],
    ['a mark for each source', 'keys.map((key) => <button key={key} className={WIKI_CITE_LOOK} />)'],
    ['an option that is a component', 'colours.map((colour) => <YouColourSwatch key={colour} />)'],
  ])('and has nothing against %s', ([, code = ''], { refusals }) => {
    expect(refusals(code)).toEqual([])
  })
})
