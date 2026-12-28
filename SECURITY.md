# Keeping data out of Git

The public edition uses fictional sample records and developer cards. Its local demo and test servers generate temporary credentials at runtime.

## Before sharing a copy

- Start a new repository from a clean source export. Keep private commit history, branches and tags separate.
- Keep only blank or local values in the two tracked `.env.example` files. Configure real secrets through private environment settings.
- Keep form responses, photo folders, database dumps, backup archives, restore settings, local logs and recordings outside the checkout. Check images and screenshots for identifying details.
- Review source files as well as configuration. The browser can read client-side data, developer cards, embedded links, build-time values and files in `frontend/public`.
- Review `git status --short` and `git diff --cached` before a commit. Ignore rules do not protect a file already tracked in Git.
- Run a local secret scanner and inspect its findings before pushing. Automated checks cannot identify every personal detail.
- The included workflow runs application tests using disposable data. It needs no deployment secrets.

## Reporting an issue

Use a private reporting channel with the maintainer. Describe the affected feature and expected behavior using fictional examples. Keep credentials, cookies, personal details and private application data out of public issues.

If a credential has been shared, revoke or rotate it at the provider, update the service configuration, and check the affected access logs. Removing the text from the latest revision alone leaves older copies available.
