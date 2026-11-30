// 使い方（リポジトリ直下で実行）。事実の正本は非公開の the-rev-ops/docs/llmo/facts.md。
// 場所は --facts か環境変数 THEREV_FACTS。省略時は隣のフォルダ ../the-rev-ops を読む。
// 動作は mode.json。warn: 読めない・不合格・検査の失敗は警告だけ（終了コード0）。stop: 止まる。手順書9.8。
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
const FALLBACK = path.join(ROOT, 'docs/operations/facts.md');
const MODE_FILE = process.env.COLUMN_LLMO_MODE_FILE || path.join(ROOT, 'editorial/column-llmo/mode.json');
// 設定が読めないときは、黙って緩めずに stop とする
const mode = (() => { try { return readJson(MODE_FILE).mode === 'warn' ? 'warn' : 'stop'; } catch { return 'stop'; } })();
const factsPath = () => path.resolve(options.facts || process.env.THEREV_FACTS || path.join(ROOT, '../the-rev-ops/docs/llmo/facts.md'));
const warn = (message) => console.error(`【警告】${message}`);

function loadCanon() {
  const p = factsPath();
  try {
    const text = fs.readFileSync(p, 'utf8');
    return { source: 'private', text, facts: parseFacts(text) };
  } catch (error) {
    const message = `事実の正本が読めません: ${p}（${error.code || error.message}）`;
    if (mode === 'stop') throw new Error(`${message}\nthe-rev-ops を取得して --facts で指定します。正本なしで記事を作らないでください。`);
    warn(`${message}。予備の写しで検査します。店長への報告に書いてください。`);
    const text = fs.readFileSync(FALLBACK, 'utf8');
    return { source: 'fallback', text, facts: parseFacts(text) };
  }
}

function publishedHistory() {
  const dir = path.join(ROOT, 'content/blog');
  return fs.readdirSync(dir).filter((f) => f.endsWith('.md'))
    .map((f) => ({ slug: f.replace(/\.md$/, ''), ...parseFrontmatter(fs.readFileSync(path.join(dir, f), 'utf8')) }));
}

function writeReport(out, summary) {
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, 'LLMO_CHECK.json'), `${JSON.stringify({ checked_at: new Date().toISOString(), updating: options.update || null, ...summary }, null, 2)}\n`);
}

try {
  if (command === 'memo-init') {
    if (!files.length || !options.out) throw new Error('原稿ファイルと --out が必要です。');
    if (fs.existsSync(options.out)) throw new Error('根拠メモがすでにあります（上書きしません）。');
    const memo = initEvidence(files.map((f) => ({ name: path.basename(f), data: readJson(f) })));
    fs.writeFileSync(options.out, `${JSON.stringify(memo, null, 2)}\n`);
    console.log(`根拠メモのひな形を作りました（${memo.claims.length}文）。空欄をすべて埋めてください。`);
  } else if (command === 'check') {
    if (!files.length || !options.out) throw new Error('原稿ファイルと --out が必要です。');
    if (!options.memo && mode === 'stop') throw new Error('--memo が必要です。');
    const out = path.resolve(options.out);
    if (files.some((f) => path.dirname(path.resolve(f)) === out)) throw new Error('--out は原稿と別のフォルダにします（原稿の上書き防止）。');
    const canon = loadCanon();
    const history = publishedHistory();
    if (options.history) history.push(...readJson(options.history));
    let memo = {};
    try { memo = readJson(options.memo); } catch (error) {
      if (mode === 'stop') throw error;
      warn(`根拠メモが読めません（${error.code || error.message}）。`);
    }
    const report = checkDocuments(files.map((f) => ({ name: path.basename(f), data: readJson(f) })), { facts: canon.facts, factsText: canon.text, memo, history, updating: options.update || '' });
    const { rendered, ...result } = report;
    const unresolved = [...new Set(rendered.flatMap((d) => JSON.stringify(d.data).match(/\{\{[^}]*\}\}/g) || []))];
    const summary = { mode, run: options.run || 'manual', completed: true, canon_source: canon.source, unresolved_placeholders: unresolved, ...result };
    writeReport(out, summary);
    // 停止モードで不合格なら差し込み後の原稿を出さない（古い出力を使わないよう削除する）
    for (const d of rendered) {
      const target = path.join(out, d.name);
      if (report.pass || mode === 'warn') fs.writeFileSync(target, `${JSON.stringify(d.data, null, 2)}\n`);
      else fs.rmSync(target, { force: true });
    }
    console.log(JSON.stringify(summary, null, 2));
    if (mode === 'warn') {
      if (!report.pass) warn(`検査は不合格です（${report.errors.length}件）。下書き作成は止めず、内容を店長に報告してください。`);
      if (unresolved.length) warn(`差し込めなかった記号が残っています: ${unresolved.join(' ')}。その文を外してから下書きに入れてください。`);
    }
    process.exitCode = report.pass || mode === 'warn' ? 0 : 1;
  } else if (command === 'verify-facts') {
    const errors = verifyFacts(loadCanon().facts, (rel) => {
      const p = path.join(ROOT, rel);
      return fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : null;
    });
    console.log(errors.length ? errors.join('\n') : 'facts.md はサイトと一致しています。');
    if (errors.length && mode === 'warn') warn('事実とサイトがずれています。ずれた事実は使わず、店長に報告してください。');
    process.exitCode = errors.length && mode === 'stop' ? 1 : 0;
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
  if (mode === 'warn' && command !== 'log') {
    warn('検査を最後まで実行できませんでした。下書き作成は止めず、店長に報告してください。');
    if (command === 'check' && options.out) {
      try { writeReport(path.resolve(options.out), { mode, run: options.run || 'manual', completed: false, pass: false, error: error.message }); } catch { /* 記録も書けない場合は警告だけ */ }
    }
    process.exitCode = 0;
  } else process.exitCode = 2;
}
