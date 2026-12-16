// 管理画面の「画像Review Gate」と同じ判定を、PRを作る前に手元で全項目まとめて確かめる。
// あわせて、管理画面へ入れる下書きのSQL（story-shots/<slug>/draft-insert.sql）を作る。
// 使い方: node scripts/column-preflight.mjs <slug> [--user-id <uuid>]
// 画像の生成後（READY_CANDIDATE）に実行する。API料金・外部通信はない。
import fs from 'node:fs';
import path from 'node:path';
import { hybridQaReady, HYBRID_IMAGE_FORMAT } from '../lib/editorialHybridImageFormat.mjs';
import { evaluateEditorialImageReview } from '../lib/editorialImageReviewGate.mjs';
import { columnReadabilityErrors } from '../lib/columnReadability.mjs';

const slug = process.argv[2];
if (!slug) { console.error('usage: node scripts/column-preflight.mjs <slug>'); process.exit(2); }
const userIdArg = process.argv.indexOf('--user-id');
const userId = userIdArg >= 0 ? process.argv[userIdArg + 1] : '55fa425e-05f7-4db4-a918-d6a580ca92e9';

const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const state = readJson(`editorial/image-operator-state/${slug}.json`);
if (state.status !== 'READY_CANDIDATE' && state.status !== 'READY') {
  console.error(`画像がまだ完成していません（状態: ${state.status}）。`); process.exit(1);
}
const job = readJson(state.job_path);
const qa = readJson(state.qa_report_path);

// 記事の本文チェック済みJSONを探す
const dirs = fs.readdirSync('editorial/prepublication').filter((d) => d.endsWith(slug.replace(/^\d+-/, '')) || fs.existsSync(`editorial/prepublication/${d}/checked/ARTICLE.json`) && readJson(`editorial/prepublication/${d}/checked/ARTICLE.json`).slug === slug);
const articleDir = dirs.find((d) => fs.existsSync(`editorial/prepublication/${d}/checked/ARTICLE.json`));
if (!articleDir) { console.error('checked/ARTICLE.json が見つかりません。'); process.exit(1); }
const article = readJson(`editorial/prepublication/${articleDir}/checked/ARTICLE.json`);
qa.editorial_text_qc = article.editorial_text_qc;

const pub = (p) => '/' + String(p).replace(/^\//, '');
const draft = {
  slug, title: article.title,
  thumbnail: pub(state.thumbnail), og_image: pub(state.og_image), gbp_image: pub(state.gbp_image),
  image_render_version: 'rev-column-reference-v2.3-hybrid',
  image_strategy: job.image_strategy || 'reference-v2-gpt-image-hybrid-drive-source',
  image_style_template: job.image_style_template || 'rev-column-reference-v2',
  image_headline_short: article.image_headline_short || job.image_headline_short,
  image_asset_version: state.asset_version, gbp_image_asset_version: state.asset_version,
  image_qa_report_path: state.qa_report_path, image_job_path: state.job_path,
  image_generation_model: qa.generation_model || 'gpt-image-hybrid', image_qa_model: qa.qa_model || 'gpt-5.6',
  image_source_path: job.image_source_path || qa.content_reference || '',
  image_qa: qa,
};

const problems = [];
const review = evaluateEditorialImageReview({ draft, qa });
if (!review.ok) for (const e of review.errors) problems.push(e);
if (!hybridQaReady(draft, qa)) {
  const min = HYBRID_IMAGE_FORMAT?.qc || {};
  for (const [k, v] of Object.entries(min)) if (typeof v === 'number' && typeof qa[k] === 'number' && qa[k] < v) problems.push(`${k} が ${qa[k]}（最低 ${v}）`);
  problems.push('hybridQaReady が false（上の項目、または必須フラグを確認）');
}
// 実ファイルの存在と指紋
for (const [name, p] of [['thumbnail', state.thumbnail], ['og', state.og_image], ['gbp', state.gbp_image]]) {
  if (!fs.existsSync(p)) problems.push(`${name} の画像ファイルがありません: ${p}`);
}

if (problems.length) {
  console.log('NG: 公開前の画像確認に通りません。');
  for (const p of [...new Set(problems)]) console.log(` - ${p}`);
  console.log('→ 原因を直してからPRにする。点数が基準に届かない場合は、店長に採用の判断をもらう（AIが点数を上げない）。');
  process.exit(1);
}
console.log('OK: 管理画面の画像Review Gateと同じ判定に通りました。');

// 研究の紹介文になっている本文は、下書き投入SQLを作らない。
const unreadable = columnReadabilityErrors({ title: article.title, description: article.description, body: article.body_markdown });
if (unreadable.length) { console.log('NG: 本文の書き方（COLUMN_WRITING_GUIDE_V1）に通りません。'); for (const e of unreadable) console.log(` - ${e}`); process.exit(1); }

// 記事JSONに無い管理用の値は、文章チェックの記録と公開日から決める
const contentId = article.editorial_content_id || article.editorial_text_qc?.content_id;
const day = new Date(`${article.published}T00:00:00Z`);
day.setUTCDate(day.getUTCDate() - ((day.getUTCDay() + 6) % 7));
const weekStart = article.editorial_week_start || day.toISOString().slice(0, 10);
if (!contentId) { console.error('content_id がありません（editorial_text_qc を確認）。'); process.exit(1); }

// 下書き投入用SQL（採点記録の本体は、管理画面のプレビューがリポジトリから読み込む）
const dq = (v) => '$q$' + String(v) + '$q$';
const v = state.asset_version;
const stubQa = JSON.stringify({ pass: true, asset_version: v, editorial_text_qc: article.editorial_text_qc });
const sql = `insert into admin_article_drafts (user_id,title,slug,description,published,updated,category,category_label,author,author_role,thumbnail,og_image,status,featured,cta_type,keywords,noindex,body_markdown,editorial_source,editorial_content_id,editorial_week_start,image_status,image_render_version,image_strategy,image_source_path,image_asset_ready,image_style_template,image_headline_short,image_category_label,image_series_label,image_asset_version,image_job_path,image_qa_report_path,image_generation_model,image_qa_model,image_brand_qa_score,gbp_image,gbp_image_status,gbp_image_asset_version,publish_status,image_qa) values (${dq(userId)},${dq(article.title)},${dq(article.slug)},${dq(article.description)},${dq(article.published)},${dq(article.updated)},${dq(article.category)},${dq(article.category_label)},${dq(article.author)},${dq(article.author_role)},${dq(draft.thumbnail)},${dq(draft.og_image)},'draft',false,${dq(article.cta_type)},array[${article.keywords.map(dq).join(',')}],false,${dq(article.body_markdown)},'the-rev-editorial-ai',${dq(contentId)},${dq(weekStart)},'READY',${dq(draft.image_render_version)},${dq(draft.image_strategy)},${dq(draft.image_source_path)},true,${dq(draft.image_style_template)},${dq(draft.image_headline_short)},${dq(article.category_label)},'COLUMN',${dq(v)},${dq(state.job_path)},${dq(state.qa_report_path)},${dq(draft.image_generation_model)},${dq(draft.image_qa_model)},8,${dq(draft.gbp_image)},'READY',${dq(v)},'NOT_PUBLISHED',${dq(stubQa)}::jsonb) returning id,slug,publish_status,encode(sha256(convert_to(btrim(body_markdown),'UTF8')),'hex') body_sha`;
const outDir = path.join('story-shots', slug);
fs.mkdirSync(outDir, { recursive: true });
if (sql.includes('$q$undefined$q$')) { console.error('SQLに未設定の値があります。'); process.exit(1); }
fs.writeFileSync(path.join(outDir, 'draft-insert.sql'), sql);
console.log(`下書き投入SQL: ${path.join(outDir, 'draft-insert.sql')}（${sql.length}文字）`);
console.log(`投入後に確認: body_sha = ${article.editorial_text_qc.body_sha256}`);
