// Usage: node scripts/make-hero.mjs <post.md> [--icons ticket,pull-request,flask] [--title "Shorter title"] [--out file.png]
// Draws a 1280x720 hero from the post's title and saves it at the post's heroImage path.
// The first sentence of the title is white and the rest is blue.
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';

// Each icon is drawn on a 24x24 grid.
const ICONS = {
	ticket:
		'<path d="M3 6h18v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4z"/><path d="M14 6v2.5M14 11v2M14 15.500v2.500"/>',
	'pull-request':
		'<circle cx="6" cy="5" r="2.500"/><circle cx="6" cy="19" r="2.500"/><circle cx="18" cy="19" r="2.500"/><path d="M6 7.500v9M18 16.500V8a3 3 0 0 0-3-3h-3M14.500 2.500 12 5l2.500 2.500"/>',
	flask:
		'<path d="M9 3h6M10 3v6L4.500 18.500A1.700 1.700 0 0 0 6 21h12a1.700 1.700 0 0 0 1.500-2.500L14 9V3M7.500 14.500h9"/>',
	code: '<path d="m8 6-6 6 6 6M16 6l6 6-6 6M13.500 4l-3 16"/>',
	database:
		'<ellipse cx="12" cy="5" rx="8" ry="3"/><path d="M4 5v14c0 1.700 3.600 3 8 3s8-1.300 8-3V5M4 12c0 1.700 3.600 3 8 3s8-1.300 8-3"/>',
	people:
		'<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0M16 4.500a4 4 0 0 1 0 7M18.500 15a7 7 0 0 1 3.500 6"/>',
	chat: '<path d="M3 4h18v13h-9l-5 4v-4H3zM8 9h8M8 12.500h5"/>',
	book: '<path d="M12 6c-2-2-5-2.500-9-2.500V19c4 0 7 .5 9 2.500 2-2 5-2.500 9-2.500V3.500C17 3.500 14 4 12 6zM12 6v15.500"/>',
	cloud:
		'<path d="M7 19a5 5 0 0 1-.5-10A6.500 6.500 0 0 1 19 10.500 4.300 4.300 0 0 1 18 19z"/>',
	check:
		'<circle cx="12" cy="12" r="9.500"/><path d="m7.500 12.500 3 3 6-6.500"/>',
};
const DEFAULT_ICONS = 'code,chat,check';

const { values, positionals } = parseArgs({
	allowPositionals: true,
	options: {
		icons: { type: 'string', default: DEFAULT_ICONS },
		title: { type: 'string' },
		out: { type: 'string' },
	},
});
const fail = (message) => {
	console.error(message);
	process.exit(1);
};

const [post] = positionals;
if (!post) fail('Usage: make-hero.mjs <post.md> [--icons a,b,c] [--title t]');

const icons = values.icons.split(',');
if (icons.length !== 3 || icons.some((name) => !Object.hasOwn(ICONS, name)))
	fail(`--icons takes three of: ${Object.keys(ICONS).join(', ')}`);

const frontmatter = fs.readFileSync(post, 'utf8').split(/^---$/m)[1] ?? '';
const field = (name) =>
	frontmatter
		.match(new RegExp(`^${name}:[ \\t]*(.+)$`, 'm'))?.[1]
		.trim()
		.replace(/^(['"])(.*)\1$/, '$2');

const title = values.title ?? field('title');
const heroImage = field('heroImage');
if (!title) fail(`No title in ${post}`);
if (!values.out && !heroImage) fail(`No heroImage in ${post}`);
const out = values.out ?? path.resolve(path.dirname(post), heroImage);
if (path.extname(out) !== '.png') fail(`The hero must be a .png: ${out}`);

const root = path.resolve(import.meta.dirname, '..');
const dataUrl = (file, type) =>
	`data:${type};base64,${fs.readFileSync(path.join(root, file), 'base64')}`;
const font = dataUrl(
	'node_modules/@fontsource-variable/montserrat/files/montserrat-latin-wght-normal.woff2',
	'font/woff2'
);
const avatar = dataUrl('src/images/assets/avatar.png', 'image/png');

const toHtml = (text) =>
	text
		.replace(/&/g, '&amp;')
		.replace(/</g, '&lt;')
		.replace(/>/g, '&gt;')
		.replace(/(\w)'/g, '$1’')
		.replace(/\S+-\S+/g, '<b>$&</b>');
const [, lead, rest] = title.match(/^(.+?[.:?!])\s+(.+)$/) ?? [null, title, ''];

// Cards on the blog index crop the bottom, so everything stays above y = 640.
const TILE_Y = [96, 288, 480];
const html = `<!doctype html><meta charset="utf-8"><style>
@font-face { font-family: Montserrat; src: url(${font}); font-weight: 100 900; }
* { box-sizing: border-box; margin: 0; }
body { width: 1280px; height: 720px; overflow: hidden; position: relative; background: #1c0838; color: #fff; font-family: Montserrat; }
.panel { position: absolute; inset: 0 0 0 800px; background: #2090f8; }
.avatar { position: absolute; left: 852px; top: 126px; width: 440px; }
svg.lines { position: absolute; inset: 0; }
.tile { position: absolute; left: 740px; width: 120px; height: 120px; border-radius: 28px; border: 6px solid #2f0a5c; background: #ffd5c0; display: grid; place-items: center; }
.tile svg { width: 64px; height: 64px; fill: none; stroke: #2f0a5c; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
.title { position: absolute; left: 72px; top: 84px; width: 620px; height: 450px; display: flex; flex-direction: column; justify-content: center; font-weight: 800; line-height: 1.12; letter-spacing: -0.02em; }
.title span { display: block; text-wrap: balance; }
.title b { font-weight: inherit; white-space: nowrap; }
.rest { color: #6cb6ff; margin-top: 0.22em; }
.site { position: absolute; left: 72px; top: 572px; font-size: 28px; font-weight: 600; }
</style>
<div class="panel"></div>
<img class="avatar" src="${avatar}">
<svg class="lines" width="1280" height="720" fill="none" stroke="#2f0a5c" stroke-width="6" stroke-linecap="round">
${TILE_Y.map((y) => `<path d="M860 ${y + 60}C910 ${y + 60} 890 348 938 348"/>`).join('')}
</svg>
${icons.map((name, i) => `<div class="tile" style="top:${TILE_Y[i]}px"><svg viewBox="0 0 24 24">${ICONS[name]}</svg></div>`).join('')}
<div class="title"><span>${toHtml(lead)}</span>${rest && `<span class="rest">${toHtml(rest)}</span>`}</div>
<div class="site">dustingoodman.dev</div>`;

const browser = await chromium.launch();
try {
	const page = await browser.newPage({
		viewport: { width: 1280, height: 720 },
	});
	await page.setContent(html);
	const fits = await page.evaluate(async () => {
		await document.fonts.load('800 60px Montserrat');
		await Promise.all([...document.images].map((image) => image.decode()));
		const box = document.querySelector('.title');
		for (let size = 70; size >= 36; size -= 2) {
			box.style.fontSize = `${size}px`;
			const lines = [...box.children];
			const height = lines.reduce((sum, el) => sum + el.offsetHeight, 0);
			const wide = lines.some((el) => el.scrollWidth > box.clientWidth);
			if (height + size * 0.22 <= box.clientHeight && !wide) return true;
		}
		return false;
	});
	if (!fits) fail('The title is too long. Pass a shorter one with --title.');
	await page.screenshot({ path: out });
	console.log(out);
} finally {
	await browser.close();
}
