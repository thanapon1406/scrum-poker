import nextVitals from 'eslint-config-next/core-web-vitals'

const config = [
  ...nextVitals,
  {
    rules: {
      // Data-loading effects intentionally set state; this experimental rule is
      // too strict for the existing data-fetching pattern in this codebase.
      'react-hooks/set-state-in-effect': 'off',
    },
  },
  {
    files: ['test/e2e/**/*.ts'],
    rules: {
      // Playwright's fixture `use()` is not a React hook.
      'react-hooks/rules-of-hooks': 'off',
    },
  },
  {
    ignores: [
      '.next/**',
      'node_modules/**',
      'coverage/**',
      'test-results/**',
      'playwright-report/**',
      'next-env.d.ts',
    ],
  },
]

export default config
