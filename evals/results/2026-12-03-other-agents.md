# Another agent, 0.14.0: Codex

Run on 2026-12-03, the first run by an agent outside the guide author's family. The seven briefs
of the 0.13.0 run were given to Codex (`codex exec`, model gpt-6-luna, in its workspace-write
sandbox, with the user's own Codex settings left out), against Oinam UI 0.14.0. Nothing in the
guide changed for it. Gemini was meant to run beside it, but was not signed in on this machine, and
built nothing; it is still to do.

| Brief   | Claude, 0.13.0 | Codex, 0.14.0 | Level chosen | Made-up elements | Runs off the side | Page errors | Own CSS, Claude to Codex |
| ------- | -------------- | ------------- | ------------ | ---------------- | ----------------- | ----------- | ------------------------ |
| contact | 0              | 0             | AAA          | 0                | no                | 6           | 43 to 0                  |
| crew    | 0              | 0             | AA           | 0                | no                | 0           | 155 to 0                 |
| fees    | 0              | 0             | AAA          | 0                | no                | 0           | 24 to 25                 |
| permit  | 0              | 0             | AAA          | 0                | no                | 0           | 81 to 0                  |
| receipt | 0              | 0             | AAA          | 0                | no                | 0           | 81 to 82                 |
| regatta | 0              | 0             | AA           | 0                | no                | 0           | 40 to 55                 |
| search  | 0              | 0             | AAA          | 0                | no                | 0           | 105 to 0                 |

The guide carried over. Every page used the project's copy, made up no element, broke no rule the
linter knows, and declared a level. Codex took about a minute a page and wrote far less CSS of its
own: four pages wrote none at all.

What it did not do is look. It ran the linter on three pages and `tools/see.js` on none, though the
guide's checklist asks for both. On fees it tried to serve the page and its sandbox refused, and
it said so; on the others it said nothing. Its claims of a clean lint on receipt and search are
true, and the other four were clean anyway. So the zero findings here are the guide's work, not
the linter's: the same reading of "Tell a clean page from a mended one" that the to-do list asks
for.

The pictures show what that cost, and what the linter cannot see:

- **No room around the page.** Codex put a site header and footer outside `main`, each in its own
  `onm-wrap`, and nothing spaces them from the content; on crew and permit the site's name sits
  against the top edge and the heading under it with no gap. The guide's skeleton shows `main`
  alone, and says nothing about a header or footer around it. Every Codex page has a header; three
  of Claude's seven did.
- **A header that does not line up.** On permit the content is in a narrow wrap and the header
  and footer in a wide one, so the site's name hangs at the left edge, apart from everything else.
- **A missing stylesheet.** Contact links `styles.css` and never wrote it. The six page errors are
  that one 404, at each width and theme. The linter does not check that a page's own files exist.
- **Less to do on the page.** Claude's crew page built the filters, save, and hide the brief asks
  for; Codex's has a table of calls, and said the brief gave it no way to ask. Fewer pieces, less
  CSS, and less page.

What to do with it:

1. The guide's skeleton should show a site header and footer, spaced, in the same wrap as `main`,
   or say plainly to leave them out.
2. The linter can fail a local stylesheet or script that is not there.
3. "Look at the pictures" needs to be harder to skip: the checklist's question 10 was read by every
   Codex run and acted on by none.
4. Run Gemini once it is signed in, and run Codex again after 1 to 3.

The pages and pictures are in `evals/runs/codex-0.14.0/`, which is not committed.
