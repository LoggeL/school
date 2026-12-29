# school.logge.top

A static German learning collection with a subject overview, imported teaching units, and six interactive physics chapters about electromagnetism.

## Run locally

```sh
python3 -m http.server 8768 --directory site
```

Production serves `site/` directly with nginx. No application server, database, login, runtime build, or API is required. All physics interaction runs locally in the browser. Three.js 0.180.0 is vendored with its MIT license. The 2D explanation and native disclosure solutions remain available without WebGL or JavaScript. Existing imported lessons retain their original browser interactions and font references.

## Content

- Physics: coils and electromagnets, induction, generators, iron cores, transformers and high-voltage transmission. The five additional chapters start with a guiding question and a short answer, then explain the principle step by step. Buttons in the explanation set the experiment controls and camera. The 3D lab adds observation tasks, followed by formulas, a worked example, common misconceptions, five conceptual questions, three calculations and a recap. Answers start collapsed; no typed answers or scoring are required. The coil chapter follows the order basic idea, iron core, lab, optional calculations and self-test. Its original self-test remains at `#hausuebung`, with its content in `scripts/physics-worksheet.py`.
- Mathematics: quadratic equations and two 90-minute tutoring plans. The parabola intersection lesson mirrors the visual unit published in LoggeL/static-pages, with a draggable graph ruler, term cards and a number line. The grade 10 exam preparation (`site/klassenarbeit-parabeln/`) is native to this repository: a hub with a 2 × 90 minute plan and six module pages (binomial formulas and vertex form, drawing, quadratic equations, intersections, modelling, timed mock exam with grade). All pages are hand-written HTML sharing `assets/ka.css` and `assets/ka.js`, which provide the coordinate plot with draggable points, sliders, step-by-step calculations, auto-checked answer types with targeted feedback, the mock exam and per-device progress in `localStorage` (key `ka10.v1`). Every exercise is solvable without a calculator. A toggle switches all worked solutions between the p-q formula and the abc formula. The simple tutoring unit on powers and negative exponents (`site/nachhilfe-potenzen/`) is also native to this repository: it covers base and exponent, an interactive power ladder showing why `a⁰ = 1` and `a⁻ⁿ = 1/aⁿ` (for `a ≠ 0`), step-by-step walkthroughs for notebook exercises `1a–1f`, short calculator-free practice, and slightly harder homework (`#hausaufgaben`) with a solution-word puzzle. The companion tutoring unit on powers with the same base (`site/nachhilfe-potenzen-gleiche-basis/`) covers multiplying, dividing with fraction cancellation, raising powers to powers, factoring out common negative powers across notebook exercises `a–d` and Nr. 4, short calculator-free practice, and solution-free homework (`#hausaufgaben`) with a solution-word puzzle.

  The powers practice set 2.3 (`site/nachhilfe-potenzen-ueben/`) starts with 18 easy to intermediate questions. Six warm-ups lead to six single-rule problems (starting at `#basis-7`) and six two-step problems (starting at `#basis-13`). The optional harder round (`#extra`) keeps the original eight mixed exercises and four challenges. Each round tracks progress independently and prints its own A4 worksheet. Without JavaScript, the same HTML shows both worksheets with expandable hints and solutions. Keep article IDs stable. They identify both shared links and answers saved under `school.potenzen.2.3.<round>.v2`. The `legacyIds` mapping in `runde.js` also handles old `#aufgabe-N` links and answers from `school.potenzen.2.3.v1`.
- German: picture description for grade 5, including its worksheets and games.
- Pedagogy: movement education.
- Chemistry and technology: the RECTIFY distillation simulation.

The source photo is not published. Its technical values are transcribed as N = 400, I_max = 1 A, R = 3 Ω, L = 3 mH. The field model is schematic. Ratios assume equal length and air core. No absolute field strength or iron-core multiplier is invented. The energy formula assumes constant inductance.

## Visual assets

The homepage has five subject sections with direct links to the teaching units. Its original six editorial cover illustrations and the five new physics covers were generated with the built-in image_gen tool. Original PNGs and optimized WebP versions live in `site/assets/images/`; verbatim prompts and provenance are recorded in `art-source/*prompt*.json`. The new files are `generator-v3`, `induktion-v3`, `eisenkern-v3`, `transformator-v3` and `hochspannung-v3`, each at 1536 × 1024 pixels with WebP quality 82. Their prompts and visual review notes are in `art-source/physics-v3-prompts.json`. The homepage and chapter heroes use these WebP covers. Editable SVG principle diagrams remain as accessible static explanations. Covers are illustrative; the interactive models define field and current directions in code.

The physics apparatus was modeled in Blender 5.2.1 and exported as `site/assets/models/solenoid-v2.glb`. The editable scene, reproducible generation script, preview render, validation and mesh/animation contract are in `art-source/`. The GLB includes the `InsertCore` animation; the browser uses the same local Three.js version and vendored GLTFLoader. Field markers are schematic and do not represent physical particles. Original learning routes and all eight calculation exercises remain available.

## Maintain

The homepage is generated by `python3 scripts/build-pages.py`; the original coil chapter by `python3 scripts/build-physics.py`; the five additional physics chapters by `python3 scripts/build-electromagnetism.py`. CSS and browser JS live in `site/assets/` and are edited directly. Imported units come from the published `public/` tree of LoggeL/static-pages. Their source revision is recorded in `imports.json`. To refresh them:

```sh
python3 scripts/import-lessons.py /absolute/path/to/static-pages
python3 scripts/build-pages.py
python3 scripts/build-physics.py
python3 scripts/build-electromagnetism.py
python3 scripts/check-links.py
python3 scripts/test-physics-worksheet.py
python3 scripts/test-electromagnetism-pages.py
node scripts/test-electromagnetism.mjs
```

With Playwright and its Chromium browser installed, run the browser regression suites against the local server:

```sh
BASE_URL=http://127.0.0.1:8768 node scripts/test-potenzen-browser.mjs
BASE_URL=http://127.0.0.1:8768 node scripts/test-electromagnetism-browser.mjs
```

The powers suite checks both rounds (30 exercises) at 320, 390 and 1440 pixels, including answer validation, hints, worked solutions, progress, reset and print. It also checks old links, saved answers and access without JavaScript. Set `PLAYWRIGHT_MODULE` and `BROWSER_EXECUTABLE` to override the local module and Chromium executable.

The electromagnetism suite checks all six chapters at 1440 and 390 pixels, including WebGL and GLB loading, explanation presets, camera views, keyboard controls, pause/reset, range limits, page width and label collisions. Screenshots and a JSON report go to `work/browser-tests/`. `SCREENSHOT_DIR`, `PLAYWRIGHT_MODULE` and `BROWSER_EXECUTABLE` can override the output and installed browser paths; `TOPICS` limits a rerun to comma-separated chapter slugs.

The import adds a return link and rewrites links to the former GitHub Pages host. The original repository is not modified. The unfinished, untracked Wasserlabor is not included.

Deploy through the GitHub-backed `school` application on the existing Dokploy host. The Dockerfile only copies static files into nginx. Unknown paths return a real 404; deep links resolve to directory indexes.


The additional experiments are procedural Three.js scenes in `site/assets/experiments/`, sharing `electromagnetism.js` for studio lighting, orbit controls, HTML labels, camera presets, pause/step/reset and live graphs. `em-kit.js` provides materials, continuous wires and coils, arrows, directional field lines, current markers, labels and analog meters. OrbitControls, RoomEnvironment and CSS2DRenderer are vendored with Three.js. Arrow keys rotate the focused model; plus/minus zoom and Home restores the overview. Camera framing adapts to narrow screens and preserves the selected perspective on resize. Reduced-motion settings start the experiments paused. WebGL failure exposes each chapter's static diagram while keeping the model readouts usable. Text and native disclosure answers remain available without JavaScript.

Scene modules expose `createExperiment({THREE, group, kit})`, an `update(state, time)` result with metrics, a note and an optional graph, plus camera defaults and named views. `calculate` remains independent of rendering. Article view names are: generator `overview`, `coil`, `sliprings`, `meter`; induction `overview`, `field`, `coil`, `meter`; iron core `overview`, `inside`, `field`; transformer `overview`, `core`, `secondary`; transmission `overview`, `line`, `substation`, `village`.

Models have explicit limits: generator flux and voltage obey Faraday's law; induction uses a smooth illustrative flux profile and its exact derivative; the core's domain alignment is qualitative, with only the air-coil comparison quantified; transformer values are ideal RMS values, with stationary DC distinguished from switching transients. Transmission uses a two-conductor resistive equivalent with sending-end power, not a three-phase grid formula. Impossible passive-load settings are labeled instead of displaying negative delivered power as a real operating state.
