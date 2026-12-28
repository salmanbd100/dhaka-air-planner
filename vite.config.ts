import { createHash } from 'node:crypto';
import { globSync, readFileSync, statSync } from 'node:fs';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vitest/config';
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';

// Each data commit triggers a deploy. Leaving the data out of the version keeps the service worker
// the same, so visitors do not store the whole app again with every refresh.
function appVersion(): string {
	const hash = createHash('sha256');
	const files = globSync(['src/**/*', 'static/**/*', 'package-lock.json', 'vite.config.ts'])
		.map((file) => file.replaceAll('\\', '/'))
		.filter((file) => !file.startsWith('static/data') && statSync(file).isFile())
		.sort();
	for (const file of files) hash.update(file).update(readFileSync(file));
	return hash.digest('hex').slice(0, 12);
}

export default defineConfig({
	plugins: [
		tailwindcss(),
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},

			version: { name: appVersion() },
			adapter: adapter({ fallback: '404.html' })
		})
	],
	test: {
		expect: { requireAssertions: true },
		projects: [
			{
				extends: './vite.config.ts',
				test: {
					name: 'server',
					environment: 'node',
					include: ['src/**/*.{test,spec}.{js,ts}'],
					exclude: ['src/**/*.svelte.{test,spec}.{js,ts}']
				}
			}
		]
	}
});
