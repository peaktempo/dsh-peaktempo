# Privacy

PeakTempo is a local-first plugin. This notice describes the plugin, not the host application, model providers or distribution platforms.

## Data processed locally

- System time, time zone, locale and host/browser appearance for displaying schedules.
- User-entered token estimates, cache percentages, workload names, planning inputs and settings.
- Imported reviewed pricing-policy JSON and reminder preferences.

Where storage is available, browser local storage retains preferences and presets (`peaktempo.preferences.v2`), policy history (`peaktempo.policies.v1`), and reminder deduplication state (`peaktempo.reminder-dedup.v1`). The plugin also reads an optional display-mode setting (`peaktempo.f01.display-mode.v1`). Web Locks may coordinate reminder delivery across windows. If storage is unavailable, behavior may be limited to the active session. Deduplication is bounded and old entries are pruned when used.

## Network and permissions

The plugin implements no network client, telemetry, tracking, API credentials, prompt collection, model calls, automatic task execution or automatic updates. Browser notifications are optional, off by default, and depend on host/browser permission. Notification content may appear on the device or lock screen according to operating-system settings.

Host services and external websites have their own privacy practices. Installing or downloading through a distribution platform may generate records independently of this plugin. The plugin does not verify the billing identity of the active provider.

## Managing data

Use the Settings controls to reset preferences or restore bundled pricing policy as appropriate. Disable reminders and revoke notification permission using the browser/host controls if desired. Clearing plugin-specific browser storage removes the corresponding local data; avoid clearing all host data unintentionally. Uninstalling or disabling the plugin may not clear stored settings. Do not enter credentials, personal data or prompt text into workload names or imported policy fields.

For privacy concerns, use the reporting guidance in [SECURITY.md](SECURITY.md).
