import globals from 'globals'
import tseslint from 'typescript-eslint'
import reactHooks from 'eslint-plugin-react-hooks'

/** Feature code must go through the storage layer (src/lib/store). Only adapters may touch browser storage. */
const storageRule = {
  'no-restricted-globals': [
    'error',
    { name: 'localStorage', message: 'Use the storage layer (src/lib/store) instead of localStorage.' },
    { name: 'sessionStorage', message: 'Use the storage layer (src/lib/store) instead of sessionStorage.' },
  ],
  'no-restricted-properties': [
    'error',
    { object: 'window', property: 'localStorage', message: 'Use the storage layer (src/lib/store).' },
    { object: 'window', property: 'sessionStorage', message: 'Use the storage layer (src/lib/store).' },
  ],
}

export default tseslint.config(
  { ignores: ['dist', 'node_modules', 'src/generated', 'docs/mockup'] },
  ...tseslint.configs.recommended,
  {
    files: ['src/**/*.{ts,tsx}'],
    languageOptions: { globals: globals.browser },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
      ...storageRule,
    },
  },
  {
    files: ['src/lib/store/adapters/**'],
    rules: { 'no-restricted-globals': 'off', 'no-restricted-properties': 'off' },
  },
  {
    files: ['scripts/**', 'api/**', '*.config.{js,ts}'],
    languageOptions: { globals: globals.node },
  },
)
