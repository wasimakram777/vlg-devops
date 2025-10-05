/** @type {import('eslint').Linter.Config} */
module.exports = {
  root: true,
  env: { browser: true, node: true, es2023: true },
  extends: [
    'eslint:recommended',
    'plugin:vue/vue3-recommended',
    'plugin:@typescript-eslint/recommended',
    'plugin:nuxt/recommended', // Nuxt macros & auto-imports
    'prettier',
  ],
  // Parse .vue SFCs and delegate <script> blocks to TS parser
  parser: 'vue-eslint-parser',
  parserOptions: {
    parser: '@typescript-eslint/parser',
    ecmaVersion: 'latest',
    sourceType: 'module',
    extraFileExtensions: ['.vue'],
  },
  plugins: ['vue', '@typescript-eslint', 'unused-imports'],

  overrides: [
    // Ensure standalone .ts/.tsx use the TS parser as well
    {
      files: ['**/*.ts', '**/*.tsx'],
      parser: '@typescript-eslint/parser',
    },
    // Vitest tests: define globals explicitly (avoids circular/env issues)
    {
      files: ['**/*.{test,spec}.{js,ts,jsx,tsx}'],
      plugins: ['vitest'],
      parser: '@typescript-eslint/parser',
      globals: {
        describe: 'readonly',
        it: 'readonly',
        test: 'readonly',
        expect: 'readonly',
        vi: 'readonly',
        beforeAll: 'readonly',
        afterAll: 'readonly',
        beforeEach: 'readonly',
        afterEach: 'readonly',
      },
      rules: {
        'vitest/no-focused-tests': 'error',
        'vitest/no-identical-title': 'error',
      },
    },
  ],

  // Nuxt/your-project globals so ESLint doesn’t flag them as undefined
  globals: {
    defineNuxtConfig: 'readonly',
    useRuntimeConfig: 'readonly',
    definePageMeta: 'readonly',
    useAsyncData: 'readonly',
    useFetch: 'readonly',
    useRoute: 'readonly',
    useState: 'readonly',
    useApi: 'readonly', // your auto-imported composable
  },

  rules: {
    'vue/multi-word-component-names': 'off',

    // Prefer unused-imports (nicer DX). Allow "_" prefix to intentionally ignore.
    'unused-imports/no-unused-vars': [
      'warn',
      { varsIgnorePattern: '^_', argsIgnorePattern: '^_' },
    ],
    '@typescript-eslint/no-unused-vars': [
      'warn',
      { varsIgnorePattern: '^_', argsIgnorePattern: '^_' },
    ],

    // Noisy for Nuxt configs; safe to disable
    'node/prefer-global/process': 'off',
  },

  ignorePatterns: ['.nuxt/', '.output/', 'dist/', 'node_modules/'],
};
