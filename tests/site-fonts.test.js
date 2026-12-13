/*
 * The site's headings are in DM Serif Display and its text in DM Sans, served
 * from /assets/fonts/. These tests keep the files, their licenses, and their
 * preloads together, and keep them off the two pages that show Base's own
 * fonts. The italic is served but not preloaded, since not every page uses it.
 */

import assert from "node:assert/strict";
import { existsSync, globSync, readFileSync } from "node:fs";
import { test } from "node:test";

const ROOT = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, ROOT), "utf8");

const css = read("public/assets/site.css");
const HEADING = "/assets/fonts/dm-serif-display/dm-serif-display.woff2";
const BODY = "/assets/fonts/dm-sans/dm-sans.woff2";
const ITALIC = "/assets/fonts/dm-sans/dm-sans-italic.woff2";
const preload = (url) =>
  `<link rel="preload" href="${url}" as="font" type="font/woff2" crossorigin />`;

test("every font the site serves is there, with its license beside it", () => {
  const sources = [...css.matchAll(/src: url\("([^"]+)"\)/g)].map(([, url]) => url);
  assert.deepEqual(sources, [HEADING, BODY, ITALIC]);
  for (const url of sources) {
    assert.ok(existsSync(new URL(`public${url}`, ROOT)), url);
    assert.ok(existsSync(new URL(`public${url.replace(/[^/]+$/, "license.txt")}`, ROOT)), url);
  }
});

test("each page with the site's styles preloads the upright fonts, but the two that show Base", () => {
  const pages = globSync("public/**/*.html", {
    cwd: ROOT,
    exclude: (path) => path.startsWith("public/ui/releases/"),
  }).filter((path) => read(path).includes('href="/assets/site.css"'));

  assert.ok(pages.length > 40);
  for (const path of pages) {
    // The formatter may wrap a long tag over lines; read it as one.
    const html = read(path).replace(/\s+/g, " ");
    const base = ["public/garden/index.html", "public/play/index.html"].includes(path);
    assert.equal(
      html.includes('<html lang="en" data-base-fonts>'),
      base,
      `${path}: data-base-fonts`,
    );
    assert.equal(html.includes(preload(HEADING)), !base, `${path}: heading preload`);
    assert.equal(html.includes(preload(BODY)), !base, `${path}: body preload`);
    assert.ok(!html.includes(preload(ITALIC)), `${path}: the italic is not preloaded`);
  }
});

test("pages marked data-base-fonts keep Base's fonts", () => {
  assert.match(
    css,
    /:root:not\(\[data-base-fonts\]\) \{\n\s+--font-heading: "DM Serif Display", var\(--font-serif\);\n\s+--font-body: "DM Sans", var\(--font-sans\);/,
  );
});
