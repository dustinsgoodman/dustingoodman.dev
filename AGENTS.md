# AGENTS.md

- Run `pnpm verify` before every commit (pnpm 12 through Corepack; pnpm settings live in `pnpm-workspace.yaml`, not `package.json` or `.npmrc`). It type-checks, lints (oxlint), checks formatting (oxfmt), builds and audits dependencies. CI also checks every internal link and anchor in the build with lychee.
- Netlify builds a deploy preview for every PR. Check it there; production is dustingoodman.dev.
- Experimental designs that change the experience (a new layout, a redesign, visuals or copy an agent chose) need Dustin's review before they ship. Changes with clear, measurable success criteria (a requested reordering, new filter options, a contrast fix for accessibility) ship on evidence: before/after screenshots in the PR and clean CI. Dependency upgrades must keep the site looking the same: compare against a build of `main`.
- Content in `src/content` is Dustin's own writing. Fix typos, dates and dead links; raise factual disagreements as issues instead of rewriting claims.
- Talks page entries whose recording went private keep their original links.
- Every PR gets a `compare-builds` comment: page text and screenshots against the base branch. To run it locally, build both branches and run `pnpm compare <base dist> <head dist> <out dir>`. Read it before calling a change visually safe.
- Smoke tests in `tests/` cover the theme toggle, mobile menu, "Read more", copy button, redirects and 404. `pnpm test:smoke` runs them on the local build; CI runs them against the Netlify deploy preview. Run `pnpm exec playwright install chromium` once first.
- A weekly workflow checks external links (lychee, `lychee.toml`) and recordings (`scripts/check-media.mjs`), and keeps one `link-check` issue open while anything fails. Recordings Dustin keeps linking to although they are down are listed in `KNOWN_DOWN` in that script.
- `tests/a11y.spec.ts` runs axe (WCAG 2 A and AA) on five pages in light and dark. Known failures are counted in `tests/a11y-baseline.json`; anything above them fails. After fixing some, run `A11Y_UPDATE=1 pnpm exec playwright test tests/a11y.spec.ts` to lower the baseline.
- Hosting rules live in `netlify.toml` (caching, security headers). Redirects stay in `astro.config.mjs`; the build turns them into real 301s in `dist/_redirects`. `tests/hosting.spec.ts` checks both and only runs against a deploy preview.
