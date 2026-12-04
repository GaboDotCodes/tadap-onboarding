import js from '@eslint/js'
import pluginVue from 'eslint-plugin-vue'
import { defineConfig } from 'eslint/config'
import globals from 'globals'
import tseslint from 'typescript-eslint'

const web = 'apps/web/src'
const noInject = { name: 'vue', importNames: ['inject', 'provide'], message: 'See CODING_STANDARDS.md: the provide/inject boundary.' }
const layer = (group, message) => ({ group, message })

export default defineConfig(
  { ignores: ['**/dist/**', '**/node_modules/**', 'playwright-report/**', 'test-results/**'] },
  js.configs.recommended,
  tseslint.configs.recommended,
  pluginVue.configs['flat/recommended'],
  {
    files: ['**/*.vue'],
    languageOptions: { parserOptions: { parser: tseslint.parser } },
  },
  {
    languageOptions: { globals: { ...globals.browser, ...globals.node } },
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      'vue/multi-word-component-names': 'off',
      // Layout is not worth a lint failure; keep the rules about meaning.
      'vue/max-attributes-per-line': 'off',
      'vue/singleline-html-element-content-newline': 'off',
      'vue/html-self-closing': ['warn', { html: { void: 'always' } }],
    },
  },

  // Frontend layers and atomic design (CODING_STANDARDS.md), enforced by imports.
  {
    files: [`${web}/components/atoms/**`, `${web}/components/molecules/**`, `${web}/components/templates/**`],
    rules: {
      'no-restricted-imports': ['error', {
        paths: [noInject],
        patterns: [layer(['**/contexts/*', '**/composables/*', '**/queries/*', '**/api/*', '**/organisms/*'], 'Atoms, molecules and templates only take props and emit events.')],
      }],
    },
  },
  {
    files: [`${web}/components/organisms/**`],
    rules: {
      'no-restricted-imports': ['error', {
        paths: [noInject],
        patterns: [layer(['**/composables/*', '**/queries/*', '**/api/*', '**/views/*'], 'Organisms read the view context with injectStrict; they never call composables or APIs.')],
      }],
    },
  },
  {
    files: [`${web}/views/**`],
    rules: {
      'no-restricted-imports': ['error', {
        paths: [{ name: 'vue', importNames: ['inject'], message: 'Views provide context; only organisms inject it.' }],
        patterns: [layer(['**/queries/*', '**/api/*', '**/atoms/*', '**/molecules/*'], 'Views call composables and compose organisms inside a template.')],
      }],
    },
  },
  {
    files: [`${web}/composables/**`],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [layer(['**/api/*', '**/components/**', '**/views/*'], 'Composables reach the network through queries/.')],
      }],
    },
  },
  {
    files: [`${web}/queries/**`, `${web}/api/**`],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [layer(['**/composables/*', '**/components/**', '**/views/*', '**/contexts/*'], 'Lower layers never import upper ones.')],
      }],
    },
  },
)
