# Security Policy

## Supported Versions

Because **Marvel Multiverse Watchlist & Timeline** is a static client-side application deployed directly from `main` to GitHub Pages, only the latest version on the `main` branch is actively maintained and receives security updates.

| Version | Supported |
|---|---|
| `main` (latest deployed) | Yes |
| Older commits / forks | No |

## Reporting a Vulnerability

If you discover a security vulnerability in this project (for example, an XSS issue, malicious dependency, unsafe external link handling, or GitHub Actions workflow risk), **please do not report it in a public GitHub issue**.

Instead, report it privately using **GitHub Security Advisories**:

1. Go to the repository's **Security** tab:
   `https://github.com/Mokhytonium/marvel-multiverse-timeline/security/advisories/new`
2. Include a clear description of the issue, reproduction steps, and potential impact (plus a suggested fix if you have one).

You can expect an initial acknowledgment within **72 hours**. Once verified, a fix will be prioritized and published on `main`, and the advisory will be closed with appropriate credit if desired.

## Scope Notes

- This app runs purely in the browser using HTML/CSS, SVG, and bundled CSV datasets — it has no backend server, authentication system, or database.
- Third-party poster images are loaded directly from Wikimedia with `referrerPolicy="no-referrer"`.
- Issues related purely to Marvel canon, timeline dates, or UI glitches should be submitted through regular [GitHub Issues](https://github.com/Mokhytonium/marvel-multiverse-timeline/issues/new/choose) rather than security advisories.
