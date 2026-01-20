import antfu from '@antfu/eslint-config'
import prettier from 'eslint-config-prettier/flat'

export default antfu(
  {
    typescript: {
      tsconfigPath: 'tsconfig.json',
    },
    stylistic: false,
    rules: {
      'antfu/if-newline': 'off',
      'ts/no-floating-promises': 'off',
      'ts/no-misused-promises': 'off',
      'eslint-comments/no-unlimited-disable': 'off',
    },
  },
  {
    files: ['**/*.{test,spec}.ts'],
    rules: {
      'vitest/prefer-lowercase-title': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off',
    },
  },
  prettier,
)
