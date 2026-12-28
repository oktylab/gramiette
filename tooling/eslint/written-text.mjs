// The same in every language: names of things, web addresses, units.
const NAME = /^(Nutri-Score|NOVA|OK|g\/kg|(https?:\/\/)?[\w…-]+(\.[\w-]+)*[./][\w…./-]*)$/
const READ = new Set(['title', 'label', 'placeholder', 'aria-label', 'alt', 'subtitle'])
const isWords = (text) => /\p{L}{2,}/u.test(text) && !NAME.test(text.trim())

export default {
  meta: {
    type: 'problem',
    schema: [],
    messages: { written: "Put this text into the feature's messages.ts, in both languages: {{text}}" },
  },
  create(context) {
    const check = (node, text) => {
      if (isWords(text)) context.report({ node, messageId: 'written', data: { text: text.trim().slice(0, 40) } })
    }
    return {
      JSXText: (node) => check(node, node.value),
      JSXAttribute(node) {
        const name = node.name.type === 'JSXIdentifier' ? node.name.name : ''
        if (READ.has(name) && node.value?.type === 'Literal') check(node, String(node.value.value))
      },
    }
  },
}
