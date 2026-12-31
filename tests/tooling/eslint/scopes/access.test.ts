import { ESLint, type Linter } from 'eslint'
import vitals from 'eslint-config-next/core-web-vitals'
import { describe, expect, it as base } from 'vitest'
import { z } from 'zod'
import { FORM } from '../../../../tooling/eslint/config/syntax'
import { accessScopes } from '../../../../tooling/eslint/scopes/access'
import { ownPlugin } from '../../../../tooling/eslint/scopes/own'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const it = base.extend('refusals', { scope: 'file' }, () => {
  const named = { files: ['**/*.tsx'], rules: { 'no-restricted-syntax': ['error', ...FORM] } }
  const scopes = [...vitals, { plugins: { own: ownPlugin() } }, ...accessScopes(), named]
  const eslint = new ESLint({
    overrideConfigFile: true,
    overrideConfig: z.custom<Linter.Config[]>().parse(scopes),
  })
  return async (page: string, file = 'src/frontend/components/A.tsx'): Promise<unknown[]> => {
    const results = await eslint.lintText(`export const A = (props) => ${page}`, { filePath: file })
    const rules = results.flatMap(({ messages }) => messages.map(({ ruleId }) => ruleId ?? 'not read'))
    return rules.filter((rule) => !rule.startsWith('react/')).map((rule) => rule.split('/').at(-1))
  }
})

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
describe('what a component may not be written like', () => {
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['a sheet without a title', '<UiSheet isOpen onClose={props.close}>Rice</UiSheet>', 'no-restricted-syntax'],
    ['a button without a name', '<UiButton onClick={props.go} />', 'control-has-associated-label'],
    ['a sign alone in a button', '<button type="button"><svg /></button>', 'control-has-associated-label'],
    ['an empty title', '<h2 />', 'heading-has-content'],
    ['an empty link', '<UiPageLink href="/a" />', 'anchor-has-content'],
    ['a picture nobody describes', '<Image src="/a.png" />', 'alt-text'],
    ['a role nobody knows', '<p role="buton">Add</p>', 'aria-role'],
    ['a misspelt attribute', '<p aria-labeled="a">Add</p>', 'aria-props'],
    ['an attribute its role does not have', '<h2 aria-checked>Add</h2>', 'role-supports-aria-props'],
    ['a label without a field', '<label>Name</label>', 'label-has-associated-control'],
    ['a page without a language', '<html>{props.children}</html>', 'html-has-lang'],
    ['a tap only a finger can make', '<div onClick={props.go}>Add</div>', 'click-events-have-key-events'],
    ['a field that takes the focus by itself', '<input autoFocus />', 'no-autofocus'],
  ] as const)('%s', async ([, page, rule], { refusals }) => {
    expect(await refusals(page)).toContain(rule)
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it.for([
    ['a sheet named by what is in it', '<UiSheet isOpen labelledBy="a"><h3 id="a">Rice</h3></UiSheet>'],
    ['a frame the component fills', '<UiIconButton as={<button type="button" />} label="Close" />'],
    ['a frame given as one of two', '<UiHeader heading={props.isBig ? <h1 /> : <h2 />} />'],
    ['a link whose words come with its props', '<a {...props} />'],
    ['a shade that only catches a tap', '<div aria-hidden onClick={props.close} />'],
  ])('and has nothing against %s', async ([, page = ''], { refusals }) => {
    expect(await refusals(page)).toEqual([])
  })

  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  //////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
  it('lets the two shared fields take the focus', async ({ refusals }) => {
    expect(await refusals('<input autoFocus />', 'src/frontend/components/ui/field/UiSearchField.tsx')).toEqual([])
  })
})
