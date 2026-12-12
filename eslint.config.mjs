import ts from 'typescript-eslint'
export default [
  { ignores: ['**/dist/**', '**/.astro/**', 'node_modules/**', 'test-results/**'] },
  ...ts.configs.recommended,
]
