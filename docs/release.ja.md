# 公開のしかた

[English](release.md) | **日本語**

アプリと文書は、`main` にマージすると自動で公開される。VS Code の拡張機能とコマンドは、タグを付けて公開する。

```mermaid
flowchart LR
    P["PR"] --> T["GitHub Actions<br>検査とテスト"]
    T -->|"通ったらマージ"| M["main"]
    M --> A["もう一度<br>検査とテスト"]
    A -->|"通ったら"| G["GitHub Pages に公開"]
```

## 公開する場所

| 場所 | 内容 |
|---|---|
| <https://aztechaz357.github.io/zoomd/> | アプリ |
| <https://aztechaz357.github.io/zoomd/docs/ja/> | 文書（日本語） |
| <https://aztechaz357.github.io/zoomd/docs/> | 文書（英語） |
| <https://aztechaz357.github.io/zoomd/docs/coverage/> | カバレッジ |

## 変更を出す手順

1. Issue を作り、`feature/` で始まるブランチで直す。
2. 要求や仕様が変わるときは `spec/usdm/*.yaml` を直し、`npm run trace` で文書を作り直す。
3. PR を作り、テストが通ったら Squash でマージする。
4. [GitHub Actions](https://github.com/aztechaz357/zoomd/actions) の `deploy` が終わったら、公開されたページを開いて確かめる。

## VS Code の拡張機能

一度公開した版は差し替えられず、消した拡張機能の名前は二度と使えない。小さな直しでも、版の番号を上げる。0.x の間は、機能を足したら minor、直しただけなら patch を上げる。

### はじめて公開する前に 1 度だけ

[Marketplace の管理画面](https://marketplace.visualstudio.com/manage/publishers/aztechaz357)で **Trusted Publishing** を開き、下の値で登録する。GitHub Actions が、鍵を保存せずに公開できるようになる。

| 欄 | 値 |
|---|---|
| Policy name | `zoomd` |
| Repository owner | `aztechaz357` |
| Repository | `zoomd` |
| Workflow | `release.yml` |
| Environment | 空のまま |

### 公開するたびに

1. `vscode/package.json` の版の番号を上げ、`vscode/CHANGELOG.md` と `CHANGELOG.ja.md` に変更点を書いて、PR をマージする。
2. `npm run vscode` で作り、`code --install-extension vscode/zoomd.vsix` で入れて試す。
3. `main` のコミットに、`v` と版の番号を付けたタグを付けて push する。**これで公開される。**

```powershell
git tag v0.2.1 origin/main
```

```powershell
git push origin v0.2.1
```

4. [GitHub Actions の Release](https://github.com/aztechaz357/zoomd/actions/workflows/release.yml) が、テストを通してから Marketplace に公開し、GitHub Releases にも残す。
5. Marketplace の確認が終わったら、VS Code から入れて動くことを確かめる。

## コマンド（npm）

版の番号は、その版を消しても二度と使えない。小さな直しでも、版の番号を上げる。番号は、拡張機能とは別に数える。

### 1 度だけ: はじめての公開

npm が GitHub からの公開を受け付けるのは、もうあるパッケージだけなので、最初の 1 回は手で公開する。

1. [npm](https://www.npmjs.com/signup) でアカウントを作り、2 段階認証を付ける。**アカウントのメールアドレスは**、パッケージの管理者として**誰にでも見える**。
2. `main` で、公開するものを作って試す。

```powershell
npm run e2e:command
```

3. ログインしてから、公開する。**2 つ目のコマンドで公開される。** どちらも、ブラウザで確認を求められる。

```powershell
npm login
```

```powershell
npm publish ./command/zoomd.tgz --access public
```

4. 別のフォルダで `npx zoomd talk.md` を動かし、使えることを確かめる。
5. npm のパッケージの設定の **Publishing access** で、**Require two-factor authentication and disallow tokens** を選ぶ。

### 1 度だけ: 2 回目の公開の直前

npm のパッケージの設定の **Trusted Publisher** で、**GitHub Actions** を下の値で登録する。GitHub Actions が、鍵を保存せずに送れるようになる。**2 日以内に使わないと無効になる**ので、タグを push する直前に登録する。

| 欄 | 値 |
|---|---|
| Organization or user | `aztechaz357` |
| Repository | `zoomd` |
| Workflow filename | `release-npm.yml` |
| Environment name | 空のまま |
| Allowed actions | `npm stage publish` だけ。`npm publish` は許さない |

### 2 回目から、公開するたびに

1. `command/package.json` の版の番号を上げ、`command/CHANGELOG.md` と `CHANGELOG.ja.md` に変更点を書いて、PR をマージする。
2. `main` のコミットに、`npm-v` と版の番号を付けたタグを付けて push する。

```powershell
git tag npm-v0.2.0 origin/main
```

```powershell
git push origin npm-v0.2.0
```

3. [GitHub Actions の Release npm](https://github.com/aztechaz357/zoomd/actions/workflows/release-npm.yml) が、テストを通してから npm に送る。まだ公開はされない。
4. npm の **Staged Packages** を開き、版を確かめて **Approve** を押す。**これで公開される。**
5. `npx zoomd@latest talk.md` を動かし、使えることを確かめる。

## 手元で、公開と同じものを見る

```powershell
npm run site
```

```powershell
npx vite preview
```

`npm run dev` では、文書のページは出ない。

## 困ったとき

- テストが失敗したときは公開されず、前の版が残る。直す PR を作る。
- 公開したものに誤りがあったときは、GitHub の PR の画面の **Revert** で取り消しの PR を作り、マージする。
- 公開の処理だけが失敗したときは、GitHub Actions で失敗した処理をやり直す。拡張機能なら、先に Trusted Publishing の登録を確かめる。公開済みの版は飛ばす。
- タグ・版の番号・変更履歴がそろっていないか、`main` にないコミットなら、拡張機能もコマンドも公開されない。PR で直し、新しいコミットにタグを付ける。
- GitHub Actions を使わずに拡張機能を公開するときは、管理画面の **New extension** から `vscode/zoomd.vsix` を上げる。
- 公開したコマンドの版に誤りがあったときは、直した版を公開し、古い版に `npm deprecate` で印を付ける。版を消せるのは 72 時間以内で、その後はダウンロードが少ないなどの条件が付く。
