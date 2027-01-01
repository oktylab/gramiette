import { ESLint, type Linter } from 'eslint'
import tseslint from 'typescript-eslint'
import { describe, expect, it as base } from 'vitest'
import { z } from 'zod'
import { allScopes } from '../../../../tooling/eslint/scopes/all'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend('lint', { scope: 'file' }, () => {
  const eslint = new ESLint({
    overrideConfigFile: true,
    overrideConfig: z.custom<Linter.Config[]>().parse([...allScopes(), tseslint.configs.disableTypeChecked]),
    ruleFilter: ({ ruleId }) => /^(better-tailwindcss\/|no-restricted-syntax$)/.test(ruleId),
    fix: true,
  })
  return async (code: string): Promise<{ rules: string[]; text: string }> => {
    const [found] = await eslint.lintText(code, { filePath: 'src/frontend/components/ui/UiA.tsx' })
    const rules = (found?.messages ?? []).map(({ ruleId }) => (ruleId ?? 'broken').replace('better-tailwindcss/', ''))
    return { rules: [...new Set(rules)], text: found?.output ?? code }
  }
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('classes that are put right', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['the order', 'text-14 flex', 'flex text-14'],
    ['the order of variants', 'hover:wide:mt-7', 'wide:hover:mt-7'],
    ['twice the same', 'flex mt-7 flex', 'mt-7 flex'],
    ['an old name', 'flex-shrink-0', 'shrink-0'],
    ['space around', ' mt-7  flex ', 'mt-7 flex'],
    ['a size in brackets', 'mt-[7px]', 'mt-7'],
    ['a size that a token has too', 'mt-[20px]', 'mt-20'],
    ['a text in brackets', 'text-[14px]', 'text-14'],
    ['a colour by its variable', 'bg-[var(--color-sheet)]', 'bg-(--color-sheet)'],
    ['a weight in brackets', 'font-[600]', 'font-600'],
    ['two that are one', 'w-56 h-56', 'size-56'],
    ['all four sides', 'top-0 right-0 bottom-0 left-0', 'inset-0'],
    ['a line height', 'text-14 leading-1.42', 'text-14/1.42'],
  ])('%s: %s', async ([, wrong, right], { lint }) => {
    const { rules, text } = await lint(`<b className="${wrong}" />`)
    expect([rules, text]).toEqual([[], `<b className="${right}" />`])
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('classes that are refused', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for<[rule: string, code: string]>([
    ['no-unknown-classes', '<b className="gone-row" />'],
    ['no-unknown-classes', "<b className={isOpen ? 'gone-row' : undefined} />"],
    ['no-unknown-classes', "<b className={uiLooks('mt-7', isOpen && 'gone-row')} />"],
    ['no-unknown-classes', "uiDressed(as, 'gone-row', children)\n"],
    ['no-unknown-classes', "export const UI_ROW_LOOK = 'gone-row'\n"],
    ['no-unknown-classes', "export const UI_ROW_LOOKS = { plain: 'gone-row' } as const\n"],
    ['no-unknown-classes', "export const row = (): void => {\n  box.className = uiLooks('gone-row')\n}\n"],
    ['no-unknown-classes', '<Skeleton containerClassName="gone-row" />\n'],
    ['no-conflicting-classes', '<b className="mt-7 mt-8" />'],
    ['no-concatenated-classes', '<b className={`mt-7${UI_ROW_LOOK}`} />'],
    ['no-restricted-classes', '<b className="duration-[150ms]" />'],
    ['no-restricted-classes', '<b className="bg-[#abc]" />'],
    ['no-restricted-classes', '<b className="font-[510]" />'],
    ['no-restricted-classes', '<b className="mt-7!" />'],
    ['no-restricted-classes', '<b className="[&_svg]:mt-7" />'],
    ['no-restricted-classes', '<b className="active:opacity-50" />'],
    ['no-restricted-classes', '<b className="transition-all" />'],
    ['no-restricted-syntax', '<b className={lookOf(row)} />'],
    ['no-restricted-syntax', '<b className={UI_ROW} />'],
    ['no-restricted-syntax', '<b className={UI_ROW[size]} />'],
    ['no-restricted-syntax', '<b className={isOpen ? UI_ROW : undefined} />'],
    ['no-restricted-syntax', '<b className={`flex ${row}`} />'],
    ['no-restricted-syntax', "<b className={uiLooks('flex', isOpen && row)} />"],
    ['no-restricted-syntax', "<b className={['flex', row].join(' ')} />"],
    ['no-restricted-syntax', 'uiDressed(as, lookOf(row), children)\n'],
    ['no-restricted-syntax', "cloneElement(as, { className: 'flex' })\n"],
    ['no-restricted-syntax', "export const row = (): void => {\n  box.className = 'flex'\n}\n"],
    [
      'no-restricted-syntax',
      '<b className="relative z-1 order-1 mt-7 flex h-20 w-56 flex-1 flex-col items-center justify-center gap-8 truncate rounded-card border bg-soft px-20 py-14 text-center text-14 leading-1 font-650 tracking-10 text-label opacity-40" />',
    ],
  ])('%s: %s', async ([rule, code], { lint }) => {
    expect((await lint(code)).rules).toContain(rule)
  })
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('classes that stay', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    '<b className="group mt-section rounded-card bg-soft px-edge move-control pressed:scale-97 wide:mt-20" />',
    '<b className="react-loading-skeleton mt-7" />',
    '<b className="mt-group pt-rail" />',
    "<b className={uiLooks('mt-7', isOpen && isWide && 'flex', UI_ROW_LOOKS[look], frame.props.className)} />",
    "<b className={isUp || isWide ? 'mt-7' : undefined} />",
    "export const UI_ROW_ICONS = { plain: 'gone-row' } as const\n",
  ])('%s', async (code, { lint }) => {
    expect(await lint(code)).toEqual({ rules: [], text: code })
  })
})
