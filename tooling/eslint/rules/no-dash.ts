import type { TSESLint, TSESTree } from '@typescript-eslint/utils'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const noDash: TSESLint.RuleModule<'dash'> = {
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      dash: 'No dash: show 0, an estimate or nothing for a missing value, and write a span as "3 to 5" (docs/guides/design.md, "A missing value is never a dash")',
    },
  },
  defaultOptions: [],
  create(context) {
    const isScreen = context.filename.endsWith('.tsx')
    const check = (node: TSESTree.Node, text: string | null, isValue: boolean): void => {
      const isAlone = isScreen && isValue && /^\s*[-\u2212]\s*$/.test(text ?? '')
      if (isAlone || /[\u2012-\u2015]/.test(text ?? '')) context.report({ node, messageId: 'dash' })
    }
    return {
      JSXText: (node) => check(node, node.value, true),
      TemplateElement: (node) => check(node, node.value.cooked, false),
      Literal: (node) => {
        const isValue = /^(JSX(ExpressionContainer|Attribute)|(Logical|Conditional)Expression)$/.test(node.parent.type)
        const isKey = node.parent.type === 'Property' && node.parent.key === node
        if (typeof node.value === 'string' && !isKey) check(node, node.value, isValue)
      },
    }
  },
}
