# Security Policy

## Supported Versions
Only the latest tagged release (`v0.3.x`) and `main` receive fixes.

## Reporting a Vulnerability
Please avoid posting tokens, private repository details, or active exploits in public issues. Report security concerns privately to `@kevinreylapiz-max` via GitHub Security Advisories or private contact, and include a minimal reproduction step.

## Hardening Recommendations for Users
- **Pin releases carefully:** Prefer a verified release tag (`@v0.3.0`) or full commit SHA instead of tracking an unpinned branch.
- **Minimal token scope:** If using `GH_STATS_TOKEN` to include private contribution counts, grant only `read:user` (classic PAT) and store it exclusively in GitHub Repository Secrets — never commit tokens or snapshot credentials.
- **Least-privilege workflows:** Grant `permissions: contents: write` only to jobs that commit refreshed SVGs, and leave `contents: read` on verification jobs.
