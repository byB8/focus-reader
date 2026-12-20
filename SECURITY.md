# Security

## Reporting

Report a vulnerability privately through GitHub's **Security → Report a vulnerability** form, not as a public issue.

Please state what an attacker could actually do — read a page the user did not select, run code inside the panel, reach a stored API key, escape the allowlist that rebuilds the markup — and how to reproduce it.

## What to expect

Every report is read. A confirmed vulnerability is fixed in a new release and credited in the advisory, unless you ask not to be named. Only the latest release receives fixes.

## Design notes that are relevant to reports

- Markup taken from the page is rebuilt from a strict allowlist: scripts, styles, images, iframes and all attributes except link targets are dropped. A bypass of that allowlist is a real vulnerability.
- API keys are stored in `chrome.storage.local` and sent only to the provider the user configured. Any path that leaks a key elsewhere is a real vulnerability.
- The extension holds `<all_urls>` host permission. Anything that causes page content to be read without the user triggering it or turning on an automatic mode, or to be transmitted without the user triggering it, is a real vulnerability.
- Online translation and online voice go to Google's public endpoints. This is documented in `PRIVACY.md` and can be switched off; it is a known trade-off, not a vulnerability.
