# CLAUDE.md — agentlanguages.dev

Project orientation for AI agents working on this repository. If you're a
human contributor, [README.md](README.md) is the front door and
[CONTRIBUTING.md](CONTRIBUTING.md) covers PR mechanics; you may still find
this document useful as a map of how things fit together.

---

## What this repo is

A community-edited catalogue of programming languages designed for AI agents
to *author* code. It is **not** a Vera marketing site (`veralang.dev`) or a
Negroni Venture Studios product. It is a neutral directory that catalogues
Vera alongside dozens of other languages with the same metadata format, organised
around three philosophical camps (Syntactic, Verification, Orchestration)
plus Adjacent and Unclassified.

The taxonomy and editorial frame come from
["Three camps alike in dignity"](https://negroniventurestudios.com/2026/05/20/three-camps-alike-in-dignity/)
(Negroni Venture Studios blog, May 2026). The catalogue is descriptive, not
promotional; it does not rank entries.

Live at [agentlanguages.dev](https://agentlanguages.dev). MIT for code,
CC BY 4.0 for content.

---

## Architecture in one screen

- **Framework:** Astro 7.x, static-output. No JS framework. Vanilla JS only
  for the theme toggle.
- **Content:** A single content collection at `src/content/languages/*.md`,
  schema-validated by Zod in `src/content.config.ts`. Each Markdown file is
  one language entry; frontmatter is required, body is optional. There are no
  `.mdx` files, and no MDX integration.
- **Pages:**
  - `src/pages/index.astro` — homepage
  - `src/pages/languages/[slug].astro` — detail pages (only rendered for
    entries with a non-empty body)
  - `src/pages/languages/[slug].md.ts` — markdown companion per entry
  - `src/pages/{index.md,llms,llms-full,robots,sitemap}.ts` — agent-
    accessibility endpoints (see below)
  - `src/pages/.well-known/ai-plugin.json.ts` — agent plugin manifest
- **Styling:** One global stylesheet at `src/styles/global.css`. CSS custom
  properties for tokens; CSS `@media (prefers-color-scheme: dark)` for OS
  dark-mode detection, with `[data-theme]` attribute overrides for the
  user-facing toggle.
- **Shared editorial prose:** `src/data/homepage-copy.ts` exports the
  Three Camps narrative and methodology copy as a single source of truth;
  both the HTML page and the markdown companion import it.
- **Star counts and activity:** Baked in at build time from
  `src/data/stars.json`, refreshed weekly by
  `.github/workflows/refresh-stars.yml`. Each record also holds `archived`
  and `last_commit` (the newest commit on the default branch).
  `src/lib/activity.ts` turns those into the activity label (see below).
  **No** live GitHub API calls from the site.
- **Deploy:** GitHub Pages, built and published by Actions rather than served
  from a branch. Pages is set to `build_type: workflow`, so `dist/` is uploaded
  as an artifact and deployed straight from the run; there is no `gh-pages`
  branch, and `main` is the only branch the repository carries. The
  `.github/workflows/deploy.yml` workflow runs on every push to `main` and
  also via `workflow_run` after the stars refresh completes (so weekly
  refreshes propagate without a separate human-driven deploy).

---

## Agent-accessibility surface

Every editorial surface has a machine-readable companion served on the same
origin. The pattern is modelled on
[veralang.dev/docs](https://github.com/aallan/vera/tree/main/docs) and the
[llmstxt.org](https://llmstxt.org) conventions.

- **`/robots.txt`** — All agents welcome. Points at `/sitemap.xml`.
- **`/llms.txt`** — Short index following the llmstxt.org spec. Grouped by
  camp; each entry has its one-liner and a link to its `.md` companion.
- **`/llms-full.txt`** — Every entry concatenated into one file (around 600 KB as of December 2026).
  An agent that wants the entire catalogue can fetch it in one round-trip
  rather than once per entry.
- **`/index.md`** — Markdown companion to the homepage (Three Camps
  narrative + catalogue index + methodology).
- **`/languages/<slug>.md`** — Markdown companion for every detail page.
- **`/sitemap.xml`** — Hand-rolled (in `src/pages/sitemap.xml.ts`) because
  `@astrojs/sitemap` ignored non-HTML routes and would have hidden every
  markdown surface from crawlers.
- **`/.well-known/ai-plugin.json`** — Agent-plugin manifest with a dynamic
  count of catalogued projects in `description_for_model`.

Every HTML page advertises its companion via `<link rel="alternate"
type="text/markdown">`, and the homepage's methodology section has a
visible "For machines" column pointing at the same surfaces. Detail pages
expose the alternate in their `metaprops` block ("markdown: vera.md").

---

## Editorial conventions

Get these right and the maintainer's review pass is much faster.

- **British English in prose.** "Licence" (noun), "licensed" (verb),
  "catalogue", "organisation", "behaviour", "favour", "specialised". The
  Zod schema's field is named `license` (US) — that's a schema name, not
  prose, leave it alone.
- **No sentences ending in "is".** Reword: "what the problem is" →
  "how to frame the problem" / "the shape of the problem itself" /
  "what the problem amounts to." The pattern shows up surprisingly often;
  catch it on re-read.
- **"Distinctive move" not "provocative move."** Sitewide convention. The
  word "provocative" is reserved for the rare case where a project is
  taking a deliberately contrarian stance (Prove's anti-AI-training licence
  is the canonical example).
- **Descriptive, not promotional.** Verbs that locate authority in the
  project: "ships", "claims", "reports", "publishes", "states". Avoid:
  "elegant", "powerful", "next-generation", "best", "of course",
  "obviously", "simply", "just" (as in "just runs workflows"). The reader
  should not be able to tell whether the cataloguer likes the project.
- **No ranking.** The catalogue does not rate entries against each other.
  It compares (via `crossrefs`) and contrasts; it does not score.
- **Camp neutrality.** The Three Camps disagree philosophically; the
  catalogue describes the disagreement without taking sides.

---

## Camp colour palette

Camp coding ties content architecture to visual identity: 4px left border
on every card, badge text, section accents in the Three Camps narrative,
inline `<span class="camp-name">` styling in the camps-intro paragraph.

| Camp | Light | Dark |
|------|-------|------|
| Syntactic | `#3E5C76` slate blue | `#6188B8` |
| Verification | `#A1623B` burnt amber | `#C28055` |
| Orchestration | `#5A7A53` moss green | `#88AE7E` |
| Adjacent | `#707070` gray | `#909090` |
| Unclassified | `#B0B0B0` | `#606060` |

Tokens live in `src/styles/global.css`. The `--camp` custom property is
set per page on detail pages via inline style on `<body>`.

---

## Typography stack

Preserved from veralang.dev for visual lineage.

```css
--serif: 'DM Serif Display', Georgia, serif;
--sans:  'Inter', -apple-system, BlinkMacSystemFont, sans-serif;
--mono:  'JetBrains Mono', 'SF Mono', monospace;
```

---

## Workflows

### Adding a new language entry

1. Add `src/content/languages/<slug>.md` matching the schema in
   `src/content.config.ts`. Frontmatter is required; body is optional.
2. (Optional) Write a substantive body to produce a detail page. See
   `DETAIL_PAGE_BRIEF.md` for the working spec (gitignored — it's an
   internal brief, not committed user-facing documentation).
3. Open a PR. Merging to `main` triggers the deploy workflow.
4. Star counts populate on the next Monday cron, or trigger immediately
   via `gh workflow run "Refresh star counts"`.

### Quiet and archived projects

Entries are never removed because a project has gone quiet. An entry comes
out only if its author deletes the repository or the site the entry links
to. Instead, `activityFor()` in `src/lib/activity.ts` marks an entry
"Archived" when its repository is archived, or "Inactive" when it has had no
commit for six months. The status is deliberately prominent: a badge and a
tinted card on the homepage, a notice box above the metadata on the detail
page, and a bold line straight after the one-liner in the markdown
companion, `llms.txt`, `llms-full.txt` and `index.md`. The colour is the
`--inactive` token in `global.css`, outside the camp palette. The status
clears itself at the next weekly refresh if commits resume. Entries without
a `repo:` never get one.

The homepage anchors and the camp prose in `homepage-copy.ts` should point
at active projects. Check them against the labels when the catalogue
changes.

### Refreshing stars manually

```sh
./scripts/setup.sh   # creates .venv/, installs scripts/requirements.txt
GITHUB_TOKEN=$(gh auth token) .venv/bin/python scripts/refresh_stars.py
```

Then commit `src/data/stars.json`. The push triggers a deploy. Homebrew
Python on macOS refuses system-level installs (PEP 668), hence the venv.
See `scripts/setup.sh` for details.

### Maintainer editorial passes go through a PR

When an author submits or updates an entry via PR, that content is
reviewed through its own PR. Any **editorial pass the maintainer makes on
top** — tone/attribution fixes, softening self-reported benchmarks,
convention cleanups, British-English/typography — goes through *its own
PR* too, not a direct push to `main`. The maintainer's subjective edits to
someone's submission should be reviewable the same way the submission was.

(Historical exception: the editorial passes on Plasm `31724fe`, Codex
`95bdd8b`, and the Codex update `0519ef5` were committed straight to main
before this rule was set. They stand; the rule applies from there on.)

This does **not** change the deploy mechanics — a merged PR triggers the
same deploy. It only changes *how the change lands*: branch → PR → review
→ merge, rather than push-to-main.

### Editorial reword

Most editorial copy is dynamic. A change to a language entry cascades to
HTML detail page, markdown companion, llms.txt entry, llms-full.txt block,
homepage card, and sitemap automatically on the next build.

The Three Camps narrative and methodology copy live in
`src/data/homepage-copy.ts`. Edit there; both the HTML page and the
markdown companion pick it up. Per-page surface-specific framing (the
hero copy, the agent-accessible-resources block) lives directly in
`index.astro` and `index.md.ts` respectively — these are deliberately
not shared, because the two surfaces want different framing in those
spots.

### Counts in user-facing surfaces

Every count of "languages tracked" on the live site is derived from
`languages.length` at build time. The only hardcoded count is in
`README.md`, which is rendered by GitHub before the build runs — there
we keep the wording count-free rather than try to inject a number.

---

## Gotchas

Things that have bitten us and are worth flagging up front so the next
person doesn't repeat them.

### "Pages built" ≠ "languages tracked"

Astro's build output reports `X page(s) built`. That's the count of
*HTML routes*, which equals `languages.length + 1` (the `+1` is the
homepage). Endpoint routes — `llms.txt`, `llms-full.txt`, `sitemap.xml`,
`robots.txt`, per-entry `<slug>.md` companions, `ai-plugin.json`,
redirects — are *not* counted in that line, even though they're emitted
by the same build.

The number users see on the live site (e.g. "30 languages tracked" in
the hero, "30 projects" in the lead / `llms.txt` / `llms-full.txt` /
`ai-plugin.json`) comes from `languages.length` directly. It's always
one less than the Astro page count.

When reporting catalogue size in conversation, quote the site's number
(`languages.length`), not the build's `X page(s) built` line. The right
way to verify from the command line is:

```sh
curl -sS https://agentlanguages.dev/ | grep -oE '[0-9]+ languages tracked'
```

This bypasses any browser cache and reads straight from the deployed
HTML.

### Posting a welcome notice — wait for the deploy first

When a new catalogue entry is added and the workflow includes posting a
GitHub-issue notice on the project's own repo, the notice body links to
the entry's detail page (e.g. `https://agentlanguages.dev/languages/<slug>/`).
That URL only exists after the deploy workflow completes — typically ~90
seconds after the push.

Posting the notice before the deploy finishes means recipients clicking
the link immediately get a 404. Self-correcting (the page is live within
a minute or two) but a broken first impression on the issue thread.

The discipline:

1. Push the catalogue entry commit.
2. Wait for `deploy.yml` to complete: `gh run list --workflow=deploy.yml --limit 1 --json status,conclusion --jq '.[0] | "\(.status)/\(.conclusion // "—")"'` until it reads `completed/success`.
3. Verify the URL is live: `curl -sS -o /dev/null -w "%{http_code}\n" https://agentlanguages.dev/languages/<slug>/` should return `200`.
4. Then post the notice.

The same applies whenever a notice body links to a freshly-deployed
surface — not just per-entry detail pages, but also any new markdown
companions, llms.txt entries, or anything else that propagates through
the build pipeline rather than being live on push.

### Hand-tuned code samples — no blank lines inside `<pre>` when content is indented

Detail-page code samples use a hand-tuned HTML pattern (`<div
class="code-sample"><div class="code"><pre>…<span class="kw">…`). That
opening `<div>` starts a CommonMark **type-6 HTML block**, which is
passed through as raw HTML — until the parser hits a **blank line**,
which terminates the block. Anything after the blank line is re-parsed
as markdown.

The damage comes in **two variants**, depending on how the content after
the blank line is indented. Both are breakage; one is just louder.

**Severe — indented 4+ spaces.** Common for nested-block languages
(Graphviz DOT, C-family bodies, anything with a `{ … }` block). Markdown
treats it as an **indented code block**, hands it to Shiki, and Shiki
escapes the `<` in your `<span>` tags to `&#x3C;`. The back half of the
sample renders as literal `<span class="ty">…</span>` text instead of
highlighted tokens. Note the escape is `&#x3C;`, not `&lt;`, so a
`grep '&lt;span'` check sails straight past it.

**Mild — resuming at column 0.** Markdown parses the remainder as a
paragraph, which injects `<p>` tags *inside* the `<pre>`. The tokens
survive, so nothing looks escaped, but the sample loses its indentation
and its line breaks go wrong. This variant emits no `class="line"` and no
`&#x3C;`, so it passes any check that only looks for Shiki's fingerprints.

The fix, in preference order:

1. **Use `<!-- -->` as the separator.** An HTML comment is not a blank
   line to the parser, and renders as nothing inside a `<pre>`, so you get
   the visual gap with the HTML block intact. Contributed by @rileyr on
   the Hale entry, and better than what this file recommended before it.
2. **A comment in the language's own syntax**, styled with `<span
   class="cm">` (e.g. `// nodes: …` in the Fabro DOT sample). Also
   non-blank, but it puts a visible comment in the sample.

Verify after editing a sample with `npm run build`, then check the `<pre>`
in `dist/languages/<slug>/index.html` for **all three** fingerprints —
`class="line"` and `&#x3C;` catch the severe variant, `<p>` catches the
mild one. To sweep the whole catalogue:

```sh
npm run build && python3 -c "
import re, pathlib
for f in sorted(pathlib.Path('dist/languages').glob('*/index.html')):
    for p in re.findall(r'<pre[^>]*>.*?</pre>', f.read_text(), re.S):
        if p.count('class=\"line\"') or '&#x3C;' in p or '<p>' in p:
            print(f.parent.name); break
"
```

Anything it lists renders wrongly, but for one of **two unrelated causes**,
and the fingerprints do not distinguish them. To tell which, look at the
entry's source:

- Source has `class="code-sample"` and a blank line inside the `<pre>` —
  the parser break described above. Fix with `<!-- -->`. Issue #40 fixed
  every existing case.
- Source has a markdown fence (```` ```tacit ````, ```` ```text ````) and no
  `class="code-sample"` — never converted to the hand-tuned pattern, so Shiki
  handles it and there are no hand-tuned colours. Issue #5 converted every
  existing case.

Both routes leave Shiki's fingerprints in the output, so a hit on the sweep
is not by itself evidence of the blank-line bug. Check the source before
concluding which one you have. Both issues are closed and the sweep came
back empty in December 2026, so a hit now comes from a new or edited entry.

---

## Local development

See [README.md](README.md) for the npm commands. tl;dr:

```sh
npm install
npm run dev      # http://localhost:4321
npm run build    # ./dist/
npm run preview  # serves the built site
```

---

## Build pipeline

- **`deploy.yml`** triggers on `push` to `main` AND on `workflow_run`
  after `refresh-stars.yml` completes. The `workflow_run` cascade is
  necessary because commits made by `GITHUB_TOKEN` don't fire `push`
  triggers (GitHub's anti-recursion guard); without it, the weekly
  stars refresh would land but never deploy.
- **`refresh-stars.yml`** runs Mondays 06:00 UTC, or on
  `workflow_dispatch`. Reads `repo:` fields from entry frontmatter, calls
  the GitHub REST API, writes `src/data/stars.json`. Commits the file
  as `github-actions[bot]` only if it changed.
- Both workflows run on Node 24 because every action they use declares
  `node24` itself. They used to force it with
  `FORCE_JAVASCRIPT_ACTIONS_TO_NODE24`, set ahead of GitHub's move off
  Node 20; #37 removed it once the action majors made it a no-op. Do not
  add it back.
- **`engines` is advisory to npm, so a Node floor fails the build rather
  than the install.** Astro 7.4.2 raised `engines.node` from `>=22.12.0` to
  `>=22.23.4`. `npm ci` warns and carries on, because npm enforces `engines`
  only under `engine-strict=true`:

  ```
  npm warn EBADENGINE   required: { node: '>=22.23.4' },
  npm warn EBADENGINE   current: { node: 'v22.23.3', npm: '10.9.9' }
  ```

  `astro build` then exits 1 with "Node.js vX is not supported by Astro!".
  That is what broke the deploy on #81: the runner's `node-version: '22'`
  resolved to 22.23.3, one patch short. `deploy.yml` now pins
  `node-version: '24'` to stay well clear, and `package.json` records the
  floor. A local build will not reproduce this unless your own Node is
  below the floor, so when a build fails in CI and passes locally, read the
  run's EBADENGINE lines before anything else; they name the required and
  current versions outright.

---

## What's currently catalogued

A live list is at `/llms.txt`, and `languages.length` is the only count
worth quoting. Do not restate a total here; it goes stale within days.

The shape as of December 2026, for orientation rather than as a fact to
cite: Verification is the largest camp, Syntactic is about two-thirds its
size, and Orchestration is much smaller than either but the most internally
varied. Unclassified holds a handful of entries with limited public
evidence, and Adjacent holds Plumbing, Marsha, and PlanDL. Verification has the most working
compilers; the one production-ready entry, Hot, is in Orchestration. Secondary
camps are common: more than half the syntactic entries list verification in
`spans_camps`. Edict, Vera and Boruna anchor the syntactic,
verification and orchestration camps on the homepage. The anchors are set by
the `findById` calls in `src/pages/index.astro`, which is the place to check
rather than this sentence.

The homepage camp prose in `src/data/homepage-copy.ts` makes claims about
this shape: which camp has the most working compilers, which overlaps the
others, and which entries stand out. New entries can make those claims false
without touching the file, so re-read it against the distribution when the
catalogue grows. Entry bodies make the same kind of claim ("no other entry",
"the most mature project in the catalogue") and go stale the same way.

To get the current distribution rather than trusting this paragraph:

```sh
grep -h '^camp:' src/content/languages/*.md | sort | uniq -c | sort -rn
```

---

## What this repo is NOT

- Not a Vera marketing site (that's veralang.dev).
- Not a Negroni Venture Studios product. Negroni is credited as the
  originator of the taxonomy; the catalogue is community-maintained.
- Not a benchmark suite (VeraBench is separate, linked from Vera's
  detail page).
- Not opinionated about which camp is right. The Three Camps frame
  describes a real disagreement; the catalogue is its neutral evidence.

---

## Reference

- Genesis essay: ["Three camps alike in dignity"](https://negroniventurestudios.com/2026/05/20/three-camps-alike-in-dignity/)
- Visual lineage: [veralang.dev](https://veralang.dev) (typography,
  three-band brand, machine-readable surface pattern)
- VeraBench: [github.com/aallan/vera-bench](https://github.com/aallan/vera-bench)
- Open work items: see GitHub Issues on this repo.

---

## Maintainer

Alasdair Allan · `alasdair@babilim.co.uk` · GitHub: [aallan](https://github.com/aallan)

When creating commits via an AI assistant, attribute with:

    Co-Authored-By: Claude <noreply@anthropic.invalid>
