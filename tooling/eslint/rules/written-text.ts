import type { TSESLint, TSESTree } from '@typescript-eslint/utils'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const writtenText: TSESLint.RuleModule<'written'> = {
  meta: {
    type: 'problem',
    schema: [],
    messages: { written: "Put this text into the feature's messages.ts, in both languages: {{text}}" },
  },
  defaultOptions: [],
  create(context) {
    const check = (node: TSESTree.Node, text: string): void => {
      if (isWords(text)) context.report({ node, messageId: 'written', data: { text: text.trim().slice(0, 40) } })
    }
    return {
      JSXText: (node) => check(node, node.value),
      JSXAttribute: (node) => {
        const name = node.name.type === 'JSXIdentifier' ? node.name.name : ''
        const isRead = /^(title|label|placeholder|aria-label|alt|subtitle)$/.test(name)
        if (isRead && node.value?.type === 'Literal') check(node, String(node.value.value))
      },
    }
  },
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isWords(text: string): boolean {
  const isName = /^(Nutri-Score|NOVA|OK|g\/kg|(https?:\/\/)?[\w…-]+(\.[\w-]+)*[./][\w…./-]*)$/.test(text.trim())
  return !isName && /\p{L}{2,}/u.test(text)
}
