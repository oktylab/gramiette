import path from 'node:path'

// What Next reads by its name from the file of a page.
const OF_NEXT = /^(metadata|viewport|dynamicParams|generateStaticParams)$/
const HOOK = /^use[A-Z]/
const COMPONENT = /^[A-Z][a-z]/
const PIECE = /^React(Element|Node)\b/
const MOST_HOOKS = 7

const inner = (node) => (node.type.startsWith('Export') && node.declaration ? node.declaration : node)
const isFunction = (node) => /^(Arrow)?Function/.test(node?.type ?? '')

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
// The names a statement gives, each with what kind of thing it is.
function named(statement) {
  const node = inner(statement)
  if (node.type === 'FunctionDeclaration') return [{ node, name: node.id?.name ?? '', value: node }]
  if (node.type !== 'VariableDeclaration') return []
  return node.declarations.map(({ id, init }) => ({ node, name: id.name ?? '', value: init }))
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function kindOf({ name, value }) {
  if (HOOK.test(name)) return 'hook'
  if (COMPONENT.test(name) && (isFunction(value) || value?.type === 'CallExpression')) return 'component'
  return isFunction(value) ? 'function' : 'constant'
}

export default {
  meta: {
    type: 'suggestion',
    schema: [],
    messages: {
      constant: 'Only one {{thing}} and its types stand in this file. Move {{name}} to {{base}}.const.ts beside it.',
      function: 'Only one {{thing}} and its types stand in this file. Give {{name}} a file of its name beside it.',
      second: 'One {{thing}} per file: give {{name}} a file of its own.',
      file: 'This file holds {{name}}: call both the same.',
      props: 'Call these {{name}}Props, after the component they are for.',
      answer: 'A component answers ReactElement, or ReactElement | null.',
      piece: '{{name}} draws a piece of the screen: make it a component in a file of its own.',
      hooks: '{{name}} calls {{count}} hooks, {{most}} are the most: give what belongs together a hook of its own.',
      value: 'A .const.ts holds constants only: give {{name}} a file of its own.',
    },
  },
  create(context) {
    const file = path.basename(context.filename)
    const base = file.replace(/(\.const)?\.tsx?$/, '')
    const isConst = file.includes('.const.')
    const isOfNext = context.filename.includes('/src/app/')
    const thing = file.endsWith('.tsx') && !HOOK.test(base) ? 'component' : 'hook'
    if (!isConst && thing === 'hook' && !HOOK.test(base)) return {}

    const holdsConstants = (units) => {
      for (const { node, name, value } of units) {
        if (isFunction(value)) context.report({ node, messageId: 'value', data: { name } })
      }
    }

    const count = (component) => {
      const { name, value } = component
      const calls = context.sourceCode.getText(value).match(/\buse[A-Z]\w*(<[^()]*>)?\(/g) ?? []
      if (calls.length <= MOST_HOOKS) return
      context.report({
        node: component.node,
        messageId: 'hooks',
        data: { name, count: calls.length, most: MOST_HOOKS },
      })
    }

    return {
      Program({ body }) {
        const units = body.flatMap(named).filter(({ name }) => !(isOfNext && OF_NEXT.test(name)))
        if (isConst) return holdsConstants(units)
        const [main, ...more] = units.filter((unit) => kindOf(unit) === thing)
        for (const { node, name } of more) context.report({ node, messageId: 'second', data: { thing, name } })
        for (const unit of units) {
          const kind = kindOf(unit)
          if (kind === thing) continue
          const messageId = kind === 'constant' ? 'constant' : 'function'
          context.report({ node: unit.node, messageId, data: { thing, base, name: unit.name || 'this' } })
        }
        if (!main) return
        if (!isOfNext && main.name !== base) {
          context.report({ node: main.node, messageId: 'file', data: { name: main.name } })
        }
        if (thing === 'hook') return
        const answer = main.value.returnType?.typeAnnotation
        if (answer && context.sourceCode.getText(answer) === 'ReactNode') {
          context.report({ node: answer, messageId: 'answer' })
        }
        count(main)
      },
      ':matches(TSInterfaceDeclaration, TSTypeAliasDeclaration)[id.name="Props"]': (node) =>
        context.report({ node: node.id, messageId: 'props', data: { name: base } }),
      // a function with a name inside a component, that answers what a component does
      'BlockStatement > :matches(FunctionDeclaration, VariableDeclaration)'(node) {
        for (const { name, value } of named(node)) {
          const answer = isFunction(value) && value.returnType?.typeAnnotation
          if (thing !== 'component' || !answer || !PIECE.test(context.sourceCode.getText(answer))) continue
          context.report({ node, messageId: 'piece', data: { name } })
        }
      },
    }
  },
}
