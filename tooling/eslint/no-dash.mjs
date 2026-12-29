// En and em dashes and their kin. A true minus in front of a number is none of them.
const DASH = /[\u2012-\u2015]/
const ALONE = /^\s*[-\u2212]\s*$/
// Where a text stands for a value; a sign that is put before a number stands elsewhere.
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
