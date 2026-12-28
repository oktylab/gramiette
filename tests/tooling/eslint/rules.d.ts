declare module '*.mjs' {
  import type { Rule } from 'eslint'

  const rule: Rule.RuleModule
  export default rule
}
