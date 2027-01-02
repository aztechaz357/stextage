<!-- spec/usdm/*.yaml と、コードの印から `npm run trace` で生成する。直接編集しない。 -->

# 仕様書 — Stextage

[English](specification.md) | **日本語**

[要求仕様書（USDM）](requirements-spec.ja.md)の仕様を 1 件ずつ取り出し、上位の要求・種別・検証の方法をまとめる。

- **種別**: 「機能」は、実装とテストの両方が必要。「制約」は構造や性質の決まりで、テストだけが必要
- **検証**: 確かめているテストの ID の数。レベルの意味は[テスト設計書](../../docs/design/test-design.ja.md)にある

## 定数

| 名前 | 値 | 単位 | 内容 | グループ |
|---|---|---|---|---|
| `pageHeight` | 540 | px | 1 ページの高さの上限（拡大・縮小する前） | SCENE |
| `childScale` | 0.32 | 倍 | 親の場面の中に置く場面の大きさ | SCENE |
| `figureZoom` | 4 | times | クリックした図表を拡大する上限 | CONTENT |
| `minTime` | 500 | ms | 場面を移る時間の下限 | MOVE |
| `maxTime` | 1800 | ms | 場面を移る時間の上限 | MOVE |
| `hideAfter` | 2500 | ms | ボタンを隠すまでの時間 | MOVE |
| `swipeTime` | 300 | ms | スワイプとみなす時間の上限 | MOVE |
| `swipeDistance` | 50 | px | スワイプとみなす長さの下限 | MOVE |
| `trail` | 450 | ms | 軌跡が消えるまでの時間 | POINT |
| `guideTime` | 8000 | ms | 操作の案内を出しておく時間 | EXPORT |

## OPEN — 文書を開く

| 仕様 | 内容 | 上位の要求 | 種別 | 検証 | 状態 |
|---|---|---|---|---|---|
| <a id="spec-open-001"></a>**[SPEC-OPEN-001](traceability-matrix.ja.md#spec-open-001)** | ファイルの選択画面で選んだ Markdown（.md と .markdown）を開く | [REQ-OPEN-01](requirements-spec.ja.md#open) | 機能 | UT 1、ST 1 | ✅ 実装済 |
| <a id="spec-open-002"></a>**[SPEC-OPEN-002](traceability-matrix.ja.md#spec-open-002)** | 画面にドロップしたファイルかフォルダを開く | [REQ-OPEN-01](requirements-spec.ja.md#open) | 機能 | ST 1 | ✅ 実装済 |
| <a id="spec-open-003"></a>**[SPEC-OPEN-003](traceability-matrix.ja.md#spec-open-003)** | フォルダに Markdown が 2 つ以上あれば、選べるようにする。node_modules と .git の中は見ない | [REQ-OPEN-01](requirements-spec.ja.md#open) | 機能 | UT 1、ST 1 | ✅ 実装済 |
| <a id="spec-open-004"></a>**[SPEC-OPEN-004](traceability-matrix.ja.md#spec-open-004)** | Markdown がないときと、表示する内容がないときは、そう知らせる | [REQ-OPEN-01](requirements-spec.ja.md#open) | 機能 | ST 2 | ✅ 実装済 |
| <a id="spec-open-005"></a>**[SPEC-OPEN-005](traceability-matrix.ja.md#spec-open-005)** | ボタン 1 つで、用意した見本を開く | [REQ-OPEN-02](requirements-spec.ja.md#open) | 機能 | ST 1 | ✅ 実装済 |
| <a id="spec-open-007"></a>**[SPEC-OPEN-007](traceability-matrix.ja.md#spec-open-007)** | 見本の一覧から、応用の見本（選んで進む発表）を開く。URL に ?demo=game を付けると、すぐに開く。?demo=demo なら、はじめの見本を開く | [REQ-OPEN-02](requirements-spec.ja.md#open) | 機能 | ST 1 | ✅ 実装済 |
| <a id="spec-open-008"></a>**[SPEC-OPEN-008](traceability-matrix.ja.md#spec-open-008)** | 最初の画面に、選んで進む見本を 4 つ並べ、それぞれに名前、1 行の説明、遊ぶボタン、GitHub にある元の Markdown へのリンクを付ける。遊ぶ見本もリンク先も、選んでいる言語のものにする。見本を閉じると一覧に戻る | [REQ-OPEN-02](requirements-spec.ja.md#open) | 機能 | ST 2 | ✅ 実装済 |
| <a id="spec-open-009"></a>**[SPEC-OPEN-009](traceability-matrix.ja.md#spec-open-009)** | URL に ?demo=next、?demo=game-state、?demo=five-questions を付けると、その見本をすぐに開く。ない名前なら、最初の画面を出す | [REQ-OPEN-02](requirements-spec.ja.md#open) | 機能 | ST 1 | ✅ 実装済 |
| <a id="spec-open-006"></a>**[SPEC-OPEN-006](traceability-matrix.ja.md#spec-open-006)** | アプリ・文書・書き出したファイルのタブと、ノートの窓と、最初の画面に、Stextage のロゴを出す | [REQ-OPEN-03](requirements-spec.ja.md#open) | 機能 | UT 1、ST 2 | ✅ 実装済 |

## SCENE — 見出しから場面を作る

| 仕様 | 内容 | 上位の要求 | 種別 | 検証 | 状態 |
|---|---|---|---|---|---|
| <a id="spec-scene-001"></a>**[SPEC-SCENE-001](traceability-matrix.ja.md#spec-scene-001)** | 見出し 1 つを 1 場面にし、見出しの段に合わせて入れ子にする。コードの中の # は見出しとして扱わない | [REQ-SCENE-01](requirements-spec.ja.md#scene) | 機能 | UT 1 | ✅ 実装済 |
| <a id="spec-scene-002"></a>**[SPEC-SCENE-002](traceability-matrix.ja.md#spec-scene-002)** | 最初の見出しより前の内容と、見出しのない文書も、場面として残す | [REQ-SCENE-01](requirements-spec.ja.md#scene) | 機能 | UT 1 | ✅ 実装済 |
| <a id="spec-scene-003"></a>**[SPEC-SCENE-003](traceability-matrix.ja.md#spec-scene-003)** | 区切り線（---）で、場面の中のページを分ける。空のページは作らない | [REQ-SCENE-01](requirements-spec.ja.md#scene) | 機能 | UT 1 | ✅ 実装済 |
| <a id="spec-scene-004"></a>**[SPEC-SCENE-004](traceability-matrix.ja.md#spec-scene-004)** | 高さが `pageHeight`（540 px）を超える内容は、ブロックの切れ目で次のページへ送る。見出しだけをページに残さない | [REQ-SCENE-01](requirements-spec.ja.md#scene) | 機能 | UT 1 | ✅ 実装済 |
| <a id="spec-scene-005"></a>**[SPEC-SCENE-005](traceability-matrix.ja.md#spec-scene-005)** | 先頭の front matter は表示しない。title を文書の題名に使い、なければ最初の見出しを使う | [REQ-SCENE-01](requirements-spec.ja.md#scene) | 機能 | UT 1 | ✅ 実装済 |
| <a id="spec-scene-006"></a>**[SPEC-SCENE-006](traceability-matrix.ja.md#spec-scene-006)** | 改行が CRLF でも、BOM が付いていても読める | [REQ-SCENE-01](requirements-spec.ja.md#scene) | 機能 | UT 1 | ✅ 実装済 |
| <a id="spec-scene-007"></a>**[SPEC-SCENE-007](traceability-matrix.ja.md#spec-scene-007)** | # の題名を中央に大きく置き、## を周りに重ならないように並べる | [REQ-SCENE-02](requirements-spec.ja.md#scene) | 機能 | UT 1 | ✅ 実装済 |
| <a id="spec-scene-008"></a>**[SPEC-SCENE-008](traceability-matrix.ja.md#spec-scene-008)** | さらに下の見出しは、親の場面の枠の中に、`childScale`（0.32 倍）倍に縮めて置く | [REQ-SCENE-02](requirements-spec.ja.md#scene) | 機能 | UT 1 | ✅ 実装済 |
| <a id="spec-scene-009"></a>**[SPEC-SCENE-009](traceability-matrix.ja.md#spec-scene-009)** | 文書に書いた順に、場面とページをたどる | [REQ-SCENE-02](requirements-spec.ja.md#scene) | 機能 | UT 1 | ✅ 実装済 |
| <a id="spec-scene-010"></a>**[SPEC-SCENE-010](traceability-matrix.ja.md#spec-scene-010)** | 同じ文書からは、いつも同じ配置になる | [REQ-SCENE-02](requirements-spec.ja.md#scene) | 機能 | UT 1 | ✅ 実装済 |
| <a id="spec-scene-011"></a>**[SPEC-SCENE-011](traceability-matrix.ja.md#spec-scene-011)** | 高さが `pageHeight`（540 px）を超える表・一覧・コードは、行や項目の間で分ける。超えないものと、1 つの行や項目の中では分けない | [REQ-SCENE-03](requirements-spec.ja.md#scene) | 機能 | ST 4 | ✅ 実装済 |
| <a id="spec-scene-012"></a>**[SPEC-SCENE-012](traceability-matrix.ja.md#spec-scene-012)** | 表の見出しの行を、続きのページにも出し、列の幅をそろえる。つながったセルのある表は分けない | [REQ-SCENE-03](requirements-spec.ja.md#scene) | 機能 | ST 1 | ✅ 実装済 |
| <a id="spec-scene-013"></a>**[SPEC-SCENE-013](traceability-matrix.ja.md#spec-scene-013)** | 一覧の番号を、続きのページでも続ける | [REQ-SCENE-03](requirements-spec.ja.md#scene) | 機能 | ST 1 | ✅ 実装済 |
| <a id="spec-scene-014"></a>**[SPEC-SCENE-014](traceability-matrix.ja.md#spec-scene-014)** | コードの色付けを、続きのページでも保つ | [REQ-SCENE-03](requirements-spec.ja.md#scene) | 機能 | ST 1 | ✅ 実装済 |

## CONTENT — 場面の中身

| 仕様 | 内容 | 上位の要求 | 種別 | 検証 | 状態 |
|---|---|---|---|---|---|
| <a id="spec-content-001"></a>**[SPEC-CONTENT-001](traceability-matrix.ja.md#spec-content-001)** | mermaid のコードを図にする。描けなければ、理由とコードを見せる | [REQ-CONTENT-01](requirements-spec.ja.md#content) | 機能 | ST 1 | ✅ 実装済 |
| <a id="spec-content-002"></a>**[SPEC-CONTENT-002](traceability-matrix.ja.md#spec-content-002)** | 開いたフォルダの中の画像を表示する。なければ、その場所を知らせる | [REQ-CONTENT-01](requirements-spec.ja.md#content) | 機能 | UT 1、ST 1 | ✅ 実装済 |
| <a id="spec-content-003"></a>**[SPEC-CONTENT-003](traceability-matrix.ja.md#spec-content-003)** | コードに、言語に合わせた色を付ける | [REQ-CONTENT-01](requirements-spec.ja.md#content) | 機能 | ST 1 | ✅ 実装済 |
| <a id="spec-content-004"></a>**[SPEC-CONTENT-004](traceability-matrix.ja.md#spec-content-004)** | リンクは新しいタブで開き、発表を残す | [REQ-CONTENT-01](requirements-spec.ja.md#content) | 機能 | ST 1 | ✅ 実装済 |
| <a id="spec-content-005"></a>**[SPEC-CONTENT-005](traceability-matrix.ja.md#spec-content-005)** | 文書の中のスクリプトは動かさない | [REQ-CONTENT-02](requirements-spec.ja.md#content) | 機能 | ST 2 | ✅ 実装済 |
| <a id="spec-content-006"></a>**[SPEC-CONTENT-006](traceability-matrix.ja.md#spec-content-006)** | $...$ を行の中の数式、$$...$$ を独立した行の数式として表示する | [REQ-CONTENT-04](requirements-spec.ja.md#content) | 機能 | UT 1、ST 1 | ✅ 実装済 |
| <a id="spec-content-007"></a>**[SPEC-CONTENT-007](traceability-matrix.ja.md#spec-content-007)** | $5 と $10 のような金額・\$・コードの中の $ は、数式として扱わない | [REQ-CONTENT-04](requirements-spec.ja.md#content) | 機能 | UT 1、ST 1 | ✅ 実装済 |
| <a id="spec-content-008"></a>**[SPEC-CONTENT-008](traceability-matrix.ja.md#spec-content-008)** | 読み取れない数式は、理由と TeX の元の文字を見せる | [REQ-CONTENT-04](requirements-spec.ja.md#content) | 機能 | ST 1 | ✅ 実装済 |
| <a id="spec-content-009"></a>**[SPEC-CONTENT-009](traceability-matrix.ja.md#spec-content-009)** | 独立した行の数式がページの幅より広ければ、収まるまで縮める | [REQ-CONTENT-04](requirements-spec.ja.md#content) | 機能 | ST 1 | ✅ 実装済 |
| <a id="spec-content-010"></a>**[SPEC-CONTENT-010](traceability-matrix.ja.md#spec-content-010)** | [^名前] を、出てくる順に数えた脚注の番号にする。[^名前]: で書いた中身は、面の上には置かない | [REQ-CONTENT-05](requirements-spec.ja.md#content) | 機能 | UT 1、ST 1 | ✅ 実装済 |
| <a id="spec-content-011"></a>**[SPEC-CONTENT-011](traceability-matrix.ja.md#spec-content-011)** | 本文の [1]・[1, 3]・[2-4] を、「参考文献」などの見出しの下にある、番号の付いた文献と結び付ける | [REQ-CONTENT-05](requirements-spec.ja.md#content) | 機能 | UT 1、ST 1 | ✅ 実装済 |
| <a id="spec-content-012"></a>**[SPEC-CONTENT-012](traceability-matrix.ja.md#spec-content-012)** | 番号をクリックすると、脚注か文献をその場に出す。書き出したファイルでも使える。Esc・ほかの所のクリック・移動で閉じる | [REQ-CONTENT-05](requirements-spec.ja.md#content) | 機能 | ST 4 | ✅ 実装済 |
| <a id="spec-content-013"></a>**[SPEC-CONTENT-013](traceability-matrix.ja.md#spec-content-013)** | 対応する脚注や文献のない番号は、書いた文字のまま残す | [REQ-CONTENT-05](requirements-spec.ja.md#content) | 機能 | UT 2 | ✅ 実装済 |
| <a id="spec-content-014"></a>**[SPEC-CONTENT-014](traceability-matrix.ja.md#spec-content-014)** | 画像・図・表をクリックすると、場面の `figureZoom`（4 times）倍までの大きさで、そこにズームする。もう一度のクリックか、Esc・0 で場面に戻る。書き出したファイルでも使える | [REQ-CONTENT-03](requirements-spec.ja.md#content) | 機能 | UT 1、ST 4 | ✅ 実装済 |
| <a id="spec-content-015"></a>**[SPEC-CONTENT-015](traceability-matrix.ja.md#spec-content-015)** | リンクのクリック・図の強調を使っている間の図のクリック・ペンを使っている間のクリックでは、ズームしない | [REQ-CONTENT-03](requirements-spec.ja.md#content) | 機能 | ST 1 | ✅ 実装済 |

## MOVE — 発表中の移動

| 仕様 | 内容 | 上位の要求 | 種別 | 検証 | 状態 |
|---|---|---|---|---|---|
| <a id="spec-move-001"></a>**[SPEC-MOVE-001](traceability-matrix.ja.md#spec-move-001)** | キーで次か前の場面へ移り、その場面を画面に収める | [REQ-MOVE-01](requirements-spec.ja.md#move) | 機能 | UT 1、ST 1 | ✅ 実装済 |
| <a id="spec-move-002"></a>**[SPEC-MOVE-002](traceability-matrix.ja.md#spec-move-002)** | `minTime`（500 ms）から `maxTime`（1800 ms）の間で滑らかに移る。遠い場面へは、いったん引いてから寄る | [REQ-MOVE-01](requirements-spec.ja.md#move) | 機能 | UT 1、ST 1 | ✅ 実装済 |
| <a id="spec-move-003"></a>**[SPEC-MOVE-003](traceability-matrix.ja.md#spec-move-003)** | 最後の場面の次は全体を表示し、そこから前へ戻ると最後の場面へ移る。最初の場面より前と、全体の表示より先へは動かない | [REQ-MOVE-01](requirements-spec.ja.md#move) | 機能 | ST 1 | ✅ 実装済 |
| <a id="spec-move-004"></a>**[SPEC-MOVE-004](traceability-matrix.ja.md#spec-move-004)** | 同じ場面のほかのページは薄くする | [REQ-MOVE-01](requirements-spec.ja.md#move) | 機能 | ST 1 | ✅ 実装済 |
| <a id="spec-move-005"></a>**[SPEC-MOVE-005](traceability-matrix.ja.md#spec-move-005)** | 動きを減らす設定のパソコンでは、動かさずに切り替える | [REQ-MOVE-01](requirements-spec.ja.md#move) | 機能 | ST 1 | ✅ 実装済 |
| <a id="spec-move-006"></a>**[SPEC-MOVE-006](traceability-matrix.ja.md#spec-move-006)** | キーで全体を表示し、クリックした場面へ移る | [REQ-MOVE-02](requirements-spec.ja.md#move) | 機能 | ST 3 | ✅ 実装済 |
| <a id="spec-move-007"></a>**[SPEC-MOVE-007](traceability-matrix.ja.md#spec-move-007)** | ドラッグした分だけ面が動く。リンクの上から始めても、リンクは開かない | [REQ-MOVE-03](requirements-spec.ja.md#move) | 機能 | UT 1、ST 4 | ✅ 実装済 |
| <a id="spec-move-008"></a>**[SPEC-MOVE-008](traceability-matrix.ja.md#spec-move-008)** | ホイールではマウスの位置を、+ と - では画面の中央を中心にズームする | [REQ-MOVE-03](requirements-spec.ja.md#move) | 機能 | UT 1、ST 3 | ✅ 実装済 |
| <a id="spec-move-009"></a>**[SPEC-MOVE-009](traceability-matrix.ja.md#spec-move-009)** | 0 か Esc でいまの場面に戻り、矢印キーで順番の続きに戻る | [REQ-MOVE-03](requirements-spec.ja.md#move) | 機能 | ST 3 | ✅ 実装済 |
| <a id="spec-move-010"></a>**[SPEC-MOVE-010](traceability-matrix.ja.md#spec-move-010)** | 内容を見失わないように、動ける範囲とズームの範囲を限る | [REQ-MOVE-03](requirements-spec.ja.md#move) | 機能 | UT 1 | ✅ 実装済 |
| <a id="spec-move-011"></a>**[SPEC-MOVE-011](traceability-matrix.ja.md#spec-move-011)** | Shift を押しながらドラッグすると、文字を選べる | [REQ-MOVE-03](requirements-spec.ja.md#move) | 機能 | ST 1 | ✅ 実装済 |
| <a id="spec-move-012"></a>**[SPEC-MOVE-012](traceability-matrix.ja.md#spec-move-012)** | F で全画面にし、もう一度押すと戻す | [REQ-MOVE-04](requirements-spec.ja.md#move) | 機能 | ST 1 | ✅ 実装済 |
| <a id="spec-move-013"></a>**[SPEC-MOVE-013](traceability-matrix.ja.md#spec-move-013)** | マウスが `hideAfter`（2500 ms）止まったら、ボタンを隠す | [REQ-MOVE-04](requirements-spec.ja.md#move) | 機能 | ST 1 | ✅ 実装済 |
| <a id="spec-move-014"></a>**[SPEC-MOVE-014](traceability-matrix.ja.md#spec-move-014)** | 使っている機能（全体・強調・図の強調・レーザー・ペン・ノート・全画面）のボタンを塗りつぶす。キーで切り替えたときも同じ | [REQ-MOVE-04](requirements-spec.ja.md#move) | 機能 | ST 1 | ✅ 実装済 |
| <a id="spec-move-015"></a>**[SPEC-MOVE-015](traceability-matrix.ja.md#spec-move-015)** | 左へのスワイプで次へ、右へのスワイプで前へ進む。1 本の指で、`swipeTime`（300 ms）以内に `swipeDistance`（50 px）以上、横へ払ったらスワイプとみなし、ほかの動きでは面を動かす。2 本の指で拡大している間は、場面を変えない | [REQ-MOVE-05](requirements-spec.ja.md#move) | 機能 | ST 5 | ✅ 実装済 |

## GAME — 選んで進む発表

| 仕様 | 内容 | 上位の要求 | 種別 | 検証 | 状態 |
|---|---|---|---|---|---|
| <a id="spec-game-001"></a>**[SPEC-GAME-001](traceability-matrix.ja.md#spec-game-001)** | 見出しの前に <!-- scene: alert -->（失敗）、<!-- scene: warn -->（進めるが、代償がある）、<!-- scene: clear -->（クリア）、<!-- scene: ending -->（話の終わり）のどれかがある文書で、すべての項目が見出しへのリンクで始まる一覧を、選択肢にする。どちらかがなければ、ふつうの発表として動く | [REQ-GAME-01](requirements-spec.ja.md#game) | 機能 | UT 1、ST 2 | ✅ 実装済 |
| <a id="spec-game-002"></a>**[SPEC-GAME-002](traceability-matrix.ja.md#spec-game-002)** | 選択肢のクリックか、その番号のキーで、行き先の場面へ移る。→ は選択肢を順に目立たせ、Enter かスペースで決める | [REQ-GAME-01](requirements-spec.ja.md#game) | 機能 | ST 2 | ✅ 実装済 |
| <a id="spec-game-003"></a>**[SPEC-GAME-003](traceability-matrix.ja.md#spec-game-003)** | 失敗の場面では、行き先の指定がなければ → かボタンで問いに戻る。代償の場面には、進むボタンと選び直すボタンを出し、→ では進む。選択肢のないほかの場面では、行き先の指定がなければ、→ で、選択肢の結果ではない次の場面へ進み、なければ全体を表示する | [REQ-GAME-01](requirements-spec.ja.md#game) | 機能 | UT 1、ST 3 | ✅ 実装済 |
| <a id="spec-game-004"></a>**[SPEC-GAME-004](traceability-matrix.ja.md#spec-game-004)** | ← で、書いた順の前ではなく、直前に見ていた場面へ戻る | [REQ-GAME-01](requirements-spec.ja.md#game) | 機能 | ST 1 | ✅ 実装済 |
| <a id="spec-game-005"></a>**[SPEC-GAME-005](traceability-matrix.ja.md#spec-game-005)** | 結果の場面は、着いたときに見た目を変える。色だけに頼らず見分けられるよう、種類ごとの印（✕・!・✓・⚑）を付ける。動きを減らす設定では、揺れや傾きや紙吹雪を出さない | [REQ-GAME-01](requirements-spec.ja.md#game) | 機能 | ST 3 | ✅ 実装済 |
| <a id="spec-game-008"></a>**[SPEC-GAME-008](traceability-matrix.ja.md#spec-game-008)** | 選択肢のある文書で、書き間違いなどの、ない種類が書いてあれば、使える種類と一緒にその場面で知らせる | [REQ-GAME-01](requirements-spec.ja.md#game) | 機能 | UT 1、ST 1 | ✅ 実装済 |
| <a id="spec-game-009"></a>**[SPEC-GAME-009](traceability-matrix.ja.md#spec-game-009)** | 結末の場面で話が終わる。後ろに場面が書いてあっても、→ で全体を表示する。ボタンで、最後に選んだ問いに戻る | [REQ-GAME-01](requirements-spec.ja.md#game) | 機能 | ST 1 | ✅ 実装済 |
| <a id="spec-game-010"></a>**[SPEC-GAME-010](traceability-matrix.ja.md#spec-game-010)** | 場面の種類を書いた文書で、選択肢の一覧に、行き先の見出しがないリンクがあれば、一覧の上ですべて知らせる。見出しとの違いが記号や大文字だけなら、正しいリンクも出す | [REQ-GAME-01](requirements-spec.ja.md#game) | 機能 | UT 1、ST 1 | ✅ 実装済 |
| <a id="spec-game-011"></a>**[SPEC-GAME-011](traceability-matrix.ja.md#spec-game-011)** | 選んでも学べることがない所を知らせる。どれを選んでも同じ場面へ進む一覧の上と、見出しのほかに何も書かれていない失敗の場面に出す。一覧の前に <!-- same --> と書いてあれば、わざとそうしたものとして、一覧の上には出さない | [REQ-GAME-01](requirements-spec.ja.md#game) | 機能 | UT 1、ST 1 | ✅ 実装済 |
| <a id="spec-game-012"></a>**[SPEC-GAME-012](traceability-matrix.ja.md#spec-game-012)** | ブラウザ、書き出した HTML、VS Code で、選んで進める資料だけに切り替えを出す。通常モードは通常の配置で選択肢を本文に残し、全場面を原稿順に進む。どちらに切り替えても通った道を消して先頭に戻る。 | [REQ-GAME-01](requirements-spec.ja.md#game) | 機能 | ST 2 | ✅ 実装済 |
| <a id="spec-game-013"></a>**[SPEC-GAME-013](traceability-matrix.ja.md#spec-game-013)** | Markdown は従来どおり自動判定したモードで開く。書き出した HTML は、書き出したときのモードで開く。 | [REQ-GAME-01](requirements-spec.ja.md#game) | 機能 | ST 1 | ✅ 実装済 |
| <a id="spec-game-014"></a>**[SPEC-GAME-014](traceability-matrix.ja.md#spec-game-014)** | ゲームモードでは、選択肢のない通常・クリア・代償の場面で、見出し直前の <!-- next: #行き先 --> に従って進む。複数場面のループも地図に反映し、戻るときは通った道をたどる。通常モードでは原稿順に進む。 | [REQ-GAME-01](requirements-spec.ja.md#game) | 機能 | ST 2 | ✅ 実装済 |
| <a id="spec-game-015"></a>**[SPEC-GAME-015](traceability-matrix.ja.md#spec-game-015)** | 行き先がないか同じ場面を指すとき、または選択肢のある場面・結末で next を指定したときは、その場面で知らせ、従来の進み方を保つ。 | [REQ-GAME-01](requirements-spec.ja.md#game) | 機能 | UT 1、ST 1 | ✅ 実装済 |
| <a id="spec-game-016"></a>**[SPEC-GAME-016](traceability-matrix.ja.md#spec-game-016)** | 選択肢のない失敗に有効な next があれば、失敗の演出を保ち、代償と同じ二つのボタンを出す。進むボタンと → は指定先へ、選び直すボタンは最後に選択した問いへ進む。 | [REQ-GAME-01](requirements-spec.ja.md#game) | 機能 | ST 3 | ✅ 実装済 |
| <a id="spec-game-017"></a>**[SPEC-GAME-017](traceability-matrix.ja.md#spec-game-017)** | next が使える場面で <!-- next: @retry --> を指定すると、通った道で最後に選択した問いに戻る。選択履歴がなければその場面で知らせ、標準動作に従う。← は直前に見た場面に戻る。 | [REQ-GAME-01](requirements-spec.ja.md#game) | 機能 | ST 4 | ✅ 実装済 |
| <a id="spec-game-006"></a>**[SPEC-GAME-006](traceability-matrix.ja.md#spec-game-006)** | 選択肢の言葉を付けた矢印で場面を結ぶ。横一列では、場面が重ならないよう、進む道を真ん中に左から右へ並べ、代償の場面と結末をその上下、失敗の場面をさらに外に置く。 | [REQ-GAME-02](requirements-spec.ja.md#game) | 機能 | UT 1、ST 1 | ✅ 実装済 |
| <a id="spec-game-007"></a>**[SPEC-GAME-007](traceability-matrix.ja.md#spec-game-007)** | 通った矢印を目立たせ、まだ見ていない場面を薄くする。まだ見ていない結末は、題名も中身も見せず、? だけを出す | [REQ-GAME-02](requirements-spec.ja.md#game) | 機能 | ST 2 | ✅ 実装済 |
| <a id="spec-game-018"></a>**[SPEC-GAME-018](traceability-matrix.ja.md#spec-game-018)** | 通常の進行を実線、選び直しと @retry を破線で描く。共通のヒントから戻れる各問いへの道を示し、実際に通った道を目立たせる。 | [REQ-GAME-02](requirements-spec.ja.md#game) | 機能 | ST 1 | ✅ 実装済 |
| <a id="spec-game-025"></a>**[SPEC-GAME-025](traceability-matrix.ja.md#spec-game-025)** | 場面のつながりからゲームの地図を自動で並べる。川の流れは本筋を緩やかな曲線でつなぎ、別の結果を両側に置く。横一列は左から右へ進む。蛇行は問いとその結果を同じ段に置き、次の段は逆向きに進む。枝分かれは問いの左右に結果を置き、続く問いを下に置く。全体表示は 16:9 を基準とし、短い話では無理に折り返さない。窓の大きさが変わったときは配置を保ってカメラを合わせ直す。 | [REQ-GAME-02](requirements-spec.ja.md#game) | 機能 | UT 1、ST 2 | ✅ 実装済 |
| <a id="spec-game-026"></a>**[SPEC-GAME-026](traceability-matrix.ja.md#spec-game-026)** | 場面と選択肢ラベルの実寸を使う。問いと専用の結果を近くに置き、共有する場面は一度だけ置く。場面とラベルの重なりを避け、矢印と矢印の先端が別の場面や選択肢ラベルを横切らないようにする。選択肢の順序と行き先を保つ。 | [REQ-GAME-02](requirements-spec.ja.md#game) | 機能 | UT 1 | ✅ 実装済 |
| <a id="spec-game-027"></a>**[SPEC-GAME-027](traceability-matrix.ja.md#spec-game-027)** | 原稿の冒頭コメント <!-- game-layout: river --> で、ブラウザ、VS Code、書き出した HTML のゲーム地図の初期配置を指定する。river、linear、snake、branch を受け付け、省略または無効な値では river を使う。このコメントだけではゲームモードに切り替わらない。 | [REQ-GAME-02](requirements-spec.ja.md#game) | 機能 | UT 1、ST 3 | ✅ 実装済 |
| <a id="spec-game-028"></a>**[SPEC-GAME-028](traceability-matrix.ja.md#spec-game-028)** | ブラウザ、VS Code、書き出した HTML では、ゲームモードの全体表示だけに「地図の配置」と現在の配置を表示する。切り替えると新しい配置で全体を表示し、現在地、訪問済みの場面、通った道、選択と移動の履歴、選び直しの戻り先、未閲覧の結末の状態を保つ。画面での切り替えは再生中に適用し、原稿は書き換えない。書き出した HTML の初期配置は原稿の指定に従う。 | [REQ-GAME-02](requirements-spec.ja.md#game) | 機能 | ST 4 | ✅ 実装済 |
| <a id="spec-game-019"></a>**[SPEC-GAME-019](traceability-matrix.ja.md#spec-game-019)** | 先頭から到達できない場面は結末後の補足も含めて警告する。選択肢、標準の進行、next、選び直しを問いの履歴に従ってたどる。←、地図からの直接移動、結末からの再プレイは含めない。 | [REQ-GAME-03](requirements-spec.ja.md#game) | 機能 | UT 1、ST 2 | ✅ 実装済 |
| <a id="spec-game-020"></a>**[SPEC-GAME-020](traceability-matrix.ja.md#spec-game-020)** | 循環の経路を示し、選び直しても終了できない場合は警告する。→ だけでは循環しても選び直しで抜けられる場合は参考情報とする。出口のある選択肢や再挑戦による繰り返しは報告しない。 | [REQ-GAME-03](requirements-spec.ja.md#game) | 機能 | UT 1、ST 1 | ✅ 実装済 |
| <a id="spec-game-021"></a>**[SPEC-GAME-021](traceability-matrix.ja.md#spec-game-021)** | ブラウザと VS Code のゲームモードで「フローを確認」を押したとき、現在の原稿の検証結果を見出しと行番号付きで一覧表示する。再生を変えず、リンク切れの通知を重ねない。通常モードと書き出した HTML には出さない。 | [REQ-GAME-03](requirements-spec.ja.md#game) | 機能 | ST 3 | ✅ 実装済 |
| <a id="spec-game-022"></a>**[SPEC-GAME-022](traceability-matrix.ja.md#spec-game-022)** | フローを確認すると未閲覧の結末を含む全場面が地図に並ぶ。選んだ場面の本文を表示し、選択肢、順送り、固定の next、選び直し、@retry を区別する。共通のヒントからの戻り先を問い別に示す。 | [REQ-GAME-03](requirements-spec.ja.md#game) | 機能 | ST 3 | ✅ 実装済 |
| <a id="spec-game-023"></a>**[SPEC-GAME-023](traceability-matrix.ja.md#spec-game-023)** | 検証結果の理由を言葉で示し、選ぶと該当する場面と経路を強調する。再生位置、履歴、通った道、未閲覧の結末の状態を変えない。 | [REQ-GAME-03](requirements-spec.ja.md#game) | 機能 | ST 3 | ✅ 実装済 |
| <a id="spec-game-024"></a>**[SPEC-GAME-024](traceability-matrix.ja.md#spec-game-024)** | VS Code だけで、作成者用の地図で選んだ場面の見出しに「原稿へ移動」で移る。 | [REQ-GAME-03](requirements-spec.ja.md#game) | 機能 | ST 1 | ✅ 実装済 |
| <a id="spec-game-029"></a>**[SPEC-GAME-029](traceability-matrix.ja.md#spec-game-029)** | ゲームモードでは、冒頭の <!-- state: 予算=100000, 顧客満足度=50 --> で名前と整数の初期値を、見出し直前の <!-- effect: 予算-=48000, 顧客満足度+=20 --> で増減を指定できる。scene や next と併用できる。 | [REQ-GAME-04](requirements-spec.ja.md#game) | 機能 | UT 1、ST 1 | ✅ 実装済 |
| <a id="spec-game-030"></a>**[SPEC-GAME-030](traceability-matrix.ja.md#spec-game-030)** | 書き方や数値が不正な項目、名前の重複、未宣言の値への変更は警告して無視し、有効な項目はそのまま使う。 | [REQ-GAME-04](requirements-spec.ja.md#game) | 機能 | UT 1、ST 1 | ✅ 実装済 |
| <a id="spec-game-031"></a>**[SPEC-GAME-031](traceability-matrix.ja.md#spec-game-031)** | 再生で場面に入るたびに一度だけ増減する。← は直前の値に、選び直す操作と @retry は選択直前の値に戻す。同じ場面のページ送り、地図からの直接移動、配置変更、再描画では値を変えない。 | [REQ-GAME-04](requirements-spec.ja.md#game) | 機能 | UT 1、ST 4 | ✅ 実装済 |
| <a id="spec-game-032"></a>**[SPEC-GAME-032](traceability-matrix.ja.md#spec-game-032)** | ブラウザ、書き出した HTML、VS Code の再生中に、宣言順で現在値を常に表示する。通常モードと初期値の指定がない原稿では表示しない。 | [REQ-GAME-04](requirements-spec.ja.md#game) | 機能 | ST 4 | ✅ 実装済 |
| <a id="spec-game-033"></a>**[SPEC-GAME-033](traceability-matrix.ja.md#spec-game-033)** | 見出し直前の next-if コメントを原稿順で読み取る。state で宣言した値を <、<=、==、!=、>=、> のいずれかで符号付きの安全な整数と比較し、見出しリンクまたは @retry を行き先にできる。不正な条件、未宣言の名前、存在しない行き先、自分自身への指定、選択肢のある場面や結末での指定は行ごとに警告して無視する。通常モードでは原稿順に進む。 | [REQ-GAME-05](requirements-spec.ja.md#game) | 機能 | UT 1、ST 1 | ✅ 実装済 |
| <a id="spec-game-034"></a>**[SPEC-GAME-034](traceability-matrix.ja.md#spec-game-034)** | 現在の場面の effect の適用後、行き先の effect の適用前の値を使い、原稿順で最初に合う条件に従う。どの条件にも合わなければ next、それがなければ標準動作に従う。条件に合った @retry に選択履歴がなければ警告して next があればその指定に、なければ標準動作に従う。発表者ノートの予告は「次へ」の移動先と一致し、同じ場面のページ送りを優先する。戻る操作や選び直しの後は復元された値で改めて判定する。 | [REQ-GAME-05](requirements-spec.ja.md#game) | 機能 | UT 1、ST 3 | ✅ 実装済 |
| <a id="spec-game-035"></a>**[SPEC-GAME-035](traceability-matrix.ja.md#spec-game-035)** | 地図のすべての配置で各条件の道と既定の道を区別する。プレイヤー用の地図では実際に通った道だけを強調する。 | [REQ-GAME-05](requirements-spec.ja.md#game) | 機能 | UT 1、ST 1 | ✅ 実装済 |
| <a id="spec-game-036"></a>**[SPEC-GAME-036](traceability-matrix.ja.md#spec-game-036)** | フローの確認では数値を列挙せず、条件による行き先と既定の行き先の候補を、問いの履歴に従ってすべてたどる。 | [REQ-GAME-05](requirements-spec.ja.md#game) | 機能 | UT 1、ST 1 | ✅ 実装済 |
| <a id="spec-game-037"></a>**[SPEC-GAME-037](traceability-matrix.ja.md#spec-game-037)** | 選択肢の項目に添えた <!-- if: ... --> を、next-if と同じ比較演算子（<、<=、==、!=、>=、>）と符号付きの安全な整数で state の宣言名と比較する条件として読み取る。不正な条件、未宣言の名前、同じ選択肢での重複した条件は警告して無視し、その選択肢は選べるままにする。通常モードと条件のない原稿は従来の動作を保つ。 | [REQ-GAME-06](requirements-spec.ja.md#game) | 機能 | UT 1、ST 1 | ✅ 実装済 |
| <a id="spec-game-038"></a>**[SPEC-GAME-038](traceability-matrix.ja.md#spec-game-038)** | ブラウザ、書き出した HTML、VS Code のゲームモードで現在値から選択肢の可否を判定し、戻るや選び直しで値が戻ったときも更新する。選べない項目は元の番号のまま残し、色だけに頼らず条件と選択不可を伝え、クリック、タップ、番号キー、矢印と決定キーのどれでも履歴や数値を変えず選ばせない。矢印キーで選びかけるときは選べない項目を飛ばす。 | [REQ-GAME-06](requirements-spec.ja.md#game) | 機能 | UT 1、ST 3 | ✅ 実装済 |
| <a id="spec-game-039"></a>**[SPEC-GAME-039](traceability-matrix.ja.md#spec-game-039)** | 現在の場面で選べる選択肢が一つもないときは案内を表示し、履歴があれば前の場面へ戻るボタンと、全体地図を開くボタンを出し、発表者ノートの予告に選べない項目を含めない。地図から直接移動したときは現在値を変えず、その値で可否を判定する。 | [REQ-GAME-06](requirements-spec.ja.md#game) | 機能 | ST 1 | ✅ 実装済 |
| <a id="spec-game-040"></a>**[SPEC-GAME-040](traceability-matrix.ja.md#spec-game-040)** | フローの確認では数値を列挙せず条件付きの選択肢も構造上の遷移先としてすべてたどり、作成者用の地図と場面の詳細に選択肢の条件を併記する。 | [REQ-GAME-06](requirements-spec.ja.md#game) | 機能 | UT 1、ST 1 | ✅ 実装済 |
| <a id="spec-game-041"></a>**[SPEC-GAME-041](traceability-matrix.ja.md#spec-game-041)** | 再生履歴から、到達した結末、結末につながった最終経路の選択順、やり直した経路（別枠）、および初期値・最終値と選択ごとの増減をまとめる。取り消した選択の増減は最終値に二重計上せず、←、選び直し、@retry、地図からの直接移動を区別し、地図の閲覧と直接移動を回答や再挑戦として数えない。 | [REQ-GAME-07](requirements-spec.ja.md#game) | 機能 | UT 1、ST 2 | ✅ 実装済 |
| <a id="spec-game-042"></a>**[SPEC-GAME-042](traceability-matrix.ja.md#spec-game-042)** | 結末から → で全体地図へ移る従来の動作を保ち、終端の場面と終了後に開いた全体地図のボタンから振り返りダイアログを開ける。振り返りの開閉で再生位置、履歴、現在値、未訪問の結末の状態を変えず、未訪問の結末を明かさない。 | [REQ-GAME-07](requirements-spec.ja.md#game) | 機能 | UT 1、ST 2 | ✅ 実装済 |
| <a id="spec-game-043"></a>**[SPEC-GAME-043](traceability-matrix.ja.md#spec-game-043)** | 数値の宣言がないゲームでは数値欄を出さず、到達した結末、最終経路、やり直した経路を表示する。通常モードでは振り返りの操作を出さず、モード切り替えで最初からやり直したときは履歴を初期化する。 | [REQ-GAME-07](requirements-spec.ja.md#game) | 機能 | UT 1、ST 1 | ✅ 実装済 |
| <a id="spec-game-044"></a>**[SPEC-GAME-044](traceability-matrix.ja.md#spec-game-044)** | ブラウザ、書き出した HTML、VS Code のゲームモードで同じ振り返り画面と結果を提供する。 | [REQ-GAME-07](requirements-spec.ja.md#game) | 機能 | ST 2 | ✅ 実装済 |
| <a id="spec-game-045"></a>**[SPEC-GAME-045](traceability-matrix.ja.md#spec-game-045)** | <!-- scene: event --> を場面の種類として認識し、next を省略したときは選択肢の結果ではない次の場面へ進む。next、next-if、effect と併用でき、後ろに該当場面がなければ終端として扱う。通常モードと既存の種類（alert、warn、clear、ending）の動作は変えない。 | [REQ-GAME-08](requirements-spec.ja.md#game) | 機能 | UT 1、ST 2 | ✅ 実装済 |
| <a id="spec-game-046"></a>**[SPEC-GAME-046](traceability-matrix.ja.md#spec-game-046)** | イベント場面には選び直しボタンを出さず、進む先があるときに「次へ」ボタンを表示する。読み手が自分のペースでボタンまたは → で進め、← で行き来しても effect による数値変更が重複しない。 | [REQ-GAME-08](requirements-spec.ja.md#game) | 機能 | ST 1 | ✅ 実装済 |
| <a id="spec-game-047"></a>**[SPEC-GAME-047](traceability-matrix.ja.md#spec-game-047)** | 色や動きだけに頼らず、専用の枠、記号（◆）、ラベル（「イベント / Event」）で状況の変化を伝え、動きを減らす設定では到着演出の動きを出さない。Web 版、書き出した HTML、VS Code で日英の見本が同じように動く。 | [REQ-GAME-08](requirements-spec.ja.md#game) | 機能 | ST 3 | ✅ 実装済 |
| <a id="spec-game-048"></a>**[SPEC-GAME-048](traceability-matrix.ja.md#spec-game-048)** | 地図の 4 種類の配置（川の流れ、横一列、蛇行、枝分かれ）すべてでイベント場面を本筋の中央に置き、実線矢印で前後のつながりを示す。作成者用の地図（「フローを確認」）と終了時の振り返りでも「イベント / Event」として区別する。 | [REQ-GAME-08](requirements-spec.ja.md#game) | 機能 | UT 1、ST 1 | ✅ 実装済 |

## POINT — 指す・強調する

| 仕様 | 内容 | 上位の要求 | 種別 | 検証 | 状態 |
|---|---|---|---|---|---|
| <a id="spec-point-001"></a>**[SPEC-POINT-001](traceability-matrix.ja.md#spec-point-001)** | L で、マウスの位置に光の点を出す・消す | [REQ-POINT-01](requirements-spec.ja.md#point) | 機能 | ST 2 | ✅ 実装済 |
| <a id="spec-point-002"></a>**[SPEC-POINT-002](traceability-matrix.ja.md#spec-point-002)** | 動かすと軌跡が残り、`trail`（450 ms）で消える | [REQ-POINT-01](requirements-spec.ja.md#point) | 機能 | ST 1 | ✅ 実装済 |
| <a id="spec-point-003"></a>**[SPEC-POINT-003](traceability-matrix.ja.md#spec-point-003)** | C で色を変え（赤・緑・青・ピンク）、次に開いたときも覚えている | [REQ-POINT-01](requirements-spec.ja.md#point) | 機能 | ST 1 | ✅ 実装済 |
| <a id="spec-point-004"></a>**[SPEC-POINT-004](traceability-matrix.ja.md#spec-point-004)** | 点を出したままでも、ほかの操作ができる | [REQ-POINT-01](requirements-spec.ja.md#point) | 機能 | ST 2 | ✅ 実装済 |
| <a id="spec-point-005"></a>**[SPEC-POINT-005](traceability-matrix.ja.md#spec-point-005)** | S で強調を使う・やめる。最初は使わない | [REQ-POINT-02](requirements-spec.ja.md#point) | 機能 | ST 3 | ✅ 実装済 |
| <a id="spec-point-006"></a>**[SPEC-POINT-006](traceability-matrix.ja.md#spec-point-006)** | 使っている間は、段落と一覧の項目を順にたどり、最後まで進むと次の場面へ移る | [REQ-POINT-02](requirements-spec.ja.md#point) | 機能 | ST 1 | ✅ 実装済 |
| <a id="spec-point-007"></a>**[SPEC-POINT-007](traceability-matrix.ja.md#spec-point-007)** | いまの項目と見出しのほかを薄くする | [REQ-POINT-02](requirements-spec.ja.md#point) | 機能 | ST 2 | ✅ 実装済 |
| <a id="spec-point-008"></a>**[SPEC-POINT-008](traceability-matrix.ja.md#spec-point-008)** | 全体の表示と、自由に動かしている間は、すべて濃く見せる | [REQ-POINT-02](requirements-spec.ja.md#point) | 機能 | ST 2 | ✅ 実装済 |
| <a id="spec-point-022"></a>**[SPEC-POINT-022](traceability-matrix.ja.md#spec-point-022)** | W でペンを使う・やめる。使う間は、ドラッグで画面を動かす代わりに線を引き、クリックでリンクや場面へ移らない。キーでの移動とホイールのズームはできる。レーザーポインターとは同時に使わない | [REQ-POINT-03](requirements-spec.ja.md#point) | 機能 | ST 4 | ✅ 実装済 |
| <a id="spec-point-023"></a>**[SPEC-POINT-023](traceability-matrix.ja.md#spec-point-023)** | ペンタブレットでは、筆圧が強いほど線を太くする | [REQ-POINT-03](requirements-spec.ja.md#point) | 機能 | UT 1、ST 1 | ✅ 実装済 |
| <a id="spec-point-024"></a>**[SPEC-POINT-024](traceability-matrix.ja.md#spec-point-024)** | 色を 4 つ（赤・青・緑・黄。C で変える）、太さを 3 つから選べ、次に開いたときも覚えている | [REQ-POINT-03](requirements-spec.ja.md#point) | 機能 | ST 1 | ✅ 実装済 |
| <a id="spec-point-025"></a>**[SPEC-POINT-025](traceability-matrix.ja.md#spec-point-025)** | 消しゴム（X か、ペンの消しゴム側）で、触れた線を 1 本ずつ消す。Z で、書いたことと消したことを 1 つずつ元に戻す。全部を一度に消すこともできる | [REQ-POINT-03](requirements-spec.ja.md#point) | 機能 | UT 1、ST 1 | ✅ 実装済 |
| <a id="spec-point-026"></a>**[SPEC-POINT-026](traceability-matrix.ja.md#spec-point-026)** | 線は、移動やズームをしても書いた所に残り、文書を直しても書いた場面に付いていく | [REQ-POINT-03](requirements-spec.ja.md#point) | 機能 | UT 1、ST 2 | ✅ 実装済 |
| <a id="spec-point-027"></a>**[SPEC-POINT-027](traceability-matrix.ja.md#spec-point-027)** | 書き出したファイルでもペンを使える。書いた線は、保存しなければ、発表を閉じると消える | [REQ-POINT-03](requirements-spec.ja.md#point) | 機能 | ST 1 | ✅ 実装済 |
| <a id="spec-point-009"></a>**[SPEC-POINT-009](traceability-matrix.ja.md#spec-point-009)** | <!-- note: 話す内容 --> を、書いたページのノートにする。聞く人の画面には出さない。ほかのコメントは使わない | [REQ-POINT-04](requirements-spec.ja.md#point) | 機能 | UT 1、ST 1 | ✅ 実装済 |
| <a id="spec-point-010"></a>**[SPEC-POINT-010](traceability-matrix.ja.md#spec-point-010)** | P で別の窓を開き、いまのノート・次の場面・何番目か・経過時間を出し、発表に合わせて変える | [REQ-POINT-04](requirements-spec.ja.md#point) | 機能 | ST 2 | ✅ 実装済 |
| <a id="spec-point-011"></a>**[SPEC-POINT-011](traceability-matrix.ja.md#spec-point-011)** | ノートの窓のキーとボタンでも、発表を動かせる | [REQ-POINT-04](requirements-spec.ja.md#point) | 機能 | ST 1 | ✅ 実装済 |
| <a id="spec-point-012"></a>**[SPEC-POINT-012](traceability-matrix.ja.md#spec-point-012)** | 書き出したファイルには、ノートを入れない | [REQ-POINT-04](requirements-spec.ja.md#point) | 機能 | ST 1 | ✅ 実装済 |
| <a id="spec-point-013"></a>**[SPEC-POINT-013](traceability-matrix.ja.md#spec-point-013)** | ノートの文字の大きさを変えられ、次に開いたときも覚えている | [REQ-POINT-04](requirements-spec.ja.md#point) | 機能 | ST 1 | ✅ 実装済 |
| <a id="spec-point-014"></a>**[SPEC-POINT-014](traceability-matrix.ja.md#spec-point-014)** | D で図の強調を使う・やめる。最初は使わない。文章の強調とは、同時に使わない | [REQ-POINT-05](requirements-spec.ja.md#point) | 機能 | ST 3 | ✅ 実装済 |
| <a id="spec-point-015"></a>**[SPEC-POINT-015](traceability-matrix.ja.md#spec-point-015)** | 使っている間は、ブロックを定義に書いた順にたどり、最後まで進むと次の場面へ移る。ブロックを見分けられない図は、全体で 1 つとする | [REQ-POINT-05](requirements-spec.ja.md#point) | 機能 | ST 2 | ✅ 実装済 |
| <a id="spec-point-016"></a>**[SPEC-POINT-016](traceability-matrix.ja.md#spec-point-016)** | 図のうち、いまのブロック・そこへ入る矢印・まとまりを囲む枠のほかを薄くする。図の外の文章は薄くしない | [REQ-POINT-05](requirements-spec.ja.md#point) | 機能 | ST 2 | ✅ 実装済 |
| <a id="spec-point-017"></a>**[SPEC-POINT-017](traceability-matrix.ja.md#spec-point-017)** | ブロックをクリックすると、そのブロックを強調する | [REQ-POINT-05](requirements-spec.ja.md#point) | 機能 | ST 2 | ✅ 実装済 |
| <a id="spec-point-018"></a>**[SPEC-POINT-018](traceability-matrix.ja.md#spec-point-018)** | シーケンス図では、メッセージとメモの 1 つずつをブロックとし、上から順にたどる。参加者と、まとまりを囲む枠は薄くしない | [REQ-POINT-05](requirements-spec.ja.md#point) | 機能 | ST 1 | ✅ 実装済 |
| <a id="spec-point-019"></a>**[SPEC-POINT-019](traceability-matrix.ja.md#spec-point-019)** | 状態遷移図では、入れ子の状態の枠も 1 つのブロックとし、中の状態の前にたどる。枠を強調するときは、中も濃く見せる。いまのブロックを含まない枠は薄くする | [REQ-POINT-05](requirements-spec.ja.md#point) | 機能 | ST 1 | ✅ 実装済 |
| <a id="spec-point-020"></a>**[SPEC-POINT-020](traceability-matrix.ja.md#spec-point-020)** | 矢印かその文字をクリックすると、矢印と両端のブロックを強調する。→ と ← は、クリックする前のブロックから続ける | [REQ-POINT-05](requirements-spec.ja.md#point) | 機能 | ST 1 | ✅ 実装済 |
| <a id="spec-point-021"></a>**[SPEC-POINT-021](traceability-matrix.ja.md#spec-point-021)** | 状態遷移図のメモを強調するときは、状態とつなぐ線も濃く見せる | [REQ-POINT-05](requirements-spec.ja.md#point) | 機能 | ST 1 | ✅ 実装済 |
| <a id="spec-point-028"></a>**[SPEC-POINT-028](traceability-matrix.ja.md#spec-point-028)** | T（かボタン）を押して面をクリックすると、そこに文字を書ける。Enter で改行し、Esc かほかの所のクリックで終える。書いた文字をクリックすると直せ、空にすると消える。打っている間は、キーで発表を動かさない | [REQ-POINT-06](requirements-spec.ja.md#point) | 機能 | ST 3 | ✅ 実装済 |
| <a id="spec-point-029"></a>**[SPEC-POINT-029](traceability-matrix.ja.md#spec-point-029)** | 文字は、選んだ色と、3 つの大きさで書く。線と同じように、消しゴム・元に戻す・全部消すが効き、書いた場面に付いていく | [REQ-POINT-06](requirements-spec.ja.md#point) | 機能 | ST 3 | ✅ 実装済 |
| <a id="spec-point-030"></a>**[SPEC-POINT-030](traceability-matrix.ja.md#spec-point-030)** | 「保存」ボタンで、線と文字を別のファイル（talk.md なら talk.ink.json）に残す。VS Code では文書の隣に書き、ブラウザ版ではダウンロードする。Markdown は変えない。書き出したファイルには、保存ボタンを出さない | [REQ-POINT-07](requirements-spec.ja.md#point) | 機能 | UT 1、ST 3 | ✅ 実装済 |
| <a id="spec-point-031"></a>**[SPEC-POINT-031](traceability-matrix.ja.md#spec-point-031)** | そのファイルを文書と一緒に開くと、書いたものが同じ場面に戻る。読めないファイルのときは、そのことを知らせ、書いたものなしで開く | [REQ-POINT-07](requirements-spec.ja.md#point) | 機能 | UT 1、ST 3 | ✅ 実装済 |
| <a id="spec-point-032"></a>**[SPEC-POINT-032](traceability-matrix.ja.md#spec-point-032)** | VS Code では、読めなかったファイルや、ほかで変わったファイルは、上書きする前に聞く | [REQ-POINT-07](requirements-spec.ja.md#point) | 機能 | ST 1 | ✅ 実装済 |
| <a id="spec-point-033"></a>**[SPEC-POINT-033](traceability-matrix.ja.md#spec-point-033)** | 面の上に何か書いてあるときに書き出すと、それを含めるかを聞く | [REQ-POINT-07](requirements-spec.ja.md#point) | 機能 | ST 1 | ✅ 実装済 |
| <a id="spec-point-034"></a>**[SPEC-POINT-034](traceability-matrix.ja.md#spec-point-034)** | <!-- box --> を書くと、同じページのすぐ後のブロック（段落・数式・画像など）を囲む対象にする。印そのものは表示しない | [REQ-POINT-08](requirements-spec.ja.md#point) | 機能 | UT 1、ST 2 | ✅ 実装済 |
| <a id="spec-point-035"></a>**[SPEC-POINT-035](traceability-matrix.ja.md#spec-point-035)** | ページを開いたときは、まだ囲まない。次へ進むたびに、書いた順に 1 つずつ線を引くように囲み、前の囲みは消す。最後まで進むと次の場面へ移る。前へ戻ると、逆にたどる | [REQ-POINT-08](requirements-spec.ja.md#point) | 機能 | ST 3 | ✅ 実装済 |
| <a id="spec-point-036"></a>**[SPEC-POINT-036](traceability-matrix.ja.md#spec-point-036)** | 囲みは中身の大きさに合わせ、文章の位置とページの分け方を変えない。動きを減らす設定では、すぐに出す | [REQ-POINT-08](requirements-spec.ja.md#point) | 機能 | ST 2 | ✅ 実装済 |
| <a id="spec-point-037"></a>**[SPEC-POINT-037](traceability-matrix.ja.md#spec-point-037)** | 強調か図の強調でたどる項目がページにあれば、その順番で進み、いまの項目に印があるときに囲む | [REQ-POINT-08](requirements-spec.ja.md#point) | 機能 | ST 1 | ✅ 実装済 |
| <a id="spec-point-038"></a>**[SPEC-POINT-038](traceability-matrix.ja.md#spec-point-038)** | 全体の表示と、自由に動かしている間は、囲まない | [REQ-POINT-08](requirements-spec.ja.md#point) | 機能 | ST 1 | ✅ 実装済 |

## EXPORT — 書き出し

| 仕様 | 内容 | 上位の要求 | 種別 | 検証 | 状態 |
|---|---|---|---|---|---|
| <a id="spec-export-001"></a>**[SPEC-EXPORT-001](traceability-matrix.ja.md#spec-export-001)** | 図・数式・手元の画像を入れた 1 つの HTML にし、ネットワークがなくても発表できる | [REQ-EXPORT-01](requirements-spec.ja.md#export) | 機能 | ST 3 | ✅ 実装済 |
| <a id="spec-export-002"></a>**[SPEC-EXPORT-002](traceability-matrix.ja.md#spec-export-002)** | 書き出したファイルでも、レーザーポインターと強調を使える | [REQ-EXPORT-01](requirements-spec.ja.md#export) | 機能 | ST 4 | ✅ 実装済 |
| <a id="spec-export-003"></a>**[SPEC-EXPORT-003](traceability-matrix.ja.md#spec-export-003)** | 書き出したときに使っていた強調を、書き出したファイルでも最初から使う。キーのないスマホでも、強調を使える | [REQ-EXPORT-01](requirements-spec.ja.md#export) | 機能 | ST 2 | ✅ 実装済 |
| <a id="spec-export-004"></a>**[SPEC-EXPORT-004](traceability-matrix.ja.md#spec-export-004)** | 書き出したファイルを開くと、`guideTime`（8000 ms）の間、主なキーの案内を出す。タッチ画面では、スワイプの案内を出す。ブラウザの表示言語が日本語なら日本語、ほかは英語にする | [REQ-EXPORT-01](requirements-spec.ja.md#export) | 機能 | ST 1 | ✅ 実装済 |
| <a id="spec-export-005"></a>**[SPEC-EXPORT-005](traceability-matrix.ja.md#spec-export-005)** | 書き出したファイルに、中で使っている部品のライセンスの全文を入れる | [REQ-EXPORT-01](requirements-spec.ja.md#export) | 機能 | ST 2 | ✅ 実装済 |

## PLACE — ほかの使い方

| 仕様 | 内容 | 上位の要求 | 種別 | 検証 | 状態 |
|---|---|---|---|---|---|
| <a id="spec-place-010"></a>**[SPEC-PLACE-010](traceability-matrix.ja.md#spec-place-010)** | stextage talk.md で、発表をブラウザで開き、そのアドレスを出す。開けないファイルのときは、理由を出して終わる | [REQ-PLACE-01](requirements-spec.ja.md#place) | 機能 | ST 2 | ✅ 実装済 |
| <a id="spec-place-011"></a>**[SPEC-PLACE-011](traceability-matrix.ja.md#spec-place-011)** | ファイルを保存するたびに、新しい内容に変える。いま見ている場面と、使っている機能は変えない | [REQ-PLACE-01](requirements-spec.ja.md#place) | 機能 | ST 2 | ✅ 実装済 |
| <a id="spec-place-012"></a>**[SPEC-PLACE-012](traceability-matrix.ja.md#spec-place-012)** | コマンドを動かしたフォルダ（文書がその外なら、文書のあるフォルダ）の中の画像を表示し、ほかのファイルはブラウザに渡さない。talk.ink.json に保存した書き込みも戻す | [REQ-PLACE-01](requirements-spec.ja.md#place) | 機能 | ST 2 | ✅ 実装済 |
| <a id="spec-place-013"></a>**[SPEC-PLACE-013](traceability-matrix.ja.md#spec-place-013)** | 発表を開けるのは、このパソコンだけにする。ほかの Web ページからは読めない | [REQ-PLACE-01](requirements-spec.ja.md#place) | 機能 | ST 1 | ✅ 実装済 |
| <a id="spec-place-014"></a>**[SPEC-PLACE-014](traceability-matrix.ja.md#spec-place-014)** | stextage talk.md --export talk.html で、ブラウザの窓を出さずに、書き出しのボタンと同じ HTML を作る。文書をまちがって上書きしないよう、.html か .htm で終わる名前だけを受け付ける | [REQ-PLACE-04](requirements-spec.ja.md#place) | 機能 | ST 2 | ✅ 実装済 |
| <a id="spec-place-015"></a>**[SPEC-PLACE-015](traceability-matrix.ja.md#spec-place-015)** | talk.ink.json に保存した書き込みは、--with-ink を付けたときだけ含める。付けていなければ、含めなかったことを知らせる | [REQ-PLACE-04](requirements-spec.ja.md#place) | 機能 | ST 1 | ✅ 実装済 |
| <a id="spec-place-016"></a>**[SPEC-PLACE-016](traceability-matrix.ja.md#spec-place-016)** | 表示できない画像や図があれば、知らせる。書き出せないときは、理由を出して、失敗として終わる | [REQ-PLACE-04](requirements-spec.ja.md#place) | 機能 | ST 2 | ✅ 実装済 |
| <a id="spec-place-001"></a>**[SPEC-PLACE-001](traceability-matrix.ja.md#spec-place-001)** | エディタの上のボタンかコマンドで、開いている Markdown を横に表示する | [REQ-PLACE-02](requirements-spec.ja.md#place) | 機能 | ST 1 | ✅ 実装済 |
| <a id="spec-place-002"></a>**[SPEC-PLACE-002](traceability-matrix.ja.md#spec-place-002)** | 保存を待たずに、直した内容を反映する。いま見ている場面と、使っている機能は変えない | [REQ-PLACE-02](requirements-spec.ja.md#place) | 機能 | UT 1、ST 1 | ✅ 実装済 |
| <a id="spec-place-003"></a>**[SPEC-PLACE-003](traceability-matrix.ja.md#spec-place-003)** | ワークスペースのフォルダ（なければ文書のあるフォルダ）の中の画像を表示し、外のファイルは読まない | [REQ-PLACE-02](requirements-spec.ja.md#place) | 機能 | UT 1、ST 1 | ✅ 実装済 |
| <a id="spec-place-004"></a>**[SPEC-PLACE-004](traceability-matrix.ja.md#spec-place-004)** | 保存する場所を聞いて、HTML に書き出す | [REQ-PLACE-02](requirements-spec.ja.md#place) | 機能 | ST 1 | ✅ 実装済 |
| <a id="spec-place-005"></a>**[SPEC-PLACE-005](traceability-matrix.ja.md#spec-place-005)** | 画面の言葉を、VS Code の表示言語に合わせる | [REQ-PLACE-02](requirements-spec.ja.md#place) | 機能 | ST 1 | ✅ 実装済 |
| <a id="spec-place-006"></a>**[SPEC-PLACE-006](traceability-matrix.ja.md#spec-place-006)** | 発表の画面からは、外へ送れない。Web 上の画像だけは、元のサイトから読み込む | [REQ-PLACE-02](requirements-spec.ja.md#place) | 機能 | ST 1 | ✅ 実装済 |
| <a id="spec-place-009"></a>**[SPEC-PLACE-009](traceability-matrix.ja.md#spec-place-009)** | P かボタンで、発表者ノートを別の窓に出す。その窓のキーとボタンでも発表を動かせ、発表を閉じるとノートも閉じる | [REQ-PLACE-02](requirements-spec.ja.md#place) | 機能 | ST 1 | ✅ 実装済 |
| <a id="spec-place-020"></a>**[SPEC-PLACE-020](traceability-matrix.ja.md#spec-place-020)** | 引用・コード・キー（kbd）を、VS Code の配色テーマに関係なく、ブラウザと同じ色で出す | [REQ-PLACE-02](requirements-spec.ja.md#place) | 機能 | ST 1 | ✅ 実装済 |
| <a id="spec-place-007"></a>**[SPEC-PLACE-007](traceability-matrix.ja.md#spec-place-007)** | エディタのカーソルがある所の場面を開く。発表がもう開いていれば、同じボタンやコマンドでそこへ移る | [REQ-PLACE-03](requirements-spec.ja.md#place) | 機能 | UT 2、ST 1 | ✅ 実装済 |
| <a id="spec-place-008"></a>**[SPEC-PLACE-008](traceability-matrix.ja.md#spec-place-008)** | 発表の画面の E かボタンで、いまの場面を書いた行へ移る | [REQ-PLACE-03](requirements-spec.ja.md#place) | 機能 | UT 1、ST 1 | ✅ 実装済 |
| <a id="spec-place-017"></a>**[SPEC-PLACE-017](traceability-matrix.ja.md#spec-place-017)** | 同期（H かボタン）を使っている間、いまのページを書いた行をエディタで目立たせ、見える所まで動かす。強調を使っていれば、いまの段落か項目の行だけにする。囲みを出していれば、囲んだブロックの行だけにする。全体の表示では、何も目立たせない | [REQ-PLACE-05](requirements-spec.ja.md#place) | 機能 | ST 1 | ✅ 実装済 |
| <a id="spec-place-018"></a>**[SPEC-PLACE-018](traceability-matrix.ja.md#spec-place-018)** | 図の強調を使っていれば、いまのブロックか矢印を書いた行を目立たせる。行を見分けられなければ、図の全体にする | [REQ-PLACE-05](requirements-spec.ja.md#place) | 機能 | UT 1、ST 1 | ✅ 実装済 |
| <a id="spec-place-019"></a>**[SPEC-PLACE-019](traceability-matrix.ja.md#spec-place-019)** | エディタで書いている間は、エディタを動かさない。文書が見えていなければ、発表を隠さない所に出す | [REQ-PLACE-05](requirements-spec.ja.md#place) | 機能 | ST 1 | ✅ 実装済 |

## PRIVACY — ファイルを外へ送らない

| 仕様 | 内容 | 上位の要求 | 種別 | 検証 | 状態 |
|---|---|---|---|---|---|
| <a id="spec-privacy-001"></a>**[SPEC-PRIVACY-001](traceability-matrix.ja.md#spec-privacy-001)** | 開いてから書き出すまで、外へ何も送らない | [REQ-PRIVACY-01](requirements-spec.ja.md#privacy) | 機能 | ST 1 | ✅ 実装済 |
| <a id="spec-privacy-002"></a>**[SPEC-PRIVACY-002](traceability-matrix.ja.md#spec-privacy-002)** | 公開しているページでは、外への送信を CSP でも止める | [REQ-PRIVACY-01](requirements-spec.ja.md#privacy) | 機能 | ST 1 | ✅ 実装済 |
| <a id="spec-privacy-003"></a>**[SPEC-PRIVACY-003](traceability-matrix.ja.md#spec-privacy-003)** | 最初の画面で、ファイルを外へ送らないことを示す | [REQ-PRIVACY-01](requirements-spec.ja.md#privacy) | 機能 | ST 1 | ✅ 実装済 |

## LANG — 表示する言語

| 仕様 | 内容 | 上位の要求 | 種別 | 検証 | 状態 |
|---|---|---|---|---|---|
| <a id="spec-lang-001"></a>**[SPEC-LANG-001](traceability-matrix.ja.md#spec-lang-001)** | URL の指定（?lang=en と ?lang=ja）、前に選んだ言語、ブラウザの表示言語の順に見て決める。日本語のほかは英語にする | [REQ-LANG-01](requirements-spec.ja.md#lang) | 機能 | UT 1、ST 3 | ✅ 実装済 |
| <a id="spec-lang-002"></a>**[SPEC-LANG-002](traceability-matrix.ja.md#spec-lang-002)** | 最初の画面のリンクで切り替え、選んだ言語を覚える。URL での指定は覚えない | [REQ-LANG-01](requirements-spec.ja.md#lang) | 機能 | ST 4 | ✅ 実装済 |
| <a id="spec-lang-003"></a>**[SPEC-LANG-003](traceability-matrix.ja.md#spec-lang-003)** | ボタン・知らせ・見本を、すべて選んだ言語で出す。片方を書き忘れたら、検査を失敗させる | [REQ-LANG-01](requirements-spec.ja.md#lang) | 機能 | UT 1、ST 2 | ✅ 実装済 |
| <a id="spec-lang-006"></a>**[SPEC-LANG-006](traceability-matrix.ja.md#spec-lang-006)** | 発表と書き出したファイルに、文書の言語を付ける | [REQ-LANG-01](requirements-spec.ja.md#lang) | 機能 | UT 1、ST 1 | ✅ 実装済 |
| <a id="spec-lang-004"></a>**[SPEC-LANG-004](traceability-matrix.ja.md#spec-lang-004)** | 文書のどのページにも、もう一方の言語の同じページへのリンクがある。最初の画面からは、同じ言語の文書へ進める | [REQ-LANG-02](requirements-spec.ja.md#lang) | 機能 | UT 1、ST 1 | ✅ 実装済 |
| <a id="spec-lang-005"></a>**[SPEC-LANG-005](traceability-matrix.ja.md#spec-lang-005)** | 要求・仕様・テストの名前と、手で書く文書の、片方の言語が欠けていたら、つながりの検査を失敗させる | [REQ-LANG-02](requirements-spec.ja.md#lang) | 機能 | UT 1 | ✅ 実装済 |

## ARCH — 構造と開発

| 仕様 | 内容 | 上位の要求 | 種別 | 検証 | 状態 |
|---|---|---|---|---|---|
| <a id="spec-arch-001"></a>**[SPEC-ARCH-001](traceability-matrix.ja.md#spec-arch-001)** | 層の依存は、設計書 4.2 の向きだけにする | [REQ-ARCH-01](requirements-spec.ja.md#arch) | 制約 | SA 1 | ✅ 実装済 |
| <a id="spec-arch-002"></a>**[SPEC-ARCH-002](traceability-matrix.ja.md#spec-arch-002)** | つながりの抜けと食い違いを見つけたら、失敗させる | [REQ-ARCH-02](requirements-spec.ja.md#arch) | 機能 | UT 2、SA 1 | ✅ 実装済 |
| <a id="spec-arch-003"></a>**[SPEC-ARCH-003](traceability-matrix.ja.md#spec-arch-003)** | 文書とカバレッジを、1 つのサイトからたどれる | [REQ-ARCH-02](requirements-spec.ja.md#arch) | 機能 | UT 1 | ✅ 実装済 |
| <a id="spec-arch-004"></a>**[SPEC-ARCH-004](traceability-matrix.ja.md#spec-arch-004)** | マトリクスで、仕様ごとに実装しているファイルも分かる | [REQ-ARCH-02](requirements-spec.ja.md#arch) | 機能 | UT 2 | ✅ 実装済 |
| <a id="spec-arch-005"></a>**[SPEC-ARCH-005](traceability-matrix.ja.md#spec-arch-005)** | リンクから、コードの行とテストの行へ移れ、テストの結果も分かる | [REQ-ARCH-02](requirements-spec.ja.md#arch) | 機能 | UT 2 | ✅ 実装済 |
| <a id="spec-arch-006"></a>**[SPEC-ARCH-006](traceability-matrix.ja.md#spec-arch-006)** | サイトを開くと、アプリが最初に出る。文書の概要からは、すべての文書とアプリへ進める | [REQ-ARCH-02](requirements-spec.ja.md#arch) | 機能 | UT 1、ST 1 | ✅ 実装済 |
| <a id="spec-arch-007"></a>**[SPEC-ARCH-007](traceability-matrix.ja.md#spec-arch-007)** | 拡張機能は、タグ・版の番号・英日の変更履歴がそろったときだけ公開する | [REQ-ARCH-02](requirements-spec.ja.md#arch) | 機能 | UT 1 | ✅ 実装済 |
