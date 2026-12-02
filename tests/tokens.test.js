/*
 * The tokens are written twice: tokens.css, which a page uses, and tokens.json,
 * the same values in the Design Tokens format for tools that cannot read CSS.
 * Both are kept by hand. These tests hold the second to the first.
 */

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { contrast, hex, mix, rgb } from "../scripts/color.js";

const UI = new URL("../public/ui/", import.meta.url);
const EXTENSION = "dev.oinam.ui";

const css = readFileSync(new URL("tokens.css", UI), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
const [, root] = css.match(/:root\s*\{([\s\S]*?)\n\}/);

/** Every token in tokens.css, by property, with its white space evened out. */
const declared = Object.fromEntries(
  [...root.matchAll(/(--[a-z0-9-]+):\s*([^;]+);/g)].map(([, name, value]) => [
    name,
    value.replace(/\s+/g, " ").trim(),
  ]),
);

const json = JSON.parse(readFileSync(new URL("tokens.json", UI), "utf8"));

/** Every token in tokens.json, flat, each with the type its group gives it. */
const tokens = Object.entries(json)
  .filter(([key]) => !key.startsWith("$"))
  .flatMap(([group, members]) =>
    Object.entries(members)
      .filter(([key]) => !key.startsWith("$"))
      .map(([key, token]) => ({
        path: `${group}.${key}`,
        type: members.$type,
        value: token.$value,
        ...token.$extensions[EXTENSION],
      })),
  );

const size = ({ value, unit }) => `${value}${unit}`;
const pair = (value) => value.match(/#[0-9a-f]{3,6}/g).map(rgb);

test("the file says which format it is in", () => {
  assert.equal(json.$schema, "https://www.designtokens.org/schemas/2025.10/format.json");
});

test("both files hold the same tokens, in the same order", () => {
  assert.deepEqual(
    tokens.map((token) => token.property),
    Object.keys(declared),
  );
});

test("every token carries its exact value in CSS", () => {
  for (const { property, css } of tokens) assert.equal(css, declared[property], property);
});

test("a token's place in the file follows from its name", () => {
  for (const { path, property } of tokens) {
    const [group, key] = path.split(/\.(.*)/);
    assert.equal(property, key === "default" ? `--${group}` : `--${group}-${key}`);
  }
});

test("sizes say what the CSS says", () => {
  for (const { type, value, css, property } of tokens) {
    if (type !== "dimension") continue;
    // The one fluid size is given at its largest; the rule itself is in `css`.
    const expected = css.startsWith("clamp(") ? css.match(/, ([\d.]+rem)\)$/)[1] : css;
    assert.equal(size(value), expected, property);
  }
});

test("the two colors that are chosen are given exactly, light and dark", () => {
  for (const { type, value, dark, css, property } of tokens) {
    if (type !== "color" || !css.startsWith("light-dark(")) continue;
    const [light, night] = pair(css).map(hex);

    assert.equal(value.hex, light, `${property}, light`);
    assert.equal(dark.hex, night, `${property}, dark`);
  }
});

test("the colors that are mixed are given as the browser mixes them", () => {
  const [inkLight, inkDark] = pair(declared["--color-9"]);
  const [cloudLight, cloudDark] = pair(declared["--color-1"]);

  for (const { type, value, dark, css, property } of tokens) {
    const [, share, into] =
      css.match(/^color-mix\(in oklab, var\(--color-9\) (\d+)%, (.+)\)$/) ?? [];
    if (type !== "color" || !share) continue;

    if (into === "transparent") {
      assert.equal(value.alpha, share / 100, property);
      assert.equal(dark.alpha, share / 100, property);
      assert.equal(value.hex, hex(inkLight), property);
      assert.equal(dark.hex, hex(inkDark), property);
    } else {
      assert.equal(into, "var(--color-1)", property);
      assert.equal(value.hex, hex(mix(inkLight, cloudLight, share / 100)), `${property}, light`);
      assert.equal(dark.hex, hex(mix(inkDark, cloudDark, share / 100)), `${property}, dark`);
    }
  }
});

test("a color's numbers and its hex are the same color", () => {
  for (const { type, value, dark, property } of tokens) {
    if (type !== "color") continue;
    for (const color of [value, dark]) {
      const fromNumbers = color.components.map((part) => Math.round(part * 255));
      const fromHex = [1, 3, 5].map((at) => parseInt(color.hex.slice(at, at + 2), 16));
      assert.deepEqual(fromNumbers, fromHex, property);
    }
  }
});

test("font stacks, times, and curves say what the CSS says", () => {
  for (const { type, value, css, property } of tokens) {
    if (type === "fontFamily" && Array.isArray(value)) {
      assert.deepEqual(
        value,
        css.split(",").map((name) => name.trim().replace(/^"|"$/g, "")),
        property,
      );
    } else if (type === "fontFamily") {
      // One family standing for another: {font.serif} is var(--font-serif).
      assert.equal(`var(--${value.slice(1, -1).replace(".", "-")})`, css, property);
    } else if (type === "duration") {
      assert.equal(size(value), css, property);
    } else if (type === "cubicBezier") {
      assert.equal(`cubic-bezier(${value.join(", ")})`, css, property);
    } else if (type === "number") {
      assert.equal(String(value), css, property);
    }
  }
});

test("shadows say what the CSS says", () => {
  for (const { type, value, css, property } of tokens) {
    if (type !== "shadow") continue;
    const part = (length) => (length.value === 0 ? "0" : size(length));
    const written = `${part(value.offsetX)} ${part(value.offsetY)} ${part(value.blur)} rgb(0 0 0 / ${Math.round(value.color.alpha * 100)}%)`;
    assert.equal(written, css, property);
  }
});

test("each status color reads on its own fill, in light and in dark", () => {
  const statuses = ["success", "warning", "danger", "info"];
  for (const status of statuses) {
    const text = pair(declared[`--color-${status}`]);
    const fill = pair(declared[`--color-${status}-fill`]);
    for (const [at, theme] of ["light", "dark"].entries()) {
      const ratio = contrast(text[at], fill[at]);
      assert.ok(ratio >= 4.5, `${status}, ${theme}: ${ratio.toFixed(2)} to 1`);
    }
  }
});

test("each kind's color reads on its own fill, at 7 to 1, in light and in dark", () => {
  for (let n = 1; n <= 6; n++) {
    const text = pair(declared[`--color-hue-${n}`]);
    const fill = pair(declared[`--color-hue-${n}-fill`]);
    for (const [at, theme] of ["light", "dark"].entries()) {
      const ratio = contrast(text[at], fill[at]);
      assert.ok(ratio >= 7, `hue ${n}, ${theme}: ${ratio.toFixed(2)} to 1`);
    }
  }
});

test("the accent stands out from the page, and its label reads on it, hovered or not", () => {
  const [accents, labels, inks, clouds, milks] = [
    "--color-accent",
    "--color-accent-text",
    "--color-9",
    "--color-1",
    "--color-2",
  ].map((name) => pair(declared[name]));
  for (const [at, theme] of ["light", "dark"].entries()) {
    const accent = accents[at];
    // button.css leans the hovered accent 15% toward ink.
    const hovered = mix(accent, inks[at], 0.85);
    for (const [ground, name] of [
      [clouds[at], "cloud"],
      [milks[at], "milk"],
    ]) {
      const edge = contrast(accent, ground);
      assert.ok(edge >= 3, `accent on ${name}, ${theme}: ${edge.toFixed(2)} to 1`);
    }
    for (const [fill, state] of [
      [accent, "at rest"],
      [hovered, "hovered"],
    ]) {
      const ratio = contrast(labels[at], fill);
      assert.ok(ratio >= 4.5, `label ${state}, ${theme}: ${ratio.toFixed(2)} to 1`);
    }
  }
});

/** A step as the browser mixes it, light and dark, from its share in a stylesheet. */
const step = (css, n) => {
  const share = Number(
    css.match(new RegExp(`--color-${n}: color-mix\\(in oklab, var\\(--color-9\\) (\\d+)%`))[1],
  );
  const [inks, clouds] = [pair(declared["--color-9"]), pair(declared["--color-1"])];
  return [0, 1].map((at) => mix(inks[at], clouds[at], share / 100));
};

test("text reads at 4.5 to 1, and a field's edge stands at 3 to 1, on the page and on a card", () => {
  const grounds = ["--color-1", "--color-2"].map((name) => pair(declared[name]));
  for (const [n, least] of [
    [6, 3],
    [7, 4.5],
    [8, 4.5],
  ]) {
    const colors = step(css, n);
    for (const [at, theme] of ["light", "dark"].entries())
      for (const ground of grounds) {
        const ratio = contrast(colors[at], ground[at]);
        assert.ok(ratio >= least, `step ${n}, ${theme}: ${ratio.toFixed(2)} to 1`);
      }
  }
});

test("at level AAA, the text steps read at 7 to 1, and every control is 44 pixels", () => {
  const aaa = readFileSync(new URL("levels/aaa.css", UI), "utf8").replace(/\/\*[\s\S]*?\*\//g, "");
  const grounds = ["--color-1", "--color-2"].map((name) => pair(declared[name]));
  for (const n of [7, 8]) {
    const colors = step(aaa, n);
    for (const [at, theme] of ["light", "dark"].entries())
      for (const ground of grounds) {
        const ratio = contrast(colors[at], ground[at]);
        assert.ok(ratio >= 7, `AAA step ${n}, ${theme}: ${ratio.toFixed(2)} to 1`);
      }
  }
  const rem = (sheet, size) => Number(sheet.match(new RegExp(`${size}: ([\\d.]+)rem;`))[1]);
  for (const size of ["--control-sm", "--control", "--control-lg"])
    assert.ok(rem(aaa, size) * 16 >= 44, `${size} is ${rem(aaa, size) * 16}px`);
  // A small button sits inside a field's frame, in an input group, with room around it.
  for (const sheet of [css, aaa])
    assert.ok(rem(sheet, "--control") - rem(sheet, "--control-sm") >= 0.5, "room in a field");
});
