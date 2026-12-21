# AGENTS.md

## Checks

- Run `pnpm verify` before every commit. It runs `astro check`, oxlint, oxfmt, the build, the smoke tests against `astro preview` of that build, and `pnpm audit`. Set `ASTRO_TELEMETRY_DISABLED=1`. Run `pnpm exec playwright install chromium` once first.
- pnpm 12 comes through Corepack. pnpm settings live in `pnpm-workspace.yaml`, not in `package.json` or `.npmrc`.
- Locally the smoke tests reuse any server already on port 4321, so stop a stale `astro preview` first or they test the wrong build.
- CI also checks every internal link and anchor in the build with lychee, and runs the smoke tests against the Netlify deploy preview. A test that passes only on retry fails CI.
- `tests/a11y.spec.ts` runs axe (WCAG 2 A and AA) on the pages in its `PAGES` list, in light and dark. Known failures are counted in `tests/a11y-baseline.json`, and anything above them fails. After fixing some, run `A11Y_UPDATE=1 pnpm exec playwright test tests/a11y.spec.ts` to lower the baseline. Add new top-level pages to that list and the baseline.
- `tests/hosting.spec.ts` checks headers and redirects and runs only against a deploy preview.

## Shipping

- Netlify builds a deploy preview for every PR. Check changes there. Production is dustingoodman.dev.
- Experimental designs that change the experience (a new layout, a redesign, visuals or copy an agent chose) need Dustin's review before they ship. Changes with clear, measurable success criteria (a requested reordering, new filter options, a contrast fix) ship on evidence: before/after screenshots in the PR and clean CI.
- Before/after screenshots compare light with light and dark with dark.
- Every PR gets a `compare-builds` comment with page text and screenshots against the base branch. Read it before calling a change visually safe. To run it locally, build both branches and run `pnpm compare <base dist> <head dist> <out dir>`.
- Dependency upgrades must keep the site looking the same: compare against a build of `main`.

## Content

- Content in `src/content` is Dustin's own writing. Fix typos, dates and dead links. Raise factual disagreements as issues instead of rewriting claims, and never invent facts about him.
- There is no draft flag. Every post in `src/content/blog` ships when it reaches `main`, future-dated ones included, so a draft stays on its branch until Dustin approves it.
- Talks page entries whose recording went private keep their original links. Recordings Dustin keeps linking to although they are down are listed in `KNOWN_DOWN` in `scripts/check-media.mjs`.
- A weekly workflow checks external links (lychee, `lychee.toml`) and recordings (`scripts/check-media.mjs`), and keeps one `link-check` issue open while anything fails.
- The site links to LinkedIn DMs for contact. Never publish a phone number or email address.

## Code

- `src/styles/base.css` sets `box-content` on every element, so padded elements with a fixed width need `box-border`.
- Hosting rules (caching, security headers) live in `netlify.toml`. Redirects live in `astro.config.mjs`, and the build turns them into 301s in `dist/_redirects`.
