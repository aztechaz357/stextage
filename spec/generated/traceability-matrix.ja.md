<!-- spec/usdm/*.yaml と、コードの印から `npm run trace` で生成する。直接編集しない。 -->

# トレーサビリティマトリクス — Stextage

[English](traceability-matrix.md) | **日本語**

要求から仕様、実装、テストまでのつながりを示す。抜けや食い違いがあると CI が失敗する。

- つながりの原本: `spec/usdm/*.yaml` と、コードの `// @trace`（実装）・`// @verifies`（検証）の印
- 関連文書: [要求仕様書（USDM）](requirements-spec.ja.md)、[テスト仕様書](test-spec.ja.md)

## 1. 網羅の状況

| 対象 | 件数 | つながりあり |
|---|---|---|
| 実装済みの仕様 → テスト | 180 | 180 |
| 実装済みの仕様 → 実装（制約を除く） | 179 | 179 |
| テスト → 仕様 | 226 | 226 |
| 計画中の要求 | 0 | — |

## 2. 要求 → 仕様 → 実装 → テスト

### OPEN — 文書を開く

| 要求 | 仕様 | 実装 | テスト | 状態 |
|---|---|---|---|---|
| [REQ-OPEN-01](requirements-spec.ja.md#open) | <a id="spec-open-001"></a>**[SPEC-OPEN-001](specification.ja.md#spec-open-001)** ファイルの選択画面で選んだ Markdown（.md と .markdown）を開く | [fromInput](../../src/app/files.ts)<br>[markdownPaths](../../src/app/files.ts)<br>[openFiles](../../src/app/main.ts) | [ST-OPEN-01](test-spec.ja.md#st-open-01)<br>[UT-FILES](test-spec.ja.md#ut-files) | ✅ |
| [REQ-OPEN-01](requirements-spec.ja.md#open) | <a id="spec-open-002"></a>**[SPEC-OPEN-002](specification.ja.md#spec-open-002)** 画面にドロップしたファイルかフォルダを開く | [fromDrop](../../src/app/files.ts) | [ST-OPEN-02](test-spec.ja.md#st-open-02) | ✅ |
| [REQ-OPEN-01](requirements-spec.ja.md#open) | <a id="spec-open-003"></a>**[SPEC-OPEN-003](specification.ja.md#spec-open-003)** フォルダに Markdown が 2 つ以上あれば、選べるようにする。node_modules と .git の中は見ない | [fromInput](../../src/app/files.ts)<br>[openFiles](../../src/app/main.ts) | [ST-OPEN-01](test-spec.ja.md#st-open-01)<br>[UT-FILES](test-spec.ja.md#ut-files) | ✅ |
| [REQ-OPEN-01](requirements-spec.ja.md#open) | <a id="spec-open-004"></a>**[SPEC-OPEN-004](specification.ja.md#spec-open-004)** Markdown がないときと、表示する内容がないときは、そう知らせる | [openFiles](../../src/app/main.ts) | [ST-LANG-01](test-spec.ja.md#st-lang-01)<br>[ST-OPEN-01](test-spec.ja.md#st-open-01) | ✅ |
| [REQ-OPEN-02](requirements-spec.ja.md#open) | <a id="spec-open-005"></a>**[SPEC-OPEN-005](specification.ja.md#spec-open-005)** ボタン 1 つで、用意した見本を開く | [language](../../src/app/main.ts) | [ST-LANG-02](test-spec.ja.md#st-lang-02) | ✅ |
| [REQ-OPEN-02](requirements-spec.ja.md#open) | <a id="spec-open-007"></a>**[SPEC-OPEN-007](specification.ja.md#spec-open-007)** 見本の一覧から、応用の見本（選んで進む発表）を開く。URL に ?demo=game を付けると、すぐに開く。?demo=demo なら、はじめの見本を開く | [openDemo](../../src/app/main.ts) | [ST-OPEN-04](test-spec.ja.md#st-open-04) | ✅ |
| [REQ-OPEN-02](requirements-spec.ja.md#open) | <a id="spec-open-008"></a>**[SPEC-OPEN-008](specification.ja.md#spec-open-008)** 最初の画面に、選んで進む見本を 4 つ並べ、それぞれに名前、1 行の説明、遊ぶボタン、GitHub にある元の Markdown へのリンクを付ける。遊ぶ見本もリンク先も、選んでいる言語のものにする。見本を閉じると一覧に戻る | [connectSamples](../../src/app/main.ts) | [ST-OPEN-05](test-spec.ja.md#st-open-05)<br>[ST-OPEN-07](test-spec.ja.md#st-open-07) | ✅ |
| [REQ-OPEN-02](requirements-spec.ja.md#open) | <a id="spec-open-009"></a>**[SPEC-OPEN-009](specification.ja.md#spec-open-009)** URL に ?demo=next、?demo=game-state、?demo=five-questions を付けると、その見本をすぐに開く。ない名前なら、最初の画面を出す | [demo](../../src/app/main.ts) | [ST-OPEN-06](test-spec.ja.md#st-open-06) | ✅ |
| [REQ-OPEN-03](requirements-spec.ja.md#open) | <a id="spec-open-006"></a>**[SPEC-OPEN-006](specification.ja.md#spec-open-006)** アプリ・文書・書き出したファイルのタブと、ノートの窓と、最初の画面に、Stextage のロゴを出す | [exportHtml](../../src/app/export.ts)<br>[openNotes](../../src/app/notes.ts)<br>[layout](../../spec/tools/pages.ts) | [ST-NOTE-06](test-spec.ja.md#st-note-06)<br>[ST-OPEN-03](test-spec.ja.md#st-open-03)<br>[UT-PAGE](test-spec.ja.md#ut-page) | ✅ |

### SCENE — 見出しから場面を作る

| 要求 | 仕様 | 実装 | テスト | 状態 |
|---|---|---|---|---|
| [REQ-SCENE-01](requirements-spec.ja.md#scene) | <a id="spec-scene-001"></a>**[SPEC-SCENE-001](specification.ja.md#spec-scene-001)** 見出し 1 つを 1 場面にし、見出しの段に合わせて入れ子にする。コードの中の # は見出しとして扱わない | [parseDeck](../../src/core/parse.ts) | [UT-PARSE](test-spec.ja.md#ut-parse) | ✅ |
| [REQ-SCENE-01](requirements-spec.ja.md#scene) | <a id="spec-scene-002"></a>**[SPEC-SCENE-002](specification.ja.md#spec-scene-002)** 最初の見出しより前の内容と、見出しのない文書も、場面として残す | [parseDeck](../../src/core/parse.ts) | [UT-PARSE](test-spec.ja.md#ut-parse) | ✅ |
| [REQ-SCENE-01](requirements-spec.ja.md#scene) | <a id="spec-scene-003"></a>**[SPEC-SCENE-003](specification.ja.md#spec-scene-003)** 区切り線（---）で、場面の中のページを分ける。空のページは作らない | [parseDeck](../../src/core/parse.ts) | [UT-PARSE](test-spec.ja.md#ut-parse) | ✅ |
| [REQ-SCENE-01](requirements-spec.ja.md#scene) | <a id="spec-scene-004"></a>**[SPEC-SCENE-004](specification.ja.md#spec-scene-004)** 高さが `pageHeight`（540 px）を超える内容は、ブロックの切れ目で次のページへ送る。見出しだけをページに残さない | [paginate](../../src/core/paginate.ts)<br>[splitBlocks](../../src/viewer/split.ts) | [UT-PAGINATE](test-spec.ja.md#ut-paginate) | ✅ |
| [REQ-SCENE-01](requirements-spec.ja.md#scene) | <a id="spec-scene-005"></a>**[SPEC-SCENE-005](specification.ja.md#spec-scene-005)** 先頭の front matter は表示しない。title を文書の題名に使い、なければ最初の見出しを使う | [splitFrontMatter](../../src/core/parse.ts) | [UT-PARSE](test-spec.ja.md#ut-parse) | ✅ |
| [REQ-SCENE-01](requirements-spec.ja.md#scene) | <a id="spec-scene-006"></a>**[SPEC-SCENE-006](specification.ja.md#spec-scene-006)** 改行が CRLF でも、BOM が付いていても読める | [parseDeck](../../src/core/parse.ts) | [UT-PARSE](test-spec.ja.md#ut-parse) | ✅ |
| [REQ-SCENE-02](requirements-spec.ja.md#scene) | <a id="spec-scene-007"></a>**[SPEC-SCENE-007](specification.ja.md#spec-scene-007)** # の題名を中央に大きく置き、## を周りに重ならないように並べる | [layoutDeck](../../src/core/layout.ts)<br>[ring](../../src/core/layout.ts) | [UT-LAYOUT](test-spec.ja.md#ut-layout) | ✅ |
| [REQ-SCENE-02](requirements-spec.ja.md#scene) | <a id="spec-scene-008"></a>**[SPEC-SCENE-008](specification.ja.md#spec-scene-008)** さらに下の見出しは、親の場面の枠の中に、`childScale`（0.32 倍）倍に縮めて置く | [nest](../../src/core/layout.ts) | [UT-LAYOUT](test-spec.ja.md#ut-layout) | ✅ |
| [REQ-SCENE-02](requirements-spec.ja.md#scene) | <a id="spec-scene-009"></a>**[SPEC-SCENE-009](specification.ja.md#spec-scene-009)** 文書に書いた順に、場面とページをたどる | [stopsOf](../../src/core/layout.ts) | [UT-LAYOUT](test-spec.ja.md#ut-layout) | ✅ |
| [REQ-SCENE-02](requirements-spec.ja.md#scene) | <a id="spec-scene-010"></a>**[SPEC-SCENE-010](specification.ja.md#spec-scene-010)** 同じ文書からは、いつも同じ配置になる | [layoutDeck](../../src/core/layout.ts) | [UT-LAYOUT](test-spec.ja.md#ut-layout) | ✅ |
| [REQ-SCENE-03](requirements-spec.ja.md#scene) | <a id="spec-scene-011"></a>**[SPEC-SCENE-011](specification.ja.md#spec-scene-011)** 高さが `pageHeight`（540 px）を超える表・一覧・コードは、行や項目の間で分ける。超えないものと、1 つの行や項目の中では分けない | [splitBlocks](../../src/viewer/split.ts) | [ST-SPLIT-01](test-spec.ja.md#st-split-01)<br>[ST-SPLIT-02](test-spec.ja.md#st-split-02)<br>[ST-SPLIT-03](test-spec.ja.md#st-split-03)<br>[ST-SPLIT-04](test-spec.ja.md#st-split-04) | ✅ |
| [REQ-SCENE-03](requirements-spec.ja.md#scene) | <a id="spec-scene-012"></a>**[SPEC-SCENE-012](specification.ja.md#spec-scene-012)** 表の見出しの行を、続きのページにも出し、列の幅をそろえる。つながったセルのある表は分けない | [tableParts](../../src/viewer/split.ts) | [ST-SPLIT-01](test-spec.ja.md#st-split-01) | ✅ |
| [REQ-SCENE-03](requirements-spec.ja.md#scene) | <a id="spec-scene-013"></a>**[SPEC-SCENE-013](specification.ja.md#spec-scene-013)** 一覧の番号を、続きのページでも続ける | [listParts](../../src/viewer/split.ts) | [ST-SPLIT-02](test-spec.ja.md#st-split-02) | ✅ |
| [REQ-SCENE-03](requirements-spec.ja.md#scene) | <a id="spec-scene-014"></a>**[SPEC-SCENE-014](specification.ja.md#spec-scene-014)** コードの色付けを、続きのページでも保つ | [codeParts](../../src/viewer/split.ts) | [ST-SPLIT-03](test-spec.ja.md#st-split-03) | ✅ |

### CONTENT — 場面の中身

| 要求 | 仕様 | 実装 | テスト | 状態 |
|---|---|---|---|---|
| [REQ-CONTENT-01](requirements-spec.ja.md#content) | <a id="spec-content-001"></a>**[SPEC-CONTENT-001](specification.ja.md#spec-content-001)** mermaid のコードを図にする。描けなければ、理由とコードを見せる | [drawDiagram](../../src/app/render.ts) | [ST-CONTENT-01](test-spec.ja.md#st-content-01) | ✅ |
| [REQ-CONTENT-01](requirements-spec.ja.md#content) | <a id="spec-content-002"></a>**[SPEC-CONTENT-002](specification.ja.md#spec-content-002)** 開いたフォルダの中の画像を表示する。なければ、その場所を知らせる | [embedImage](../../src/app/render.ts)<br>[resolveLocalPath](../../src/core/paths.ts) | [ST-CONTENT-02](test-spec.ja.md#st-content-02)<br>[UT-PATH](test-spec.ja.md#ut-path) | ✅ |
| [REQ-CONTENT-01](requirements-spec.ja.md#content) | <a id="spec-content-003"></a>**[SPEC-CONTENT-003](specification.ja.md#spec-content-003)** コードに、言語に合わせた色を付ける | [highlight](../../src/app/render.ts) | [ST-CONTENT-04](test-spec.ja.md#st-content-04) | ✅ |
| [REQ-CONTENT-01](requirements-spec.ja.md#content) | <a id="spec-content-004"></a>**[SPEC-CONTENT-004](specification.ja.md#spec-content-004)** リンクは新しいタブで開き、発表を残す | [renderPage](../../src/app/render.ts) | [ST-CONTENT-04](test-spec.ja.md#st-content-04) | ✅ |
| [REQ-CONTENT-02](requirements-spec.ja.md#content) | <a id="spec-content-005"></a>**[SPEC-CONTENT-005](specification.ja.md#spec-content-005)** 文書の中のスクリプトは動かさない | [renderPage](../../src/app/render.ts) | [ST-CONTENT-03](test-spec.ja.md#st-content-03)<br>[ST-MATH-02](test-spec.ja.md#st-math-02) | ✅ |
| [REQ-CONTENT-04](requirements-spec.ja.md#content) | <a id="spec-content-006"></a>**[SPEC-CONTENT-006](specification.ja.md#spec-content-006)** $...$ を行の中の数式、$$...$$ を独立した行の数式として表示する | [drawFormula](../../src/app/render.ts)<br>[markdown](../../src/core/markdown.ts) | [ST-MATH-01](test-spec.ja.md#st-math-01)<br>[UT-MATH](test-spec.ja.md#ut-math) | ✅ |
| [REQ-CONTENT-04](requirements-spec.ja.md#content) | <a id="spec-content-007"></a>**[SPEC-CONTENT-007](specification.ja.md#spec-content-007)** $5 と $10 のような金額・\$・コードの中の $ は、数式として扱わない | [markdown](../../src/core/markdown.ts) | [ST-MATH-01](test-spec.ja.md#st-math-01)<br>[UT-MATH](test-spec.ja.md#ut-math) | ✅ |
| [REQ-CONTENT-04](requirements-spec.ja.md#content) | <a id="spec-content-008"></a>**[SPEC-CONTENT-008](specification.ja.md#spec-content-008)** 読み取れない数式は、理由と TeX の元の文字を見せる | [drawFormula](../../src/app/render.ts) | [ST-MATH-02](test-spec.ja.md#st-math-02) | ✅ |
| [REQ-CONTENT-04](requirements-spec.ja.md#content) | <a id="spec-content-009"></a>**[SPEC-CONTENT-009](specification.ja.md#spec-content-009)** 独立した行の数式がページの幅より広ければ、収まるまで縮める | [fitFormulas](../../src/viewer/player.ts) | [ST-MATH-03](test-spec.ja.md#st-math-03) | ✅ |
| [REQ-CONTENT-05](requirements-spec.ja.md#content) | <a id="spec-content-010"></a>**[SPEC-CONTENT-010](specification.ja.md#spec-content-010)** [^名前] を、出てくる順に数えた脚注の番号にする。[^名前]: で書いた中身は、面の上には置かない | [markdown](../../src/core/markdown.ts)<br>[linkReferences](../../src/core/references.ts) | [ST-REF-01](test-spec.ja.md#st-ref-01)<br>[UT-FOOTNOTE](test-spec.ja.md#ut-footnote) | ✅ |
| [REQ-CONTENT-05](requirements-spec.ja.md#content) | <a id="spec-content-011"></a>**[SPEC-CONTENT-011](specification.ja.md#spec-content-011)** 本文の [1]・[1, 3]・[2-4] を、「参考文献」などの見出しの下にある、番号の付いた文献と結び付ける | [markdown](../../src/core/markdown.ts)<br>[linkReferences](../../src/core/references.ts) | [ST-REF-01](test-spec.ja.md#st-ref-01)<br>[UT-CITATION](test-spec.ja.md#ut-citation) | ✅ |
| [REQ-CONTENT-05](requirements-spec.ja.md#content) | <a id="spec-content-012"></a>**[SPEC-CONTENT-012](specification.ja.md#spec-content-012)** 番号をクリックすると、脚注か文献をその場に出す。書き出したファイルでも使える。Esc・ほかの所のクリック・移動で閉じる | [createReferenceCard](../../src/viewer/reference.ts) | [ST-REF-01](test-spec.ja.md#st-ref-01)<br>[ST-REF-02](test-spec.ja.md#st-ref-02)<br>[ST-REF-03](test-spec.ja.md#st-ref-03)<br>[ST-REF-04](test-spec.ja.md#st-ref-04) | ✅ |
| [REQ-CONTENT-05](requirements-spec.ja.md#content) | <a id="spec-content-013"></a>**[SPEC-CONTENT-013](specification.ja.md#spec-content-013)** 対応する脚注や文献のない番号は、書いた文字のまま残す | [markdown](../../src/core/markdown.ts)<br>[linkReferences](../../src/core/references.ts) | [UT-CITATION](test-spec.ja.md#ut-citation)<br>[UT-FOOTNOTE](test-spec.ja.md#ut-footnote) | ✅ |
| [REQ-CONTENT-03](requirements-spec.ja.md#content) | <a id="spec-content-014"></a>**[SPEC-CONTENT-014](specification.ja.md#spec-content-014)** 画像・図・表をクリックすると、場面の `figureZoom`（4 times）倍までの大きさで、そこにズームする。もう一度のクリックか、Esc・0 で場面に戻る。書き出したファイルでも使える | [viewOfFigure](../../src/viewer/figure.ts)<br>[toggleFigure](../../src/viewer/player.ts) | [ST-FIGURE-01](test-spec.ja.md#st-figure-01)<br>[ST-FIGURE-02](test-spec.ja.md#st-figure-02)<br>[ST-FIGURE-03](test-spec.ja.md#st-figure-03)<br>[ST-FIGURE-04](test-spec.ja.md#st-figure-04)<br>[UT-FIGURE](test-spec.ja.md#ut-figure) | ✅ |
| [REQ-CONTENT-03](requirements-spec.ja.md#content) | <a id="spec-content-015"></a>**[SPEC-CONTENT-015](specification.ja.md#spec-content-015)** リンクのクリック・図の強調を使っている間の図のクリック・ペンを使っている間のクリックでは、ズームしない | [toggleFigure](../../src/viewer/player.ts) | [ST-FIGURE-03](test-spec.ja.md#st-figure-03) | ✅ |

### MOVE — 発表中の移動

| 要求 | 仕様 | 実装 | テスト | 状態 |
|---|---|---|---|---|
| [REQ-MOVE-01](requirements-spec.ja.md#move) | <a id="spec-move-001"></a>**[SPEC-MOVE-001](specification.ja.md#spec-move-001)** キーで次か前の場面へ移り、その場面を画面に収める | [fitRect](../../src/core/camera.ts)<br>[moveCamera](../../src/viewer/player.ts) | [ST-MOVE-01](test-spec.ja.md#st-move-01)<br>[UT-CAMERA](test-spec.ja.md#ut-camera) | ✅ |
| [REQ-MOVE-01](requirements-spec.ja.md#move) | <a id="spec-move-002"></a>**[SPEC-MOVE-002](specification.ja.md#spec-move-002)** `minTime`（500 ms）から `maxTime`（1800 ms）の間で滑らかに移る。遠い場面へは、いったん引いてから寄る | [flight](../../src/core/camera.ts)<br>[animate](../../src/viewer/player.ts) | [ST-MOVE-02](test-spec.ja.md#st-move-02)<br>[UT-CAMERA](test-spec.ja.md#ut-camera) | ✅ |
| [REQ-MOVE-01](requirements-spec.ja.md#move) | <a id="spec-move-003"></a>**[SPEC-MOVE-003](specification.ja.md#spec-move-003)** 最後の場面の次は全体を表示し、そこから前へ戻ると最後の場面へ移る。最初の場面より前と、全体の表示より先へは動かない | [go](../../src/viewer/player.ts)<br>[advance](../../src/viewer/player.ts) | [ST-MOVE-04](test-spec.ja.md#st-move-04) | ✅ |
| [REQ-MOVE-01](requirements-spec.ja.md#move) | <a id="spec-move-004"></a>**[SPEC-MOVE-004](specification.ja.md#spec-move-004)** 同じ場面のほかのページは薄くする | [updateState](../../src/viewer/player.ts) | [ST-MOVE-03](test-spec.ja.md#st-move-03) | ✅ |
| [REQ-MOVE-01](requirements-spec.ja.md#move) | <a id="spec-move-005"></a>**[SPEC-MOVE-005](specification.ja.md#spec-move-005)** 動きを減らす設定のパソコンでは、動かさずに切り替える | [animate](../../src/viewer/player.ts) | [ST-MOVE-06](test-spec.ja.md#st-move-06) | ✅ |
| [REQ-MOVE-02](requirements-spec.ja.md#move) | <a id="spec-move-006"></a>**[SPEC-MOVE-006](specification.ja.md#spec-move-006)** キーで全体を表示し、クリックした場面へ移る | [toggleOverview](../../src/viewer/player.ts)<br>[onClick](../../src/viewer/player.ts) | [ST-FREE-07](test-spec.ja.md#st-free-07)<br>[ST-MOVE-05](test-spec.ja.md#st-move-05)<br>[ST-REF-03](test-spec.ja.md#st-ref-03) | ✅ |
| [REQ-MOVE-03](requirements-spec.ja.md#move) | <a id="spec-move-007"></a>**[SPEC-MOVE-007](specification.ja.md#spec-move-007)** ドラッグした分だけ面が動く。リンクの上から始めても、リンクは開かない | [panBy](../../src/core/camera.ts)<br>[pan](../../src/viewer/player.ts)<br>[onPointerDown](../../src/viewer/player.ts) | [ST-FREE-01](test-spec.ja.md#st-free-01)<br>[ST-FREE-05](test-spec.ja.md#st-free-05)<br>[ST-FREE-07](test-spec.ja.md#st-free-07)<br>[ST-SWIPE-03](test-spec.ja.md#st-swipe-03)<br>[UT-FREE](test-spec.ja.md#ut-free) | ✅ |
| [REQ-MOVE-03](requirements-spec.ja.md#move) | <a id="spec-move-008"></a>**[SPEC-MOVE-008](specification.ja.md#spec-move-008)** ホイールではマウスの位置を、+ と - では画面の中央を中心にズームする | [zoomAt](../../src/core/camera.ts)<br>[zoom](../../src/viewer/player.ts) | [ST-FREE-02](test-spec.ja.md#st-free-02)<br>[ST-FREE-03](test-spec.ja.md#st-free-03)<br>[ST-FREE-07](test-spec.ja.md#st-free-07)<br>[UT-FREE](test-spec.ja.md#ut-free) | ✅ |
| [REQ-MOVE-03](requirements-spec.ja.md#move) | <a id="spec-move-009"></a>**[SPEC-MOVE-009](specification.ja.md#spec-move-009)** 0 か Esc でいまの場面に戻り、矢印キーで順番の続きに戻る | [moveCamera](../../src/viewer/player.ts) | [ST-FREE-01](test-spec.ja.md#st-free-01)<br>[ST-FREE-03](test-spec.ja.md#st-free-03)<br>[ST-FREE-04](test-spec.ja.md#st-free-04) | ✅ |
| [REQ-MOVE-03](requirements-spec.ja.md#move) | <a id="spec-move-010"></a>**[SPEC-MOVE-010](specification.ja.md#spec-move-010)** 内容を見失わないように、動ける範囲とズームの範囲を限る | [limitsFor](../../src/core/camera.ts) | [UT-FREE](test-spec.ja.md#ut-free) | ✅ |
| [REQ-MOVE-03](requirements-spec.ja.md#move) | <a id="spec-move-011"></a>**[SPEC-MOVE-011](specification.ja.md#spec-move-011)** Shift を押しながらドラッグすると、文字を選べる | [onPointerDown](../../src/viewer/player.ts)<br>[onMouseDown](../../src/viewer/player.ts) | [ST-FREE-06](test-spec.ja.md#st-free-06) | ✅ |
| [REQ-MOVE-04](requirements-spec.ja.md#move) | <a id="spec-move-012"></a>**[SPEC-MOVE-012](specification.ja.md#spec-move-012)** F で全画面にし、もう一度押すと戻す | [toggleFullscreen](../../src/viewer/player.ts) | [ST-MOVE-07](test-spec.ja.md#st-move-07) | ✅ |
| [REQ-MOVE-04](requirements-spec.ja.md#move) | <a id="spec-move-013"></a>**[SPEC-MOVE-013](specification.ja.md#spec-move-013)** マウスが `hideAfter`（2500 ms）止まったら、ボタンを隠す | [wakeToolbar](../../src/app/toolbar.ts) | [ST-MOVE-08](test-spec.ja.md#st-move-08) | ✅ |
| [REQ-MOVE-04](requirements-spec.ja.md#move) | <a id="spec-move-014"></a>**[SPEC-MOVE-014](specification.ja.md#spec-move-014)** 使っている機能（全体・強調・図の強調・レーザー・ペン・ノート・全画面）のボタンを塗りつぶす。キーで切り替えたときも同じ | [setPressed](../../src/app/toolbar.ts) | [ST-MOVE-09](test-spec.ja.md#st-move-09) | ✅ |
| [REQ-MOVE-05](requirements-spec.ja.md#move) | <a id="spec-move-015"></a>**[SPEC-MOVE-015](specification.ja.md#spec-move-015)** 左へのスワイプで次へ、右へのスワイプで前へ進む。1 本の指で、`swipeTime`（300 ms）以内に `swipeDistance`（50 px）以上、横へ払ったらスワイプとみなし、ほかの動きでは面を動かす。2 本の指で拡大している間は、場面を変えない | [onTouchMove](../../src/viewer/player.ts)<br>[swipe](../../src/viewer/player.ts) | [ST-SWIPE-01](test-spec.ja.md#st-swipe-01)<br>[ST-SWIPE-02](test-spec.ja.md#st-swipe-02)<br>[ST-SWIPE-03](test-spec.ja.md#st-swipe-03)<br>[ST-SWIPE-04](test-spec.ja.md#st-swipe-04)<br>[ST-SWIPE-05](test-spec.ja.md#st-swipe-05) | ✅ |

### GAME — 選んで進む発表

| 要求 | 仕様 | 実装 | テスト | 状態 |
|---|---|---|---|---|
| [REQ-GAME-01](requirements-spec.ja.md#game) | <a id="spec-game-001"></a>**[SPEC-GAME-001](specification.ja.md#spec-game-001)** 見出しの前に <!-- scene: alert -->（失敗）、<!-- scene: warn -->（進めるが、代償がある）、<!-- scene: clear -->（クリア）、<!-- scene: ending -->（話の終わり）のどれかがある文書で、すべての項目が見出しへのリンクで始まる一覧を、選択肢にする。どちらかがなければ、ふつうの発表として動く | [readGame](../../src/core/game.ts) | [ST-GAME-01](test-spec.ja.md#st-game-01)<br>[ST-GAME-05](test-spec.ja.md#st-game-05)<br>[UT-GAME](test-spec.ja.md#ut-game) | ✅ |
| [REQ-GAME-01](requirements-spec.ja.md#game) | <a id="spec-game-002"></a>**[SPEC-GAME-002](specification.ja.md#spec-game-002)** 選択肢のクリックか、その番号のキーで、行き先の場面へ移る。→ は選択肢を順に目立たせ、Enter かスペースで決める | [choose](../../src/viewer/player.ts)<br>[advanceGame](../../src/viewer/player.ts) | [ST-GAME-01](test-spec.ja.md#st-game-01)<br>[ST-GAME-02](test-spec.ja.md#st-game-02) | ✅ |
| [REQ-GAME-01](requirements-spec.ja.md#game) | <a id="spec-game-003"></a>**[SPEC-GAME-003](specification.ja.md#spec-game-003)** 失敗の場面では、行き先の指定がなければ → かボタンで問いに戻る。代償の場面には、進むボタンと選び直すボタンを出し、→ では進む。選択肢のないほかの場面では、行き先の指定がなければ、→ で、選択肢の結果ではない次の場面へ進み、なければ全体を表示する | [withGameParts](../../src/app/render.ts)<br>[readGame](../../src/core/game.ts)<br>[advanceGame](../../src/viewer/player.ts) | [ST-GAME-01](test-spec.ja.md#st-game-01)<br>[ST-GAME-02](test-spec.ja.md#st-game-02)<br>[ST-GAME-06](test-spec.ja.md#st-game-06)<br>[UT-GAME](test-spec.ja.md#ut-game) | ✅ |
| [REQ-GAME-01](requirements-spec.ja.md#game) | <a id="spec-game-004"></a>**[SPEC-GAME-004](specification.ja.md#spec-game-004)** ← で、書いた順の前ではなく、直前に見ていた場面へ戻る | [advanceGame](../../src/viewer/player.ts) | [ST-GAME-01](test-spec.ja.md#st-game-01) | ✅ |
| [REQ-GAME-01](requirements-spec.ja.md#game) | <a id="spec-game-005"></a>**[SPEC-GAME-005](specification.ja.md#spec-game-005)** 結果の場面は、着いたときに見た目を変える。色だけに頼らず見分けられるよう、種類ごとの印（✕・!・✓・⚑）を付ける。動きを減らす設定では、揺れや傾きや紙吹雪を出さない | [createJourney](../../src/viewer/journey.ts) | [ST-GAME-02](test-spec.ja.md#st-game-02)<br>[ST-GAME-03](test-spec.ja.md#st-game-03)<br>[ST-GAME-06](test-spec.ja.md#st-game-06) | ✅ |
| [REQ-GAME-01](requirements-spec.ja.md#game) | <a id="spec-game-008"></a>**[SPEC-GAME-008](specification.ja.md#spec-game-008)** 選択肢のある文書で、書き間違いなどの、ない種類が書いてあれば、使える種類と一緒にその場面で知らせる | [withGameParts](../../src/app/render.ts)<br>[kindField](../../src/core/parse.ts) | [ST-GAME-07](test-spec.ja.md#st-game-07)<br>[UT-KIND](test-spec.ja.md#ut-kind) | ✅ |
| [REQ-GAME-01](requirements-spec.ja.md#game) | <a id="spec-game-009"></a>**[SPEC-GAME-009](specification.ja.md#spec-game-009)** 結末の場面で話が終わる。後ろに場面が書いてあっても、→ で全体を表示する。ボタンで、最後に選んだ問いに戻る | [withGameParts](../../src/app/render.ts) | [ST-GAME-08](test-spec.ja.md#st-game-08) | ✅ |
| [REQ-GAME-01](requirements-spec.ja.md#game) | <a id="spec-game-010"></a>**[SPEC-GAME-010](specification.ja.md#spec-game-010)** 場面の種類を書いた文書で、選択肢の一覧に、行き先の見出しがないリンクがあれば、一覧の上ですべて知らせる。見出しとの違いが記号や大文字だけなら、正しいリンクも出す | [findBrokenChoices](../../src/core/game.ts) | [ST-GAME-09](test-spec.ja.md#st-game-09)<br>[UT-BROKEN](test-spec.ja.md#ut-broken) | ✅ |
| [REQ-GAME-01](requirements-spec.ja.md#game) | <a id="spec-game-011"></a>**[SPEC-GAME-011](specification.ja.md#spec-game-011)** 選んでも学べることがない所を知らせる。どれを選んでも同じ場面へ進む一覧の上と、見出しのほかに何も書かれていない失敗の場面に出す。一覧の前に <!-- same --> と書いてあれば、わざとそうしたものとして、一覧の上には出さない | [withGameParts](../../src/app/render.ts)<br>[findHoles](../../src/core/game.ts)<br>[hasMark](../../src/core/parse.ts) | [ST-GAME-10](test-spec.ja.md#st-game-10)<br>[UT-HOLES](test-spec.ja.md#ut-holes) | ✅ |
| [REQ-GAME-01](requirements-spec.ja.md#game) | <a id="spec-game-012"></a>**[SPEC-GAME-012](specification.ja.md#spec-game-012)** ブラウザ、書き出した HTML、VS Code で、選んで進める資料だけに切り替えを出す。通常モードは通常の配置で選択肢を本文に残し、全場面を原稿順に進む。どちらに切り替えても通った道を消して先頭に戻る。 | [startPlayer](../../src/viewer/player.ts)<br>[mountPlayer](../../src/viewer/player.ts) | [ST-GAME-11](test-spec.ja.md#st-game-11)<br>[ST-VSCODE-12](test-spec.ja.md#st-vscode-12) | ✅ |
| [REQ-GAME-01](requirements-spec.ja.md#game) | <a id="spec-game-013"></a>**[SPEC-GAME-013](specification.ja.md#spec-game-013)** Markdown は従来どおり自動判定したモードで開く。書き出した HTML は、書き出したときのモードで開く。 | [startPlayer](../../src/viewer/player.ts)<br>[mountPlayer](../../src/viewer/player.ts) | [ST-GAME-12](test-spec.ja.md#st-game-12) | ✅ |
| [REQ-GAME-01](requirements-spec.ja.md#game) | <a id="spec-game-014"></a>**[SPEC-GAME-014](specification.ja.md#spec-game-014)** ゲームモードでは、選択肢のない通常・クリア・代償の場面で、見出し直前の <!-- next: #行き先 --> に従って進む。複数場面のループも地図に反映し、戻るときは通った道をたどる。通常モードでは原稿順に進む。 | [linksOf](../../src/core/flow.ts)<br>[readGame](../../src/core/game.ts)<br>[parseDeck](../../src/core/parse.ts) | [ST-GAME-13](test-spec.ja.md#st-game-13)<br>[ST-VSCODE-13](test-spec.ja.md#st-vscode-13) | ✅ |
| [REQ-GAME-01](requirements-spec.ja.md#game) | <a id="spec-game-015"></a>**[SPEC-GAME-015](specification.ja.md#spec-game-015)** 行き先がないか同じ場面を指すとき、または選択肢のある場面・結末で next を指定したときは、その場面で知らせ、従来の進み方を保つ。 | [withGameParts](../../src/app/render.ts)<br>[readGame](../../src/core/game.ts) | [ST-GAME-14](test-spec.ja.md#st-game-14)<br>[UT-NEXT](test-spec.ja.md#ut-next) | ✅ |
| [REQ-GAME-01](requirements-spec.ja.md#game) | <a id="spec-game-016"></a>**[SPEC-GAME-016](specification.ja.md#spec-game-016)** 選択肢のない失敗に有効な next があれば、失敗の演出を保ち、代償と同じ二つのボタンを出す。進むボタンと → は指定先へ、選び直すボタンは最後に選択した問いへ進む。 | [withGameParts](../../src/app/render.ts)<br>[linksOf](../../src/core/flow.ts)<br>[readGame](../../src/core/game.ts)<br>[following](../../src/viewer/player.ts) | [ST-GAME-15](test-spec.ja.md#st-game-15)<br>[ST-GAME-17](test-spec.ja.md#st-game-17)<br>[ST-VSCODE-14](test-spec.ja.md#st-vscode-14) | ✅ |
| [REQ-GAME-01](requirements-spec.ja.md#game) | <a id="spec-game-017"></a>**[SPEC-GAME-017](specification.ja.md#spec-game-017)** next が使える場面で <!-- next: @retry --> を指定すると、通った道で最後に選択した問いに戻る。選択履歴がなければその場面で知らせ、標準動作に従う。← は直前に見た場面に戻る。 | [withGameParts](../../src/app/render.ts)<br>[retrySources](../../src/core/flow.ts)<br>[readGame](../../src/core/game.ts)<br>[parseDeck](../../src/core/parse.ts)<br>[following](../../src/viewer/player.ts) | [ST-GAME-15](test-spec.ja.md#st-game-15)<br>[ST-GAME-16](test-spec.ja.md#st-game-16)<br>[ST-GAME-17](test-spec.ja.md#st-game-17)<br>[ST-VSCODE-14](test-spec.ja.md#st-vscode-14) | ✅ |
| [REQ-GAME-02](requirements-spec.ja.md#game) | <a id="spec-game-006"></a>**[SPEC-GAME-006](specification.ja.md#spec-game-006)** 選択肢の言葉を付けた矢印で場面を結ぶ。横一列では、場面が重ならないよう、進む道を真ん中に左から右へ並べ、代償の場面と結末をその上下、失敗の場面をさらに外に置く。 | [layoutFlow](../../src/core/flow.ts) | [ST-GAME-04](test-spec.ja.md#st-game-04)<br>[UT-FLOW](test-spec.ja.md#ut-flow) | ✅ |
| [REQ-GAME-02](requirements-spec.ja.md#game) | <a id="spec-game-007"></a>**[SPEC-GAME-007](specification.ja.md#spec-game-007)** 通った矢印を目立たせ、まだ見ていない場面を薄くする。まだ見ていない結末は、題名も中身も見せず、? だけを出す | [createJourney](../../src/viewer/journey.ts) | [ST-GAME-04](test-spec.ja.md#st-game-04)<br>[ST-GAME-08](test-spec.ja.md#st-game-08) | ✅ |
| [REQ-GAME-02](requirements-spec.ja.md#game) | <a id="spec-game-018"></a>**[SPEC-GAME-018](specification.ja.md#spec-game-018)** 通常の進行を実線、選び直しと @retry を破線で描く。共通のヒントから戻れる各問いへの道を示し、実際に通った道を目立たせる。 | [retrySources](../../src/core/flow.ts)<br>[linksOf](../../src/core/flow.ts)<br>[createJourney](../../src/viewer/journey.ts) | [ST-GAME-15](test-spec.ja.md#st-game-15) | ✅ |
| [REQ-GAME-02](requirements-spec.ja.md#game) | <a id="spec-game-025"></a>**[SPEC-GAME-025](specification.ja.md#spec-game-025)** 場面のつながりからゲームの地図を自動で並べる。川の流れは本筋を緩やかな曲線でつなぎ、別の結果を両側に置く。横一列は左から右へ進む。蛇行は問いとその結果を同じ段に置き、次の段は逆向きに進む。枝分かれは問いの左右に結果を置き、続く問いを下に置く。全体表示は 16:9 を基準とし、短い話では無理に折り返さない。窓の大きさが変わったときは配置を保ってカメラを合わせ直す。 | [placeFlow](../../src/core/flow-layout.ts) | [ST-GAME-22](test-spec.ja.md#st-game-22)<br>[ST-GAME-23](test-spec.ja.md#st-game-23)<br>[UT-WRAP](test-spec.ja.md#ut-wrap) | ✅ |
| [REQ-GAME-02](requirements-spec.ja.md#game) | <a id="spec-game-026"></a>**[SPEC-GAME-026](specification.ja.md#spec-game-026)** 場面と選択肢ラベルの実寸を使う。問いと専用の結果を近くに置き、共有する場面は一度だけ置く。場面とラベルの重なりを避け、矢印と矢印の先端が別の場面や選択肢ラベルを横切らないようにする。選択肢の順序と行き先を保つ。 | [routeFlow](../../src/core/flow-routes.ts)<br>[measureRouteLabels](../../src/viewer/journey.ts) | [UT-ROUTE](test-spec.ja.md#ut-route) | ✅ |
| [REQ-GAME-02](requirements-spec.ja.md#game) | <a id="spec-game-027"></a>**[SPEC-GAME-027](specification.ja.md#spec-game-027)** 原稿の冒頭コメント <!-- game-layout: river --> で、ブラウザ、VS Code、書き出した HTML のゲーム地図の初期配置を指定する。river、linear、snake、branch を受け付け、省略または無効な値では river を使う。このコメントだけではゲームモードに切り替わらない。 | [initialGameLayout](../../src/core/parse.ts) | [ST-GAME-21](test-spec.ja.md#st-game-21)<br>[ST-GAME-24](test-spec.ja.md#st-game-24)<br>[ST-VSCODE-17](test-spec.ja.md#st-vscode-17)<br>[UT-GAMELAYOUT](test-spec.ja.md#ut-gamelayout) | ✅ |
| [REQ-GAME-02](requirements-spec.ja.md#game) | <a id="spec-game-028"></a>**[SPEC-GAME-028](specification.ja.md#spec-game-028)** ブラウザ、VS Code、書き出した HTML では、ゲームモードの全体表示だけに「地図の配置」と現在の配置を表示する。切り替えると新しい配置で全体を表示し、現在地、訪問済みの場面、通った道、選択と移動の履歴、選び直しの戻り先、未閲覧の結末の状態を保つ。画面での切り替えは再生中に適用し、原稿は書き換えない。書き出した HTML の初期配置は原稿の指定に従う。 | [changeGameLayout](../../src/viewer/player.ts) | [ST-GAME-21](test-spec.ja.md#st-game-21)<br>[ST-GAME-22](test-spec.ja.md#st-game-22)<br>[ST-GAME-24](test-spec.ja.md#st-game-24)<br>[ST-VSCODE-17](test-spec.ja.md#st-vscode-17) | ✅ |
| [REQ-GAME-03](requirements-spec.ja.md#game) | <a id="spec-game-019"></a>**[SPEC-GAME-019](specification.ja.md#spec-game-019)** 先頭から到達できない場面は結末後の補足も含めて警告する。選択肢、標準の進行、next、選び直しを問いの履歴に従ってたどる。←、地図からの直接移動、結末からの再プレイは含めない。 | [reachable](../../src/core/check-flow.ts)<br>[checkFlow](../../src/core/check-flow.ts) | [ST-GAME-18](test-spec.ja.md#st-game-18)<br>[ST-VSCODE-15](test-spec.ja.md#st-vscode-15)<br>[UT-FLOWCHECK](test-spec.ja.md#ut-flowcheck) | ✅ |
| [REQ-GAME-03](requirements-spec.ja.md#game) | <a id="spec-game-020"></a>**[SPEC-GAME-020](specification.ja.md#spec-game-020)** 循環の経路を示し、選び直しても終了できない場合は警告する。→ だけでは循環しても選び直しで抜けられる場合は参考情報とする。出口のある選択肢や再挑戦による繰り返しは報告しない。 | [reachable](../../src/core/check-flow.ts)<br>[checkFlow](../../src/core/check-flow.ts) | [ST-GAME-18](test-spec.ja.md#st-game-18)<br>[UT-FLOWCHECK](test-spec.ja.md#ut-flowcheck) | ✅ |
| [REQ-GAME-03](requirements-spec.ja.md#game) | <a id="spec-game-021"></a>**[SPEC-GAME-021](specification.ja.md#spec-game-021)** ブラウザと VS Code のゲームモードで「フローを確認」を押したとき、現在の原稿の検証結果を見出しと行番号付きで一覧表示する。再生を変えず、リンク切れの通知を重ねない。通常モードと書き出した HTML には出さない。 | [setFlowCheck](../../src/app/flow-check.ts) | [ST-GAME-17](test-spec.ja.md#st-game-17)<br>[ST-GAME-18](test-spec.ja.md#st-game-18)<br>[ST-VSCODE-15](test-spec.ja.md#st-vscode-15) | ✅ |
| [REQ-GAME-03](requirements-spec.ja.md#game) | <a id="spec-game-022"></a>**[SPEC-GAME-022](specification.ja.md#spec-game-022)** フローを確認すると未閲覧の結末を含む全場面が地図に並ぶ。選んだ場面の本文を表示し、選択肢、順送り、固定の next、選び直し、@retry を区別する。共通のヒントからの戻り先を問い別に示す。 | [showMap](../../src/app/author-map.ts)<br>[content](../../src/app/author-map.ts)<br>[authorMap](../../src/core/author-map.ts)<br>[position](../../src/core/author-map.ts)<br>[inspectFlow](../../src/core/check-flow.ts) | [ST-GAME-19](test-spec.ja.md#st-game-19)<br>[ST-GAME-20](test-spec.ja.md#st-game-20)<br>[ST-VSCODE-16](test-spec.ja.md#st-vscode-16) | ✅ |
| [REQ-GAME-03](requirements-spec.ja.md#game) | <a id="spec-game-023"></a>**[SPEC-GAME-023](specification.ja.md#spec-game-023)** 検証結果の理由を言葉で示し、選ぶと該当する場面と経路を強調する。再生位置、履歴、通った道、未閲覧の結末の状態を変えない。 | [showMap](../../src/app/author-map.ts)<br>[authorMap](../../src/core/author-map.ts)<br>[inspectFlow](../../src/core/check-flow.ts) | [ST-GAME-19](test-spec.ja.md#st-game-19)<br>[ST-GAME-20](test-spec.ja.md#st-game-20)<br>[ST-VSCODE-16](test-spec.ja.md#st-vscode-16) | ✅ |
| [REQ-GAME-03](requirements-spec.ja.md#game) | <a id="spec-game-024"></a>**[SPEC-GAME-024](specification.ja.md#spec-game-024)** VS Code だけで、作成者用の地図で選んだ場面の見出しに「原稿へ移動」で移る。 | [showMap](../../src/app/author-map.ts) | [ST-VSCODE-16](test-spec.ja.md#st-vscode-16) | ✅ |
| [REQ-GAME-04](requirements-spec.ja.md#game) | <a id="spec-game-029"></a>**[SPEC-GAME-029](specification.ja.md#spec-game-029)** ゲームモードでは、冒頭の <!-- state: 予算=100000, 顧客満足度=50 --> で名前と整数の初期値を、見出し直前の <!-- effect: 予算-=48000, 顧客満足度+=20 --> で増減を指定できる。scene や next と併用できる。 | [applyStateDirectives](../../src/core/game-state.ts) | [ST-GAME-25](test-spec.ja.md#st-game-25)<br>[UT-GAMESTATE](test-spec.ja.md#ut-gamestate) | ✅ |
| [REQ-GAME-04](requirements-spec.ja.md#game) | <a id="spec-game-030"></a>**[SPEC-GAME-030](specification.ja.md#spec-game-030)** 書き方や数値が不正な項目、名前の重複、未宣言の値への変更は警告して無視し、有効な項目はそのまま使う。 | [withGameParts](../../src/app/render.ts)<br>[applyStateDirectives](../../src/core/game-state.ts) | [ST-GAME-26](test-spec.ja.md#st-game-26)<br>[UT-GAMESTATE](test-spec.ja.md#ut-gamestate) | ✅ |
| [REQ-GAME-04](requirements-spec.ja.md#game) | <a id="spec-game-031"></a>**[SPEC-GAME-031](specification.ja.md#spec-game-031)** 再生で場面に入るたびに一度だけ増減する。← は直前の値に、選び直す操作と @retry は選択直前の値に戻す。同じ場面のページ送り、地図からの直接移動、配置変更、再描画では値を変えない。 | [applyEffects](../../src/viewer/game-values.ts)<br>[go](../../src/viewer/player.ts) | [ST-GAME-25](test-spec.ja.md#st-game-25)<br>[ST-GAME-26](test-spec.ja.md#st-game-26)<br>[ST-GAME-27](test-spec.ja.md#st-game-27)<br>[ST-VSCODE-18](test-spec.ja.md#st-vscode-18)<br>[UT-EFFECT](test-spec.ja.md#ut-effect) | ✅ |
| [REQ-GAME-04](requirements-spec.ja.md#game) | <a id="spec-game-032"></a>**[SPEC-GAME-032](specification.ja.md#spec-game-032)** ブラウザ、書き出した HTML、VS Code の再生中に、宣言順で現在値を常に表示する。通常モードと初期値の指定がない原稿では表示しない。 | [createGameState](../../src/viewer/player.ts) | [ST-GAME-25](test-spec.ja.md#st-game-25)<br>[ST-GAME-26](test-spec.ja.md#st-game-26)<br>[ST-GAME-27](test-spec.ja.md#st-game-27)<br>[ST-VSCODE-18](test-spec.ja.md#st-vscode-18) | ✅ |
| [REQ-GAME-05](requirements-spec.ja.md#game) | <a id="spec-game-033"></a>**[SPEC-GAME-033](specification.ja.md#spec-game-033)** 見出し直前の next-if コメントを原稿順で読み取る。state で宣言した値を <、<=、==、!=、>=、> のいずれかで符号付きの安全な整数と比較し、見出しリンクまたは @retry を行き先にできる。不正な条件、未宣言の名前、存在しない行き先、自分自身への指定、選択肢のある場面や結末での指定は行ごとに警告して無視する。通常モードでは原稿順に進む。 | [withGameParts](../../src/app/render.ts)<br>[applyConditionalNext](../../src/core/game-state.ts)<br>[parseDeck](../../src/core/parse.ts) | [ST-GAME-30](test-spec.ja.md#st-game-30)<br>[UT-NEXTIF](test-spec.ja.md#ut-nextif) | ✅ |
| [REQ-GAME-05](requirements-spec.ja.md#game) | <a id="spec-game-034"></a>**[SPEC-GAME-034](specification.ja.md#spec-game-034)** 現在の場面の effect の適用後、行き先の effect の適用前の値を使い、原稿順で最初に合う条件に従う。どの条件にも合わなければ next、それがなければ標準動作に従う。条件に合った @retry に選択履歴がなければ警告して next があればその指定に、なければ標準動作に従う。発表者ノートの予告は「次へ」の移動先と一致し、同じ場面のページ送りを優先する。戻る操作や選び直しの後は復元された値で改めて判定する。 | [withGameParts](../../src/app/render.ts)<br>[matchingCondition](../../src/core/game-state.ts)<br>[following](../../src/viewer/player.ts) | [ST-GAME-28](test-spec.ja.md#st-game-28)<br>[ST-GAME-29](test-spec.ja.md#st-game-29)<br>[ST-VSCODE-19](test-spec.ja.md#st-vscode-19)<br>[UT-NEXTIF](test-spec.ja.md#ut-nextif) | ✅ |
| [REQ-GAME-05](requirements-spec.ja.md#game) | <a id="spec-game-035"></a>**[SPEC-GAME-035](specification.ja.md#spec-game-035)** 地図のすべての配置で各条件の道と既定の道を区別する。プレイヤー用の地図では実際に通った道だけを強調する。 | [showMap](../../src/app/author-map.ts)<br>[authorMap](../../src/core/author-map.ts)<br>[linksOf](../../src/core/flow.ts)<br>[createJourney](../../src/viewer/journey.ts) | [ST-GAME-28](test-spec.ja.md#st-game-28)<br>[UT-NEXTMAP](test-spec.ja.md#ut-nextmap) | ✅ |
| [REQ-GAME-05](requirements-spec.ja.md#game) | <a id="spec-game-036"></a>**[SPEC-GAME-036](specification.ja.md#spec-game-036)** フローの確認では数値を列挙せず、条件による行き先と既定の行き先の候補を、問いの履歴に従ってすべてたどる。 | [reachable](../../src/core/check-flow.ts)<br>[inspectFlow](../../src/core/check-flow.ts) | [ST-GAME-30](test-spec.ja.md#st-game-30)<br>[UT-NEXTFLOW](test-spec.ja.md#ut-nextflow) | ✅ |
| [REQ-GAME-06](requirements-spec.ja.md#game) | <a id="spec-game-037"></a>**[SPEC-GAME-037](specification.ja.md#spec-game-037)** 選択肢の項目に添えた <!-- if: ... --> を、next-if と同じ比較演算子（<、<=、==、!=、>=、>）と符号付きの安全な整数で state の宣言名と比較する条件として読み取る。不正な条件、未宣言の名前、同じ選択肢での重複した条件は警告して無視し、その選択肢は選べるままにする。通常モードと条件のない原稿は従来の動作を保つ。 | [renderPage](../../src/app/render.ts)<br>[applyChoiceConditions](../../src/core/game-state.ts)<br>[linksIn](../../src/core/game.ts) | [ST-GAME-33](test-spec.ja.md#st-game-33)<br>[UT-CHOICEIF](test-spec.ja.md#ut-choiceif) | ✅ |
| [REQ-GAME-06](requirements-spec.ja.md#game) | <a id="spec-game-038"></a>**[SPEC-GAME-038](specification.ja.md#spec-game-038)** ブラウザ、書き出した HTML、VS Code のゲームモードで現在値から選択肢の可否を判定し、戻るや選び直しで値が戻ったときも更新する。選べない項目は元の番号のまま残し、色だけに頼らず条件と選択不可を伝え、クリック、タップ、番号キー、矢印と決定キーのどれでも履歴や数値を変えず選ばせない。矢印キーで選びかけるときは選べない項目を飛ばす。 | [renderPage](../../src/app/render.ts)<br>[matchesCondition](../../src/core/game-state.ts)<br>[updateState](../../src/viewer/player.ts)<br>[isChoiceAvailable](../../src/viewer/player.ts)<br>[choose](../../src/viewer/player.ts)<br>[advanceGame](../../src/viewer/player.ts) | [ST-GAME-31](test-spec.ja.md#st-game-31)<br>[ST-GAME-32](test-spec.ja.md#st-game-32)<br>[ST-VSCODE-20](test-spec.ja.md#st-vscode-20)<br>[UT-CHOICEIF](test-spec.ja.md#ut-choiceif) | ✅ |
| [REQ-GAME-06](requirements-spec.ja.md#game) | <a id="spec-game-039"></a>**[SPEC-GAME-039](specification.ja.md#spec-game-039)** 現在の場面で選べる選択肢が一つもないときは案内を表示し、履歴があれば前の場面へ戻るボタンと、全体地図を開くボタンを出し、発表者ノートの予告に選べない項目を含めない。地図から直接移動したときは現在値を変えず、その値で可否を判定する。 | [withGameParts](../../src/app/render.ts)<br>[updateState](../../src/viewer/player.ts)<br>[advanceGame](../../src/viewer/player.ts) | [ST-GAME-32](test-spec.ja.md#st-game-32) | ✅ |
| [REQ-GAME-06](requirements-spec.ja.md#game) | <a id="spec-game-040"></a>**[SPEC-GAME-040](specification.ja.md#spec-game-040)** フローの確認では数値を列挙せず条件付きの選択肢も構造上の遷移先としてすべてたどり、作成者用の地図と場面の詳細に選択肢の条件を併記する。 | [showMap](../../src/app/author-map.ts)<br>[authorMap](../../src/core/author-map.ts)<br>[reachable](../../src/core/check-flow.ts)<br>[inspectFlow](../../src/core/check-flow.ts) | [ST-GAME-33](test-spec.ja.md#st-game-33)<br>[UT-CHOICEFLOW](test-spec.ja.md#ut-choiceflow) | ✅ |
| [REQ-GAME-07](requirements-spec.ja.md#game) | <a id="spec-game-041"></a>**[SPEC-GAME-041](specification.ja.md#spec-game-041)** 再生履歴から、到達した結末、結末につながった最終経路の選択順、やり直した経路（別枠）、および初期値・最終値と選択ごとの増減をまとめる。取り消した選択の増減は最終値に二重計上せず、←、選び直し、@retry、地図からの直接移動を区別し、地図の閲覧と直接移動を回答や再挑戦として数えない。 | [diffGameValues](../../src/core/game-review.ts)<br>[summarizeGameReview](../../src/core/game-review.ts)<br>[go](../../src/viewer/player.ts)<br>[goBack](../../src/viewer/player.ts)<br>[choose](../../src/viewer/player.ts)<br>[following](../../src/viewer/player.ts) | [ST-GAME-34](test-spec.ja.md#st-game-34)<br>[ST-GAME-35](test-spec.ja.md#st-game-35)<br>[UT-REVIEW](test-spec.ja.md#ut-review) | ✅ |
| [REQ-GAME-07](requirements-spec.ja.md#game) | <a id="spec-game-042"></a>**[SPEC-GAME-042](specification.ja.md#spec-game-042)** 結末から → で全体地図へ移る従来の動作を保ち、終端の場面と終了後に開いた全体地図のボタンから振り返りダイアログを開ける。振り返りの開閉で再生位置、履歴、現在値、未訪問の結末の状態を変えず、未訪問の結末を明かさない。 | [withGameParts](../../src/app/render.ts)<br>[isTerminalNode](../../src/core/game-review.ts)<br>[openGameReview](../../src/viewer/game-review.ts)<br>[openReview](../../src/viewer/player.ts) | [ST-GAME-34](test-spec.ja.md#st-game-34)<br>[ST-GAME-35](test-spec.ja.md#st-game-35)<br>[UT-REVIEW](test-spec.ja.md#ut-review) | ✅ |
| [REQ-GAME-07](requirements-spec.ja.md#game) | <a id="spec-game-043"></a>**[SPEC-GAME-043](specification.ja.md#spec-game-043)** 数値の宣言がないゲームでは数値欄を出さず、到達した結末、最終経路、やり直した経路を表示する。通常モードでは振り返りの操作を出さず、モード切り替えで最初からやり直したときは履歴を初期化する。 | [summarizeGameReview](../../src/core/game-review.ts)<br>[openGameReview](../../src/viewer/game-review.ts)<br>[openReview](../../src/viewer/player.ts) | [ST-GAME-35](test-spec.ja.md#st-game-35)<br>[UT-REVIEW](test-spec.ja.md#ut-review) | ✅ |
| [REQ-GAME-07](requirements-spec.ja.md#game) | <a id="spec-game-044"></a>**[SPEC-GAME-044](specification.ja.md#spec-game-044)** ブラウザ、書き出した HTML、VS Code のゲームモードで同じ振り返り画面と結果を提供する。 | [openGameReview](../../src/viewer/game-review.ts)<br>[openReview](../../src/viewer/player.ts) | [ST-GAME-36](test-spec.ja.md#st-game-36)<br>[ST-VSCODE-21](test-spec.ja.md#st-vscode-21) | ✅ |
| [REQ-GAME-08](requirements-spec.ja.md#game) | <a id="spec-game-045"></a>**[SPEC-GAME-045](specification.ja.md#spec-game-045)** <!-- scene: event --> を場面の種類として認識し、next を省略したときは選択肢の結果ではない次の場面へ進む。next、next-if、effect と併用でき、後ろに該当場面がなければ終端として扱う。通常モードと既存の種類（alert、warn、clear、ending）の動作は変えない。 | [withGameParts](../../src/app/render.ts)<br>[readGame](../../src/core/game.ts) | [ST-GAME-37](test-spec.ja.md#st-game-37)<br>[ST-GAME-38](test-spec.ja.md#st-game-38)<br>[UT-EVENT](test-spec.ja.md#ut-event) | ✅ |
| [REQ-GAME-08](requirements-spec.ja.md#game) | <a id="spec-game-046"></a>**[SPEC-GAME-046](specification.ja.md#spec-game-046)** イベント場面には選び直しボタンを出さず、進む先があるときに「次へ」ボタンを表示する。読み手が自分のペースでボタンまたは → で進め、← で行き来しても effect による数値変更が重複しない。 | [withGameParts](../../src/app/render.ts) | [ST-GAME-37](test-spec.ja.md#st-game-37) | ✅ |
| [REQ-GAME-08](requirements-spec.ja.md#game) | <a id="spec-game-047"></a>**[SPEC-GAME-047](specification.ja.md#spec-game-047)** 色や動きだけに頼らず、専用の枠、記号（◆）、ラベル（「イベント / Event」）で状況の変化を伝え、動きを減らす設定では到着演出の動きを出さない。Web 版、書き出した HTML、VS Code で日英の見本が同じように動く。 | [withGameParts](../../src/app/render.ts)<br>[createJourney](../../src/viewer/journey.ts) | [ST-GAME-37](test-spec.ja.md#st-game-37)<br>[ST-GAME-38](test-spec.ja.md#st-game-38)<br>[ST-VSCODE-22](test-spec.ja.md#st-vscode-22) | ✅ |
| [REQ-GAME-08](requirements-spec.ja.md#game) | <a id="spec-game-048"></a>**[SPEC-GAME-048](specification.ja.md#spec-game-048)** 地図の 4 種類の配置（川の流れ、横一列、蛇行、枝分かれ）すべてでイベント場面を本筋の中央に置き、実線矢印で前後のつながりを示す。作成者用の地図（「フローを確認」）と終了時の振り返りでも「イベント / Event」として区別する。 | [placeFlow](../../src/core/flow-layout.ts) | [ST-GAME-38](test-spec.ja.md#st-game-38)<br>[UT-EVENT](test-spec.ja.md#ut-event) | ✅ |

### POINT — 指す・強調する

| 要求 | 仕様 | 実装 | テスト | 状態 |
|---|---|---|---|---|
| [REQ-POINT-01](requirements-spec.ja.md#point) | <a id="spec-point-001"></a>**[SPEC-POINT-001](specification.ja.md#spec-point-001)** L で、マウスの位置に光の点を出す・消す | [createLaser](../../src/viewer/laser.ts) | [ST-LASER-01](test-spec.ja.md#st-laser-01)<br>[ST-LASER-05](test-spec.ja.md#st-laser-05) | ✅ |
| [REQ-POINT-01](requirements-spec.ja.md#point) | <a id="spec-point-002"></a>**[SPEC-POINT-002](specification.ja.md#spec-point-002)** 動かすと軌跡が残り、`trail`（450 ms）で消える | [TRAIL_MS](../../src/viewer/laser.ts) | [ST-LASER-02](test-spec.ja.md#st-laser-02) | ✅ |
| [REQ-POINT-01](requirements-spec.ja.md#point) | <a id="spec-point-003"></a>**[SPEC-POINT-003](specification.ja.md#spec-point-003)** C で色を変え（赤・緑・青・ピンク）、次に開いたときも覚えている | [COLORS](../../src/viewer/laser.ts) | [ST-LASER-03](test-spec.ja.md#st-laser-03) | ✅ |
| [REQ-POINT-01](requirements-spec.ja.md#point) | <a id="spec-point-004"></a>**[SPEC-POINT-004](specification.ja.md#spec-point-004)** 点を出したままでも、ほかの操作ができる | [createLaser](../../src/viewer/laser.ts) | [ST-LASER-04](test-spec.ja.md#st-laser-04)<br>[ST-LASER-05](test-spec.ja.md#st-laser-05) | ✅ |
| [REQ-POINT-02](requirements-spec.ja.md#point) | <a id="spec-point-005"></a>**[SPEC-POINT-005](specification.ja.md#spec-point-005)** S で強調を使う・やめる。最初は使わない | [toggleSpotlight](../../src/viewer/player.ts) | [ST-SPOT-01](test-spec.ja.md#st-spot-01)<br>[ST-SPOT-04](test-spec.ja.md#st-spot-04)<br>[ST-SPOT-05](test-spec.ja.md#st-spot-05) | ✅ |
| [REQ-POINT-02](requirements-spec.ja.md#point) | <a id="spec-point-006"></a>**[SPEC-POINT-006](specification.ja.md#spec-point-006)** 使っている間は、段落と一覧の項目を順にたどり、最後まで進むと次の場面へ移る | [advance](../../src/viewer/player.ts)<br>[textItems](../../src/viewer/player.ts) | [ST-SPOT-02](test-spec.ja.md#st-spot-02) | ✅ |
| [REQ-POINT-02](requirements-spec.ja.md#point) | <a id="spec-point-007"></a>**[SPEC-POINT-007](specification.ja.md#spec-point-007)** いまの項目と見出しのほかを薄くする | [shade](../../src/viewer/player.ts)<br>[textItems](../../src/viewer/player.ts) | [ST-SPOT-02](test-spec.ja.md#st-spot-02)<br>[ST-SPOT-03](test-spec.ja.md#st-spot-03) | ✅ |
| [REQ-POINT-02](requirements-spec.ja.md#point) | <a id="spec-point-008"></a>**[SPEC-POINT-008](specification.ja.md#spec-point-008)** 全体の表示と、自由に動かしている間は、すべて濃く見せる | [shade](../../src/viewer/player.ts) | [ST-DIAG-04](test-spec.ja.md#st-diag-04)<br>[ST-SPOT-04](test-spec.ja.md#st-spot-04) | ✅ |
| [REQ-POINT-03](requirements-spec.ja.md#point) | <a id="spec-point-022"></a>**[SPEC-POINT-022](specification.ja.md#spec-point-022)** W でペンを使う・やめる。使う間は、ドラッグで画面を動かす代わりに線を引き、クリックでリンクや場面へ移らない。キーでの移動とホイールのズームはできる。レーザーポインターとは同時に使わない | [createPen](../../src/viewer/pen.ts)<br>[toggleLaser](../../src/viewer/player.ts) | [ST-PEN-01](test-spec.ja.md#st-pen-01)<br>[ST-PEN-02](test-spec.ja.md#st-pen-02)<br>[ST-PEN-07](test-spec.ja.md#st-pen-07)<br>[ST-SWIPE-05](test-spec.ja.md#st-swipe-05) | ✅ |
| [REQ-POINT-03](requirements-spec.ja.md#point) | <a id="spec-point-023"></a>**[SPEC-POINT-023](specification.ja.md#spec-point-023)** ペンタブレットでは、筆圧が強いほど線を太くする | [outline](../../src/core/ink.ts) | [ST-PEN-04](test-spec.ja.md#st-pen-04)<br>[UT-INK](test-spec.ja.md#ut-ink) | ✅ |
| [REQ-POINT-03](requirements-spec.ja.md#point) | <a id="spec-point-024"></a>**[SPEC-POINT-024](specification.ja.md#spec-point-024)** 色を 4 つ（赤・青・緑・黄。C で変える）、太さを 3 つから選べ、次に開いたときも覚えている | [COLORS](../../src/viewer/pen.ts) | [ST-PEN-05](test-spec.ja.md#st-pen-05) | ✅ |
| [REQ-POINT-03](requirements-spec.ja.md#point) | <a id="spec-point-025"></a>**[SPEC-POINT-025](specification.ja.md#spec-point-025)** 消しゴム（X か、ペンの消しゴム側）で、触れた線を 1 本ずつ消す。Z で、書いたことと消したことを 1 つずつ元に戻す。全部を一度に消すこともできる | [hits](../../src/core/ink.ts)<br>[erase](../../src/viewer/pen.ts) | [ST-PEN-06](test-spec.ja.md#st-pen-06)<br>[UT-INK](test-spec.ja.md#ut-ink) | ✅ |
| [REQ-POINT-03](requirements-spec.ja.md#point) | <a id="spec-point-026"></a>**[SPEC-POINT-026](specification.ja.md#spec-point-026)** 線は、移動やズームをしても書いた所に残り、文書を直しても書いた場面に付いていく | [moveInk](../../src/core/ink.ts)<br>[pageAt](../../src/viewer/pen.ts) | [ST-PEN-03](test-spec.ja.md#st-pen-03)<br>[ST-VSCODE-02](test-spec.ja.md#st-vscode-02)<br>[UT-INK](test-spec.ja.md#ut-ink) | ✅ |
| [REQ-POINT-03](requirements-spec.ja.md#point) | <a id="spec-point-027"></a>**[SPEC-POINT-027](specification.ja.md#spec-point-027)** 書き出したファイルでもペンを使える。書いた線は、保存しなければ、発表を閉じると消える | [createTools](../../src/viewer/pen.ts) | [ST-PEN-08](test-spec.ja.md#st-pen-08) | ✅ |
| [REQ-POINT-04](requirements-spec.ja.md#point) | <a id="spec-point-009"></a>**[SPEC-POINT-009](specification.ja.md#spec-point-009)** <!-- note: 話す内容 --> を、書いたページのノートにする。聞く人の画面には出さない。ほかのコメントは使わない | [noteOf](../../src/core/parse.ts) | [ST-NOTE-03](test-spec.ja.md#st-note-03)<br>[UT-NOTE](test-spec.ja.md#ut-note) | ✅ |
| [REQ-POINT-04](requirements-spec.ja.md#point) | <a id="spec-point-010"></a>**[SPEC-POINT-010](specification.ja.md#spec-point-010)** P で別の窓を開き、いまのノート・次の場面・何番目か・経過時間を出し、発表に合わせて変える | [openNotes](../../src/app/notes.ts)<br>[drawNotes](../../src/app/notes.ts) | [ST-NOTE-01](test-spec.ja.md#st-note-01)<br>[ST-NOTE-04](test-spec.ja.md#st-note-04) | ✅ |
| [REQ-POINT-04](requirements-spec.ja.md#point) | <a id="spec-point-011"></a>**[SPEC-POINT-011](specification.ja.md#spec-point-011)** ノートの窓のキーとボタンでも、発表を動かせる | [openNotes](../../src/app/notes.ts)<br>[drawNotes](../../src/app/notes.ts) | [ST-NOTE-02](test-spec.ja.md#st-note-02) | ✅ |
| [REQ-POINT-04](requirements-spec.ja.md#point) | <a id="spec-point-012"></a>**[SPEC-POINT-012](specification.ja.md#spec-point-012)** 書き出したファイルには、ノートを入れない | [withoutNotes](../../src/app/export.ts) | [ST-NOTE-03](test-spec.ja.md#st-note-03) | ✅ |
| [REQ-POINT-04](requirements-spec.ja.md#point) | <a id="spec-point-013"></a>**[SPEC-POINT-013](specification.ja.md#spec-point-013)** ノートの文字の大きさを変えられ、次に開いたときも覚えている | [drawNotes](../../src/app/notes.ts) | [ST-NOTE-05](test-spec.ja.md#st-note-05) | ✅ |
| [REQ-POINT-05](requirements-spec.ja.md#point) | <a id="spec-point-014"></a>**[SPEC-POINT-014](specification.ja.md#spec-point-014)** D で図の強調を使う・やめる。最初は使わない。文章の強調とは、同時に使わない | [toggleSpotlight](../../src/viewer/player.ts) | [ST-DIAG-01](test-spec.ja.md#st-diag-01)<br>[ST-DIAG-04](test-spec.ja.md#st-diag-04)<br>[ST-DIAG-06](test-spec.ja.md#st-diag-06) | ✅ |
| [REQ-POINT-05](requirements-spec.ja.md#point) | <a id="spec-point-015"></a>**[SPEC-POINT-015](specification.ja.md#spec-point-015)** 使っている間は、ブロックを定義に書いた順にたどり、最後まで進むと次の場面へ移る。ブロックを見分けられない図は、全体で 1 つとする | [blocksOf](../../src/viewer/diagram.ts)<br>[diagramItems](../../src/viewer/diagram.ts)<br>[advance](../../src/viewer/player.ts) | [ST-DIAG-01](test-spec.ja.md#st-diag-01)<br>[ST-DIAG-05](test-spec.ja.md#st-diag-05) | ✅ |
| [REQ-POINT-05](requirements-spec.ja.md#point) | <a id="spec-point-016"></a>**[SPEC-POINT-016](specification.ja.md#spec-point-016)** 図のうち、いまのブロック・そこへ入る矢印・まとまりを囲む枠のほかを薄くする。図の外の文章は薄くしない | [shadeDiagrams](../../src/viewer/diagram.ts) | [ST-DIAG-02](test-spec.ja.md#st-diag-02)<br>[ST-DIAG-05](test-spec.ja.md#st-diag-05) | ✅ |
| [REQ-POINT-05](requirements-spec.ja.md#point) | <a id="spec-point-017"></a>**[SPEC-POINT-017](specification.ja.md#spec-point-017)** ブロックをクリックすると、そのブロックを強調する | [partAt](../../src/viewer/diagram.ts)<br>[onClick](../../src/viewer/player.ts) | [ST-DIAG-03](test-spec.ja.md#st-diag-03)<br>[ST-DIAG-07](test-spec.ja.md#st-diag-07) | ✅ |
| [REQ-POINT-05](requirements-spec.ja.md#point) | <a id="spec-point-018"></a>**[SPEC-POINT-018](specification.ja.md#spec-point-018)** シーケンス図では、メッセージとメモの 1 つずつをブロックとし、上から順にたどる。参加者と、まとまりを囲む枠は薄くしない | [blocksOf](../../src/viewer/diagram.ts) | [ST-DIAG-07](test-spec.ja.md#st-diag-07) | ✅ |
| [REQ-POINT-05](requirements-spec.ja.md#point) | <a id="spec-point-019"></a>**[SPEC-POINT-019](specification.ja.md#spec-point-019)** 状態遷移図では、入れ子の状態の枠も 1 つのブロックとし、中の状態の前にたどる。枠を強調するときは、中も濃く見せる。いまのブロックを含まない枠は薄くする | [blocksOf](../../src/viewer/diagram.ts)<br>[shadeDiagrams](../../src/viewer/diagram.ts) | [ST-DIAG-08](test-spec.ja.md#st-diag-08) | ✅ |
| [REQ-POINT-05](requirements-spec.ja.md#point) | <a id="spec-point-020"></a>**[SPEC-POINT-020](specification.ja.md#spec-point-020)** 矢印かその文字をクリックすると、矢印と両端のブロックを強調する。→ と ← は、クリックする前のブロックから続ける | [shadeDiagrams](../../src/viewer/diagram.ts)<br>[partAt](../../src/viewer/diagram.ts)<br>[onClick](../../src/viewer/player.ts) | [ST-DIAG-09](test-spec.ja.md#st-diag-09) | ✅ |
| [REQ-POINT-05](requirements-spec.ja.md#point) | <a id="spec-point-021"></a>**[SPEC-POINT-021](specification.ja.md#spec-point-021)** 状態遷移図のメモを強調するときは、状態とつなぐ線も濃く見せる | [shadeDiagrams](../../src/viewer/diagram.ts) | [ST-DIAG-10](test-spec.ja.md#st-diag-10) | ✅ |
| [REQ-POINT-06](requirements-spec.ja.md#point) | <a id="spec-point-028"></a>**[SPEC-POINT-028](specification.ja.md#spec-point-028)** T（かボタン）を押して面をクリックすると、そこに文字を書ける。Enter で改行し、Esc かほかの所のクリックで終える。書いた文字をクリックすると直せ、空にすると消える。打っている間は、キーで発表を動かさない | [drawMemo](../../src/viewer/memo.ts)<br>[writeAt](../../src/viewer/pen.ts)<br>[toggleText](../../src/viewer/player.ts) | [ST-MEMO-01](test-spec.ja.md#st-memo-01)<br>[ST-MEMO-02](test-spec.ja.md#st-memo-02)<br>[ST-VSCODE-02](test-spec.ja.md#st-vscode-02) | ✅ |
| [REQ-POINT-06](requirements-spec.ja.md#point) | <a id="spec-point-029"></a>**[SPEC-POINT-029](specification.ja.md#spec-point-029)** 文字は、選んだ色と、3 つの大きさで書く。線と同じように、消しゴム・元に戻す・全部消すが効き、書いた場面に付いていく | [drawMemo](../../src/viewer/memo.ts)<br>[SIZES](../../src/viewer/pen.ts) | [ST-MEMO-03](test-spec.ja.md#st-memo-03)<br>[ST-MEMO-04](test-spec.ja.md#st-memo-04)<br>[ST-VSCODE-02](test-spec.ja.md#st-vscode-02) | ✅ |
| [REQ-POINT-07](requirements-spec.ja.md#point) | <a id="spec-point-030"></a>**[SPEC-POINT-030](specification.ja.md#spec-point-030)** 「保存」ボタンで、線と文字を別のファイル（talk.md なら talk.ink.json）に残す。VS Code では文書の隣に書き、ブラウザ版ではダウンロードする。Markdown は変えない。書き出したファイルには、保存ボタンを出さない | [inkPath](../../src/core/paths.ts)<br>[packInk](../../src/core/saved.ts)<br>[keep](../../src/viewer/pen.ts)<br>[](../../src/vscode/extension.ts)<br>[saveInk](../../src/vscode/view.ts) | [ST-SAVE-01](test-spec.ja.md#st-save-01)<br>[ST-SAVE-03](test-spec.ja.md#st-save-03)<br>[ST-VSCODE-08](test-spec.ja.md#st-vscode-08)<br>[UT-SAVED](test-spec.ja.md#ut-saved) | ✅ |
| [REQ-POINT-07](requirements-spec.ja.md#point) | <a id="spec-point-031"></a>**[SPEC-POINT-031](specification.ja.md#spec-point-031)** そのファイルを文書と一緒に開くと、書いたものが同じ場面に戻る。読めないファイルのときは、そのことを知らせ、書いたものなしで開く | [checkInk](../../src/app/main.ts)<br>[parseInk](../../src/core/saved.ts)<br>[](../../src/vscode/extension.ts) | [ST-SAVE-01](test-spec.ja.md#st-save-01)<br>[ST-SAVE-02](test-spec.ja.md#st-save-02)<br>[ST-VSCODE-08](test-spec.ja.md#st-vscode-08)<br>[UT-SAVED](test-spec.ja.md#ut-saved) | ✅ |
| [REQ-POINT-07](requirements-spec.ja.md#point) | <a id="spec-point-032"></a>**[SPEC-POINT-032](specification.ja.md#spec-point-032)** VS Code では、読めなかったファイルや、ほかで変わったファイルは、上書きする前に聞く | [](../../src/vscode/extension.ts) | [ST-VSCODE-08](test-spec.ja.md#st-vscode-08) | ✅ |
| [REQ-POINT-07](requirements-spec.ja.md#point) | <a id="spec-point-033"></a>**[SPEC-POINT-033](specification.ja.md#spec-point-033)** 面の上に何か書いてあるときに書き出すと、それを含めるかを聞く | [askInclude](../../src/app/ask.ts) | [ST-SAVE-03](test-spec.ja.md#st-save-03) | ✅ |
| [REQ-POINT-08](requirements-spec.ja.md#point) | <a id="spec-point-034"></a>**[SPEC-POINT-034](specification.ja.md#spec-point-034)** <!-- box --> を書くと、同じページのすぐ後のブロック（段落・数式・画像など）を囲む対象にする。印そのものは表示しない | [hasMark](../../src/core/parse.ts) | [ST-BOX-01](test-spec.ja.md#st-box-01)<br>[ST-BOX-04](test-spec.ja.md#st-box-04)<br>[UT-BOX](test-spec.ja.md#ut-box) | ✅ |
| [REQ-POINT-08](requirements-spec.ja.md#point) | <a id="spec-point-035"></a>**[SPEC-POINT-035](specification.ja.md#spec-point-035)** ページを開いたときは、まだ囲まない。次へ進むたびに、書いた順に 1 つずつ線を引くように囲み、前の囲みは消す。最後まで進むと次の場面へ移る。前へ戻ると、逆にたどる | [createBox](../../src/viewer/box.ts)<br>[stepsOf](../../src/viewer/player.ts)<br>[boxNow](../../src/viewer/player.ts)<br>[advance](../../src/viewer/player.ts) | [ST-BOX-01](test-spec.ja.md#st-box-01)<br>[ST-BOX-04](test-spec.ja.md#st-box-04)<br>[ST-BOX-05](test-spec.ja.md#st-box-05) | ✅ |
| [REQ-POINT-08](requirements-spec.ja.md#point) | <a id="spec-point-036"></a>**[SPEC-POINT-036](specification.ja.md#spec-point-036)** 囲みは中身の大きさに合わせ、文章の位置とページの分け方を変えない。動きを減らす設定では、すぐに出す | [createBox](../../src/viewer/box.ts) | [ST-BOX-01](test-spec.ja.md#st-box-01)<br>[ST-BOX-02](test-spec.ja.md#st-box-02) | ✅ |
| [REQ-POINT-08](requirements-spec.ja.md#point) | <a id="spec-point-037"></a>**[SPEC-POINT-037](specification.ja.md#spec-point-037)** 強調か図の強調でたどる項目がページにあれば、その順番で進み、いまの項目に印があるときに囲む | [stepsOf](../../src/viewer/player.ts)<br>[boxNow](../../src/viewer/player.ts) | [ST-BOX-03](test-spec.ja.md#st-box-03) | ✅ |
| [REQ-POINT-08](requirements-spec.ja.md#point) | <a id="spec-point-038"></a>**[SPEC-POINT-038](specification.ja.md#spec-point-038)** 全体の表示と、自由に動かしている間は、囲まない | [boxNow](../../src/viewer/player.ts) | [ST-BOX-03](test-spec.ja.md#st-box-03) | ✅ |

### EXPORT — 書き出し

| 要求 | 仕様 | 実装 | テスト | 状態 |
|---|---|---|---|---|
| [REQ-EXPORT-01](requirements-spec.ja.md#export) | <a id="spec-export-001"></a>**[SPEC-EXPORT-001](specification.ja.md#spec-export-001)** 図・数式・手元の画像を入れた 1 つの HTML にし、ネットワークがなくても発表できる | [exportHtml](../../src/app/export.ts) | [ST-EXPORT-01](test-spec.ja.md#st-export-01)<br>[ST-MATH-04](test-spec.ja.md#st-math-04)<br>[ST-REF-04](test-spec.ja.md#st-ref-04) | ✅ |
| [REQ-EXPORT-01](requirements-spec.ja.md#export) | <a id="spec-export-002"></a>**[SPEC-EXPORT-002](specification.ja.md#spec-export-002)** 書き出したファイルでも、レーザーポインターと強調を使える | [exportHtml](../../src/app/export.ts) | [ST-BOX-04](test-spec.ja.md#st-box-04)<br>[ST-DIAG-06](test-spec.ja.md#st-diag-06)<br>[ST-LASER-06](test-spec.ja.md#st-laser-06)<br>[ST-SPOT-05](test-spec.ja.md#st-spot-05) | ✅ |
| [REQ-EXPORT-01](requirements-spec.ja.md#export) | <a id="spec-export-003"></a>**[SPEC-EXPORT-003](specification.ja.md#spec-export-003)** 書き出したときに使っていた強調を、書き出したファイルでも最初から使う。キーのないスマホでも、強調を使える | [exportHtml](../../src/app/export.ts) | [ST-DIAG-06](test-spec.ja.md#st-diag-06)<br>[ST-SPOT-05](test-spec.ja.md#st-spot-05) | ✅ |
| [REQ-EXPORT-01](requirements-spec.ja.md#export) | <a id="spec-export-004"></a>**[SPEC-EXPORT-004](specification.ja.md#spec-export-004)** 書き出したファイルを開くと、`guideTime`（8000 ms）の間、主なキーの案内を出す。タッチ画面では、スワイプの案内を出す。ブラウザの表示言語が日本語なら日本語、ほかは英語にする | [showGuide](../../src/viewer/exported.ts) | [ST-GUIDE-01](test-spec.ja.md#st-guide-01) | ✅ |
| [REQ-EXPORT-01](requirements-spec.ja.md#export) | <a id="spec-export-005"></a>**[SPEC-EXPORT-005](specification.ja.md#spec-export-005)** 書き出したファイルに、中で使っている部品のライセンスの全文を入れる | [exportHtml](../../src/app/export.ts) | [ST-EXPORT-01](test-spec.ja.md#st-export-01)<br>[ST-MATH-04](test-spec.ja.md#st-math-04) | ✅ |

### PLACE — ほかの使い方

| 要求 | 仕様 | 実装 | テスト | 状態 |
|---|---|---|---|---|
| [REQ-PLACE-01](requirements-spec.ja.md#place) | <a id="spec-place-010"></a>**[SPEC-PLACE-010](specification.ja.md#spec-place-010)** stextage talk.md で、発表をブラウザで開き、そのアドレスを出す。開けないファイルのときは、理由を出して終わる | [main](../../src/command/main.ts) | [ST-COMMAND-01](test-spec.ja.md#st-command-01)<br>[ST-COMMAND-03](test-spec.ja.md#st-command-03) | ✅ |
| [REQ-PLACE-01](requirements-spec.ja.md#place) | <a id="spec-place-011"></a>**[SPEC-PLACE-011](specification.ja.md#spec-place-011)** ファイルを保存するたびに、新しい内容に変える。いま見ている場面と、使っている機能は変えない | [followDocument](../../src/app/live.ts)<br>[](../../src/app/main.ts)<br>[serve](../../src/command/server.ts) | [ST-BOX-05](test-spec.ja.md#st-box-05)<br>[ST-COMMAND-01](test-spec.ja.md#st-command-01) | ✅ |
| [REQ-PLACE-01](requirements-spec.ja.md#place) | <a id="spec-place-012"></a>**[SPEC-PLACE-012](specification.ja.md#spec-place-012)** コマンドを動かしたフォルダ（文書がその外なら、文書のあるフォルダ）の中の画像を表示し、ほかのファイルはブラウザに渡さない。talk.ink.json に保存した書き込みも戻す | [readImage](../../src/command/server.ts)<br>[imageIn](../../src/core/images.ts) | [ST-COMMAND-01](test-spec.ja.md#st-command-01)<br>[ST-COMMAND-02](test-spec.ja.md#st-command-02) | ✅ |
| [REQ-PLACE-01](requirements-spec.ja.md#place) | <a id="spec-place-013"></a>**[SPEC-PLACE-013](specification.ja.md#spec-place-013)** 発表を開けるのは、このパソコンだけにする。ほかの Web ページからは読めない | [serve](../../src/command/server.ts) | [ST-COMMAND-02](test-spec.ja.md#st-command-02) | ✅ |
| [REQ-PLACE-04](requirements-spec.ja.md#place) | <a id="spec-place-014"></a>**[SPEC-PLACE-014](specification.ja.md#spec-place-014)** stextage talk.md --export talk.html で、ブラウザの窓を出さずに、書き出しのボタンと同じ HTML を作る。文書をまちがって上書きしないよう、.html か .htm で終わる名前だけを受け付ける | [sendExport](../../src/app/live.ts)<br>[exportLive](../../src/app/main.ts)<br>[openHidden](../../src/command/browser.ts)<br>[exportFile](../../src/command/export.ts)<br>[runExport](../../src/command/main.ts) | [ST-COMMAND-04](test-spec.ja.md#st-command-04)<br>[ST-COMMAND-05](test-spec.ja.md#st-command-05) | ✅ |
| [REQ-PLACE-04](requirements-spec.ja.md#place) | <a id="spec-place-015"></a>**[SPEC-PLACE-015](specification.ja.md#spec-place-015)** talk.ink.json に保存した書き込みは、--with-ink を付けたときだけ含める。付けていなければ、含めなかったことを知らせる | [exportLive](../../src/app/main.ts)<br>[runExport](../../src/command/main.ts) | [ST-COMMAND-04](test-spec.ja.md#st-command-04) | ✅ |
| [REQ-PLACE-04](requirements-spec.ja.md#place) | <a id="spec-place-016"></a>**[SPEC-PLACE-016](specification.ja.md#spec-place-016)** 表示できない画像や図があれば、知らせる。書き出せないときは、理由を出して、失敗として終わる | [exportLive](../../src/app/main.ts)<br>[exportFile](../../src/command/export.ts)<br>[runExport](../../src/command/main.ts) | [ST-COMMAND-04](test-spec.ja.md#st-command-04)<br>[ST-COMMAND-05](test-spec.ja.md#st-command-05) | ✅ |
| [REQ-PLACE-02](requirements-spec.ja.md#place) | <a id="spec-place-001"></a>**[SPEC-PLACE-001](specification.ja.md#spec-place-001)** エディタの上のボタンかコマンドで、開いている Markdown を横に表示する | [activate](../../src/vscode/extension.ts) | [ST-VSCODE-01](test-spec.ja.md#st-vscode-01) | ✅ |
| [REQ-PLACE-02](requirements-spec.ja.md#place) | <a id="spec-place-002"></a>**[SPEC-PLACE-002](specification.ja.md#spec-place-002)** 保存を待たずに、直した内容を反映する。いま見ている場面と、使っている機能は変えない | [findPlace](../../src/core/place.ts)<br>[resume](../../src/viewer/player.ts)<br>[changes](../../src/vscode/extension.ts)<br>[show](../../src/vscode/view.ts) | [ST-VSCODE-02](test-spec.ja.md#st-vscode-02)<br>[UT-PLACE](test-spec.ja.md#ut-place) | ✅ |
| [REQ-PLACE-02](requirements-spec.ja.md#place) | <a id="spec-place-003"></a>**[SPEC-PLACE-003](specification.ja.md#spec-place-003)** ワークスペースのフォルダ（なければ文書のあるフォルダ）の中の画像を表示し、外のファイルは読まない | [imageIn](../../src/core/images.ts)<br>[readImage](../../src/vscode/extension.ts) | [ST-VSCODE-03](test-spec.ja.md#st-vscode-03)<br>[UT-IMAGE](test-spec.ja.md#ut-image) | ✅ |
| [REQ-PLACE-02](requirements-spec.ja.md#place) | <a id="spec-place-004"></a>**[SPEC-PLACE-004](specification.ja.md#spec-place-004)** 保存する場所を聞いて、HTML に書き出す | [saveHtml](../../src/vscode/extension.ts) | [ST-VSCODE-04](test-spec.ja.md#st-vscode-04) | ✅ |
| [REQ-PLACE-02](requirements-spec.ja.md#place) | <a id="spec-place-005"></a>**[SPEC-PLACE-005](specification.ja.md#spec-place-005)** 画面の言葉を、VS Code の表示言語に合わせる | [language](../../src/vscode/extension.ts) | [ST-VSCODE-01](test-spec.ja.md#st-vscode-01) | ✅ |
| [REQ-PLACE-02](requirements-spec.ja.md#place) | <a id="spec-place-006"></a>**[SPEC-PLACE-006](specification.ja.md#spec-place-006)** 発表の画面からは、外へ送れない。Web 上の画像だけは、元のサイトから読み込む | [pageHtml](../../src/vscode/extension.ts) | [ST-VSCODE-03](test-spec.ja.md#st-vscode-03) | ✅ |
| [REQ-PLACE-02](requirements-spec.ja.md#place) | <a id="spec-place-009"></a>**[SPEC-PLACE-009](specification.ja.md#spec-place-009)** P かボタンで、発表者ノートを別の窓に出す。その窓のキーとボタンでも発表を動かせ、発表を閉じるとノートも閉じる | [notesFor](../../src/vscode/extension.ts)<br>[](../../src/vscode/notes.ts)<br>[toggleNotes](../../src/vscode/view.ts) | [ST-VSCODE-07](test-spec.ja.md#st-vscode-07) | ✅ |
| [REQ-PLACE-02](requirements-spec.ja.md#place) | <a id="spec-place-020"></a>**[SPEC-PLACE-020](specification.ja.md#spec-place-020)** 引用・コード・キー（kbd）を、VS Code の配色テーマに関係なく、ブラウザと同じ色で出す | [pageHtml](../../src/vscode/extension.ts) | [ST-VSCODE-11](test-spec.ja.md#st-vscode-11) | ✅ |
| [REQ-PLACE-03](requirements-spec.ja.md#place) | <a id="spec-place-007"></a>**[SPEC-PLACE-007](specification.ja.md#spec-place-007)** エディタのカーソルがある所の場面を開く。発表がもう開いていれば、同じボタンやコマンドでそこへ移る | [findStop](../../src/core/place.ts)<br>[](../../src/vscode/extension.ts) | [ST-VSCODE-05](test-spec.ja.md#st-vscode-05)<br>[UT-LINE](test-spec.ja.md#ut-line)<br>[UT-STOP](test-spec.ja.md#ut-stop) | ✅ |
| [REQ-PLACE-03](requirements-spec.ja.md#place) | <a id="spec-place-008"></a>**[SPEC-PLACE-008](specification.ja.md#spec-place-008)** 発表の画面の E かボタンで、いまの場面を書いた行へ移る | [editAt](../../src/vscode/extension.ts)<br>[editScene](../../src/vscode/view.ts) | [ST-VSCODE-06](test-spec.ja.md#st-vscode-06)<br>[UT-LINE](test-spec.ja.md#ut-line) | ✅ |
| [REQ-PLACE-05](requirements-spec.ja.md#place) | <a id="spec-place-017"></a>**[SPEC-PLACE-017](specification.ja.md#spec-place-017)** 同期（H かボタン）を使っている間、いまのページを書いた行をエディタで目立たせ、見える所まで動かす。強調を使っていれば、いまの段落か項目の行だけにする。囲みを出していれば、囲んだブロックの行だけにする。全体の表示では、何も目立たせない | [linesFor](../../src/app/render.ts)<br>[linesOf](../../src/viewer/lines.ts)<br>[linesNow](../../src/viewer/player.ts)<br>[syncFor](../../src/vscode/extension.ts)<br>[toggleSync](../../src/vscode/view.ts) | [ST-VSCODE-09](test-spec.ja.md#st-vscode-09) | ✅ |
| [REQ-PLACE-05](requirements-spec.ja.md#place) | <a id="spec-place-018"></a>**[SPEC-PLACE-018](specification.ja.md#spec-place-018)** 図の強調を使っていれば、いまのブロックか矢印を書いた行を目立たせる。行を見分けられなければ、図の全体にする | [markParts](../../src/app/render.ts)<br>[findInDiagram](../../src/core/diagram-lines.ts)<br>[linesOf](../../src/viewer/lines.ts)<br>[linesNow](../../src/viewer/player.ts) | [ST-VSCODE-09](test-spec.ja.md#st-vscode-09)<br>[UT-DIAGLINE](test-spec.ja.md#ut-diagline) | ✅ |
| [REQ-PLACE-05](requirements-spec.ja.md#place) | <a id="spec-place-019"></a>**[SPEC-PLACE-019](specification.ja.md#spec-place-019)** エディタで書いている間は、エディタを動かさない。文書が見えていなければ、発表を隠さない所に出す | [syncFor](../../src/vscode/extension.ts) | [ST-VSCODE-10](test-spec.ja.md#st-vscode-10) | ✅ |

### PRIVACY — ファイルを外へ送らない

| 要求 | 仕様 | 実装 | テスト | 状態 |
|---|---|---|---|---|
| [REQ-PRIVACY-01](requirements-spec.ja.md#privacy) | <a id="spec-privacy-001"></a>**[SPEC-PRIVACY-001](specification.ja.md#spec-privacy-001)** 開いてから書き出すまで、外へ何も送らない | [contentSecurityPolicy](../../vite.config.ts) | [ST-PRIVACY-02](test-spec.ja.md#st-privacy-02) | ✅ |
| [REQ-PRIVACY-01](requirements-spec.ja.md#privacy) | <a id="spec-privacy-002"></a>**[SPEC-PRIVACY-002](specification.ja.md#spec-privacy-002)** 公開しているページでは、外への送信を CSP でも止める | [contentSecurityPolicy](../../vite.config.ts) | [ST-PRIVACY-02](test-spec.ja.md#st-privacy-02) | ✅ |
| [REQ-PRIVACY-01](requirements-spec.ja.md#privacy) | <a id="spec-privacy-003"></a>**[SPEC-PRIVACY-003](specification.ja.md#spec-privacy-003)** 最初の画面で、ファイルを外へ送らないことを示す | [japanesePage](../../src/app/messages.ts) | [ST-PRIVACY-01](test-spec.ja.md#st-privacy-01) | ✅ |

### LANG — 表示する言語

| 要求 | 仕様 | 実装 | テスト | 状態 |
|---|---|---|---|---|
| [REQ-LANG-01](requirements-spec.ja.md#lang) | <a id="spec-lang-001"></a>**[SPEC-LANG-001](specification.ja.md#spec-lang-001)** URL の指定（?lang=en と ?lang=ja）、前に選んだ言語、ブラウザの表示言語の順に見て決める。日本語のほかは英語にする | [pickLanguage](../../src/app/messages.ts) | [ST-LANG-01](test-spec.ja.md#st-lang-01)<br>[ST-LANG-02](test-spec.ja.md#st-lang-02)<br>[ST-LANG-05](test-spec.ja.md#st-lang-05)<br>[UT-LANG](test-spec.ja.md#ut-lang) | ✅ |
| [REQ-LANG-01](requirements-spec.ja.md#lang) | <a id="spec-lang-002"></a>**[SPEC-LANG-002](specification.ja.md#spec-lang-002)** 最初の画面のリンクで切り替え、選んだ言語を覚える。URL での指定は覚えない | [language](../../src/app/main.ts) | [ST-LANG-04](test-spec.ja.md#st-lang-04)<br>[ST-LANG-05](test-spec.ja.md#st-lang-05)<br>[ST-LANG-06](test-spec.ja.md#st-lang-06)<br>[ST-LANG-07](test-spec.ja.md#st-lang-07) | ✅ |
| [REQ-LANG-01](requirements-spec.ja.md#lang) | <a id="spec-lang-003"></a>**[SPEC-LANG-003](specification.ja.md#spec-lang-003)** ボタン・知らせ・見本を、すべて選んだ言語で出す。片方を書き忘れたら、検査を失敗させる | [english](../../src/app/messages.ts)<br>[japanesePage](../../src/app/messages.ts) | [ST-LANG-01](test-spec.ja.md#st-lang-01)<br>[ST-LANG-02](test-spec.ja.md#st-lang-02)<br>[UT-TEXT](test-spec.ja.md#ut-text) | ✅ |
| [REQ-LANG-01](requirements-spec.ja.md#lang) | <a id="spec-lang-006"></a>**[SPEC-LANG-006](specification.ja.md#spec-lang-006)** 発表と書き出したファイルに、文書の言語を付ける | [exportHtml](../../src/app/export.ts)<br>[parseDeck](../../src/core/parse.ts) | [ST-LANG-03](test-spec.ja.md#st-lang-03)<br>[UT-PARSE](test-spec.ja.md#ut-parse) | ✅ |
| [REQ-LANG-02](requirements-spec.ja.md#lang) | <a id="spec-lang-004"></a>**[SPEC-LANG-004](specification.ja.md#spec-lang-004)** 文書のどのページにも、もう一方の言語の同じページへのリンクがある。最初の画面からは、同じ言語の文書へ進める | [language](../../src/app/main.ts)<br>[layout](../../spec/tools/pages.ts) | [ST-DOCS-01](test-spec.ja.md#st-docs-01)<br>[UT-PAGELANG](test-spec.ja.md#ut-pagelang) | ✅ |
| [REQ-LANG-02](requirements-spec.ja.md#lang) | <a id="spec-lang-005"></a>**[SPEC-LANG-005](specification.ja.md#spec-lang-005)** 要求・仕様・テストの名前と、手で書く文書の、片方の言語が欠けていたら、つながりの検査を失敗させる | [findMissingWords](../../spec/tools/languages.ts)<br>[translateTests](../../spec/tools/languages.ts)<br>[findShapeDifference](../../spec/tools/languages.ts) | [UT-WORDS](test-spec.ja.md#ut-words) | ✅ |

### ARCH — 構造と開発

| 要求 | 仕様 | 実装 | テスト | 状態 |
|---|---|---|---|---|
| [REQ-ARCH-01](requirements-spec.ja.md#arch) | <a id="spec-arch-001"></a>**[SPEC-ARCH-001](specification.ja.md#spec-arch-001)** 層の依存は、設計書 4.2 の向きだけにする | — | [SA-LAYER](test-spec.ja.md#sa-layer) | ✅ |
| [REQ-ARCH-02](requirements-spec.ja.md#arch) | <a id="spec-arch-002"></a>**[SPEC-ARCH-002](specification.ja.md#spec-arch-002)** つながりの抜けと食い違いを見つけたら、失敗させる | [findProblems](../../spec/tools/trace.ts) | [SA-CONST](test-spec.ja.md#sa-const)<br>[UT-DOC](test-spec.ja.md#ut-doc)<br>[UT-TRACE](test-spec.ja.md#ut-trace) | ✅ |
| [REQ-ARCH-02](requirements-spec.ja.md#arch) | <a id="spec-arch-003"></a>**[SPEC-ARCH-003](specification.ja.md#spec-arch-003)** 文書とカバレッジを、1 つのサイトからたどれる | [renderPage](../../spec/tools/pages.ts) | [UT-PAGE](test-spec.ja.md#ut-page) | ✅ |
| [REQ-ARCH-02](requirements-spec.ja.md#arch) | <a id="spec-arch-004"></a>**[SPEC-ARCH-004](specification.ja.md#spec-arch-004)** マトリクスで、仕様ごとに実装しているファイルも分かる | [filesTable](../../spec/tools/documents.ts) | [UT-MATRIX](test-spec.ja.md#ut-matrix)<br>[UT-MATRIXPAGE](test-spec.ja.md#ut-matrixpage) | ✅ |
| [REQ-ARCH-02](requirements-spec.ja.md#arch) | <a id="spec-arch-005"></a>**[SPEC-ARCH-005](specification.ja.md#spec-arch-005)** リンクから、コードの行とテストの行へ移れ、テストの結果も分かる | [renderPage](../../spec/tools/pages.ts) | [UT-FACTS](test-spec.ja.md#ut-facts)<br>[UT-TESTLINK](test-spec.ja.md#ut-testlink) | ✅ |
| [REQ-ARCH-02](requirements-spec.ja.md#arch) | <a id="spec-arch-006"></a>**[SPEC-ARCH-006](specification.ja.md#spec-arch-006)** サイトを開くと、アプリが最初に出る。文書の概要からは、すべての文書とアプリへ進める | [overview](../../spec/tools/overview.ts) | [ST-DOCS-01](test-spec.ja.md#st-docs-01)<br>[UT-OVERVIEW](test-spec.ja.md#ut-overview) | ✅ |
| [REQ-ARCH-02](requirements-spec.ja.md#arch) | <a id="spec-arch-007"></a>**[SPEC-ARCH-007](specification.ja.md#spec-arch-007)** 拡張機能は、タグ・版の番号・英日の変更履歴がそろったときだけ公開する | [releaseNotes](../../spec/tools/release.ts) | [UT-RELEASE](test-spec.ja.md#ut-release) | ✅ |

## 3. 仕様 × ファイル（XDDP 形式）

●は、仕様を実装しているファイル。数字は、テストの段階ごとの ID の数。仕様を変えるときは行を横に見て影響するファイルを、ファイルを変えるときは列を縦に見て確かめ直す仕様を探す。

### OPEN — 文書を開く

<!-- matrix -->

| 仕様 | [pages.ts](../../spec/tools/pages.ts) | [export.ts](../../src/app/export.ts) | [files.ts](../../src/app/files.ts) | [main.ts](../../src/app/main.ts) | [notes.ts](../../src/app/notes.ts) | UT | ST | SA |
|---|---|---|---|---|---|---|---|---|
| [SPEC-OPEN-001](#spec-open-001) |  |  | ● | ● |  | 1 | 1 |  |
| [SPEC-OPEN-002](#spec-open-002) |  |  | ● |  |  |  | 1 |  |
| [SPEC-OPEN-003](#spec-open-003) |  |  | ● | ● |  | 1 | 1 |  |
| [SPEC-OPEN-004](#spec-open-004) |  |  |  | ● |  |  | 2 |  |
| [SPEC-OPEN-005](#spec-open-005) |  |  |  | ● |  |  | 1 |  |
| [SPEC-OPEN-007](#spec-open-007) |  |  |  | ● |  |  | 1 |  |
| [SPEC-OPEN-008](#spec-open-008) |  |  |  | ● |  |  | 2 |  |
| [SPEC-OPEN-009](#spec-open-009) |  |  |  | ● |  |  | 1 |  |
| [SPEC-OPEN-006](#spec-open-006) | ● | ● |  |  | ● | 1 | 2 |  |

### SCENE — 見出しから場面を作る

<!-- matrix -->

| 仕様 | [layout.ts](../../src/core/layout.ts) | [paginate.ts](../../src/core/paginate.ts) | [parse.ts](../../src/core/parse.ts) | [split.ts](../../src/viewer/split.ts) | UT | ST | SA |
|---|---|---|---|---|---|---|---|
| [SPEC-SCENE-001](#spec-scene-001) |  |  | ● |  | 1 |  |  |
| [SPEC-SCENE-002](#spec-scene-002) |  |  | ● |  | 1 |  |  |
| [SPEC-SCENE-003](#spec-scene-003) |  |  | ● |  | 1 |  |  |
| [SPEC-SCENE-004](#spec-scene-004) |  | ● |  | ● | 1 |  |  |
| [SPEC-SCENE-005](#spec-scene-005) |  |  | ● |  | 1 |  |  |
| [SPEC-SCENE-006](#spec-scene-006) |  |  | ● |  | 1 |  |  |
| [SPEC-SCENE-007](#spec-scene-007) | ● |  |  |  | 1 |  |  |
| [SPEC-SCENE-008](#spec-scene-008) | ● |  |  |  | 1 |  |  |
| [SPEC-SCENE-009](#spec-scene-009) | ● |  |  |  | 1 |  |  |
| [SPEC-SCENE-010](#spec-scene-010) | ● |  |  |  | 1 |  |  |
| [SPEC-SCENE-011](#spec-scene-011) |  |  |  | ● |  | 4 |  |
| [SPEC-SCENE-012](#spec-scene-012) |  |  |  | ● |  | 1 |  |
| [SPEC-SCENE-013](#spec-scene-013) |  |  |  | ● |  | 1 |  |
| [SPEC-SCENE-014](#spec-scene-014) |  |  |  | ● |  | 1 |  |

### CONTENT — 場面の中身

<!-- matrix -->

| 仕様 | [render.ts](../../src/app/render.ts) | [markdown.ts](../../src/core/markdown.ts) | [paths.ts](../../src/core/paths.ts) | [references.ts](../../src/core/references.ts) | [figure.ts](../../src/viewer/figure.ts) | [player.ts](../../src/viewer/player.ts) | [reference.ts](../../src/viewer/reference.ts) | UT | ST | SA |
|---|---|---|---|---|---|---|---|---|---|---|
| [SPEC-CONTENT-001](#spec-content-001) | ● |  |  |  |  |  |  |  | 1 |  |
| [SPEC-CONTENT-002](#spec-content-002) | ● |  | ● |  |  |  |  | 1 | 1 |  |
| [SPEC-CONTENT-003](#spec-content-003) | ● |  |  |  |  |  |  |  | 1 |  |
| [SPEC-CONTENT-004](#spec-content-004) | ● |  |  |  |  |  |  |  | 1 |  |
| [SPEC-CONTENT-005](#spec-content-005) | ● |  |  |  |  |  |  |  | 2 |  |
| [SPEC-CONTENT-006](#spec-content-006) | ● | ● |  |  |  |  |  | 1 | 1 |  |
| [SPEC-CONTENT-007](#spec-content-007) |  | ● |  |  |  |  |  | 1 | 1 |  |
| [SPEC-CONTENT-008](#spec-content-008) | ● |  |  |  |  |  |  |  | 1 |  |
| [SPEC-CONTENT-009](#spec-content-009) |  |  |  |  |  | ● |  |  | 1 |  |
| [SPEC-CONTENT-010](#spec-content-010) |  | ● |  | ● |  |  |  | 1 | 1 |  |
| [SPEC-CONTENT-011](#spec-content-011) |  | ● |  | ● |  |  |  | 1 | 1 |  |
| [SPEC-CONTENT-012](#spec-content-012) |  |  |  |  |  |  | ● |  | 4 |  |
| [SPEC-CONTENT-013](#spec-content-013) |  | ● |  | ● |  |  |  | 2 |  |  |
| [SPEC-CONTENT-014](#spec-content-014) |  |  |  |  | ● | ● |  | 1 | 4 |  |
| [SPEC-CONTENT-015](#spec-content-015) |  |  |  |  |  | ● |  |  | 1 |  |

### MOVE — 発表中の移動

<!-- matrix -->

| 仕様 | [toolbar.ts](../../src/app/toolbar.ts) | [camera.ts](../../src/core/camera.ts) | [player.ts](../../src/viewer/player.ts) | UT | ST | SA |
|---|---|---|---|---|---|---|
| [SPEC-MOVE-001](#spec-move-001) |  | ● | ● | 1 | 1 |  |
| [SPEC-MOVE-002](#spec-move-002) |  | ● | ● | 1 | 1 |  |
| [SPEC-MOVE-003](#spec-move-003) |  |  | ● |  | 1 |  |
| [SPEC-MOVE-004](#spec-move-004) |  |  | ● |  | 1 |  |
| [SPEC-MOVE-005](#spec-move-005) |  |  | ● |  | 1 |  |
| [SPEC-MOVE-006](#spec-move-006) |  |  | ● |  | 3 |  |
| [SPEC-MOVE-007](#spec-move-007) |  | ● | ● | 1 | 4 |  |
| [SPEC-MOVE-008](#spec-move-008) |  | ● | ● | 1 | 3 |  |
| [SPEC-MOVE-009](#spec-move-009) |  |  | ● |  | 3 |  |
| [SPEC-MOVE-010](#spec-move-010) |  | ● |  | 1 |  |  |
| [SPEC-MOVE-011](#spec-move-011) |  |  | ● |  | 1 |  |
| [SPEC-MOVE-012](#spec-move-012) |  |  | ● |  | 1 |  |
| [SPEC-MOVE-013](#spec-move-013) | ● |  |  |  | 1 |  |
| [SPEC-MOVE-014](#spec-move-014) | ● |  |  |  | 1 |  |
| [SPEC-MOVE-015](#spec-move-015) |  |  | ● |  | 5 |  |

### GAME — 選んで進む発表

<!-- matrix -->

| 仕様 | [src/app/author-map.ts](../../src/app/author-map.ts) | [flow-check.ts](../../src/app/flow-check.ts) | [render.ts](../../src/app/render.ts) | [src/core/author-map.ts](../../src/core/author-map.ts) | [check-flow.ts](../../src/core/check-flow.ts) | [flow-layout.ts](../../src/core/flow-layout.ts) | [flow-routes.ts](../../src/core/flow-routes.ts) | [flow.ts](../../src/core/flow.ts) | [src/core/game-review.ts](../../src/core/game-review.ts) | [game-state.ts](../../src/core/game-state.ts) | [game.ts](../../src/core/game.ts) | [parse.ts](../../src/core/parse.ts) | [src/viewer/game-review.ts](../../src/viewer/game-review.ts) | [game-values.ts](../../src/viewer/game-values.ts) | [journey.ts](../../src/viewer/journey.ts) | [player.ts](../../src/viewer/player.ts) | UT | ST | SA |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| [SPEC-GAME-001](#spec-game-001) |  |  |  |  |  |  |  |  |  |  | ● |  |  |  |  |  | 1 | 2 |  |
| [SPEC-GAME-002](#spec-game-002) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | ● |  | 2 |  |
| [SPEC-GAME-003](#spec-game-003) |  |  | ● |  |  |  |  |  |  |  | ● |  |  |  |  | ● | 1 | 3 |  |
| [SPEC-GAME-004](#spec-game-004) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | ● |  | 1 |  |
| [SPEC-GAME-005](#spec-game-005) |  |  |  |  |  |  |  |  |  |  |  |  |  |  | ● |  |  | 3 |  |
| [SPEC-GAME-008](#spec-game-008) |  |  | ● |  |  |  |  |  |  |  |  | ● |  |  |  |  | 1 | 1 |  |
| [SPEC-GAME-009](#spec-game-009) |  |  | ● |  |  |  |  |  |  |  |  |  |  |  |  |  |  | 1 |  |
| [SPEC-GAME-010](#spec-game-010) |  |  |  |  |  |  |  |  |  |  | ● |  |  |  |  |  | 1 | 1 |  |
| [SPEC-GAME-011](#spec-game-011) |  |  | ● |  |  |  |  |  |  |  | ● | ● |  |  |  |  | 1 | 1 |  |
| [SPEC-GAME-012](#spec-game-012) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | ● |  | 2 |  |
| [SPEC-GAME-013](#spec-game-013) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | ● |  | 1 |  |
| [SPEC-GAME-014](#spec-game-014) |  |  |  |  |  |  |  | ● |  |  | ● | ● |  |  |  |  |  | 2 |  |
| [SPEC-GAME-015](#spec-game-015) |  |  | ● |  |  |  |  |  |  |  | ● |  |  |  |  |  | 1 | 1 |  |
| [SPEC-GAME-016](#spec-game-016) |  |  | ● |  |  |  |  | ● |  |  | ● |  |  |  |  | ● |  | 3 |  |
| [SPEC-GAME-017](#spec-game-017) |  |  | ● |  |  |  |  | ● |  |  | ● | ● |  |  |  | ● |  | 4 |  |
| [SPEC-GAME-006](#spec-game-006) |  |  |  |  |  |  |  | ● |  |  |  |  |  |  |  |  | 1 | 1 |  |
| [SPEC-GAME-007](#spec-game-007) |  |  |  |  |  |  |  |  |  |  |  |  |  |  | ● |  |  | 2 |  |
| [SPEC-GAME-018](#spec-game-018) |  |  |  |  |  |  |  | ● |  |  |  |  |  |  | ● |  |  | 1 |  |
| [SPEC-GAME-025](#spec-game-025) |  |  |  |  |  | ● |  |  |  |  |  |  |  |  |  |  | 1 | 2 |  |
| [SPEC-GAME-026](#spec-game-026) |  |  |  |  |  |  | ● |  |  |  |  |  |  |  | ● |  | 1 |  |  |
| [SPEC-GAME-027](#spec-game-027) |  |  |  |  |  |  |  |  |  |  |  | ● |  |  |  |  | 1 | 3 |  |
| [SPEC-GAME-028](#spec-game-028) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | ● |  | 4 |  |
| [SPEC-GAME-019](#spec-game-019) |  |  |  |  | ● |  |  |  |  |  |  |  |  |  |  |  | 1 | 2 |  |
| [SPEC-GAME-020](#spec-game-020) |  |  |  |  | ● |  |  |  |  |  |  |  |  |  |  |  | 1 | 1 |  |
| [SPEC-GAME-021](#spec-game-021) |  | ● |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | 3 |  |
| [SPEC-GAME-022](#spec-game-022) | ● |  |  | ● | ● |  |  |  |  |  |  |  |  |  |  |  |  | 3 |  |
| [SPEC-GAME-023](#spec-game-023) | ● |  |  | ● | ● |  |  |  |  |  |  |  |  |  |  |  |  | 3 |  |
| [SPEC-GAME-024](#spec-game-024) | ● |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | 1 |  |
| [SPEC-GAME-029](#spec-game-029) |  |  |  |  |  |  |  |  |  | ● |  |  |  |  |  |  | 1 | 1 |  |
| [SPEC-GAME-030](#spec-game-030) |  |  | ● |  |  |  |  |  |  | ● |  |  |  |  |  |  | 1 | 1 |  |
| [SPEC-GAME-031](#spec-game-031) |  |  |  |  |  |  |  |  |  |  |  |  |  | ● |  | ● | 1 | 4 |  |
| [SPEC-GAME-032](#spec-game-032) |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | ● |  | 4 |  |
| [SPEC-GAME-033](#spec-game-033) |  |  | ● |  |  |  |  |  |  | ● |  | ● |  |  |  |  | 1 | 1 |  |
| [SPEC-GAME-034](#spec-game-034) |  |  | ● |  |  |  |  |  |  | ● |  |  |  |  |  | ● | 1 | 3 |  |
| [SPEC-GAME-035](#spec-game-035) | ● |  |  | ● |  |  |  | ● |  |  |  |  |  |  | ● |  | 1 | 1 |  |
| [SPEC-GAME-036](#spec-game-036) |  |  |  |  | ● |  |  |  |  |  |  |  |  |  |  |  | 1 | 1 |  |
| [SPEC-GAME-037](#spec-game-037) |  |  | ● |  |  |  |  |  |  | ● | ● |  |  |  |  |  | 1 | 1 |  |
| [SPEC-GAME-038](#spec-game-038) |  |  | ● |  |  |  |  |  |  | ● |  |  |  |  |  | ● | 1 | 3 |  |
| [SPEC-GAME-039](#spec-game-039) |  |  | ● |  |  |  |  |  |  |  |  |  |  |  |  | ● |  | 1 |  |
| [SPEC-GAME-040](#spec-game-040) | ● |  |  | ● | ● |  |  |  |  |  |  |  |  |  |  |  | 1 | 1 |  |
| [SPEC-GAME-041](#spec-game-041) |  |  |  |  |  |  |  |  | ● |  |  |  |  |  |  | ● | 1 | 2 |  |
| [SPEC-GAME-042](#spec-game-042) |  |  | ● |  |  |  |  |  | ● |  |  |  | ● |  |  | ● | 1 | 2 |  |
| [SPEC-GAME-043](#spec-game-043) |  |  |  |  |  |  |  |  | ● |  |  |  | ● |  |  | ● | 1 | 1 |  |
| [SPEC-GAME-044](#spec-game-044) |  |  |  |  |  |  |  |  |  |  |  |  | ● |  |  | ● |  | 2 |  |
| [SPEC-GAME-045](#spec-game-045) |  |  | ● |  |  |  |  |  |  |  | ● |  |  |  |  |  | 1 | 2 |  |
| [SPEC-GAME-046](#spec-game-046) |  |  | ● |  |  |  |  |  |  |  |  |  |  |  |  |  |  | 1 |  |
| [SPEC-GAME-047](#spec-game-047) |  |  | ● |  |  |  |  |  |  |  |  |  |  |  | ● |  |  | 3 |  |
| [SPEC-GAME-048](#spec-game-048) |  |  |  |  |  | ● |  |  |  |  |  |  |  |  |  |  | 1 | 1 |  |

### POINT — 指す・強調する

<!-- matrix -->

| 仕様 | [ask.ts](../../src/app/ask.ts) | [export.ts](../../src/app/export.ts) | [main.ts](../../src/app/main.ts) | [notes.ts](../../src/app/notes.ts) | [ink.ts](../../src/core/ink.ts) | [parse.ts](../../src/core/parse.ts) | [paths.ts](../../src/core/paths.ts) | [saved.ts](../../src/core/saved.ts) | [box.ts](../../src/viewer/box.ts) | [diagram.ts](../../src/viewer/diagram.ts) | [laser.ts](../../src/viewer/laser.ts) | [memo.ts](../../src/viewer/memo.ts) | [pen.ts](../../src/viewer/pen.ts) | [player.ts](../../src/viewer/player.ts) | [extension.ts](../../src/vscode/extension.ts) | [view.ts](../../src/vscode/view.ts) | UT | ST | SA |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| [SPEC-POINT-001](#spec-point-001) |  |  |  |  |  |  |  |  |  |  | ● |  |  |  |  |  |  | 2 |  |
| [SPEC-POINT-002](#spec-point-002) |  |  |  |  |  |  |  |  |  |  | ● |  |  |  |  |  |  | 1 |  |
| [SPEC-POINT-003](#spec-point-003) |  |  |  |  |  |  |  |  |  |  | ● |  |  |  |  |  |  | 1 |  |
| [SPEC-POINT-004](#spec-point-004) |  |  |  |  |  |  |  |  |  |  | ● |  |  |  |  |  |  | 2 |  |
| [SPEC-POINT-005](#spec-point-005) |  |  |  |  |  |  |  |  |  |  |  |  |  | ● |  |  |  | 3 |  |
| [SPEC-POINT-006](#spec-point-006) |  |  |  |  |  |  |  |  |  |  |  |  |  | ● |  |  |  | 1 |  |
| [SPEC-POINT-007](#spec-point-007) |  |  |  |  |  |  |  |  |  |  |  |  |  | ● |  |  |  | 2 |  |
| [SPEC-POINT-008](#spec-point-008) |  |  |  |  |  |  |  |  |  |  |  |  |  | ● |  |  |  | 2 |  |
| [SPEC-POINT-022](#spec-point-022) |  |  |  |  |  |  |  |  |  |  |  |  | ● | ● |  |  |  | 4 |  |
| [SPEC-POINT-023](#spec-point-023) |  |  |  |  | ● |  |  |  |  |  |  |  |  |  |  |  | 1 | 1 |  |
| [SPEC-POINT-024](#spec-point-024) |  |  |  |  |  |  |  |  |  |  |  |  | ● |  |  |  |  | 1 |  |
| [SPEC-POINT-025](#spec-point-025) |  |  |  |  | ● |  |  |  |  |  |  |  | ● |  |  |  | 1 | 1 |  |
| [SPEC-POINT-026](#spec-point-026) |  |  |  |  | ● |  |  |  |  |  |  |  | ● |  |  |  | 1 | 2 |  |
| [SPEC-POINT-027](#spec-point-027) |  |  |  |  |  |  |  |  |  |  |  |  | ● |  |  |  |  | 1 |  |
| [SPEC-POINT-009](#spec-point-009) |  |  |  |  |  | ● |  |  |  |  |  |  |  |  |  |  | 1 | 1 |  |
| [SPEC-POINT-010](#spec-point-010) |  |  |  | ● |  |  |  |  |  |  |  |  |  |  |  |  |  | 2 |  |
| [SPEC-POINT-011](#spec-point-011) |  |  |  | ● |  |  |  |  |  |  |  |  |  |  |  |  |  | 1 |  |
| [SPEC-POINT-012](#spec-point-012) |  | ● |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | 1 |  |
| [SPEC-POINT-013](#spec-point-013) |  |  |  | ● |  |  |  |  |  |  |  |  |  |  |  |  |  | 1 |  |
| [SPEC-POINT-014](#spec-point-014) |  |  |  |  |  |  |  |  |  |  |  |  |  | ● |  |  |  | 3 |  |
| [SPEC-POINT-015](#spec-point-015) |  |  |  |  |  |  |  |  |  | ● |  |  |  | ● |  |  |  | 2 |  |
| [SPEC-POINT-016](#spec-point-016) |  |  |  |  |  |  |  |  |  | ● |  |  |  |  |  |  |  | 2 |  |
| [SPEC-POINT-017](#spec-point-017) |  |  |  |  |  |  |  |  |  | ● |  |  |  | ● |  |  |  | 2 |  |
| [SPEC-POINT-018](#spec-point-018) |  |  |  |  |  |  |  |  |  | ● |  |  |  |  |  |  |  | 1 |  |
| [SPEC-POINT-019](#spec-point-019) |  |  |  |  |  |  |  |  |  | ● |  |  |  |  |  |  |  | 1 |  |
| [SPEC-POINT-020](#spec-point-020) |  |  |  |  |  |  |  |  |  | ● |  |  |  | ● |  |  |  | 1 |  |
| [SPEC-POINT-021](#spec-point-021) |  |  |  |  |  |  |  |  |  | ● |  |  |  |  |  |  |  | 1 |  |
| [SPEC-POINT-028](#spec-point-028) |  |  |  |  |  |  |  |  |  |  |  | ● | ● | ● |  |  |  | 3 |  |
| [SPEC-POINT-029](#spec-point-029) |  |  |  |  |  |  |  |  |  |  |  | ● | ● |  |  |  |  | 3 |  |
| [SPEC-POINT-030](#spec-point-030) |  |  |  |  |  |  | ● | ● |  |  |  |  | ● |  | ● | ● | 1 | 3 |  |
| [SPEC-POINT-031](#spec-point-031) |  |  | ● |  |  |  |  | ● |  |  |  |  |  |  | ● |  | 1 | 3 |  |
| [SPEC-POINT-032](#spec-point-032) |  |  |  |  |  |  |  |  |  |  |  |  |  |  | ● |  |  | 1 |  |
| [SPEC-POINT-033](#spec-point-033) | ● |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  |  | 1 |  |
| [SPEC-POINT-034](#spec-point-034) |  |  |  |  |  | ● |  |  |  |  |  |  |  |  |  |  | 1 | 2 |  |
| [SPEC-POINT-035](#spec-point-035) |  |  |  |  |  |  |  |  | ● |  |  |  |  | ● |  |  |  | 3 |  |
| [SPEC-POINT-036](#spec-point-036) |  |  |  |  |  |  |  |  | ● |  |  |  |  |  |  |  |  | 2 |  |
| [SPEC-POINT-037](#spec-point-037) |  |  |  |  |  |  |  |  |  |  |  |  |  | ● |  |  |  | 1 |  |
| [SPEC-POINT-038](#spec-point-038) |  |  |  |  |  |  |  |  |  |  |  |  |  | ● |  |  |  | 1 |  |

### EXPORT — 書き出し

<!-- matrix -->

| 仕様 | [export.ts](../../src/app/export.ts) | [exported.ts](../../src/viewer/exported.ts) | UT | ST | SA |
|---|---|---|---|---|---|
| [SPEC-EXPORT-001](#spec-export-001) | ● |  |  | 3 |  |
| [SPEC-EXPORT-002](#spec-export-002) | ● |  |  | 4 |  |
| [SPEC-EXPORT-003](#spec-export-003) | ● |  |  | 2 |  |
| [SPEC-EXPORT-004](#spec-export-004) |  | ● |  | 1 |  |
| [SPEC-EXPORT-005](#spec-export-005) | ● |  |  | 2 |  |

### PLACE — ほかの使い方

<!-- matrix -->

| 仕様 | [live.ts](../../src/app/live.ts) | [src/app/main.ts](../../src/app/main.ts) | [render.ts](../../src/app/render.ts) | [browser.ts](../../src/command/browser.ts) | [export.ts](../../src/command/export.ts) | [src/command/main.ts](../../src/command/main.ts) | [server.ts](../../src/command/server.ts) | [diagram-lines.ts](../../src/core/diagram-lines.ts) | [images.ts](../../src/core/images.ts) | [place.ts](../../src/core/place.ts) | [lines.ts](../../src/viewer/lines.ts) | [player.ts](../../src/viewer/player.ts) | [extension.ts](../../src/vscode/extension.ts) | [notes.ts](../../src/vscode/notes.ts) | [view.ts](../../src/vscode/view.ts) | UT | ST | SA |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| [SPEC-PLACE-010](#spec-place-010) |  |  |  |  |  | ● |  |  |  |  |  |  |  |  |  |  | 2 |  |
| [SPEC-PLACE-011](#spec-place-011) | ● | ● |  |  |  |  | ● |  |  |  |  |  |  |  |  |  | 2 |  |
| [SPEC-PLACE-012](#spec-place-012) |  |  |  |  |  |  | ● |  | ● |  |  |  |  |  |  |  | 2 |  |
| [SPEC-PLACE-013](#spec-place-013) |  |  |  |  |  |  | ● |  |  |  |  |  |  |  |  |  | 1 |  |
| [SPEC-PLACE-014](#spec-place-014) | ● | ● |  | ● | ● | ● |  |  |  |  |  |  |  |  |  |  | 2 |  |
| [SPEC-PLACE-015](#spec-place-015) |  | ● |  |  |  | ● |  |  |  |  |  |  |  |  |  |  | 1 |  |
| [SPEC-PLACE-016](#spec-place-016) |  | ● |  |  | ● | ● |  |  |  |  |  |  |  |  |  |  | 2 |  |
| [SPEC-PLACE-001](#spec-place-001) |  |  |  |  |  |  |  |  |  |  |  |  | ● |  |  |  | 1 |  |
| [SPEC-PLACE-002](#spec-place-002) |  |  |  |  |  |  |  |  |  | ● |  | ● | ● |  | ● | 1 | 1 |  |
| [SPEC-PLACE-003](#spec-place-003) |  |  |  |  |  |  |  |  | ● |  |  |  | ● |  |  | 1 | 1 |  |
| [SPEC-PLACE-004](#spec-place-004) |  |  |  |  |  |  |  |  |  |  |  |  | ● |  |  |  | 1 |  |
| [SPEC-PLACE-005](#spec-place-005) |  |  |  |  |  |  |  |  |  |  |  |  | ● |  |  |  | 1 |  |
| [SPEC-PLACE-006](#spec-place-006) |  |  |  |  |  |  |  |  |  |  |  |  | ● |  |  |  | 1 |  |
| [SPEC-PLACE-009](#spec-place-009) |  |  |  |  |  |  |  |  |  |  |  |  | ● | ● | ● |  | 1 |  |
| [SPEC-PLACE-020](#spec-place-020) |  |  |  |  |  |  |  |  |  |  |  |  | ● |  |  |  | 1 |  |
| [SPEC-PLACE-007](#spec-place-007) |  |  |  |  |  |  |  |  |  | ● |  |  | ● |  |  | 2 | 1 |  |
| [SPEC-PLACE-008](#spec-place-008) |  |  |  |  |  |  |  |  |  |  |  |  | ● |  | ● | 1 | 1 |  |
| [SPEC-PLACE-017](#spec-place-017) |  |  | ● |  |  |  |  |  |  |  | ● | ● | ● |  | ● |  | 1 |  |
| [SPEC-PLACE-018](#spec-place-018) |  |  | ● |  |  |  |  | ● |  |  | ● | ● |  |  |  | 1 | 1 |  |
| [SPEC-PLACE-019](#spec-place-019) |  |  |  |  |  |  |  |  |  |  |  |  | ● |  |  |  | 1 |  |

### PRIVACY — ファイルを外へ送らない

<!-- matrix -->

| 仕様 | [messages.ts](../../src/app/messages.ts) | [vite.config.ts](../../vite.config.ts) | UT | ST | SA |
|---|---|---|---|---|---|
| [SPEC-PRIVACY-001](#spec-privacy-001) |  | ● |  | 1 |  |
| [SPEC-PRIVACY-002](#spec-privacy-002) |  | ● |  | 1 |  |
| [SPEC-PRIVACY-003](#spec-privacy-003) | ● |  |  | 1 |  |

### LANG — 表示する言語

<!-- matrix -->

| 仕様 | [languages.ts](../../spec/tools/languages.ts) | [pages.ts](../../spec/tools/pages.ts) | [export.ts](../../src/app/export.ts) | [main.ts](../../src/app/main.ts) | [messages.ts](../../src/app/messages.ts) | [parse.ts](../../src/core/parse.ts) | UT | ST | SA |
|---|---|---|---|---|---|---|---|---|---|
| [SPEC-LANG-001](#spec-lang-001) |  |  |  |  | ● |  | 1 | 3 |  |
| [SPEC-LANG-002](#spec-lang-002) |  |  |  | ● |  |  |  | 4 |  |
| [SPEC-LANG-003](#spec-lang-003) |  |  |  |  | ● |  | 1 | 2 |  |
| [SPEC-LANG-006](#spec-lang-006) |  |  | ● |  |  | ● | 1 | 1 |  |
| [SPEC-LANG-004](#spec-lang-004) |  | ● |  | ● |  |  | 1 | 1 |  |
| [SPEC-LANG-005](#spec-lang-005) | ● |  |  |  |  |  | 1 |  |  |

### ARCH — 構造と開発

<!-- matrix -->

| 仕様 | [documents.ts](../../spec/tools/documents.ts) | [overview.ts](../../spec/tools/overview.ts) | [pages.ts](../../spec/tools/pages.ts) | [release.ts](../../spec/tools/release.ts) | [trace.ts](../../spec/tools/trace.ts) | UT | ST | SA |
|---|---|---|---|---|---|---|---|---|
| [SPEC-ARCH-001](#spec-arch-001) |  |  |  |  |  |  |  | 1 |
| [SPEC-ARCH-002](#spec-arch-002) |  |  |  |  | ● | 2 |  | 1 |
| [SPEC-ARCH-003](#spec-arch-003) |  |  | ● |  |  | 1 |  |  |
| [SPEC-ARCH-004](#spec-arch-004) | ● |  |  |  |  | 2 |  |  |
| [SPEC-ARCH-005](#spec-arch-005) |  |  | ● |  |  | 2 |  |  |
| [SPEC-ARCH-006](#spec-arch-006) |  | ● |  |  |  | 1 | 1 |  |
| [SPEC-ARCH-007](#spec-arch-007) |  |  |  | ● |  | 1 |  |  |

## 4. 実装 → 仕様

コードを変えるときに、どの仕様に影響するかを調べるための逆引き。

| ファイル | 仕様 |
|---|---|
| [spec/tools/documents.ts](../../spec/tools/documents.ts) | [SPEC-ARCH-004](#spec-arch-004) |
| [spec/tools/languages.ts](../../spec/tools/languages.ts) | [SPEC-LANG-005](#spec-lang-005) |
| [spec/tools/overview.ts](../../spec/tools/overview.ts) | [SPEC-ARCH-006](#spec-arch-006) |
| [spec/tools/pages.ts](../../spec/tools/pages.ts) | [SPEC-ARCH-003](#spec-arch-003)、[SPEC-ARCH-005](#spec-arch-005)、[SPEC-LANG-004](#spec-lang-004)、[SPEC-OPEN-006](#spec-open-006) |
| [spec/tools/release.ts](../../spec/tools/release.ts) | [SPEC-ARCH-007](#spec-arch-007) |
| [spec/tools/trace.ts](../../spec/tools/trace.ts) | [SPEC-ARCH-002](#spec-arch-002) |
| [src/app/ask.ts](../../src/app/ask.ts) | [SPEC-POINT-033](#spec-point-033) |
| [src/app/author-map.ts](../../src/app/author-map.ts) | [SPEC-GAME-022](#spec-game-022)、[SPEC-GAME-023](#spec-game-023)、[SPEC-GAME-024](#spec-game-024)、[SPEC-GAME-035](#spec-game-035)、[SPEC-GAME-040](#spec-game-040) |
| [src/app/export.ts](../../src/app/export.ts) | [SPEC-EXPORT-001](#spec-export-001)、[SPEC-EXPORT-002](#spec-export-002)、[SPEC-EXPORT-003](#spec-export-003)、[SPEC-EXPORT-005](#spec-export-005)、[SPEC-LANG-006](#spec-lang-006)、[SPEC-OPEN-006](#spec-open-006)、[SPEC-POINT-012](#spec-point-012) |
| [src/app/files.ts](../../src/app/files.ts) | [SPEC-OPEN-001](#spec-open-001)、[SPEC-OPEN-002](#spec-open-002)、[SPEC-OPEN-003](#spec-open-003) |
| [src/app/flow-check.ts](../../src/app/flow-check.ts) | [SPEC-GAME-021](#spec-game-021) |
| [src/app/live.ts](../../src/app/live.ts) | [SPEC-PLACE-011](#spec-place-011)、[SPEC-PLACE-014](#spec-place-014) |
| [src/app/main.ts](../../src/app/main.ts) | [SPEC-LANG-002](#spec-lang-002)、[SPEC-LANG-004](#spec-lang-004)、[SPEC-OPEN-001](#spec-open-001)、[SPEC-OPEN-003](#spec-open-003)、[SPEC-OPEN-004](#spec-open-004)、[SPEC-OPEN-005](#spec-open-005)、[SPEC-OPEN-007](#spec-open-007)、[SPEC-OPEN-008](#spec-open-008)、[SPEC-OPEN-009](#spec-open-009)、[SPEC-PLACE-011](#spec-place-011)、[SPEC-PLACE-014](#spec-place-014)、[SPEC-PLACE-015](#spec-place-015)、[SPEC-PLACE-016](#spec-place-016)、[SPEC-POINT-031](#spec-point-031) |
| [src/app/messages.ts](../../src/app/messages.ts) | [SPEC-LANG-001](#spec-lang-001)、[SPEC-LANG-003](#spec-lang-003)、[SPEC-PRIVACY-003](#spec-privacy-003) |
| [src/app/notes.ts](../../src/app/notes.ts) | [SPEC-OPEN-006](#spec-open-006)、[SPEC-POINT-010](#spec-point-010)、[SPEC-POINT-011](#spec-point-011)、[SPEC-POINT-013](#spec-point-013) |
| [src/app/render.ts](../../src/app/render.ts) | [SPEC-CONTENT-001](#spec-content-001)、[SPEC-CONTENT-002](#spec-content-002)、[SPEC-CONTENT-003](#spec-content-003)、[SPEC-CONTENT-004](#spec-content-004)、[SPEC-CONTENT-005](#spec-content-005)、[SPEC-CONTENT-006](#spec-content-006)、[SPEC-CONTENT-008](#spec-content-008)、[SPEC-GAME-003](#spec-game-003)、[SPEC-GAME-008](#spec-game-008)、[SPEC-GAME-009](#spec-game-009)、[SPEC-GAME-011](#spec-game-011)、[SPEC-GAME-015](#spec-game-015)、[SPEC-GAME-016](#spec-game-016)、[SPEC-GAME-017](#spec-game-017)、[SPEC-GAME-030](#spec-game-030)、[SPEC-GAME-033](#spec-game-033)、[SPEC-GAME-034](#spec-game-034)、[SPEC-GAME-037](#spec-game-037)、[SPEC-GAME-038](#spec-game-038)、[SPEC-GAME-039](#spec-game-039)、[SPEC-GAME-042](#spec-game-042)、[SPEC-GAME-045](#spec-game-045)、[SPEC-GAME-046](#spec-game-046)、[SPEC-GAME-047](#spec-game-047)、[SPEC-PLACE-017](#spec-place-017)、[SPEC-PLACE-018](#spec-place-018) |
| [src/app/toolbar.ts](../../src/app/toolbar.ts) | [SPEC-MOVE-013](#spec-move-013)、[SPEC-MOVE-014](#spec-move-014) |
| [src/command/browser.ts](../../src/command/browser.ts) | [SPEC-PLACE-014](#spec-place-014) |
| [src/command/export.ts](../../src/command/export.ts) | [SPEC-PLACE-014](#spec-place-014)、[SPEC-PLACE-016](#spec-place-016) |
| [src/command/main.ts](../../src/command/main.ts) | [SPEC-PLACE-010](#spec-place-010)、[SPEC-PLACE-014](#spec-place-014)、[SPEC-PLACE-015](#spec-place-015)、[SPEC-PLACE-016](#spec-place-016) |
| [src/command/server.ts](../../src/command/server.ts) | [SPEC-PLACE-011](#spec-place-011)、[SPEC-PLACE-012](#spec-place-012)、[SPEC-PLACE-013](#spec-place-013) |
| [src/core/author-map.ts](../../src/core/author-map.ts) | [SPEC-GAME-022](#spec-game-022)、[SPEC-GAME-023](#spec-game-023)、[SPEC-GAME-035](#spec-game-035)、[SPEC-GAME-040](#spec-game-040) |
| [src/core/camera.ts](../../src/core/camera.ts) | [SPEC-MOVE-001](#spec-move-001)、[SPEC-MOVE-002](#spec-move-002)、[SPEC-MOVE-007](#spec-move-007)、[SPEC-MOVE-008](#spec-move-008)、[SPEC-MOVE-010](#spec-move-010) |
| [src/core/check-flow.ts](../../src/core/check-flow.ts) | [SPEC-GAME-019](#spec-game-019)、[SPEC-GAME-020](#spec-game-020)、[SPEC-GAME-022](#spec-game-022)、[SPEC-GAME-023](#spec-game-023)、[SPEC-GAME-036](#spec-game-036)、[SPEC-GAME-040](#spec-game-040) |
| [src/core/diagram-lines.ts](../../src/core/diagram-lines.ts) | [SPEC-PLACE-018](#spec-place-018) |
| [src/core/flow-layout.ts](../../src/core/flow-layout.ts) | [SPEC-GAME-025](#spec-game-025)、[SPEC-GAME-048](#spec-game-048) |
| [src/core/flow-routes.ts](../../src/core/flow-routes.ts) | [SPEC-GAME-026](#spec-game-026) |
| [src/core/flow.ts](../../src/core/flow.ts) | [SPEC-GAME-006](#spec-game-006)、[SPEC-GAME-014](#spec-game-014)、[SPEC-GAME-016](#spec-game-016)、[SPEC-GAME-017](#spec-game-017)、[SPEC-GAME-018](#spec-game-018)、[SPEC-GAME-035](#spec-game-035) |
| [src/core/game-review.ts](../../src/core/game-review.ts) | [SPEC-GAME-041](#spec-game-041)、[SPEC-GAME-042](#spec-game-042)、[SPEC-GAME-043](#spec-game-043) |
| [src/core/game-state.ts](../../src/core/game-state.ts) | [SPEC-GAME-029](#spec-game-029)、[SPEC-GAME-030](#spec-game-030)、[SPEC-GAME-033](#spec-game-033)、[SPEC-GAME-034](#spec-game-034)、[SPEC-GAME-037](#spec-game-037)、[SPEC-GAME-038](#spec-game-038) |
| [src/core/game.ts](../../src/core/game.ts) | [SPEC-GAME-001](#spec-game-001)、[SPEC-GAME-003](#spec-game-003)、[SPEC-GAME-010](#spec-game-010)、[SPEC-GAME-011](#spec-game-011)、[SPEC-GAME-014](#spec-game-014)、[SPEC-GAME-015](#spec-game-015)、[SPEC-GAME-016](#spec-game-016)、[SPEC-GAME-017](#spec-game-017)、[SPEC-GAME-037](#spec-game-037)、[SPEC-GAME-045](#spec-game-045) |
| [src/core/images.ts](../../src/core/images.ts) | [SPEC-PLACE-003](#spec-place-003)、[SPEC-PLACE-012](#spec-place-012) |
| [src/core/ink.ts](../../src/core/ink.ts) | [SPEC-POINT-023](#spec-point-023)、[SPEC-POINT-025](#spec-point-025)、[SPEC-POINT-026](#spec-point-026) |
| [src/core/layout.ts](../../src/core/layout.ts) | [SPEC-SCENE-007](#spec-scene-007)、[SPEC-SCENE-008](#spec-scene-008)、[SPEC-SCENE-009](#spec-scene-009)、[SPEC-SCENE-010](#spec-scene-010) |
| [src/core/markdown.ts](../../src/core/markdown.ts) | [SPEC-CONTENT-006](#spec-content-006)、[SPEC-CONTENT-007](#spec-content-007)、[SPEC-CONTENT-010](#spec-content-010)、[SPEC-CONTENT-011](#spec-content-011)、[SPEC-CONTENT-013](#spec-content-013) |
| [src/core/paginate.ts](../../src/core/paginate.ts) | [SPEC-SCENE-004](#spec-scene-004) |
| [src/core/parse.ts](../../src/core/parse.ts) | [SPEC-GAME-008](#spec-game-008)、[SPEC-GAME-011](#spec-game-011)、[SPEC-GAME-014](#spec-game-014)、[SPEC-GAME-017](#spec-game-017)、[SPEC-GAME-027](#spec-game-027)、[SPEC-GAME-033](#spec-game-033)、[SPEC-LANG-006](#spec-lang-006)、[SPEC-POINT-009](#spec-point-009)、[SPEC-POINT-034](#spec-point-034)、[SPEC-SCENE-001](#spec-scene-001)、[SPEC-SCENE-002](#spec-scene-002)、[SPEC-SCENE-003](#spec-scene-003)、[SPEC-SCENE-005](#spec-scene-005)、[SPEC-SCENE-006](#spec-scene-006) |
| [src/core/paths.ts](../../src/core/paths.ts) | [SPEC-CONTENT-002](#spec-content-002)、[SPEC-POINT-030](#spec-point-030) |
| [src/core/place.ts](../../src/core/place.ts) | [SPEC-PLACE-002](#spec-place-002)、[SPEC-PLACE-007](#spec-place-007) |
| [src/core/references.ts](../../src/core/references.ts) | [SPEC-CONTENT-010](#spec-content-010)、[SPEC-CONTENT-011](#spec-content-011)、[SPEC-CONTENT-013](#spec-content-013) |
| [src/core/saved.ts](../../src/core/saved.ts) | [SPEC-POINT-030](#spec-point-030)、[SPEC-POINT-031](#spec-point-031) |
| [src/viewer/box.ts](../../src/viewer/box.ts) | [SPEC-POINT-035](#spec-point-035)、[SPEC-POINT-036](#spec-point-036) |
| [src/viewer/diagram.ts](../../src/viewer/diagram.ts) | [SPEC-POINT-015](#spec-point-015)、[SPEC-POINT-016](#spec-point-016)、[SPEC-POINT-017](#spec-point-017)、[SPEC-POINT-018](#spec-point-018)、[SPEC-POINT-019](#spec-point-019)、[SPEC-POINT-020](#spec-point-020)、[SPEC-POINT-021](#spec-point-021) |
| [src/viewer/exported.ts](../../src/viewer/exported.ts) | [SPEC-EXPORT-004](#spec-export-004) |
| [src/viewer/figure.ts](../../src/viewer/figure.ts) | [SPEC-CONTENT-014](#spec-content-014) |
| [src/viewer/game-review.ts](../../src/viewer/game-review.ts) | [SPEC-GAME-042](#spec-game-042)、[SPEC-GAME-043](#spec-game-043)、[SPEC-GAME-044](#spec-game-044) |
| [src/viewer/game-values.ts](../../src/viewer/game-values.ts) | [SPEC-GAME-031](#spec-game-031) |
| [src/viewer/journey.ts](../../src/viewer/journey.ts) | [SPEC-GAME-005](#spec-game-005)、[SPEC-GAME-007](#spec-game-007)、[SPEC-GAME-018](#spec-game-018)、[SPEC-GAME-026](#spec-game-026)、[SPEC-GAME-035](#spec-game-035)、[SPEC-GAME-047](#spec-game-047) |
| [src/viewer/laser.ts](../../src/viewer/laser.ts) | [SPEC-POINT-001](#spec-point-001)、[SPEC-POINT-002](#spec-point-002)、[SPEC-POINT-003](#spec-point-003)、[SPEC-POINT-004](#spec-point-004) |
| [src/viewer/lines.ts](../../src/viewer/lines.ts) | [SPEC-PLACE-017](#spec-place-017)、[SPEC-PLACE-018](#spec-place-018) |
| [src/viewer/memo.ts](../../src/viewer/memo.ts) | [SPEC-POINT-028](#spec-point-028)、[SPEC-POINT-029](#spec-point-029) |
| [src/viewer/pen.ts](../../src/viewer/pen.ts) | [SPEC-POINT-022](#spec-point-022)、[SPEC-POINT-024](#spec-point-024)、[SPEC-POINT-025](#spec-point-025)、[SPEC-POINT-026](#spec-point-026)、[SPEC-POINT-027](#spec-point-027)、[SPEC-POINT-028](#spec-point-028)、[SPEC-POINT-029](#spec-point-029)、[SPEC-POINT-030](#spec-point-030) |
| [src/viewer/player.ts](../../src/viewer/player.ts) | [SPEC-CONTENT-009](#spec-content-009)、[SPEC-CONTENT-014](#spec-content-014)、[SPEC-CONTENT-015](#spec-content-015)、[SPEC-GAME-002](#spec-game-002)、[SPEC-GAME-003](#spec-game-003)、[SPEC-GAME-004](#spec-game-004)、[SPEC-GAME-012](#spec-game-012)、[SPEC-GAME-013](#spec-game-013)、[SPEC-GAME-016](#spec-game-016)、[SPEC-GAME-017](#spec-game-017)、[SPEC-GAME-028](#spec-game-028)、[SPEC-GAME-031](#spec-game-031)、[SPEC-GAME-032](#spec-game-032)、[SPEC-GAME-034](#spec-game-034)、[SPEC-GAME-038](#spec-game-038)、[SPEC-GAME-039](#spec-game-039)、[SPEC-GAME-041](#spec-game-041)、[SPEC-GAME-042](#spec-game-042)、[SPEC-GAME-043](#spec-game-043)、[SPEC-GAME-044](#spec-game-044)、[SPEC-MOVE-001](#spec-move-001)、[SPEC-MOVE-002](#spec-move-002)、[SPEC-MOVE-003](#spec-move-003)、[SPEC-MOVE-004](#spec-move-004)、[SPEC-MOVE-005](#spec-move-005)、[SPEC-MOVE-006](#spec-move-006)、[SPEC-MOVE-007](#spec-move-007)、[SPEC-MOVE-008](#spec-move-008)、[SPEC-MOVE-009](#spec-move-009)、[SPEC-MOVE-011](#spec-move-011)、[SPEC-MOVE-012](#spec-move-012)、[SPEC-MOVE-015](#spec-move-015)、[SPEC-PLACE-002](#spec-place-002)、[SPEC-PLACE-017](#spec-place-017)、[SPEC-PLACE-018](#spec-place-018)、[SPEC-POINT-005](#spec-point-005)、[SPEC-POINT-006](#spec-point-006)、[SPEC-POINT-007](#spec-point-007)、[SPEC-POINT-008](#spec-point-008)、[SPEC-POINT-014](#spec-point-014)、[SPEC-POINT-015](#spec-point-015)、[SPEC-POINT-017](#spec-point-017)、[SPEC-POINT-020](#spec-point-020)、[SPEC-POINT-022](#spec-point-022)、[SPEC-POINT-028](#spec-point-028)、[SPEC-POINT-035](#spec-point-035)、[SPEC-POINT-037](#spec-point-037)、[SPEC-POINT-038](#spec-point-038) |
| [src/viewer/reference.ts](../../src/viewer/reference.ts) | [SPEC-CONTENT-012](#spec-content-012) |
| [src/viewer/split.ts](../../src/viewer/split.ts) | [SPEC-SCENE-004](#spec-scene-004)、[SPEC-SCENE-011](#spec-scene-011)、[SPEC-SCENE-012](#spec-scene-012)、[SPEC-SCENE-013](#spec-scene-013)、[SPEC-SCENE-014](#spec-scene-014) |
| [src/vscode/extension.ts](../../src/vscode/extension.ts) | [SPEC-PLACE-001](#spec-place-001)、[SPEC-PLACE-002](#spec-place-002)、[SPEC-PLACE-003](#spec-place-003)、[SPEC-PLACE-004](#spec-place-004)、[SPEC-PLACE-005](#spec-place-005)、[SPEC-PLACE-006](#spec-place-006)、[SPEC-PLACE-007](#spec-place-007)、[SPEC-PLACE-008](#spec-place-008)、[SPEC-PLACE-009](#spec-place-009)、[SPEC-PLACE-017](#spec-place-017)、[SPEC-PLACE-019](#spec-place-019)、[SPEC-PLACE-020](#spec-place-020)、[SPEC-POINT-030](#spec-point-030)、[SPEC-POINT-031](#spec-point-031)、[SPEC-POINT-032](#spec-point-032) |
| [src/vscode/notes.ts](../../src/vscode/notes.ts) | [SPEC-PLACE-009](#spec-place-009) |
| [src/vscode/view.ts](../../src/vscode/view.ts) | [SPEC-PLACE-002](#spec-place-002)、[SPEC-PLACE-008](#spec-place-008)、[SPEC-PLACE-009](#spec-place-009)、[SPEC-PLACE-017](#spec-place-017)、[SPEC-POINT-030](#spec-point-030) |
| [vite.config.ts](../../vite.config.ts) | [SPEC-PRIVACY-001](#spec-privacy-001)、[SPEC-PRIVACY-002](#spec-privacy-002) |
