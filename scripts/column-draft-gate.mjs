// 下書きを管理画面へ入れる前の公開前チェック。使い方: node scripts/column-draft-gate.mjs <ARTICLE.json>
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { validateDraftForPublish } from '../lib/blogMarkdown.mjs';
import { columnReadabilityErrors } from '../lib/columnReadability.mjs';

const articlePath = process.argv[2];
if (!articlePath) { console.error('usage: node scripts/column-draft-gate.mjs <ARTICLE.json>'); process.exit(2); }
const article = JSON.parse(fs.readFileSync(articlePath, 'utf8'));
const bodyFile = path.join(path.dirname(articlePath), 'article-body.md');
const body = String(article.body_markdown || (fs.existsSync(bodyFile) ? fs.readFileSync(bodyFile, 'utf8') : '')).trim();

// 画像はまだ無い段階でも本文を確かめられるよう、仮の画像パスを入れる。
const draft = { thumbnail: '/pending.jpg', og_image: '/pending.jpg', ...article, body_markdown: body };
const errors = validateDraftForPublish(draft);
if (body.includes('{{fact:')) errors.push('本文に {{fact:…}} が残っています。checked/ の本文を使ってください。');
errors.push(...columnReadabilityErrors({ title: article.title, description: article.description, body }));
const proof = article.editorial_text_qc;
const sha = crypto.createHash('sha256').update(body).digest('hex');
if (!proof) errors.push('文章チェックの記録（editorial_text_qc）がありません。');
else if (proof.body_sha256 !== sha) errors.push(`文章チェック後に本文が変わっています（現在の本文: ${sha}）。`);

if (errors.length) { console.log('NG'); for (const e of errors) console.log('- ' + e); process.exit(1); }
console.log('OK: 公開前チェックに通りました。');
