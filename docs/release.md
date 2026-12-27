# Releasing

**English** | [日本語](release.ja.md)

Merging into `main` publishes automatically. Nothing is done by hand.

```mermaid
flowchart LR
    P["PR"] --> T["GitHub Actions<br>checks and tests"]
    T -->|"merge when passed"| M["main"]
    M --> A["checks and tests<br>once more"]
    A -->|"when passed"| G["Publish to GitHub Pages"]
```

## Published pages

| Place | Content |
|---|---|
| <https://aztechaz357.github.io/zoomd/> | The app |
| <https://aztechaz357.github.io/zoomd/docs/ja/> | Documents (Japanese) |
| <https://aztechaz357.github.io/zoomd/docs/> | Documents (English) |
| <https://aztechaz357.github.io/zoomd/docs/coverage/> | Coverage |

## How to release a change

1. Create an issue and make the change on a branch whose name starts with `feature/`.
2. If a requirement or specification changes, edit `spec/usdm/*.yaml` and run `npm run trace` to regenerate the documents.
3. Create a PR and squash-merge it when the tests have passed.
4. When `deploy` in [GitHub Actions](https://github.com/aztechaz357/zoomd/actions) has finished, open the published page and check it.

## VS Code extension

It is not on the Marketplace yet. `npm run vscode` makes `vscode/zoomd.vsix`, and GitHub Actions keeps the file of each run as `zoomd-vsix`.

## See the same thing on your computer

```powershell
npm run site
```

```powershell
npx vite preview
```

The document pages are not available with `npm run dev`.

## When something goes wrong

- If a test fails, nothing is published and the previous version stays. Create a PR with a fix.
- If the published version has a mistake, create a PR that undoes it with **Revert** on the GitHub page of the PR, and merge it.
- If only the publishing step fails, run the failed job again in GitHub Actions.
