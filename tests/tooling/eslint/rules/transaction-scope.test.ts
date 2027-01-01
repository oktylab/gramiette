import { transactionScope } from '../../../../tooling/eslint/rules/transaction-scope'
import { ruleTester } from './ruleTester'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
ruleTester.run('transaction-scope', transactionScope, {
  valid: [
    'class A { a() { return this.transaction(async (tx) => tx.weights.all()) } }',
    'class A { a() { return this.weights.all().then(() => this.weights.all()) } }',
  ],
  invalid: [
    {
      code: 'class A { a() { return this.transaction(async (tx) => { await tx.weights.all(); return this.weights.all() }) } }',
      errors: [{ messageId: 'outer', data: { tx: 'tx', member: 'weights' } }],
    },
    {
      code: 'class A { a() { return this.transaction(async (tx) => [1].map(() => this.weights)) } }',
      errors: [{ messageId: 'outer' }],
    },
  ],
})
