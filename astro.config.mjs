// @ts-check
import { defineConfig } from 'astro/config';
import { unified } from '@astrojs/markdown-remark';
import mdx from '@astrojs/mdx';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import fs from 'node:fs';
import { allCategories, categorySlug } from './src/types/categories';

import rehypeAutolinkHeadings from 'rehype-autolink-headings';
import rehypeExternalLinks from 'rehype-external-links';
import rehypeSlug from 'rehype-slug';

const redirects = {
	'/blog/202220414-serverless-template-announcement':
		'/blog/20220414-serverless-template-announcement',
	'/blog/202040506-thoughts-on-the-future-of-http-apis':
		'/blog/20240506-thoughts-on-the-future-of-http-apis',
	'/community': '/talks',
};

// Topic pages moved from their labels (/blog/Engineering%20Leadership) to
// slugs. These are written to _redirects only, without `!`: Netlify then
// redirects only when no file exists at the old path.
export const topicRedirects = Object.fromEntries(
	allCategories
		.filter((category) => categorySlug(category) !== category)
		.map((category) => [
			`/blog/${encodeURI(category)}`,
			`/blog/${categorySlug(category)}`,
		])
);

// Astro writes each redirect as an HTML page with a meta refresh. Netlify
// serves real 301s from _redirects; `!` lets them win over those pages.
/** @type {import('astro').AstroIntegration} */
const netlifyRedirects = {
	name: 'netlify-redirects',
	hooks: {
		'astro:build:done': ({ dir }) => {
			const rules = [
				...Object.entries(redirects).map(([from, to]) => `${from} ${to} 301!`),
				...Object.entries(topicRedirects).flatMap(([from, to]) => [
					`${from} ${to}/ 301`,
					`${from}/* ${to}/:splat 301`,
				]),
			];
			fs.writeFileSync(new URL('_redirects', dir), rules.join('\n') + '\n');
		},
	},
};

// https://docs.astro.build/reference/configuration-reference
export default defineConfig({
	compressHTML: true,
	site: 'https://dustingoodman.dev/',
	markdown: {
		syntaxHighlight: 'shiki',
		shikiConfig: {
			theme: 'github-dark-dimmed',
			transformers: [
				{
					// The theme's comment grey is 3.9:1 on its background; WCAG AA needs 4.5:1.
					name: 'comment-contrast',
					span(node) {
						const { style } = node.properties;
						if (typeof style === 'string') {
							node.properties.style = style.replace('#768390', '#83909D');
						}
					},
				},
			],
		},
		processor: unified({
			rehypePlugins: [
				rehypeSlug,
				[
					rehypeAutolinkHeadings,
					{
						behavior: 'append',
						properties: {
							className: ['heading-anchor'],
							ariaHidden: 'true',
							tabIndex: -1,
						},
						content: { type: 'text', value: '#' },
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
	integrations: [mdx(), react(), sitemap(), netlifyRedirects],
	vite: {
		plugins: [tailwindcss()],
	},
	redirects,
});
