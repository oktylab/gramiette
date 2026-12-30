const DASH = /[\u2012-\u2015]/
const ALONE = /^\s*[-\u2212]\s*$/
const VALUES = new Set(['JSXExpressionContainer', 'JSXAttribute', 'LogicalExpression', 'ConditionalExpression'])

export default {
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      dash: 'No dash: show 0, an estimate or nothing for a missing value, and write a span as "3 to 5" (docs/guides/screens.md, rule 8)',
    },
  },
  create(context) {
    const isScreen = context.filename.endsWith('.tsx')
    const check = (node, text, isValue) => {
      if (DASH.test(text) || (isScreen && isValue && ALONE.test(text))) context.report({ node, messageId: 'dash' })
    }
    return {
      JSXText: (node) => check(node, node.value, true),
      TemplateElement: (node) => check(node, node.value.cooked ?? '', false),
      Literal(node) {
        if (typeof node.value === 'string') check(node, node.value, VALUES.has(node.parent.type))
      },
    }
  },
}
