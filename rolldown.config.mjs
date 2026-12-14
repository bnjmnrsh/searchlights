import { readFileSync } from 'node:fs'
import { defineConfig } from 'rolldown'

const { name, version, author, license, repository } = JSON.parse(
    readFileSync(new URL('./package.json', import.meta.url), 'utf8')
)

const shared = {
    banner: `/*! ${name} v${version} | (c) ${new Date().getFullYear()} ${author.name} | ${license} License | ${repository.url} */`,
    sourcemap: true,
}

export default defineConfig([
    {
        // For a <script>, adding searchLights to window
        input: 'src/searchlights.js',
        output: [
            { ...shared, format: 'iife', file: 'dist/searchlights.js' },
            {
                ...shared,
                format: 'iife',
                file: 'dist/searchlights.min.js',
                minify: true,
            },
        ],
    },
    {
        // For import
        input: 'src/searchlights.mjs',
        output: { ...shared, format: 'es', file: 'dist/searchlights.mjs' },
    },
])
