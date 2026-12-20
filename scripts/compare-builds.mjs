// Usage: node scripts/compare-builds.mjs <base dist> <head dist> <out dir>
// Writes <out dir>/report.md and diff images for every screen that changed.
import { chromium } from '@playwright/test';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import pixelmatch from 'pixelmatch';
import { PNG } from 'pngjs';

const [baseDir, headDir, outDir] = process.argv.slice(2);
if (!baseDir || !headDir || !outDir) {
	console.error('Usage: compare-builds.mjs <base dist> <head dist> <out dir>');
	process.exit(1);
}

const SCREENS = [
	{ scheme: 'light', width: 1280 },
	{ scheme: 'dark', width: 1280 },
	{ scheme: 'light', width: 390 },
	{ scheme: 'dark', width: 390 },
];
const MIME = {
	'.html': 'text/html',
	'.css': 'text/css',
	'.js': 'text/javascript',
	'.svg': 'image/svg+xml',
	'.png': 'image/png',
	'.jpg': 'image/jpeg',
	'.webp': 'image/webp',
	'.gif': 'image/gif',
	'.woff2': 'font/woff2',
	'.ico': 'image/x-icon',
};
// Images and players are hidden: re-encoded images and third-party embeds
// change between builds without any change to the site's own design.
const STABILIZE =
	'*{animation:none!important;transition:none!important;caret-color:transparent!important}img,iframe,video{visibility:hidden!important}';

function listPages(dir) {
	const pages = [];
	const walk = (d) => {
		for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
			const file = path.join(d, entry.name);
			if (entry.isDirectory()) walk(file);
			else if (
				entry.name.endsWith('.html') &&
				!fs.readFileSync(file, 'utf8').includes('http-equiv="refresh"')
			) {
				const rel = path.relative(dir, file).split(path.sep).join('/');
				pages.push('/' + rel.replace(/(^|\/)index\.html$/, '$1'));
			}
		}
	};
	walk(dir);
	return pages.sort();
}

function serve(root) {
	const server = http.createServer((req, res) => {
		let file = path.join(
			root,
			decodeURIComponent(new URL(req.url, 'http://x').pathname)
		);
		if (fs.existsSync(file) && fs.statSync(file).isDirectory())
			file = path.join(file, 'index.html');
		if (!file.startsWith(root) || !fs.existsSync(file)) {
			res.writeHead(404).end();
			return;
		}
		res.writeHead(200, {
			'content-type': MIME[path.extname(file)] ?? 'application/octet-stream',
		});
		fs.createReadStream(file).pipe(res);
	});
	return new Promise((resolve) =>
		server.listen(0, () =>
			resolve({ server, origin: `http://localhost:${server.address().port}` })
		)
	);
}

async function capture(context, origin, page) {
	const tab = await context.newPage();
	await tab.goto(origin + page, { waitUntil: 'networkidle' });
	await tab.waitForFunction(() =>
		[...document.querySelectorAll('astro-island')].every((island) =>
			island.textContent.trim()
		)
	);
	await tab.addStyleTag({ content: STABILIZE });
	await tab.evaluate(() => document.fonts.ready);
	const text = await tab.evaluate(() =>
		document.body.innerText
			.split('\n')
			.map((line) => line.trim())
			.filter(Boolean)
	);
	const png = PNG.sync.read(await tab.screenshot({ fullPage: true }));
	await tab.close();
	return { text, png };
}

function diffText(base, head) {
	const inHead = new Set(head);
	const inBase = new Set(base);
	return {
		removed: base.filter((line) => !inHead.has(line)),
		added: head.filter((line) => !inBase.has(line)),
	};
}

function diffImage(a, b, file) {
	if (a.width !== b.width || a.height !== b.height) {
		fs.writeFileSync(file, PNG.sync.write(b));
		return {
			changed: true,
			note: `size ${a.width}x${a.height} → ${b.width}x${b.height}`,
		};
	}
	const out = new PNG({ width: a.width, height: a.height });
	const pixels = pixelmatch(a.data, b.data, out.data, a.width, a.height, {
		threshold: 0.1,
	});
	if (!pixels) return { changed: false };
	fs.writeFileSync(file, PNG.sync.write(out));
	return {
		changed: true,
		note: `${((100 * pixels) / (a.width * a.height)).toFixed(2)}% of pixels`,
	};
}

function render(results, screensCompared) {
	const changed = results.filter((r) => r.status !== 'same');
	const lines = [
		'<!-- compare-builds -->',
		'### Build comparison with the base branch',
		'',
	];
	if (!changed.length) {
		lines.push(
			`No visible changes: ${results.length} pages, ${screensCompared} screens (light and dark, 1280 and 390 px) and all page text match.`
		);
		return lines.join('\n') + '\n';
	}
	lines.push(
		`${changed.length} of ${results.length} pages differ. Images and embedded players are hidden in screenshots. Diff images are in the \`compare-builds\` artifact.`,
		'',
		'| Page | Status | Text | Screens |',
		'| --- | --- | --- | --- |'
	);
	for (const r of changed) {
		const text =
			r.text?.removed.length || r.text?.added.length
				? `−${r.text.removed.length} / +${r.text.added.length} lines`
				: '';
		const shots = (r.shots ?? [])
			.filter((s) => s.changed)
			.map((s) => `${s.scheme} ${s.width}: ${s.note}`)
			.join('<br>');
		lines.push(`| \`${r.page}\` | ${r.status} | ${text} | ${shots} |`);
	}
	const withText = changed.filter(
		(r) => r.text?.removed.length || r.text?.added.length
	);
	if (withText.length) {
		lines.push('', '<details><summary>Text changes</summary>', '');
		for (const r of withText) {
			lines.push(`**\`${r.page}\`**`, '', '```diff');
			for (const l of r.text.removed.slice(0, 20))
				lines.push(`- ${l.slice(0, 200)}`);
			for (const l of r.text.added.slice(0, 20))
				lines.push(`+ ${l.slice(0, 200)}`);
			lines.push('```', '');
		}
		lines.push('</details>');
	}
	return lines.join('\n') + '\n';
}

fs.mkdirSync(outDir, { recursive: true });
const basePages = listPages(path.resolve(baseDir));
const headPages = listPages(path.resolve(headDir));
const base = await serve(path.resolve(baseDir));
const head = await serve(path.resolve(headDir));
const browser = await chromium.launch();
const results = [...new Set([...basePages, ...headPages])]
	.sort()
	.map((page) => ({
		page,
		status: !basePages.includes(page)
			? 'added'
			: !headPages.includes(page)
				? 'removed'
				: 'same',
	}));
let screensCompared = 0;

for (const { scheme, width } of SCREENS) {
	const context = await browser.newContext({
		viewport: { width, height: 900 },
		colorScheme: scheme,
		reducedMotion: 'reduce',
	});
	await context.route('**/*', (route) =>
		route.request().url().startsWith('http://localhost:')
			? route.continue()
			: route.abort()
	);
	for (const result of results.filter(
		(r) => r.status !== 'removed' && r.status !== 'added'
	)) {
		const [a, b] = await Promise.all([
			capture(context, base.origin, result.page),
			capture(context, head.origin, result.page),
		]);
		screensCompared++;
		result.text ??= diffText(a.text, b.text);
		const name = `${result.page.replace(/\W+/g, '_')}${scheme}-${width}.png`;
		const shot = diffImage(a.png, b.png, path.join(outDir, name));
		(result.shots ??= []).push({ scheme, width, ...shot });
		if (shot.changed || result.text.removed.length || result.text.added.length)
			result.status = 'changed';
	}
	await context.close();
}

await browser.close();
base.server.close();
head.server.close();
fs.writeFileSync(
	path.join(outDir, 'report.md'),
	render(results, screensCompared)
);
const changedCount = results.filter((r) => r.status !== 'same').length;
console.log(
	`${results.length} pages, ${screensCompared} screens compared, ${changedCount} pages differ`
);
