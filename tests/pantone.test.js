/*
 * The label palettes at /colors/pantone/. tests/colors.test.js holds the page and
 * the stylesheets to what the script writes; these hold what it writes to being
 * readable, and to being six colors a person can tell apart.
 */

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { contrast, parse, toOklab } from "../scripts/color.js";
import { shown } from "../scripts/colors.js";
import { LABEL, palettes } from "../scripts/pantone.js";

const read = (path) => readFileSync(new URL(`../public/${path}`, import.meta.url), "utf8");
const all = palettes(shown);

/** The six pairs a stylesheet sets, as the browser would read them in one theme. */
function pairs(css, theme) {
  const token = (name) => {
    const [, written] = css.match(new RegExp(`--${name}:\\s*([^;]+);`));
    const colors = written.match(/oklch\([^)]+\)/g);
    return parse(colors[theme === "dark" ? colors.length - 1 : 0]);
  };
  return [1, 2, 3, 4, 5, 6].map((n) => [token(`color-hue-${n}`), token(`color-hue-${n}-fill`)]);
}

test("the palettes count up from 1, each with six colors and a name of its own", () => {
  assert.deepEqual(
    all.map(({ id }) => id),
    all.map((_, at) => String(at + 1)),
  );
  assert.equal(new Set(all.map(({ title }) => title)).size, all.length);
  for (const { title, colors } of all) {
    assert.equal(new Set(colors.map(({ name }) => name)).size, 6, title);
    for (const { name, code, hex } of colors) {
      assert.match(code, /^\d\d-\d{4}$/, name);
      assert.match(hex, /^#[0-9a-f]{6}$/, name);
    }
  }
});

for (const { id, title } of all) {
  for (const path of [`colors/pantone-${id}.css`, `colors/pantone-${id}-full.css`]) {
    for (const theme of ["light", "dark"]) {
      test(`${title}: ${path} reads in ${theme}, and its six fills differ`, () => {
        const six = pairs(read(path), theme);
        for (const [at, [text, fill]] of six.entries()) {
          const ratio = contrast(text, fill);
          assert.ok(ratio >= LABEL, `hue ${at + 1} is ${ratio.toFixed(2)} to 1`);
        }
        // 0.02 in Oklab is about the least difference seen between two patches side by side.
        for (const [at, [, one]] of six.entries()) {
          for (const [, other] of six.slice(at + 1)) {
            const [a, b] = [toOklab(one), toOklab(other)];
            const apart = Math.hypot(...a.map((part, axis) => part - b[axis]));
            assert.ok(apart >= 0.02, `hue ${at + 1} is ${apart.toFixed(3)} from another`);
          }
        }
      });
    }
  }
}

test("the page says whose names these are, and that the values are not theirs", () => {
  const page = read("colors/pantone/index.html").replace(/\s+/g, " ");
  assert.ok(page.includes("PANTONE is a trademark of Pantone LLC"));
  assert.ok(page.includes("none is a Pantone color"));
});

test("the page is in the sitemap, and the list of colors links to it", () => {
  assert.ok(read("sitemap.xml").includes("<loc>https://oinam.dev/colors/pantone/</loc>"));
  assert.ok(read("colors/index.html").includes('href="/colors/pantone/"'));
});
