<img src="src/app/icon.svg" alt="" width="96" height="96">

# zoomd

[English](README.md) | 日本語

> Spatial, zooming presentations from Markdown.

Markdown のファイルを、広い 1 枚の面をズームと移動でたどる発表にする、ブラウザのアプリです。座標は書かなくてよく、見出しの階層から自動で並べます。

**使う: https://aztechaz357.github.io/zoomd/?lang=ja**

![Markdown が 1 枚の広い面になり、場面に寄って項目を 1 つずつ強調し、図へ移ってレーザーポインターで指し、最後に全体を見せる様子](docs/images/demo.ja.gif)

## ファイルは、外へ送りません

読み込みから書き出しまで、ブラウザの中だけで行います。公開しているページでは、外への送信を CSP（ブラウザの仕組み）でも止めています。文書が Web 上の画像を使っているときだけ、その画像を元のサイトから読み込みます。

## 使い方

上の URL を開きます。手元で動かすときは、次のようにします。

```sh
npm install
npm run dev
```

表示された URL を Chrome などで開き、Markdown のファイルをドロップします。手元の画像を使っている文書は、画像ごとフォルダをドロップします。

| キー | 動き |
| --- | --- |
| → ↓ / スペース / Enter / PageDown | 次の場面へ（最後の場面の次は、全体の表示） |
| ← ↑ / Shift + スペース / PageUp | 前の場面へ |
| Home / End | 最初 / 最後の場面へ |
| O / Esc | 全体の表示と、いまの場面を切り替える（全体では、クリックした場面へ移る） |
| ドラッグ | 自由に動かす |
| ホイール、+ / − | 寄る・引く（ホイールは、マウスの位置を中心にズームする） |
| 自由に動かした後の 0 / Esc | いまの場面に戻る |
| Shift + ドラッグ、ダブルクリック | 文字を選ぶ |
| S | 強調を使う・やめる。使う間は、→ で段落や一覧の項目を 1 つずつ濃く見せ、ほかを薄くする |
| D | 図の強調を使う・やめる。使う間は、→ かブロックのクリックで、Mermaid の図のブロックとそこへ入る矢印を濃く見せ、図のほかの部分を薄くする |
| L | レーザーポインターを出す・消す |
| C（レーザーを出している間） | 色を赤・緑・青・ピンクの順に変える |
| W | ペンを使う・やめる。使う間は、ドラッグで面の上に書ける。ペンタブレットでは、筆圧で太さが変わる |
| T | 文字を書く。面をクリックして打つ。Enter で改行、Esc で終わる。書いた文字は、クリックで直せる |
| C / X / Z（ペンを使っている間） | 色を変える / 消しゴムを使う / 元に戻す |
| P | 発表者ノートの窓を開く・閉じる |
| F | 全画面 |

「HTML に書き出す」を押すと、発表を 1 つの HTML ファイルにします。Web 上の画像を除き、ネットワークがなくても開けます。

画面は、ブラウザの表示言語が日本語なら日本語、それ以外は英語で出ます。最初の画面の右上で切り替えられ、`?lang=en` や `?lang=ja` を付けた URL でも指定できます。

## VS Code の拡張機能

編集中の Markdown を、エディタの横に発表として出し、直した内容をすぐに反映します。

[Marketplace の zoomd](https://marketplace.visualstudio.com/items?itemName=aztechaz357.zoomd) から入れるか、VS Code の拡張機能の画面で「zoomd」を検索して入れます。

Markdown を開き、エディタの上の「zoomd で開く」を押します。くわしくは、[拡張機能の説明](vscode/README.ja.md)にあります。

## Markdown の書き方

- 見出し 1 つが 1 場面です。いちばん浅い見出しが中央に大きく、その下の見出しが周りに、さらに下の見出しは場面の中に小さく置かれます。
- `---` で、同じ場面の中のページを分けます。1 画面に収まらない内容は、自動でもページに分かれます。
- 先頭の front matter は表示しません。`title` は文書の題名に、`lang`（`ja` など）は文書の言語に使います。
- `<!-- note: 話す内容 -->` は、その場面の発表者ノートになります。P キーで開く別の窓にだけ出て、聞く人の画面と、書き出した HTML には入りません。
- ` ```mermaid ` のコードは、図として表示します。フローチャート・状態遷移図・クラス図・ER 図はブロックを、シーケンス図はメッセージとメモを、D キーで 1 つずつ強調できます。矢印は、クリックで選べます。

例: [examples/demo.ja.md](examples/demo.ja.md)

## 開発

文書: [要求仕様書・設計書・テスト仕様書など](https://aztechaz357.github.io/zoomd/docs/ja/)

| コマンド | 内容 |
| --- | --- |
| `npm run check` | 書式と書き方の検査 |
| `npm run typecheck` | 型の検査 |
| `npm test` | 解析・配置・カメラの計算のテスト |
| `npm run e2e` | Chrome での操作のテスト |
| `npm run vscode` | VS Code の拡張機能を `vscode/zoomd.vsix` に作る |
| `npm run e2e:vscode` | 本物の VS Code での、拡張機能のテスト |
| `npm run build` | `dist/` に作る |
| `npm run demo` | 先頭のデモを撮り直す（[ffmpeg](https://ffmpeg.org/) が要る） |
| `npm run demo:vscode` | 拡張機能のデモを、本物の VS Code で撮り直す（ffmpeg と、日本語の言語パックが要る） |
| `npm run logo` | `src/app/icon.svg` から、PNG の画像を作り直す |
| `npm run trace` | 要求仕様書・テスト仕様書などを、`spec/usdm/*.yaml` とコードの印から作り直す |
| `npm run site` | アプリと文書を、公開するものと同じ形で `dist/` に作る |

PR と `main` への push で、これらを GitHub でも動かします。`main` で通ると、GitHub Pages に公開します。

- `src/core`: Markdown の解析、面への配置、カメラの計算。画面に依存しません。
- `src/viewer`: 発表の再生。アプリと、書き出した HTML の両方で使います。
- `src/app`: ファイルを選ぶ画面、HTML への変換、書き出し。
- `src/vscode`: VS Code の拡張機能。

## ライセンス

[MIT](LICENSE)
