# Security policy

## Supported version

The current candidate is `1.0.0-rc.1`, targeting DeepSeek Harness `0.2.2-rc.5`. This is not a stable-release or ongoing support guarantee. Only install artifacts obtained from the maintainer's verified release channel.

## Reporting vulnerabilities

Once the public repository is established, use its private vulnerability-reporting feature if enabled. Do not post exploitable details, credentials or personal information in public issues. If private reporting is not available, use the project contact listed on the verified repository when available, or request a private channel without disclosing details. No reporting endpoint or response-time commitment is established by this offline candidate.

Include the plugin and host versions, affected platform, minimal reproduction, expected/actual behavior and potential impact. Use synthetic data. Do not send personal logs or unredacted screenshots.

## Scope and limitations

The plugin runs inside its host and uses host-provided React and integration contracts. Its own implementation does not make model calls or network requests, access credentials or collect prompts. This is not a claim that the host is sandboxed or risk-free. Pricing imports are validated but not authenticated. Reference estimates are not billing guarantees.

Compare release ZIPs with the SHA-256 checksums from the verified release channel. Checksums establish file consistency, not publisher identity by themselves.
