# Changelog

## 1.0.0-rc.1

Initial public release candidate prepared from the approved private development baseline.

- Conversation-header reference pricing indicator, daily timeline, seven-day forecast and transition tooltip.
- Flash and Pro cost estimates, workload presets and planning-only recommendations.
- Reviewed manual pricing-policy imports, offline last-known-good policy and optional reminders with quiet hours.
- Responsive overview, Automatic/Light/Dark appearance, fixed red/blue reference colors, optional schedule patterns and ten offline languages.
- Section navigation and timezone error accessibility associations; validated off-peak rates cannot exceed corresponding peak rates.
- Clean `peaktempo.*` storage namespace; earlier private preview data is not migrated.
- Deterministic client build and archive tooling; MIT license and public-facing documentation.

The approved implementation is unchanged by the public-release packaging pass. The maintainer reports 67 passing automated tests on the approved baseline and successful normal use in a local host installation. Full native acceptance and the public packaging toolchain rerun remain separate verification gates.
