/*
 * The label palettes at /colors/pantone/, written with the other color pages by
 * `mise run colors`.
 *
 * A color on /colors/ dresses a whole page. A palette here dresses only its
 * labels: six colors, each a text and a fill, given to the six hue tokens that
 * <onm-badge hue="1"> to <onm-badge hue="6"> already read. So a palette is a
 * variation like any other, token values and nothing else.
 *
 * The list, public/colors/pantone.json, is kept by hand, and holds only where
 * each color starts: a Pantone Color of the Year, as a hex that comes near it.
 * Few of those can be read as published, so this works out two strengths of
 * each, and holds the text to 7 to 1 on its fill in both:
 *
 *   tint  a pale fill by day and a deep one by night, under text of the same hue
 *   full  the color itself as the fill, moved only as far as its text needs
 *
 * The stylesheets sit beside the page's folder, not in it, because the rewrite
 * in public/_redirects would catch a file inside.
 */

import { readFileSync } from "node:fs";

import { contrast, hex, parse, toOklab, toOklch } from "./color.js";

/** What text must reach on its fill: WCAG AAA, as Base's own hues do. */
export const LABEL = 7;

const THEMES = ["light", "dark"];
const STRENGTHS = ["tint", "full"];
const WHITE = [1, 1, 1];

/* Ordinary words to set the labels in, one for each number. */
const WORDS = ["Design", "Travel", "Health", "Garden", "Money", "Reading"];

const clamp = (value, least, most) => Math.min(Math.max(value, least), most);

/** Lightness, chroma, and hue, in numbers. */
function lch(color) {
  const [L, a, b] = toOklab(color);
  return [L, Math.hypot(a, b), ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360];
}

/** A color as it will be written, read back, so what is measured is what is shown. */
const settled = (color) => parse(toOklch(parse(hex(color))));

/** The first lightness, from one end to the other, at which a text of this hue reads on the fill. */
function textOn(fill, { from, to, chroma, hue, shown }) {
  const step = Math.sign(to - from) * 0.005;
  for (let L = from; step > 0 ? L <= to : L >= to; L += step) {
    const text = settled(shown(L, chroma, hue));
    if (contrast(text, fill) >= LABEL) return text;
  }
  throw new Error(`no text reads on ${hex(fill)}`);
}

/** A quiet label: the hue in a pale fill by day and a deep one by night, its text in the same hue. */
function tint(source, shown) {
  const [, C, hue] = lch(source);
  const chroma = clamp(C, 0.05, 0.15);
  const day = settled(shown(0.91, clamp(C * 0.6, 0.025, 0.08), hue));
  const night = settled(shown(0.3, clamp(C * 0.5, 0.02, 0.07), hue));
  return {
    light: { text: textOn(day, { from: 0.6, to: 0.1, chroma, hue, shown }), fill: day },
    dark: { text: textOn(night, { from: 0.6, to: 0.98, chroma, hue, shown }), fill: night },
  };
}

/**
 * The color itself as the fill, the same by day and by night. Its text is white, or a near-black
 * of the same hue. A middling color reads under neither, so its lightness moves, up or down,
 * whichever is the shorter way, until it does.
 */
function full(source, shown) {
  const [L, C, hue] = lch(source);
  const deep = settled(shown(0.18, 0.03, hue));
  for (let moved = 0; moved < 0.5; moved += 0.005) {
    for (const way of moved === 0 ? [0] : [-moved, moved]) {
      const fill = way === 0 ? settled(source) : settled(shown(L + way, C, hue));
      const text = [WHITE, deep].find((label) => contrast(label, fill) >= LABEL);
      if (text) return { light: { text, fill }, dark: { text, fill }, moved: way };
    }
  }
  throw new Error(`no label reads near ${hex(source)}`);
}

const list = () =>
  JSON.parse(readFileSync(new URL("../public/colors/pantone.json", import.meta.url), "utf8"));

/** Every palette, with both strengths of each color worked out. */
export const palettes = (shown) =>
  list().palettes.map((palette) => ({
    ...palette,
    colors: palette.colors.map((color) => {
      const source = parse(color.hex);
      return { ...color, tint: tint(source, shown), full: full(source, shown) };
    }),
  }));

/** A pair for both themes: one value where they are the same, light-dark() where they are not. */
function value(one, part) {
  const [light, dark] = THEMES.map((theme) => toOklch(one[theme][part]));
  return light === dark ? light : `light-dark(${light}, ${dark})`;
}

const tokens = (palette, strength) =>
  palette.colors
    .flatMap((color, at) => [
      `  --color-hue-${at + 1}: ${value(color[strength], "text")};`,
      `  --color-hue-${at + 1}-fill: ${value(color[strength], "fill")};`,
    ])
    .join("\n");

const file = (palette, strength) =>
  `pantone-${palette.id}${strength === "full" ? "-full" : ""}.css`;

/** The stylesheet to take away: the six hues, nothing else. */
function takeAway(palette, strength) {
  const names = palette.colors
    .map((color, at) => ` *   ${at + 1}  ${color.name}, ${color.code}`)
    .join("\n");
  return `/*
 * ${palette.title}, label palette ${palette.id} of Oinam UI, ${strength === "full" ? "at full strength" : "as a tint"}
 * https://oinam.dev/colors/pantone/#palette-${palette.id}
 *
 * Six colors for <onm-badge hue="1"> to <onm-badge hue="6">, worked out from
 * Pantone Colors of the Year and adjusted so that each text reads at 7 to 1 on
 * its own fill. They are not Pantone's values, and Pantone has no part in them.
 *
${names}
 *
 * Link it after the components. Set a text only on its own fill.
 */

:root {
${tokens(palette, strength)}
}
`;
}

/** Every palette scoped to its samples on the page, and a ground for each chip. */
function scoped(all) {
  const samples = all.flatMap((palette) =>
    STRENGTHS.map(
      (strength) =>
        `[data-palette="${palette.id}"][data-strength="${strength}"] {\n${tokens(palette, strength)}\n}`,
    ),
  );
  const chips = [1, 2, 3, 4, 5, 6].flatMap((hue) => [
    `.color-chip[data-chip="hue-${hue}"] {\n  background: var(--color-hue-${hue});\n}`,
    `.color-chip[data-chip="hue-${hue}-fill"] {\n  background: var(--color-hue-${hue}-fill);\n}`,
  ]);
  const starts = all.flatMap((palette) =>
    palette.colors.map(
      (color, at) =>
        `.color-chip[data-chip="start-${palette.id}-${at + 1}"] {\n  background: ${toOklch(parse(color.hex))};\n}`,
    ),
  );
  return `/*
 * The label palettes, each scoped to its samples on /colors/pantone/. Written
 * by scripts/pantone.js from pantone.json; do not edit it.
 */

${[...samples, ...chips, ...starts].join("\n\n")}
`;
}

function page(all, source, { chrome, escape, head }) {
  const { top, bottom } = chrome();
  const description =
    "Palettes of six colors for labels and tags, worked out from Pantone Colors of the Year, each readable at 7 to 1 in light and dark.";

  const chip = (name, key, color) =>
    `<span class="color-chip" data-chip="${key}" data-oklch="${toOklch(color)}" data-hex="${hex(color)}" role="img" aria-label="${escape(name)}, ${toOklch(color)}"></span>`;

  /** A strip of real badges, in one theme. */
  const strip = (palette, strength, theme) =>
    `<div class="color-strip label-strip" data-palette="${palette.id}" data-strength="${strength}" data-scheme="${theme}" role="group" aria-label="${palette.title}, ${strength}, ${theme}">
${WORDS.map((word, at) => `<onm-badge hue="${at + 1}">${word}</onm-badge>`).join("\n")}
</div>`;

  /** A text and its fill, as two chips to copy, and the contrast between them. */
  const pair = (palette, strength, theme, color, at) => {
    const { text, fill } = color[strength][theme];
    const name = `${color.name}, ${strength}, ${theme}`;
    return `<td><span class="label-pair" data-palette="${palette.id}" data-strength="${strength}" data-scheme="${theme}">${chip(`${name}, fill`, `hue-${at + 1}-fill`, fill)}${chip(`${name}, text`, `hue-${at + 1}`, text)}</span>${contrast(text, fill).toFixed(1)}</td>`;
  };

  const sections = all
    .map((palette) => {
      const rows = palette.colors
        .map(
          (color, at) => `<tr>
  <th scope="row">${at + 1}</th>
  <td>${chip(`${color.name}, where it starts`, `start-${palette.id}-${at + 1}`, parse(color.hex))}${escape(color.name)}, <code>${color.code}</code>, ${color.year}</td>
  ${pair(palette, "tint", "light", color, at)}
  ${pair(palette, "tint", "dark", color, at)}
  ${pair(palette, "full", "light", color, at)}
  <td>${color.full.moved === 0 ? "As it is" : color.full.moved < 0 ? "Deepened" : "Lightened"}</td>
</tr>`,
        )
        .join("\n");
      return `<section aria-labelledby="palette-${palette.id}">
  <onm-stack gap="4">
    <h2 id="palette-${palette.id}">${palette.id}. ${escape(palette.title)}</h2>
    <p>${escape(palette.description)}</p>
    <div class="label-samples">
${STRENGTHS.map(
  (strength) => `<div>
  <h3>${strength === "full" ? "Full" : "Tint"}</h3>
  ${THEMES.map((theme) => strip(palette, strength, theme)).join("\n")}
  <p class="label-take">Take it: <a href="/colors/${file(palette, strength)}">${file(palette, strength)}</a></p>
</div>`,
).join("\n")}
    </div>
    <onm-table>
      <table aria-label="${escape(palette.title)}: each fill, the text on it, and the contrast between them">
        <thead>
          <tr>
            <th scope="col">Hue</th>
            <th scope="col">Starts from</th>
            <th scope="col">Tint, light</th>
            <th scope="col">Tint, dark</th>
            <th scope="col">Full</th>
            <th scope="col">At full strength</th>
          </tr>
        </thead>
        <tbody>
${rows}
        </tbody>
      </table>
    </onm-table>
  </onm-stack>
</section>`;
    })
    .join("\n");

  return `${head({ title: "Label palettes after Pantone", description, url: "https://oinam.dev/colors/pantone/", styles: ["/colors/colors.css", "/colors/pantone.css"] })}${top}    <main id="main">
      <onm-wrap>
        <onm-stack class="page" gap="4" align="start">
          <p class="onm-eyebrow"><a href="/colors/">Colors</a></p>
          <h1>Label palettes after Pantone</h1>
          <p class="onm-lede">
            Six colors at a time for labels and tags, worked out from Pantone Colors of the Year. The
            page around them keeps its own color.
          </p>
          <p>
            Each palette comes in two strengths. The tint is quiet, for a list full of labels. Full is
            the color itself, for a few that should be seen first. Every text reads at 7 to 1 or better
            on its own fill, in light and in dark; a test holds it there. Where a color as published
            could not carry text that well, its lightness was moved until it could, and its hue kept.
          </p>
          <p>
            In the tables, each pair of chips is a fill and the text on it, with the contrast between
            them. Press a chip to copy its color in OKLCH, or hold Shift as you press to copy its hex.
          </p>
        </onm-stack>
        <onm-stack class="color-page" gap="12">
${sections}
<section aria-labelledby="use">
  <onm-stack gap="4">
    <h2 id="use">Use one</h2>
    <p>
      Take a copy of one stylesheet, keep it with the site's own styles, and link it after the
      components, and after a page color if there is one:
    </p>
    <pre><code>&lt;link rel="stylesheet" href="/ui/ui.css" /&gt;
&lt;link rel="stylesheet" href="/styles/pantone-1.css" /&gt;</code></pre>
    <p>
      It changes the six hues and nothing else, so a badge is written as before. Give each kind of
      thing its own number and keep to it. The word still says what the label is; the color only
      helps the eye.
    </p>
    <pre><code>&lt;onm-badge hue="1"&gt;Design&lt;/onm-badge&gt;
&lt;onm-badge hue="2"&gt;Travel&lt;/onm-badge&gt;</code></pre>
  </onm-stack>
</section>
<section aria-labelledby="from">
  <onm-stack gap="4">
    <h2 id="from">Where they come from</h2>
    <p>
      Pantone's colors are standards on cloth and paper, and a screen only comes near them. The
      starting values are approximations from
      <a href="${source}">pantonecolors.net</a>, and the palettes here are adjusted from those, so
      none is a Pantone color, and none should be used to match one. Names and codes say only where
      each began. PANTONE is a trademark of Pantone LLC, which has no part in this page and has not
      endorsed it. The same list is in <a href="/colors/pantone.json">pantone.json</a>, as data.
    </p>
  </onm-stack>
</section>
        </onm-stack>
      </onm-wrap>
    </main>
${bottom}`;
}

/** Every file this writes, by path. `kit` is what the color pages share, from colors.js. */
export function pantoneFiles(kit) {
  const all = palettes(kit.shown);
  const files = {
    "public/colors/pantone/index.html": page(all, list().source, kit),
    "public/colors/pantone.css": scoped(all),
  };
  for (const palette of all) {
    for (const strength of STRENGTHS) {
      files[`public/colors/${file(palette, strength)}`] = takeAway(palette, strength);
    }
  }
  return files;
}
