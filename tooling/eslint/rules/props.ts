import type { TSESLint, TSESTree } from '@typescript-eslint/utils'
import path from 'node:path'
import { CONTROLS, EVENT_WORDS, PROPS } from '../config/props'
import { drawnIn } from '../readers/drawnIn'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
type Message = 'props' | 'many' | 'look' | 'boolean' | 'event' | 'answer' | 'word' | 'draws' | 'control'

type Context = Readonly<TSESLint.RuleContext<Message, []>>

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
interface Part {
  base: string
  main: TSESTree.FunctionDeclaration | undefined
  own: TSESTree.TSInterfaceDeclaration | undefined
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const props: TSESLint.RuleModule<Message> = {
  meta: {
    type: 'suggestion',
    schema: [],
    messages: {
      props:
        '{{name}}: write interface {{name}}Props above it and take it as its one parameter, also when it is empty.',
      many: '{{name}} takes {{count}} props, {{most}} are the most: what always comes together is one object.',
      look: '{{name}} lets every caller restyle the part: give it a prop that names the look, or let the caller put it in an element of its own.',
      boolean: '{{name}} is true or false: call it is…, has… or can….',
      event: '{{name}} tells what happened: call it on….',
      answer: '{{name}} answers a value: only what tells what happened is called on….',
      word: '{{name}}: the word for this is {{word}}.',
      draws: '{{name}} draws a {{word}}: let its name end in {{word}}.',
      control: '<{{tag}}> stands in components/ui only: use {{instead}}.',
    },
  },
  defaultOptions: [],
  create(context) {
    const isUi = context.filename.includes('src/frontend/components/ui/')
    return {
      Program: (program) => {
        const part = partOf(program, path.basename(context.filename).replace(/\.tsx$/, ''))
        checkProps(context, part)
        checkEnding(context, part, isUi)
      },
      JSXOpeningElement: (node) => {
        const tag = node.name.type === 'JSXIdentifier' ? node.name.name : ''
        const instead = CONTROLS.get(tag)
        if (!isUi && instead) context.report({ node, messageId: 'control', data: { tag, instead } })
      },
    }
  },
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function partOf(program: TSESTree.Program, base: string): Part {
  const parts = program.body.map((node) => (node.type === 'ExportNamedDeclaration' && node.declaration) || node)
  return {
    base,
    main: parts.filter((node) => node.type === 'FunctionDeclaration').find(({ id }) => id?.name === base),
    own: parts.filter((node) => node.type === 'TSInterfaceDeclaration').find(({ id }) => id.name === `${base}Props`),
  }
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function checkProps(context: Context, { base, main, own }: Part): void {
  const members = own?.body.body ?? []
  for (const member of members) checkMember(context, member)
  if (own && members.length > PROPS.most) {
    context.report({ node: own, messageId: 'many', data: { name: base, count: members.length, most: PROPS.most } })
  }
  if (!main?.id) return
  if (!own || main.params.length !== 1 || !takesProps(main, `${base}Props`))
    context.report({ node: main.id, messageId: 'props', data: { name: base } })
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function takesProps({ params: [first], typeParameters }: TSESTree.FunctionDeclaration, name: string): boolean {
  const type = first && 'typeAnnotation' in first ? first.typeAnnotation?.typeAnnotation : undefined
  if (type?.type !== 'TSTypeReference' || (type.typeArguments && !typeParameters)) return false
  return type.typeName.type === 'Identifier' && type.typeName.name === name
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function checkMember(context: Context, member: TSESTree.TypeElement): void {
  if (member.type !== 'TSPropertySignature' || member.key.type !== 'Identifier') return
  const { name } = member.key
  const type = plain(member.typeAnnotation?.typeAnnotation)
  const report = (messageId: Message, word = ''): void =>
    context.report({ node: member, messageId, data: { name, word } })
  if (name === 'className' || name === 'style') return report('look')
  if (type?.type === 'TSBooleanKeyword' && !/^(is|has|can)[A-Z]/.test(name)) return report('boolean')
  if (type?.type === 'TSFunctionType') checkFunction(context, name, type, report)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function checkFunction(
  context: Context,
  name: string,
  type: TSESTree.TSFunctionType,
  report: (messageId: Message, word?: string) => void,
): void {
  const answer = type.returnType ? context.sourceCode.getText(type.returnType.typeAnnotation) : ''
  const isEvent = /^(void|Promise<(void|unknown)>)$/.test(answer)
  if (isEvent && !/^on[A-Z]/.test(name)) return report('event')
  if (!isEvent && /^on[A-Z]/.test(name) && !/\bvoid\b/.test(answer)) return report('answer')
  const word = EVENT_WORDS.get(name)
  if (word && !PROPS.passedOn.test(name)) report('word', word)
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function plain(type: TSESTree.TypeNode | undefined): TSESTree.TypeNode | undefined {
  if (type?.type !== 'TSUnionType') return type
  const parts = type.types.filter(({ type: kind }) => !/^TS(Undefined|Null)Keyword$/.test(kind))
  return parts.length === 1 ? parts[0] : type
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
function checkEnding(context: Context, { base, main }: Part, isUi: boolean): void {
  if (!main?.id) return
  const words = drawnIn(main.body).map((tag) => PROPS.kinds.exec(tag.replace(PROPS.owner, ''))?.[1])
  const [word] = words
  if (!word || words.some((one) => base.endsWith(one ?? '-')) || (isUi && base.includes(word))) return
  context.report({ node: main.id, messageId: 'draws', data: { name: base, word } })
}
