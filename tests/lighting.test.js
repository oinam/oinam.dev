/*
 * Lighting: the bright and night sheets, and <onm-lighting>, which switches
 * them. The sheets are held to the contrast Base is held to, or more, since
 * they are for the conditions under which reading is hardest. Both set their
 * own ink, ground, and text steps, so no variation can move those. Bright
 * keeps the variation's accent, so it is checked against every color on
 * /colors/.
 */

import { mount } from "./dom.js";

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { beforeEach, test } from "node:test";

import { contrast, mix, parse, rgb } from "../scripts/color.js";
import { colors } from "../scripts/colors.js";

await import("../public/ui/lighting.js");
await import("../public/ui/theme.js");

const UI = new URL("../public/ui/", import.meta.url);

/** The tokens a sheet declares, by property, with its comments left out. */
const tokens = (name) =>
  Object.fromEntries(
    [
      ...readFileSync(new URL(name, UI), "utf8")
        .replace(/\/\*[\s\S]*?\*\//g, "")
        .matchAll(/(--[a-z0-9-]+):\s*([^;]+);/g),
    ].map(([, property, value]) => [property, value.replace(/\s+/g, " ").trim()]),
  );

/** A step's share of 9 in 1, from `color-mix(in oklab, var(--color-9) N%, var(--color-1))`. */
const share = (value) => Number(value.match(/var\(--color-9\) (\d+)%/)[1]) / 100;

const night = tokens("lighting/night.css");
const bright = tokens("lighting/bright.css");
const base = tokens("tokens.css");

test("night: ink, the text steps, and a field's edge read on the page and on a card, at AAA", () => {
  const [ink, cloud, milk] = ["--color-9", "--color-1", "--color-2"].map((p) => rgb(night[p]));
  for (const [n, least] of [
    [6, 3],
    [7, 7],
    [8, 7],
    [9, 7],
  ]) {
    const color = n === 9 ? ink : mix(ink, cloud, share(night[`--color-${n}`]));
    for (const ground of [cloud, milk]) {
      const ratio = contrast(color, ground);
      assert.ok(ratio >= least, `night step ${n}: ${ratio.toFixed(2)} to 1`);
    }
  }
});

test("night: the steps climb from the ground to the ink, so each still reads as its own", () => {
  const shares = [3, 4, 5, 6, 7, 8].map((n) => share(night[`--color-${n}`]));
  assert.deepEqual(
    shares,
    [...shares].sort((a, b) => a - b),
  );
  assert.equal(new Set(shares).size, shares.length);
});

test("night: nothing on it is brighter than its ink", () => {
  const luminance = (hex) => {
    const [r, g, b] = rgb(hex);
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const ink = luminance(night["--color-9"]);
  for (const [property, value] of Object.entries(night))
    if (/^#/.test(value)) assert.ok(luminance(value) <= ink, `${property} is brighter than ink`);
});

test("night: each tone and hue reads on its own fill at 7 to 1", () => {
  const names = ["success", "warning", "danger", "info", 1, 2, 3, 4, 5, 6].map((name) =>
    typeof name === "number" ? `hue-${name}` : name,
  );
  for (const name of names) {
    const ratio = contrast(rgb(night[`--color-${name}`]), rgb(night[`--color-${name}-fill`]));
    assert.ok(ratio >= 7, `night ${name}: ${ratio.toFixed(2)} to 1`);
  }
});

test("night: the accent stands out from the page, and its label reads on it, hovered or not", () => {
  const [accent, label, ink, cloud, milk] = [
    "--color-accent",
    "--color-accent-text",
    "--color-9",
    "--color-1",
    "--color-2",
  ].map((p) => rgb(night[p]));
  for (const ground of [cloud, milk]) assert.ok(contrast(accent, ground) >= 3);
  // button.css leans the hovered accent 15% toward ink.
  for (const fill of [accent, mix(accent, ink, 0.85)]) assert.ok(contrast(label, fill) >= 4.5);
});

test("night sets every color Base sets, so no variation shows through it", () => {
  const colorsOf = (sheet) => Object.keys(sheet).filter((p) => /^--color-/.test(p));
  const missing = colorsOf(base).filter((p) => p !== "--color-wash" && !(p in night));
  assert.deepEqual(missing, []);
});

test("bright: text and edges read on white, at AAA, with its rules darker than Base's", () => {
  const [ink, white] = [rgb(bright["--color-9"]), rgb(bright["--color-1"])];
  assert.equal(bright["--color-2"], bright["--color-1"]);
  // Bright sets its own text steps, so neither a variation nor the AAA sheet can move them.
  for (const [n, least] of [
    [6, 3],
    [7, 7],
    [8, 7],
  ]) {
    const ratio = contrast(mix(ink, white, share(bright[`--color-${n}`])), white);
    assert.ok(ratio >= least, `bright step ${n}: ${ratio.toFixed(2)} to 1`);
  }
  for (const n of [4, 5])
    assert.ok(share(bright[`--color-${n}`]) > share(base[`--color-${n}`]), `step ${n}`);
});

test("bright: Base's light accent, and every color's, stand out on white", () => {
  const white = rgb(bright["--color-1"]);
  const accents = [
    ["Base", base["--color-accent"].match(/#[0-9a-f]{3,6}/)[0]],
    ...colors().map((color) => [`${color.id} ${color.name}`, color.accent[0]]),
  ];
  for (const [name, accent] of accents) {
    const ratio = contrast(parse(accent), white);
    assert.ok(ratio >= 3, `${name}: ${ratio.toFixed(2)} to 1`);
  }
});

test("bright: Base's light tones and hues read on their fills", () => {
  const light = (value) => rgb(value.match(/#[0-9a-f]{3,6}/)[0]);
  for (const name of ["success", "warning", "danger", "info"])
    assert.ok(contrast(light(base[`--color-${name}`]), light(base[`--color-${name}-fill`])) >= 4.5);
});

test("each sheet waits for <html> to ask for it, and holds its own color scheme", () => {
  for (const [name, scheme] of [
    ["night", "dark"],
    ["bright", "light"],
  ]) {
    const css = readFileSync(new URL(`lighting/${name}.css`, UI), "utf8");
    const rules = css.replace(/\/\*[\s\S]*?\*\//g, "").match(/^[^\s{][^{]*\{/gm);
    assert.deepEqual(rules, [`:root[data-lighting="${name}"] {`]);
    assert.match(css, new RegExp(`color-scheme: ${scheme};`));
  }
});

/* The element */

const root = document.documentElement;

beforeEach(() => {
  localStorage.clear();
  delete root.dataset.theme;
  delete root.dataset.themeChoice;
  delete root.dataset.lighting;
});

const OPTIONS = ["auto", "bright", "light", "dark", "night"]
  .map((value) => `<option value="${value}">${value}</option>`)
  .join("");

const withSelect = () =>
  mount(`<onm-lighting><label>Lighting <select>${OPTIONS}</select></label></onm-lighting>`);

/** Choose a value in a control, as a person would. */
const choose = (control, value) => {
  control.value = value;
  control.dispatchEvent(new Event("change", { bubbles: true }));
};

/** Wait for the page to notice a change to an attribute. */
const settled = () => new Promise((resolve) => setTimeout(resolve));

test("with nothing chosen, it follows the system and shows that", () => {
  const lighting = withSelect();
  assert.equal(root.dataset.theme, "light");
  assert.equal(lighting.value, "auto");
  assert.equal(lighting.querySelector("select").value, "auto");
});

test("night is set on <html> and remembered, and the theme is left as it was", () => {
  const lighting = withSelect();
  choose(lighting.querySelector("select"), "night");
  assert.equal(root.dataset.lighting, "night");
  assert.equal(localStorage.getItem("lighting"), "night");
  assert.equal(root.dataset.theme, "light");
  assert.equal(lighting.value, "night");
});

test("day and dusk are the themes, and choosing one leaves bright or night", () => {
  const lighting = withSelect();
  const select = lighting.querySelector("select");
  choose(select, "bright");
  choose(select, "dark");
  assert.equal(root.dataset.lighting, undefined);
  assert.equal(localStorage.getItem("lighting"), null);
  assert.equal(root.dataset.theme, "dark");
  assert.equal(root.dataset.themeChoice, "dark");
  assert.equal(localStorage.getItem("theme"), "dark");
});

test("following the system forgets every choice", () => {
  const lighting = withSelect();
  const select = lighting.querySelector("select");
  choose(select, "dark");
  choose(select, "night");
  choose(select, "auto");
  assert.equal(localStorage.getItem("theme"), null);
  assert.equal(localStorage.getItem("lighting"), null);
  assert.equal(root.dataset.themeChoice, "auto");
  assert.equal(root.dataset.theme, "light");
});

test("a value it does not know changes nothing", () => {
  const lighting = withSelect();
  lighting.value = "dim";
  assert.equal(lighting.value, "auto");
  assert.equal(root.dataset.lighting, undefined);
});

test("radio buttons work as a select does", () => {
  const radios = ["auto", "night"]
    .map((value) => `<label><input type="radio" name="lighting" value="${value}"> ${value}</label>`)
    .join("");
  const lighting = mount(`<onm-lighting><fieldset>${radios}</fieldset></onm-lighting>`);
  const [auto, night] = lighting.querySelectorAll("input");
  assert.ok(auto.checked);

  night.checked = true;
  night.dispatchEvent(new Event("change", { bubbles: true }));
  assert.equal(root.dataset.lighting, "night");
});

test("a stored lighting is put back when the page loads", () => {
  localStorage.setItem("lighting", "night");
  const lighting = withSelect();
  assert.equal(root.dataset.lighting, "night");
  assert.equal(lighting.querySelector("select").value, "night");
});

test("pressing <onm-theme> leaves the lighting, and the control follows", async () => {
  mount(`
    <div>
      <onm-lighting><select aria-label="Lighting">${OPTIONS}</select></onm-lighting>
      <onm-theme><button type="button">Theme</button></onm-theme>
    </div>`);
  const select = document.querySelector("onm-lighting select");
  choose(select, "night");

  document.querySelector("onm-theme button").click();
  await settled();

  assert.equal(root.dataset.lighting, undefined);
  assert.equal(localStorage.getItem("lighting"), null);
  assert.equal(select.value, root.dataset.theme);
});

test("theme-init.js puts a stored lighting back before the first paint", () => {
  localStorage.setItem("lighting", "bright");
  new Function(readFileSync(new URL("theme-init.js", UI), "utf8"))();
  assert.equal(root.dataset.lighting, "bright");

  delete root.dataset.lighting;
  localStorage.setItem("lighting", "glow");
  new Function(readFileSync(new URL("theme-init.js", UI), "utf8"))();
  assert.equal(root.dataset.lighting, undefined);
});

test("a press of <onm-theme> from night lands on dark, and from bright on light", () => {
  mount('<onm-theme><button type="button">Theme</button></onm-theme>');
  const button = document.querySelector("onm-theme button");

  root.dataset.theme = "light";
  root.dataset.lighting = "night";
  button.click();
  assert.equal(root.dataset.theme, "dark");
  assert.equal(localStorage.getItem("theme"), "dark");

  // Whatever theme was under it: night is dark, so the nearer theme is dark.
  root.dataset.theme = "dark";
  root.dataset.lighting = "night";
  button.click();
  assert.equal(root.dataset.theme, "dark");

  root.dataset.theme = "light";
  root.dataset.lighting = "bright";
  button.click();
  assert.equal(root.dataset.theme, "light");
});

test("a project's own lighting key, other than bright or night, is left alone", () => {
  localStorage.setItem("lighting", "warm");
  mount('<onm-theme><button type="button">Theme</button></onm-theme>');
  document.querySelector("onm-theme button").click();
  assert.equal(localStorage.getItem("lighting"), "warm");

  const lighting = withSelect();
  choose(lighting.querySelector("select"), "dark");
  assert.equal(localStorage.getItem("lighting"), "warm");
});
