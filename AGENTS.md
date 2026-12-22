# AGENTS.md

Dustin Goodman's site, dustingoodman.dev. Merging to `main` deploys it to production.

## What needs Dustin

- Wait for his review on experimental designs that change the experience: a new layout, a redesign, or visuals or copy an agent chose.
- Ship on evidence when success can be measured, such as a requested reordering, a new filter option or a contrast fix. Evidence is before/after screenshots in the PR plus clean CI.
- `src/content` is his own writing. Fix typos, dates and dead links. Raise factual disagreements as issues, and don't rewrite his claims or invent facts about him.

## Before you commit

- Run `pnpm verify`. Its smoke tests need `pnpm exec playwright install chromium` once.
- Free port 4321 first. The smoke tests reuse any server already there, including `astro dev` or another worktree's preview, and then test the wrong site.
- pnpm 12 comes from Corepack. Its settings go in `pnpm-workspace.yaml`, not `package.json` or `.npmrc`.

## Pull requests

- Merge `origin/main` into the branch before trusting a smoke failure. CI tests the PR merged with `main`, but the Netlify preview it runs against is built from the branch alone, so a new topic or redirect on `main` fails every older branch.
- A test that passes only on retry fails CI. Find out why instead of rerunning it.
- Read the `compare-builds` comment before calling a change visually safe. It hides images, iframes and videos, so check those yourself. To run it locally: `pnpm compare <base dist> <head dist> <out dir>`.
- Screenshots pair light with light and dark with dark.
- Dependency upgrades must leave the site looking the same as a build of `main`.

## Traps

- Blog posts have no draft state. Anything in `src/content/blog` goes live on merge, even with a future date.
- When a recording goes private, keep its Talks entry and original link, and add it to `KNOWN_DOWN` in `scripts/check-media.mjs`. Otherwise the weekly link check keeps a `link-check` issue open.
- `A11Y_UPDATE=1 pnpm exec playwright test tests/a11y.spec.ts` rewrites the whole baseline, new failures included. Use it only to lower counts, and check the diff. Add new pages to `PAGES` in that spec.
- Redirects go in `astro.config.mjs`, not `netlify.toml`; the build writes them to `dist/_redirects`. Only a deploy preview applies them and the `netlify.toml` headers, so `tests/hosting.spec.ts` skips locally.
- `src/styles/base.css` sets `box-content` on everything. Add `box-border` when an element has both padding and a set width.
- The first bio in `bio-updates.txt` is repeated in `src/pages/speaking.astro`. Change both.
