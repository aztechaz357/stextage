# Releasing

**English** | [日本語](release.ja.md)

Merging into `main` publishes the app and the documents automatically. The VS Code extension and the command are published with tags.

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

A published version cannot be replaced, and a removed extension's name can never be used again. Raise the version even for a small fix. While it is 0.x, raise minor for a feature and patch for a fix.

### Only once, before the first release

On the [Marketplace management page](https://marketplace.visualstudio.com/manage/publishers/aztechaz357), open **Trusted Publishing** and create a policy with these values. GitHub Actions can then publish without a stored key.

| Field | Value |
|---|---|
| Policy name | `zoomd` |
| Repository owner | `aztechaz357` |
| Repository | `zoomd` |
| Workflow | `release.yml` |
| Environment | Leave it empty |

### For each release

1. Raise the version in `vscode/package.json`, write the changes in `vscode/CHANGELOG.md` and `CHANGELOG.ja.md`, and merge the PR.
2. Build it with `npm run vscode`, install it with `code --install-extension vscode/zoomd.vsix` and try it.
3. Tag the commit on `main` with `v` and the version, and push the tag. **This publishes it.**

```powershell
git tag v0.2.1 origin/main
```

```powershell
git push origin v0.2.1
```

4. [Release in GitHub Actions](https://github.com/aztechaz357/zoomd/actions/workflows/release.yml) runs the tests, publishes the extension on the Marketplace and adds it to GitHub Releases.
5. After the Marketplace finishes checking it, install it from VS Code and make sure it works.

## Command (npm)

A version number can never be used again, even after the version is removed. Raise the version even for a small fix. The numbers are separate from those of the extension.

### Only once: the first release

npm accepts releases from GitHub only for a package that already exists, so the first one is published by hand.

1. Create an account on [npm](https://www.npmjs.com/signup) and turn on two-factor authentication. **The email address of the account is shown to everyone** as the maintainer of the package.
2. On `main`, build the package and try it.

```powershell
npm run e2e:command
```

3. Log in, then publish. **The second command publishes it.** Both ask for confirmation in the browser.

```powershell
npm login
```

```powershell
npm publish ./command/zoomd.tgz --access public
```

4. In another folder, run `npx zoomd talk.md` and make sure it works.
5. In the package settings on npm, choose **Require two-factor authentication and disallow tokens** under **Publishing access**.

### Only once: right before the second release

In the package settings on npm, add **GitHub Actions** under **Trusted Publisher** with these values. GitHub Actions can then send a version without a stored key. **The setting expires unless it is used within 2 days**, so add it just before pushing the tag.

| Field | Value |
|---|---|
| Organization or user | `aztechaz357` |
| Repository | `zoomd` |
| Workflow filename | `release-npm.yml` |
| Environment name | Leave it empty |
| Allowed actions | Only `npm stage publish`. Do not allow `npm publish` |

### For each release after the first

1. Raise the version in `command/package.json`, write the changes in `command/CHANGELOG.md` and `CHANGELOG.ja.md`, and merge the PR.
2. Tag the commit on `main` with `npm-v` and the version, and push the tag.

```powershell
git tag npm-v0.2.0 origin/main
```

```powershell
git push origin npm-v0.2.0
```

3. [Release npm in GitHub Actions](https://github.com/aztechaz357/zoomd/actions/workflows/release-npm.yml) runs the tests and sends the package to npm. It is not public yet.
4. Open **Staged Packages** on npm, check the version, and choose **Approve**. **This publishes it.**
5. Run `npx zoomd@latest talk.md` and make sure it works.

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
- If the tag, the version and the changelogs do not agree, or the commit is not on `main`, the extension and the command are not published. Fix it in a PR and tag the new commit.
- To publish the extension without GitHub Actions, upload `vscode/zoomd.vsix` with **New extension** on the management page.
- If a published version of the command has a mistake, publish a fixed version, then mark the old one with `npm deprecate`. Removing a version is possible within 72 hours. After that, there are conditions such as few downloads.
