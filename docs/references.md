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
