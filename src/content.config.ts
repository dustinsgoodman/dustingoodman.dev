import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { allCategories } from 'src/types/categories';

const blogCollection = defineCollection({
	loader: glob({ pattern: '**/*.{md,mdx}', base: './src/content/blog' }),
	schema: ({ image }) =>
		z.object({
			title: z.string(),
			description: z.string(), // set max length,
			date: z.date(),
			heroImage: image(),
			heroAlt: z.string().optional(),
			alt: z.string(),
			originalArticle: z.url().optional(),
			originalSource: z.enum(['Medium', 'ThisDot']).optional(),
			tags: z.array(z.enum(allCategories)),
			redirectUrl: z.string().optional(),
		}),
});

const videosCollection = defineCollection({
	loader: glob({ pattern: '**/*.md', base: './src/content/videos' }),
	schema: () =>
		z.object({
			title: z.string(),
			description: z.string(),
			date: z.date(),
			event: z.string().optional(),
			link: z.url(),
			embed: z.url(),
		}),
});

const podcastCollection = defineCollection({
	loader: glob({ pattern: '**/*.md', base: './src/content/podcasts' }),
	schema: () =>
		z.object({
			title: z.string(),
			description: z.string(),
			date: z.date(),
			podcast: z.enum([
				'Modern Web',
				'Build IT Better',
				'JAMhack',
				'The Leadership Exchange',
				'FSJam',
				'Human Side of Dev',
				'COMPRESSEDfm',
			]),
			link: z.url(),
			embed: z.url(),
			source: z.enum(['Apple Podcasts', 'Spotify', 'YouTube']),
		}),
});

const conferenceCollection = defineCollection({
	loader: glob({ pattern: '**/*.md', base: './src/content/conferences' }),
	schema: () =>
		z.object({
			title: z.string(),
			description: z.string(),
			conference: z.string(),
			date: z.date(),
			link: z.url(),
		}),
});

export const collections = {
	blog: blogCollection,
	conferences: conferenceCollection,
	podcasts: podcastCollection,
	videos: videosCollection,
};
