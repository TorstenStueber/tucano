module.exports = {
  extends: [
    'airbnb',
    'plugin:promise/recommended',
    'plugin:prettier/recommended',
    'plugin:@typescript-eslint/recommended-type-checked',
  ],
  plugins: ['@typescript-eslint'],
  ignorePatterns: ['*.ejs', '.eslintrc.js'],
  rules: {
    // A temporary hack related to IDE not resolving correct package.json
    'import/no-extraneous-dependencies': 'off',
    'react/react-in-jsx-scope': 'off',
    'react/jsx-filename-extension': 'off',
    'import/extensions': 'off',
    'import/no-unresolved': 'off',
    'import/no-import-module-exports': 'off',
    'no-shadow': 'off',
    '@typescript-eslint/no-shadow': 'error',
    'no-unused-vars': 'off',
    '@typescript-eslint/no-unused-vars': 'error',
    'no-console': 'off',
    'no-restricted-syntax': 'off',
    'default-case': 'off',
    '@typescript-eslint/switch-exhaustiveness-check': 'error',
    'consistent-return': 'off',
    '@typescript-eslint/consistent-return': 'error',
    '@typescript-eslint/strict-boolean-expressions': 'error',
    '@typescript-eslint/explicit-function-return-type': 'off',
    'no-param-reassign': ['error', { props: false }],
    'no-await-in-loop': 'off',
    'import/prefer-default-export': 'off',
    'no-nested-ternary': 'off',
    'no-use-before-define': 'off',
    'jsx-a11y/no-autofocus': 'off',
  },
  parserOptions: {
    ecmaVersion: 2022,
    sourceType: 'module',
    tsconfigRootDir: __dirname,
    project: true,
  },
  settings: {
    'import/resolver': {
      // See https://github.com/benmosher/eslint-plugin-import/issues/1396#issuecomment-575727774 for line below
      node: {},
      webpack: {
        config: require.resolve('./.erb/configs/webpack.config.eslint.ts'),
      },
      typescript: {},
    },
    'import/parsers': {
      '@typescript-eslint/parser': ['.ts', '.tsx'],
    },
  },
};
