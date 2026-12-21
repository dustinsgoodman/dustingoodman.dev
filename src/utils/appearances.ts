import type { ImageMetadata } from 'astro';
import type { CollectionEntry } from 'astro:content';
import buildItBetter from '@/images/podcasts/build-it-better.jpg';
import compressedfm from '@/images/podcasts/compressedfm.jpg';
import fsjam from '@/images/podcasts/fsjam.jpg';
import humanSideOfDev from '@/images/podcasts/human-side-of-dev.jpg';
import leadershipExchange from '@/images/podcasts/leadership-exchange.jpg';
import modernWeb from '@/images/podcasts/modern-web.jpg';

export const appearanceKinds = ['video', 'podcast', 'talk'] as const;
export type AppearanceKind = (typeof appearanceKinds)[number];

export const kindLabels: Record<AppearanceKind, string> = {
	video: 'Video',
	podcast: 'Podcast',
	talk: 'Talk',
};

export interface Appearance {
	id: string;
	kind: AppearanceKind;
	title: string;
	description: string;
	date: Date;
	venue?: string;
	link: string;
	linkLabel: string;
	embed?: string;
	thumbnail?: string;
	cover?: ImageMetadata;
}

const podcastCovers: Record<string, ImageMetadata> = {
	'Build IT Better': buildItBetter,
	COMPRESSEDfm: compressedfm,
	FSJam: fsjam,
	'Human Side of Dev': humanSideOfDev,
	'The Leadership Exchange': leadershipExchange,
	'Modern Web': modernWeb,
};

const youtubeId = (url: string) =>
	url.match(/youtube(?:-nocookie)?\.com\/embed\/([\w-]{11})/)?.[1];

const thumbnailFor = (embed: string) => {
	const id = youtubeId(embed);
	return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : undefined;
};

export function toAppearances(
	videos: CollectionEntry<'videos'>[],
	podcasts: CollectionEntry<'podcasts'>[],
	talks: CollectionEntry<'conferences'>[]
): Appearance[] {
	return [
		...videos.map(({ id, data }) => ({
			id: `video-${id}`,
			kind: 'video' as const,
			title: data.title,
			description: data.description,
			date: data.date,
			venue: data.event,
			link: data.link,
			linkLabel: 'Watch on YouTube',
			embed: data.embed,
			thumbnail: thumbnailFor(data.embed),
		})),
		...podcasts.map(({ id, data }) => ({
			id: `podcast-${id}`,
			kind: 'podcast' as const,
			title: data.title,
			description: data.description,
			date: data.date,
			venue: data.podcast,
			link: data.link,
			linkLabel: `Listen on ${data.source}`,
			embed: data.embed,
			thumbnail: thumbnailFor(data.embed),
			cover: podcastCovers[data.podcast],
		})),
		...talks.map(({ id, data }) => ({
			id: `talk-${id}`,
			kind: 'talk' as const,
			title: data.title,
			description: data.description,
			date: data.date,
			venue: data.conference,
			link: data.link,
			linkLabel: 'Conference website',
		})),
	].sort((a, b) => b.date.getTime() - a.date.getTime());
}
