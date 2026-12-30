<!-- spec/usdm/*.yaml と、コードの印から `npm run trace` で生成する。直接編集しない。 -->

# 要求仕様書（USDM） — Stextage

[English](requirements-spec.md) | **日本語**

要求 → 理由 → 説明 → 仕様の階層で書く。要求は「できること」、仕様は実装とテストで確かめられる粒度の振る舞いを表す。

- 原本: `spec/usdm/*.yaml`
- 関連文書: [仕様書](specification.ja.md)、[トレーサビリティマトリクス](traceability-matrix.ja.md)、[テスト仕様書](test-spec.ja.md)、[アーキテクチャ設計書](../../docs/design/architecture-design.ja.md)

## 一覧

| 要求グループ | 要求 | 仕様 | 状態 |
|---|---|---|---|
| [OPEN 文書を開く](#open) | 3 | 7 | 実装済 |
| [SCENE 見出しから場面を作る](#scene) | 3 | 14 | 実装済 |
| [CONTENT 場面の中身](#content) | 5 | 15 | 実装済 |
| [MOVE 発表中の移動](#move) | 5 | 15 | 実装済 |
| [GAME 選んで進む発表](#game) | 2 | 18 | 実装済 |
| [POINT 指す・強調する](#point) | 8 | 38 | 実装済 |
| [EXPORT 書き出し](#export) | 1 | 5 | 実装済 |
| [PLACE ほかの使い方](#place) | 5 | 20 | 実装済 |
| [PRIVACY ファイルを外へ送らない](#privacy) | 1 | 3 | 実装済 |
| [LANG 表示する言語](#lang) | 2 | 6 | 実装済 |
| [ARCH 構造と開発](#arch) | 2 | 7 | 実装済 |

<a id="open"></a>

## OPEN — 文書を開く

Markdown のファイルを、発表できる状態にする。

### REQ-OPEN-01 手元の Markdown を、そのまま発表にできること

| 区分 | ID | 内容 | 状態 |
|---|---|---|---|
| **要求** | **REQ-OPEN-01** | **手元の Markdown を、そのまま発表にできること** | ✅ 実装済 |
| 理由 |  | 専用のファイルや登録を用意しなくても、始められるようにするため |  |
| 仕様 | [SPEC-OPEN-001](specification.ja.md#spec-open-001) | ファイルの選択画面で選んだ Markdown（.md と .markdown）を開く |  |
| 仕様 | [SPEC-OPEN-002](specification.ja.md#spec-open-002) | 画面にドロップしたファイルかフォルダを開く |  |
| 仕様 | [SPEC-OPEN-003](specification.ja.md#spec-open-003) | フォルダに Markdown が 2 つ以上あれば、選べるようにする。node_modules と .git の中は見ない |  |
| 仕様 | [SPEC-OPEN-004](specification.ja.md#spec-open-004) | Markdown がないときと、表示する内容がないときは、そう知らせる |  |

### REQ-OPEN-02 ファイルを用意する前に、動きを見られること

| 区分 | ID | 内容 | 状態 |
|---|---|---|---|
| **要求** | **REQ-OPEN-02** | **ファイルを用意する前に、動きを見られること** | ✅ 実装済 |
| 理由 |  | ズームする発表は、文だけでは想像しにくいため |  |
| 仕様 | [SPEC-OPEN-005](specification.ja.md#spec-open-005) | ボタン 1 つで、用意した見本を開く |  |
| 仕様 | [SPEC-OPEN-007](specification.ja.md#spec-open-007) | 別のボタンで、応用の見本（選んで進む発表）を開く。URL に ?demo=game を付けると、すぐに開く。?demo=demo なら、はじめの見本を開く |  |

### REQ-OPEN-03 たくさんのタブの中から、Stextage を見分けられること

| 区分 | ID | 内容 | 状態 |
|---|---|---|---|
| **要求** | **REQ-OPEN-03** | **たくさんのタブの中から、Stextage を見分けられること** | ✅ 実装済 |
| 理由 |  | 発表の前は、多くのページを開いていることが多いため |  |
| 仕様 | [SPEC-OPEN-006](specification.ja.md#spec-open-006) | アプリ・文書・書き出したファイルのタブと、ノートの窓と、最初の画面に、Stextage のロゴを出す |  |

<a id="scene"></a>

## SCENE — 見出しから場面を作る

文書を場面に分け、1 枚の広い面に並べる。

| 定数 | 値 | 意味 |
|---|---|---|
| `pageHeight` | 540 px | 1 ページの高さの上限（拡大・縮小する前） |
| `childScale` | 0.32 倍 | 親の場面の中に置く場面の大きさ |

### REQ-SCENE-01 見出しを書くだけで、場面に分かれること

| 区分 | ID | 内容 | 状態 |
|---|---|---|---|
| **要求** | **REQ-SCENE-01** | **見出しを書くだけで、場面に分かれること** | ✅ 実装済 |
| 理由 |  | 新しい書き方を覚えなくても、今ある文書を使えるようにするため |  |
| 仕様 | [SPEC-SCENE-001](specification.ja.md#spec-scene-001) | 見出し 1 つを 1 場面にし、見出しの段に合わせて入れ子にする。コードの中の # は見出しとして扱わない |  |
| 仕様 | [SPEC-SCENE-002](specification.ja.md#spec-scene-002) | 最初の見出しより前の内容と、見出しのない文書も、場面として残す |  |
| 仕様 | [SPEC-SCENE-003](specification.ja.md#spec-scene-003) | 区切り線（---）で、場面の中のページを分ける。空のページは作らない |  |
| 仕様 | [SPEC-SCENE-004](specification.ja.md#spec-scene-004) | 高さが `pageHeight`（540 px）を超える内容は、ブロックの切れ目で次のページへ送る。見出しだけをページに残さない |  |
| 仕様 | [SPEC-SCENE-005](specification.ja.md#spec-scene-005) | 先頭の front matter は表示しない。title を文書の題名に使い、なければ最初の見出しを使う |  |
| 仕様 | [SPEC-SCENE-006](specification.ja.md#spec-scene-006) | 改行が CRLF でも、BOM が付いていても読める |  |

### REQ-SCENE-02 座標を書かなくても、見やすく並ぶこと

| 区分 | ID | 内容 | 状態 |
|---|---|---|---|
| **要求** | **REQ-SCENE-02** | **座標を書かなくても、見やすく並ぶこと** | ✅ 実装済 |
| 理由 |  | 手で並べると時間がかかり、文書を直すたびにやり直しになるため |  |
| 仕様 | [SPEC-SCENE-007](specification.ja.md#spec-scene-007) | # の題名を中央に大きく置き、## を周りに重ならないように並べる |  |
| 仕様 | [SPEC-SCENE-008](specification.ja.md#spec-scene-008) | さらに下の見出しは、親の場面の枠の中に、`childScale`（0.32 倍）倍に縮めて置く |  |
| 仕様 | [SPEC-SCENE-009](specification.ja.md#spec-scene-009) | 文書に書いた順に、場面とページをたどる |  |
| 仕様 | [SPEC-SCENE-010](specification.ja.md#spec-scene-010) | 同じ文書からは、いつも同じ配置になる |  |

### REQ-SCENE-03 長い表や一覧も、読める大きさで見せられること

| 区分 | ID | 内容 | 状態 |
|---|---|---|---|
| **要求** | **REQ-SCENE-03** | **長い表や一覧も、読める大きさで見せられること** | ✅ 実装済 |
| 理由 |  | 長い表や一覧を 1 画面に収めると、文字が小さくなるため |  |
| 仕様 | [SPEC-SCENE-011](specification.ja.md#spec-scene-011) | 高さが `pageHeight`（540 px）を超える表・一覧・コードは、行や項目の間で分ける。超えないものと、1 つの行や項目の中では分けない |  |
| 仕様 | [SPEC-SCENE-012](specification.ja.md#spec-scene-012) | 表の見出しの行を、続きのページにも出し、列の幅をそろえる。つながったセルのある表は分けない |  |
| 仕様 | [SPEC-SCENE-013](specification.ja.md#spec-scene-013) | 一覧の番号を、続きのページでも続ける |  |
| 仕様 | [SPEC-SCENE-014](specification.ja.md#spec-scene-014) | コードの色付けを、続きのページでも保つ |  |

<a id="content"></a>

## CONTENT — 場面の中身

図・画像・コード・リンク・数式・脚注・参考文献の見せ方。

| 定数 | 値 | 意味 |
|---|---|---|
| `figureZoom` | 4 times | クリックした図表を拡大する上限 |

### REQ-CONTENT-01 図・画像・コードも、そのまま見せられること

| 区分 | ID | 内容 | 状態 |
|---|---|---|---|
| **要求** | **REQ-CONTENT-01** | **図・画像・コードも、そのまま見せられること** | ✅ 実装済 |
| 理由 |  | 技術の文書は、これらを使って説明することが多いため |  |
| 仕様 | [SPEC-CONTENT-001](specification.ja.md#spec-content-001) | mermaid のコードを図にする。描けなければ、理由とコードを見せる |  |
| 仕様 | [SPEC-CONTENT-002](specification.ja.md#spec-content-002) | 開いたフォルダの中の画像を表示する。なければ、その場所を知らせる |  |
| 仕様 | [SPEC-CONTENT-003](specification.ja.md#spec-content-003) | コードに、言語に合わせた色を付ける |  |
| 仕様 | [SPEC-CONTENT-004](specification.ja.md#spec-content-004) | リンクは新しいタブで開き、発表を残す |  |

### REQ-CONTENT-02 人からもらった文書も、安全に開けること

| 区分 | ID | 内容 | 状態 |
|---|---|---|---|
| **要求** | **REQ-CONTENT-02** | **人からもらった文書も、安全に開けること** | ✅ 実装済 |
| 理由 |  | Markdown には HTML を書けるので、スクリプトも入れられるため |  |
| 仕様 | [SPEC-CONTENT-005](specification.ja.md#spec-content-005) | 文書の中のスクリプトは動かさない |  |

### REQ-CONTENT-04 TeX で書いた数式を、数式の形で見せられること

| 区分 | ID | 内容 | 状態 |
|---|---|---|---|
| **要求** | **REQ-CONTENT-04** | **TeX で書いた数式を、数式の形で見せられること** | ✅ 実装済 |
| 理由 |  | 論文や技術の文書は数式で説明し、TeX のままでは読みにくいため |  |
| 説明 |  | 数式は MathML にし、ブラウザが、パソコンにある数式用のフォントで描く。 |  |
| 仕様 | [SPEC-CONTENT-006](specification.ja.md#spec-content-006) | $...$ を行の中の数式、$$...$$ を独立した行の数式として表示する |  |
| 仕様 | [SPEC-CONTENT-007](specification.ja.md#spec-content-007) | $5 と $10 のような金額・\$・コードの中の $ は、数式として扱わない |  |
| 仕様 | [SPEC-CONTENT-008](specification.ja.md#spec-content-008) | 読み取れない数式は、理由と TeX の元の文字を見せる |  |
| 仕様 | [SPEC-CONTENT-009](specification.ja.md#spec-content-009) | 独立した行の数式がページの幅より広ければ、収まるまで縮める |  |

### REQ-CONTENT-05 脚注と参考文献を、いまの場面のまま読めること

| 区分 | ID | 内容 | 状態 |
|---|---|---|---|
| **要求** | **REQ-CONTENT-05** | **脚注と参考文献を、いまの場面のまま読めること** | ✅ 実装済 |
| 理由 |  | 文書の終わりまで見に行って戻ると、話の流れが途切れるため |  |
| 仕様 | [SPEC-CONTENT-010](specification.ja.md#spec-content-010) | [^名前] を、出てくる順に数えた脚注の番号にする。[^名前]: で書いた中身は、面の上には置かない |  |
| 仕様 | [SPEC-CONTENT-011](specification.ja.md#spec-content-011) | 本文の [1]・[1, 3]・[2-4] を、「参考文献」などの見出しの下にある、番号の付いた文献と結び付ける |  |
| 仕様 | [SPEC-CONTENT-012](specification.ja.md#spec-content-012) | 番号をクリックすると、脚注か文献をその場に出す。書き出したファイルでも使える。Esc・ほかの所のクリック・移動で閉じる |  |
| 仕様 | [SPEC-CONTENT-013](specification.ja.md#spec-content-013) | 対応する脚注や文献のない番号は、書いた文字のまま残す |  |

### REQ-CONTENT-03 論文も読みやすく見せられること

| 区分 | ID | 内容 | 状態 |
|---|---|---|---|
| **要求** | **REQ-CONTENT-03** | **論文も読みやすく見せられること** | ✅ 実装済 |
| 理由 |  | 論文には、近づいて見たい細かい図や表があるため |  |
| 仕様 | [SPEC-CONTENT-014](specification.ja.md#spec-content-014) | 画像・図・表をクリックすると、場面の `figureZoom`（4 times）倍までの大きさで、そこにズームする。もう一度のクリックか、Esc・0 で場面に戻る。書き出したファイルでも使える |  |
| 仕様 | [SPEC-CONTENT-015](specification.ja.md#spec-content-015) | リンクのクリック・図の強調を使っている間の図のクリック・ペンを使っている間のクリックでは、ズームしない |  |

<a id="move"></a>

## MOVE — 発表中の移動

面の上で、カメラを動かして見せる。

| 定数 | 値 | 意味 |
|---|---|---|
| `minTime` | 500 ms | 場面を移る時間の下限 |
| `maxTime` | 1800 ms | 場面を移る時間の上限 |
| `hideAfter` | 2500 ms | ボタンを隠すまでの時間 |
| `swipeTime` | 300 ms | スワイプとみなす時間の上限 |
| `swipeDistance` | 50 px | スワイプとみなす長さの下限 |

### REQ-MOVE-01 キー 1 つで、順に発表できること

| 区分 | ID | 内容 | 状態 |
|---|---|---|---|
| **要求** | **REQ-MOVE-01** | **キー 1 つで、順に発表できること** | ✅ 実装済 |
| 理由 |  | 話すことに集中できるようにするため |  |
| 仕様 | [SPEC-MOVE-001](specification.ja.md#spec-move-001) | キーで次か前の場面へ移り、その場面を画面に収める |  |
| 仕様 | [SPEC-MOVE-002](specification.ja.md#spec-move-002) | `minTime`（500 ms）から `maxTime`（1800 ms）の間で滑らかに移る。遠い場面へは、いったん引いてから寄る |  |
| 仕様 | [SPEC-MOVE-003](specification.ja.md#spec-move-003) | 最後の場面の次は全体を表示し、そこから前へ戻ると最後の場面へ移る。最初の場面より前と、全体の表示より先へは動かない |  |
| 仕様 | [SPEC-MOVE-004](specification.ja.md#spec-move-004) | 同じ場面のほかのページは薄くする |  |
| 仕様 | [SPEC-MOVE-005](specification.ja.md#spec-move-005) | 動きを減らす設定のパソコンでは、動かさずに切り替える |  |

### REQ-MOVE-02 全体と、いまの場所を、いつでも見せられること

| 区分 | ID | 内容 | 状態 |
|---|---|---|---|
| **要求** | **REQ-MOVE-02** | **全体と、いまの場所を、いつでも見せられること** | ✅ 実装済 |
| 理由 |  | 聞く人が、話の全体を見失わないようにするため |  |
| 仕様 | [SPEC-MOVE-006](specification.ja.md#spec-move-006) | キーで全体を表示し、クリックした場面へ移る |  |

### REQ-MOVE-03 順番から外れて、好きな所を見られること

| 区分 | ID | 内容 | 状態 |
|---|---|---|---|
| **要求** | **REQ-MOVE-03** | **順番から外れて、好きな所を見られること** | ✅ 実装済 |
| 理由 |  | 質問を受けて、細かい所や別の場面を見せることがあるため |  |
| 仕様 | [SPEC-MOVE-007](specification.ja.md#spec-move-007) | ドラッグした分だけ面が動く。リンクの上から始めても、リンクは開かない |  |
| 仕様 | [SPEC-MOVE-008](specification.ja.md#spec-move-008) | ホイールではマウスの位置を、+ と - では画面の中央を中心にズームする |  |
| 仕様 | [SPEC-MOVE-009](specification.ja.md#spec-move-009) | 0 か Esc でいまの場面に戻り、矢印キーで順番の続きに戻る |  |
| 仕様 | [SPEC-MOVE-010](specification.ja.md#spec-move-010) | 内容を見失わないように、動ける範囲とズームの範囲を限る |  |
| 仕様 | [SPEC-MOVE-011](specification.ja.md#spec-move-011) | Shift を押しながらドラッグすると、文字を選べる |  |

### REQ-MOVE-04 画面いっぱいに、内容だけを見せられること

| 区分 | ID | 内容 | 状態 |
|---|---|---|---|
| **要求** | **REQ-MOVE-04** | **画面いっぱいに、内容だけを見せられること** | ✅ 実装済 |
| 理由 |  | ボタンやブラウザの枠は、聞く人の気を散らすため |  |
| 仕様 | [SPEC-MOVE-012](specification.ja.md#spec-move-012) | F で全画面にし、もう一度押すと戻す |  |
| 仕様 | [SPEC-MOVE-013](specification.ja.md#spec-move-013) | マウスが `hideAfter`（2500 ms）止まったら、ボタンを隠す |  |
| 仕様 | [SPEC-MOVE-014](specification.ja.md#spec-move-014) | 使っている機能（全体・強調・図の強調・レーザー・ペン・ノート・全画面）のボタンを塗りつぶす。キーで切り替えたときも同じ |  |

### REQ-MOVE-05 スマホでも、場面を順に見られること

| 区分 | ID | 内容 | 状態 |
|---|---|---|---|
| **要求** | **REQ-MOVE-05** | **スマホでも、場面を順に見られること** | ✅ 実装済 |
| 理由 |  | スマホにはキーがなく、書き出した HTML にはボタンもないため |  |
| 仕様 | [SPEC-MOVE-015](specification.ja.md#spec-move-015) | 左へのスワイプで次へ、右へのスワイプで前へ進む。1 本の指で、`swipeTime`（300 ms）以内に `swipeDistance`（50 px）以上、横へ払ったらスワイプとみなし、ほかの動きでは面を動かす。2 本の指で拡大している間は、場面を変えない |  |

<a id="game"></a>

## GAME — 選んで進む発表

自分で選んで進み、選んだ結果を見せる。

### REQ-GAME-01 問いと選択肢と結果を Markdown に書き、選んで進められること

| 区分 | ID | 内容 | 状態 |
|---|---|---|---|
| **要求** | **REQ-GAME-01** | **問いと選択肢と結果を Markdown に書き、選んで進められること** | ✅ 実装済 |
| 理由 |  | 答えを順に聞くより、自分で選んだ結果を見るほうが、考えるきっかけになり、記憶にも残るため |  |
| 仕様 | [SPEC-GAME-001](specification.ja.md#spec-game-001) | 見出しの前に <!-- scene: alert -->（失敗）、<!-- scene: warn -->（進めるが、代償がある）、<!-- scene: clear -->（クリア）、<!-- scene: ending -->（話の終わり）のどれかがある文書で、すべての項目が見出しへのリンクで始まる一覧を、選択肢にする。どちらかがなければ、ふつうの発表として動く |  |
| 仕様 | [SPEC-GAME-002](specification.ja.md#spec-game-002) | 選択肢のクリックか、その番号のキーで、行き先の場面へ移る。→ は選択肢を順に目立たせ、Enter かスペースで決める |  |
| 仕様 | [SPEC-GAME-003](specification.ja.md#spec-game-003) | 失敗の場面では、行き先の指定がなければ → かボタンで問いに戻る。代償の場面には、進むボタンと選び直すボタンを出し、→ では進む。選択肢のないほかの場面では、行き先の指定がなければ、→ で、選択肢の結果ではない次の場面へ進み、なければ全体を表示する |  |
| 仕様 | [SPEC-GAME-004](specification.ja.md#spec-game-004) | ← で、書いた順の前ではなく、直前に見ていた場面へ戻る |  |
| 仕様 | [SPEC-GAME-005](specification.ja.md#spec-game-005) | 結果の場面は、着いたときに見た目を変える。色だけに頼らず見分けられるよう、種類ごとの印（✕・!・✓・⚑）を付ける。動きを減らす設定では、揺れや傾きや紙吹雪を出さない |  |
| 仕様 | [SPEC-GAME-008](specification.ja.md#spec-game-008) | 選択肢のある文書で、書き間違いなどの、ない種類が書いてあれば、使える種類と一緒にその場面で知らせる |  |
| 仕様 | [SPEC-GAME-009](specification.ja.md#spec-game-009) | 結末の場面で話が終わる。後ろに場面が書いてあっても、→ で全体を表示する。ボタンで、最後に選んだ問いに戻る |  |
| 仕様 | [SPEC-GAME-010](specification.ja.md#spec-game-010) | 場面の種類を書いた文書で、選択肢の一覧に、行き先の見出しがないリンクがあれば、一覧の上ですべて知らせる。見出しとの違いが記号や大文字だけなら、正しいリンクも出す |  |
| 仕様 | [SPEC-GAME-011](specification.ja.md#spec-game-011) | 選んでも学べることがない所を知らせる。どれを選んでも同じ場面へ進む一覧の上と、見出しのほかに何も書かれていない失敗の場面に出す。一覧の前に <!-- same --> と書いてあれば、わざとそうしたものとして、一覧の上には出さない |  |
| 仕様 | [SPEC-GAME-012](specification.ja.md#spec-game-012) | ブラウザ、書き出した HTML、VS Code で、選んで進める資料だけに切り替えを出す。通常モードは通常の配置で選択肢を本文に残し、全場面を原稿順に進む。どちらに切り替えても通った道を消して先頭に戻る。 |  |
| 仕様 | [SPEC-GAME-013](specification.ja.md#spec-game-013) | Markdown は従来どおり自動判定したモードで開く。書き出した HTML は、書き出したときのモードで開く。 |  |
| 仕様 | [SPEC-GAME-014](specification.ja.md#spec-game-014) | ゲームモードでは、選択肢のない通常・クリア・代償の場面で、見出し直前の <!-- next: #行き先 --> に従って進む。複数場面のループも地図に反映し、戻るときは通った道をたどる。通常モードでは原稿順に進む。 |  |
| 仕様 | [SPEC-GAME-015](specification.ja.md#spec-game-015) | 行き先がないか同じ場面を指すとき、または選択肢のある場面・結末で next を指定したときは、その場面で知らせ、従来の進み方を保つ。 |  |
| 仕様 | [SPEC-GAME-016](specification.ja.md#spec-game-016) | 選択肢のない失敗に有効な next があれば、失敗の演出を保ち、代償と同じ二つのボタンを出す。進むボタンと → は指定先へ、選び直すボタンは最後に選択した問いへ進む。 |  |
| 仕様 | [SPEC-GAME-017](specification.ja.md#spec-game-017) | next が使える場面で <!-- next: @retry --> を指定すると、通った道で最後に選択した問いに戻る。選択履歴がなければその場面で知らせ、標準動作に従う。← は直前に見た場面に戻る。 |  |

### REQ-GAME-02 話の全体を、地図として見られること

| 区分 | ID | 内容 | 状態 |
|---|---|---|---|
| **要求** | **REQ-GAME-02** | **話の全体を、地図として見られること** | ✅ 実装済 |
| 理由 |  | 通った道を振り返れ、急ぐ人はどの場面へも直接行けるようにするため |  |
| 仕様 | [SPEC-GAME-006](specification.ja.md#spec-game-006) | 場面をフローチャートのように、重ならないよう左から右へ並べる。進む道を真ん中に、代償の場面と結末をその上下に、失敗の場面をさらに外に置き、選択肢の言葉を付けた矢印で結ぶ |  |
| 仕様 | [SPEC-GAME-007](specification.ja.md#spec-game-007) | 通った矢印を目立たせ、まだ見ていない場面を薄くする。まだ見ていない結末は、題名も中身も見せず、? だけを出す |  |
| 仕様 | [SPEC-GAME-018](specification.ja.md#spec-game-018) | 通常の進行を実線、選び直しと @retry を破線で描く。共通のヒントから戻れる各問いへの道を示し、実際に通った道を目立たせる。 |  |

<a id="point"></a>

## POINT — 指す・強調する

聞く人に、どこを見ればよいかを示す。

| 定数 | 値 | 意味 |
|---|---|---|
| `trail` | 450 ms | 軌跡が消えるまでの時間 |

### REQ-POINT-01 話している所を指せること

| 区分 | ID | 内容 | 状態 |
|---|---|---|---|
| **要求** | **REQ-POINT-01** | **話している所を指せること** | ✅ 実装済 |
| 理由 |  | ふつうのマウスの矢印は、遠くから見えにくいため |  |
| 仕様 | [SPEC-POINT-001](specification.ja.md#spec-point-001) | L で、マウスの位置に光の点を出す・消す |  |
| 仕様 | [SPEC-POINT-002](specification.ja.md#spec-point-002) | 動かすと軌跡が残り、`trail`（450 ms）で消える |  |
| 仕様 | [SPEC-POINT-003](specification.ja.md#spec-point-003) | C で色を変え（赤・緑・青・ピンク）、次に開いたときも覚えている |  |
| 仕様 | [SPEC-POINT-004](specification.ja.md#spec-point-004) | 点を出したままでも、ほかの操作ができる |  |

### REQ-POINT-02 話している項目だけを、順に目立たせられること

| 区分 | ID | 内容 | 状態 |
|---|---|---|---|
| **要求** | **REQ-POINT-02** | **話している項目だけを、順に目立たせられること** | ✅ 実装済 |
| 理由 |  | すべてが同時に見えると、聞く人が先を読んでしまうため |  |
| 仕様 | [SPEC-POINT-005](specification.ja.md#spec-point-005) | S で強調を使う・やめる。最初は使わない |  |
| 仕様 | [SPEC-POINT-006](specification.ja.md#spec-point-006) | 使っている間は、段落と一覧の項目を順にたどり、最後まで進むと次の場面へ移る |  |
| 仕様 | [SPEC-POINT-007](specification.ja.md#spec-point-007) | いまの項目と見出しのほかを薄くする |  |
| 仕様 | [SPEC-POINT-008](specification.ja.md#spec-point-008) | 全体の表示と、自由に動かしている間は、すべて濃く見せる |  |

### REQ-POINT-03 面の上に書き込めること

| 区分 | ID | 内容 | 状態 |
|---|---|---|---|
| **要求** | **REQ-POINT-03** | **面の上に書き込めること** | ✅ 実装済 |
| 理由 |  | ペンタブレットで描きながら説明する人もいるため |  |
| 仕様 | [SPEC-POINT-022](specification.ja.md#spec-point-022) | W でペンを使う・やめる。使う間は、ドラッグで画面を動かす代わりに線を引き、クリックでリンクや場面へ移らない。キーでの移動とホイールのズームはできる。レーザーポインターとは同時に使わない |  |
| 仕様 | [SPEC-POINT-023](specification.ja.md#spec-point-023) | ペンタブレットでは、筆圧が強いほど線を太くする |  |
| 仕様 | [SPEC-POINT-024](specification.ja.md#spec-point-024) | 色を 4 つ（赤・青・緑・黄。C で変える）、太さを 3 つから選べ、次に開いたときも覚えている |  |
| 仕様 | [SPEC-POINT-025](specification.ja.md#spec-point-025) | 消しゴム（X か、ペンの消しゴム側）で、触れた線を 1 本ずつ消す。Z で、書いたことと消したことを 1 つずつ元に戻す。全部を一度に消すこともできる |  |
| 仕様 | [SPEC-POINT-026](specification.ja.md#spec-point-026) | 線は、移動やズームをしても書いた所に残り、文書を直しても書いた場面に付いていく |  |
| 仕様 | [SPEC-POINT-027](specification.ja.md#spec-point-027) | 書き出したファイルでもペンを使える。書いた線は、保存しなければ、発表を閉じると消える |  |

### REQ-POINT-04 聞く人に見えない発表者ノートを見られること

| 区分 | ID | 内容 | 状態 |
|---|---|---|---|
| **要求** | **REQ-POINT-04** | **聞く人に見えない発表者ノートを見られること** | ✅ 実装済 |
| 理由 |  | 話す内容を、すべて覚えなくても済むようにするため |  |
| 仕様 | [SPEC-POINT-009](specification.ja.md#spec-point-009) | <!-- note: 話す内容 --> を、書いたページのノートにする。聞く人の画面には出さない。ほかのコメントは使わない |  |
| 仕様 | [SPEC-POINT-010](specification.ja.md#spec-point-010) | P で別の窓を開き、いまのノート・次の場面・何番目か・経過時間を出し、発表に合わせて変える |  |
| 仕様 | [SPEC-POINT-011](specification.ja.md#spec-point-011) | ノートの窓のキーとボタンでも、発表を動かせる |  |
| 仕様 | [SPEC-POINT-012](specification.ja.md#spec-point-012) | 書き出したファイルには、ノートを入れない |  |
| 仕様 | [SPEC-POINT-013](specification.ja.md#spec-point-013) | ノートの文字の大きさを変えられ、次に開いたときも覚えている |  |

### REQ-POINT-05 図の中の話しているブロックだけを、目立たせられること

| 区分 | ID | 内容 | 状態 |
|---|---|---|---|
| **要求** | **REQ-POINT-05** | **図の中の話しているブロックだけを、目立たせられること** | ✅ 実装済 |
| 理由 |  | 図には要素が多く、どれの話か分かりにくいため。図は順番どおりに話すとは限らないので、文章の強調とは分ける |  |
| 仕様 | [SPEC-POINT-014](specification.ja.md#spec-point-014) | D で図の強調を使う・やめる。最初は使わない。文章の強調とは、同時に使わない |  |
| 仕様 | [SPEC-POINT-015](specification.ja.md#spec-point-015) | 使っている間は、ブロックを定義に書いた順にたどり、最後まで進むと次の場面へ移る。ブロックを見分けられない図は、全体で 1 つとする |  |
| 仕様 | [SPEC-POINT-016](specification.ja.md#spec-point-016) | 図のうち、いまのブロック・そこへ入る矢印・まとまりを囲む枠のほかを薄くする。図の外の文章は薄くしない |  |
| 仕様 | [SPEC-POINT-017](specification.ja.md#spec-point-017) | ブロックをクリックすると、そのブロックを強調する |  |
| 仕様 | [SPEC-POINT-018](specification.ja.md#spec-point-018) | シーケンス図では、メッセージとメモの 1 つずつをブロックとし、上から順にたどる。参加者と、まとまりを囲む枠は薄くしない |  |
| 仕様 | [SPEC-POINT-019](specification.ja.md#spec-point-019) | 状態遷移図では、入れ子の状態の枠も 1 つのブロックとし、中の状態の前にたどる。枠を強調するときは、中も濃く見せる。いまのブロックを含まない枠は薄くする |  |
| 仕様 | [SPEC-POINT-020](specification.ja.md#spec-point-020) | 矢印かその文字をクリックすると、矢印と両端のブロックを強調する。→ と ← は、クリックする前のブロックから続ける |  |
| 仕様 | [SPEC-POINT-021](specification.ja.md#spec-point-021) | 状態遷移図のメモを強調するときは、状態とつなぐ線も濃く見せる |  |

### REQ-POINT-06 面の上に、短い文字を書けること

| 区分 | ID | 内容 | 状態 |
|---|---|---|---|
| **要求** | **REQ-POINT-06** | **面の上に、短い文字を書けること** | ✅ 実装済 |
| 理由 |  | ペンを持たない人もいて、マウスで書いた文字は読みにくいため |  |
| 仕様 | [SPEC-POINT-028](specification.ja.md#spec-point-028) | T（かボタン）を押して面をクリックすると、そこに文字を書ける。Enter で改行し、Esc かほかの所のクリックで終える。書いた文字をクリックすると直せ、空にすると消える。打っている間は、キーで発表を動かさない |  |
| 仕様 | [SPEC-POINT-029](specification.ja.md#spec-point-029) | 文字は、選んだ色と、3 つの大きさで書く。線と同じように、消しゴム・元に戻す・全部消すが効き、書いた場面に付いていく |  |

### REQ-POINT-07 面の上に書いたものを、残せること

| 区分 | ID | 内容 | 状態 |
|---|---|---|---|
| **要求** | **REQ-POINT-07** | **面の上に書いたものを、残せること** | ✅ 実装済 |
| 理由 |  | 次の発表でまた使いたい書き込みもあるため |  |
| 仕様 | [SPEC-POINT-030](specification.ja.md#spec-point-030) | 「保存」ボタンで、線と文字を別のファイル（talk.md なら talk.ink.json）に残す。VS Code では文書の隣に書き、ブラウザ版ではダウンロードする。Markdown は変えない。書き出したファイルには、保存ボタンを出さない |  |
| 仕様 | [SPEC-POINT-031](specification.ja.md#spec-point-031) | そのファイルを文書と一緒に開くと、書いたものが同じ場面に戻る。読めないファイルのときは、そのことを知らせ、書いたものなしで開く |  |
| 仕様 | [SPEC-POINT-032](specification.ja.md#spec-point-032) | VS Code では、読めなかったファイルや、ほかで変わったファイルは、上書きする前に聞く |  |
| 仕様 | [SPEC-POINT-033](specification.ja.md#spec-point-033) | 面の上に何か書いてあるときに書き出すと、それを含めるかを聞く |  |

### REQ-POINT-08 話している所を、囲んで見せられること

| 区分 | ID | 内容 | 状態 |
|---|---|---|---|
| **要求** | **REQ-POINT-08** | **話している所を、囲んで見せられること** | ✅ 実装済 |
| 理由 |  | ペンで囲むと線が乱れ、発表のたびに描くことになるため |  |
| 仕様 | [SPEC-POINT-034](specification.ja.md#spec-point-034) | <!-- box --> を書くと、同じページのすぐ後のブロック（段落・数式・画像など）を囲む対象にする。印そのものは表示しない |  |
| 仕様 | [SPEC-POINT-035](specification.ja.md#spec-point-035) | ページを開いたときは、まだ囲まない。次へ進むたびに、書いた順に 1 つずつ線を引くように囲み、前の囲みは消す。最後まで進むと次の場面へ移る。前へ戻ると、逆にたどる |  |
| 仕様 | [SPEC-POINT-036](specification.ja.md#spec-point-036) | 囲みは中身の大きさに合わせ、文章の位置とページの分け方を変えない。動きを減らす設定では、すぐに出す |  |
| 仕様 | [SPEC-POINT-037](specification.ja.md#spec-point-037) | 強調か図の強調でたどる項目がページにあれば、その順番で進み、いまの項目に印があるときに囲む |  |
| 仕様 | [SPEC-POINT-038](specification.ja.md#spec-point-038) | 全体の表示と、自由に動かしている間は、囲まない |  |

<a id="export"></a>

## EXPORT — 書き出し

発表を、人に渡せるファイルにする。

| 定数 | 値 | 意味 |
|---|---|---|
| `guideTime` | 8000 ms | 操作の案内を出しておく時間 |

### REQ-EXPORT-01 発表を、1 つのファイルで人に渡せること

| 区分 | ID | 内容 | 状態 |
|---|---|---|---|
| **要求** | **REQ-EXPORT-01** | **発表を、1 つのファイルで人に渡せること** | ✅ 実装済 |
| 理由 |  | 何も入れなくても、ネットワークのない会場でも開けるようにするため |  |
| 説明 |  | Web 上の画像は埋め込まない。開くときに読み込む。 |  |
| 仕様 | [SPEC-EXPORT-001](specification.ja.md#spec-export-001) | 図・数式・手元の画像を入れた 1 つの HTML にし、ネットワークがなくても発表できる |  |
| 仕様 | [SPEC-EXPORT-002](specification.ja.md#spec-export-002) | 書き出したファイルでも、レーザーポインターと強調を使える |  |
| 仕様 | [SPEC-EXPORT-003](specification.ja.md#spec-export-003) | 書き出したときに使っていた強調を、書き出したファイルでも最初から使う。キーのないスマホでも、強調を使える |  |
| 仕様 | [SPEC-EXPORT-004](specification.ja.md#spec-export-004) | 書き出したファイルを開くと、`guideTime`（8000 ms）の間、主なキーの案内を出す。タッチ画面では、スワイプの案内を出す。ブラウザの表示言語が日本語なら日本語、ほかは英語にする |  |
| 仕様 | [SPEC-EXPORT-005](specification.ja.md#spec-export-005) | 書き出したファイルに、中で使っている部品のライセンスの全文を入れる |  |

<a id="place"></a>

## PLACE — ほかの使い方

ブラウザのページのほかで使う方法。

### REQ-PLACE-01 コマンドで開き、保存するたびに変化を見られること

| 区分 | ID | 内容 | 状態 |
|---|---|---|---|
| **要求** | **REQ-PLACE-01** | **コマンドで開き、保存するたびに変化を見られること** | ✅ 実装済 |
| 理由 |  | 直すたびにファイルを選び直すのは、手間がかかるため |  |
| 仕様 | [SPEC-PLACE-010](specification.ja.md#spec-place-010) | stextage talk.md で、発表をブラウザで開き、そのアドレスを出す。開けないファイルのときは、理由を出して終わる |  |
| 仕様 | [SPEC-PLACE-011](specification.ja.md#spec-place-011) | ファイルを保存するたびに、新しい内容に変える。いま見ている場面と、使っている機能は変えない |  |
| 仕様 | [SPEC-PLACE-012](specification.ja.md#spec-place-012) | コマンドを動かしたフォルダ（文書がその外なら、文書のあるフォルダ）の中の画像を表示し、ほかのファイルはブラウザに渡さない。talk.ink.json に保存した書き込みも戻す |  |
| 仕様 | [SPEC-PLACE-013](specification.ja.md#spec-place-013) | 発表を開けるのは、このパソコンだけにする。ほかの Web ページからは読めない |  |

### REQ-PLACE-04 コマンドで、HTML に書き出せること

| 区分 | ID | 内容 | 状態 |
|---|---|---|---|
| **要求** | **REQ-PLACE-04** | **コマンドで、HTML に書き出せること** | ✅ 実装済 |
| 理由 |  | 文書が変わるたびに、自動で作り直せるようにするため |  |
| 説明 |  | 図を描くのにブラウザが要るので、Chrome か Edge が入っていることが必要。 |  |
| 仕様 | [SPEC-PLACE-014](specification.ja.md#spec-place-014) | stextage talk.md --export talk.html で、ブラウザの窓を出さずに、書き出しのボタンと同じ HTML を作る。文書をまちがって上書きしないよう、.html か .htm で終わる名前だけを受け付ける |  |
| 仕様 | [SPEC-PLACE-015](specification.ja.md#spec-place-015) | talk.ink.json に保存した書き込みは、--with-ink を付けたときだけ含める。付けていなければ、含めなかったことを知らせる |  |
| 仕様 | [SPEC-PLACE-016](specification.ja.md#spec-place-016) | 表示できない画像や図があれば、知らせる。書き出せないときは、理由を出して、失敗として終わる |  |

### REQ-PLACE-02 VS Code の中で発表にできること

| 区分 | ID | 内容 | 状態 |
|---|---|---|---|
| **要求** | **REQ-PLACE-02** | **VS Code の中で発表にできること** | ✅ 実装済 |
| 理由 |  | Markdown を VS Code で書く人が多いため |  |
| 仕様 | [SPEC-PLACE-001](specification.ja.md#spec-place-001) | エディタの上のボタンかコマンドで、開いている Markdown を横に表示する |  |
| 仕様 | [SPEC-PLACE-002](specification.ja.md#spec-place-002) | 保存を待たずに、直した内容を反映する。いま見ている場面と、使っている機能は変えない |  |
| 仕様 | [SPEC-PLACE-003](specification.ja.md#spec-place-003) | ワークスペースのフォルダ（なければ文書のあるフォルダ）の中の画像を表示し、外のファイルは読まない |  |
| 仕様 | [SPEC-PLACE-004](specification.ja.md#spec-place-004) | 保存する場所を聞いて、HTML に書き出す |  |
| 仕様 | [SPEC-PLACE-005](specification.ja.md#spec-place-005) | 画面の言葉を、VS Code の表示言語に合わせる |  |
| 仕様 | [SPEC-PLACE-006](specification.ja.md#spec-place-006) | 発表の画面からは、外へ送れない。Web 上の画像だけは、元のサイトから読み込む |  |
| 仕様 | [SPEC-PLACE-009](specification.ja.md#spec-place-009) | P かボタンで、発表者ノートを別の窓に出す。その窓のキーとボタンでも発表を動かせ、発表を閉じるとノートも閉じる |  |
| 仕様 | [SPEC-PLACE-020](specification.ja.md#spec-place-020) | 引用・コード・キー（kbd）を、VS Code の配色テーマに関係なく、ブラウザと同じ色で出す |  |

### REQ-PLACE-03 場面と、エディタの中の見出しを行き来できること

| 区分 | ID | 内容 | 状態 |
|---|---|---|---|
| **要求** | **REQ-PLACE-03** | **場面と、エディタの中の見出しを行き来できること** | ✅ 実装済 |
| 理由 |  | 長い文書で、直す場所を探すのは手間がかかるため |  |
| 仕様 | [SPEC-PLACE-007](specification.ja.md#spec-place-007) | エディタのカーソルがある所の場面を開く。発表がもう開いていれば、同じボタンやコマンドでそこへ移る |  |
| 仕様 | [SPEC-PLACE-008](specification.ja.md#spec-place-008) | 発表の画面の E かボタンで、いまの場面を書いた行へ移る |  |

### REQ-PLACE-05 いま話している所の文章が、エディタの中で分かること

| 区分 | ID | 内容 | 状態 |
|---|---|---|---|
| **要求** | **REQ-PLACE-05** | **いま話している所の文章が、エディタの中で分かること** | ✅ 実装済 |
| 理由 |  | 発表や見直しの間に、画面に出ているものと元の文章を見比べたいため |  |
| 仕様 | [SPEC-PLACE-017](specification.ja.md#spec-place-017) | 同期（H かボタン）を使っている間、いまのページを書いた行をエディタで目立たせ、見える所まで動かす。強調を使っていれば、いまの段落か項目の行だけにする。囲みを出していれば、囲んだブロックの行だけにする。全体の表示では、何も目立たせない |  |
| 仕様 | [SPEC-PLACE-018](specification.ja.md#spec-place-018) | 図の強調を使っていれば、いまのブロックか矢印を書いた行を目立たせる。行を見分けられなければ、図の全体にする |  |
| 仕様 | [SPEC-PLACE-019](specification.ja.md#spec-place-019) | エディタで書いている間は、エディタを動かさない。文書が見えていなければ、発表を隠さない所に出す |  |

<a id="privacy"></a>

## PRIVACY — ファイルを外へ送らない

すべてを、ブラウザの中だけで行う。

### REQ-PRIVACY-01 外に出せない文書も、安心して開けること

| 区分 | ID | 内容 | 状態 |
|---|---|---|---|
| **要求** | **REQ-PRIVACY-01** | **外に出せない文書も、安心して開けること** | ✅ 実装済 |
| 理由 |  | 発表には、まだ公開していない内容が入ることが多いため |  |
| 説明 |  | 文書に書かれた Web 上の画像は、元のサイトから読み込む。 |  |
| 仕様 | [SPEC-PRIVACY-001](specification.ja.md#spec-privacy-001) | 開いてから書き出すまで、外へ何も送らない |  |
| 仕様 | [SPEC-PRIVACY-002](specification.ja.md#spec-privacy-002) | 公開しているページでは、外への送信を CSP でも止める |  |
| 仕様 | [SPEC-PRIVACY-003](specification.ja.md#spec-privacy-003) | 最初の画面で、ファイルを外へ送らないことを示す |  |

<a id="lang"></a>

## LANG — 表示する言語

画面と文書を、英語と日本語で出す。

### REQ-LANG-01 英語と日本語の利用者が、それぞれの言語で使えること

| 区分 | ID | 内容 | 状態 |
|---|---|---|---|
| **要求** | **REQ-LANG-01** | **英語と日本語の利用者が、それぞれの言語で使えること** | ✅ 実装済 |
| 理由 |  | 世界中の人に使ってもらうため |  |
| 仕様 | [SPEC-LANG-001](specification.ja.md#spec-lang-001) | URL の指定（?lang=en と ?lang=ja）、前に選んだ言語、ブラウザの表示言語の順に見て決める。日本語のほかは英語にする |  |
| 仕様 | [SPEC-LANG-002](specification.ja.md#spec-lang-002) | 最初の画面のリンクで切り替え、選んだ言語を覚える。URL での指定は覚えない |  |
| 仕様 | [SPEC-LANG-003](specification.ja.md#spec-lang-003) | ボタン・知らせ・見本を、すべて選んだ言語で出す。片方を書き忘れたら、検査を失敗させる |  |
| 仕様 | [SPEC-LANG-006](specification.ja.md#spec-lang-006) | 発表と書き出したファイルに、文書の言語を付ける |  |

### REQ-LANG-02 文書を、英語でも日本語でも読めること

| 区分 | ID | 内容 | 状態 |
|---|---|---|---|
| **要求** | **REQ-LANG-02** | **文書を、英語でも日本語でも読めること** | ✅ 実装済 |
| 理由 |  | Stextage を見つけた人が、動きや確かめ方を知れるようにするため |  |
| 説明 |  | カバレッジの画面と、テストコードの中の名前は対象にしない。 |  |
| 仕様 | [SPEC-LANG-004](specification.ja.md#spec-lang-004) | 文書のどのページにも、もう一方の言語の同じページへのリンクがある。最初の画面からは、同じ言語の文書へ進める |  |
| 仕様 | [SPEC-LANG-005](specification.ja.md#spec-lang-005) | 要求・仕様・テストの名前と、手で書く文書の、片方の言語が欠けていたら、つながりの検査を失敗させる |  |

<a id="arch"></a>

## ARCH — 構造と開発

変更しやすさを保つための制約。

### REQ-ARCH-01 計算と再生の部分を、ほかの場所でも使えること

| 区分 | ID | 内容 | 状態 |
|---|---|---|---|
| **要求** | **REQ-ARCH-01** | **計算と再生の部分を、ほかの場所でも使えること** | ✅ 実装済 |
| 理由 |  | 書き出したファイルと VS Code の拡張機能も、同じ再生のプログラムを使うため |  |
| 仕様 | [SPEC-ARCH-001](specification.ja.md#spec-arch-001) | 層の依存は、設計書 4.2 の向きだけにする | 制約 |

### REQ-ARCH-02 要求・仕様・実装・テストのつながりを、いつでも追えること

| 区分 | ID | 内容 | 状態 |
|---|---|---|---|
| **要求** | **REQ-ARCH-02** | **要求・仕様・実装・テストのつながりを、いつでも追えること** | ✅ 実装済 |
| 理由 |  | 確かめていない仕様や、目的の分からないテストに気づけるようにするため |  |
| 仕様 | [SPEC-ARCH-002](specification.ja.md#spec-arch-002) | つながりの抜けと食い違いを見つけたら、失敗させる |  |
| 仕様 | [SPEC-ARCH-003](specification.ja.md#spec-arch-003) | 文書とカバレッジを、1 つのサイトからたどれる |  |
| 仕様 | [SPEC-ARCH-004](specification.ja.md#spec-arch-004) | マトリクスで、仕様ごとに実装しているファイルも分かる |  |
| 仕様 | [SPEC-ARCH-005](specification.ja.md#spec-arch-005) | リンクから、コードの行とテストの行へ移れ、テストの結果も分かる |  |
| 仕様 | [SPEC-ARCH-006](specification.ja.md#spec-arch-006) | サイトを開くと、アプリが最初に出る。文書の概要からは、すべての文書とアプリへ進める |  |
| 仕様 | [SPEC-ARCH-007](specification.ja.md#spec-arch-007) | 拡張機能は、タグ・版の番号・英日の変更履歴がそろったときだけ公開する |  |
