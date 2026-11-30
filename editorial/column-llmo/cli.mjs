// 使い方（リポジトリ直下で実行）。事実の正本は非公開の the-rev-ops/docs/llmo/facts.md。
// 場所は --facts か環境変数 THEREV_FACTS。省略時は隣のフォルダ ../the-rev-ops を読む。読めなければ止まる。
//   node editorial/column-llmo/cli.mjs memo-init <原稿.json> [GBP.json] --out <根拠メモ.json>
//   node editorial/column-llmo/cli.mjs check <原稿.json> [GBP.json] --memo <根拠メモ.json> --out <出力先> [--update <slug>] [--history <下書き一覧.json>]
//   node editorial/column-llmo/cli.mjs verify-facts
//   node editorial/column-llmo/cli.mjs log --kind 記事公開 --target <対象> --summary <内容> --basis <根拠 or 仮説> [--date YYYY-MM-DD]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseFacts, parseFrontmatter, checkDocuments, verifyFacts, changeLogRow } from './columnLlmo.mjs';
import { initEvidence } from './evidence.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const [command, ...args] = process.argv.slice(2);
const options = {}, files = [];
for (let i = 0; i < args.length; i++) {
  if (args[i].startsWith('--')) options[args[i].slice(2)] = args[++i] ?? '';
  else files.push(args[i]);
}
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
const factsPath = () => {
  const p = path.resolve(options.facts || process.env.THEREV_FACTS || path.join(ROOT, '../the-rev-ops/docs/llmo/facts.md'));
  if (!fs.existsSync(p)) throw new Error(`事実の正本が読めません: ${p}\nthe-rev-ops を取得して --facts で指定します。正本なしで記事を作らないでください。`);
  return p;
};
const factsText = () => fs.readFileSync(factsPath(), 'utf8');
const facts = () => parseFacts(factsText());

function publishedHistory() {
  const dir = path.join(ROOT, 'content/blog');
  return fs.readdirSync(dir).filter((f) => f.endsWith('.md'))
    .map((f) => ({ slug: f.replace(/\.md$/, ''), ...parseFrontmatter(fs.readFileSync(path.join(dir, f), 'utf8')) }));
}

try {
  if (command === 'memo-init') {
    if (!files.length || !options.out) throw new Error('原稿ファイルと --out が必要です。');
    if (fs.existsSync(options.out)) throw new Error('根拠メモがすでにあります（上書きしません）。');
    const memo = initEvidence(files.map((f) => ({ name: path.basename(f), data: readJson(f) })));
    fs.writeFileSync(options.out, `${JSON.stringify(memo, null, 2)}\n`);
    console.log(`根拠メモのひな形を作りました（${memo.claims.length}文）。空欄をすべて埋めてください。`);
  } else if (command === 'check') {
    if (!files.length || !options.out || !options.memo) throw new Error('原稿ファイルと --memo と --out が必要です。');
    const out = path.resolve(options.out);
    if (files.some((f) => path.dirname(path.resolve(f)) === out)) throw new Error('--out は原稿と別のフォルダにします（原稿の上書き防止）。');
    const history = publishedHistory();
    if (options.history) history.push(...readJson(options.history));
    const report = checkDocuments(files.map((f) => ({ name: path.basename(f), data: readJson(f) })), { facts: facts(), factsText: factsText(), memo: readJson(options.memo), history, updating: options.update || '' });
    const { rendered, ...summary } = report;
    fs.mkdirSync(out, { recursive: true });
    fs.writeFileSync(path.join(out, 'LLMO_CHECK.json'), `${JSON.stringify({ checked_at: new Date().toISOString(), updating: options.update || null, ...summary }, null, 2)}\n`);
    // 不合格のときは差し込み後の原稿を出さない（古い出力を使わないよう削除する）
    for (const d of rendered) {
      const target = path.join(out, d.name);
      if (report.pass) fs.writeFileSync(target, `${JSON.stringify(d.data, null, 2)}\n`);
      else fs.rmSync(target, { force: true });
    }
    console.log(JSON.stringify(summary, null, 2));
    process.exitCode = report.pass ? 0 : 1;
  } else if (command === 'verify-facts') {
    const errors = verifyFacts(facts(), (rel) => {
      const p = path.join(ROOT, rel);
      return fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null;
    });
    console.log(errors.length ? errors.join('\n') : 'facts.md はサイトと一致しています。');
    process.exitCode = errors.length ? 1 : 0;
  } else if (command === 'log') {
    const date = options.date || new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Tokyo' }).format(new Date());
    const row = changeLogRow({ ...options, date });
    const log = path.join(path.dirname(factsPath()), 'CHANGELOG.md');
    const before = fs.readFileSync(log, 'utf8').replace(/\s+$/, '');
    fs.writeFileSync(log, `${before}\n${row}\n`);
    console.log(row);
  } else {
    throw new Error('コマンドは memo-init / check / verify-facts / log のいずれかです。');
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 2;
}
