import { getContainerRenderer as getMDXRenderer } from '@astrojs/mdx/container-renderer';
import rss from '@astrojs/rss';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import { loadRenderers } from 'astro:container';
import { getCollection, render } from 'astro:content';
import sanitizeHtml from 'sanitize-html';

export async function GET(context) {
	const renderers = await loadRenderers([getMDXRenderer()]);
	const container = await AstroContainer.create({ renderers });
	const blog = (await getCollection('blog')).sort(
		(a, b) => b.data.date.valueOf() - a.data.date.valueOf()
	);

	const items = await Promise.all(
		blog.map(async (post) => {
			const { Content } = await render(post);
			const html = await container.renderToString(Content);
			const content = sanitizeHtml(html, {
				allowedTags: sanitizeHtml.defaults.allowedTags.concat(['img']),
				exclusiveFilter: (frame) =>
					frame.tag === 'a' && frame.attribs.class === 'heading-anchor',
				transformTags: {
					a: absolutize('href', context.site),
					img: absolutize('src', context.site),
				},
			});

			return {
				title: post.data.title,
				pubDate: post.data.date,
				description: post.data.description,
				link: post.data.originalArticle
					? post.data.originalArticle
					: `/blog/${post.id}/`,
				content: content.trim() || undefined,
				customData: `<category>${post.data.tags.join(', ')}</category>`,
			};
		})
	);

	return rss({
		title: "dustingoodman.dev - Dustin Goodman's Blog",
		description:
			'A blog about Engineering Leadership, Software Development, and Personal Growth',
		site: context.site,
		customData: `<language>en-us</language>`,
		items,
	});
}

function absolutize(attr, site) {
	return (tagName, attribs) => {
		const value = attribs[attr];
		if (value && !/^[a-z]+:|^#/i.test(value)) {
			attribs[attr] = new URL(value, site).href;
		}
		return { tagName, attribs };
	};
}
