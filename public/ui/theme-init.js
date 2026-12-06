/*
 * From Oinam UI at https://oinam.dev/ui/, under the MIT license.
 *
 * Sets the theme, and the lighting if one was chosen, before first paint, so
 * a stored choice never flashes the wrong one. Load it in the <head> as a plain script, not a module:
 *
 *   <script src="/ui/theme-init.js"></script>
 *
 * It is the only script that blocks rendering, which is why it is this small
 * and kept apart from theme.js.
 */
(function () {
  let stored = null;
  let lighting = null;
  try {
    stored = localStorage.getItem("theme");
    lighting = localStorage.getItem("lighting");
  } catch {
    // Storage is blocked: fall through to the system setting.
  }

  // Anything stored but "light" or "dark", such as "auto", means the system's.
  const chosen = stored === "light" || stored === "dark" ? stored : null;
  const dark = chosen ? chosen === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.dataset.theme = dark ? "dark" : "light";
  document.documentElement.dataset.themeChoice = chosen ?? "auto";

  // Bright and night, from <onm-lighting>. Their sheets do the rest.
  if (lighting === "bright" || lighting === "night")
    document.documentElement.dataset.lighting = lighting;
})();
