import { sveltekit } from '@sveltejs/kit/vite';
import adapter from '@sveltejs/adapter-static';
import { vitePreprocess } from '@sveltejs/vite-plugin-svelte';
import tailwindcss from '@tailwindcss/vite';
import { mdsvex } from 'mdsvex';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [
		tailwindcss(),
		sveltekit({
			preprocess: [vitePreprocess(), mdsvex({ extensions: ['.md'] })],
			extensions: ['.svelte', '.md'],
			adapter: adapter({
				fallback: 'index.html',
				precompress: false,
				strict: true
			})
		})
	]
});
