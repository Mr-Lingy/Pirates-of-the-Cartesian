# Pirates of the Cartesian: build notes

Static site. No build step, no dependencies. Pages: index.html (hub), how-to.html, teacher.html, one HTML page per module.

## Conventions to keep for every module
1. **Theme**: battleships. Ships are points, beams are lines, radar/camera language. CRF is never mentioned on the site (kept neutral so tasks can be swapped).
2. **Screen = practice and feedback, paper = evidence.** The site never collects working.
3. **Set-out on paper: Given / Method / Working / Answer.** Lighter version (Given / Working / Answer, no Method) when the question gives the rule and the student only applies it: all of CRD and PAT missions 1-4 (`q.lite`). Method returns when the student must choose or find a rule. The shell's `gateText` can be a function of the question.
   - Given: information copied from the question or read from the grid, points labelled.
   - Method: the formula or rule in symbols.
   - Working: one step per line, numbers substituted, brackets round negatives.
   - Answer: simplified, boxed, written as e.g. m = ...
   Model solutions on screen and on the teacher page use the same four labels (see `solutionLines` in gradient-core.js).
4. **Module flow**: Briefing (explain, worked example in four-line format, sandbox, warm-up) -> Missions (8, seeded) -> Debrief (results + log code).
5. **Calculation emphasis**: every briefing should include a no-graph warm-up and say that counting squares is a check, not the working.
6. **Mission code** is assigned at random when the student begins (no typing, no re-roll button). Log code = `PREFIX-SEED-<18 scrambled chars>-CHECK`, scrambled with a seed-keyed cipher (`P.makeLog` / `P.parseLog` in common.js). It carries per mission: result of the original (0 unfinished, 1-3 hit on that shot, 4 out of shots), result of the new version after a miss, and a 'burn' flag (all three shots within 60 s); plus how many extra sets the student started on that device. The teacher page decodes it and flags patterns.
7. **Gate**: the student ticks "my working is set out on paper" before Fire is enabled.
8. Three shots; shots 1 and 2 give a misconception hint (never the answer). After three misses the answer is NOT shown: the student sees a worked example for a twin question (same type, different numbers, `P.variant(core, seed, i, 'T')`) clearly labelled as not theirs, then gets a new version (`'R'`) with three shots, full credit. A missed new version tells them to see the teacher. Variants are deterministic, so the teacher page rebuilds them.
9. Every page links to how-to.html in the top bar and footer.

## Modules so far
- GRD Laser alignment (manual 2.3): gradient from graph, from coordinates, zero and undefined.
- CRD Targeting coordinates (manual 2.1-2.2): read (typed) and plot (click on grid) missions, points on axes, three-point salvos.
- PAT Convoy patterns (manual 2.5-2.6): continue a table, substitute (incl. negative x), plot from equation, find y = mx + c from tables (x=0, x=1, steps of 2), real-life equation. Equation parser `parseEq` accepts y=3x+2, 3x-2, y=4+2x etc.
- INT Crossing the axes (manual 2.4): read y/x-intercept from graph (lite set-out), calculate y-int, x-int (whole and fraction), calculate and plot both, both typed, challenge ay = bx + d. Point answers parsed by `parsePoint` (fractions ok); an intercept must be written as a point, a bare number is invalid (no shot used). Transposing (2.7) is a separate, later module.
- TRN Decoding the signal (manual 2.7): solve ax+b=c, both sides, brackets, brackets+both sides (typed number); rearrange to y = mx + c (typed expression with fractions via `parseExpr`), and a mission that also names m and c. Sandbox is a balance (apply an operation to both sides, with working history). Misconception hints come from per-question `traps`.
- MID Meeting point (manual 2.8): midpoint from coordinates (whole, negative, half-values, on an axis), from a grid, plot the midpoint, find the missing endpoint, midpoint of two points on a beam. Answers parsed as points with decimals or fractions.
- DST Range finder (manual 2.9): distance along an axis, Pythagorean triples, negatives, from a grid, exact surd, 1 d.p., two distances from a target, two points on a beam. Answer modes int / surd / dp1 / either; `parseDist` accepts 2√5, 2*sqrt(5), 4.5. Includes the drag scaffold.

## Shared code
- `assets/shell.js`: briefing/missions/debrief flow, persistence, gate, three shots, log code. A module passes hooks: renderFigure, answerHTML, collect, evaluate, nudge, revealDetail, afterRender, canFire, extra.
- `assets/scaffold.js`: drag-the-numbers scaffold (`P.Scaffold`): drag values from the given coordinates into a template formula, then type each calculation line. Used by midpoints and distance; config supplies chips, slots, formula HTML, rows and stages.
- `assets/plot.js`: shared click-to-plot kit (`P.plot`) and typed-field helpers (`P.fieldsHTML`, `P.collectFields`, `P.focusFields`) used by coordinates and patterns.
- `assets/common.js`: seeded RNG, answer parsing, grid drawing (makeGrid), draggable ships, guides, reticles, log codes.
- Teacher decoder (teacher.html) reads module cores from a registry; each core exposes generate, describe, solution.
- Gotcha: never re-create an SVG element between mousedown and mouseup (a focus/hover redraw swallowed clicks). Keep cursors persistent.

## Adding a module
Copy the pattern: `assets/<name>-core.js` (generate(seed), isCorrect, diagnose, solutionLines, practice), `assets/<name>.js` (UI), `<name>.html`. Shared helpers live in assets/common.js. Use a 3-letter PREFIX for log codes. Add the module to the hub list in index.html and the teacher decoder.


## Printable resources
`grids.html`: A4 print sheets of the -7..7 grid (1/2/4 per page, axis numbers, name line, mission line). Print CSS hides all page chrome. The artifact viewer may block window.print, so the page tells students to use Ctrl/Cmd+P and has no print button.

## Scaffold working page (workbook look)
`#dd-list` sits in a `.workbook` block: lined paper, blue handwriting (Patrick Hand), date in red, margin notes in green. Scaffold config: `title` (heading), `n` on rows and `note` on stages (side notes), `need: [slots]` on filledRows (row appears when those boxes are filled), `pre`/`post` on stages (text around the typed value for the live "being written" line). Chip labels sit under each coordinate tile (`.dd-cell small`).

## Renumbering (APPLIED to the site 7 Dec 2026; use for the Word manual)
Reason: gradient and the y-intercept are skills used in the patterns module. 2.7 stays one whole module for now (may be split later if students struggle).

| New | Module | Old |
|---|---|---|
| 2.1 - 2.2 | Targeting coordinates (coordinates.html) | 2.1 - 2.2 |
| 2.3 | Laser alignment, gradient (gradient.html) | 2.5 |
| 2.4 | Crossing the axes, intercepts (intercepts.html) | 2.6 & 2.8 |
| 2.5 - 2.6 | Convoy patterns, y = mx + c (patterns.html) | 2.3 - 2.4 |
| 2.7 | Decoding the signal, transposing (transposing.html) | 2.7 (unchanged) |
| 2.8 | Meeting point, midpoints (midpoints.html) | 2.9 |
| 2.9 | Range finder, distance (distance.html) | 2.10 |

To apply: hero eyebrows ("Manual section ..."), hub order and `.sec` labels (index.html), any "like the last module" wording (e.g. patterns says "You met this in the last module", intercepts says "the last module"), how-to examples, NOTES module list, and the teacher page module names. Log-code prefixes do not change.
