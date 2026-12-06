/*
 * <onm-lighting>: a choice of palette for the light the screen is read in.
 * From Oinam UI at https://oinam.dev/ui/, under the MIT license.
 *
 *   <onm-lighting>
 *     <label class="field">
 *       <span>Lighting</span>
 *       <select>
 *         <option value="auto">Follow the system</option>
 *         <option value="bright">Bright</option>
 *         <option value="light">Day</option>
 *         <option value="dark">Dusk</option>
 *         <option value="night">Night</option>
 *       </select>
 *     </label>
 *   </onm-lighting>
 *
 * Put a <select>, or a group of radio buttons, inside; this element makes it
 * work. The values are fixed and the words are the page's. Offer only the ones
 * that fit: a page with no bright sheet leaves out "bright".
 *
 *   auto     the system's light or dark, as it changes
 *   light    the light theme, which is Base
 *   dark     the dark theme
 *   bright   lighting/bright.css, for strong light
 *   night    lighting/night.css, for the dark
 *
 * Day and dusk are the two themes <onm-theme> already switches, so this
 * writes them where it does: data-theme on <html>, and the "theme" key in
 * localStorage. Bright and night are a second attribute, data-lighting, kept
 * under the "lighting" key; their sheets win over the theme while it is set.
 * theme-init.js reads both before the first paint. The browser can say
 * whether the system is dark, but not how much light falls on the screen, so
 * bright and night are only ever chosen, never guessed.
 */

const THEME = "theme";
const LIGHTING = "lighting";
const LIGHTINGS = ["bright", "night"];
const THEMES = ["light", "dark"];

/** Read, write, or forget a key, and carry on for this page only if storage is blocked. */
const storage = {
  get(key) {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  set(key, value) {
    try {
      if (value) localStorage.setItem(key, value);
      else localStorage.removeItem(key);
    } catch {
      // Storage is blocked: the choice lasts for this page only.
    }
  },
};

export class Lighting extends HTMLElement {
  #system = matchMedia("(prefers-color-scheme: dark)");

  // <onm-theme>, or any other script, may change the theme or the lighting. Watching the
  // attributes keeps the control showing what is on screen.
  #watcher = new MutationObserver(() => this.#show());

  connectedCallback() {
    const root = document.documentElement;

    this.addEventListener("change", this);
    this.#system.addEventListener("change", this);
    this.#watcher.observe(root, {
      attributeFilter: ["data-theme", "data-theme-choice", "data-lighting"],
    });

    // theme-init.js may have set these already; if not, work them out now.
    const lighting = storage.get(LIGHTING);
    if (LIGHTINGS.includes(lighting)) root.dataset.lighting ??= lighting;
    const theme = storage.get(THEME);
    root.dataset.theme ??= THEMES.includes(theme) ? theme : this.#systemTheme();
    root.dataset.themeChoice ??= THEMES.includes(theme) ? theme : "auto";
    this.#show();
  }

  disconnectedCallback() {
    this.removeEventListener("change", this);
    this.#system.removeEventListener("change", this);
    this.#watcher.disconnect();
  }

  /** What is chosen: "auto", "light", "dark", "bright", or "night". */
  get value() {
    const { lighting, themeChoice } = document.documentElement.dataset;
    if (LIGHTINGS.includes(lighting)) return lighting;
    return THEMES.includes(themeChoice) ? themeChoice : "auto";
  }

  /** Choose one, and remember it. Anything else is ignored. */
  set value(value) {
    const root = document.documentElement;

    if (LIGHTINGS.includes(value)) {
      root.dataset.lighting = value;
      storage.set(LIGHTING, value);
      return;
    }
    if (value !== "auto" && !THEMES.includes(value)) return;

    // A theme, or the system's: the lighting gives way to it.
    delete root.dataset.lighting;
    if (LIGHTINGS.includes(storage.get(LIGHTING))) storage.set(LIGHTING, null);
    storage.set(THEME, value === "auto" ? null : value);
    root.dataset.theme = value === "auto" ? this.#systemTheme() : value;
    root.dataset.themeChoice = value;
  }

  /** @param {Event} event */
  handleEvent(event) {
    if (event.type === "change" && event.target instanceof HTMLElement) {
      if (this.contains(event.target)) this.value = event.target.value;
    } else if (event.type === "change" && this.value === "auto") {
      document.documentElement.dataset.theme = this.#systemTheme();
    }
  }

  #systemTheme() {
    return this.#system.matches ? "dark" : "light";
  }

  /** Set the select, or check the radio button, that matches what is on screen. */
  #show() {
    const value = this.value;
    const select = this.querySelector("select");
    if (select && select.value !== value) select.value = value;
    for (const radio of this.querySelectorAll('input[type="radio"]'))
      radio.checked = radio.value === value;
  }
}

if (!customElements.get("onm-lighting")) customElements.define("onm-lighting", Lighting);
