import { defineConfig, globalIgnores } from 'eslint/config'
import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTs from 'eslint-config-next/typescript'
import jsxA11y from 'eslint-plugin-jsx-a11y'

const PARENT_IMPORT_MESSAGE =
  'Parent-relative imports are forbidden: use the "@/..." alias (see nextjs-conventions.md).'
const SUBFOLDER_IMPORT_MESSAGE =
  '"./" is only for a sibling file; importing from a sub-folder goes through the "@/..." alias.'

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  // reason: eslint-config-next already registers the jsx-a11y plugin; re-registering it
  // through flatConfigs.strict would redefine the plugin, so only its rules are layered on top.
  { rules: jsxA11y.flatConfigs.strict.rules },
  {
    files: ['src/**/*.{ts,tsx}', 'tests/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            { group: ['../*', '../**', '@/../*', '@/../**'], message: PARENT_IMPORT_MESSAGE },
            { group: ['./*/**'], message: SUBFOLDER_IMPORT_MESSAGE },
          ],
        },
      ],
      '@typescript-eslint/no-explicit-any': 'error',
    },
  },
  // reason: everything the server reports goes through the `Logger` port, so the team reads one
  // JSON shape in the logs; its console implementation is the only place allowed to print.
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/infrastructure/logging/console-logger.ts'],
    rules: { 'no-console': 'error' },
  },
  globalIgnores([
    '.next/**',
    'out/**',
    'build/**',
    'coverage/**',
    'playwright-report/**',
    'test-results/**',
    'next-env.d.ts',
    'src/infrastructure/persistence/prisma/generated/**',
  ]),
])
