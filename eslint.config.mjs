import js from '@eslint/js'
import prettier from 'eslint-config-prettier'
import jsdoc from 'eslint-plugin-jsdoc'
import globals from 'globals'

export default [
    {
        ignores: ['dist/**', 'coverage/**', 'node_modules/**'],
    },
    js.configs.recommended,
    {
        ...jsdoc.configs['flat/recommended-typescript-flavor-error'],
        files: ['src/**/*.{js,mjs}'],
    },
    {
        files: ['src/**/*.{js,mjs}'],
        rules: {
            // Blank lines and defaults in comments are fine here
            'jsdoc/tag-lines': 'off',
            'jsdoc/no-defaults': 'off',
        },
    },
    {
        files: ['src/**/*.{js,mjs}', 'tests/**/*.js'],
        languageOptions: {
            ecmaVersion: 2022,
            sourceType: 'module',
            globals: {
                ...globals.browser,
            },
        },
    },
    {
        files: [
            'rolldown.config.mjs',
            'vitest.config.mjs',
            'eslint.config.mjs',
        ],
        languageOptions: {
            ecmaVersion: 2022,
            sourceType: 'module',
            globals: {
                ...globals.node,
            },
        },
    },
    {
        files: ['.prettierrc.js'],
        languageOptions: {
            ecmaVersion: 2022,
            sourceType: 'commonjs',
            globals: {
                ...globals.node,
            },
        },
    },
    prettier,
]
