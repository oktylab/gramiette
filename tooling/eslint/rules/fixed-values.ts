import { isTypeReadonly } from '@typescript-eslint/type-utils'
import { AST_NODE_TYPES, ESLintUtils, type TSESLint, type TSESTree } from '@typescript-eslint/utils'
import { FIXED_BY_OTHERS } from '../config/fixedValues'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const fixedValues: TSESLint.RuleModule<'changes'> = {
  meta: {
    type: 'problem',
    schema: [],
    messages: {
      changes:
        'A setting never changes while the app runs, but {{name}} can: write as const behind it, or give it the ' +
        'type Fixed<…> of src/shared/core/fixed.ts.',
    },
  },
  defaultOptions: [],
  create(context) {
    const services = ESLintUtils.getParserServices(context)
    const options = { treatMethodsAsReadonly: true, allow: [...FIXED_BY_OTHERS] }
    const judge = ({ declarations }: TSESTree.VariableDeclaration): void => {
      for (const { id } of declarations) {
        if (isOfATool(context, id.typeAnnotation?.typeAnnotation)) continue
        if (isTypeReadonly(services.program, services.getTypeAtLocation(id), options)) continue
        context.report({ node: id, messageId: 'changes', data: { name: context.sourceCode.getText(id).split(':')[0] } })
      }
    }
    return {
      'Program > VariableDeclaration': judge,
      'Program > ExportNamedDeclaration > VariableDeclaration': judge,
    }
  },
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function isOfATool({ sourceCode }: TSESLint.RuleContext<'changes', []>, type?: TSESTree.TypeNode): boolean {
  if (type?.type !== AST_NODE_TYPES.TSTypeReference) return false
  let name = type.typeName
  while (name.type === AST_NODE_TYPES.TSQualifiedName) name = name.left
  const [from] = (name.type === AST_NODE_TYPES.Identifier && sourceCode.getScope(type).set.get(name.name)?.defs) || []
  const parent = from?.parent
  return parent?.type === AST_NODE_TYPES.ImportDeclaration && !/^(@\/|\.)/.test(parent.source.value)
}
