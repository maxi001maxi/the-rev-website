// 使い方: node column-auto-merge-check.mjs <base> <head>（main 側の検査コードを、ブランチの原稿にかける）
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { planColumnAutoMerge } from '../lib/columnAutoMerge.mjs';

const [base, head] = process.argv.slice(2);
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' });
const changes = git('diff', '--name-status', '--no-renames', `${base}...${head}`).split('\n').filter(Boolean)
  .map((line) => { const [status, path] = line.split('\t'); return { status, path }; });

const fail = (errors) => { console.log('NG: 自動では入れません。'); for (const e of errors) console.log(`- ${e}`); process.exit(1); };
const { errors, dir, job } = planColumnAutoMerge(changes);
if (errors.length) fail(errors);

const read = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const ROOT = 'editorial/prepublication';
const folder = dir ? `${ROOT}/${dir}` : fs.readdirSync(ROOT).map((d) => `${ROOT}/${d}`)
  .find((d) => fs.existsSync(`${d}/checked/ARTICLE.json`) && read(`${d}/checked/ARTICLE.json`).slug === job.slug);
if (!folder) fail([`原稿フォルダが見つかりません: ${job.slug}`]);
const article = read(`${folder}/checked/ARTICLE.json`);
if (read(`${folder}/checked/LLMO_CHECK.json`).pass !== true) fail(['事実チェック（LLMO_CHECK.json）が不合格です。']);
if (job && (job.slug !== article.slug || read(job.path).slug !== article.slug)) fail(['画像ジョブと原稿の slug が違います。']);

// 本文の公開前チェック（形式・書き方・文章チェックの記録）
execFileSync(process.execPath, ['scripts/column-draft-gate.mjs', `${folder}/checked/ARTICLE.json`], { stdio: 'inherit' });

if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `job_path=${job?.path || ''}\n`);
console.log('OK: 自動で main に入れられます。');
