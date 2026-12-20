# CLAUDE.md

- Run `pnpm verify` before every commit. It type-checks, lints (oxlint), checks formatting (oxfmt), builds and audits dependencies. CI also checks every internal link and anchor in the build with lychee.
- Netlify builds a deploy preview for every PR. Check it there; production is dustingoodman.dev.
- Never ship a visual design change without Dustin's review. Dependency upgrades must keep the site looking the same: compare against a build of `main`.
- Content in `src/content` is Dustin's own writing. Fix typos, dates and dead links; raise factual disagreements as issues instead of rewriting claims.
- Community entries whose recording went private keep their original links.
