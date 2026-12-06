# Why Oinam UI is the way it is

The guide says what the rules are. This page says what each one protects, what it costs, and when
to think again. Read it before you bend a rule, or when an owner asks you to. A rule you understand
can be bent well; a rule you only obey gets broken badly.

Each entry has the same four parts: the decision, why, what it costs, and when to revisit it.

## Two colors

**Decision.** Base has ink and cloud, and every other shade is one mixed into the other. No
component adds a hue. Meaning is carried by weight, size, a border, or by swapping the two.

**Why.** Color is where a page made by an AI gives itself away: the purple gradient, the green for
"good", the row of pastel icon tiles. With two colors those habits are not available, so hierarchy
has to come from type and space, which is where it should come from. It also makes the dark theme
free: swap the two values and every mix follows.

**What it costs.** No red for an error, no green for success. A warning has to be told apart by
weight alone, and a chart cannot tell five series apart.

**Revisit when** a page carries data that needs more than one series, or a state that weight cannot
make clear enough to someone in a hurry. Then add one color, as a token, with a second cue beside
it. Do not add it for decoration.

**Revisited** in 0.7.0, for statuses. A report that stamps each row Verified, Unverified, or
Failed was hard to read at a glance with a solid badge and two outlined ones, which is the case
above. So a badge may take one of four tones, success, warning, danger, and info. The second cue is
the word, which is always there, and the linter reports a toned badge without one. Alerts may take
the same tones, because a message that says a payment failed or a save went through is a status
too. An alert's weight still says how much it matters, so its tone must agree with its variant, and
the linter reports one that does not. Each tone's text sits only on its own fill, so it passes
whatever the page wears. Base still has two colors, and a page that shows no status never sees a
third.

**Revisited again** in 0.8.0, for kinds and for the one action. A page of job postings, each with
its topics and its status, was still dark and hard to read: six topics in outlined badges looked
alike, and the button to apply looked like the button to save. So color now has three jobs, and
only three. A status takes a tone; a kind, such as a topic, takes one of six numbered hues; and the
one main action of a group may be an accent button. Each has its second cue. A tone or a hue comes
with the word, and the linter reports one without it. A kind badge has squarer corners than a
status, so the two are not confused in one row, and one badge may not be both. The accent is the
solid button in color, so it is still the only solid button in its group, and the linter counts it
so. The hues are numbered, not named, so that a page gives a kind a number and not a meaning:
violet does not mean design. Everything else stays in two colors: no hue on text, borders,
headings, or for emphasis, and none for decoration.

## Nine numbered steps

**Decision.** The two colors and the shades between them are named by number, `--color-1` to
`--color-9`: 1 is cloud, the page; 2 is milk, a surface above it; 5 is the middle; 9 is ink. The
numbers flip with the theme, so 1 is always the ground and 9 always the text. Until 0.12.0 they had
names (`--color-ink`, `--color-line-strong`, and so on), and there were seven.

**Why.** A number says where a shade sits and which way the next one goes, the way Tailwind's
scales do; a name like "line-strong" has to be learned. A step can be added between two others
without a new word. The token names no color either, so a design on `/colors/` changes its name
without breaking a page, and one stylesheet of nine values gives a page a new color.

**What it costs.** A number says less about the job than a name did: `--color-6` does not say
"the edge of a field". The guide's table and the comments in `tokens.css` carry the old names
beside the numbers for that reason. Unlike Tailwind, step 1 is not always the lightest; in the dark
it is the darkest.

**Revisit when** a design needs more than nine steps to tell its surfaces apart. Then add a step at
an end, and do not renumber the ones in use.

**Revisited** in 0.13.0, for the edges of fields. Step 5, which outlined fields, stood at 1.8 to 1
against the page, under the 3 to 1 that WCAG asks of the edge that tells a reader where a control
is. So step 6 moved from 40% to 46%, where it stands at 3.3 to 1 or better on the page and on a
card, in light and dark, in Base and in every color on `/colors/`. The edges of fields, switches,
and sliders took it; outlined buttons, badges, and alerts kept step 5, since their words already
say where they are. A test holds every step to its floor.

## A standard, written down

**Decision.** What a good page is, is written down as rules, in `craft.md`, with must and never,
and each rule says how it is held: by the linter, by the pictures, or by review. It ends with
twelve questions that a page must answer yes to before it is handed back.

**Why.** "Make it look made" is a wish, and an agent cannot meet a wish twice the same way. A rule
it can check itself against can be met every time, and a reviewer can point at the one a page
breaks. Rules a program can check are in the linter, because a rule that is only written down is
broken by the first agent in a hurry.

**What it costs.** Some judgment does not fit in a rule, and rules invite a page that obeys them
all and is still dull. The standard asks for purpose and hierarchy first for that reason, and the
twelve questions ask a person to look.

**Revisit when** a rule is bent for the same reason on many pages. Then the rule is wrong; mend it.

## Accessibility levels, chosen and declared

**Decision.** Every page is built to WCAG 2.2 AA at the least, which is Base. A page may be built
to AAA, by linking `levels/aaa.css` after everything else and declaring
`<meta name="onm-accessibility" content="AAA">`. The agent chooses, by the test in
`accessibility.md`, and says which and why. The linter fails a page whose declaration and
stylesheet disagree.

**Why.** Who reads a page decides what it must do: a permit form for older residents needs more
than a changelog does. A level that is chosen and written in the page can be checked, and a level
that is only intended cannot. AAA is a stylesheet of tokens, like a variation, so it costs a page
one line and touches no component. Level A is not offered, because it is below what anyone who
relies on it needs.

**What it costs.** Only part of AAA lives in tokens: contrast and the size of targets. The rest,
plain language, no time limits, help beside every field, is in how the page is written, and no
stylesheet can do it. The declaration says the page is built to AAA; it does not prove it.
`accessibility.md` lists what is left to do by hand, criterion by criterion.

**Revisit when** WCAG 3 is a recommendation, or when a page needs a level between the two, such as
AA with larger targets. Then add a sheet for that case, and declare it the same way.

## Lighting, beside light and dark

**Decision.** Two sheets, `lighting/bright.css` for strong light and `lighting/night.css` for the
dark, each applied while `<html>` carries `data-lighting`. `<onm-lighting>` offers them beside the
two themes, as bright, day, dusk, and night. Both set their own ink, ground, and text steps; night sets every other color too, and bright keeps the tones, hues, and accent of what is under it. Both keep text at 7 to 1 at every level. Nothing
switches them but the reader, or an app that knows the light.

**Why.** Light and dark are what a reader prefers. Where a screen is read is another matter: glare
outdoors washes out the middle of the scale, and in a dark room a near-white page dazzles and
spoils the eye's adjustment to the dark, which on a ship's bridge or in a control room is a matter
of safety. OpenBridge, the maritime design system, keeps four palettes for this, bright, day, dusk,
and night, switched by an attribute on `<html>`; `docs/references.md` in the repository says what
was read of it. The same split serves any web app that is used in one place for hours. An
attribute, not a stylesheet swapped in, so a page switches without a reload. Linked after the
variation, and out of the cascade layers, so a variation cannot show through night; above it in
specificity, so `levels/aaa.css`, linked last, cannot undo night's steps. Night re-shares steps 3
to 8 itself: mixed toward black, a dim ink loses contrast faster than a bright one, and Base's
shares would leave the text too faint. Its text is held at 7 to 1, because there is little light
at night and none to spend on faint text.

**What it costs.** Two more sheets to link, and one more axis for a page to be checked on. Night
does not wear a variation's colors, so a brand disappears at night; that is the point of it. A
page cannot dim the screen, so night is as dim as contrast allows and no dimmer; the screen's own
brightness does the rest. The browser has no dependable reading of the light in the room, so the
reader has to choose.

**Revisit when** browsers expose ambient light, or when a project needs a lighting between these,
such as dusk with its own tones. Then add a sheet, and name it in the control's values.

## Tokens are the only way to change the look

**Decision.** A variation is a stylesheet of token values and nothing else. It does not restyle a
component.

**Why.** A token is a contract. A design written against the tokens of one version still works when
components are added in the next, because it never knew about the components. Free CSS over fixed
markup, which is what the CSS Zen Garden allowed, breaks the first time the markup changes. Tokens
are also something a test can check: a design can be proven readable before anyone looks at it.

**What it costs.** A variation cannot change the shape of a thing, only its values. Two designs can
look more alike than their authors would like.

**Revisit when** designs keep asking for what tokens cannot say. First answer is a new token.
Second, if that is not enough, a marked second kind of design that may restyle components and
accepts that it may break.

## A class on a native element, a custom element for the rest

**Decision.** A button is `<button class="onm-button">`. A text field is `<input class="onm-input">`.
Anything HTML has no element for is a custom element with an `onm-` name. A native element is never
wrapped or rebuilt.

**Why.** The browser's own elements come with the keyboard, the screen reader, forms, focus, and
touch already working, in every browser, tested by more people than will ever test this. A rebuilt
button has to earn all of that again and usually does not. Custom elements, for their part, make
the structure of a page readable in the tag names, to a person and to a model.

**What it costs.** Two ways to say "this is a component", which has to be learned. And the native
controls look the way the browser allows: the list a `<select>` opens is not ours to style.

**Revisit** per control, when the browser's version cannot do what a page needs. Then build that
one, with its keyboard and its tests, and say in the guide what it gives up.

**Revisited** in 0.10.0, for the names. The elements began `o-` and the classes had no prefix, so a
page could hold another library's `o-` element, or a site's own `.button` and `.input`, under the
same name as ours. A custom element's name is one per page, and the browser refuses a second
definition of it; a class of the same name quietly mixes two sets of styles. Both now take `onm-`,
which is the system's alone, and the same prefix on both shows at a glance which names in a page
are the system's. It costs two letters a tag, which compression all but erases: 15 bytes on the
components page. Attributes, tokens, and layers keep their names, because they only mean anything
on or inside the system's own elements and stylesheets.

## A classless sheet beside Base, not a classless Base

**Decision.** A page of plain HTML, with no classes, links `classless.css`. It imports the tokens
and Base and dresses bare elements as their components look. `base.css` itself stays as it is: it
clears margins, and leaves a `<button>` to the browser until it has the class.

**Why.** Base is under every page that links `ui.css`, including sites that already had styles of
their own when they adopted the system. If Base dressed every bare `<button>`, `<input>`, and
`<table>`, those sites would find their own elements restyled, and every component built on a
native element would first have to undo what Base did. Spacing is the same: Base leaves it to
`<onm-stack>` and `<onm-prose>`, which know what they hold, and a page-wide rhythm would fight them. A
separate sheet gives a page with no classes everything at once, and costs a page with components
nothing.

**What it costs.** Two ways in, and the looks of a button, a field, a table, a details, and a
dialog are written twice, once on the class and once on the bare element. They can drift. The tests
hold the classless sheet to tokens only, so a variation changes both alike, but not to the same
declarations as the components; a change to one of those components should be made in both.

**Revisit when** the two copies drift in practice, or a third way in is wanted. Then the shared
looks could move into one file each, selected both ways, at the price of a component file that is
no longer about one class.

## No shadow DOM

**Decision.** Custom elements keep their content in the page itself. The few with script enhance
the markup that is already there.

**Why.** The content can be read without the script: by a reader with scripts off, by a search
engine, and by an agent that fetches the page and never runs it. The page's own styles reach
everything, so a project can adjust a component without a special API. And the markup an agent
writes is the markup that exists.

**What it costs.** Nothing is sealed. A page's styles can break a component, and a component cannot
hide its parts.

**Revisit when** a component needs parts that must not be touched, such as a media player. Use a
shadow root for that one and document its parts.

## No framework, no build step, no dependencies

**Decision.** Plain HTML, CSS, and JavaScript, served as written.

**Why.** It will run in ten years. There is nothing to install, nothing to upgrade, and nothing that
can be abandoned upstream. Anyone can read a file and see everything that happens, which is also
what makes it something to learn from. And an agent can use it in any project, whatever that
project is built with.

**What it costs.** Things are repeated by hand: the site's header in every page, the list of
components in four places. Tests hold the copies to one another, in place of a build. The
stylesheet arrives as many small files.

**Revisit when** the hand-kept copies cost more than the tests save, or when a project needs one
bundled file. A build for the site is a smaller question than a build for the system; the system
should stay usable without one.

## Take a copy, do not link

**Decision.** A project installs the files into its own folder. Nothing in them points back at
oinam.dev.

**Why.** A project should not stop working, or change its look, because another site did. A copy
can be read, pinned, and changed. A page that loads from one place is also faster and more private.

**What it costs.** Copies go stale. Upgrading is a step someone has to take, and a project that
edited its copy has a merge to do.

**Revisit** if upgrades are being skipped. The answer is to make upgrading easier, not to link.

## Link a release, never the newest

**Decision.** Some people will link the files from oinam.dev rather than take them, to try the
system or for a page they will not maintain. They are served for it: every file under `/ui/` may be
loaded from any site, and each version from 0.5.0 on is also kept, frozen, at
`/ui/releases/<version>/`. A release holds only what a page loads: the stylesheets, the scripts,
and the fonts. A release once out is never changed; a fix is a new version.

**Why.** Linking cannot be stopped, since the files are public, so it should at least be safe. A
page linked to `/ui/ui.css` takes every new version the moment it ships, and a renamed class or
token breaks it without a word. A page linked to a release keeps the look it was built with, the
same promise a copy makes. Serving the files costs nothing worth counting: they are small static
files on Cloudflare Pages, cached near each reader, and a release is cached for a year. A shared
host for other people's files was never wanted; this is the system's own site, serving its own
files.

**What it costs.** Each version adds a folder that must never be edited, and the tests and
linters step around it. Git stores a file that did not change between versions only once.

**Revisit** if a release is ever needed that a frozen folder cannot be, or if linking becomes the
way most sites use the system; then upgrading a linked page wants its own guide.

## Script is the exception

**Decision.** A component uses the browser's own `popover`, `<dialog>`, `<details>`, and form
controls before any script is written. Where script is needed, the page still reads correctly
without it.

**Why.** Script is where components break: on a slow connection, in an old browser, when one file
fails to load. What the browser does itself keeps working. Less script is also less to test, and
less for an agent to get wrong.

**What it costs.** Behavior is limited to what the browser offers. The menu has no submenus, and a
tooltip cannot be dismissed with Escape.

**Revisit** per component, when what it lacks is something people need, not something another
library happens to have.

## No card that opens on hover

**Decision.** Extra detail opens on a press, in a popover. A tooltip holds a hint and nothing a
person must read.

**Why.** A finger cannot hover, and neither can a keyboard. Anything shown only on hover is hidden
from a large share of readers.

**What it costs.** One more press on a desktop.

**Revisit** never for content. For a pointer-only convenience on top of something that also works
by press, it is fine.

## The reader's own fonts by default

**Decision.** Base uses the fonts already on the device. Open fonts are carried in the system, to
opt into, and are always served from the project's own copy.

**Why.** No font is the fastest font, and it never fails to load. Fonts fetched from another site
tell that site who is reading.

**What it costs.** Base looks a little different on each platform: its headings are Iowan Old Style
on a Mac and Times New Roman on Windows.

**Revisit** per project. A project that needs one look everywhere links a font in its variation.

## Phosphor's icons, as Phosphor draws them

**Decision.** Every icon in Oinam's products and assets is Phosphor's, copied untouched in four of
its six weights, with its license beside it. Oinam draws its own only where Phosphor has none, in a
folder of its own, in Phosphor's hand.

**Why.** Icons drawn one at a time, by hand or by different sets, never quite agree: one line is
thicker, one corner rounder. One set drawn by one hand agrees with itself, and Phosphor's is large
enough that an icon is rarely missing. Its weights let the same drawing serve a screen and a
poster, and its duotone fades the text's own color, so it stays within two colors. It is MIT, so it
may be copied, served from here, and added to. It was chosen over Lucide, which agents know
better, because Lucide is the look of the page every AI makes.

**What it costs.** About 6,000 files in the repository, and an icon Phosphor lacks has to be drawn
in four weights to stand beside the rest. Agents know Phosphor's names less well than Lucide's,
which `icons/icons.json` makes up for.

**Revisit when** Phosphor stops being kept up, or the icons Oinam draws itself outnumber the ones
it takes.

## Sentence case, and no decoration that says nothing

**Decision.** Headings and labels are written like sentences. No label in capitals above a heading,
no numbers on sections, no badge on ordinary text, no icon that is only an ornament.

**Why.** These are the marks of a page laid out by habit. Each one adds something to look at and
nothing to know. Taking them away leaves the content to do the work, and shows at once when there
is not enough of it.

**What it costs.** A page can look plain, and a weak headline has nowhere to hide.

**Revisit when** a label carries real information: a date, a status, a category the reader filters
by.

## A short guide in plain text, and a page for each component

**Decision.** `guide.md` is the core: how to take the system, the rules, the judgment, and the list
of components. Each component has a page of its own, read when it is used. An owner hands an agent
one address, the front page, and the front page sends it on.

**Why.** An agent follows what it has read, and it reads plain text best. The rules are read every
time, so they are kept short; a component's markup is needed only when that component is. One
address is one thing for a person to remember, and one thing that cannot go out of date in a
hundred prompts.

**What it costs.** An agent has to fetch a second page before it uses a component, and one that
does not will guess. The linter is there to catch the guess.

**Revisit when** the evals show agents guessing at markup they did not read. Then put the most used
components back in the core.

## Tests in place of trust

**Decision.** Every rule that can be checked by a program is. Tests hold the files, the registry,
the guide, the components page, the tokens, and the version to one another, and gate what others
send.

**Why.** The system is kept by hand and extended by agents, and both forget. A rule in a document
is followed until it is not; a failing test is noticed. It is also what lets a stranger's design
be accepted without a long review.

**What it costs.** Adding a component means touching several places, and the tests insist on all of
them.

**Revisit** never, but keep adding to them. A rule that is only written down is on the list to be
turned into a check.

## Old content is set aside in the open, not left unlinted

**Decision.** A site may set the linter's rules aside for a region of a page, between a
`lint-allow-start` with a reason and a `lint-allow-end`. The code of `theme-init.js`, written into
a page as it is, is not counted as inline script. A style attribute on an SVG is still a finding.

**Why.** A site that adopts the system late has years of content it must not rewrite, and a
template around it that it can. If old posts make every page fail, the site stops linting, and the
template goes unchecked with them. A region with a reason keeps the rest of the page held to the
rules, and the reason says why in the place it applies. The theme script is the one inline script
with a real case: it must run before the first paint, and as a file it costs a request that blocks
it. Matching its code exactly lets that case through and no other. A style attribute in an SVG is
blocked by the same content policy as any other, and the SVG's own attributes do the same work.

**What it costs.** A region can hide a real problem in content that is not old at all, and a site
that writes the theme script in must allow it by its hash in its content policy, and keep it from
its minifier.

**Revisit** if regions turn up around new pages, or if the theme script needs to vary from site to
site.
