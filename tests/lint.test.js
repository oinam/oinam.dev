import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { globSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

import { lintCss, lintHtml, parse, RULES } from "../public/ui/tools/lint.js";

const ROOT = new URL("../", import.meta.url);
const TOOL = fileURLToPath(new URL("public/ui/tools/lint.js", ROOT));
const contract = JSON.parse(readFileSync(new URL("public/ui/contract.json", ROOT), "utf8"));

/** The rules a piece of markup breaks, in order. */
const html = (markup) => lintHtml(markup, contract).map((finding) => finding.rule);
const css = (rules) => lintCss(rules).map((finding) => finding.rule);

/* Reading the page */

test("the reader finds elements, their attributes, and the lines they start on", () => {
  const { nodes } = parse(
    '<main>\n  <onm-stack gap="2" hidden>\n    <p class=lede>Hi</p>\n  </onm-stack>\n</main>',
  );

  assert.deepEqual(
    nodes.map(({ tag, line }) => [tag, line]),
    [
      ["main", 1],
      ["onm-stack", 2],
      ["p", 3],
    ],
  );
  assert.deepEqual(nodes[1].attrs, { gap: "2", hidden: "" });
  assert.equal(nodes[2].attrs.class, "lede");
  assert.equal(nodes[2].parent, nodes[1]);
});

test("the reader does not take what is in a script, a style, or a comment for markup", () => {
  const { nodes } = parse(
    "<script>if (a < b) document.write('<onm-nonsense>')</script><!-- <onm-gone> --><p>x</p>",
  );
  assert.deepEqual(
    nodes.map((node) => node.tag),
    ["script", "p"],
  );
});

/* The system's own elements */

test("a clean page has nothing to mend", () => {
  assert.deepEqual(
    html(`
      <main>
        <onm-wrap narrow>
          <onm-stack gap="6" align="start">
            <h1>Tide table</h1>
            <p class="onm-lede">High water for the week.</p>
            <onm-row>
              <button class="onm-button" type="button">Book a berth</button>
              <a class="onm-button" data-variant="ghost" href="/contact/">Contact the office</a>
            </onm-row>
          </onm-stack>
        </onm-wrap>
      </main>`),
    [],
  );
});

test("an element the system does not have is caught", () => {
  assert.deepEqual(html("<onm-hero>Welcome</onm-hero>"), ["unknown-element"]);
});

test("an element by its name before 0.10.0 is caught, with the name it has now", () => {
  const [finding] = lintHtml("<o-card>Hi</o-card>", contract);
  assert.equal(finding.rule, "unknown-element");
  assert.match(finding.message, /<onm-card>/);
  // Another library's o- element is none of the system's business.
  assert.deepEqual(html("<o-hero>Welcome</o-hero>"), []);
});

test("an attribute an element does not take is caught, with what it does take", () => {
  const [finding] = lintHtml('<onm-stack spacing="4"></onm-stack>', contract);

  assert.equal(finding.rule, "unknown-attribute");
  assert.match(finding.message, /It takes: gap, align\./);
});

test("a value an attribute does not take is caught, with the ones it does", () => {
  const [finding] = lintHtml('<onm-stack gap="5"></onm-stack>', contract);

  assert.equal(finding.rule, "unknown-value");
  assert.match(finding.message, /Use one of: 1, 2, 3, 4, 6, 8, 12, 16\./);
});

test("attributes every element takes, and aria- and data- ones, are left alone", () => {
  assert.deepEqual(
    html('<onm-card id="a" class="b" role="group" aria-label="c" data-x="d" hidden></onm-card>'),
    [],
  );
});

test("a class of the system on the wrong element is caught", () => {
  assert.deepEqual(html('<div class="onm-button">Save</div>'), ["wrong-element"]);
});

test("a variant a class does not have is caught", () => {
  assert.deepEqual(
    html('<button class="onm-button" data-variant="primary" type="button">Save</button>'),
    ["unknown-value"],
  );
});

test("an element without the part it is built around is caught", () => {
  assert.deepEqual(html("<onm-table><p>No table here</p></onm-table>"), ["missing-part"]);
  assert.deepEqual(html("<onm-tabs><div>One</div></onm-tabs>"), ["missing-part"]);
  assert.deepEqual(html('<onm-tooltip><button type="button">Go</button></onm-tooltip>'), [
    "missing-part",
  ]);
});

test("a card inside a card is caught, however deep", () => {
  assert.deepEqual(html("<onm-card><onm-stack><onm-card>Inner</onm-card></onm-stack></onm-card>"), [
    "nested-card",
  ]);
});

/* Habits */

test("two solid buttons side by side are caught, once", () => {
  assert.deepEqual(
    html(
      '<onm-row><button class="onm-button" type="button">Save</button><button class="onm-button" type="button">Publish</button><button class="onm-button" type="button">Send</button></onm-row>',
    ),
    ["two-solid-buttons"],
  );
});

test("a solid button beside quieter or disabled ones is fine", () => {
  assert.deepEqual(
    html(
      '<onm-row><button class="onm-button" type="button">Save</button><button class="onm-button" data-variant="outline" type="button">Preview</button><button class="onm-button" type="button" disabled>Send</button></onm-row>',
    ),
    [],
  );
});

test("a style attribute is caught", () => {
  assert.deepEqual(html('<p style="color: red">Hi</p>'), ["inline-style"]);
});

test("script written into the page is caught; a linked script and data are not", () => {
  assert.deepEqual(html("<script>window.print()</script>"), ["inline-script"]);
  assert.deepEqual(
    html('<button class="onm-button" type="button" onclick="print()">Print</button>'),
    ["inline-script"],
  );
  assert.deepEqual(html('<script type="module" src="page.js"></script>'), []);
  assert.deepEqual(html('<script type="application/ld+json">{"@type": "Place"}</script>'), []);
});

test("an emoji is caught, but an arrow or a command sign is type", () => {
  assert.deepEqual(html("<p>Launch \u{1F680}</p>"), ["emoji"]);
  assert.deepEqual(html("<p>Press ⌘K, then →</p>"), []);
});

test("the system linked from oinam.dev is caught; a link to the site is not", () => {
  assert.deepEqual(html('<link rel="stylesheet" href="https://oinam.dev/ui/ui.css" />'), [
    "linked-not-copied",
  ]);
  assert.deepEqual(
    html(
      '<link rel="canonical" href="https://oinam.dev/ui/" /><a href="https://oinam.dev/ui/">Components</a>',
    ),
    [],
  );
});

/* Names */

test("a control with no label is caught", () => {
  assert.deepEqual(html('<input class="onm-input" type="text" />'), ["unnamed-control"]);
});

test("a control is named by a label for it, a label around it, or aria-label", () => {
  assert.deepEqual(html('<label for="a">Name</label><input class="onm-input" id="a" />'), []);
  assert.deepEqual(
    html('<label class="onm-choice"><input type="checkbox" /> Remember me</label>'),
    [],
  );
  assert.deepEqual(html('<input class="onm-input" type="search" aria-label="Search" />'), []);
});

test("a button with nothing to call it is caught; an icon with a name is fine", () => {
  assert.deepEqual(
    html('<button class="onm-button" data-size="icon" type="button"><svg></svg></button>'),
    ["unnamed-button"],
  );
  assert.deepEqual(
    html(
      '<button class="onm-button" data-size="icon" type="button" aria-label="Close"><svg></svg></button>',
    ),
    [],
  );
  assert.deepEqual(html('<a href="/"><img src="/logo.svg" alt="Home" /></a>'), []);
});

test("a picture with no alt is caught; an empty alt is a choice", () => {
  assert.deepEqual(html('<img src="/a.jpg" />'), ["missing-alt"]);
  assert.deepEqual(html('<img src="/a.jpg" alt="" />'), []);
});

/* Structure */

test("a second h1, and a skipped level, are caught", () => {
  assert.deepEqual(html("<h1>One</h1><h1>Two</h1>"), ["heading-order"]);
  assert.deepEqual(html("<h1>One</h1><h3>Three</h3>"), ["heading-order"]);
  assert.deepEqual(html("<h1>One</h1><h2>Two</h2><h3>Three</h3><h2>Two again</h2>"), []);
});

test("headings inside a dialog are their own outline", () => {
  assert.deepEqual(
    html('<h1>Page</h1><dialog class="onm-dialog" id="d"><h2>Sure?</h2></dialog>'),
    [],
  );
});

test("an id used twice is caught", () => {
  assert.deepEqual(html('<p id="a">One</p><p id="a">Two</p>'), ["duplicate-id"]);
});

test("an attribute that points at a missing id is caught", () => {
  assert.deepEqual(html('<label for="nope">Name</label>'), ["broken-reference"]);
  assert.deepEqual(html('<button type="button" popovertarget="nope">Open</button>'), [
    "broken-reference",
  ]);
  assert.deepEqual(
    html('<button type="button" commandfor="nope" command="show-modal">Open</button>'),
    ["broken-reference"],
  );
  assert.deepEqual(html('<a href="#nope">Jump</a>'), ["broken-reference"]);
  assert.deepEqual(html('<a href="#here">Jump</a><h2 id="here">Here</h2>'), []);
});

test("a connection in a diagram that names a node the page does not have is caught", () => {
  const diagram = (from, to) =>
    html(
      `<onm-flow label="Path"><onm-flow-node id="a"><strong>A</strong></onm-flow-node>` +
        `<onm-flow-node id="b"><strong>B</strong></onm-flow-node>` +
        `<ul><li><onm-flow-edge from="${from}" to="${to}">A to B</onm-flow-edge></li></ul></onm-flow>`,
    );
  assert.deepEqual(diagram("a", "b"), []);
  assert.deepEqual(diagram("a", "nope"), ["broken-reference"]);
  assert.deepEqual(diagram("nope", "b"), ["broken-reference"]);
});

/* Stylesheets */

test("a color written out is caught, in any notation", () => {
  assert.deepEqual(css(".a { color: #333; }"), ["raw-color"]);
  assert.deepEqual(css(".a { background: rgb(0 0 0 / 50%); }"), ["raw-color"]);
  assert.deepEqual(css(".a { border: 1px solid oklch(0.5 0.1 200); }"), ["raw-color"]);
});

test("a token is where a raw value belongs, so it may hold one", () => {
  assert.deepEqual(css(":root { --color-9: light-dark(#1b1a17, #f2efe8); }"), []);
  assert.deepEqual(
    css(
      ".a { color: var(--color-9); background: color-mix(in oklab, var(--color-9) 6%, transparent); }",
    ),
    [],
  );
});

test("a font written out is caught; naming one in @font-face is not", () => {
  assert.deepEqual(css(".a { font-family: Helvetica, sans-serif; }"), ["raw-font"]);
  assert.deepEqual(css(".a { font-family: var(--font-mono); }"), []);
  assert.deepEqual(css('@font-face { font-family: "Geist"; src: url("geist.woff2"); }'), []);
});

test("a gradient, forced capitals, and !important are caught", () => {
  assert.deepEqual(css(".a { background: linear-gradient(red, blue); }"), ["gradient"]);
  assert.deepEqual(css(".a { text-transform: uppercase; }"), ["capitals"]);
  assert.deepEqual(css(".a { margin: 0 !important; }"), ["important"]);
});

test("a finding says which line of the stylesheet it is on", () => {
  const [finding] = lintCss(
    "/* A comment\n   over two lines */\n.a {\n  margin: 0;\n  color: #333;\n}\n",
  );
  assert.equal(finding.line, 5);
});

test("a style element in a page is checked as a stylesheet, at the page's line", () => {
  const [finding] = lintHtml("<p>Hi</p>\n<style>\n  .a { color: #333; }\n</style>", contract);

  assert.equal(finding.rule, "raw-color");
  assert.equal(finding.line, 3);
});

/* Setting a rule aside */

test("a rule can be set aside for a line, with a reason", () => {
  assert.deepEqual(
    html(
      '<onm-row>\n<button class="onm-button" type="button">Yes</button>\n<!-- lint-allow two-solid-buttons: the two are equal choices -->\n<button class="onm-button" type="button">No</button>\n</onm-row>',
    ),
    [],
  );
  assert.deepEqual(
    css(
      "/* lint-allow gradient: this draws an arrow */\n.a { background: linear-gradient(red, blue); }",
    ),
    [],
  );
});

test("setting a rule aside without a reason does not work", () => {
  assert.deepEqual(
    css("/* lint-allow gradient */\n.a { background: linear-gradient(red, blue); }"),
    ["gradient"],
  );
});

test("setting one rule aside does not set aside another", () => {
  assert.deepEqual(css("/* lint-allow gradient: an arrow */\n.a { color: #333; }"), ["raw-color"]);
});

/* Setting rules aside for a region: old content a site must not edit, inside a template that it can */

const OLD_POST =
  "<h1>Archive</h1>\n" +
  "<!-- lint-allow-start heading-order missing-alt: posts from before the system, kept as written -->\n" +
  "<onm-prose>\n<h4>2006</h4>\n<img src=a.png>\n</onm-prose>\n" +
  "<!-- lint-allow-end -->\n" +
  "<h2>Since</h2>\n<h4>Skipped</h4>\n<img src=b.png>";

test("rules can be set aside for a region, and only inside it", () => {
  const findings = lintHtml(OLD_POST, contract);
  assert.deepEqual(
    findings.map(({ rule, line }) => [rule, line]),
    [
      ["heading-order", 9],
      ["missing-alt", 10],
    ],
  );
});

test("headings in a region set aside are left out of the outline", () => {
  // Without them, the h2 after the region follows the h1, which is in order.
  const findings = lintHtml(OLD_POST.replace("<h4>Skipped</h4>", "<h3>Next</h3>"), contract);
  assert.deepEqual(
    findings.map(({ rule }) => rule),
    ["missing-alt"],
  );
});

test("a region can set every rule aside, with a reason", () => {
  assert.deepEqual(
    html(
      '<!-- lint-allow-start all: an old post -->\n<p style="color: red" onclick="go()">Hi</p>\n<!-- lint-allow-end -->',
    ),
    [],
  );
});

test("a region without a reason, or left open, is itself a finding", () => {
  // Without a reason the start is not one, so the end has nothing to close.
  assert.deepEqual(
    html("<!-- lint-allow-start missing-alt -->\n<img src=a.png>\n<!-- lint-allow-end -->"),
    ["missing-alt", "unclosed-allow"],
  );
  assert.deepEqual(html("<!-- lint-allow-start missing-alt: old -->\n<img src=a.png>"), [
    "unclosed-allow",
  ]);
  assert.deepEqual(html("<p>Hi</p>\n<!-- lint-allow-end -->"), ["unclosed-allow"]);
  assert.deepEqual(
    css(
      "/* lint-allow-start gradient: arrows */\n.a { background: linear-gradient(red, blue); }\n/* lint-allow-end */",
    ),
    [],
  );
});

/* The theme script, written into the page so the theme is set before the first paint */

test("theme-init.js written into the page as it is, is not inline script", () => {
  // The code, without the comment above it, which shows a closing </script> tag.
  const file = readFileSync(new URL("public/ui/theme-init.js", ROOT), "utf8");
  const init = file.slice(file.indexOf("(function"));
  assert.deepEqual(html(`<head><script>${init}</script></head>`), []);
  // Formatting and comments may differ; the code may not.
  const reformatted = init.replace(/\/\*[\s\S]*?\*\//g, "").replace(/\n\s*/g, "\n");
  assert.deepEqual(html(`<head><script>\n${reformatted}\n</script></head>`), []);
  assert.deepEqual(html(`<head><script>${init.replace('"theme"', '"mode"')}</script></head>`), [
    "inline-script",
  ]);
});

test("a style attribute inside an SVG says what to use there instead", () => {
  const [finding] = lintHtml(
    '<svg viewBox="0 0 1 1"><path style="fill: none" d="M0 0"/></svg>',
    contract,
  );
  assert.equal(finding.rule, "inline-style");
  assert.match(finding.message, /fill/);
});

/* The whole thing */

test("every rule that can be reported is explained", () => {
  const reported = new Set(
    readFileSync(TOOL, "utf8")
      .matchAll(/report\(\s*"([a-z-]+)"/g)
      .map(([, rule]) => rule),
  );

  assert.ok(reported.size > 15);
  for (const rule of reported) assert.ok(rule in RULES, `${rule} has no explanation`);
});

test("this site passes its own linter", () => {
  const pages = globSync("public/**/*.html", { cwd: ROOT });
  assert.ok(pages.length >= 5);

  for (const path of [...pages, "public/assets/site.css"]) {
    const source = readFileSync(new URL(path, ROOT), "utf8");
    const findings = path.endsWith(".css") ? lintCss(source) : lintHtml(source, contract);
    assert.deepEqual(findings, [], path);
  }
});

test("from the command line, it exits with 1 and names the file and line", () => {
  const run = (...args) => {
    try {
      return { code: 0, out: execFileSync("node", [TOOL, ...args], { encoding: "utf8" }) };
    } catch (error) {
      return { code: error.status, out: error.stdout };
    }
  };

  assert.deepEqual(run("public/index.html"), { code: 0, out: "Clean: 1 files.\n" });

  const bad = run("--json", "tests/fixtures/untidy.html");
  assert.equal(bad.code, 1);
  assert.deepEqual(
    JSON.parse(bad.out).results[0].findings.map(({ rule, line }) => [rule, line]),
    [
      ["unknown-element", 3],
      ["unknown-value", 4],
    ],
  );
});

test("a badge with a tone must say its status in words", () => {
  assert.deepEqual(html('<onm-badge tone="success"></onm-badge>'), ["wordless-tone"]);
  assert.deepEqual(html('<onm-badge tone="success">  </onm-badge>'), ["wordless-tone"]);
  assert.deepEqual(html('<onm-badge tone="success">Verified</onm-badge>'), []);
  assert.deepEqual(html('<onm-badge tone="purple">Verified</onm-badge>'), ["unknown-value"]);
});

test("an alert's tone must agree with its variant", () => {
  assert.deepEqual(html('<onm-alert tone="info" role="note"><p>Read.</p></onm-alert>'), []);
  assert.deepEqual(
    html('<onm-alert variant="danger" tone="danger" role="note"><p>Gone.</p></onm-alert>'),
    [],
  );
  assert.deepEqual(
    html('<onm-alert variant="danger" tone="success" role="note"><p>Gone.</p></onm-alert>'),
    ["tone-disagrees"],
  );
  assert.deepEqual(
    html('<onm-alert variant="warning" tone="info" role="note"><p>Careful.</p></onm-alert>'),
    ["tone-disagrees"],
  );
  assert.deepEqual(html('<onm-alert tone="purple" role="note"><p>Read.</p></onm-alert>'), [
    "unknown-value",
  ]);
});

test("a badge with a hue must say its kind in words, and is not also a status", () => {
  assert.deepEqual(html('<onm-badge hue="1"></onm-badge>'), ["wordless-hue"]);
  assert.deepEqual(html('<onm-badge hue="1">Design</onm-badge>'), []);
  assert.deepEqual(html('<onm-badge hue="7">Design</onm-badge>'), ["unknown-value"]);
  assert.deepEqual(html('<onm-badge hue="2" tone="success">Design</onm-badge>'), ["hue-and-tone"]);
});

test("an accent button is the solid one, so it counts as the one main action", () => {
  assert.deepEqual(
    html(
      '<div><button class="onm-button" data-variant="accent" type="button">Apply</button><button class="onm-button" data-variant="outline" type="button">Save</button></div>',
    ),
    [],
  );
  assert.deepEqual(
    html(
      '<div><button class="onm-button" data-variant="accent" type="button">Apply</button><button class="onm-button" type="button">Save</button></div>',
    ),
    ["two-solid-buttons"],
  );
});

/* Accessibility and craft, from 0.13.0 */

const PAGE = (head = "", body = "<main><h1>Tide table</h1></main>", lang = ' lang="en"') =>
  `<!doctype html>\n<html${lang}>\n<head>\n<title>Tide table</title>\n${head}\n</head>\n<body>${body}</body>\n</html>`;

test("a button or link that says nothing read alone is caught; one that says what it does is not", () => {
  assert.deepEqual(html('<a href="/fees/">Learn more</a>'), ["vague-label"]);
  assert.deepEqual(html('<a href="/fees/">Click here.</a>'), ["vague-label"]);
  assert.deepEqual(html('<button class="onm-button" type="button">Get started</button>'), [
    "vague-label",
  ]);
  assert.deepEqual(html('<a href="/fees/" aria-label="More">Read the fees</a>'), ["vague-label"]);
  assert.deepEqual(html('<a href="/fees/">Read the fees</a>'), []);
  assert.deepEqual(html('<a href="/fees/" aria-label="Read the fees">More</a>'), []);
  assert.deepEqual(html("<p>Learn more about the tides.</p>"), []);
});

test("a tabindex above 0 is caught; 0 and -1 are fine", () => {
  assert.deepEqual(html('<div tabindex="2">Map</div>'), ["positive-tabindex"]);
  assert.deepEqual(html('<div tabindex="0">Map</div><div tabindex="-1">Key</div>'), []);
});

test("a viewport that stops zooming is caught", () => {
  const meta = (content) => html(`<meta name="viewport" content="${content}">`);
  assert.deepEqual(meta("width=device-width, user-scalable=no"), ["zoom-blocked"]);
  assert.deepEqual(meta("width=device-width, maximum-scale=1"), ["zoom-blocked"]);
  assert.deepEqual(meta("width=device-width, initial-scale=1"), []);
});

test("a whole page must say its language and have a title; a piece of one need not", () => {
  assert.deepEqual(html(PAGE()), []);
  assert.deepEqual(html(PAGE("", undefined, "")), ["missing-lang"]);
  assert.deepEqual(html(PAGE().replace("<title>Tide table</title>", "<title> </title>")), [
    "missing-title",
  ]);
  assert.deepEqual(html("<main><h1>Tide table</h1></main>"), []);
});

test("AAA is declared and linked together, or neither; AA is the default", () => {
  const meta = (level) => `<meta name="onm-accessibility" content="${level}">`;
  const sheet = '<link rel="stylesheet" href="/ui/levels/aaa.css">';
  assert.deepEqual(html(PAGE(meta("AA"))), []);
  assert.deepEqual(html(PAGE(`${meta("AAA")}\n${sheet}`)), []);
  assert.deepEqual(html(PAGE(meta("AAA"))), ["accessibility-level"]);
  assert.deepEqual(html(PAGE(sheet)), ["accessibility-level"]);
  assert.deepEqual(html(PAGE(meta("A"))), ["accessibility-level"]);
});

test("bright or night, offered or set, links its sheet", () => {
  const offer = (value) =>
    `<onm-lighting><select aria-label="Lighting"><option value="${value}">It</option></select></onm-lighting>`;
  const sheet = (name) => `<link rel="stylesheet" href="/ui/lighting/${name}.css">`;
  assert.deepEqual(html(PAGE("", offer("night"))), ["lighting-unlinked"]);
  assert.deepEqual(html(PAGE(sheet("night"), offer("night"))), []);
  assert.deepEqual(html(PAGE(sheet("night"), offer("bright"))), ["lighting-unlinked"]);
  assert.deepEqual(html(PAGE("", offer("dark"))), []);
  // A piece of a page has nowhere to link a sheet from, so it is left alone.
  assert.deepEqual(html(offer("night")), []);
});

test("text in a step below 7 is caught; fills and edges there are fine", () => {
  assert.deepEqual(css(".a { color: var(--color-6); }"), ["faint-text"]);
  assert.deepEqual(css(".a { color: var(--color-4); }"), ["faint-text"]);
  assert.deepEqual(css(".a { color: var(--color-7); }"), []);
  assert.deepEqual(css(".a { border-color: var(--color-6); background: var(--color-3); }"), []);
});

test("a focus outline taken away is caught; one replaced or kept is not", () => {
  assert.deepEqual(css(".a:focus { outline: none; }"), ["focus-hidden"]);
  assert.deepEqual(css(".a:focus-visible {\n  color: var(--color-9);\n  outline: 0;\n}"), [
    "focus-hidden",
  ]);
  assert.equal(
    lintCss(".a:focus-visible {\n  color: var(--color-9);\n  outline: 0;\n}")[0].line,
    3,
  );
  assert.deepEqual(css(".a:focus-visible { outline: 2px solid var(--color-9); }"), []);
  assert.deepEqual(css(".a { outline: 0; }"), []);
});
