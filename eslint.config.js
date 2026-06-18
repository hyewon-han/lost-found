import js from '@eslint/js'
import reactHooks from 'eslint-plugin-react-hooks'
import prettierConfig from 'eslint-config-prettier'

export default [
  { ignores: ['dist', 'functions'] },
  {
    ...js.configs.recommended,
    files: ['**/*.{js,jsx}'],
    plugins: { 'react-hooks': reactHooks },
    rules: {
      ...reactHooks.configs.recommended.rules,
      ...prettierConfig.rules,
      'no-unused-vars': ['warn', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
      'no-console': ['warn', { allow: ['error', 'warn'] }],
    },
    languageOptions: {
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: {
        window: 'readonly', document: 'readonly', console: 'readonly',
        URL: 'readonly', Notification: 'readonly', localStorage: 'readonly',
        fetch: 'readonly', Date: 'readonly', Math: 'readonly',
        setTimeout: 'readonly', clearTimeout: 'readonly',
        IntersectionObserver: 'readonly', Array: 'readonly',
      },
    },
  },
]
