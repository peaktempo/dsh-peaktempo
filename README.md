<p align="center">
  <img src="icon.svg" alt="PeakTempo logo" width="96" />
</p>

<h1 align="center">PeakTempo</h1>

<p align="center"><strong>Smarter timing, save your tokens.</strong></p>

A local-first pricing and workload-planning plugin compatible with DeepSeek Harness. See reference pricing periods, estimate token costs and choose suitable off-peak windows directly from the conversation header.

**Version 1.0.0-rc.1** · Release candidate · Target host: DeepSeek Harness 0.2.2-rc.5.

PeakTempo estimates monetary costs, not reductions in token counts. Actual billing for your active route is unverified.

## Product preview

### Conversation header indicator

Monitor peak and off-peak reference pricing directly from the conversation header.

| Off-peak — live capture | Peak — simulated example |
| :---: | :---: |
| <img src="docs/screenshots/01-header-off-peak.png" alt="Off-peak header indicator" width="221" /> | <img src="docs/screenshots/09-header-peak-simulated.png" alt="Simulated weekday peak header indicator" width="214" /> |

### Pricing dashboard

<p align="center">
  <img src="docs/screenshots/02-overview-light.png" alt="PeakTempo pricing overview in light mode" width="48%" />
  <img src="docs/screenshots/08-overview-dark.png" alt="PeakTempo pricing overview in dark mode" width="48%" />
</p>

<p align="center"><em>Light and dark appearance — off-peak reference pricing.</em></p>

<p align="center">
  <img src="docs/screenshots/04-seven-day-forecast.png" alt="Seven-day reference pricing forecast with peak and off-peak intervals" width="48%" />
  <img src="docs/screenshots/05-cost-calculator.png" alt="Flash cost calculator comparing peak and off-peak estimates for example token counts" width="48%" />
</p>

<p align="center"><em>Seven-day forecast and example cost comparison.</em></p>

[View the full screenshot gallery](docs/screenshots/README.md) on GitHub. Captures show the release candidate using reference pricing as of November 2026, not live billing. The display-zone name is removed from the overview captures for privacy. Example token counts are illustrative. Gallery images are repository documentation and are not included in the offline release ZIPs.

## Features

- Live peak/off-peak reference timeline, next transition and seven-day forecast.
- Cost estimates for Flash and Pro with reusable workload presets.
- Workload planner with duration, deadline and safety margin; no automatic execution.
- Optional browser reminders, disabled by default.
- Automatic, Light and Dark themes; optional non-color schedule patterns.
- Ten bundled offline languages: English, 简体中文, Español, Deutsch, Français, 日本語, 한국어, Português, Русский and Bahasa Indonesia.

## Install locally

1. Obtain the runtime ZIP from the maintainer-approved release. Extract it into a permanent folder; do not select the ZIP itself.
2. In DeepSeek Harness, open **Plugins > Add plugin > Install a third-party plugin** and select the extracted directory containing `package.json`, `index.js`, `cordis.patch.yml` and `dist/client.js`.
3. Install and enable PeakTempo. If its component remains off, enable it under Components.
4. Open a conversation. Hover over the header indicator for the next transition or click it for the overview, rates, forecast, calculator, planner and settings.

When replacing a linked version, disable it and fully exit the host first. Save any open work before exiting. Relaunch after replacing the files; keep only one copy enabled. Keep the extracted folder in place. Early private preview storage is not migrated.

The maintainer has confirmed normal operation of the approved runtime in a local installation. Full Web, sleep/resume, notification and assistive-technology acceptance is not established. No other host versions or operating systems are claimed compatible.

## Privacy and pricing

No plugin network requests, telemetry, credentials, prompt access, automatic task execution or automatic updates. Settings and reviewed policy data remain local when storage is available. See [Privacy](PRIVACY.md).

PeakTempo uses [official reference pricing](https://api-docs.deepseek.com/quick_start/pricing/). Third-party, custom and proxy routes are not guaranteed discounts. Stale and unknown periods are identified; holiday billing interpretation is provisional. Bundled policy checked on 2026-11-26, with a 30-day review threshold and calendar coverage through 2027-12-31. Check current official pricing before relying on estimates. Updates are manually reviewed; validation is not source authentication.

## Development and support

The source distribution includes build and acceptance instructions in `DEVELOPMENT.md`, contribution guidance in `CONTRIBUTING.md`, and dependency/provenance information in `PROVENANCE.md`. See [Security](SECURITY.md) for vulnerability reporting guidance.

PeakTempo is independently maintained using AI-assisted development with human-directed requirements, design, review and testing. AI-assisted code and translations may contain errors. PeakTempo is not affiliated with, endorsed by or maintained by DeepSeek. Host names are used to describe compatibility.

## License

[MIT](LICENSE) · Copyright (c) 2026 PeakTempo.
