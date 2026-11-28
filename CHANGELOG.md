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

### Public release preparation

- Finalized the Inverted Contour visual identity and production branding assets.
- Added GitHub README product previews and a privacy-reviewed screenshot gallery, including a clearly identified simulated peak-state indicator.
- Established security reporting channels and refined archive privacy safeguards.
- Configured repository dependency monitoring.
- Extended the bundled Chinese public holiday calendar through December 31, 2027, without changing reference pricing rates, pricing hours or the 30-day review threshold.

The application logic remains unchanged from the approved implementation; the compiled client incorporates the extended bundled calendar. Automated regression and packaged-runtime verification results are recorded in the release notes. The maintainer previously confirmed normal operation in DeepSeek Harness 0.2.2-rc.5 on Windows, including verification of the updated icon in light and dark appearances.

Full Web, sleep/resume, notification and assistive-technology acceptance remains unestablished. Final release artifact verification remains pending.
