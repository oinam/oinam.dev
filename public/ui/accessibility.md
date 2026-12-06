# Accessibility levels

Every page built with Oinam UI is built to a level of the Web Content Accessibility Guidelines,
WCAG 2.2, and says which. This page sets out the levels, how to choose one, and what each asks of
the system and of you. Choose before you design: the level decides the tokens a page links and the
rules it is held to.

## The levels

WCAG sorts its success criteria into three levels. Each includes the one below it.

| Level   | What it means                                                                                           | In Oinam UI                                      |
| ------- | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| **A**   | The least a page can do and still be used at all: names for controls, text for images, keyboard use.    | Not offered. It is below the floor.              |
| **AA**  | What most law and most contracts ask for: contrast, resizing, visible focus, consistent help, and more. | Base. The default, and the floor for every page. |
| **AAA** | The most the guidelines ask: higher contrast, larger targets, plainer language, no time limits.         | Base and `levels/aaa.css`, declared on the page. |

AA is the floor because it is what the people who use a page most need, and what an organization
is most often held to. A page is never built to less, whatever it is for.

## Choosing a level

Build to **AA** unless one of these is true. If any is, build to **AAA**.

- The owner asks for AAA, or a contract or a policy names it.
- The page is a public service that everyone must be able to use: a government office, a health
  service, an emergency or a utility, benefits, voting, or education open to all.
- The readers are known to include many people with low vision, with cognitive or learning
  disabilities, or who are older: a page for a hospital's patients, a care home's families, or a
  harbor's retired members.
- The page is one a reader cannot avoid or put off: a form to claim, to renew, or to appeal.

When unsure, choose AAA. It costs a page little: slightly darker quiet text, larger controls, and
plainer words. The guidelines themselves do not ask that a whole site meet AAA, because some
content cannot, such as a live video with no signer. So a site may hold most pages to AAA and a few
to AA; say which, and why.

Then, in what you tell the owner, say the level you built to and the reason, in one sentence:
"Built to AAA, because the readers are residents applying for a permit, many of them older."

## Building to AA

Nothing to link; Base is AA. Declaring it is optional, and harmless:
`<meta name="onm-accessibility" content="AA">`.

The work is shared. What the system does, the linter catches, and you must do:

| Area              | The system                                                               | The linter catches                                               | You must                                                                               |
| ----------------- | ------------------------------------------------------------------------ | ---------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| Contrast          | Text steps 7 to 9 at 4.5 to 1 or better; field edges, step 6, at 3 to 1. | Raw colors; text set in steps 3 to 6.                            | Keep text in 7, 8, or 9. Check any variation's colors (below).                         |
| Focus             | A 2-pixel ring in ink, offset 3 pixels, on every focusable thing.        | An outline taken away on focus.                                  | Keep the ring visible: nothing sticky may cover the focused thing.                     |
| Keyboard          | Native elements; the menu and tabs move by arrow keys.                   | A tabindex above 0.                                              | Reach every control by keyboard, in the order the page reads.                          |
| Names             | Labels styled with their fields.                                         | Controls, buttons, links, and pictures with no name.             | Give every control a label, every picture that carries meaning an `alt`.               |
| Structure         | Headings, lists, and tables styled as themselves.                        | Skipped heading levels; more than one `h1`; no `lang`; no title. | Use landmarks: one `<main>`, a `<nav>` with a name, a `<header>` and `<footer>`.       |
| Links and buttons | Links underlined in running text.                                        | "Learn more", "Click here", and labels like them.                | Say what each does or where it goes.                                                   |
| Color             | Color only for status, kind, and the main action, always with words.     | A tone or hue with no words.                                     | Never tell anything by color alone.                                                    |
| Zoom and reflow   | Sizes in `rem`; layouts that fold to one column.                         | A viewport that stops zooming.                                   | Check 320 pixels wide and 200% zoom: nothing lost, nothing sideways.                   |
| Targets           | Buttons and fields 40 pixels high, the small size 32; nothing under 24.  | Nothing.                                                         | Keep separate targets apart; never shrink a control below the system's.                |
| Motion            | No motion for anyone who asks for less.                                  | Nothing.                                                         | Move only in answer to the reader. Nothing flashes more than three times a second.     |
| Forms             | Invalid fields marked by `aria-invalid` and `:user-invalid`.             | Labels pointing at fields that are not there.                    | Errors in words, tied to the field with `aria-describedby`; keep what was typed.       |
| Status messages   | The toast is announced politely, without taking focus.                   | Nothing.                                                         | Announce a change the reader did not cause and cannot see, with `role="status"`.       |
| Media             | Nothing.                                                                 | Nothing.                                                         | Captions for video, a transcript for audio, and a description where the picture tells. |

## Building to AAA

1. Link `levels/aaa.css` last, after `ui.css` and after any variation:

   ```html
   <meta name="onm-accessibility" content="AAA" />
   <link rel="stylesheet" href="/ui/ui.css" />
   <link rel="stylesheet" href="/ui/levels/aaa.css" />
   ```

2. Run the linter. It fails a page that declares AAA without the sheet, or links the sheet without
   declaring AAA, so the two cannot drift apart.
3. Do the rest of AAA by hand, below.

What the sheet does: steps 7 and 8, the quiet text, rise to 7 to 1 or better against the page and
a card, in light and dark, in Base and in every color on `/colors/`; and every control size becomes
at least 44 pixels square. Tests hold both.

What you must do, criterion by criterion:

| Criterion                             | What to do                                                                                                                                                                                |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1.2.6 to 1.2.9, media                 | Sign language for prerecorded video, extended description where pauses are too short, and a full text version.                                                                            |
| 1.4.6, contrast (enhanced)            | The sheet. Never set text in a step below 7, and never set text on a fill other than its own.                                                                                             |
| 1.4.8, visual presentation            | Lines of 80 characters or fewer (`<onm-prose>` keeps 60 to 70); no justified text; no text in a fixed-size box.                                                                           |
| 1.4.9, images of text                 | No pictures of text, logos aside.                                                                                                                                                         |
| 2.1.3, keyboard (no exception)        | Everything by keyboard, with no exception for drawing or dragging.                                                                                                                        |
| 2.2.3 to 2.2.6, time                  | No time limits. Toasts stay until dismissed: call `show(text, { staysFor: 0 })` from script, not `data-toast`.                                                                            |
| 2.3.2, three flashes                  | Nothing flashes at all.                                                                                                                                                                   |
| 2.3.3, animation from interactions    | The system turns motion off for anyone who asks; add no motion that is not needed to understand the page.                                                                                 |
| 2.4.8, location                       | A `.onm-breadcrumb`, or a navigation that marks the current page with `aria-current="page"`.                                                                                              |
| 2.4.9, link purpose (link only)       | Every link makes sense read alone, with no help from the sentence around it.                                                                                                              |
| 2.4.10, section headings              | A heading over every section of content.                                                                                                                                                  |
| 2.4.12, focus not obscured (enhanced) | Nothing sticky or floating covers any part of the focused thing.                                                                                                                          |
| 2.4.13, focus appearance              | The system's ring meets it. A page's own focus style must be at least as thick and as dark.                                                                                               |
| 2.5.5, target size (enhanced)         | The sheet, for buttons and fields. A checkbox, radio, or switch sits in an `.onm-choice` label, which is its target. A link inside a sentence is excepted.                                |
| 3.1.3 to 3.1.6, language              | Plain words, at a reading level a 12-year-old can follow; explain any unusual word and spell out each abbreviation the first time; say how to pronounce a word whose sense depends on it. |
| 3.2.5, change on request              | Nothing changes, opens, or moves unless the reader asks: no new window, no automatic advance.                                                                                             |
| 3.3.5, help                           | Help beside every field that needs it, and a way to ask a person.                                                                                                                         |
| 3.3.6, error prevention (all)         | Every form can be checked and corrected before it is sent, or undone after.                                                                                                               |
| 3.3.9, accessible authentication      | No puzzle, no memory test, and no copying a code by hand; let the browser fill passwords and codes.                                                                                       |

## A variation and the levels

A variation that changes colors keeps the levels only if its colors do. Every color on `/colors/`
is tested at AA and at AAA. A variation of your own must be checked: its step 7 must stand at 4.5
to 1, step 6 at 3 to 1, and, at AAA, steps 7 and 8 at 7 to 1, against its step 1 and step 2, in
light and in dark. A tool such as the contrast checker in any browser's developer tools will tell
you; the formula is in WCAG 2.2, under "contrast ratio".

## Lighting and the levels

`lighting/bright.css` and `lighting/night.css` hold every text step at 7 to 1 whatever level the
page declares, so a page at AA reads at AAA under them, and a page at AAA stays there. Both set their own text steps, and those win over `levels/aaa.css`, which still raises the controls to 44 pixels.
Both are tested, night with its own tones, hues, and accent, and bright with every color on
`/colors/` under it. Night is as dim as that contrast allows: a reader who needs it darker turns
the screen down.

## What no tool can tell

A clean lint, a set of pictures, and a declared level do not make a page accessible; they make it
likely. Before a page ships where it matters, use it as its readers will:

- with a screen reader: VoiceOver on a Mac or an iPhone, NVDA on Windows, TalkBack on Android;
- with the keyboard alone, from the address bar to the last control;
- at 200% and 400% zoom, and with the system's text made larger;
- in the system's high-contrast or forced-colors mode;
- with motion reduced.

Write down what you found and what you mended. That record is what an accessibility conformance
report is made from; `compliance.md` says more.
