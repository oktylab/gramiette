import type { Fixed } from '@/shared/core/fixed'
import type { TSESLint } from '@typescript-eslint/utils'
import {
  MatcherType,
  SelectorKind,
  type SelectorMatcher,
  type Settings,
} from 'eslint-plugin-better-tailwindcss/api/types'
import { ROOT } from '../../system/config/paths'
import type { RefusedSyntax } from './syntax'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const STRINGS: readonly SelectorMatcher[] = [{ type: MatcherType.String }]

const TABLES: readonly SelectorMatcher[] = [...STRINGS, { type: MatcherType.ObjectValue }]

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const CLASS_SETTINGS: Settings = {
  cwd: ROOT,
  entryPoint: 'src/frontend/styles/globals.css',
  detectComponentClasses: true,
  rootFontSize: 16,
  messageStyle: 'raw',
  selectors: {
    extends: [
      { kind: SelectorKind.Attribute, name: '^.+ClassName$', match: [...STRINGS] },
      { kind: SelectorKind.Callee, name: '^uiLooks$', match: [...STRINGS] },
      { kind: SelectorKind.Callee, name: '^uiDressed$', targetArgument: 1, match: [...STRINGS] },
      { kind: SelectorKind.Variable, name: '^([A-Z][A-Z0-9_]*_LOOKS?|looks?)$', match: [...TABLES] },
    ],
  },
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const REFUSED_CLASSES = [
  {
    pattern: String.raw`\[[^\]]*(#[0-9a-fA-F]{3}|(rgb|hsl|oklch)a?\()|\[([\d.]+m?s|[1-9]\d0)\]|\b(duration|delay)-\d`,
    message: 'A colour, a time and a weight have a token in globals.css: name that.',
  },
  { pattern: '^([^[]*:)?!|!$', message: 'No class is forced: let one string alone set what it sets.' },
  {
    pattern: String.raw`\[&`,
    message: 'Write it on the element it means: no class reaches into what the element holds.',
  },
  {
    pattern: String.raw`(^|:)active:`,
    message: 'What a press looks like is said once, in globals.css: use the variant pressed.',
  },
  {
    pattern: String.raw`(^|:)transition(-all)?$`,
    message: 'Name what moves: a move-* token, or the one property that changes.',
  },
] as const

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const CLASS_RULES: TSESLint.FlatConfig.Rules = {
  'better-tailwindcss/enforce-consistent-class-order': 'error',
  'better-tailwindcss/enforce-consistent-variant-order': 'error',
  'better-tailwindcss/enforce-canonical-classes': 'error',
  'better-tailwindcss/no-unknown-classes': ['error', { ignore: ['^mark$'] }],
  'better-tailwindcss/no-conflicting-classes': 'error',
  'better-tailwindcss/no-concatenated-classes': 'error',
  'better-tailwindcss/no-duplicate-classes': 'error',
  'better-tailwindcss/no-deprecated-classes': 'error',
  'better-tailwindcss/no-unnecessary-whitespace': 'error',
  'better-tailwindcss/no-restricted-classes': ['error', { restrict: REFUSED_CLASSES }],
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const NAMED = '/^(looks?|className|undefined|[A-Z][A-Z0-9_]*_LOOKS?)$/'

const HIDDEN = `:matches(Identifier[name!=${NAMED}], CallExpression[callee.name!="uiLooks"], MemberExpression[property.name!=${NAMED}][object.name!=${NAMED}])`

const WORN = 'JSXAttribute[name.name=/^class(Name)?$|ClassName$/]'

const DRESSED = `:matches(${WORN}, Property[key.name="className"], CallExpression[callee.name="uiLooks"])`

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const CHOSEN =
  ':matches(ConditionalExpression > .consequent, ConditionalExpression > .alternate, LogicalExpression[operator="&&"]:not(ConditionalExpression > .test, LogicalExpression > .left) > .right, TemplateLiteral > .expressions)'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const UNSEEN =
  'ESLint cannot see these classes: write them in className, join them with uiLooks, or name them _LOOK or _LOOKS in config.'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const TOO_LONG = String.raw`/^\s*(\S+\s+){24}\S/`

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export const LOOKS: Fixed<RefusedSyntax[]> = [
  { selector: `${WORN} > JSXExpressionContainer > ${HIDDEN}`, message: UNSEEN },
  { selector: `CallExpression[callee.name="uiLooks"] > .arguments${HIDDEN}`, message: UNSEEN },
  { selector: `CallExpression[callee.name="uiDressed"] > ${HIDDEN}:nth-child(2)`, message: UNSEEN },
  { selector: `${DRESSED} ${CHOSEN}${HIDDEN}`, message: UNSEEN },
  {
    selector: `:matches(Property[key.name="className"] > .value, AssignmentExpression[left.property.name="className"] > .right):matches(Literal, TemplateLiteral, ConditionalExpression, LogicalExpression, ${HIDDEN})`,
    message: UNSEEN,
  },
  {
    selector: `:matches(${DRESSED}, VariableDeclarator[id.name=/^looks?$|_LOOKS?$/]) :matches(Literal[value=${TOO_LONG}], TemplateElement[value.raw=${TOO_LONG}])`,
    message: 'A string has 24 classes at most: this is two elements, or a table of looks.',
  },
]
