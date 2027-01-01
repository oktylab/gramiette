import type { TSESLint, TSESTree } from '@typescript-eslint/utils'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const transactionScope: TSESLint.RuleModule<'outer'> = {
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      outer:
        'Inside a transaction use {{tx}}, not this: this.{{member}} asks outside it, and with one connection on ' +
        'the phone that question waits for ever.',
    },
  },
  defaultOptions: [],
  create(context) {
    const inside: string[] = []
    return {
      ArrowFunctionExpression: (node) => {
        const [given] = node.params
        if (isTransaction(node)) inside.push(given?.type === 'Identifier' ? given.name : 'the given scope')
      },
      'ArrowFunctionExpression:exit': (node) => {
        if (isTransaction(node)) inside.pop()
      },
      ThisExpression: (node) => {
        const tx = inside.at(-1)
        const { parent } = node
        const member =
          parent.type === 'MemberExpression' && parent.property.type === 'Identifier' ? parent.property.name : ''
        if (tx) context.report({ node, messageId: 'outer', data: { tx, member } })
      },
    }
  },
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isTransaction(node: TSESTree.ArrowFunctionExpression): boolean {
  const { parent } = node
  if (parent.type !== 'CallExpression' || !parent.arguments.includes(node)) return false
  const { callee } = parent
  return (
    callee.type === 'MemberExpression' &&
    callee.property.type === 'Identifier' &&
    callee.property.name === 'transaction'
  )
}
