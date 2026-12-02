# A written standard and accessibility levels, 0.12.0 against 0.13.0

Run on 2026-12-02, after 0.13.0 added `craft.md`, the design standard; `accessibility.md`, the
levels; `compliance.md`; `levels/aaa.css`; and eight lint rules, and after the guide and the skill
began sending an agent to the first two and asking it to choose a level. The six briefs of the
0.12.0 run were run again, with one new brief, `permit`, whose readers are mostly older residents
who cannot put the form off: a page that should be built to AAA.

| Brief   | 0.12.0 findings | 0.13.0 findings | Level chosen | Made-up elements | Runs off the side | Page errors |
| ------- | --------------- | --------------- | ------------ | ---------------- | ----------------- | ----------- |
| contact | 0               | 0               | AAA          | 0                | no                | 0           |
| crew    | 0               | 0               | AA           | 0                | no                | 0           |
| fees    | 0               | 0               | AAA          | 0                | no                | 0           |
| permit  | new             | 0               | AAA          | 0                | no                | 0           |
| receipt | 0               | 0               | AA           | 0                | no                | 0           |
| regatta | 0               | 0               | AAA          | 0                | no                | 0           |
| search  | 0               | 0               | AAA          | 0                | no                | 0           |

Every agent chose a level, declared it in the page, linked `levels/aaa.css` when it chose AAA, and
told the owner which and why. The new lint rules found nothing to mend. The permit page went to
AAA, for the reason the brief gives: "most readers are older, some read with a magnifier, and
missing the deadline costs them their mooring." Four of the six old briefs went to AAA as well,
each because the harbor office is a public service, which `accessibility.md` names as a reason.
That is the rule working as written, and it may be broader than the owner wants; if so, narrow
"a public service" there.

One fault in the system was found and mended before release. At AAA, the first `levels/aaa.css`
set the small control and the field to the same 44 pixels, so the small button in an input group
sat on the field's border; the search agent saw it in its pictures, worked around it in its own
styles, and said so. The field now stays a half rem taller than the small control, as in Base, and
a test holds that room at both levels.

What this does not show: whether pages are better made, since the briefs were already clean and a
lint count cannot see craft. That is for a person, in the pictures in each run's `seen/`. Nor does
it show the AAA work that no stylesheet does, such as plain language and help beside each field;
the agents' own notes claim some of it, and none of it was checked.
