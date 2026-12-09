# 予備の写し（警告モードの間だけ。正本ではない）

正本は非公開の `the-rev-ops/docs/llmo/facts.md`。正本を読めないときだけ、チェックがここを読む（手順書9.8）。ここは更新しない。停止モードに切り替えるときに値を消す。

作成: 2026-11-29。コラム・GBP投稿・固定ページ下書きに書く店の事実は、このファイルから引く。
根拠: `SPEC_LLMO_automation_addendum_20261129.md` B-4。

## 使い方
- 原稿には値を手で書かず、`{{fact:ID}}` と書く。例: `初回体験は{{fact:trial.price}}です。`
- `node editorial/column-llmo/cli.mjs check <原稿ファイル> --out <出力先>` が値を差し込み、検査する。
- `状態` が `確認済み` の行だけ差し込める。`未確認` の行は記事に書かない（推測で埋めない）。
- `照合` は出典ファイルに実在する文字列。`node editorial/column-llmo/cli.mjs verify-facts` で、サイトとのずれを検出する。`-` は機械照合しない行。
- 設備の仕様・導入理由は、これまでどおり手順書 3.6 に従い `17_FACT_REGISTRY` の確認済みのものも使える。食い違いがあれば書かずに店長へ確認する。

## 事実一覧
| ID | 差し込む値 | 状態 | 出典 | 照合 |
|---|---|---|---|---|
| name.formal | THE REV. CONDITIONING LAB. | 確認済み | index.html | THE REV. CONDITIONING LAB. |
| name.short | THE REV. | 確認済み | index.html | THE REV. |
| name.variant_policy | （表記ゆれの統一方針） | 未確認 | - | - |
| company.name | ファルクサービス株式会社 | 確認済み | legal.html | ファルクサービス株式会社 |
| company.phone | 0742-94-7121 | 確認済み | legal.html | 0742-94-7121 |
| address.postal | 〒630-8001 | 確認済み | access.html | 〒630-8001 |
| address.store | 奈良県奈良市法華寺町126-1 FKビル1F | 確認済み | access.html | 奈良県奈良市法華寺町126-1 FKビル 1F |
| access.station | 近鉄「新大宮」駅から徒歩約7分 | 確認済み | index.html | 近鉄「新大宮」駅から徒歩約7分 |
| access.parking | 専用駐車場あり | 確認済み | access.html | 専用駐車場あり |
| access.parking_entry | 国道24号線側からは直接入れないため、川沿いの道路側からお入りください | 確認済み | access.html | 川沿い道路側からお入りください |
| access.bike | 自転車・バイク置き場あり | 確認済み | access.html | 自転車・バイク置き場あり |
| access.parking_count | （駐車できる台数） | 未確認 | - | - |
| hours.weekday | 火・水・木 9:00–13:00／15:00–19:00 | 確認済み | access.html | 火・水・木 9:00〜13:00 / 15:00〜19:00 |
| hours.weekend | 土・日 9:00–13:00／14:00–18:00 | 確認済み | access.html | 土・日 9:00〜13:00 / 14:00〜18:00 |
| hours.closed | 月曜日・金曜日 | 確認済み | access.html | 月曜日・金曜日 |
| hours.holidays | （祝日の扱い） | 未確認 | - | - |
| open.trainer_start | 2026年7月 | 確認済み | trainer.html | 奈良市・新大宮で代表トレーナーとして活動開始 |
| open.date | （店の開業日） | 未確認 | - | - |
| booking.policy | 完全予約制 | 確認済み | access.html | 完全予約制 |
| booking.method | 外部予約サイトでメニューと日時を選びます | 確認済み | index.html | 予約は外部サイトでメニューと日時を選びます |
| booking.url | https://cl.gyms.jp/t/CC2237480443/ | 確認済み | index.html | https://cl.gyms.jp/t/CC2237480443/ |
| booking.line | https://lin.ee/UXE0bLd | 確認済み | index.html | https://lin.ee/UXE0bLd |
| booking.deadline_new | （予約の受付締切） | 未確認 | - | - |
| cancel.channel | 店頭または公式LINE | 確認済み | terms.html | 店頭または公式LINE |
| cancel.deadline | 予約日前日の23:59まで | 確認済み | terms.html | 予約日前日の23:59までに |
| cancel.late | 期限を過ぎた変更・キャンセルは当日キャンセルとなり、1回分の消化になります | 確認済み | terms.html | 当日キャンセルは、当該予約分を1回消化とします |
| cancel.trial_fee | 体験予約のキャンセル料はかかりません | 確認済み | terms.html | 体験予約のキャンセルについて、キャンセル料は発生しません |
| trial.limit | 初回体験は1人1回限り | 確認済み | terms.html | 初回体験は、1人1回限りとします |
| trial.price | 3,300円（税込） | 確認済み | price.html | ¥3,300 |
| trial.training_minutes | 60分 | 確認済み | price.html | パーソナルトレーニング：60分 |
| trial.boxing_minutes | 50分 | 確認済み | price.html | パーソナルボクシング：50分 |
| trial.recovery_minutes | 45分 | 確認済み | price.html | リカバリー（酸素ルーム＋DENBA）：45分 |
| trial.slot_minutes | 60分 | 確認済み | price.html | 予約枠はいずれも60分です |
| trial.payment | 現金・クレジットカード・PayPay | 確認済み | index.html | 現金・クレジットカード・PayPay |
| trial.arrival | 予約時間の約5分前 | 確認済み | index.html | 予約時間の約5分前に |
| payment.methods | 現金、クレジットカード、口座振替、PayPayなど | 確認済み | legal.html | 現金、クレジットカード、口座振替、PayPay |
| service.training | パーソナルトレーニング | 確認済み | price.html | パーソナルトレーニング |
| service.boxing | パーソナルボクシング | 確認済み | price.html | パーソナルボクシング |
| service.conditioning | コンディショニング（酸素ルーム＋DENBA Health） | 確認済み | price.html | コンディショニング |
| service.menu | メニュー作成・定期見直し | 確認済み | price.html | メニュー作成・定期見直し |
| service.meal | 食事アドバイス | 確認済み | price.html | 食事アドバイス |
| join.fee | 22,000円（税込） | 確認済み | price.html | ¥22,000 |
| join.condition | 入会金は月額パーソナルトレーニングをご契約の方のみ | 確認済み | price.html | 入会金は、月額パーソナルトレーニングをご契約の方のみ対象 |
| training.session_minutes | 60分 | 確認済み | index.html | 月額制・1回60分 |
| training.monthly2 | 月2回 17,600円（税込） | 確認済み | price.html | ¥17,600 |
| training.monthly4 | 月4回 30,800円（税込） | 確認済み | price.html | ¥30,800 |
| meal.monthly | 月4,400円（税込・月額プラン契約者限定） | 確認済み | price.html | ¥4,400 |
| boxing.ticket5 | 5回券 29,700円（税込） | 確認済み | price.html | ¥29,700 |
| boxing.ticket10 | 10回券 55,000円（税込） | 確認済み | price.html | ¥55,000 |
| boxing.expiry | 5回券は購入日から6ヶ月、10回券は1年 | 確認済み | price.html | 5回券は購入日から6ヶ月、10回券は購入日から1年です |
| boxing.start | ミットを打つところから始められます | 確認済み | index.html | ミットを打つところから始められます |
| boxing.rental | グローブ・バンテージ無料貸出 | 確認済み | index.html | グローブ・バンテージ無料貸出 |
| boxing.session_minutes | （2回目以降の1回の指導時間） | 未確認 | - | - |
| recovery.price30 | 30分 3,300円（税込） | 確認済み | index.html | 30分 ¥3,300 |
| recovery.price60 | 60分 5,500円（税込） | 確認済み | index.html | 60分(推奨) ¥5,500 |
| recovery.price90 | 90分 7,700円（税込） | 確認済み | index.html | 90分 ¥7,700 |
| recovery.expiry | 5回券は購入日から3ヶ月、10回券は6ヶ月 | 確認済み | price.html | 5回券は購入日から3ヶ月、10回券は購入日から6ヶ月です |
| oxygen.name | 酸素ルーム「OXYROOM」 | 確認済み | index.html | 酸素ルーム「OXYROOM」 |
| oxygen.maker | 神戸メディケアのOXYROOM（オキシルーム） | 確認済み | content/blog/post-workout-recovery-methods-evidence.md | 神戸メディケアのOXYROOM（オキシルーム） |
| oxygen.pressure | 最大約1.35気圧 | 確認済み | solution.html | 最大約 1.35 気圧 |
| denba.name | DENBA Health | 確認済み | index.html | DENBA Health |
| recovery.not_medical | 医療行為ではありません | 確認済み | index.html | 医療行為ではありません |
| recovery.pacemaker | 心臓ペースメーカーなど植込み型の医用電気機器をお使いの方は、DENBA Healthを利用できません | 確認済み | index.html | 心臓ペースメーカーなど植込み型の医用電気機器をお使いの方は、DENBA Healthを利用できません |
| menu.first_price | 18,000円（税込） | 確認済み | index.html | 初回90分 ¥18,000（税込） |
| menu.first_minutes | 90分 | 確認済み | price.html | メニュー作成 初回（90分） |
| menu.followup_price | 2回目以降60分 16,500円（税込） | 確認済み | price.html | ¥16,500 |
| menu.review_yearly | 定期見直し 年4回コース 60,500円（税込） | 確認済み | price.html | ¥60,500 |
| trainer.name | 服部 真騎士 | 確認済み | trainer.html | 服部 真騎士 |
| trainer.sessions | （要確認） | 未確認 | - | - |
| trainer.boxing_record | （要確認） | 未確認 | - | - |
| site.url | https://therev-lab.com/ | 確認済み | - | - |
| site.instagram | https://www.instagram.com/the.rev.nara/ | 確認済み | index.html | https://www.instagram.com/the.rev.nara/ |
| gbp.listing | （GBPの店名表記・カテゴリ・サービス・営業時間・説明文） | 未確認 | - | - |
| instagram.profile | （Instagramプロフィールの表記） | 未確認 | - | - |
| ekiten.listing | （エキテンの掲載有無と内容） | 未確認 | - | - |

## 要確認（店長が決めるまで記事に書かない）
1. **料金ページの直し残し。** メニュー作成の初回料金は 18,000円（税込）が正（2026-11-29 店長回答）。`price.html` は 19,800円のままなので、直すまで本番の表示と食い違う。
2. ボクシングの2回目以降の指導時間。サイトで確認できたのは初回50分だけ。SPEC は「指導50分」を確定済みとしている。
3. 店の開業日。サイトで確認できたのは、代表トレーナーが2026年7月に活動を始めたことまで。
4. 店名の表記ゆれ（`THE REV.` と `THE REV. CONDITIONING LAB.`）の使い分け。
5. GBP・Instagram・エキテンの掲載内容（今回は実物を見ていない）。

特定商取引法の表記の所在地は同じビルの2F（運営会社）で、店舗は1F。記事には店舗の住所を使う。電話は予備の連絡手段なので、コラムには書かない。

## 変更時のチェックリスト
値を変えるときは、上から順に確認する。
- [ ] サイト: `index.html`（本文とFAQ）/ `price.html` / `access.html` / `solution.html` / `trainer.html` / `terms.html` / `legal.html`
- [ ] この `facts.md`（値・照合・出典）
- [ ] 公開済みコラム `content/blog/` を旧い値で検索し、直す記事は公開手順（手順書5章）で再公開
- [ ] Googleビジネスプロフィール
- [ ] Instagram のプロフィール
- [ ] エキテン（掲載している場合）
- [ ] 予約サイト（Gym's）・公式LINEの案内文
- [ ] `17_FACT_REGISTRY`（設備・運営の事実を変えた場合）
- [ ] `verify-facts` が合格
- [ ] `COLUMN_CHANGE_LOG.md` に日付つきで記録

## 店長談（予備の写し。正本のthe-rev-opsにも同じ記録が必要）
- 店長談 2026-12-06: 店長は、DENBA Healthの導入前に自宅で使ってみて、目覚めの良さを感じた（個人の感想）。
- 店長談 2026-12-08: 熱や風邪の後に来た方には、どのくらいひどかったか、どれくらい寝込んだか、食事がとれたかを聞く。ひどかった場合は体力と筋力の低下を考え、重量や強度をかなり落とし、軽い運動だけで終わることもある。
- 店長談 2026-12-09: 前の日にお酒を飲んだからといって、トレーニングがだめなわけではない。ほぼ二日酔いなら強度をかなり落とすか見送る（体調優先）。水分はいつもより多め。楽しみつつ、翌日に持ち越さない飲み方がよい。
