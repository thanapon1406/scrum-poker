const nextJest = require('next/jest')

const createJestConfig = nextJest({
  // Provide the path to your Next.js app to load next.config.js and .env files
  dir: './',
})

/** @type {import('jest').Config} */
const config = {
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  // Only pick up unit tests; E2E specs live in test/e2e and run via Playwright
  testMatch: ['<rootDir>/test/unit/**/*.test.{js,jsx,ts,tsx}'],
  // @faker-js/faker v10 is ESM-only; handled below once next/jest has merged
  // its own ignore patterns.
  transformIgnorePatterns: [],
  moduleNameMapper: {
    // next/jest does not register tsconfig paths as a runtime resolver mapping,
    // which breaks jest.mock() calls that use the '@/' alias.
    '^@/(.*)$': '<rootDir>/$1',
    // nanoid v5 is ESM-only and next/jest forces /node_modules/ to stay
    // untransformed, so swap in a CJS-compatible shim.
    '^nanoid$': require.resolve('./test/mocks/nanoid.js'),
  },
  clearMocks: true,
  collectCoverageFrom: [
    'app/**/*.{ts,tsx}',
    'components/**/*.{ts,tsx}',
    'lib/**/*.ts',
    'services/**/*.ts',
  ],
  coveragePathIgnorePatterns: ['/node_modules/', '\\.next/', 'next-env\\.d\\.ts'],
}

module.exports = async () => {
  const jestConfig = await createJestConfig(config)()

  // Keep next/jest's transforms for Next internals, but let SWC transform
  // @faker-js/faker (ESM-only in v10) instead of skipping it.
  jestConfig.transformIgnorePatterns = [
    '/node_modules/(?!.pnpm)(?!(geist|next/dist/client|next/dist/shared/lib|next/src/client|next/src/shared/lib|@faker-js/faker)/)',
    '^.+\\.module\\.(css|sass|scss)$',
  ]

  return jestConfig
}
