# References

Work by others that bears on oinam.dev: what it is, where it lives, and what there is to learn from
it. One section each, newest last. A reference is something to study, not something to install;
the components and their tools keep to plain HTML, CSS, and JavaScript with no dependencies
(`AGENTS.md`, under Components).

## @shadcn/lint

Added on 2026-11-29. Read that day: the README, `SETUP.md`, `docs/design-systems.md`, and
`docs/evals.md`. It has not been run here.

"An agent-first linter for Tailwind design systems", from the shadcn/ui team. A project says which
styling is allowed; when a coding agent steps outside it, the error names the problem and suggests
the fix from the project's own components, variants, and theme. It is the nearest thing by anyone
else to `public/ui/tools/lint.js`, made for the Tailwind and React world by the team whose
component list is the measure in `docs/roadmap.md`.

- Repository: https://github.com/shadcn-ui/lint
- Package: https://www.npmjs.com/package/@shadcn/lint, version 0.2.5 when read
- License: MIT
- Runs as a plugin for ESLint (9.30 or later) or Oxlint (1.80 or later), on Node.js 20.19 or later
- Reads React (JSX), Vue, and Svelte, in projects on Tailwind v4. shadcn/ui is not required.

### Links

- Setup, written for an agent to follow: https://github.com/shadcn-ui/lint/blob/main/SETUP.md
- Documentation index: https://github.com/shadcn-ui/lint/blob/main/docs/README.md
- The rules: https://github.com/shadcn-ui/lint/blob/main/docs/rules.md
- Adoption, one rule at a time: https://github.com/shadcn-ui/lint/blob/main/docs/adoption.md
- Contracts and custom messages:
  https://github.com/shadcn-ui/lint/blob/main/docs/design-systems.md
- Evals: https://github.com/shadcn-ui/lint/blob/main/docs/evals.md
- React: https://github.com/shadcn-ui/lint/blob/main/docs/react.md
- Vue: https://github.com/shadcn-ui/lint/blob/main/docs/vue.md
- Svelte: https://github.com/shadcn-ui/lint/blob/main/docs/svelte.md

### Its rules, beside ours

It has six rules, and none is on until the project turns it on.

| @shadcn/lint             | What it stops                             | Nearest rule in `lint.js`                                   |
| ------------------------ | ----------------------------------------- | ----------------------------------------------------------- |
| `no-restyle`             | Restyling a component through `className` | None. A page's own stylesheet may style what it likes       |
| `no-raw-colors`          | Raw colors, such as `bg-pink-500`         | `raw-color`                                                 |
| `no-arbitrary-values`    | Arbitrary values, such as `p-[13px]`      | None. Sizes written out in a page's CSS are not checked     |
| `no-inline-styles`       | Inline styles and `<style>` elements      | `inline-style`                                              |
| `no-unknown-classes`     | Classes Tailwind cannot generate          | `unknown-element`, `unknown-attribute`, and `unknown-value` |
| `require-static-classes` | Class names built at run time, unreadable | Not needed. A page is static text                           |

The two linters differ in kind. Theirs holds a project to its own design system, whatever that is,
and reads the system from the project's theme and its components' variants. Ours holds a page to
one system, read from `contract.json`, and also checks things theirs leaves alone: names for
controls, heading order, and the habits the guide warns against.

### What there is to learn

Each of these is a thought to weigh, not a decision. Where one meets an open item in
`docs/ai-native.md`, that item is named.

- **A message that carries the fix.** Their findings are filled in from the project: a component's
  real variant and size names go into the message through placeholders, so the error is the
  instruction. `lint.js` already does this where the contract has the answer: `unknown-attribute`
  and `unknown-value` list what the element takes. Two things of theirs go further. The author of a
  component can write the message for it, by kind of mistake, such as "Set width on the parent
  container." And a note can be added to every finding. Here, `raw-color` says only "Use a token",
  and could name the tokens.
- **Contracts per component.** In `no-restyle`, a pattern on the component's name carries an
  `allow` list, which is the complete list of what that component takes, and an optional `deny`.
  It is close to what `contract.json` does, and it shows one way to say what a page may change
  about a component from outside.
- **A rules-only control.** Their eval runs each task three ways: with no linter; with the rules
  and the linter's findings, for up to three rounds; and with the rules as text but no findings.
  The third run separates what the rules taught from what the linter caught. That is the open item
  "Tell a clean page from a mended one".
- **Temptation and neutral briefs.** Some of their tasks ask for something outside the system, such
  as a pink button; others ask for an ordinary page in no styling words at all. The briefs in
  `evals/briefs/` are of the second kind. A brief that tempts would show whether the guide holds
  when the person asking pulls against it. It belongs with "Briefs that are not for reading".
- **Drift.** They run eight ordinary tasks one after another in the same project, and count what
  has piled up at the end, with the linter enforced and without. Our evals build one page at a
  time, from nothing, so they cannot see this.
- **A red team.** They list the ways an agent got around the linter, and say which were caught. The
  two that were not, plain CSS in a global stylesheet and a new theme token, are worth trying
  against `lint.js`, which does read CSS.
- **A corpus baseline.** A fixed set of real files carries a known count of findings for each rule,
  and the build fails if a count rises. It would let a rule change here be judged against real
  pages, such as the patterns and what is kept in `evals/runs/`, before it lands.
- **Setup as a file for agents.** Their `SETUP.md` is written to an agent: look at the project,
  install, prove it loads, report, and turn nothing on unasked. `public/ui/adopt.md` is the nearest
  page here, for bringing the system into a site that already exists; theirs is a second example to
  hold it against.

### Their figures, and their own doubts

All of this is from their write-up, and none of it has been checked here. On tasks that tempt,
three models of one family began with tens of findings a run and ended at none after feedback,
mostly in one round. The findings helped the smallest model most. Over eight ordinary tasks in a
row, a project with no enforcement ended with 18 to 23 findings, and an enforced one with none.

They say what weakens it: the models and the judge are of one family, corrections cost money,
enforcement did not make first drafts cleaner, and most runs hand the findings straight to the
agent, so what happens inside an editor is mostly unmeasured. The first of these is the same doubt
as "Run the evals with other agents".

## OpenBridge

Added on 2026-12-06. Read that day: the site's home, design, develop, about, terms, and alerts case
pages; the README, license, and `docs/` folder of the web components repository; and, in its
source, `alert-severity.ts`, `alert-list.ts`, and the file names under `alert-icon/icons/`. The
Figma library, the Storybook (a script shell that could not be read), and the full alert case
(which lives in Figma) were not read. Nothing of it has been run here.

"An open-source design system and guideline for building safe, efficient, and scalable interfaces
in maritime and industrial workplaces." It is made by the Ocean Industries Concept Lab at the Oslo
School of Architecture and Design, with an industry consortium,
and has covered the bridges of ships since 2017. It is the most serious public design system for
screens that people work at for hours, in every kind of light, where a missed alert costs more than
a lost sale.

- Site: https://www.openbridge.no
- Web components: https://github.com/Ocean-Industries-Concept-Lab/openbridge-webcomponents
- Figma library: https://www.figma.com/community/file/1468161149546275705
- Alerts case (Figma): https://www.figma.com/community/file/1486019135013729331
- License of the code: each version is AGPL-3.0 for 180 days, then also Apache-2.0. Before then,
  commercial use takes a paid membership of its industry project. The guideline and site are
  Apache-2.0 by their terms page; the name is a trademark.
- Built with Lit, in shadow DOM, with generated wrappers for React, Vue, Angular, and Svelte;
  Google's Material icons and Noto Sans.

### Why it matters here

The components here are for the web in general, and more and more for apps that agents build and
people work in: dashboards, consoles, tools kept open all day. OpenBridge is a system for exactly
that kind of screen, held to standards written for it: IMO's ergonomic criteria for bridge
equipment, IEC 62288 for how navigation screens present information, and IEC 62923, Bridge Alert
Management, for how alerts are ranked and answered. It shows what a design system has to carry
once a page is not read and left but worked at, and it shows it on the web, as web components.

It also differs from Oinam UI on almost every choice of how to build, which makes it a useful
measure. It is Figma first, for designers, and Oinam UI is a guide first, for agents. It ships a
package with a framework under it and four wrappers, and Oinam UI is plain files to copy, with no
dependencies and no shadow DOM (`why.md`, under "No shadow DOM" and "No framework"). Its code is
under a delayed license, and Oinam UI is MIT. So nothing is taken from it but ideas, and its
values and code stay where they are.

### What was taken, in 0.15.0

- **Lighting, beside light and dark.** OpenBridge has four palettes, `bright`, `day`, `dusk`, and
  `night`, set by `data-obc-theme` on `<html>`, and a dimming button in its top bar that switches
  them. Oinam UI now has `lighting/bright.css` and `lighting/night.css`, set by `data-lighting` on
  `<html>`, and `<onm-lighting>`, where day and dusk are the two themes it already had. The colors
  are worked out here, from our own contrast rules; none are copied. Why is in `public/ui/why.md`,
  under "Lighting, beside light and dark".
- **Alerts that wait for an answer.** Its alerts have severities (alarm, warning, and caution, and
  a newer set of levels from critical to diagnostic), states (unacknowledged, acknowledged,
  silenced, and rectified), a priority order for sorting, counts with names for a screen reader,
  and, in the alerts case, history, blocking, and shelving. Oinam UI now has
  `patterns/alerts.html` and a rule in the guide: such an alert is never a toast, stays until it is
  acknowledged and cleared, says its severity and its state in words, and is ordered by severity.
  OpenBridge's alerts flash, at a tempo its source sets by severity and phase; the pattern does not flash, since flashing harms some
  readers, and uses weight and order instead.
- **A trade's own standards.** `public/ui/compliance.md` now has a section on standards that sit
  on top of WCAG, with OpenBridge as the worked example.

### What is left to weigh

Each of these is a thought, not a decision.

- **Component sizes.** It draws every component at one of four sizes, `regular`, `medium`,
  `large`, and `xl`, set by a class on `<body>`. Why each size exists was not read.
  Oinam UI's `--control` tokens and `levels/aaa.css` are halfway there; a size sheet would be a
  variation of tokens alone.
- **Visual snapshots and keyboard tests on every change.** Its README says keyboard navigation and accessibility are tested on every change, next to visual snapshots, and its repository keeps a baseline picture of each story. How a change that moves one is handled was not read. `tools/see.js` takes the pictures but compares nothing.
- **Design cases.** It proves itself on whole jobs: propulsion, instruments, automation, small
  screens, and alerts. The patterns here do this in miniature; a case is a pattern with its
  reasons written out at length, and the evals in `evals/` are another way to the same end.
- **A connector diagram.** Its repository has one, as Oinam UI has `<onm-flow>`. Not compared yet.

## LLM UI Smells

Added on 2026-12-07. Read that day, through the GitHub API: the gist's one file at its seventh
revision, and its 18 comments. The essay linked in the comments was not
read. The gist states no license, so this section summarizes it and takes only ideas.

A catalog of the habits that make an interface look generated, why models fall into them, and
what to do instead, written by GitHub user birep. Its test comes from film: a camera move with no
motive is the director showing off, and so is a glow, a badge, or a label that tells the reader
nothing. If a flourish does not show a state, lead the eye to an action, or say where the reader
is, cut it. That is the guide's own last question, "if it went, would anything be lost?", put
another way.

- Gist: https://gist.github.com/birep/bb865b2799d3f86d55fde62d7911afbb
- Created 2026-10-18, last revised 2026-11-13

### Its smells, beside ours

| The smell                                                                    | Where Oinam UI stands                                                                                                          |
| ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Monospace "eyebrows", such as `01 — OVERVIEW` or `// STATUS: OPTIMAL`        | Held. The guide bans capitals above headings and numbered sections; `capitals` catches the forced case, not a `//` or a `01 —` |
| Context leakage: the stack, the brief, or the server's state in the copy     | Not held. Nothing in the guide or `craft.md` names it                                                                          |
| Pulsing badges and fake telemetry: `LIVE`, `SYNCED`, `VERIFIED` on constants | Mostly held. No badge on ordinary text, no looping motion. A badge for a state that never changes is not named                 |
| Violet gradients and aurora blobs                                            | Held by the system itself: two flat colors; `gradient` and `raw-color`                                                         |
| Cards in cards, and a colored tab on a card's edge                           | Held: `nested-card`, and "reach for space and type before a border"                                                            |
| Emoji as icons                                                               | Held: `emoji`, and no icon that only decorates                                                                                 |
| Marketing copy                                                               | Partly held: "say the particular thing" and `vague-label`. The hype words and the hint that repeats its button are not named   |
| The second-order trap: cream paper, an editorial serif, terracotta           | Not named. The system's own colors rule out most of it                                                                         |

### What there is to learn

Each of these is a thought to weigh, not a decision. Most of the gist confirms what the guide
already says; these are the parts it does not. They belong with "The habits, documented" in
`docs/ai-native.md`, which this catalog is close to in shape.

- **Context leakage.** The one smell with no rule here. A model tends to put what it was told on
  the page: a brief that says "it runs in the browser" becomes a heading about running in the
  browser. Its examples go further than the stack: the server's state written for the reader ("Not
  processed yet"), and a database field turned into a button's label. A line in the guide, and in
  `craft.md` under Words, could say that the brief is for the agent and the page is for the
  reader. One care for this site: on oinam.dev the way a page is built is often the subject, so
  saying so here is content, not leakage.
- **A brief that tempts the leak.** A brief full of how the page must be built, and no copy, would
  show whether the guide holds against it. It is the same kind of brief as @shadcn/lint's tasks
  that tempt, above, and belongs with "Briefs that are not for reading".
- **A badge for a state that never changes.** "Active" on an account that is always active, or
  "Verified" on the site's own logo. The guide could say it outright: a status badge marks a state
  that can be otherwise, and the normal state gets none.
- **Words that only repeat.** A hint beside a button that says what the button says, and a disabled
  button whose label is an instruction ("Select items to import"). Both belong in `craft.md`, under
  Words or Components and their states.
- **Hype words.** Elevate, supercharge, unleash, empower, seamless, and "not just a dashboard, it's
  your command center". A word list is cheap for `lint.js`, as `vague-label` already is; whether it
  would catch more than it bothers is a question for the evals.
- **The second-order trap.** An agent told to avoid the violet average can land on the next one:
  cream paper, a high-contrast serif with a monospace beside it, terracotta or sage, and `//` on
  headings. Naming it in the habits keeps the catalog from steering toward a new average. A question
  of our own follows from it: whether ink and cloud will one day read as an average of their own.
- **Model or harness.** A commenter asked how much of the smell comes from the harness around the
  model rather than the model, and no one answered. It is the same doubt as "Run the evals with
  other agents".

### Its own doubts

Its three causes, the pull to the average, raters who reward flash, and the brief leaking onto
the page, are asserted, not shown. Two commenters said the gist itself reads as written by a
model, and its prose has the tells it warns against in pages. One argued that a shared look is
what a design system is, and that each case should be judged on its merits. One said that handing
a model the gist before it built a page made the page noticeably cleaner; that is one report, not
a measure.

## TasteLab

Added on 2026-12-17. Read that day: the README and most of the source, at commit `5f9d308`. It was
not run. Its `Cargo.toml` says MIT but the repository has no license file, so this section takes
only ideas, and no code.

A local web page and MCP server from PostHog, by which an agent asks a person about a design before
it writes the real code. The agent sends a round of one to twelve items: sketches in HTML, pairs to
choose between, wording to edit in place, questions, or a canvas to draw on. The person accepts,
doubts, or rejects each, and the agent, which has been waiting, gets the answers as data. Oinam UI
teaches an agent before it builds and checks the page after; this asks the owner in between, which
nothing here does yet.

- Repository: https://github.com/PostHog/tastelab
- Created 2026-12-09, six commits over two days, written in Rust

### What there is to learn

Set aside on 2026-12-17, at the owner's word, to come back to later. The first two are the ones to
start with, and are listed in `docs/ai-native.md`.

- **Different directions first.** On an open question, such as a new page, it asks for three or
  four layouts that differ in structure, "not 5 minor tweaks of the same layout". The guide here
  goes straight to one page. A few lines in `guide.md`, with evals before and after.
- **A way to say "wrong direction".** A round comes back as on track, refine, or rethink. On
  rethink, or when most items are turned down, the agent must stop polishing that layout and ask
  again or start over. The guide has no such rule.
- **Verdicts and reasons that can be counted.** Accept, maybe, or reject, with a tag such as "too
  generic", "too busy", or "AI slop". The evals leave "does it look made?" to a person, and have
  no set way to write the answer down; this would be one.
- **Edits, not opinions.** A heading mended in place goes back to the agent as the exact words
  before and after.
- **A review page of our own.** Later: the same idea, built from the real components, so that what
  is approved is what is built. Choosing among the label palettes at `/colors/pantone/` would have
  been a good first use.

### What to be careful of

- Its sketches start from white, grey, and Inter, near the look the guide steers away from. A
  project can give it stylesheets, but they are pasted into the sketch, so the imports in `ui.css`
  would not load; each file would have to be listed. The components' scripts are not loaded either.
- It checks neither accessibility nor quality, so a sketch can be approved that the linter fails.
- It suits an open question. For a small change, a round costs more than it gives.
- It had a saved profile of a person's taste, and dropped it the next day without saying why. A
  written standard that the owner approves, as `craft.md` is, seems the safer place for taste.
