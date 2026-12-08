import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';

/**
 * Apps share a repo, not a runtime: an app may only import other workspace
 * code through `@storyverse/shared`, never from a sibling app.
 */
const crossAppRule = (self) => ({
  'no-restricted-imports': [
    'error',
    {
      patterns: [
        {
          group: ['@storyverse/web', '@storyverse/web/*', '@storyverse/api', '@storyverse/api/*'],
          message: 'Apps must not import each other. Move shared code to @storyverse/shared.',
        },
        {
          group: ['**/apps/*/**', `../../${self === 'web' ? 'api' : 'web'}/**`],
          message: 'Cross-app import. Use @storyverse/shared instead.',
        },
      ],
    },
  ],
});

const base = [
  { ignores: ['**/dist/**', '**/coverage/**', '**/node_modules/**'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
    },
  },
];

export const node = (self = 'api') => [
  ...base,
  { languageOptions: { globals: { ...globals.node, ...globals.jest } }, rules: crossAppRule(self) },
];

export const react = (self = 'web') => [
  ...base,
  {
    files: ['**/*.{ts,tsx}'],
    plugins: { 'react-hooks': reactHooks },
    languageOptions: { globals: globals.browser },
    rules: { ...reactHooks.configs.recommended.rules, ...crossAppRule(self) },
  },
];

export const library = () => [...base, { languageOptions: { globals: globals.node } }];
