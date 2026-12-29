<!-- spec/usdm/*.yaml と、コードの印から `npm run trace` で生成する。直接編集しない。 -->

# テスト仕様書 — Stextage

[English](test-spec.md) | **日本語**

テストの一覧。名前が、確かめる条件と期待する結果を表す。手順はリンク先のテストコードにある。分け方・環境・技法・合格の基準は[テスト設計書](../../docs/design/test-design.ja.md)にある。

- 関連文書: [要求仕様書（USDM）](requirements-spec.ja.md)、[トレーサビリティマトリクス](traceability-matrix.ja.md)

## テストレベル

| ID の頭 | レベル | 確かめること | 件数 |
|---|---|---|---|
| `UT-` | コンポーネントテスト | 画面を使わない計算。Vitest で動かす | 149 |
| `ST-` | システムテスト | 本物の Chrome での操作。Playwright で動かす | 136 |
| `SA-` | 静的な検査 | 層の依存の向きと、仕様に書いた定数。動かす前のコードを調べる | 3 |

同じテストを値を変えて繰り返すものは、1 件と数える。

## コンポーネントテスト（UT）

| ID | 確かめること | 検証する仕様 | テストコード |
|---|---|---|---|
| <a id="ut-box"></a>UT-BOX | **囲む印**<br>・印のすぐ後のブロックだけを、囲む対象にする<br>・間や前にほかのコメントがあってもよい<br>・見出しと区切り線をまたがず、コードの中の例やほかのコメントは使わない | [SPEC-POINT-034](traceability-matrix.ja.md#spec-point-034) | [parse.test.ts](../../src/core/parse.test.ts) |
| <a id="ut-broken"></a>UT-BROKEN | **行き先のない選択肢**<br>・行き先のないリンクをすべて挙げ、記号や大文字の違いなら正しい名前を添える<br>・種類の印がない文書と、リンクでない項目がある一覧では、知らせない | [SPEC-GAME-010](traceability-matrix.ja.md#spec-game-010) | [game.test.ts](../../src/core/game.test.ts) |
| <a id="ut-camera"></a>UT-CAMERA | **場面を映すカメラ**<br>・… の画面で、場面が中央に、はみ出さずに入る<br>・移動の始まりと終わりは、指定した位置に一致する<br>・遠くへ移るときは、いったん引いてから寄る<br>・中心が … だけ違うときも、止まらずに滑らかに移る<br>・時間は、長すぎも短すぎもしない | [SPEC-MOVE-001](traceability-matrix.ja.md#spec-move-001)<br>[SPEC-MOVE-002](traceability-matrix.ja.md#spec-move-002) | [camera.test.ts](../../src/core/camera.test.ts) |
| <a id="ut-citation"></a>UT-CITATION | **文献を結び付ける**<br>・1 つ・並べた番号・範囲を結び付ける<br>・文献の書き方: …<br>・文献の見出し: …<br>・ない番号・リンク・コード・一覧の中の番号は、結び付けない<br>・文献の見出しがなければ、番号は文字のまま残す | [SPEC-CONTENT-011](traceability-matrix.ja.md#spec-content-011)<br>[SPEC-CONTENT-013](traceability-matrix.ja.md#spec-content-013) | [references.test.ts](../../src/core/references.test.ts) |
| <a id="ut-diagline"></a>UT-DIAGLINE | **図の部品を書いた行**<br>・フローチャートでは、形を書いた行を選び、文字の中の名前や見た目の行は選ばない<br>・クラス図と ER 図では、中身の終わりまでを選ぶ<br>・状態遷移図では、入れ子の枠・始まりと終わり・何行ものメモを選ぶ<br>・シーケンス図では、同じ相手への何本目かを数える<br>・見分けられない部品は、推測しない | [SPEC-PLACE-018](traceability-matrix.ja.md#spec-place-018) | [diagram-lines.test.ts](../../src/core/diagram-lines.test.ts) |
| <a id="ut-doc"></a>UT-DOC | **仕様書とマトリクスの中身**<br>・仕様ごとに、上位の要求・定数・種別・検証の方法をまとめる<br>・仕様の番号から、仕様書とマトリクスの同じ仕様へ移れる<br>・一覧に、グループごとの進み具合を書く<br>・英語でも、同じ中身を書く | [SPEC-ARCH-002](traceability-matrix.ja.md#spec-arch-002) | [documents.test.ts](../../tests/trace/documents.test.ts) |
| <a id="ut-facts"></a>UT-FACTS | **サイトにだけ出すもの**<br>・実装のリンクを、宣言の行へ向ける<br>・テストの番号の横に、ページの言語で結果を出す。結果のないものには何も付けない<br>・同じ番号のテストが 1 つでも失敗か未実行なら、合格にしない | [SPEC-ARCH-005](traceability-matrix.ja.md#spec-arch-005) | [pages.test.ts](../../tests/trace/pages.test.ts) |
| <a id="ut-figure"></a>UT-FIGURE | **図表に寄る範囲**<br>・図表の中心を、画面いっぱいに映す<br>・縦に長い図表は、高さに合わせる<br>・小さな画像には、上限までしか寄らない<br>・もう十分に大きければ、寄らない | [SPEC-CONTENT-014](traceability-matrix.ja.md#spec-content-014) | [figure.test.ts](../../src/viewer/figure.test.ts) |
| <a id="ut-files"></a>UT-FILES | **選んだフォルダの中のファイル**<br>・.md と .markdown だけを、名前の順に候補にする<br>・node_modules と .git の中は見ない | [SPEC-OPEN-001](traceability-matrix.ja.md#spec-open-001)<br>[SPEC-OPEN-003](traceability-matrix.ja.md#spec-open-003) | [files.test.ts](../../src/app/files.test.ts) |
| <a id="ut-flow"></a>UT-FLOW | **フローチャートの配置**<br>・前の問いへの指定を戻る矢印で結ぶ<br>・進む道を左から右へ真っすぐに、失敗の場面をその上下に置く<br>・代償の場面を、進む道と失敗の場面の間に置く<br>・戻る矢印が、問いの上にある箱を横切らないよう、失敗の場面を下に置く<br>・場面は重ならず、全体の範囲に入る<br>・矢印で、選択肢の行き先と、失敗から問いに戻る道を結ぶ | [SPEC-GAME-006](traceability-matrix.ja.md#spec-game-006) | [game.test.ts](../../src/core/game.test.ts) |
| <a id="ut-footnote"></a>UT-FOOTNOTE | **脚注を結び付ける**<br>・出てくる順に数え、中身は面の上に置かない<br>・何行も続く中身と、1 語だけの中身を読む<br>・すぐ下の区切り線・見出し・一覧は、中身に含めない<br>・脚注の中の脚注も、続けて数える<br>・中身のない脚注とコードの中は、書いた文字のまま残す<br>・見出しの脚注は、題名に入れない | [SPEC-CONTENT-010](traceability-matrix.ja.md#spec-content-010)<br>[SPEC-CONTENT-013](traceability-matrix.ja.md#spec-content-013) | [references.test.ts](../../src/core/references.test.ts) |
| <a id="ut-free"></a>UT-FREE | **自由な移動とズーム**<br>・… 倍にしても、マウスの下の場所は動かない<br>・引ける限界でも全体が見え、寄れる限界でも、いちばん小さな場面より近くまで寄れる<br>・ドラッグした分だけ、中身がマウスに付いて動く<br>・どれだけ動かしても、内容を見失わない | [SPEC-MOVE-007](traceability-matrix.ja.md#spec-move-007)<br>[SPEC-MOVE-008](traceability-matrix.ja.md#spec-move-008)<br>[SPEC-MOVE-010](traceability-matrix.ja.md#spec-move-010) | [camera.test.ts](../../src/core/camera.test.ts) |
| <a id="ut-game"></a>UT-GAME | **選んで進む発表の読み取り**<br>・選択肢の行き先と、結果の種類を読む。同じ名前の見出しも見分ける<br>・次に進む場面から、選択肢の結果を除く<br>・印か選択肢のどちらかがなければ、ふつうの発表にする<br>・代償の場面からは、先へ進める<br>・結末の場面で話を終え、後ろの場面へは進まない<br>・見出しへのリンクでない項目がある一覧は、選択肢にしない | [SPEC-GAME-001](traceability-matrix.ja.md#spec-game-001)<br>[SPEC-GAME-003](traceability-matrix.ja.md#spec-game-003) | [game.test.ts](../../src/core/game.test.ts) |
| <a id="ut-holes"></a>UT-HOLES | **話の穴**<br>・見出しだけの失敗を挙げ、ノートだけのものも含める<br>・すべての選択肢が同じ場面へ進む一覧を挙げる。選択肢が 1 つなら挙げない | [SPEC-GAME-011](traceability-matrix.ja.md#spec-game-011) | [game.test.ts](../../src/core/game.test.ts) |
| <a id="ut-image"></a>UT-IMAGE | **拡張機能が読んでよい画像を決める**<br>・フォルダの中の画像を、フォルダからのパスと種類にする<br>・フォルダの外は読まない: …<br>・画像でないものは読まない: … | [SPEC-PLACE-003](traceability-matrix.ja.md#spec-place-003) | [images.test.ts](../../src/core/images.test.ts) |
| <a id="ut-ink"></a>UT-INK | **ペンの線**<br>・筆圧が強いほど太くし、マウスでは選んだ太さにする<br>・消しゴムは、点の間の線に触れても当たる<br>・場面が増えても、題名が変わっても、書いた場面に付いていく | [SPEC-POINT-023](traceability-matrix.ja.md#spec-point-023)<br>[SPEC-POINT-025](traceability-matrix.ja.md#spec-point-025)<br>[SPEC-POINT-026](traceability-matrix.ja.md#spec-point-026) | [ink.test.ts](../../src/core/ink.test.ts) |
| <a id="ut-kind"></a>UT-KIND | **場面の種類の書き間違い**<br>・選択肢のある文書では、ない種類の名前を残す<br>・選択肢のない文書では、書いた人のメモかもしれないので、何もしない | [SPEC-GAME-008](traceability-matrix.ja.md#spec-game-008) | [game.test.ts](../../src/core/game.test.ts) |
| <a id="ut-lang"></a>UT-LANG | **言語を決める**<br>・ブラウザの表示言語が … なら … で出す<br>・URL の指定 …、前に選んだ言語 …、ブラウザ … の順に見て … | [SPEC-LANG-001](traceability-matrix.ja.md#spec-lang-001) | [messages.test.ts](../../src/app/messages.test.ts) |
| <a id="ut-layout"></a>UT-LAYOUT | **場面の配置**<br>・# の周りに置いた … 個の ## は、重ならない<br>・# の題名は、周りの ## より大きく見せる<br>・### は ## の枠の中に、小さく、本文と重ならずに置く<br>・文書に書いた順に、ページごとに止まる<br>・1 ページの場面は子を含む枠全体を、複数ページの場面は 1 ページずつ映す<br>・複数の # も重ならず、全体の範囲に収まる<br>・横に空きがあれば、子は縦に積まずに横へ並べる<br>・同じ入力からは、いつも同じ配置になる | [SPEC-SCENE-007](traceability-matrix.ja.md#spec-scene-007)<br>[SPEC-SCENE-008](traceability-matrix.ja.md#spec-scene-008)<br>[SPEC-SCENE-009](traceability-matrix.ja.md#spec-scene-009)<br>[SPEC-SCENE-010](traceability-matrix.ja.md#spec-scene-010) | [layout.test.ts](../../src/core/layout.test.ts) |
| <a id="ut-line"></a>UT-LINE | **場面を書いた行を覚える**<br>・見出しの行と、区切り線で分けたページの最初の行を、0 から数える<br>・front matter・改行の種類・コードの中の見出しがあっても、ずれない<br>・見出しの前の文と、空のページを消した後も、合っている | [SPEC-PLACE-007](traceability-matrix.ja.md#spec-place-007)<br>[SPEC-PLACE-008](traceability-matrix.ja.md#spec-place-008) | [parse.test.ts](../../src/core/parse.test.ts) |
| <a id="ut-math"></a>UT-MATH | **数式を見分ける**<br>・数式にする: …<br>・数式にしない: …<br>・見出しの数式は、題名に TeX で残す<br>・数式の後の場面も、書いた行がずれない<br>・数式の中の記号を、HTML として出さない | [SPEC-CONTENT-006](traceability-matrix.ja.md#spec-content-006)<br>[SPEC-CONTENT-007](traceability-matrix.ja.md#spec-content-007) | [markdown.test.ts](../../src/core/markdown.test.ts) |
| <a id="ut-matrix"></a>UT-MATRIX | **仕様とファイルの表**<br>・仕様とファイルの交わる所に、実装の印とテストの数を書く<br>・ほかのグループのファイルを、列に出さない<br>・同じ名前のファイルは、場所まで書く | [SPEC-ARCH-004](traceability-matrix.ja.md#spec-arch-004) | [documents.test.ts](../../tests/trace/documents.test.ts) |
| <a id="ut-matrixpage"></a>UT-MATRIXPAGE | **サイトの、仕様とファイルの表**<br>・その表だけに、見出しを固定する印を付ける | [SPEC-ARCH-004](traceability-matrix.ja.md#spec-arch-004) | [pages.test.ts](../../tests/trace/pages.test.ts) |
| <a id="ut-next"></a>UT-NEXT | **次の場面の指定**<br>・競合、行き先の誤り、自分への指定を知らせ、元の進み方を保つ | [SPEC-GAME-015](traceability-matrix.ja.md#spec-game-015) | [game.test.ts](../../src/core/game.test.ts) |
| <a id="ut-note"></a>UT-NOTE | **発表者ノートを読み取る**<br>・note: で始まるコメントを、書いた場面とページのノートにする<br>・1 つのページに書いた複数のノートは、順につなぐ<br>・最初の見出しより前のノートは、最初の場面に付ける<br>・ノートしかないページは作らず、前のページに付ける<br>・段落や箇条書きの中に書いたノートも拾い、コードの中は拾わない<br>・ほかのコメントは、ノートにしない | [SPEC-POINT-009](traceability-matrix.ja.md#spec-point-009) | [parse.test.ts](../../src/core/parse.test.ts) |
| <a id="ut-overview"></a>UT-OVERVIEW | **文書の入口になる、概要のページ**<br>・すべての文書と、同じ言語のアプリへ進める<br>・どの文書からも、左上の名前でアプリへ戻れる | [SPEC-ARCH-006](traceability-matrix.ja.md#spec-arch-006) | [pages.test.ts](../../tests/trace/pages.test.ts) |
| <a id="ut-page"></a>UT-PAGE | **文書をサイトのページにする**<br>・…へのリンクを、サイトで開ける先にする<br>・図を描き、見出しから目次を作る<br>・どのページにも、ロゴを出す<br>・どのページの上の並びからも、カバレッジを開ける | [SPEC-ARCH-003](traceability-matrix.ja.md#spec-arch-003)<br>[SPEC-OPEN-006](traceability-matrix.ja.md#spec-open-006) | [pages.test.ts](../../tests/trace/pages.test.ts) |
| <a id="ut-pagelang"></a>UT-PAGELANG | **文書の言語を切り替える**<br>・英語のページから、同じページの日本語版へ移れる<br>・日本語のページからも戻れ、文書の間のリンクは同じ言語の中でつながる | [SPEC-LANG-004](traceability-matrix.ja.md#spec-lang-004) | [pages.test.ts](../../tests/trace/pages.test.ts) |
| <a id="ut-paginate"></a>UT-PAGINATE | **高さでのページ分け**<br>・収まる内容は 1 ページのままにする<br>・高さを超えたら、ブロックの切れ目で次のページへ送る<br>・1 つで高さを超えるブロックは、途中で切らない<br>・先頭の見出しだけをページに残さない<br>・続きのページで繰り返すもの（見出しの行）の高さも数える<br>・ブロックがなければ、空の 1 ページにする | [SPEC-SCENE-004](traceability-matrix.ja.md#spec-scene-004) | [paginate.test.ts](../../src/core/paginate.test.ts) |
| <a id="ut-parse"></a>UT-PARSE | **見出しから場面を作る**<br>・見出し 1 つを 1 場面にし、階層を入れ子にする<br>・見出しの段が飛んでいても、直前の浅い見出しの中に入れる<br>・最初の見出しより前の内容も、場面として残す<br>・見出しのない文書も、1 つの場面にする<br>・コードの中の # は見出しとして扱わない<br>・区切り線で、同じ場面の中のページを分ける<br>・見出しの直前の区切り線で、空のページを作らない<br>・先頭の front matter は表示せず、title を文書の題名に使う<br>・front matter がなければ、最初の見出しを題名に使い、飾りは外す<br>・改行が CRLF でも、BOM が付いていても読める<br>・表示する内容がなければ、場面は 0 になる<br>・文書の後ろで定義したリンク先も使える<br>・文書の言語を、front matter か、かなの有無から決める: … | [SPEC-SCENE-001](traceability-matrix.ja.md#spec-scene-001)<br>[SPEC-SCENE-002](traceability-matrix.ja.md#spec-scene-002)<br>[SPEC-SCENE-003](traceability-matrix.ja.md#spec-scene-003)<br>[SPEC-SCENE-005](traceability-matrix.ja.md#spec-scene-005)<br>[SPEC-SCENE-006](traceability-matrix.ja.md#spec-scene-006)<br>[SPEC-LANG-006](traceability-matrix.ja.md#spec-lang-006) | [parse.test.ts](../../src/core/parse.test.ts) |
| <a id="ut-path"></a>UT-PATH | **手元の画像の場所**<br>・… から見た … は …<br>・… は手元のファイルではない | [SPEC-CONTENT-002](traceability-matrix.ja.md#spec-content-002) | [paths.test.ts](../../src/core/paths.test.ts) |
| <a id="ut-place"></a>UT-PLACE | **直した後も、いまの場面にとどまる**<br>・前に場面が増えても減っても、同じ題名の場面を選ぶ<br>・同じ題名がいくつもあれば、いちばん近い場面を選ぶ<br>・題名を直したときは、同じ順番の場面を選び、最後を越えない | [SPEC-PLACE-002](traceability-matrix.ja.md#spec-place-002) | [place.test.ts](../../src/core/place.test.ts) |
| <a id="ut-release"></a>UT-RELEASE | **公開してよい版か**<br>・タグ・版の番号・英日の変更履歴がそろえば、英語の変更点を返す<br>・タグと版の番号が違えば断る<br>・片方の変更履歴にその版がないか、中身が空なら断る | [SPEC-ARCH-007](traceability-matrix.ja.md#spec-arch-007) | [release.test.ts](../../tests/trace/release.test.ts) |
| <a id="ut-saved"></a>UT-SAVED | **書いたものの保存**<br>・保存した形から、同じ線と文字に戻る<br>・形の違うものは、受け取らない（…） | [SPEC-POINT-030](traceability-matrix.ja.md#spec-point-030)<br>[SPEC-POINT-031](traceability-matrix.ja.md#spec-point-031) | [saved.test.ts](../../src/core/saved.test.ts) |
| <a id="ut-stop"></a>UT-STOP | **カーソルのある行の場面を選ぶ**<br>・… 行目なら … 番目<br>・最初の場面より前の行なら、最初の場面を選ぶ | [SPEC-PLACE-007](traceability-matrix.ja.md#spec-place-007) | [place.test.ts](../../src/core/place.test.ts) |
| <a id="ut-testlink"></a>UT-TESTLINK | **テストの番号のリンク**<br>・マトリクスから、同じ言語のテスト仕様書の行へ移れる<br>・1 つの番号を分け合うテストでは、移る先を 1 つだけにする | [SPEC-ARCH-005](traceability-matrix.ja.md#spec-arch-005) | [documents.test.ts](../../tests/trace/documents.test.ts) |
| <a id="ut-text"></a>UT-TEXT | **画面の文の英語と日本語**<br>・index.html の文は、すべて日本語があり、使っていない日本語もない | [SPEC-LANG-003](traceability-matrix.ja.md#spec-lang-003) | [messages.test.ts](../../src/app/messages.test.ts) |
| <a id="ut-trace"></a>UT-TRACE | **要求・仕様・テストのつながりの検査**<br>・そろっていれば、何も言わない<br>・…を見つける<br>・ブラウザのテストの番号が重なっていれば見つける<br>・まだ作っていない仕様には、実装もテストも求めない<br>・制約には、実装の印を求めない<br>・印を、すぐ後ろの宣言と結び付ける | [SPEC-ARCH-002](traceability-matrix.ja.md#spec-arch-002) | [trace.test.ts](../../tests/trace/trace.test.ts) |
| <a id="ut-words"></a>UT-WORDS | **文書の英語と日本語**<br>・組になった文から、片方の言語を選ぶ<br>・…を見つける<br>・そろっていれば、何も言わない<br>・テストの名前を英語にし、訳のないものと、使わない訳を見つける<br>・値の入る場所の記号を、名前から除く<br>・英語版と日本語版で、見出し・表・箇条書き・図の並びが違う場所を見つける<br>・切り替えの「日本語」は、英語版に残っていてよい | [SPEC-LANG-005](traceability-matrix.ja.md#spec-lang-005) | [languages.test.ts](../../tests/trace/languages.test.ts) |

## システムテスト（ST）

| ID | 確かめること | 検証する仕様 | テストコード |
|---|---|---|---|
| <a id="st-box-01"></a>ST-BOX-01 | → で印の付いた所を順に囲み、終わると次の場面へ移る。← で逆にたどる | [SPEC-POINT-034](traceability-matrix.ja.md#spec-point-034)<br>[SPEC-POINT-035](traceability-matrix.ja.md#spec-point-035)<br>[SPEC-POINT-036](traceability-matrix.ja.md#spec-point-036) | [box.spec.ts](../../tests/e2e/box.spec.ts) |
| <a id="st-box-02"></a>ST-BOX-02 | 囲んでも文章の位置は変わらない。動きを減らす設定では、すぐに出す | [SPEC-POINT-036](traceability-matrix.ja.md#spec-point-036) | [box.spec.ts](../../tests/e2e/box.spec.ts) |
| <a id="st-box-03"></a>ST-BOX-03 | 強調の間は、いまの項目に印があるときだけ囲む。全体の表示と自由な移動では囲まない | [SPEC-POINT-037](traceability-matrix.ja.md#spec-point-037)<br>[SPEC-POINT-038](traceability-matrix.ja.md#spec-point-038) | [box.spec.ts](../../tests/e2e/box.spec.ts) |
| <a id="st-box-04"></a>ST-BOX-04 | 画像・図・表・一覧も囲め、書き出した HTML でも使える | [SPEC-POINT-034](traceability-matrix.ja.md#spec-point-034)<br>[SPEC-POINT-035](traceability-matrix.ja.md#spec-point-035)<br>[SPEC-EXPORT-002](traceability-matrix.ja.md#spec-export-002) | [box.spec.ts](../../tests/e2e/box.spec.ts) |
| <a id="st-box-05"></a>ST-BOX-05 | 囲んでいる間に保存しても、同じ所を囲んだまま新しい内容に変わる | [SPEC-POINT-035](traceability-matrix.ja.md#spec-point-035)<br>[SPEC-PLACE-011](traceability-matrix.ja.md#spec-place-011) | [command.spec.ts](../../tests/command/command.spec.ts) |
| <a id="st-command-01"></a>ST-COMMAND-01 | コマンドで開き、保存するたびに、いまの場面のまま新しい内容に変わる | [SPEC-PLACE-010](traceability-matrix.ja.md#spec-place-010)<br>[SPEC-PLACE-011](traceability-matrix.ja.md#spec-place-011)<br>[SPEC-PLACE-012](traceability-matrix.ja.md#spec-place-012) | [command.spec.ts](../../tests/command/command.spec.ts) |
| <a id="st-command-02"></a>ST-COMMAND-02 | 合言葉のない URL・ほかの名前での接続・フォルダの外のファイルを断る | [SPEC-PLACE-012](traceability-matrix.ja.md#spec-place-012)<br>[SPEC-PLACE-013](traceability-matrix.ja.md#spec-place-013) | [command.spec.ts](../../tests/command/command.spec.ts) |
| <a id="st-command-03"></a>ST-COMMAND-03 | 使い方と版を出し、開けないファイルのときは理由を出して終わる | [SPEC-PLACE-010](traceability-matrix.ja.md#spec-place-010) | [command.spec.ts](../../tests/command/command.spec.ts) |
| <a id="st-command-04"></a>ST-COMMAND-04 | 窓を出さずに HTML に書き出し、書き込みは選んだときだけ含める | [SPEC-PLACE-014](traceability-matrix.ja.md#spec-place-014)<br>[SPEC-PLACE-015](traceability-matrix.ja.md#spec-place-015)<br>[SPEC-PLACE-016](traceability-matrix.ja.md#spec-place-016) | [command.spec.ts](../../tests/command/command.spec.ts) |
| <a id="st-command-05"></a>ST-COMMAND-05 | 書き出せないときは、理由を出して失敗として終わり、文書を上書きしない | [SPEC-PLACE-014](traceability-matrix.ja.md#spec-place-014)<br>[SPEC-PLACE-016](traceability-matrix.ja.md#spec-place-016) | [command.spec.ts](../../tests/command/command.spec.ts) |
| <a id="st-content-01"></a>ST-CONTENT-01 | Mermaid の図を描き、描けない図は理由とコードを見せる | [SPEC-CONTENT-001](traceability-matrix.ja.md#spec-content-001) | [present.spec.ts](../../tests/e2e/present.spec.ts) |
| <a id="st-content-02"></a>ST-CONTENT-02 | フォルダを開くと、手元の画像を表示し、ない画像は知らせる | [SPEC-CONTENT-002](traceability-matrix.ja.md#spec-content-002) | [present.spec.ts](../../tests/e2e/present.spec.ts) |
| <a id="st-content-03"></a>ST-CONTENT-03 | Markdown の中のスクリプトは動かさない | [SPEC-CONTENT-005](traceability-matrix.ja.md#spec-content-005) | [present.spec.ts](../../tests/e2e/present.spec.ts) |
| <a id="st-content-04"></a>ST-CONTENT-04 | コードに色を付け、リンクは新しいタブで開く | [SPEC-CONTENT-003](traceability-matrix.ja.md#spec-content-003)<br>[SPEC-CONTENT-004](traceability-matrix.ja.md#spec-content-004) | [open.spec.ts](../../tests/e2e/open.spec.ts) |
| <a id="st-diag-01"></a>ST-DIAG-01 | → でブロックを定義の順に強調し、終わると次の場面へ移る。← で逆にたどる | [SPEC-POINT-014](traceability-matrix.ja.md#spec-point-014)<br>[SPEC-POINT-015](traceability-matrix.ja.md#spec-point-015) | [diagram-spotlight.spec.ts](../../tests/e2e/diagram-spotlight.spec.ts) |
| <a id="st-diag-02"></a>ST-DIAG-02 | いまのブロックへ入る矢印とその文字だけを残し、図の外の文章は薄くしない | [SPEC-POINT-016](traceability-matrix.ja.md#spec-point-016) | [diagram-spotlight.spec.ts](../../tests/e2e/diagram-spotlight.spec.ts) |
| <a id="st-diag-03"></a>ST-DIAG-03 | ブロックをクリックすると強調し、ドラッグでは変わらない | [SPEC-POINT-017](traceability-matrix.ja.md#spec-point-017) | [diagram-spotlight.spec.ts](../../tests/e2e/diagram-spotlight.spec.ts) |
| <a id="st-diag-04"></a>ST-DIAG-04 | 文章の強調とは同時に使わず、全体の表示と自由な移動では、すべて濃く戻る | [SPEC-POINT-014](traceability-matrix.ja.md#spec-point-014)<br>[SPEC-POINT-008](traceability-matrix.ja.md#spec-point-008) | [diagram-spotlight.spec.ts](../../tests/e2e/diagram-spotlight.spec.ts) |
| <a id="st-diag-05"></a>ST-DIAG-05 | 状態遷移図・クラス図・ER 図でもたどれ、見分けられない図は全体で 1 つにする | [SPEC-POINT-015](traceability-matrix.ja.md#spec-point-015)<br>[SPEC-POINT-016](traceability-matrix.ja.md#spec-point-016) | [diagram-spotlight.spec.ts](../../tests/e2e/diagram-spotlight.spec.ts) |
| <a id="st-diag-06"></a>ST-DIAG-06 | 図の強調を、ボタンでも切り替えられ、書き出した HTML でも最初から使える | [SPEC-POINT-014](traceability-matrix.ja.md#spec-point-014)<br>[SPEC-EXPORT-002](traceability-matrix.ja.md#spec-export-002)<br>[SPEC-EXPORT-003](traceability-matrix.ja.md#spec-export-003) | [diagram-spotlight.spec.ts](../../tests/e2e/diagram-spotlight.spec.ts) |
| <a id="st-diag-07"></a>ST-DIAG-07 | シーケンス図では、メッセージとメモを上から順にたどり、クリックでも選べる | [SPEC-POINT-018](traceability-matrix.ja.md#spec-point-018)<br>[SPEC-POINT-017](traceability-matrix.ja.md#spec-point-017) | [diagram-spotlight.spec.ts](../../tests/e2e/diagram-spotlight.spec.ts) |
| <a id="st-diag-08"></a>ST-DIAG-08 | 状態遷移図では、入れ子の枠も中の状態の前にたどり、中も一緒に強調する | [SPEC-POINT-019](traceability-matrix.ja.md#spec-point-019) | [diagram-spotlight.spec.ts](../../tests/e2e/diagram-spotlight.spec.ts) |
| <a id="st-diag-09"></a>ST-DIAG-09 | 矢印かその文字をクリックすると、両端と一緒に強調し、順番は変えない | [SPEC-POINT-020](traceability-matrix.ja.md#spec-point-020) | [diagram-spotlight.spec.ts](../../tests/e2e/diagram-spotlight.spec.ts) |
| <a id="st-diag-10"></a>ST-DIAG-10 | 状態遷移図のメモを強調すると、つなぐ線も濃くなる | [SPEC-POINT-021](traceability-matrix.ja.md#spec-point-021) | [diagram-spotlight.spec.ts](../../tests/e2e/diagram-spotlight.spec.ts) |
| <a id="st-docs-01"></a>ST-DOCS-01 | 最初の画面から、同じ言語の文書へ進める | [SPEC-LANG-004](traceability-matrix.ja.md#spec-lang-004)<br>[SPEC-ARCH-006](traceability-matrix.ja.md#spec-arch-006) | [open.spec.ts](../../tests/e2e/open.spec.ts) |
| <a id="st-export-01"></a>ST-EXPORT-01 | 書き出した HTML だけで、図も画像もそのまま発表できる | [SPEC-EXPORT-001](traceability-matrix.ja.md#spec-export-001)<br>[SPEC-EXPORT-005](traceability-matrix.ja.md#spec-export-005) | [present.spec.ts](../../tests/e2e/present.spec.ts) |
| <a id="st-figure-01"></a>ST-FIGURE-01 | 画像と表をクリックすると寄り、もう一度で元の場面に戻る | [SPEC-CONTENT-014](traceability-matrix.ja.md#spec-content-014) | [figures.spec.ts](../../tests/e2e/figures.spec.ts) |
| <a id="st-figure-02"></a>ST-FIGURE-02 | 寄っている間も、ドラッグ・画面の大きさの変更・Esc・矢印キーが効く | [SPEC-CONTENT-014](traceability-matrix.ja.md#spec-content-014) | [figures.spec.ts](../../tests/e2e/figures.spec.ts) |
| <a id="st-figure-03"></a>ST-FIGURE-03 | 図に寄る。図の強調・ペン・リンクのクリックでは寄らない | [SPEC-CONTENT-014](traceability-matrix.ja.md#spec-content-014)<br>[SPEC-CONTENT-015](traceability-matrix.ja.md#spec-content-015) | [figures.spec.ts](../../tests/e2e/figures.spec.ts) |
| <a id="st-figure-04"></a>ST-FIGURE-04 | 書き出した HTML でも、図表に寄れる | [SPEC-CONTENT-014](traceability-matrix.ja.md#spec-content-014) | [figures.spec.ts](../../tests/e2e/figures.spec.ts) |
| <a id="st-free-01"></a>ST-FREE-01 | ドラッグした分だけ動き、→ で次の場面へ、← で元の大きさの場面へ戻る | [SPEC-MOVE-007](traceability-matrix.ja.md#spec-move-007)<br>[SPEC-MOVE-009](traceability-matrix.ja.md#spec-move-009) | [free.spec.ts](../../tests/e2e/free.spec.ts) |
| <a id="st-free-02"></a>ST-FREE-02 | ホイールで、マウスの位置を中心にズームする | [SPEC-MOVE-008](traceability-matrix.ja.md#spec-move-008) | [free.spec.ts](../../tests/e2e/free.spec.ts) |
| <a id="st-free-03"></a>ST-FREE-03 | + と - でズームし、Escape でいまの場面に戻る | [SPEC-MOVE-008](traceability-matrix.ja.md#spec-move-008)<br>[SPEC-MOVE-009](traceability-matrix.ja.md#spec-move-009) | [free.spec.ts](../../tests/e2e/free.spec.ts) |
| <a id="st-free-04"></a>ST-FREE-04 | 最初の場面で動かした後は ← で、最後の全体の表示で動かした後は → で、元の位置に戻る | [SPEC-MOVE-009](traceability-matrix.ja.md#spec-move-009) | [free.spec.ts](../../tests/e2e/free.spec.ts) |
| <a id="st-free-05"></a>ST-FREE-05 | リンクはクリックで開き、リンクの上からドラッグしても開かない | [SPEC-MOVE-007](traceability-matrix.ja.md#spec-move-007) | [free.spec.ts](../../tests/e2e/free.spec.ts) |
| <a id="st-free-06"></a>ST-FREE-06 | 文字は、Shift を押しながらのドラッグで選べる | [SPEC-MOVE-011](traceability-matrix.ja.md#spec-move-011) | [free.spec.ts](../../tests/e2e/free.spec.ts) |
| <a id="st-free-07"></a>ST-FREE-07 | 全体の表示でもドラッグとズームができ、その後のクリックで場面へ移る | [SPEC-MOVE-006](traceability-matrix.ja.md#spec-move-006)<br>[SPEC-MOVE-007](traceability-matrix.ja.md#spec-move-007)<br>[SPEC-MOVE-008](traceability-matrix.ja.md#spec-move-008) | [free.spec.ts](../../tests/e2e/free.spec.ts) |
| <a id="st-game-01"></a>ST-GAME-01 | → と Enter で選び、失敗したら問いに戻って、選び直せる | [SPEC-GAME-001](traceability-matrix.ja.md#spec-game-001)<br>[SPEC-GAME-002](traceability-matrix.ja.md#spec-game-002)<br>[SPEC-GAME-003](traceability-matrix.ja.md#spec-game-003)<br>[SPEC-GAME-004](traceability-matrix.ja.md#spec-game-004) | [game.spec.ts](../../tests/e2e/game.spec.ts) |
| <a id="st-game-02"></a>ST-GAME-02 | クリックと番号のキーでも選べ、着くと見た目が変わる | [SPEC-GAME-002](traceability-matrix.ja.md#spec-game-002)<br>[SPEC-GAME-003](traceability-matrix.ja.md#spec-game-003)<br>[SPEC-GAME-005](traceability-matrix.ja.md#spec-game-005) | [game.spec.ts](../../tests/e2e/game.spec.ts) |
| <a id="st-game-03"></a>ST-GAME-03 | 動きを減らす設定では、紙吹雪を出さない | [SPEC-GAME-005](traceability-matrix.ja.md#spec-game-005) | [game.spec.ts](../../tests/e2e/game.spec.ts) |
| <a id="st-game-04"></a>ST-GAME-04 | 地図に通った道が残り、書き出した HTML でも選んで進める | [SPEC-GAME-006](traceability-matrix.ja.md#spec-game-006)<br>[SPEC-GAME-007](traceability-matrix.ja.md#spec-game-007) | [game.spec.ts](../../tests/e2e/game.spec.ts) |
| <a id="st-game-05"></a>ST-GAME-05 | 印のない文書の目次は、ふつうのリンクのまま | [SPEC-GAME-001](traceability-matrix.ja.md#spec-game-001) | [game.spec.ts](../../tests/e2e/game.spec.ts) |
| <a id="st-game-06"></a>ST-GAME-06 | 代償の場面からは、進むことも、選び直すこともできる | [SPEC-GAME-003](traceability-matrix.ja.md#spec-game-003)<br>[SPEC-GAME-005](traceability-matrix.ja.md#spec-game-005) | [game.spec.ts](../../tests/e2e/game.spec.ts) |
| <a id="st-game-07"></a>ST-GAME-07 | ない種類を書くと、使える種類と一緒にその場面で知らせる | [SPEC-GAME-008](traceability-matrix.ja.md#spec-game-008) | [game.spec.ts](../../tests/e2e/game.spec.ts) |
| <a id="st-game-08"></a>ST-GAME-08 | 結末で話が終わり、別の道を試せる。見ていない結末は隠す | [SPEC-GAME-007](traceability-matrix.ja.md#spec-game-007)<br>[SPEC-GAME-009](traceability-matrix.ja.md#spec-game-009) | [game.spec.ts](../../tests/e2e/game.spec.ts) |
| <a id="st-game-09"></a>ST-GAME-09 | 選択肢の行き先がなければ、一覧の上で知らせる | [SPEC-GAME-010](traceability-matrix.ja.md#spec-game-010) | [game.spec.ts](../../tests/e2e/game.spec.ts) |
| <a id="st-game-10"></a>ST-GAME-10 | 結果が変わらない問いと、理由のない失敗を、その場面で知らせる | [SPEC-GAME-011](traceability-matrix.ja.md#spec-game-011) | [game.spec.ts](../../tests/e2e/game.spec.ts) |
| <a id="st-game-11"></a>ST-GAME-11 | 通常モードで全場面を順に見せ、ゲームに戻すと先頭から選び直せる | [SPEC-GAME-012](traceability-matrix.ja.md#spec-game-012) | [game.spec.ts](../../tests/e2e/game.spec.ts) |
| <a id="st-game-12"></a>ST-GAME-12 | 書き出したときのモードで開き、HTML でも切り替えられる | [SPEC-GAME-013](traceability-matrix.ja.md#spec-game-013) | [game.spec.ts](../../tests/e2e/game.spec.ts) |
| <a id="st-game-13"></a>ST-GAME-13 | 指定した解説だけを経て合流し、実際に通った道を戻る | [SPEC-GAME-014](traceability-matrix.ja.md#spec-game-014) | [game.spec.ts](../../tests/e2e/game.spec.ts) |
| <a id="st-game-14"></a>ST-GAME-14 | 行き先の指定を誤った場面で知らせ、元の順で進む | [SPEC-GAME-015](traceability-matrix.ja.md#spec-game-015) | [game.spec.ts](../../tests/e2e/game.spec.ts) |
| <a id="st-guide-01"></a>ST-GUIDE-01 | 書き出した HTML を開くと、操作の案内を少しの間だけ出す | [SPEC-EXPORT-004](traceability-matrix.ja.md#spec-export-004) | [guide.spec.ts](../../tests/e2e/guide.spec.ts) |
| <a id="st-lang-01"></a>ST-LANG-01 | 画面・見本・知らせを、すべて英語で出す | [SPEC-LANG-001](traceability-matrix.ja.md#spec-lang-001)<br>[SPEC-LANG-003](traceability-matrix.ja.md#spec-lang-003)<br>[SPEC-OPEN-004](traceability-matrix.ja.md#spec-open-004) | [language.spec.ts](../../tests/e2e/language.spec.ts) |
| <a id="st-lang-02"></a>ST-LANG-02 | 日本語のブラウザでは、画面も見本も日本語で出す | [SPEC-LANG-001](traceability-matrix.ja.md#spec-lang-001)<br>[SPEC-LANG-003](traceability-matrix.ja.md#spec-lang-003)<br>[SPEC-OPEN-005](traceability-matrix.ja.md#spec-open-005) | [language.spec.ts](../../tests/e2e/language.spec.ts) |
| <a id="st-lang-03"></a>ST-LANG-03 | 表示する文書と、書き出した HTML には、文書の言語を付ける | [SPEC-LANG-006](traceability-matrix.ja.md#spec-lang-006) | [language.spec.ts](../../tests/e2e/language.spec.ts) |
| <a id="st-lang-04"></a>ST-LANG-04 | 右上のリンクで言語を切り替え、次に開いたときも覚えている | [SPEC-LANG-002](traceability-matrix.ja.md#spec-lang-002) | [language.spec.ts](../../tests/e2e/language.spec.ts) |
| <a id="st-lang-05"></a>ST-LANG-05 | URL で指定した言語で開き、その指定は次には残さない | [SPEC-LANG-001](traceability-matrix.ja.md#spec-lang-001)<br>[SPEC-LANG-002](traceability-matrix.ja.md#spec-lang-002) | [language.spec.ts](../../tests/e2e/language.spec.ts) |
| <a id="st-lang-06"></a>ST-LANG-06 | 発表中は、言語の切り替えを出さない | [SPEC-LANG-002](traceability-matrix.ja.md#spec-lang-002) | [language.spec.ts](../../tests/e2e/language.spec.ts) |
| <a id="st-lang-07"></a>ST-LANG-07 | 狭い画面でも、切り替えが題名に重ならない | [SPEC-LANG-002](traceability-matrix.ja.md#spec-lang-002) | [language.spec.ts](../../tests/e2e/language.spec.ts) |
| <a id="st-laser-01"></a>ST-LASER-01 | L で赤い点をマウスの位置に出し、もう一度押すと消す | [SPEC-POINT-001](traceability-matrix.ja.md#spec-point-001) | [laser.spec.ts](../../tests/e2e/laser.spec.ts) |
| <a id="st-laser-02"></a>ST-LASER-02 | 動かすと軌跡が残り、少しすると点だけになる | [SPEC-POINT-002](traceability-matrix.ja.md#spec-point-002) | [laser.spec.ts](../../tests/e2e/laser.spec.ts) |
| <a id="st-laser-03"></a>ST-LASER-03 | C で色を変え、次に開いたときも覚えている | [SPEC-POINT-003](traceability-matrix.ja.md#spec-point-003) | [laser.spec.ts](../../tests/e2e/laser.spec.ts) |
| <a id="st-laser-04"></a>ST-LASER-04 | 出したままでも、場面の移動・ドラッグ・全体の表示とクリックができる | [SPEC-POINT-004](traceability-matrix.ja.md#spec-point-004) | [laser.spec.ts](../../tests/e2e/laser.spec.ts) |
| <a id="st-laser-05"></a>ST-LASER-05 | ボタンでも出せ、指している間は、上の端へ行くまで操作の欄を出さない | [SPEC-POINT-001](traceability-matrix.ja.md#spec-point-001)<br>[SPEC-POINT-004](traceability-matrix.ja.md#spec-point-004) | [laser.spec.ts](../../tests/e2e/laser.spec.ts) |
| <a id="st-laser-06"></a>ST-LASER-06 | 書き出した HTML でも使える | [SPEC-EXPORT-002](traceability-matrix.ja.md#spec-export-002) | [laser.spec.ts](../../tests/e2e/laser.spec.ts) |
| <a id="st-math-01"></a>ST-MATH-01 | 行の中と独立した行の数式を表示し、金額は文字のまま残す | [SPEC-CONTENT-006](traceability-matrix.ja.md#spec-content-006)<br>[SPEC-CONTENT-007](traceability-matrix.ja.md#spec-content-007) | [math.spec.ts](../../tests/e2e/math.spec.ts) |
| <a id="st-math-02"></a>ST-MATH-02 | 読み取れない数式は、理由と元の文字を見せ、危険な命令は動かさない | [SPEC-CONTENT-008](traceability-matrix.ja.md#spec-content-008)<br>[SPEC-CONTENT-005](traceability-matrix.ja.md#spec-content-005) | [math.spec.ts](../../tests/e2e/math.spec.ts) |
| <a id="st-math-03"></a>ST-MATH-03 | ページより広い数式は、番号が付いていても、収まるまで縮める | [SPEC-CONTENT-009](traceability-matrix.ja.md#spec-content-009) | [math.spec.ts](../../tests/e2e/math.spec.ts) |
| <a id="st-math-04"></a>ST-MATH-04 | 書き出した HTML でも、ネットワークなしで同じ数式を表示する | [SPEC-EXPORT-001](traceability-matrix.ja.md#spec-export-001)<br>[SPEC-EXPORT-005](traceability-matrix.ja.md#spec-export-005) | [math.spec.ts](../../tests/e2e/math.spec.ts) |
| <a id="st-memo-01"></a>ST-MEMO-01 | T を押してクリックした所に文字を書き、打っている間はキーで発表を動かさない | [SPEC-POINT-028](traceability-matrix.ja.md#spec-point-028) | [memo.spec.ts](../../tests/e2e/memo.spec.ts) |
| <a id="st-memo-02"></a>ST-MEMO-02 | 書いた文字をクリックして直し、空にすると消え、どちらも元に戻せる | [SPEC-POINT-028](traceability-matrix.ja.md#spec-point-028) | [memo.spec.ts](../../tests/e2e/memo.spec.ts) |
| <a id="st-memo-03"></a>ST-MEMO-03 | 色と大きさを選べ、打っている途中でも変えられる | [SPEC-POINT-029](traceability-matrix.ja.md#spec-point-029) | [memo.spec.ts](../../tests/e2e/memo.spec.ts) |
| <a id="st-memo-04"></a>ST-MEMO-04 | 消しゴムと全部消すが文字にも効き、ズームしても書いた所に残る | [SPEC-POINT-029](traceability-matrix.ja.md#spec-point-029) | [memo.spec.ts](../../tests/e2e/memo.spec.ts) |
| <a id="st-move-01"></a>ST-MOVE-01 | 矢印キーで場面を順にたどり、いまの場面が画面に収まる | [SPEC-MOVE-001](traceability-matrix.ja.md#spec-move-001) | [present.spec.ts](../../tests/e2e/present.spec.ts) |
| <a id="st-move-02"></a>ST-MOVE-02 | 場面の間を、途中の位置を通って滑らかに移る | [SPEC-MOVE-002](traceability-matrix.ja.md#spec-move-002) | [present.spec.ts](../../tests/e2e/present.spec.ts) |
| <a id="st-move-03"></a>ST-MOVE-03 | 同じ場面のほかのページは薄くし、全体の表示では元に戻す | [SPEC-MOVE-004](traceability-matrix.ja.md#spec-move-004) | [present.spec.ts](../../tests/e2e/present.spec.ts) |
| <a id="st-move-04"></a>ST-MOVE-04 | 最後の場面の次は全体を表示し、← で最後の場面に戻る。最初の場面より前へは動かない | [SPEC-MOVE-003](traceability-matrix.ja.md#spec-move-003) | [present.spec.ts](../../tests/e2e/present.spec.ts) |
| <a id="st-move-05"></a>ST-MOVE-05 | 全体を表示し、場面をクリックするとそこへ移る | [SPEC-MOVE-006](traceability-matrix.ja.md#spec-move-006) | [present.spec.ts](../../tests/e2e/present.spec.ts) |
| <a id="st-move-06"></a>ST-MOVE-06 | 動きを減らす設定では、すぐに切り替える | [SPEC-MOVE-005](traceability-matrix.ja.md#spec-move-005) | [open.spec.ts](../../tests/e2e/open.spec.ts) |
| <a id="st-move-07"></a>ST-MOVE-07 | F で全画面にし、もう一度押すと戻す | [SPEC-MOVE-012](traceability-matrix.ja.md#spec-move-012) | [open.spec.ts](../../tests/e2e/open.spec.ts) |
| <a id="st-move-08"></a>ST-MOVE-08 | マウスが止まるとボタンを隠し、動かすとまた出す | [SPEC-MOVE-013](traceability-matrix.ja.md#spec-move-013) | [open.spec.ts](../../tests/e2e/open.spec.ts) |
| <a id="st-move-09"></a>ST-MOVE-09 | 使っている機能のボタンだけを塗りつぶし、キーで切り替えても、開き直しても合わせる | [SPEC-MOVE-014](traceability-matrix.ja.md#spec-move-014) | [toolbar.spec.ts](../../tests/e2e/toolbar.spec.ts) |
| <a id="st-note-01"></a>ST-NOTE-01 | P で別の窓に、いまのノートと次の場面を出し、発表に合わせて変える | [SPEC-POINT-010](traceability-matrix.ja.md#spec-point-010) | [notes.spec.ts](../../tests/e2e/notes.spec.ts) |
| <a id="st-note-02"></a>ST-NOTE-02 | ノートの窓のキーとボタンでも、発表を進められる | [SPEC-POINT-011](traceability-matrix.ja.md#spec-point-011) | [notes.spec.ts](../../tests/e2e/notes.spec.ts) |
| <a id="st-note-03"></a>ST-NOTE-03 | 聞く人の画面と、書き出した HTML には、ノートを入れない | [SPEC-POINT-009](traceability-matrix.ja.md#spec-point-009)<br>[SPEC-POINT-012](traceability-matrix.ja.md#spec-point-012) | [notes.spec.ts](../../tests/e2e/notes.spec.ts) |
| <a id="st-note-04"></a>ST-NOTE-04 | 発表を閉じるとノートの窓も閉じ、ボタンで開き直せる | [SPEC-POINT-010](traceability-matrix.ja.md#spec-point-010) | [notes.spec.ts](../../tests/e2e/notes.spec.ts) |
| <a id="st-note-05"></a>ST-NOTE-05 | ノートの文字の大きさを変え、次に開いたときも覚えている | [SPEC-POINT-013](traceability-matrix.ja.md#spec-point-013) | [notes.spec.ts](../../tests/e2e/notes.spec.ts) |
| <a id="st-note-06"></a>ST-NOTE-06 | ノートの窓にも、ロゴを出す | [SPEC-OPEN-006](traceability-matrix.ja.md#spec-open-006) | [notes.spec.ts](../../tests/e2e/notes.spec.ts) |
| <a id="st-open-01"></a>ST-OPEN-01 | 複数の Markdown があれば選べ、なければ知らせる | [SPEC-OPEN-001](traceability-matrix.ja.md#spec-open-001)<br>[SPEC-OPEN-003](traceability-matrix.ja.md#spec-open-003)<br>[SPEC-OPEN-004](traceability-matrix.ja.md#spec-open-004) | [present.spec.ts](../../tests/e2e/present.spec.ts) |
| <a id="st-open-02"></a>ST-OPEN-02 | ファイルやフォルダをドロップすると開く | [SPEC-OPEN-002](traceability-matrix.ja.md#spec-open-002) | [open.spec.ts](../../tests/e2e/open.spec.ts) |
| <a id="st-open-03"></a>ST-OPEN-03 | タブと最初の画面にロゴを出し、書き出した HTML にも入れる | [SPEC-OPEN-006](traceability-matrix.ja.md#spec-open-006) | [open.spec.ts](../../tests/e2e/open.spec.ts) |
| <a id="st-open-04"></a>ST-OPEN-04 | 応用の見本を、ボタンと URL で開いて遊べる | [SPEC-OPEN-007](traceability-matrix.ja.md#spec-open-007) | [open.spec.ts](../../tests/e2e/open.spec.ts) |
| <a id="st-pen-01"></a>ST-PEN-01 | W で、ドラッグした所に線を引き、もう一度押すと移動に戻る | [SPEC-POINT-022](traceability-matrix.ja.md#spec-point-022) | [pen.spec.ts](../../tests/e2e/pen.spec.ts) |
| <a id="st-pen-02"></a>ST-PEN-02 | 使っている間も → で場面を移れ、クリックでは移らず、Esc で終える | [SPEC-POINT-022](traceability-matrix.ja.md#spec-point-022) | [pen.spec.ts](../../tests/e2e/pen.spec.ts) |
| <a id="st-pen-03"></a>ST-PEN-03 | 場面を移ってもズームしても、書いた所に残る | [SPEC-POINT-026](traceability-matrix.ja.md#spec-point-026) | [pen.spec.ts](../../tests/e2e/pen.spec.ts) |
| <a id="st-pen-04"></a>ST-PEN-04 | ペンタブレットでは、筆圧で太さが変わる | [SPEC-POINT-023](traceability-matrix.ja.md#spec-point-023) | [pen.spec.ts](../../tests/e2e/pen.spec.ts) |
| <a id="st-pen-05"></a>ST-PEN-05 | 色と太さを変えられ、次に開いたときも覚えている | [SPEC-POINT-024](traceability-matrix.ja.md#spec-point-024) | [pen.spec.ts](../../tests/e2e/pen.spec.ts) |
| <a id="st-pen-06"></a>ST-PEN-06 | 消しゴムで触れた線を消し、消したことも元に戻せる | [SPEC-POINT-025](traceability-matrix.ja.md#spec-point-025) | [pen.spec.ts](../../tests/e2e/pen.spec.ts) |
| <a id="st-pen-07"></a>ST-PEN-07 | ボタンでも使え、レーザーとは同時に使わない | [SPEC-POINT-022](traceability-matrix.ja.md#spec-point-022) | [pen.spec.ts](../../tests/e2e/pen.spec.ts) |
| <a id="st-pen-08"></a>ST-PEN-08 | 書き出した HTML でも書ける | [SPEC-POINT-027](traceability-matrix.ja.md#spec-point-027) | [pen.spec.ts](../../tests/e2e/pen.spec.ts) |
| <a id="st-privacy-01"></a>ST-PRIVACY-01 | 最初の画面に、ファイルを外へ送らないことを示す | [SPEC-PRIVACY-003](traceability-matrix.ja.md#spec-privacy-003) | [present.spec.ts](../../tests/e2e/present.spec.ts) |
| <a id="st-privacy-02"></a>ST-PRIVACY-02 | 文書を開いて書き出しても、外と通信せず、通信しようとしても止める | [SPEC-PRIVACY-001](traceability-matrix.ja.md#spec-privacy-001)<br>[SPEC-PRIVACY-002](traceability-matrix.ja.md#spec-privacy-002) | [present.spec.ts](../../tests/e2e/present.spec.ts) |
| <a id="st-ref-01"></a>ST-REF-01 | 番号をクリックすると、脚注と文献を場面を変えずに見せる | [SPEC-CONTENT-010](traceability-matrix.ja.md#spec-content-010)<br>[SPEC-CONTENT-011](traceability-matrix.ja.md#spec-content-011)<br>[SPEC-CONTENT-012](traceability-matrix.ja.md#spec-content-012) | [references.spec.ts](../../tests/e2e/references.spec.ts) |
| <a id="st-ref-02"></a>ST-REF-02 | Esc・ほかの所のクリック・移動で閉じ、札の上では発表を動かさない | [SPEC-CONTENT-012](traceability-matrix.ja.md#spec-content-012) | [references.spec.ts](../../tests/e2e/references.spec.ts) |
| <a id="st-ref-03"></a>ST-REF-03 | 全体の表示では、番号の上のクリックでも、その場面へ移る | [SPEC-CONTENT-012](traceability-matrix.ja.md#spec-content-012)<br>[SPEC-MOVE-006](traceability-matrix.ja.md#spec-move-006) | [references.spec.ts](../../tests/e2e/references.spec.ts) |
| <a id="st-ref-04"></a>ST-REF-04 | 書き出した HTML でも、番号で中身を見られる | [SPEC-CONTENT-012](traceability-matrix.ja.md#spec-content-012)<br>[SPEC-EXPORT-001](traceability-matrix.ja.md#spec-export-001) | [references.spec.ts](../../tests/e2e/references.spec.ts) |
| <a id="st-save-01"></a>ST-SAVE-01 | 線と文字を保存し、文書と一緒に開くと同じ場面に戻る | [SPEC-POINT-030](traceability-matrix.ja.md#spec-point-030)<br>[SPEC-POINT-031](traceability-matrix.ja.md#spec-point-031) | [save.spec.ts](../../tests/e2e/save.spec.ts) |
| <a id="st-save-02"></a>ST-SAVE-02 | 読めないファイルのときは知らせて、書いたものなしで開く | [SPEC-POINT-031](traceability-matrix.ja.md#spec-point-031) | [save.spec.ts](../../tests/e2e/save.spec.ts) |
| <a id="st-save-03"></a>ST-SAVE-03 | 書いたものがあるときだけ、書き出す HTML に含めるかを選べる | [SPEC-POINT-030](traceability-matrix.ja.md#spec-point-030)<br>[SPEC-POINT-033](traceability-matrix.ja.md#spec-point-033) | [save.spec.ts](../../tests/e2e/save.spec.ts) |
| <a id="st-split-01"></a>ST-SPLIT-01 | 長い表を行の間で分け、見出しの行と列の幅をそろえる | [SPEC-SCENE-011](traceability-matrix.ja.md#spec-scene-011)<br>[SPEC-SCENE-012](traceability-matrix.ja.md#spec-scene-012) | [split.spec.ts](../../tests/e2e/split.spec.ts) |
| <a id="st-split-02"></a>ST-SPLIT-02 | 長い一覧を項目の間で分け、番号を続ける | [SPEC-SCENE-011](traceability-matrix.ja.md#spec-scene-011)<br>[SPEC-SCENE-013](traceability-matrix.ja.md#spec-scene-013) | [split.spec.ts](../../tests/e2e/split.spec.ts) |
| <a id="st-split-03"></a>ST-SPLIT-03 | 長いコードを行の間で分け、色付けを保つ | [SPEC-SCENE-011](traceability-matrix.ja.md#spec-scene-011)<br>[SPEC-SCENE-014](traceability-matrix.ja.md#spec-scene-014) | [split.spec.ts](../../tests/e2e/split.spec.ts) |
| <a id="st-split-04"></a>ST-SPLIT-04 | 収まる表と一覧は分けず、分けた一覧も順に強調できる | [SPEC-SCENE-011](traceability-matrix.ja.md#spec-scene-011) | [split.spec.ts](../../tests/e2e/split.spec.ts) |
| <a id="st-spot-01"></a>ST-SPOT-01 | S を押すまでは、これまでどおり場面ごとに進む | [SPEC-POINT-005](traceability-matrix.ja.md#spec-point-005) | [spotlight.spec.ts](../../tests/e2e/spotlight.spec.ts) |
| <a id="st-spot-02"></a>ST-SPOT-02 | → で項目を順に強調し、終わると次の場面へ移る。← で逆にたどる | [SPEC-POINT-006](traceability-matrix.ja.md#spec-point-006)<br>[SPEC-POINT-007](traceability-matrix.ja.md#spec-point-007) | [spotlight.spec.ts](../../tests/e2e/spotlight.spec.ts) |
| <a id="st-spot-03"></a>ST-SPOT-03 | 薄くした所は、実際に薄く見える | [SPEC-POINT-007](traceability-matrix.ja.md#spec-point-007) | [spotlight.spec.ts](../../tests/e2e/spotlight.spec.ts) |
| <a id="st-spot-04"></a>ST-SPOT-04 | もう一度 S を押す、全体を表示する、自由に動かす、のどれでも、すべて濃く戻る | [SPEC-POINT-005](traceability-matrix.ja.md#spec-point-005)<br>[SPEC-POINT-008](traceability-matrix.ja.md#spec-point-008) | [spotlight.spec.ts](../../tests/e2e/spotlight.spec.ts) |
| <a id="st-spot-05"></a>ST-SPOT-05 | ボタンでも切り替えられ、書き出した HTML でも最初から使える | [SPEC-POINT-005](traceability-matrix.ja.md#spec-point-005)<br>[SPEC-EXPORT-002](traceability-matrix.ja.md#spec-export-002)<br>[SPEC-EXPORT-003](traceability-matrix.ja.md#spec-export-003) | [spotlight.spec.ts](../../tests/e2e/spotlight.spec.ts) |
| <a id="st-swipe-01"></a>ST-SWIPE-01 | 左へ払うと次、右へ払うと前の場面へ移り、最後の次の全体の表示では、タップした場面へ移る | [SPEC-MOVE-015](traceability-matrix.ja.md#spec-move-015) | [swipe.spec.ts](../../tests/e2e/swipe.spec.ts) |
| <a id="st-swipe-02"></a>ST-SWIPE-02 | 書き出した HTML でも、払って進める | [SPEC-MOVE-015](traceability-matrix.ja.md#spec-move-015) | [swipe.spec.ts](../../tests/e2e/swipe.spec.ts) |
| <a id="st-swipe-03"></a>ST-SWIPE-03 | ゆっくり動かしたときと、縦や短い動きでは、場面を変えずに動かした所に止まる | [SPEC-MOVE-007](traceability-matrix.ja.md#spec-move-007)<br>[SPEC-MOVE-015](traceability-matrix.ja.md#spec-move-015) | [swipe.spec.ts](../../tests/e2e/swipe.spec.ts) |
| <a id="st-swipe-04"></a>ST-SWIPE-04 | 2 本の指で拡大でき、拡大している間は、払っても場面を変えない | [SPEC-MOVE-015](traceability-matrix.ja.md#spec-move-015) | [swipe.spec.ts](../../tests/e2e/swipe.spec.ts) |
| <a id="st-swipe-05"></a>ST-SWIPE-05 | ペンを使っている間は、払っても線を引くだけで、場面を変えない | [SPEC-MOVE-015](traceability-matrix.ja.md#spec-move-015)<br>[SPEC-POINT-022](traceability-matrix.ja.md#spec-point-022) | [swipe.spec.ts](../../tests/e2e/swipe.spec.ts) |
| <a id="st-vscode-01"></a>ST-VSCODE-01 | エディタの上のボタンで横に開き、キーとボタンで発表できる | [SPEC-PLACE-001](traceability-matrix.ja.md#spec-place-001)<br>[SPEC-PLACE-005](traceability-matrix.ja.md#spec-place-005) | [extension.spec.ts](../../tests/vscode/extension.spec.ts) |
| <a id="st-vscode-02"></a>ST-VSCODE-02 | 保存しなくても直した内容に変わり、いまの場面と使っている機能を保つ | [SPEC-PLACE-002](traceability-matrix.ja.md#spec-place-002)<br>[SPEC-POINT-026](traceability-matrix.ja.md#spec-point-026)<br>[SPEC-POINT-028](traceability-matrix.ja.md#spec-point-028)<br>[SPEC-POINT-029](traceability-matrix.ja.md#spec-point-029) | [extension.spec.ts](../../tests/vscode/extension.spec.ts) |
| <a id="st-vscode-03"></a>ST-VSCODE-03 | フォルダの中の画像だけを出し、外へは通信できない | [SPEC-PLACE-003](traceability-matrix.ja.md#spec-place-003)<br>[SPEC-PLACE-006](traceability-matrix.ja.md#spec-place-006) | [extension.spec.ts](../../tests/vscode/extension.spec.ts) |
| <a id="st-vscode-04"></a>ST-VSCODE-04 | 保存する場所を聞いて、HTML に書き出す | [SPEC-PLACE-004](traceability-matrix.ja.md#spec-place-004) | [extension.spec.ts](../../tests/vscode/extension.spec.ts) |
| <a id="st-vscode-05"></a>ST-VSCODE-05 | カーソルのある所の場面を開き、開いた後もボタンでそこへ移る | [SPEC-PLACE-007](traceability-matrix.ja.md#spec-place-007) | [extension.spec.ts](../../tests/vscode/extension.spec.ts) |
| <a id="st-vscode-06"></a>ST-VSCODE-06 | E キーとボタンで、場面を書いた行へ移る | [SPEC-PLACE-008](traceability-matrix.ja.md#spec-place-008) | [extension.spec.ts](../../tests/vscode/extension.spec.ts) |
| <a id="st-vscode-07"></a>ST-VSCODE-07 | ノートを別の窓に出し、そこからも発表を進められる | [SPEC-PLACE-009](traceability-matrix.ja.md#spec-place-009) | [extension.spec.ts](../../tests/vscode/extension.spec.ts) |
| <a id="st-vscode-08"></a>ST-VSCODE-08 | 書いたものを文書の隣に保存し、次に開くと戻り、ほかで変わっていれば聞く | [SPEC-POINT-030](traceability-matrix.ja.md#spec-point-030)<br>[SPEC-POINT-031](traceability-matrix.ja.md#spec-point-031)<br>[SPEC-POINT-032](traceability-matrix.ja.md#spec-point-032) | [extension.spec.ts](../../tests/vscode/extension.spec.ts) |
| <a id="st-vscode-09"></a>ST-VSCODE-09 | 原稿と同期すると、場面・項目・図のブロックを書いた行をエディタで目立たせる | [SPEC-PLACE-017](traceability-matrix.ja.md#spec-place-017)<br>[SPEC-PLACE-018](traceability-matrix.ja.md#spec-place-018) | [extension.spec.ts](../../tests/vscode/extension.spec.ts) |
| <a id="st-vscode-10"></a>ST-VSCODE-10 | 書いている間はエディタを動かさず、隠れた文書は発表を隠さずに出す | [SPEC-PLACE-019](traceability-matrix.ja.md#spec-place-019) | [extension.spec.ts](../../tests/vscode/extension.spec.ts) |
| <a id="st-vscode-11"></a>ST-VSCODE-11 | 暗いテーマでも、引用・コード・キーの色を変えない | [SPEC-PLACE-020](traceability-matrix.ja.md#spec-place-020) | [extension.spec.ts](../../tests/vscode/extension.spec.ts) |
| <a id="st-vscode-12"></a>ST-VSCODE-12 | 選んで進む発表を通常モードに切り替えられる | [SPEC-GAME-012](traceability-matrix.ja.md#spec-game-012) | [extension.spec.ts](../../tests/vscode/extension.spec.ts) |
| <a id="st-vscode-13"></a>ST-VSCODE-13 | 指定した解説から振り返りへ進める | [SPEC-GAME-014](traceability-matrix.ja.md#spec-game-014) | [extension.spec.ts](../../tests/vscode/extension.spec.ts) |

## 静的な検査（SA）

| ID | 確かめること | 検証する仕様 | テストコード |
|---|---|---|---|
| <a id="sa-const"></a>SA-CONST | **仕様の定数**<br>・仕様に書いた値が、コードの値と同じ | [SPEC-ARCH-002](traceability-matrix.ja.md#spec-arch-002) | [structure.test.ts](../../tests/static/structure.test.ts) |
| <a id="sa-layer"></a>SA-LAYER | **層の依存**<br>・… は、決めた層だけを使う<br>・計算の部分は、画面の部品を使わない | [SPEC-ARCH-001](traceability-matrix.ja.md#spec-arch-001) | [structure.test.ts](../../tests/static/structure.test.ts) |
