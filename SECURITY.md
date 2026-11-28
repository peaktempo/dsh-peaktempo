# Security policy

## Supported version

The current candidate is `1.0.0-rc.1`, targeting DeepSeek Harness `0.2.2-rc.5`. This is not a stable-release or ongoing support guarantee. Only install artifacts obtained from the maintainer's verified release channel.

## Reporting vulnerabilities

Use [GitHub private vulnerability reporting](https://github.com/peaktempo/dsh-peaktempo/security/advisories) when available. On the repository’s Security Advisories page, select **Report a vulnerability**. This feature is planned for the public repository and may not be available before launch.

If private reporting is unavailable, email the dedicated project contact at <peaktempo.dev@gmail.com>. Do not post exploitable details, credentials or personal information in public issues or pull requests. Use [GitHub Issues](https://github.com/peaktempo/dsh-peaktempo/issues) for ordinary bugs and feature requests, not confidential vulnerability reports.

Reports are reviewed by the maintainer as availability permits. No guaranteed response time or ongoing support commitment is established. Please coordinate public disclosure with the maintainer so a fix or mitigation can be prepared where feasible.

Include the plugin and host versions, affected platform, minimal reproduction, expected/actual behavior and potential impact. Use synthetic data. Do not send personal logs or unredacted screenshots.

## Scope and limitations

The plugin runs inside its host and uses host-provided React and integration contracts. Its own implementation does not make model calls or network requests, access credentials or collect prompts. This is not a claim that the host is sandboxed or risk-free. Pricing imports are validated but not authenticated. Reference estimates are not billing guarantees.

Compare release ZIPs with the SHA-256 checksums from the verified release channel. Checksums establish file consistency, not publisher identity by themselves.
