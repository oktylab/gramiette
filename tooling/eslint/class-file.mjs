import path from 'node:path'

const inner = (node) => (node.type.startsWith('Export') && node.declaration ? node.declaration : node)

export default {
  meta: {
    type: 'suggestion',
    schema: [{ type: 'object', properties: { suffixes: { type: 'array', items: { type: 'string' } } } }],
    messages: {
      beside:
        'Only the class stands in this file. Move this {{what}}: a value list or type to src/domain, a number to ' +
        'src/config, a calculation to src/rules, a helper of this class into the class as a private method.',
      two: 'One class per file: give {{name}} a file of its own.',
      name: 'The file is called {{file}}, the class {{name}}: call both {{wanted}}.',
      suffix: 'A class of this folder ends in {{suffixes}}, not {{name}}.',
    },
  },
  create(context) {
    const suffixes = context.options[0]?.suffixes ?? ['']
    const file = path.basename(context.filename, '.ts')
    return {
      Program(program) {
        const units = program.body.filter((n) => n.type !== 'ImportDeclaration')
        const classes = units.map(inner).filter((n) => n.type === 'ClassDeclaration')
        for (const node of units) {
          const unit = inner(node)
          if (unit.type === 'ClassDeclaration') continue
          const what = unit.type.replace(/Declaration|TS/g, '').toLowerCase()
          context.report({ node, messageId: 'beside', data: { what } })
        }
        for (const extra of classes.slice(1)) {
          context.report({ node: extra, messageId: 'two', data: { name: extra.id?.name } })
        }
        const [first] = classes
        if (!first?.id) return
        const { name } = first.id
        if (!suffixes.some((suffix) => name.endsWith(suffix))) {
          context.report({ node: first.id, messageId: 'suffix', data: { name, suffixes: suffixes.join(' or ') } })
        } else if (name !== file) {
          context.report({ node: first.id, messageId: 'name', data: { file, name, wanted: name } })
        }
      },
    }
  },
}
