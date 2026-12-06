# Compliance

What a project built with Oinam UI must pass before a page ships, in an organization that audits
its work: the gates, and what to tell whoever answers for accessibility, security, privacy, and
licensing. Each section says what the system already gives, and what is the project's to do.

## The gates

A page is done when every one of these holds. Each can run in CI, so none depends on memory.

1. **It lints clean.** `node ui/tools/lint.js <the site's folder>` exits 0. A rule set aside
   carries its reason in the comment, and a reviewer reads each one.
2. **It renders clean.** `node ui/tools/see.js --root <the site's folder> <each page>` exits 0:
   nothing runs off the side at 320, 768, or 1440 pixels, and no page throws an error.
3. **It declares its level.** The page is built to AA or AAA, as `accessibility.md` decides, and a
   page at AAA says so in its head.
4. **It meets the design standard.** Someone has answered the questions at the end of `craft.md`
   for it, and the answers are yes.
5. **The project's own checks pass.** Whatever the project lints, formats, and tests with its own
   tools, as its own standards say.

The first three are programs. The fourth is a person, or an agent asked to review and not to
build. The system cannot check it for you, and does not pretend to.

### In CI

The tools need Node 20 or later, and `see.js` needs Node 22 and a Chrome, Chromium, Edge, or Brave
already on the machine. They install nothing. For GitHub Actions, whose runners carry Chrome:

```yaml
name: Pages
on: [push, pull_request]
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - run: node ui/tools/lint.js site/
      - run: node ui/tools/see.js --root site index.html contact/index.html
```

Name every page that matters on the last line, or write a short script that finds them. Keep the
pictures out of the repository; they are for looking at, not for keeping.

## Accessibility

Base meets WCAG 2.2 at level AA where a stylesheet can: contrast, focus, sizes, motion, and the
states of every control. The rest is how a page is written, and the linter checks what a program
can. `accessibility.md` divides the work into what the system does, what the linter catches, and
what you must do, at AA and at AAA.

The standards most organizations are held to point at WCAG. In the United States, Section 508
points at WCAG 2.0 AA. In Europe, EN 301 549, the standard behind the European Accessibility Act,
points at WCAG 2.1 AA. WCAG 2.2 AA holds every AA criterion of 2.1 and 2.0 but one, 4.1.1 Parsing,
which 2.2 retired because browsers no longer stumble on it; write valid HTML and it is met. Which
law applies to a project, and from when, is a question for whoever answers for it there.

An organization that sells to a government is often asked for an accessibility conformance report,
most often on the VPAT template. It is written per product, from testing the product itself. The
system cannot write it, but it gives most of what goes in it: the level, the table of who does
what in `accessibility.md`, and the record of the checks a page passed. Test with people and with
screen readers before you sign one.

### Standards of a trade

Some work answers to a standard of its own on top of WCAG. A ship's bridge, for one, answers to
IMO's ergonomic criteria for bridge equipment, MSC/Circ.982, to IEC 62288 for how navigation
screens present information, and to IEC 62923, Bridge Alert Management, for how alerts are ranked
and answered. Other trades have theirs. Such standards ask what WCAG does not: how an alert is
ranked, acknowledged, and cleared, and how a screen reads in every light it is used in.
The system gives two parts of that, the lighting sheets and the pattern for alerts that need an
answer, `patterns/alerts.html`. It gives no claim of conformance to any of them. Read the standard,
map each of its clauses to what the page does, as `accessibility.md` does for WCAG, and test on
the equipment, in the light, it will be used in. OpenBridge, an open design system for ships'
bridges, is a worked example of a design system answering to such standards.

## Security

- **A strict content policy works.** The system writes no script and no style into a page, and
  the linter fails a page that does. So a page can forbid everything it did not link, which is the
  strongest protection a page has against injected script:

  ```text
  Content-Security-Policy: default-src 'self'; object-src 'none'; base-uri 'none'; frame-ancestors 'none'
  ```

  Add `form-action 'self'` if the page posts a form to its own site. If you write `theme-init.js`
  into the head to save a request, the policy must allow that one script by its hash; linking it
  is simpler.

- **Nothing is fetched from anyone else.** No stylesheet, script, font, or icon in the system names
  another site, and the installer's tests hold it. Fonts are served from the project's own copy.
- **Nothing is evaluated.** The scripts never build code from text, and set content as text, not
  as HTML.

## Privacy

The system sets no cookie and sends nothing anywhere. One thing is stored on the reader's device:
`<onm-theme>` keeps the reader's choice of light or dark in `localStorage`, under one key, and only
after they choose. It is not personal data and needs no consent, but a privacy notice that lists
every stored item should list it.

## Supply chain

- **No dependencies.** The system is plain HTML, CSS, and JavaScript. There is no package to
  audit, no build to trust, and nothing that runs at install.
- **A copy the project owns.** `install.sh` copies exactly the files `registry.json` names into
  the project, and writes a checksum of each into `ui/.installed`. An upgrade never overwrites a
  file the project changed; it says so and leaves the merge to you.
- **Frozen releases.** A project that links the files instead of copying them links a version,
  under `/ui/releases/<version>/`, and a released folder is never changed. A fix is a new version.
- **A changelog an agent can follow.** Every entry ends with "What to do": each renamed or removed
  class, element, attribute, or token, by its exact old and new name.

## Licenses

| What                                          | License                   | What it asks                                                    |
| --------------------------------------------- | ------------------------- | --------------------------------------------------------------- |
| Oinam UI: the stylesheets, scripts, and tools | MIT                       | Keep the copyright notice with the files.                       |
| The icons in `icons/phosphor/`                | MIT, from Phosphor        | Keep `icons/phosphor/LICENSE.txt` with them.                    |
| The fonts in `fonts/`                         | SIL Open Font License 1.1 | Keep each font's license beside it; do not sell the font alone. |

Each file opens with a comment that says where it is from and under what license. Leave those in.

## Browsers

The system uses what browsers have shipped since 2024: `light-dark()`, `color-mix()`, `:has()`,
cascade layers, and the `popover` attribute. That is Chrome and Edge 123, Firefox 125, Safari 17.5,
and later. In an older browser the page still reads, since every component is HTML first, but
colors and some layouts fall back to the browser's own. If the project must serve older browsers,
test there before promising it.

## Change, review, and record

- **Upgrade on purpose.** Read the changelog from the version you have to the one you take, and do
  what each "What to do" says. Then run the gates again.
- **Review a page as a page.** Open the pictures `see.js` took. Read them against `craft.md` the
  way the owner will.
- **Keep the record.** For each release of the project: the system's version, the level each page
  is built to, the gates it passed, every rule set aside and why, and what was tested by hand. That
  is what an audit asks for, and what the next person needs.
