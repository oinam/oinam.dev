# The design standard

This is the bar a page built with Oinam UI must clear before anyone sees it. The guide says how to
use the system; this says what good looks like, in rules strict enough to check. It is written for
an agent that will design a page and for the person who reviews it, and both should be able to
point at a line here and say which one a page breaks.

The rules are not taste. Each one is here because a page that breaks it reads worse, works worse,
or looks like every other generated page. When a rule must be bent for a reason the page has, bend
it in the open: say which rule, and why, to the owner.

## How to read it

- **Must** and **never** are the standard. A page that breaks one is not finished.
- **Prefer** is the default. Leave it only for a reason you can say in a sentence.
- Each section ends with how its rules are held: **the linter** (`tools/lint.js` catches it),
  **the pictures** (`tools/see.js` shows it, and you must look), or **review** (only judgment
  finds it, so read the checklist at the end).

The accessibility level a page is built to, and how to choose it, is in `accessibility.md`. What a
page must pass to ship in an organization that audits its work is in `compliance.md`.

## 1. Purpose comes first

- **Must** be able to say, in one sentence, what the reader came for. Write it down before the
  first element. It decides the first thing on the page.
- **Must** put that thing first, above anything that explains, sells, or decorates it. A contact
  page opens with the phone number, not a heading that says "Get in touch".
- **Must** let the content choose the form: many like things are a table; steps are a numbered
  list; a choice between two is two things side by side; writing is `<onm-prose>`. The patterns in
  `patterns/` show each.
- **Never** begin from a layout: hero, three cards, call to action, footer. That shape is what
  makes a page look generated.
- **Never** add a section to make the page longer, or a sentence to fill a space. Short is a
  feature.

Held by: review.

## 2. Hierarchy: one thing leads

- **Must** have one element per screen that is plainly the most important: larger, heavier, or
  first, and alone in being so.
- **Must** keep to the type scale. Sizes come from `--text-xs` to `--text-4xl` and nothing in
  between. Headings already take their size from their level; do not resize one to look like
  another level. If an `<h3>` must look like an `<h2>`, it is an `<h2>`.
- **Must** use at most three sizes of text in any one region of a screen, the small size included.
  More than that is noise, not hierarchy.
- **Must** use weight with care: 400 for text and headings, 500 for labels and the names in a list,
  600 for `<strong>`. Nothing heavier, and no weight used as the only sign of a link or a state.
- **Must** write headings that tell the page's story when read alone, top to bottom. Read only the
  headings; if the story is not there, the headings are wrong.
- **Never** skip a heading level, or use a heading for its size alone. **Never** more than one
  `<h1>`.
- **Never** a label in capitals over every heading, and never "01, 02, 03" numbering sections that
  are not a sequence the reader follows.

Held by: the linter (heading order, capitals), review (the rest).

## 3. Space and rhythm

- **Must** take every space from the `--space-*` steps, through the layout elements: `gap` on
  `<onm-stack>`, `<onm-row>`, and `<onm-grid>`. Margins on text are zero on purpose.
- **Must** group by space before anything else. Things that belong together sit closer than things
  that do not, by at least one step: the gap inside a group is smaller than the gap between groups.
- **Must** keep one gap for one relation across the page. If the fields of a form are `gap="4"`
  apart, every form on that page is the same.
- **Prefer** these steps, from tight to loose: `2` inside a control or a label and its line,
  `4` between the parts of a group, `6` between groups, `12` or `16` between the sections of a
  page.
- **Never** draw a box around what space already groups. Reach for space, then type, then a line,
  and only then a border or a card.
- **Never** a card inside a card. One surface deep.

Held by: the linter (nested cards, no inline styles), review (the rest).

## 4. Alignment and measure

- **Must** set text from the left. Center a short heading at most, and only when nothing else on
  the screen is centered with it.
- **Must** keep running text to 60 to 70 characters a line: `<onm-wrap narrow>` or `<onm-prose>`.
  Wider lines are harder to read, and narrower ones break into rags.
- **Must** give every column one left edge, and line up what sits side by side on its first line
  of text.
- **Must** right-align numbers that are compared down a column, with figures of one width
  (`font-variant-numeric: tabular-nums` in the page's own stylesheet), so the columns line up.
- **Never** a centered paragraph, and never justified text, which opens rivers on the web.

Held by: the pictures, review.

## 5. Color and surface

- **Must** keep to two colors: ink, `--color-9`, and cloud, `--color-1`, with the steps between.
  Color is let in for three jobs only: a status, a kind, and the one main action. The guide's rules
  on each are the standard; they are not repeated here.
- **Must** use each step for its job. Text is 7, 8, or 9. An edge that tells a reader where a
  control is, the edge of a field or a switch, is 6 or darker, so it stands at 3 to 1. A line that
  only divides is 4 or 5. A quiet fill is 3. Raised surfaces are 2.
- **Must** keep the steps' contrast: in Base, 9 stands at 16 to 1 against the page, 8 at about 7,
  and 7 at about 5; 6 at about 3.3. A variation that changes the colors must keep these floors, and
  `accessibility.md` says how to check.
- **Must** use at most two surfaces under any one thing: the page, and a card or a field on it.
- **Must** keep shadows for what floats over the page: a popover, a menu, a dialog, a toast. A
  card in the flow of the page has an edge, not a shadow.
- **Never** a gradient, a glow, a blur, a hue for emphasis, or a color that is the only sign of
  anything.

Held by: the linter (raw colors, gradients, faint text, wordless tones and hues), tests (the
contrast of every step), review (the rest).

## 6. Components and their states

- **Must** use the system's element or class for anything it has. Read a component's page,
  `components/<name>.md`, before using it. Never guess at markup; `contract.json` lists everything
  each one accepts.
- **Must** show every state a control can be in, and look at each: at rest, hovered, focused,
  pressed, disabled, busy, and invalid. The system draws all of them; a page's own control must
  too.
- **Must** keep the focus ring. Every focusable thing shows where the keyboard is, at 3 to 1 or
  better against what is around it.
- **Must** have one main action in a group, solid or accent. The rest are outline or ghost.
- **Must** give every button a verb and its object: "Book a berth", "Send the message", "Delete
  this boat". Never "Submit", "OK", "Learn more", "Get started", or "Click here".
- **Never** an icon alone without a name, and never an icon that only decorates. An icon sits
  beside the words it stands for, or carries an `aria-label` when it must stand alone.
- **Never** a card, a row, or anything else that opens on hover. Hover may show what a click will
  do; it never shows what is otherwise hidden.

Held by: the linter (unknown elements and values, two solid buttons, unnamed controls, vague
labels, focus taken away), review (the rest).

## 7. Forms

- **Must** keep a form to one column, in the order the reader thinks of the answers.
- **Must** put each label above its field, any help under it, and an error under it in words that
  say what to do: "Write the boat's length in meters, such as 9.5", not "Invalid input".
- **Must** tie the help and the error to the field with `aria-describedby`, and mark a field in
  error with `aria-invalid="true"`.
- **Must** say which fields are optional, in words, when most are required; or which are required,
  when most are not. Never by a red star alone.
- **Must** ask only for what the task needs, and say why when the reason is not plain, such as a
  phone number.
- **Must** keep what the reader typed when the form is sent back with an error.
- **Never** placeholder text in place of a label, and never a field that clears itself.

Held by: the linter (unnamed controls, broken references), review (the rest). The form pattern,
`patterns/form.html`, shows all of it.

## 8. Words

- **Must** use real words. If you were not given the copy, write plain, specific copy from what you
  know, and tell the owner which parts you wrote.
- **Never** invent a number, a quote, a customer, a logo, or a date.
- **Must** write headings and labels in sentence case, as a sentence is written.
- **Must** say the particular thing. "High water at 06:42" beats "Stay informed". A heading that
  could sit on any site says nothing about this one.
- **Must** write numbers so they cannot be misread: thousands grouped, units named, and dates
  written out ("2 December 2026" or "Dec 2, 2026"), never "02/12/26".
- **Must** write an error as what happened and what to do next, and an empty state as why it is
  empty and the one thing to do about it.
- **Never** an emoji, and never an exclamation mark in the page's own voice.

Held by: the linter (emoji, capitals, vague labels), review (the rest).

## 9. Responsive and resilient

- **Must** work at every width from 320 pixels up, with nothing running off the side and no
  button's label wrapping. Look at 320, 768, and 1440 in light and dark; `see.js` takes the
  pictures.
- **Must** let the content reflow into one column when the screen is narrow; `<onm-grid>` does
  this with `--min`. Never hide content on a small screen that a large one shows.
- **Must** survive real content: a very long name, a missing picture, no results, one result, a
  thousand. Show each state the page can be in.
- **Must** read with scripts off. Script enhances; content never waits on it.
- **Must** zoom to 200% with nothing lost, and to 400% with one column and no sideways scrolling.

Held by: the pictures (runs off the side, page errors), the linter (zoom blocked), review.

## 10. Motion

- **Must** move only in answer to something the reader just did, and only to show where something
  came from or went.
- **Must** use the system's `--duration` and `--ease`, and nothing slower.
- **Must** respect `prefers-reduced-motion`. The system does; a page's own motion must too.
- **Never** motion on load, motion that loops, or parallax.

Held by: review.

## 11. Patterns

A page is a composition, and composition is where a first draft goes generic. Before composing,
read the pattern nearest the page in `patterns/`: a form, a table view, settings, a list in its
empty and loading states, an article, and a dashboard. Take the structure, never the words.

When no pattern fits, compose by these:

- **A page of one task**, such as a form or a booking: the task first, in one narrow column, with
  what the reader needs to know beside it or under it, and nothing else.
- **A page of many like things**, such as boats or invoices: a table, with the one main action
  above it, a filter if there are more than a screen of them, and each row's other actions in a
  menu.
- **A page of reading**: `<onm-prose>`, with a date, a title, a lede, and the writing. One aside
  at most for the thing not to miss.
- **A page of status**, such as a dashboard: a sentence that says what matters now, then what needs
  a decision, then the figures. Never a chart that a sentence or a table says better.
- **A page that answers a question**, such as contact or fees: the answer first, in the reader's
  terms, then the detail, then the way to ask more.

## 12. Before you hand it back

Answer each question. A "no" is a page that is not finished.

1. Is the first thing on the page the thing the reader came for?
2. Does one thing lead on each screen, and only one?
3. Read only the headings. Do they tell the story?
4. Is every space a step, every color a token, and every text color 7, 8, or 9?
5. Is there one main action in each group, and does every button say what it does?
6. Remove each border, box, badge, and sentence in your head. Is anything lost? If not, remove it.
7. At 320, 768, and 1440, in light and in dark: does anything run off the side or wrap badly?
8. With the keyboard alone, can you reach everything, and see where you are?
9. Does every state show: empty, loading, an error, a long name, no results?
10. Does `node ui/tools/lint.js` say "Clean", and does `node ui/tools/see.js` report nothing?
11. Which accessibility level did you build to, and does the page declare it if it is AAA?
12. Did you tell the owner what you wrote yourself, what you could not check, and any rule you
    bent?

Then tell the owner what you were unsure of. Do not hide it.
