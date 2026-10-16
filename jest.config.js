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

module.exports = createJestConfig(config)
