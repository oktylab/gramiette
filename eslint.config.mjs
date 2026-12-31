import { tsImport } from 'tsx/esm/api'

const { allScopes } = await tsImport('./tooling/eslint/scopes/all.ts', import.meta.url)

export default allScopes()
