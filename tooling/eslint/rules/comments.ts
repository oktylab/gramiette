import type { TSESLint } from '@typescript-eslint/utils'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const comments: TSESLint.RuleModule<'comment' | 'reason'> = {
  meta: {
    type: 'suggestion',
    schema: [],
    messages: {
      comment: 'No comments: let the name say it, and write a reason into the guide of this folder.',
      reason: 'A rule is only switched off for a reason: write "-- why" behind it.',
    },
  },
  defaultOptions: [],
  create: (context) => ({
    Program(): void {
      for (const node of context.sourceCode.getAllComments()) {
        if (node.type === 'Line' && /^\/{20,}$/.test(node.value)) continue
        if (!/^\s*(eslint-|@ts-expect-error|@vitest-environment|prettier-ignore)/.test(node.value))
          context.report({ node, messageId: 'comment' })
        else if (/^\s*eslint-/.test(node.value) && !node.value.includes(' -- ')) {
          context.report({ node, messageId: 'reason' })
        }
      }
    },
  }),
}
