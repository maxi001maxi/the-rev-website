---
name: the-rev-column
description: THE REV. のコラム（ブログ記事）を作るとき。お題決めから公開直前の下書き投入、GBP・ストーリー素材まで。「記事作って」「コラム作って」で使う。
---

# THE REV. コラム制作

正本は `docs/operations/COLUMN_PDCA_PROTOCOL_V1.md` と `AGENTS.md`。ここは順番と止まる場所だけを持つ。食い違えば正本が優先。
公開とGBP投稿は店長が行う。

## 0. 始める前
- お題は SEO / GEO（検索データ、直近記事との偏り）で決める。書き方は読む人の気持ちで決める。
- 本文を書く前に、次の2行だけを店長に見せて返事をもらう。
  - 読んだ人が持ち帰れること: 読むと何ができる・分かるようになるか1つ（店に来なくてもできることが望ましい）
  - 話したくなる一言: 読んだ人が誰かに話したくなる内容
- 書けないお題は、検索数があっても切り口を変える。
- 店長しか知らない事実が要るときは、1〜2問で聞く。返事の言い回しはなるべくそのまま使う。

## 1. 本文
確認用の順番（毎回この形になぞらない。見出しと構成は記事ごとに崩す）:
自分のことだと思う場面 → 思い込みと少し違う事実 → 理由 → 今日できること → 店の話は最後に少し。

AIっぽさの確認:
- 段落の長さがそろいすぎていないか。毎段落をきれいにまとめていないか
- 「〜ではなく、〜」や3つ並べる形が繰り返されていないか
- どの店でも言えることになっていないか
- 注意書きで言い切れていないところはないか
- 「一枚」のような、読者に通じない言い換えがないか

読者役の確認は2人まで。店長の直しは `story-shots/<slug>/OWNER_FIXES.md` に1行ずつ残す。

## 2. チェック（下書き投入の前に必ず）
```
node editorial/column-llmo/cli.mjs check
node scripts/column-draft-gate.mjs editorial/prepublication/<日付-slug>/checked/ARTICLE.json
```
NGのまま管理画面に入れない。本文を直したら文章チェックの記録（body_sha256）も取り直し、もう一度走らせる。

## 3. 画像
1. ジョブ作成: `node scripts/prepare-image-job-local.mjs <article.json>`
2. ラフ画（API料金なし）: `node scripts/column-image-rough.mjs <job.json> "1行目/2行目" "別案/2行目"`
   - 見出しは「何の話か」が分かる言葉にする。1行8文字前後
   - ラフを店長に見せ、見出しが決まってから生成する
3. ジョブの `image_headline_short` を決定案にして、PRで main へ。画像ワークフローが生成・QC・配置する
4. 不合格なら理由（`editorial/image-qa/`、`image-operator-state/`）を読んでから直す。同じ内容で回し直さない。やり直すときは asset_version を上げる
5. 実在の人物（選手のポスターを含む）は使わない

## 4. main への反映
ブランチを push → アプリ内ブラウザで PR を作成しマージ（GitHubのログインは店長が行う）。main へ直接 push しない。
チェックが失敗していたら、原因を確かめて店長に伝えてからマージする。

## 5. 下書き投入
`admin_article_drafts`。`source_path` / `source_sha` / `publish_*` は空。投入直後に `NOT_PUBLISHED` を確認する。
画像の本番ファイルのハッシュが、QA記録の `scene_grounding.asset_hashes` と一致することを確認する。

## 6. 店長へ渡すもの（言われなくても出す）
- GBP投稿文（コードブロック、末尾 `[BLOG_URL]`）とGBP画像（4:3）
- GBP画像に「何の話か」と料金を足すかは、2026-12時点で検討中。店長が決めるまで画像の型は変えない
- ストーリー画像（9:16、文字入り）とテロップ案
- 最後に3行: できたこと／できていないこと／店長の作業

## 7. 公開後
- 本番URLの表示確認、GBP文のURL差し替え
- `publish_status` が `PUBLISHED` になったか確認する。`PUBLISH_COMMITTED` のままなら原因を調べる。推測で書き換えない
- `22_GBP_POST` と `43_BLOG_IMPROVEMENT_LOG` に記録する
