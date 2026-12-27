# Protecting main and managing keys

**English** | [日本語](branch-protection.ja.md)

The rules that protect `main`, where keys are kept, and how to recover. Only the owner of the repository changes the settings.

## What is protected

The [ruleset](https://github.com/aztechaz357/stextage/rules/30601994) for `main` on GitHub protects it. The owner is not an exception.

| Rule | Meaning |
|---|---|
| A PR is required | Nobody can push directly to `main`. 0 approvals are needed, because you cannot approve your own PR |
| Tests are required | A PR cannot be merged until `test` in GitHub Actions succeeds |
| No force pushes | The history of `main` cannot be rewritten |
| No deletion | `main` cannot be deleted |

If you rename the job `test` in `.github/workflows/ci.yml`, change the name in the ruleset too. Otherwise no PR can be merged.

Before publishing, the tests run once more on `main`, and only what passes is published.

## Turning protection off

Do this only when a PR cannot fix the problem, and turn it back on right after the fix. On the web, switch it in **Settings → Rules → Rulesets** of the repository.

To turn it off with a command:

```powershell
gh api -X PUT repos/aztechaz357/stextage/rulesets/30601994 -f enforcement=disabled
```

To turn it back on:

```powershell
gh api -X PUT repos/aztechaz357/stextage/rulesets/30601994 -f enforcement=active
```

To check the active rules (there should be four):

```powershell
gh api repos/aztechaz357/stextage/rules/branches/main --jq '.[].type'
```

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
| A direct push to `main` was refused | Move the commit to a feature branch and create a PR |
