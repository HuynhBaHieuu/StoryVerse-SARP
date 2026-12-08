export default {
  extends: ['@commitlint/config-conventional'],
  rules: {
    'scope-enum': [1, 'always', ['web', 'api', 'ai', 'shared', 'ci', 'deps', 'docs', 'repo', 'db']],
  },
};
