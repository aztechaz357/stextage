# Releasing

**English** | [日本語](release.ja.md)

Merging into `main` publishes the app and the documents automatically. The VS Code extension is published with a tag.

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
| <https://aztechaz357.github.io/stextage/> | The app |
| <https://aztechaz357.github.io/stextage/docs/ja/> | Documents (Japanese) |
| <https://aztechaz357.github.io/stextage/docs/> | Documents (English) |
| <https://aztechaz357.github.io/stextage/docs/coverage/> | Coverage |

## How to release a change

1. Create an issue and make the change on a branch whose name starts with `feature/`.
2. If a requirement or specification changes, edit `spec/usdm/*.yaml` and run `npm run trace` to regenerate the documents.
3. Create a PR and squash-merge it when the tests have passed.
4. When `deploy` in [GitHub Actions](https://github.com/aztechaz357/stextage/actions) has finished, open the published page and check it.

## VS Code extension

A published version cannot be replaced, and a removed extension's name can never be used again. Raise the version even for a small fix. While it is 0.x, raise minor for a feature and patch for a fix.

### Only once, before the first release

On the [Marketplace management page](https://marketplace.visualstudio.com/manage/publishers/aztechaz357), open **Trusted Publishing** and create a policy with these values. GitHub Actions can then publish without a stored key.

| Field | Value |
|---|---|
| Policy name | `stextage` |
| Repository owner | `aztechaz357` |
| Repository | `stextage` |
| Workflow | `release.yml` |
| Environment | Leave it empty |

### For each release

1. Raise the version in `vscode/package.json`, write the changes in `vscode/CHANGELOG.md` and `CHANGELOG.ja.md`, and merge the PR.
2. Build it with `npm run vscode`, install it with `code --install-extension vscode/stextage.vsix` and try it.
3. Tag the commit on `main` with `v` and the version, and push the tag. **This publishes it.**

```powershell
git tag v0.2.1 origin/main
```

```powershell
git push origin v0.2.1
```

4. [Release in GitHub Actions](https://github.com/aztechaz357/stextage/actions/workflows/release.yml) runs the tests, publishes the extension on the Marketplace and adds it to GitHub Releases.
5. After the Marketplace finishes checking it, install it from VS Code and make sure it works.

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
- If only the publishing step fails, run the failed job again in GitHub Actions. For the extension, check the Trusted Publishing policy first. A version already published is skipped.
- If the tag, the version and the changelogs do not agree, or the commit is not on `main`, the extension is not published. Fix it in a PR and tag the new commit.
- To publish the extension without GitHub Actions, upload `vscode/stextage.vsix` with **New extension** on the management page.
