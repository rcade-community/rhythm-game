# DJ — Next steps

Working list, brainstormed 2026-07-10. Roughly ordered later; capture first.
New batches added 2026-08-31 (refactoring / utility features / songs).

## Todos

### Refactoring (added 2026-08-31)

- [ ] Delete the mothballed prototypes (they live forever in git; no need to
      clutter the current code). Fallout simplifications: drop the home
      screen's prototype-vault entry + Menu class, slim the platform layer
      (GameContext's shared-song `beatNow` and shared AudioManager exist only
      for the prototypes; DJ ignores them), and move the shared song asset to
      mountain-king's own folder.
- [ ] Split `dj/index.ts` (~1,500 lines): screens/ (song select, chart select,
      playing, results, recording), note rendering, and a small shared-state
      module.
- [ ] Extract a named UI palette module (TEXT_DIM, FRAME, PANEL, …) — the
      cabinet contrast pass left ~40 hard-coded RGB tuples across four files;
      the next cabinet-tuning round should be a one-file change.
- [ ] Promote the verification tooling into the repo: reusable headless
      Playwright driver (drives the input-plugin singletons) + the glare-sim
      script that predicts cabinet readability, under tools/ with npm scripts.
      They currently die with each agent container.
- [ ] CI: GitHub Action running `npm run check` on every PR (also the gate for
      future community song PRs).
- [ ] Docs refresh: `docs/specs/dj.md` predates acceleration/multi-song
      (mark historical or rewrite); archive the completed items in this file
      into a done-list so the active list stays scannable.
- [ ] Dead-code sweep: duplicated W/H constants, unused helpers, etc.
- [ ] Rename the game (current working name "rcade-dj" is fine for now; pick a
      real name later — repo rename is a human GitHub-settings action).

### Utility features (added 2026-08-31)

- [ ] Automatic difficulty rating computed from chart analysis — build on
      chartstats (note count, per-kind mix, avg/peak density; likely add
      cross-lane simultaneity and spinner-direction churn). Calibrate against
      the existing charts; show it on chart select.
- [ ] Per-song high score list with initials entry (classic arcade 3-letter
      joystick entry on the results screen for a top score). CONDITIONAL:
      first verify the cabinet actually persists localStorage across
      sessions/reboots (or find an rcade SDK storage API); if nothing
      persists, session-scoped list only. If it works, make it competitive:
      top-5 per chart, shown on song/chart select.
- [ ] Easy / medium / hard authored chart for every song (replaces the current
      recorded/authored split; the old hand-authored chart also needs
      re-charting anyway — it predates the acceleration mechanics).
- [ ] Named recorded charts: at take-save time (laptop, so real keyboard),
      type a name for the take; the name shows in the take picker and chart
      select.

### Songs (added 2026-08-31)

- [ ] Attribution for every song, displayed in-game (song info panel — bottom
      of the song page) + a credits section in the README. Kevin MacLeod's
      site (incompetech.com) specifies the required CC BY credit format — use
      it for the existing song.
- [ ] Add "Brightly Fancy" (Kevin MacLeod) — requested.
- [ ] Add ~3 more songs, aiming for genre variety and non-MacLeod artists
      where possible. Copyright matters: CC BY / CC0 (or similarly
      redistributable) only, license verified at import time and recorded in
      the song's folder.
- [ ] Chart the new songs: aubio analysis (tools/analyze.py) for timing, then
      hand-vary patterns to match the music. Document the workflow
      agent-friendly (extend docs/songs.md or a docs/charting.md): how to run
      the analysis, how to turn onsets into playable patterns per difficulty,
      and any tricks discovered for charts that match the song — so future
      song additions can point an agent at the doc and get good first charts.

### Recording mode

- [x] Write takes to a local directory (via a Vite dev endpoint) instead of console/clipboard.
      (POST /__dj/takes → takes/<song>/<stamp>.json, gitignored; clipboard/console kept as fallback.)
- [x] Recording picker: choose among saved takes when testing. (Saved takes show
      up as extra rows on the chart-select screen, with stats.)
- [x] "Go back 10 seconds" buttons — replay from there, or punch in and re-record from there.
      (`,` = rewind 10s while playing / punch-in while recording. Dev keyboard.)
- [x] Show beats as lines scrolling down the lanes (replace the screen-flash beat indicator).
- [ ] Zoom-out mode: see many notes side by side; jump to a section to test or edit it.
      (Deferred — that's a full editor UI; the picker + loop + punch-in cover the
      iteration workflow for now.)
- [x] Loop a section (e.g. an 8-beat range) hands-free while practicing/adjusting it.
      (`L` marks start/end, `K` clears; loops with a one-beat run-up. Practice
      mode — no best-score records.)

### Indicators during play

- [x] Scratches: full-track-width bars instead of circles, rendered *underneath* A/B
      notes (they can coincide with button presses). Direction = color + arrow
      decoration, e.g. right scratch = green bar with right-pointing arrows.
- [x] Spins: light up the whole track background for the duration — strongly
      decorated start time, clearly readable continuation. (Full-width region +
      edge rails + onset bar + spoked badge; lane tint while sustaining.)
- [x] All input indicators (buttons, scratches, spins, …) flash/light up on a
      correct hit; distinct color or flash effect for better-timed (PERFECT) hits.
      (Hit-line flash in the note's region: gold burst for PERFECT, note color
      for GOOD, red for MISS; platter rim flashes on spinner hits.)
- [x] Holds: bright while *approaching*, not only while held — cabinet colors are
      dimmer than the dev screen and the pale scheme washes out. Consider flipping
      the state indicator: boundary color change when pressed vs. approaching.
      (Flipped: tails stay bright; boundary white → gold while held.)

### Responsiveness

- [x] Scratches/spins are too "free" on the cabinet: spinner momentum keeps it
      turning, so e.g. two right scratches in a row only need one physical input.
      Require **acceleration** for a scratch: starting from rest / changing
      direction (as now), or — new — speeding up while already moving in the same
      direction. Makes right-scratch → right-scratch a real input, and lets us
      judge scratch/spin *timing* ("does it accelerate at this moment") instead of
      just "is it spinning". (gesture.ts v3: two-window rate comparison,
      edge-triggered pulses; unit-tested.)
- [x] Spins: require a timed input at onset (same acceleration logic), not just
      "already spinning when the note arrives". (`spinPulse` is now the spin
      note's entry input; sustain still uses the activity detector.)
- [x] Keyboard/joystick unchanged: tap = scratch, hold = spin, judged with the
      same timing strictness (holding through a note without a fresh input ≠ hit).
      The emulator's spinner keys (`c`/`v` for spinner 1, `.`/`/` for spinner 2)
      should behave this way too — verify they arrive as step deltas and get the
      same acceleration treatment. (Fallback press = surge from rest, hold =
      steady rate → correct semantics fall out of the acceleration rule; unit-
      tested. Emulator keys share the spinnerDelta path — worth one live sanity
      check on the dev setup.)

### Spins / holds feedback

- [x] Hold release grace: ~1 beat to recover an accidentally released hold — tail
      flashes red during the grace window; re-press within it to keep the note.
      (sustain.ts state machine; recovery downgrades the entry grade to GOOD.)
- [x] Spin lapse recovery: when the spin slows down (rare on cabinet) or simply
      hasn't accelerated in a while, flash and demand a fresh spin — make sustains
      feel like an *active question*, not a passive state. (Lapsed spins flash
      red + "SPIN!" and only a fresh acceleration pulse revives them.)
- [ ] Open question: should spins always require frequent re-acceleration (a
      steady cadence of inputs), rather than only when momentum decays enough to
      register as slowing?

### Multi-chart support

- [x] Select among multiple songs, and among multiple charts per song.
      (SONG_SELECT → CHART_SELECT → play; B steps back.)
- [x] Reorganize songs + charts into folders (per-song directory holding audio,
      timing data, and its charts). (src/games/dj/songs/<id>/ auto-discovered;
      audio under public/songs/<id>/ — mountain-king still points at the shared
      platform asset to avoid duplicating the mp3.)
- [ ] Select-screen niceties from other rhythm games:
  - [x] Song preview plays while a song is highlighted. (After a 500ms linger,
        from the song's previewSeconds.)
  - [x] Song info on selection: length, BPM.
  - [x] Chart summary stats on selection: note count, note-type breakdown,
        note density, maybe more. (Count, per-kind, avg + peak density.)
  - [ ] Eventually: a difficulty measure computed from the chart.
- [ ] Community songs from RC folks via PR:
  - [x] Documentation: how to make and test a song. (docs/songs.md)
  - [ ] Clean up the tools (`tools/analyze.py` etc.) for outside users.
  - [ ] GitHub Action for song PRs — investigate an LLM reviewer that
        auto-approves recurser PRs that only add a song in the right format.
  - [ ] Check copyright implications of community-submitted songs.

### Platform

- [x] **DJ is the winner** of the multi-game experiment — make it front and
      center: boot straight into DJ, with the other prototypes mothballed behind
      a sub-sub-option off the main screen (kept as a novelty). (Boots into DJ;
      hold START → home screen; B → "prototype vault" with the rest.)
- [x] Rename the game (and possibly the repo) to match its new headliner status.
      (Manifest display name is now "DJ". Repo rename needs GitHub-side action —
      left to a human.)
- [x] Platform separation follow-through: old song + charts move to an isolated
      folder that supports the mothballed games; DJ gets the new per-song folder
      structure (see Multi-chart support). (platform/song.ts + public/audio/
      still serve the mothballed games untouched; DJ has its own AudioManager
      and songs/ tree.)
- [x] Runner gets mothballed too — DJ is the sole focus. (In the vault with the
      rest.)

### Productionizing

- [ ] Refactor the current bag of js files into modules with clear dependencies,
      to support iterative development of everything above. (Not fully thought
      through yet — needs a design pass.) (Largely happened organically: gesture /
      sustain / score / chartstats / recorder / validate / songs-registry are now
      pure, unit-tested modules. Remaining lump: dj/index.ts still mixes game
      flow + rendering (~1400 lines) — split when it next gets painful.)
- [x] Unit tests for all modules, so agents don't introduce regressions as they
      iterate. (vitest wired up as `npm test`; `npm run check` = typecheck +
      test + build is the done-signal. Pure-logic modules covered:
      timing, gesture, recorder, chart validation. Grow coverage as modules
      are added/refactored.)

### Web interface

- [ ] rcade games are playable on computers too — look into publishing this one:
      can this Vite app bundle as a static site (needed for GitHub Pages)?
      (Investigated: yes — `vite build` already emits a fully static dist/ and
      the game boots and renders in a plain browser (verified headlessly).
      Three gaps before a Pages deploy is playable: (1) `base: "./"` or
      `/rhythm-game/` in vite.config for the Pages subpath; (2) an input
      fallback — the @rcade input plugins get their data from the cabinet/
      emulator harness via postMessage, so a plain browser gets no input;
      needs a dev-style keyboard shim in platform/input.ts; (3) a Pages
      workflow. None wired up yet.)
- [ ] Web-play niceties (open questions for later):
  - [ ] Detect touchpad swipes and interpret them as spinner moves?
  - [ ] How does the game change with only one touchpad — single-lane web
        variant? Remap the second lane?

### Scoring and life

- [x] DDR-like life: start at half; lose life on misses, gain it back through
      strings of good hits. (Regain starts at combo ≥ 4.)
- [x] Show the score on screen during play. (Top-right, was already there.)
- [x] Death = grade "FAILED", regardless of score.
- [x] Grades relative to the song, not raw score thresholds:
  - S: near-full combo, most notes properly timed.
  - A: few dropped notes (or more drops offset by a higher proportion of
    perfects).
  - B: common. C: you struggled. D: barely scraped through.
  - Maybe SS / SSS: full combo with mostly / fully perfect timings.
  (score.ts gradeRun over accuracy + perfect-rate + full-combo; unit-tested.)
- [x] Pressing unnecessary notes hurts score but not life. (STRAY: −200 score,
      dim judgment text, counted on the results screen.)
- [x] Results screen with run stats: life/score/accuracy graph over the song, or
      counts of note types hit + accuracy breakdown (more thinking needed).
      (Both: PERFECT/GOOD/MISS/STRAY/max-combo/accuracy table + life & accuracy
      traces over the song. Per-note-type breakdown could still be added.)
- [x] High scores: no DB, but hold session-scoped scores and show in song
      select. Or localStorage — check whether the rcade cabinet persists it.
      (Both session-scoped and localStorage behind try/catch — cabinet
      persistence still unverified; shown on the results screen, and wired
      for song select when that lands. Fails don't set records.)

### Agent strategy

This project doubles as a test case for semi-ambitious agent-driven development.

- [ ] Decide where agents run (local sessions / Hetzner VPS / Claude Code
      routines / CI). VPS idea: ssh + tmux, possibly even for interactive
      sessions — persistent, survives laptop sleep, overnight-friendly.
- [ ] Test Claude Code routines (scheduled cloud agents) and understand how they
      differ from self-hosted VPS runs.
- [ ] Make full use of the Max plan (the $100 tier). Set up auto-retry that
      resumes work after the usage-limit window resets (limits reset every few
      hours) instead of dying at the first limit hit.
- [ ] Verify: when running remotely (VPS / routines / CI), what uses plan
      capacity vs. API credits?
- [x] Verification strategy for agent work: every task needs a machine-checkable
      done-signal (typecheck + build + unit tests + targeted checks); agents
      don't merge/finish without it. (`npm run check` is that signal.)
- [ ] Work tracking: is todos.md enough, or adopt something like beads?

## Future directions

- [ ] Cabinet top display board: something cute — current song, score, a little
      animation (record spinning? EQ bars bouncing to the beat?).
- [x] Test colors on the actual cabinet (dev screens read brighter; holds washed
      out, though most of the game reads fine). (Photos 2026-08-19: the glass
      glare swallows everything below ~40% brightness — dark fills contribute
      nothing; only bright pixels exist. Cabinet contrast pass landed: structure
      moved into bright lines/edges — lane rails, brighter beat lines/divider/
      platter rims, framed chunky life bar, bordered select/result panels,
      lifted dim-text floors. Verify on the next cabinet visit; iterate with
      photos + the glare-sim script if needed.)
- [x] Investigate why dj washes out on the cabinet when other games don't —
      deprioritized for now. (Two causes found: (1) p5 rendered a raw 336×262
      backing store on the cabinet (DPR 1) that the shell upscales to mush —
      fixed with pixelDensity(3); (2) DJ's design leaned on dark fills and
      translucency that die under the glass glare, while other games are mostly
      big bright opaque shapes — addressed by the contrast pass above. NOTE:
      cabinet-side color-setting issue ("rainbow" hues) observed 2026-08-19 is
      an rcade problem, not ours.)
- [ ] Automatic chart generation from music. Two angles: ML (à la Dance Dance
      Convolution — learned onset/step placement), or good instructions for an
      AI agent — how to use aubio (`tools/analyze.py` precedent) to extract beat
      timings / onsets and generate interesting, playable step files from them.

## Suggested (Claude — take or leave)

- [x] Recorder QoL: "T = play last take" from the take-captured screen (localStorage), skip the paste round-trip while iterating on a chart. (In-memory + disk takes made localStorage unnecessary.)
- [x] Judgment feedback pass: hit/miss flash on the hit line itself, not just the floating text — eyes are on the hit line during play.
- [x] Count-in on game start (4 metronome ticks before beat 0) so the first notes aren't a cold open.
