import transactionScope from '../../../tooling/eslint/transaction-scope.mjs'
import { ruleTester } from './ruleTester'

const inClass = (body: string): string => `class A { a() { return ${body} } }`

ruleTester.run('transaction-scope', transactionScope, {
  valid: [
    inClass('this.transaction(async (tx) => tx.weights.all())'),
    inClass('this.weights.all().then(() => this.weights.all())'),
  ],
  invalid: [
    {
      code: inClass('this.transaction(async (tx) => { await tx.weights.all(); return this.weights.all() })'),
      errors: [{ messageId: 'outer', data: { tx: 'tx', member: 'weights' } }],
    },
    {
      code: inClass('this.transaction(async (tx) => [1].map(() => this.weights))'),
      errors: [{ messageId: 'outer' }],
    },
  ],
})
