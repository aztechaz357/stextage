# zoomd

[English](README.md) | **日本語**

Markdown のファイルを、1 枚の広い面をズームでたどる発表にします。いつものエディタで書くと、保存するたびに、ブラウザの発表が変わります。

![場面にズームし、項目を 1 つずつ強調し、図へ移り、全体に戻る様子](https://raw.githubusercontent.com/aztechaz357/zoomd/main/docs/images/demo.ja.gif)

## 使い始める

[Node.js](https://nodejs.org/) 22 以上が要ります。

```sh
npx zoomd talk.md
```

ブラウザで発表が開きます。→ で次の場面へ、O で全体を表示します。終わるときは、ターミナルで Ctrl+C を押します。

よく使うときは、`npm install --global zoomd` で入れて、`zoomd talk.md` で開けます。

## できること

- **めくらずに、ズームします。** 見出し 1 つが 1 場面になり、下の見出しは親の場面の中に入ります。
- **保存すると変わります。** いま見ている場面は、そのまま残ります。
- **Mermaid の図と、手元の画像を表示します。** コマンドを動かしたフォルダの中の画像が、そのまま出ます。
- **話すのを助けます。** 強調・レーザーポインター・ペン・発表者ノートを使えます。
- **1 つの HTML に書き出せます。** zoomd がなくても、どのブラウザでも開けます。

## HTML に書き出す

```sh
npx zoomd talk.md --export talk.html
```

窓は開きません。パソコンに入っている Chrome か Edge を使います。`talk.html` がもうあれば、置き換えます。

## オプション

| オプション | 内容 |
| --- | --- |
| `--port <番号>` | 使うポート。書かなければ、空いているもの |
| `--no-open` | ブラウザを開かず、アドレスだけを出す |
| `--export <ファイル.html>` | 発表を 1 つの HTML に書き出して終わる |
| `--with-ink` | `--export` のときに、面の上に書いて `talk.ink.json` に保存したものも含める |
| `--help` | 使い方を出す |
| `--version` | 版を出す |

書き出しに別のブラウザを使うときは、環境変数 `ZOOMD_BROWSER` にパスを入れます。

## ファイルは、外へ送りません

すべてをパソコンの中だけで行い、アドレスを開けるのもそのパソコンだけです。文書に Web 上の画像があるときだけ、その画像を元のサイトから読み込みます。

## もっと知る

- [キーと、Markdown の書き方](https://github.com/aztechaz357/zoomd/blob/main/README.ja.md)
- [VS Code の拡張機能](https://marketplace.visualstudio.com/items?itemName=aztechaz357.zoomd)
- [変更履歴](https://github.com/aztechaz357/zoomd/blob/main/command/CHANGELOG.ja.md)
- [問題を知らせる](https://github.com/aztechaz357/zoomd/issues)
