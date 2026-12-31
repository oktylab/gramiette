import { writtenText } from '../../../../tooling/eslint/rules/written-text'
import { ruleTester } from './ruleTester'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
ruleTester.run('written-text', writtenText, {
  valid: [
    { code: "<p>{t('today.empty')}</p>", filename: 'a.tsx' },
    { code: '<p>NOVA</p>', filename: 'a.tsx' },
    { code: '<p>· 5 g</p>', filename: 'a.tsx' },
    { code: '<a title="www.example.org/a">1</a>', filename: 'a.tsx' },
  ],
  invalid: [
    {
      code: '<p>Nothing yet</p>',
      filename: 'a.tsx',
      errors: [{ messageId: 'written', data: { text: 'Nothing yet' } }],
    },
    { code: '<img alt="A bowl" />', filename: 'a.tsx', errors: [{ messageId: 'written' }] },
  ],
})
