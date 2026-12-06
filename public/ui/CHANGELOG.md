# Changelog

Every version of Oinam UI, newest first. The version a project has is the `version` in its own copy
of `registry.json`.

Each entry says what changed and, under "What to do", what a project that upgrades must change in
its own pages. An agent upgrading a project reads every entry above the version the project had,
oldest first, and does each "What to do" in turn. The steps are in `guide.md`, under "Upgrade".

The numbers mean what they say:

- The last number changes for a fix. Nothing in a page needs to change.
- The middle number changes when something is added. Nothing in a page needs to change.
- The first number changes when a page that worked may stop working: a class, an element, an
  attribute, or a token was renamed or removed. Before 1.0.0, the middle number does this job too.

## 0.15.0

2026-12-06

Lighting, and alerts that wait for an answer: two things a web app needs once people work at it for
hours, in whatever light there is. Both are ideas taken from OpenBridge, the maritime design
system; why is in `why.md`, under "Lighting, beside light and dark".

- `lighting/bright.css` and `lighting/night.css`, new. Bright is for strong light: a white ground,
  black ink, and darker rules and edges. Night is for the dark: a black ground, a warm ink, and
  dimmed tones, hues, and accent, with nothing brighter than the ink. Each applies while `<html>`
  has `data-lighting="bright"` or `"night"`, and holds its own color scheme. Both keep text at 7 to
  1 at every level. Link them after `ui.css` and any variation, and before `levels/aaa.css`.
- `lighting.js`, new: `<onm-lighting>`, around a `<select>` or radio buttons, offers `auto`,
  `bright`, `light`, `dark`, and `night`, where light and dark are the two themes. It keeps bright
  and night under the `lighting` key in `localStorage`. Its page is `components/lighting.md`.
- `theme-init.js` puts a stored lighting back before the first paint. From bright or night, a
  press of `<onm-theme>` now goes to the nearer theme, light from bright and dark from night, and
  leaves the lighting, whose sheet would otherwise hide the theme.
- `ui.js` now loads `lighting.js` too.
- `patterns/alerts.html`, new: alerts that wait for an answer, counted in the title, grouped by
  state, ordered by severity, with each state said in words. The guide has a new rule to go with
  it: an alert that needs an answer stays on the page, and is never a toast.
- A button inside a danger alert is now drawn in the alert's own two colors, and so is its focus
  ring. Before, both were ink on an ink fill: a ghost button could not be read, and a focused
  button showed no ring.
- The linter fails a page that offers or sets bright or night lighting without linking its sheet,
  under `lighting-unlinked`.
- `compliance.md` has a new section, "Standards of a trade", on standards that sit on top of WCAG,
  and `accessibility.md` one on lighting and the levels.

### What to do

Nothing is renamed or removed, and a page that worked keeps working.

1. Run the installer again to take the new files. A project that linked a release changes `0.14.0`
   to `0.15.0` in its links.
2. If a page of the project used an element named `onm-lighting` of its own, rename the
   project's: the `onm-` prefix belongs to the system.
3. If a page writes `theme-init.js` into itself rather than linking it, paste in the new one; the
   linter accepts only a copy that matches the file. A page that links it needs nothing.
4. `theme-init.js` now acts on `bright` or `night` stored under the `lighting` key in
   `localStorage`. If the project stores its own values under that name, any others are left
   alone; if it stores `bright` or `night` for another purpose, rename the project's key.
5. An app used for long hours, such as a console or a dashboard, may now offer lighting: link the
   two sheets and add `<onm-lighting>`, as `components/lighting.md` shows. A page with alerts that
   wait for an answer should follow `patterns/alerts.html`.

## 0.14.0

2026-12-03

A diagram to read and to edit. `<onm-flow>` draws nodes, zones, and the connections between them
from markup that reads as content without the script, and lets a reader pan, zoom, drag, connect,
select, delete, undo, and save, with the pointer or with the keyboard alone.

- `flow.css` and `flow.js`, new: `<onm-flow>`, with `<onm-flow-zone>`, `<onm-flow-node>`, and
  `<onm-flow-edge>` inside. Every node is in the tab order, every change is said aloud, and the
  list of connections stays under the canvas with a button to remove each. Every change goes
  through one function, `reduce()`, over one object, `{ nodes, edges, viewport }`, which `save()`
  writes as JSON, `load()` reads back, and `store` keeps in `localStorage`. Its page is
  `components/flow.md`, which also lists what is left for later: automatic layout, lines routed
  around nodes, a minimap, drawing only what is in view, and editing together.
- The linter fails an `<onm-flow-edge>` whose `from` or `to` names no element on the page, under
  `broken-reference`.
- `ui.js` now loads `flow.js` too. A page that takes `ui.js` and draws no diagram fetches it and
  does nothing with it; a page that minds can load only the scripts it uses.

### What to do

Nothing. No class, element, attribute, or token was renamed or removed. If a page of the project
already used an element named `onm-flow`, `onm-flow-zone`, `onm-flow-node`, or `onm-flow-edge` of
its own, rename the project's: the `onm-` prefix belongs to the system.

## 0.13.0

2026-12-02

A written standard, and a level for every page. Three new documents set the bar a page must clear
and say who does what to clear it, and the linter learned the rules a program can check. Why is in
`why.md`, under "A standard, written down" and "Accessibility levels, chosen and declared".

- `craft.md`, the design standard: rules, with must and never, for purpose, hierarchy, space,
  alignment, color, states, forms, words, responsiveness, motion, and patterns, and twelve
  questions to answer before handing a page back. The guide's "Make the first draft look made" is
  now its short form.
- `accessibility.md`: every page is built to WCAG 2.2 AA at the least, which is Base, or to AAA.
  How to choose, and, at each level, what the system does, what the linter catches, and what is
  left to the page.
- `levels/aaa.css`, new: linked last, it raises steps 7 and 8 to 7 to 1 or better and every
  control to at least 44 pixels. A page that links it declares
  `<meta name="onm-accessibility" content="AAA">`.
- `compliance.md`: the gates a page passes before it ships, a recipe for running them in CI, and
  the system's part in accessibility, security, privacy, supply chain, licenses, and browsers.
- The edges of fields, switches, and sliders were 1.8 to 1 against the page, under the 3 to 1 that
  WCAG asks. They now use `--color-6`, which moved from 40% to 46% of 9 in 1 and stands at 3.3 to 1
  or better in Base and in every color on `/colors/`. Outlined buttons, badges, and alerts keep
  `--color-5`.
- Eight new rules in the linter: `vague-label`, `faint-text`, `focus-hidden`, `missing-lang`,
  `missing-title`, `zoom-blocked`, `positive-tabindex`, and `accessibility-level`.
- The MCP server serves the three documents as the tools `craft`, `accessibility`, and
  `compliance`. The skill asks for all three to be read, and for a level to be chosen.

### What to do

Nothing is renamed. A page looks the same apart from the darker edges of its fields, and may now
have lint findings it did not have before.

1. Run the installer again to take the new `ui/` files, among them `craft.md`, `accessibility.md`,
   `compliance.md`, and `levels/aaa.css`. A project that linked a release changes `0.12.0` to
   `0.13.0` in its links.
2. If the project's own styles set the edge of a field or a control with `--color-5`, change it to
   `--color-6`.
3. Run `node ui/tools/lint.js` on the project, and mend each new finding:
   - `vague-label`: rewrite the button or link to say what it does: "Read the fees", not
     "Learn more".
   - `faint-text`: a `color` set to `--color-3` to `--color-6` becomes `--color-7` or darker.
   - `focus-hidden`: delete the `outline: none` or `outline: 0` from the `:focus` rule, or draw a
     ring of the project's own in its place.
   - `missing-lang`: add `lang`, such as `<html lang="en">`.
   - `missing-title`: add a `<title>` to the page's head.
   - `zoom-blocked`: set the viewport to `width=device-width, initial-scale=1`, and nothing more.
   - `positive-tabindex`: change the tabindex to `0`, and put the element where it belongs in the
     page's order.
   - `accessibility-level`: declare AAA and link `levels/aaa.css` together, or neither.
4. Choose a level for the project's pages, as `accessibility.md` says. For AAA, link
   `ui/levels/aaa.css` last, after `ui.css` and any variation, add the meta tag, and work through
   that page's table of what is left to do by hand.
5. Add the new documents to the project's `AGENTS.md` note, if it lists the files to read:
   `ui/craft.md` and `ui/accessibility.md`, before designing any page.

## 0.12.0

2026-11-30

Colors in nine numbered steps. The neutral colors are now `--color-1` to `--color-9`, in place of
seven named ones. 1 is cloud, the page; 2 is milk, a surface above it; 5 is the middle; 9 is ink.
The steps flip with the theme, so 1 is always the ground and 9 always the text. Why is in
`why.md`, under "Nine numbered steps".

- Every color token was renamed to its step. Each keeps its exact value, so a page looks the same.
- Two steps are new: `--color-3`, a quiet solid fill (6% of 9 in 1), and `--color-6`, a strong
  edge or a mark (40% of 9 in 1).
- `--color-wash` keeps its name. It is see-through, so it is not a step.
- The pages on `/colors/` show all nine steps, and each color's stylesheet sets `--color-9`,
  `--color-1`, and `--color-2` in place of ink, cloud, and milk.

### What to do

A page or stylesheet that names an old token stops getting its color. Rename each one, in every
file the project owns (its own styles, its variation, and any color stylesheet from `/colors/`).
Rename the longer names first, so `--color-ink-soft` is not caught as `--color-ink`:

| Old                   | New         |
| --------------------- | ----------- |
| `--color-ink-soft`    | `--color-8` |
| `--color-ink-faint`   | `--color-7` |
| `--color-line-strong` | `--color-5` |
| `--color-ink`         | `--color-9` |
| `--color-cloud`       | `--color-1` |
| `--color-milk`        | `--color-2` |
| `--color-line`        | `--color-4` |

1. Run the installer again to take the new `ui/` files. A file the project changed is kept, with
   the new one beside it as `.new`; carry the renames into it.
2. Rename the tokens above in the project's own files. One pass with this pattern finds them all:
   `--color-(ink-soft|ink-faint|line-strong|ink|cloud|milk|line)(?![\w-])`.
3. A project that linked a release changes `0.11.0` to `0.12.0` in its links.
4. Search the project for `--color-ink`, `--color-cloud`, `--color-milk`, and `--color-line` once
   more; none should remain. The linter does not catch an old token name, and a missed one leaves
   its color unset.

## 0.11.0

2026-11-28

Icons. Every icon in Oinam's products and assets is now Phosphor's, so they are drawn by one hand.

- `icons/phosphor/` holds Phosphor 2.1.1, untouched, in four weights: regular, bold, fill, and
  duotone, 1,512 icons in each, with Phosphor's MIT license beside them.
- `icons/icons.json` lists every icon with its categories and tags, so an agent can find one by
  what it means.
- `icons.md` says which weight goes where, how to inline an icon, and what to do when one is
  missing. The guide has a short "Icons" section that points to it.
- `icons/oinam/` is where Oinam's own icons will go, drawn in Phosphor's hand. It is empty.
- The registry names the icons under `icons`. The installer takes `icons.md` and `icons/icons.json`,
  but not the icons themselves: a project copies the few it uses.
- The icons are not frozen into the release, because they are inlined, never linked.

### What to do

Nothing in a page has to change. A project with icons of its own, or from another set, should
replace them with Phosphor's when it next touches them:

1. Find each icon's match in `icons/icons.json`, by name or tag.
2. Copy that icon from `icons/phosphor/regular/` inline, with `width="1.25em" height="1.25em"`,
   `fill="currentColor"`, and `aria-hidden="true"`, as `icons.md` shows. Its `viewBox` is
   `0 0 256 256`.
3. Remove any CSS that set a stroke on the old icons, since Phosphor's are filled shapes.
4. Keep `icons/phosphor/LICENSE.txt` in the project.

## 0.10.1

2026-11-27

Every file says where it came from. A stylesheet or a script taken into a project travels on its
own, and a reader who finds it there should be able to find the rest.

- Every stylesheet and script in `ui/`, the fonts' stylesheets, the patterns' stylesheet, and the
  tools now carry one line in their opening comment: "From Oinam UI at https://oinam.dev/ui/, under
  the MIT license." A test holds every file to it.

### What to do

Nothing in a page has to change. Running the installer again brings the new line into every file.
A file the project has changed is kept as it is, with the new one beside it as `.new`; add the
line by hand there, or leave it.

- A page that links a release may change `/ui/releases/0.10.0/` to `/ui/releases/0.10.1/`.

## 0.10.0

2026-11-27

One prefix for everything the system names. Every custom element is renamed from `o-` to `onm-`,
and every class takes the same prefix: `<o-card>` is now `<onm-card>`, and `class="button"` is now
`class="onm-button"`. A one-letter prefix, and classes with no prefix at all, were likely to clash
with another library's elements or a site's own `.button` and `.input`. `onm-` is the system's
alone, and one prefix on both makes the system's names plain to see in a page.

What is not renamed: the attributes and their values (`gap`, `data-variant`, `tone`, and the
rest), the tokens (`--color-ink` and the others), the cascade layers, the file names, and the
component names in `registry.json` and the addresses of their pages. `classless.css` selects no
class, so a classless page is unchanged.

- Every stylesheet, script, and component page, `guide.md`, `why.md`, `adopt.md`, the skill, the
  patterns, `contract.json`, and `registry.json` use the new names.
- `tools/lint.js` knows the new names. It reports an `o-` element as `unknown-element`, and a class
  of the old names is no longer one of the system's, so it is not checked.
- The id `tabs.js` gives a set of tabs without one starts `onm-tabs-`.

### What to do

A page that worked with 0.9.0 does not work with 0.10.0 until every name below is changed: its
elements lose their look and, for the scripted ones, their behavior. Change them all, in markup, in
the project's own stylesheets and scripts, and in any `querySelector`, `closest`, `matches`, or
`classList` call. Then run `tools/lint.js` over every page and look at each one.

Elements, in opening and closing tags and in selectors:

- `<o-accordion>` is now `<onm-accordion>`.
- `<o-alert>` is now `<onm-alert>`.
- `<o-avatar>` is now `<onm-avatar>`.
- `<o-badge>` is now `<onm-badge>`.
- `<o-button-group>` is now `<onm-button-group>`.
- `<o-card>` is now `<onm-card>`.
- `<o-copy>` is now `<onm-copy>`.
- `<o-empty>` is now `<onm-empty>`.
- `<o-example>` is now `<onm-example>`.
- `<o-field>` is now `<onm-field>`.
- `<o-grid>` is now `<onm-grid>`.
- `<o-input-group>` is now `<onm-input-group>`.
- `<o-item>` is now `<onm-item>`.
- `<o-menu>` is now `<onm-menu>`.
- `<o-prose>` is now `<onm-prose>`.
- `<o-ratio>` is now `<onm-ratio>`.
- `<o-row>` is now `<onm-row>`.
- `<o-scroll>` is now `<onm-scroll>`.
- `<o-skeleton>` is now `<onm-skeleton>`.
- `<o-spinner>` is now `<onm-spinner>`.
- `<o-stack>` is now `<onm-stack>`.
- `<o-table>` is now `<onm-table>`.
- `<o-tabs>` is now `<onm-tabs>`.
- `<o-theme>` is now `<onm-theme>`.
- `<o-toast>` is now `<onm-toast>`.
- `<o-toggle-group>` is now `<onm-toggle-group>`.
- `<o-tooltip>` is now `<onm-tooltip>`.
- `<o-wrap>` is now `<onm-wrap>`.

Classes, in `class` attributes and in selectors (`.button` becomes `.onm-button`):

- `class="breadcrumb"` is now `class="onm-breadcrumb"`.
- `class="button"` is now `class="onm-button"`.
- `class="choice"` is now `class="onm-choice"`.
- `class="dialog"` is now `class="onm-dialog"`.
- `class="eyebrow"` is now `class="onm-eyebrow"`.
- `class="facts"` is now `class="onm-facts"`.
- `class="input"` is now `class="onm-input"`.
- `class="lede"` is now `class="onm-lede"`.
- `class="pagination"` is now `class="onm-pagination"`.
- `class="popover"` is now `class="onm-popover"`.
- `class="progress"` is now `class="onm-progress"`.
- `class="slider"` is now `class="onm-slider"`.
- `class="toggle"` is now `class="onm-toggle"`.

- A project that built elements of its own under the system's rules keeps its own prefix; nothing
  of it changes.
- A page that links a release changes `/ui/releases/0.9.0/` to `/ui/releases/0.10.0/`, and its
  names as above.

## 0.9.0

2026-11-27

A way in without classes. A page of plain HTML can now take the system with one link, and no class
or custom element in it. Nothing is renamed or removed, and `ui.css` is unchanged.

- `classless.css`: a stylesheet that stands in for `ui.css` on a page with no classes. It imports
  the same `tokens.css` and `base.css`, then dresses the bare elements as their components look: a
  submit `<button>` as the solid `.button`, any other button as the outline, `<input>`,
  `<textarea>`, and `<select>` as `.input`, a `<label>` around a checkbox as `.choice`, a `<table>`
  as `<o-table>`, a run of `<details>` as `<o-accordion>`, and `<dialog>` as `.dialog`. The body
  becomes one column at a measure made for reading, and the writing in it gets the rhythm of
  `<o-prose>`. An element with a class of its own is left alone. Its rules sit in a layer named
  `classless`, after `base` and before `layout` and `components`.
- `classless.html`: a page made with that one link and nothing else, at `/ui/classless`.
- `registry.json`: `all.classless` names the sheet, so the installer takes it, and a release
  holds it.
- `why.md`: why this is a separate sheet, and Base still is not classless.

### What to do

Nothing in a page has to change. Running the installer again takes `classless.css` and the new
`registry.json` and `why.md`.

- A page that links `ui.css` keeps it, and does not add `classless.css` after it: the layer that
  comes last in the page wins, so its bare buttons and fields would be dressed over the
  components. The other way round works. A classless page that grows into the components links
  `ui.css` after `classless.css`, and the components win wherever the two speak.
- A project with pages of plain HTML that it styled by hand to look like the system, such as a
  readme rendered to a page or a quick form, may link `classless.css` instead and delete the rules
  it wrote, after looking at the page in light and in dark.
- A page that links a release may change `/ui/releases/0.8.0/` to `/ui/releases/0.9.0/`.

## 0.8.0

2026-11-24

Color for kinds and for the one action. Color now has three jobs, and only three: a status (the
tones of 0.7.0), a kind (six numbered hues), and the one main action (the accent). Base still has
two colors for everything else, and nothing is renamed or removed.

- `<o-badge hue="1">` to `hue="6"`: a badge that names a kind of thing among others, such as the
  topics on each item of a listing, may take a hue. A page gives each kind its own number and keeps
  to it. A kind badge has squarer corners than a status badge, so the two are told apart in one
  row.
- `<button class="button" data-variant="accent">`: the solid button in color, for the one main
  action of a group, when it must stand apart from the outline and ghost buttons beside it. It
  takes the solid button's place. Its hover leans toward ink instead of fading.
- `tokens.css` and `tokens.json`: fourteen new tokens. `--color-hue-1` to `--color-hue-6`, each
  with a `-fill`, at 7 to 1 or better on its fill in light and dark; and `--color-accent`, at 3 to
  1 or better against cloud and milk, with `--color-accent-text` for its label, at 4.5 to 1 or
  better on it.
- `tools/lint.js`: an accent button counts as solid for `two-solid-buttons`, and two new findings:
  `wordless-hue`, a hued badge with no words, and `hue-and-tone`, a badge with both.
- `guide.md` and `why.md`: the color rule is now one rule with three jobs, and what color is still
  not for.

### What to do

Nothing in a page has to change. Replace `tokens.css`, `tokens.json`, `badge.css`, `button.css`,
`ui.css` (its header names the version), `tools/lint.js`, `guide.md`, `why.md`, `contract.json`,
`components/badge.md`, `components/button.md`, and `registry.json`; running the installer again does
all of it.

- A page whose badges name kinds of things, such as topics or categories, in plain outlined badges
  may give each kind a hue: `<o-badge hue="1">Design</o-badge>`. Keep one number per kind across
  the project, and keep `tone` for statuses. Never put both on one badge.
- A group whose main action must stand apart may change its solid button,
  `<button class="button">`, to `<button class="button" data-variant="accent">`. Leave the others
  outline or ghost. Do not make an accent of a button beside another solid one; the linter reports
  it.
- A project that gave its main action or its tags colors of its own may use these instead, and
  delete its own tokens and the page rules that set them.
- A variation that already declares a token named `--color-accent`, `--color-accent-text`, or
  `--color-hue-1` to `--color-hue-6` or their `-fill`s, now sets the system's. Keep each hue at 4.5
  to 1 or better on its fill, and the accent at 3 to 1 against the variation's cloud and milk with
  its label at 4.5 to 1 on it, in light and in dark, or rename it.
- A page that links a release may change `/ui/releases/0.7.0/` to `/ui/releases/0.8.0/`.

## 0.7.0

2026-11-23

Status tones: the one place the system uses a hue, for a status read at a glance, on badges and
alerts. Base still has two colors, and nothing is renamed or removed.

- `<o-badge tone="success|warning|danger|info">`: a badge whose status sits among others like it,
  such as Verified, Unverified, and Failed on each row of a report, may take a tone. The word still
  says it. `variant="solid"` turns a tone over.
- `<o-alert tone="success|warning|danger|info">`: an alert may take the tone of what it says. Its
  weight still carries the meaning, so `variant="warning"` takes `tone="warning"`, and
  `variant="danger"` takes `tone="danger"`, which turns the tone over.
- `tokens.css` and `tokens.json`: eight new tokens, `--color-success`, `--color-warning`,
  `--color-danger`, and `--color-info`, each with a `-fill` to sit on, each with a light and a dark
  value. A status color is only ever set on its own fill, at 7 to 1 or better.
- `tools/lint.js`: two new findings, `wordless-tone` for a toned badge with no words, and
  `tone-disagrees` for an alert whose tone and variant say different things.
- `guide.md` and `why.md`: when a hue is allowed, and why the two-color rule bends here and nowhere
  else.

### What to do

Nothing in a page has to change. Replace `tokens.css`, `tokens.json`, `badge.css`, `ui.css` (its
header names the version), `alert.css`, `tools/lint.js`, `guide.md`, `why.md`, `contract.json`,
`components/badge.md`, `components/alert.md`, and `registry.json`; running the installer again does all of it.

- A project that gave its statuses colors of its own may use the tones instead: set
  `tone="success"`, `tone="warning"`, or `tone="danger"` on the `<o-badge>`, and delete the
  project's own status tokens and the page rules that set them. For example, a variation's
  `--ink-verified` and `--ink-verified-fill` become `--color-success` and `--color-success-fill`,
  and `o-badge.ink-stamp[data-stamp="verified"]` becomes `<o-badge tone="success">`; unverified is
  `warning`, and failed is `danger`.
- A variation that already declares a token named `--color-success`, `--color-warning`,
  `--color-danger`, or `--color-info`, or one of their `-fill`s, now sets the system's. Keep each
  pair at 4.5 to 1 or better, in light and in dark, or rename it.
- A page that links a release may change `/ui/releases/0.6.0/` to `/ui/releases/0.7.0/`.

## 0.6.0

2026-11-22

For sites that already exist: bringing the system into one that has its own styles, build, and
years of pages. Nothing is renamed or removed.

- `adopt.md`: a new document on adopting the system into an existing site: where the copy goes,
  folding it into a Sass or bundler build with its layers, joining the site's tokens, old content,
  and the linter. `guide.md` points to it.
- `install.sh --runtime`: takes only what a page loads, the stylesheets, the scripts, and the
  fonts, for a site whose generator would publish the documents as pages. Run again, the copy stays
  that way; `--full` brings in the rest.
- `<o-theme auto>`: a third state, back to following the system. Without `auto`, it works as
  before.
- `theme.js` and `theme-init.js`: a stored theme other than `light` or `dark`, such as `auto`, now
  follows the system. Before, `theme-init.js` read it as light. Both also set `data-theme-choice`
  on `<html>`: `light`, `dark`, or `auto`.
- `tools/lint.js`:
  - `lint-allow-start <rules>: <reason>` and `lint-allow-end` set rules aside for a region, and
    `all` sets every rule aside there. A region left open, or an end with no start, is a new
    finding, `unclosed-allow`.
  - The code of `theme-init.js`, written into a page as it is, is no longer reported as inline
    script.
  - A style attribute in an SVG now says to use the SVG's own attributes.

### What to do

Nothing in a page has to change. Replace `theme.js`, `theme-init.js`, `tools/lint.js`, `guide.md`,
`why.md`, `contract.json`, `components/theme.md`, `ui.css` (its header names the version), and
`registry.json`, and add `adopt.md`; running the installer again does all of it. If the project
stored its own value under the `theme` key in `localStorage` and relied on anything but `light` or
`dark` meaning light, it now follows the system. A page that links a release may change
`/ui/releases/0.5.0/` to `/ui/releases/0.6.0/`.

## 0.5.0

2026-11-22

Releases to link. Nothing in the components changed.

- Each version from this one on is also served, frozen, at
  `https://oinam.dev/ui/releases/<version>/`: the stylesheets, the scripts, and the fonts, exactly
  as they were released, cached for a year. A page that links a release instead of taking a copy
  keeps its look when a later version renames a class or a token.
- `guide.md`: a new section under Install, "Linking instead", says when to link and how. A project
  an agent builds still takes a copy.

### What to do

Nothing in a page changes. Replace `guide.md`, `why.md`, `ui.css` (its header names the version),
and `registry.json`. A page that links `https://oinam.dev/ui/ui.css` or another file under `/ui/`
directly may change its links to `https://oinam.dev/ui/releases/0.5.0/` with the same file names,
to stop taking new versions unasked.

## 0.4.1

2026-11-22

A fix.

- `<o-copy>`: the Copy button sat a few pixels high beside a single line of code. It now sits on
  the middle of the first line, so a one-line block has it centered, and a longer block has it
  beside the line it starts with.

### What to do

Replace `copy.css` with the new one. Nothing in a page changes.

## 0.4.0

2026-11-21

Tools and documents for agents. Nothing in the components changed.

- `contract.json`: what each element and class accepts, as data: its attributes, their values, what
  it must contain, and where it may not go.
- `tools/lint.js`: a linter for pages built with the system. An agent runs it on what it wrote.
- `patterns/`: six whole pages built from the components, each with a note on why it is laid out
  as it is: a form, a table view, settings, a list empty and full, an article, and a dashboard.
- `.facts`: a list of names and their values, on a `<dl>`. The first eval run found three of five
  agents building it by hand.
- `<o-table>` keeps anything placed absolutely inside it within its own scrolling.
- The guide is half as long. It keeps the rules and a table of the components, and each component
  now has a page of its own in `components/`, read when it is used.
- `tools/mcp.js`: a Model Context Protocol server, so an agent can ask for the guide, one
  component, one pattern, or a lint of what it wrote, from the project's own copy.
- `skill/SKILL.md`: the steps for designing with the system, as a skill.
- `tools/see.js`: pictures of a page at three widths, in light and in dark, from a browser already
  on the machine.

### What to do

Nothing. Everything in this version is an addition, and no page needs to change.

## 0.3.0

2026-11-21

- `tokens.json`: the tokens in the Design Tokens format (2025.10), for tools that cannot read CSS.
  It holds the same values as `tokens.css`, which is still what a page uses.
- `why.md`: what each rule of the system protects, what it costs, and when to think again.
- The Oinam mark on the site is redrawn from its geometry.

### What to do

Nothing. Both files are additions, and no page needs to change. If the project has a variation,
`tokens.json` still describes Base, not the variation.

## 0.2.0

2026-11-21

Eighteen more components, most of them native elements with a class or custom elements styled by
CSS alone.

- Content: `<o-avatar>`, `<o-item>`, `<o-empty>`, `<o-skeleton>`, `<o-spinner>`, `.progress`,
  `<o-ratio>`, `<o-scroll>`.
- Controls: `<o-button-group>`, `<o-input-group>`, `.slider`, `.toggle` and `<o-toggle-group>`.
- Navigation: `.breadcrumb`, `.pagination`.
- Disclosure: `.popover`, `<o-menu>`, `<o-tooltip>`, and drawers, which are a `.dialog` with
  `data-side`.
- Utilities: `<o-toast>`.
- The header of the site shows the version, and the garden opened.

### What to do

Nothing. Everything in this version is an addition, and no page that worked needs to change. If the
project links the files one by one, not through `ui.css` and `ui.js`, the new ones are there to
link when a page uses them.

## 0.1.0

2026-11-21

The first version, and the Base design.

- Tokens for color, type, space, shape, and motion, with light and dark values for every color.
- Layout: `<o-wrap>`, `<o-stack>`, `<o-row>`, `<o-grid>`.
- Content: `.eyebrow`, `.lede`, `<o-prose>`, `<o-card>`, `<o-badge>`, `<o-alert>`, `<o-table>`.
- Controls: `.button`, `<o-field>`, `.input`, `.choice`, and the switch.
- Disclosure: `<o-accordion>`, `<o-tabs>`, `.dialog`.
- Utilities: `<o-copy>`, `<o-theme>`, `<o-example>`.
- Open fonts to opt into, served from the project's own copy: Geist, Inter, Source Serif 4, and
  Geist Mono.
- `install.sh`, to take a copy into a project and to upgrade it later.

### What to do

Nothing. This is where it starts.
