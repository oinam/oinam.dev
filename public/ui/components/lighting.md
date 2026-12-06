# Lighting

A choice of palette for the light a screen is read in: bright, day, dusk, or night.

- Use: `<onm-lighting>`
- Files: `lighting.js`, `theme-init.js`, and the sheets `lighting/bright.css` and
  `lighting/night.css`. It needs its script; without it, the control shows and does nothing, and the
  page stays in its theme.
- Part of Oinam UI. The rules for using it are in `../guide.md`.

Light and dark answer what the reader prefers. Lighting answers where the screen is: in sunlight,
where glare washes out the middle of the scale, or in the dark, where a near-white page dazzles and
spoils the eye's adjustment to the dark. A web app that is used in one place all day, such as a
console on a bridge, a dashboard in a control room, a kiosk, or a tablet in a truck, should offer
it. A page that is read and left does not need it.

| Choice | What it is                | Value    | Sheet                 |
| ------ | ------------------------- | -------- | --------------------- |
| Bright | For strong light          | `bright` | `lighting/bright.css` |
| Day    | The light theme, Base     | `light`  | none                  |
| Dusk   | The dark theme            | `dark`   | none                  |
| Night  | For the dark              | `night`  | `lighting/night.css`  |
|        | Follow the system's theme | `auto`   | none                  |

## Linking

Link the sheets a page offers after `ui.css` and any variation, and before `levels/aaa.css`. Each
does nothing until `<html>` asks for it with `data-lighting`, so linking both costs only the bytes.

```html
<link rel="stylesheet" href="/ui/ui.css" />
<link rel="stylesheet" href="/ui/lighting/bright.css" />
<link rel="stylesheet" href="/ui/lighting/night.css" />
<script src="/ui/theme-init.js"></script>
<script type="module" src="/ui/ui.js"></script>
```

The choice is kept for the whole site, not the page, so link the sheets on every page that loads `theme-init.js`. A page without them keeps `data-lighting` and shows its theme until the reader comes back to one that has them.

A page that is always used in the dark, such as a screen fixed in a dark room, sets it in the
markup and needs no control: `<html lang="en" data-lighting="night">`.

## The control

`<onm-lighting>` goes around a `<select>`, or a group of radio buttons, and makes it work. The
values are fixed and the words are the page's. Offer only the choices the page has sheets for.

```html
<onm-lighting>
  <onm-field>
    <label for="lighting">Lighting</label>
    <select class="onm-input" id="lighting">
      <option value="auto">Follow the system</option>
      <option value="bright">Bright, for strong light</option>
      <option value="light">Day</option>
      <option value="dark">Dusk</option>
      <option value="night">Night, for the dark</option>
    </select>
  </onm-field>
</onm-lighting>
```

Radio buttons, in a fieldset with a legend, keep every choice in view, for a settings page:

```html
<onm-lighting>
  <fieldset>
    <legend>Lighting</legend>
    <label><input type="radio" name="lighting" value="auto" /> Follow the system</label>
    <label><input type="radio" name="lighting" value="bright" /> Bright</label>
    <label><input type="radio" name="lighting" value="light" /> Day</label>
    <label><input type="radio" name="lighting" value="dark" /> Dusk</label>
    <label><input type="radio" name="lighting" value="night" /> Night</label>
  </fieldset>
</onm-lighting>
```

The control always shows what is on screen, also when `<onm-theme>` or another script changes it.
In script, `element.value` reads the choice and sets it.

## Where it is kept

Day and dusk are the two themes `<onm-theme>` switches, and are kept where it keeps them:
`data-theme` and `data-theme-choice` on `<html>`, and the `theme` key in `localStorage`. Bright and
night are `data-lighting` on `<html>`, kept under the `lighting` key. `theme-init.js` puts both
back before the first paint, so a stored choice never flashes the wrong palette.

While `data-lighting` is set its sheet wins over the theme, so choosing day, dusk, or the system's
theme clears it. A press of `<onm-theme>` clears it too, and goes to the nearer theme: light from bright, dark from night. The two controls can sit on one page.

## What the sheets do

- **Bright** makes the ground white and the ink black, and darkens the rules and the edges of
  cards, badges, and alerts, so glare does not take them. It is always light. It keeps the tones,
  hues, and accent of Base or the variation, which already read on white.
- **Night** makes the ground black and the ink a warm gray, at 11.9 to 1, with nothing on the page
  brighter than the ink. The tones, hues, and accent are dimmed to match, and shadows are gone. It
  is always dark. Every color is its own, so it looks the same whatever variation is under it;
  fonts, corners, and space are left alone.

Both keep text at 7 to 1, which is AAA, whatever level the page declares; `levels/aaa.css` still
raises the controls to 44 pixels. A page cannot dim the screen itself, so night says so where the
control is, if the screen's brightness matters: "Turn the screen down, too."

## Not guessed

The browser says whether the system is dark, but not how much light falls on the screen, so bright
and night are only ever chosen, never switched on by the time of day or a sensor. A web app that
knows better, such as one told by its ship that the bridge has gone to night, sets the value from
script.
