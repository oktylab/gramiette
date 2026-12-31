import type { KnipConfig } from 'knip'

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
const config: KnipConfig = {
  entry: [
    'src/app/**/{page,layout,error,not-found,loading,template,manifest}.{ts,tsx}',
    'src/backend/entrypoints/worker/worker.ts',
    'src/frontend/services/mark/mark.ts',
    'tooling/draw/config/image.ts',
    'tests/**/*.test.ts',
    'tests/sim/energy-bench.ts',
  ],
  project: ['src/**/*.{ts,tsx,css}', 'tests/**/*.ts', 'tooling/**/*.ts'],
  vitest: { config: 'tooling/settings/vitest.config.ts' },
  drizzle: { config: 'tooling/settings/drizzle.config.ts' },
  eslint: { config: 'eslint.config.mjs' },
  ignoreExportsUsedInFile: { interface: true, type: true },
  ignoreIssues: { 'tests/plugins/conventions/asked.ts': ['exports'], 'src/shared/enums/*.ts': ['types'] },
  ignoreDependencies: ['country-flag-icons', 'prettier'],
}

////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
////////////////////////////////////////////////////////////////////////////////////////////////////////////////////////
export default config
