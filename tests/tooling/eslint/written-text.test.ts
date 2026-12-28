import writtenText from '../../../tooling/eslint/written-text.mjs'
import { ruleTester } from './ruleTester'

const jsx = (code: string): { code: string; filename: string } => ({ code, filename: 'a.tsx' })

ruleTester.run('written-text', writtenText, {
  valid: [
    jsx("<p>{t('today.empty')}</p>"),
    jsx('<p>NOVA</p>'),
    jsx('<p>· 5 g</p>'),
    jsx('<a title="www.example.org/a">1</a>'),
  ],
  invalid: [
    { ...jsx('<p>Nothing yet</p>'), errors: [{ messageId: 'written', data: { text: 'Nothing yet' } }] },
    { ...jsx('<img alt="A bowl" />'), errors: [{ messageId: 'written' }] },
  ],
})
