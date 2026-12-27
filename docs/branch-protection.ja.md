# main の保護と鍵の管理

[English](branch-protection.md) | **日本語**

`main` を守る決まりと、鍵の置き場所、困ったときの戻し方。設定の変更はリポジトリの持ち主が行う。

## 保護の内容

GitHub の[ルールセット](https://github.com/aztechaz357/stextage/rules/30601994)「main の保護」で守る。持ち主も例外にしない。

| ルール | 内容 |
|---|---|
| PR が必須 | `main` に直接 push できない。必要な承認は 0 件（自分の PR は自分で承認できないため） |
| テストが必須 | GitHub Actions の `test` が成功するまで、マージできない |
| 強制 push の禁止 | `main` の履歴を書き換えられない |
| 削除の禁止 | `main` を消せない |

`.github/workflows/ci.yml` の処理の名前 `test` を変えるときは、ルールセットの名前も変える。違ったままだと、どの PR もマージできない。

公開の前にも、`main` でもう一度テストを動かし、通ったものだけを公開する。

## 保護を止めるとき

PR では直せないときだけにし、直したらすぐに戻す。画面では、リポジトリの **Settings → Rules → Rulesets** で切り替える。

コマンドで止めるとき:

```powershell
gh api -X PUT repos/aztechaz357/stextage/rulesets/30601994 -f enforcement=disabled
```

元に戻すとき:

```powershell
gh api -X PUT repos/aztechaz357/stextage/rulesets/30601994 -f enforcement=active
```

効いているルールを確かめるとき（4 つ出ればよい）:

```powershell
gh api repos/aztechaz357/stextage/rules/branches/main --jq '.[].type'
```

## 鍵の管理

**今は、管理する鍵がない。** GitHub Pages への公開は、GitHub Actions がその場で受け取る短い期限の許可（OIDC）で行う。

鍵が必要になったときは、次のように置き場所を決める。

```mermaid
flowchart TD
  A[鍵が要りそう] --> B{鍵なしの方法がある?}
  B -->|ある| C[OIDC や gh のログインを使う]
  B -->|ない| D[権限と期限を最小にして作る]
  D --> E{どこで使う?}
  E -->|手元| F[.env に書く]
  E -->|GitHub Actions| G[Actions のシークレットに登録する]
  F --> H[控えをパスワード管理アプリに残す]
  G --> H
```

`.env` は `.gitignore` に入っているので、コミットされない。鍵の値は、Issue・PR・チャットにも書かない。

## 困ったとき

| 起きたこと | すること |
|---|---|
| 誤った変更をマージした | PR の画面の **Revert** で取り消しの PR を作り、マージする |
| 鍵が漏れたかもしれない | 履歴から消すより先に、発行元で無効にする。使われた形跡を調べ、新しい鍵を作る |
| `main` への直接の push が断られた | そのコミットを feature ブランチに移して PR を作る |
