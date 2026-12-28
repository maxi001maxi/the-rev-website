# AGENTS.md — THE REV. website

## Company OS Knowledge Contract

全社知識の参照順は `maxi001maxi/the-rev-ops/docs/company-os/KNOWLEDGE_ARCHITECTURE_V1.md` を優先する。
Chat historyは正本にしない。Current Truth / Active Decision Memory / domain canon / Operating Knowledge / Research Indexの順序を守る。
Editorial / Websiteの実行ロジックやPublish Gateは、このリポジトリのcanonical code/runbookを実行正本として維持する。

## コラム生成・PDCA（新しいセッションは最初に読む）

コラム制作のルールは `docs/operations/COLUMN_RULEBOOK.md` の1冊だけ（2026-12-16 統合）。作業の前に、`docs/operations/COLUMN_FEEDBACK_LOG.md`（店長の指摘）→ RULEBOOK → `the-rev-ops/docs/llmo/facts.md`（店の事実）の順に読む。旧 `COLUMN_PDCA_PROTOCOL_V1.md` などは経緯の記録で、食い違えば RULEBOOK が勝つ。下の Daily Editorial の節とコラムのテーマ選び・実行時刻が食い違う点は `COLUMN_RULEBOOK_CONFLICTS.md` を参照。
記事別の実績と改善記録はマスターシートの `42_BLOG_PERFORMANCE` / `43_BLOG_IMPROVEMENT_LOG`。

## Vercel Release / Deployment Budget

Vercel releaseの実行正本は `docs/operations/VERCEL_RELEASE_POLICY_V1.md`。
Hobby quotaをGit commit単位で消費しないため、`vercel.json` の `git.deploymentEnabled=false` を維持し、Git push / PR / mergeをDeploymentと同一視しない。

- 中間commitはGitHub CI / local testまで。Vercel Previewを自動生成しない
- 1つの通常タスクは原則 **Preview 1回 + Production 1回**
- Previewは全ローカル/CI gate通過後のAcceptance Candidateに対してのみ明示作成
- Preview失敗がコード起因なら修正をまとめてから再Preview。観測や設定確認のためだけに再deployしない
- docs/test-only変更はruntime acceptanceが不要ならVercelへdeployしない
- ProductionはPreview PASS + merge後、**exact current main SHA**を明示deployする
- `main` commit != Production deployed。Deployment ID / SHA / READY / live acceptanceを証拠にする
- rolling 24hのVercel deployment数を確認し、40以上で警戒、60以上で非緊急deployを停止する
- `git.deploymentEnabled=false` を解除する変更はOwner承認なしに行わない

## Daily Editorial（日次記事）を扱うAIへの必須ルール

日次記事の新規作成可否とPublish後のQueue同期は、プロンプト判断ではなくコードが正本です。

フロー（v0.7.0有効時）: 毎日一定時刻 → **翌日分の理由付き3候補** → オーナーがLINE/GPTで選択 → 必要な一次情報Interview → 記事 → QC → GBP → 画像 → Review Ready → 人間Publish → 公開後状態も自動同期

- 候補確認正本: `lib/editorialTopicApproval.mjs` / `lib/editorialTopicApi.mjs` / `editorial/gas/DailyEditorialTopicApproval_v0.7.0.gs`
- `daily_editorial_topic_approval_required=TRUE` の間は、旧Creator・接続済み予備タスクも未選択記事を作らない。承認は `editorial_topic_proposals` に保存し、選択時点と制作再開時点で全履歴を照合する
- `TOPIC_SELECTION_WAITING` / `INTERVIEW_WAITING` は意図した人間待ち。エラー・無通知停止・自動選択へ置き換えない。毎日の対象日が変わっても承認済み候補を再開する
- 「返答しました」だけでは、選択した記事やInterview内容の証拠にならない。明確な候補ID・番号または回答本文を確認する
- LINEはraw bodyの署名と登録済みオーナーを検証する。通知SENTはAPI受理を意味し、既読・端末到達を推測しない

- 判定エンジン: `lib/dailyEditorialStateMachine.mjs`（`planDailyEditorial`）
- 判定API: `POST /api/integrations/editorial-status` `{ "action": "daily_plan", "rows": [...] }`
- GAS Gate正本: `editorial/gas/DailyEditorialGate_v0.6.9.gs`（04時台Gate / 08時台Watchdog）
- Daily Creator正本: `editorial/gas/DailyEditorialCreator_v0.6.9.gs`（05〜11時台 毎時）/ 選定エンジン `lib/dailyEditorialCreator.mjs` / 一次情報の登録 `lib/dailyEditorialKnowledge.mjs` / 運用 `editorial/DAILY_CREATOR_RUNBOOK.md`
- 契約と再発防止テスト: `editorial/daily-editorial-state-contract.json` / `npm run test:daily-editorial-state-machine`

### 絶対に守ること

- **`run_date`（Editorialが動いた日）と `target_date`（記事の対象日・公開予定日）は別物**。Editorialは店舗定休日も含め毎日動き、`target_date = run_date + daily_editorial_lead_days`（既定1 = 翌日分を前日に準備）。重複判定は `target_date`
- 対象日に記事を作るかは `daily_editorial_cadence`（`BUSINESS_DAYS` 既定 / `DAILY`）で決まる。店舗営業日とEditorial稼働日を同一視しない
- `REVIEW_READY` などのACTIVE状態は **上限5件のカウント対象であり、排他ロックではない**。active < 5 で対象日が営業日なら、Review待ち記事があっても対象日の記事を1本作る
- 「既存記事のReview待ち」と「今日の新規作成」は並行作業。片方を理由にもう片方を止めない
- Queueを `PUBLISHED` にしてよいのは、Supabase `publish_status=PUBLISHED` + `publish_verified_at` + `published_url` がある時だけ（= exact commitのDeploy to Xserver成功 + 本番URL確認済み）。`PUBLISH_COMMITTED` やGitHub commitだけでは推測で昇格しない
- active件数を数える前に、公開済みの取りこぼし（stale `REVIEW_READY`）を上記証拠で自己修復する
- 通知（LINE等）の失敗は記録するが、記事生成の停止条件にしない。未確認の通知をSENT扱いしない
- 対象日（営業日）の行が作られなかった場合は `ERROR_BLOCKED` として通知する（無通知停止禁止）
- 認証付きBridgeを呼べない接続済み予備タスクは `scripts/daily-editorial-connector-plan.mjs` で同じcommitの正本モジュールを実行できる（Runbook §5）。独自ロジックへの置換は禁止。対象日の新規作成が不要でも既存の未完了行を確認する。
- **新規記事を作り始める判断はGateと保存済みオーナー選択の両方**。外部のChatGPT Scheduled Task等が独自に作る/止める判断をしてはならない。`REVIEW_READY` やactive件数を理由にした独自停止は禁止。残す場合は `DAILY_CREATOR_RUNBOOK.md` §5 の機械的フォールバックのみ
- 「CREATE_NEWを記録した」「Watchdogが失敗を通知した」は成功ではない。成功は対象日のQueue行を読み戻して確認できた時だけ
- 一次情報が未登録のレーンを「既存知識で十分」と推測しない（`dailyEditorialKnowledge.mjs` の登録が必要。無ければInterview）
- 最終PublishとGBP投稿は人間承認で停止する。自動公開のSafety Gateは `lib/editorialAutoPublishGate.mjs`（Vercel env `AUTO_PUBLISH_ENABLED=true` と 08_SETTINGS `auto_publish=TRUE` の両方 + executor登録）。現在はexecutor未実装で、両方ONでも公開しない
- Blogの公開履歴を `01_POST_HISTORY` に書かない（Instagramの企画・類似判定・実績同期が `post_id` で参照するため）。Blogの履歴はQueue / Bridge

## Googleビジネス投稿の文体（自動・ChatGPT Work共通）

- 正本は `editorial/gas/GoogleBusinessVoice_v081.gs` の `v081GbpVoiceInstructions_()` と `editorial/GBP_VOICE_URL_UPDATE_20261029.md`。GASを通さずこの場で書く場合・復旧・表記修正でも、作成前に読み、保存後の実原稿へ適用する。
- 通常は意味のある絵文字を1〜2か所、内容に合う位置へ自然に添える。毎段落・連打・同じ絵文字と位置の固定化を避ける。医療・安全上の注意や効果保証を装飾しない。数合わせでなく相性を優先する。
- GBPのQCは本文・画像のQCと分けて実施する。親記事との事実一致、自然な話し言葉、絵文字の意味と配置、改行、末尾URL1回、直近原稿との構造の重なりを確認し、結果をGBPのnotesへ記録する。通常題材が無絵文字なら見落としとして直す。意図的に省く場合は理由を記録する。
- 未公開は `[BLOG_URL]`、公開後は検証済み正式URLへ同期する。保存した `22_GBP_POST` と実際の「Googleビジネス投稿」表示を読み戻す。本文の機械的なREADY判定や画像PASSだけでGBP文体まで合格としない。
- この確認は有料AI APIを要しない。Google投稿・既存公開投稿の編集を実行した証拠にはしない。

## Editorial Image Improvement v1（開発中、OFFが正式）

画質向上の開発工程・A/B評価・公開までの境界は `editorial/IMAGE_QUALITY_IMPROVEMENT_V1.md` を参照する。
`EDITORIAL_IMAGE_VARIATION_V1_MODE` 未設定/OFFでは従来の画像Job/シーン/アセットを完全維持。SHADOWは診断メタデータだけを加え、別案を採用しない。オーナー承認なしにシーン選定・画像生成エンジン・Visual QC・Publish Gateを差し替えない。

## Blog / Column画像を扱うAIへの必須ルール

記事サムネイル、OGP、Editorial AI画像、Hybrid画像、Reference V2.xに関する作業を始める前に、必ず次の順で読んでください。

1. `editorial/EDITORIAL_IMAGE_RUNBOOK.md`
2. `editorial/editorial-image-system.json`
3. `editorial/REFERENCE_V23_HYBRID_FORMAT.md`
4. `lib/editorialHybridImageFormat.mjs`

画像システムのCurrent Truthは上記です。過去チャットや推測を正本にしないでください。

### 絶対に守ること

- 現行画像engineは `rev-column-reference-v2.3-hybrid`、安全Policyは **`editorial-thumbnail-v2.4`**、デザイン正本は **`editorial-thumbnail-v2.6-human-first` / `human-first-v1`**
- 通常の新規記事は **Automated Hybrid Image Operator (`github-actions-auto-operator-v1`)** がReview Readyまで進める
- 検証済み自動source正本は `editorial/automated-image-sources.json`。registry外の画像を無人生成で使わない
- `IMAGE_PREPARING` を単にAI Operator待ちとして放置しない。Job未作成ならBridge/statusが自動修復し、`.github/workflows/auto-editorial-hybrid-images.yml` が生成を担当する
- Thumbnailは **1200×675 / 16:9**
- OGPは **1200×630**
- Content Referenceは指定Driveルートの範囲だけを使う
- THE REV.ではない架空のジムへ置き換えない
- 未知のトレーナー、スタッフ、コーチを生成しない
- **実在トレーナー写真もBlog / Columnサムネイルには使わない**
- **顧客役は必須かつ1人だけ。男性・女性は直近履歴を見ながら偏らせない**
- トレーナー / スタッフ / コーチ風人物は実在・生成を問わず禁止
- **施設だけの完成サムネイルは禁止**
- **全身のトレーニング動作は人物切り抜きの後貼り合成を禁止。scene-aware生成/編集を使う**
- 人物の縮尺・遠近・床接地・接触影・光・器具接触が背景と自然に一致しない画像はREJECT
- 受付・通路など実際の利用として不自然な場所でトレーニングさせない
- 高難度動作はFLUX Kontext/Pro等のscene-aware photoreal editorまたは同等品質を優先し、使えない場合は静的シーンへ簡略化するかPREPARINGで止める
- 人間Reviewで違和感が出た場合は `manual_visual_rejection=true` として自動QAの高得点より優先してREJECT
- 直近4記事と同一画像・同一背景provenanceを再利用しない
- Thumbnail Copyの完全一致は全履歴で禁止し、近似は直近25投稿を比較する。安全な候補がない場合は自動生成を止める
- 新規Editorial画像はHybrid生成が必須。source-lockは障害切り分け用fallbackとしてのみ残し、新規記事のPublish完成条件にはしない
- 生成シーンには日本語文字を生成させず、`rev-column-v24-fixed-overlay-v1` を `npm run image:render-hybrid-overlay -- <job.json>` で後段適用する。新規/再生成は `layout_variant=human-first-v1` を標準とし、`impact-v1` / `legacy-v24` は既存資産互換で保持する
- Human First V1では人物が視覚的注意の約60〜70%を担う主役。顔・表情・記事固有の行動を小さいカードでも読ませ、THE REV.背景はロゴ/受付/設備などで場所が分かる程度に残しつつ自然にぼかしてサブへ下げる。見出しは2カラム表示でも即読できる大きさを維持する
- V2.3 Hybrid完成前にV2.2 source-lockを診断用fallbackとして作ることはできるが、V2.4の新規Editorial記事はHybrid完成までPublish不可
- 一度READYになったHybrid画像を本文再同期だけでsource-lockへ巻き戻さない
- 最終Publishは必ず人間承認で停止する

### 変更後に必ず実行する検証

```bash
npm ci
npm run test:editorial-images
npm run test:phase-9
npm run test:daily-editorial-contract
npm run test:daily-editorial-state-machine
npm run test:daily-creator
npm run build:blog
```

### 新規Hybrid Job

通常の日次記事ではEditorial BridgeがJobを自動作成します。手動でJobをゼロから作らないでください。
自動Operatorの例外復旧や検証用途では、
`editorial/hybrid-image-request.template.json` を入力用に複製し、次で正規Jobへ変換します。

```bash
npm run image:compile-job -- path/to/request.json
```

詳細、失敗時の復旧、GitHub/Xserver/Reviewまでの流れは `editorial/EDITORIAL_IMAGE_RUNBOOK.md` を正本とします。

## Golden Typography V1（文字組みのみ）

- 文字契約: `lib/editorialThumbnailTypography.mjs`。承認済み見本: `editorial/typography-golden-reference/lock.json`。写真生成ルール・scene・cropは変更しない。
- wide / OGPは `golden-wide-v1`、GBPは独立した `golden-gbp-v1`。中心語を強調し、前後行・カテゴリは補助にする。
- 2026-10-03のユーザー指摘を反映した `centered-organic-v1`: GBPの文字は実測高さから左中央へ配置し、wideは専用中央配置。英字ラベルを省き、文字周辺の曲線fadeを使う。左上の白い枠へ戻さない。
- `composition_balanced` / `fade_integrated` を独立したVisual QC項目として必ず確認する。文字の可読性PASSだけでは構図の完成扱いにしない。人間による却下はPASSより優先。
- 任意の `typography_emphasis_text` は既存コピー内の中心語のみを指定する。比率ごとの `typography_override.<variant>.emphasis_text` も利用可。コピーは書き換えない。
- 新レンダーは原寸と実JPEGからの320px/400px previewを作り、機械QCとVisual Art Direction QCの両方が必須。旧承認済み画像は日時だけで失効させない。
- 追加検証: `npm run test:thumbnail-typography` / `npm run test:thumbnail-typography-browser`（Playwright 1.55.0 / Chromium / Noto CJK必須）。
