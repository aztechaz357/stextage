# Protecting main and managing keys

**English** | [日本語](branch-protection.ja.md)

The rules that protect `main`, where keys are kept, and how to recover. Only the owner of the repository changes the settings.

## Current state

**No protection is set on GitHub yet.** For now, people follow the rules below. Update this section when the settings are in place.

| Rule | Meaning | Enforced by settings |
|---|---|---|
| Use a PR | Do not push directly to `main` | No |
| Pass the tests | Merge only after `test` in GitHub Actions succeeds | No |
| Keep the history | Do not force-push to `main` | No |
| Never publish what failed a test | Tests also run on `main`, and only what passes is published | Yes (`ci.yml`) |

## How to turn on protection

In **Settings → Rules → Rulesets** of the repository, create a ruleset for `main` and turn on the following.

- Restrict deletions
- Block force pushes
- Require a pull request before merging (with 0 approvals, because you cannot approve your own PR)
- Require status checks to pass (`test` must succeed)

If you rename the job `test` in `ci.yml`, change the name in the ruleset too. Otherwise no PR can be merged.

## Managing keys

**There are no keys to manage now.** GitHub Actions publishes to GitHub Pages with a short-lived permission it receives on the spot (OIDC).

If a key becomes necessary, decide where to keep it as follows.

```mermaid
flowchart TD
  A[A key seems necessary] --> B{Is there a way without a key?}
  B -->|Yes| C[Use OIDC or the login of gh]
  B -->|No| D[Create one with the least permissions and a short expiry]
  D --> E{Where is it used?}
  E -->|On your computer| F[Write it in .env]
  E -->|GitHub Actions| G[Register it as an Actions secret]
  F --> H[Keep a copy in a password manager]
  G --> H
```

`.env` is in `.gitignore`, so it is not committed. Never write the value of a key in an issue, a PR or a chat.

## When something goes wrong

| What happened | What to do |
|---|---|
| A wrong change was merged | Create a PR that undoes it with **Revert** on the page of the PR, and merge it |
| A key may have leaked | Disable it where it was issued before removing it from the history. Look for signs of use, then create a new key |
| Something was pushed directly to `main` | Create a PR that undoes the commit. Do not rewrite the history |
