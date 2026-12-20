// @ts-check
import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';

import rehypeAutolinkHeadings from 'rehype-autolink-headings';
import rehypeExternalLinks from 'rehype-external-links';
import rehypeSlug from 'rehype-slug';

// https://docs.astro.build/reference/configuration-reference
export default defineConfig({
	compressHTML: true,
	site: 'https://dustingoodman.dev/',
	markdown: {
		syntaxHighlight: 'shiki',
		shikiConfig: {
			theme: 'github-dark-dimmed',
		},
		processor: unified({
			rehypePlugins: [
				rehypeSlug,
				[
					rehypeAutolinkHeadings,
					{
						behavior: 'wrap',
					},
				],
				[
					rehypeExternalLinks,
					{
						target: '_blank',
						rel: ['nofollow', 'noopener', 'noreferrer'],
					},
				],
			],
		}),
	},
	integrations: [mdx(), react(), sitemap()],
	vite: {
		plugins: [tailwindcss()],
	},
	redirects: {
		'/blog/202220414-serverless-template-announcement':
			'/blog/20220414-serverless-template-announcement',
		'/blog/202040506-thoughts-on-the-future-of-http-apis':
			'/blog/20240506-thoughts-on-the-future-of-http-apis',
	},
});
