import { noDash } from '../../../../tooling/eslint/rules/no-dash'
import { ruleTester } from './ruleTester'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
ruleTester.run('no-dash', noDash, {
  valid: [
    { code: "const span = '3 Nov to 29 Dec'", filename: 'a.ts' },
    { code: "const id = 'body-weight'", filename: 'a.ts' },
    { code: "const joint = isLong ? '-' : ''", filename: 'a.ts' },
    { code: "const text = '\u2212' + size", filename: 'a.tsx' },
    { code: '<p>{kcal ?? 0}</p>', filename: 'a.tsx' },
  ],
  invalid: [
    { code: "const span = '3\u20135'", filename: 'a.ts', errors: [{ messageId: 'dash' }] },
    { code: "const text = 'Bread \u2014 200 g'", filename: 'a.ts', errors: [{ messageId: 'dash' }] },
    { code: 'const span = `${from}\u2013${to}`', filename: 'a.ts', errors: [{ messageId: 'dash' }] },
    { code: '<p>\u2014</p>', filename: 'a.tsx', errors: [{ messageId: 'dash' }] },
    { code: '<p>-</p>', filename: 'a.tsx', errors: [{ messageId: 'dash' }] },
    { code: "<p>{kcal ?? '-'}</p>", filename: 'a.tsx', errors: [{ messageId: 'dash' }] },
    { code: "<p>{isKnown ? kcal : '\u2212'}</p>", filename: 'a.tsx', errors: [{ messageId: 'dash' }] },
    { code: '<input placeholder="-" />', filename: 'a.tsx', errors: [{ messageId: 'dash' }] },
  ],
})
