const isTransaction = (node) => {
  const call = node.parent
  return (
    call?.type === 'CallExpression' &&
    call.arguments.includes(node) &&
    call.callee.type === 'MemberExpression' &&
    call.callee.property.name === 'transaction'
  )
}

export default {
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      outer:
        'Inside a transaction use {{tx}}, not this: this.{{member}} asks outside it, and with one connection on ' +
        'the phone that question waits for ever.',
    },
  },
  create(context) {
    const inside = []
    return {
      ArrowFunctionExpression(node) {
        if (isTransaction(node)) inside.push(node.params[0]?.name ?? 'the given scope')
      },
      'ArrowFunctionExpression:exit'(node) {
        if (isTransaction(node)) inside.pop()
      },
      ThisExpression(node) {
        if (!inside.length) return
        const data = { tx: inside.at(-1), member: node.parent.property?.name ?? '' }
        context.report({ node, messageId: 'outer', data })
      },
    }
  },
}
