# Development and acceptance

## Status

Release candidate 1.0.0-rc.1, target DeepSeek Harness 0.2.2-rc.5, commit `3f85d888b1297107937d9bd5b853f7e733e179a4`. The maintainer reports pinned Node 26.13.1 / npm 11.20.0 / TypeScript 5.9.3 typecheck, build, 67 tests (32 core, 10 feature, 13 planning, 12 adapter) and package verification on the approved implementation, plus normal local use. The packaging-only candidate retains that implementation byte-for-byte. Full native Desktop/Web, notification, physical sleep and assistive checks are not established.

The client uses the host React runtime and narrow source-verified contracts. Integration is via the conversation header utilities slot and host locale registration, with activation-owned effects and cleanup. The structural types are not a complete SDK. Disable old linked copies and restart the host before replacing a runtime; do not edit installed host code or user profiles.

## Behavior and limitations

The compact chip displays a 68 × 7 px miniature daily reference timeline, a 2 px
scheme-aware pointer without outline in standard mode, and 10 px bold Peak/Off-peak/Uncertain.
No visible reference suffix; the billing disclaimer remains in the native tooltip,
accessible name and overview. Enabled patterns and forced colors retain an outlined
system-color pointer. The chip follows the inherited scheme;
the overview defaults to Automatic, with manual Light and Dark themes.
Hover shows the next transition first, policy-derived rate reduction and billing disclaimer.
Click or press Enter/Space for the compact overview. The title, × Close button and
compact right navigation (top at narrow widths or short viewports) stay stationary
while content scrolls. The borderless 24 px Close target centers a 14 px SVG; the
64 px rail uses borderless items, a subtle selected background, a 2 px selection marker
and keyboard focus cues. Each section starts at the top; calculator/planner drafts survive navigation.
Escape, Close or an outside click dismisses it. Hover, focus or click a timeline interval
to inspect its explicit period and range. Uncertain intervals are hatched and excluded
from verified off-peak totals; elapsed-time widths account for 23/25-hour DST days.

Schedule indicators always use the verified Enterprise pair (#CF5865 peak / #5085C4 off-peak);
the former palette chooser was removed so saved color-vision, high-contrast or pattern choices cannot
override them. An independent Use schedule patterns toggle (off by default) remains for accessibility:
peak uses vertical stripes over the verified red, off-peak stays solid blue, and uncertainty uses diagonal
stripes. The independent pattern toggle is off by default; system forced colors always use system-color patterns.
Settings also include timezone, 12/24-hour clock, Automatic/Light/Dark overview appearance (Automatic inherits the host browser color scheme) and language (host or one of ten offline languages).
Theme choices persist after explicit selection.
Native DSH color-scheme inheritance is not verified; if it does not match, select Light or Dark manually. Operating-system forced-colors mode uses patterns. The palette is
not a certification of accessibility; native contrast, clipping and assistive testing
are still required. The interface and descriptions have bundled offline translations in English, Simplified
Chinese, Spanish, German, French, Japanese, Korean, Portuguese, Russian and Indonesian.
Choose a language in PeakTempo Settings; its translated description appears below the
controls. Follow host language maps recognized language tags, with English fallback.
Only en/zh registration is verified in the host; eight additional metadata files are
bundled, but their display in DSH Plugin Manager depends on host support and remains
unverified. No custom translation button is injected there. New translations are
AI-authored, key/placeholder-tested, not independently linguistically reviewed. Native
input controls follow the browser; cache percentages use a decimal point.
The calculator compares peak/off-peak USD estimates for Flash or Pro, accepts whole
token counts (0–1 trillion) and cache-hit percentage (0–100, two decimals), and supports
three editable workload presets. Select a preset, Load, edit the counts/name, then Save.
Expected hit/miss counts may be fractional; calculation uses exact scaled integers and
rounds only for presentation. It never executes a request or promises actual route savings.
The planner uses the selected calculator model and workload. Enter duration, safety margin,
optional earliest start and deadline as UTC date/time (blank earliest means now), then read the
recommended start/end and reserved-through instant in your selected display zone. It searches
seven elapsed days and never recommends an unverified interval or crosses a staged policy's
activation. If no fit exists it shows the longest verified alternative where one exists. Run-now
versus wait uses the same token assumptions; mixed-period or uncertain estimates are withheld.

Preferences additionally include planner defaults, stricter review threshold, manual/offline
policy mode, optional browser reminders, quiet hours and reset. Reminders are off by default;
request browser permission explicitly and select lead/start/end. They use the shared clock,
not a background task; a long resume skips missed reminders. Quiet hours use the display
zone (equal endpoints silence all day). Web Locks/localStorage support dedup across same-origin
windows; without either, dedup is best effort or activation-only. No closed-app notifications
are promised. The actual DSH permission/delivery path still needs local testing. Unknown,
custom or proxy routes have no guaranteed discount: the verified slot does not expose billing
identity, and no other provider or endpoint is inferred.

Preferences persist under `peaktempo.preferences.v2`; the stored display-mode value no longer changes the one redesigned chip. If storage is denied, preferences last for this activation.
No host configuration, API settings or prompt content is accessed. No automatic task submission, network client or automatic updater.

Policy facts were checked at https://api-docs.deepseek.com/quick_start/pricing/ on
2026-11-26. The bundled policy starts on that observation date; it is not historical
billing evidence. The official 2026 calendar covers 33 holiday leave dates; billing date
interpretation remains provisional. Unknown calendar dates and stale pricing stay
explicitly uncertain. Dates are displayed with Intl in the selected timezone.

### Reviewed policy maintenance

The bundled source is `src/core/bundled.ts`; schema and validation are in `src/core/policy.ts`.
A maintainer can export the current schema as JSON after building, e.g. in PowerShell:

```powershell
node -e "console.log(JSON.stringify(require('./.build/core/bundled.js').bundledPolicy,null,2))" > reviewed-policy.json
```

Independently review official pricing and holiday notices, record actual sources/coverage and
verification instant, assign a new unique policy identifier and increasing effective instant,
then validate using a fixture in `tests/planning.test.mjs`. Do not invent effective dates or
calendar coverage. In Preferences select Manual and paste the reviewed schema-v1 JSON, then
Validate and save. Only reviewed JSON should be imported: schema validation is not source
authentication. Future effective versions stage until activation; invalid, duplicate, backward
effective/review dates and future verification dates are rejected. History is bounded to 32
versions including bundled and 256,000 characters per candidate; explicit confirmed Restore
bundled policy discards imported history. Offline mode keeps the last-known-good policy;
no trusted feed is configured and automatic updates are disabled. Storage denial is reported as activation-only.
Do not commit review drafts or downloaded data without review. For a new bundled baseline,
review compatibility of older stored histories before release.

From PowerShell in this directory, development checks are:

```powershell
npm ci --ignore-scripts --no-audit --no-fund
npm run typecheck
npm test
npm run check:package
npm pack --dry-run --ignore-scripts
npm run archive
```

If a local npm cache is available, an offline alternative is
`npm ci --offline --ignore-scripts --no-audit --no-fund --cache <cache-directory>`.

Node >=24.9.0 is required for canonical development and target acceptance. Verify
`node -v` first. The approved baseline used Node 26.13.1 and npm 11.20.0. `npm ci` must succeed using the lockfile; then run the commands above
without shims. `test:adapter` uses original contract fakes, not a native DSH mount.
The client uses the host's React runtime. Structural host declarations are not a full
SDK. The package test checks SVG structure, not browser decoding. The separate
precompiled runtime ZIP is for local-directory installation; it is not a
DSH-specific ZIP importer format and not a substitute for the pinned build gate.

## Local installation and acceptance (English)

The maintainer reports successful normal use in a local installation. The full acceptance matrix below remains to be completed separately for Desktop and Web.

1. Confirm DSH's About/version matches 0.2.2-rc.5. In **Plugins > Add plugin > Install a
   third-party plugin**, first extract the runtime ZIP into a permanent directory such as
   `%USERPROFILE%\Documents\PeakTempo-RC`, or extract the source ZIP and use its root.
   The directory must contain `package.json`, `index.js`, `cordis.patch.yml` and
   `dist/client.js`. Enter that absolute directory (not the ZIP), choose **Install**,
   then **Enable now**. If DSH still shows the component Off inside PeakTempo, enable its
   component using the native Plugin Manager control. The verified manifest already
   declares `immediately: true`; the supplied host evidence does not establish a
   supported component-auto-enable default. No manifest guess or host-setting bypass
   has been added. The precompiled client needs no compiler for this smoke test.
   If a previous version is linked, disable it and fully exit DSH before replacing the
   linked directory, then relaunch and enable the RC; do not keep two copies enabled.
   Do not move or delete the linked folder or hand-edit the profile. For release
   acceptance, first run the locked build and checks above in the source directory,
   then link that built directory using the same process.
2. Observe the installation result and any warnings. If restart is required, restart DSH.
   In a selected session (no prompt/model request needed), confirm one PeakTempo chip in
   the right header utilities. Confirm the English/Chinese title and Inverted Contour icon in Plugins.
3. Resize from wide to narrow; open the popover; verify the verified red/blue indicators and the independent pattern toggle via Settings, Automatic default, live DSH light/dark switching, manual overrides, visible card borders, fixed title/navigation/× while scrolling, section scroll reset, forced colors,
   Tab focus, Enter/Space, Escape, outside dismissal, tooltip and screen-reader name. Verify no header overlap or
   clipping of adjacent host controls. Reference timeline may be colored; the billing applicability must remain unverified.
4. In the popover verify daily/weekly spans, custom timezone, 12/24h, all ten language selections and descriptions,
   Flash and Pro tables, default Flash estimate ($0.2112 peak / $0.1056 off-peak),
   invalid input, saving/loading presets and persistence after restart. Compare the displayed next transition with the official UTC schedule, including date
   in the local timezone. Suspend/resume or hide/refocus; the marker and next transition should immediately
   recalculate from the current time. No API calls or OS clock changes are required.
5. Test planner exact-fit/no-fit/deadline, shared calculator edits and preserved unsaved state while switching views; verify UTC input and
   selected-zone outputs, then import an independently reviewed **test fixture** (not live rates)
   in an isolated local test profile. Confirm invalid import leaves the last good policy, future
   version is staged, and reset restores bundled. Verify reminders default off, permission denial
   is harmless, opt-in lead/start/end and quiet hours, no duplicate deliveries or resume flood,
   settings persistence and reset. Do not change the real system clock or execute paid requests.
6. Disable PeakTempo in Plugins: its chip must disappear. Re-enable: exactly one chip.
   Reload the page, then restart DSH for a changed local bundle: still one chip. Inspect
   for slot errors, stale artifacts and growing timer/listener counts if DevTools permits.
   Actual native HMR disposal/replacement and sleep behavior must be observed, not inferred
   from the fake tests. Restore the initial disabled state after testing if appropriate.
7. Record actual versions and platforms separately. Do not mark unobserved items as
   passing. In particular test Web and Desktop separately, real permission/delivery,
   quiet-hour suppression, physical sleep and screen-reader operation. Restore any
   temporary settings and do not send model requests. Fully exiting DSH can stop open
   terminal processes; save your work first.

## Distribution and licensing

The source and runtime archives are allowlisted. The source includes the generated client, tests and build tooling; no dependencies, host code, caches or user data. MIT license and provenance are in `LICENSE` and `PROVENANCE.md`. The staging manifest retains `private: true` as a publication guard. For an explicitly approved npm publication, set it to `false`, synchronize the root metadata if required, run `npm run check:package -- --public`, rerun the full clean-build/test/pack/archive checks and verify the package contents. Do not publish without maintainer authorization. `npm run archive` requires PowerShell; its output should be checked against the exact packed runtime contents. No npm installation or marketplace availability is claimed until verified.
