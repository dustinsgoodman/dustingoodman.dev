// Usage: node scripts/check-media.mjs <dist> <out.md>
// Checks every YouTube, Vimeo, Spotify and Apple Podcasts recording the built
// site links to or embeds, through each provider's public lookup API. A
// watch page answers 200 even for a private video, so a plain link check
// cannot tell. Exits 1 when a recording that is not known to be down fails.
import fs from 'node:fs';
import path from 'node:path';

const [distDir, outFile] = process.argv.slice(2);
if (!distDir || !outFile) {
	console.error('Usage: check-media.mjs <dist> <out.md>');
	process.exit(1);
}

// Recordings Dustin chose to keep linking to although they are down (#526).
const KNOWN_DOWN = new Set([
	'youtube:9HTTr3VAgrE',
	'youtube:uifNCoJNVZ4',
	'youtube:H5MqqM1DDJw',
	'vimeo:284097309',
]);

const PROVIDERS = [
	{
		name: 'youtube',
		pattern: /(?:youtube\.com\/(?:embed\/|watch\?v=)|youtu\.be\/)([\w-]{11})/g,
		check: (id) =>
			okStatus(
				`https://www.youtube.com/oembed?format=json&url=https://www.youtube.com/watch?v=${id}`
			),
	},
	{
		name: 'vimeo',
		pattern: /(?:player\.)?vimeo\.com\/(?:video\/)?(\d+)/g,
		check: (id) =>
			okStatus(`https://vimeo.com/api/oembed.json?url=https://vimeo.com/${id}`),
	},
	{
		name: 'spotify',
		pattern: /open\.spotify\.com\/(?:embed\/)?episode\/(\w{22})/g,
		check: (id) =>
			okStatus(
				`https://open.spotify.com/oembed?url=https://open.spotify.com/episode/${id}`
			),
	},
	{
		name: 'apple',
		pattern: /podcasts\.apple\.com\/[^"'\s]*?id(\d+)\?i=(\d+)/g,
		check: checkAppleEpisode,
	},
];

async function okStatus(url) {
	const response = await fetch(url, { redirect: 'follow' });
	return { ok: response.ok, detail: `HTTP ${response.status}` };
}

const appleShows = new Map();
async function checkAppleEpisode(key) {
	const [show, episode] = key.split('/');
	if (!appleShows.has(show)) {
		const response = await fetch(
			`https://itunes.apple.com/lookup?id=${show}&entity=podcastEpisode&limit=200`
		);
		const data = response.ok ? await response.json() : { results: [] };
		appleShows.set(show, {
			full: data.results.length >= 200,
			ids: new Set(data.results.map((r) => String(r.trackId))),
		});
	}
	const { full, ids } = appleShows.get(show);
	if (ids.has(episode)) return { ok: true, detail: 'listed' };
	// The lookup returns at most 200 episodes, so an older one may just be cut off.
	if (full) return { ok: null, detail: 'beyond the 200 newest episodes' };
	return { ok: false, detail: 'not in the show’s episode list' };
}

function collect(dir) {
	const found = new Map();
	const walk = (d) => {
		for (const entry of fs.readdirSync(d, { withFileTypes: true })) {
			const file = path.join(d, entry.name);
			if (entry.isDirectory()) walk(file);
			else if (entry.name.endsWith('.html')) {
				const html = fs.readFileSync(file, 'utf8');
				const page = '/' + path.relative(dir, file).split(path.sep).join('/');
				for (const provider of PROVIDERS)
					for (const match of html.matchAll(provider.pattern)) {
						const id = match.slice(1).join('/');
						const key = `${provider.name}:${id}`;
						if (!found.has(key))
							found.set(key, { provider, id, key, pages: new Set() });
						found.get(key).pages.add(page.replace(/index\.html$/, ''));
					}
			}
		}
	};
	walk(dir);
	return [...found.values()];
}

const media = collect(path.resolve(distDir));
const results = [];
for (const item of media) {
	let result;
	try {
		result = await item.provider.check(item.id);
	} catch (error) {
		result = { ok: null, detail: `lookup failed: ${error.message}` };
	}
	results.push({ ...item, ...result, knownDown: KNOWN_DOWN.has(item.key) });
}

const broken = results.filter((r) => r.ok === false && !r.knownDown);
const unknown = results.filter((r) => r.ok === null);
const stillDown = results.filter((r) => r.ok === false && r.knownDown);
const recovered = results.filter((r) => r.ok && r.knownDown);
const row = (r) =>
	`| ${r.provider.name} \`${r.id}\` | ${r.detail} | ${[...r.pages].map((p) => `\`${p}\``).join(', ')} |`;
const table = (rows) => [
	'| Recording | Result | Pages |',
	'| --- | --- | --- |',
	...rows.map(row),
];

const lines = [
	`Checked ${results.length} recordings: ${broken.length} broken, ${unknown.length} not verified, ${stillDown.length} known down, ${recovered.length} back up.`,
	'',
];
if (broken.length) lines.push('### Broken', '', ...table(broken), '');
if (recovered.length)
	lines.push(
		'### Known down, now back up',
		'',
		'Remove these from `KNOWN_DOWN` in `scripts/check-media.mjs`.',
		'',
		...table(recovered),
		''
	);
if (unknown.length) lines.push('### Not verified', '', ...table(unknown), '');
if (stillDown.length)
	lines.push(
		'<details><summary>Known down (#526)</summary>',
		'',
		...table(stillDown),
		'',
		'</details>',
		''
	);
fs.writeFileSync(outFile, lines.join('\n'));
console.log(lines[0]);
process.exit(broken.length || recovered.length ? 1 : 0);
