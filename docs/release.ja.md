# 公開のしかた

[English](release.md) | **日本語**

`main` にマージすると、自動で公開される。手で行う作業はない。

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

Marketplace には、まだ出していない。`npm run vscode` で `vscode/zoomd.vsix` ができる。GitHub Actions でも、実行ごとに `zoomd-vsix` として残る。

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
- 公開の処理だけが失敗したときは、GitHub Actions で失敗した処理をやり直す。
