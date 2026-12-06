/*
 * A danger alert turns ink and cloud over, so anything inside it drawn in ink,
 * as a button and the focus ring are, would vanish into the fill. These hold
 * alert.css to turning them over with it, by reading the rules it writes.
 */

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const css = readFileSync(new URL("../public/ui/alert.css", import.meta.url), "utf8").replace(
  /\/\*[\s\S]*?\*\//g,
  "",
);

/** The declarations of the rule whose selector is exactly `selector`. */
const rule = (selector) => {
  const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const found = css.match(new RegExp(`(?:^|\\n)${escaped}\\s*\\{([^}]*)\\}`));
  assert.ok(found, `no rule for ${selector}`);
  return found[1];
};

test("a danger alert names its own ground and text, with a tone and without", () => {
  assert.match(rule('onm-alert[variant="danger"]'), /--alert-ground: var\(--color-9\);/);
  assert.match(rule('onm-alert[variant="danger"]'), /--alert-text: var\(--color-1\);/);
  assert.match(rule('onm-alert[tone][variant="danger"]'), /--alert-ground: var\(--tone-text\);/);
  assert.match(rule('onm-alert[tone][variant="danger"]'), /--alert-text: var\(--tone-fill\);/);
});

test("inside a danger alert, a solid button is drawn in the alert's text, and its label in the ground", () => {
  const solid = rule('onm-alert[variant="danger"] .onm-button');
  assert.match(solid, /background: var\(--alert-text\);/);
  assert.match(solid, /color: var\(--alert-ground\);/);
});

test("inside a danger alert, outline and ghost buttons take the alert's text", () => {
  const quiet = rule(
    'onm-alert[variant="danger"] .onm-button:is([data-variant="outline"], [data-variant="ghost"])',
  );
  assert.match(quiet, /color: var\(--alert-text\);/);
});

test("inside a danger alert, the focus ring is the alert's text, not ink on ink", () => {
  assert.match(
    rule('onm-alert[variant="danger"] :focus-visible'),
    /outline-color: var\(--alert-text\);/,
  );
});
