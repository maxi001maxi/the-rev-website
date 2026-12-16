// node --test editorial/column-llmo/test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { parseFacts, checkDocuments, verifyFacts, changeLogRow, parseFrontmatter } from './columnLlmo.mjs';
import { initEvidence } from './evidence.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const facts = parseFacts(fs.readFileSync(path.join(ROOT, 'editorial/column-llmo/fixtures/facts.md'), 'utf8'));
const article = (over = {}) => ({
  title: '運動不足の方へ。新大宮でボクシングを始める最初の一歩', slug: 'test-new-article',
  description: '体力に自信がない方が、最初に確かめたいこと。', keywords: [], body_markdown: '構え方から始めます。', ...over
});
const run = (over, history = [], updating = '') => checkDocuments([{ name: 'ARTICLE.json', data: article(over) }], { facts, history, updating });

test('facts.md の確認済みの値はサイトに実在する', () => {
  assert.deepEqual(verifyFacts(facts, (rel) => fs.readFileSync(path.join(ROOT, rel), 'utf8')), []);
});

test('差し込みで値が入り、合格する', () => {
  const r = run({ body_markdown: '初回体験は{{fact:trial.price}}、ボクシングは{{fact:trial.boxing_minutes}}です。{{fact:cancel.deadline}}にご連絡ください。' });
  assert.equal(r.pass, true, r.errors.join('\n'));
  assert.match(r.rendered[0].data.body_markdown, /3,300円（税込）.*50分.*前日の23:59まで/);
});

test('店の事実の手書きは不合格', () => {
  for (const body of ['初回体験は3,300円です。', '初回体験は50分です。', 'キャンセルは前日の23:59までです。', '法華寺町126-1にあります。', 'THE REVでは丁寧に見ます。']) {
    assert.equal(run({ body_markdown: body }).checks.llmo_facts_match, false, body);
  }
});

test('GBP投稿の手書きも不合格', () => {
  const r = checkDocuments([{ name: 'ARTICLE.json', data: article() }, { name: 'GBP.json', data: { body: '体験は3,300円です。' } }], { facts, history: [] });
  assert.equal(r.checks.llmo_facts_match, false);
});

test('未確認と存在しないIDは差し込めない', () => {
  assert.equal(run({ body_markdown: '指導は{{fact:boxing.session_minutes}}です。' }).pass, false);
  assert.equal(run({ body_markdown: '{{fact:no.such}}' }).pass, false);
});

test('一般の健康記事の時間表現は不合格にしない', () => {
  const r = run({ body_markdown: '30分に1回は立ち上がります。夜遅くまで残業した日は、軽い内容にします。' });
  assert.equal(r.pass, true, r.errors.join('\n'));
});

test('営業時間と矛盾する訴求は不合格', () => {
  for (const body of ['THE REV.は夜遅くまで通えます。', '当店は年中無休です。', '月曜日も予約できます。', '当ジムは21時まで利用できます。']) {
    assert.equal(run({ body_markdown: body }).checks.llmo_no_hours_contradiction, false, body);
  }
  assert.equal(run({ body_markdown: '当ジムは深夜の営業はしていません。' }).checks.llmo_no_hours_contradiction, true);
});

test('地域×悩み×サービスが同じ記事は重複。更新指定なら本人を除外', () => {
  const past = { slug: 'old', title: '奈良で運動不足を感じたら。ボクシングという選び方の前に', description: '' };
  const candidate = { title: '新大宮のボクシング、運動不足の方が選ぶなら', description: '' };
  const r = run(candidate, [past]);
  assert.equal(r.checks.llmo_no_duplicate_theme, false);
  assert.equal(run({ ...candidate, slug: 'old' }, [past], 'old').checks.llmo_no_duplicate_theme, true);
});

test('既存slugは更新指定が無ければ不合格', () => {
  assert.equal(run({}, [{ slug: 'test-new-article', title: '別の題', description: '' }]).pass, false);
});

test('frontmatter の読み取り', () => {
  const f = parseFrontmatter('---\ntitle: "題"\nkeywords:\n  - "a"\n  - "b"\nfeatured: false\n---\n本文');
  assert.equal(f.title, '題');
  assert.deepEqual(f.keywords, ['a', 'b']);
});

test('変更ログは日付・種類・根拠が必須', () => {
  const row = { date: '2026-11-29', kind: '記事公開', target: 'slug', summary: '公開', basis: '仮説' };
  assert.match(changeLogRow(row), /^\| 2026-11-29 \| 記事公開 \|/);
  assert.throws(() => changeLogRow({ ...row, basis: '' }));
  assert.throws(() => changeLogRow({ ...row, kind: 'その他' }));
});

const factsText = fs.readFileSync(path.join(ROOT, 'editorial/column-llmo/fixtures/facts.md'), 'utf8');
const docs = [{ name: 'ARTICLE.json', data: article({ body_markdown: '初めての方は、まず一種目だけで大丈夫です。初回体験は{{fact:trial.price}}です。' }) }];
const filled = (over = {}) => {
  const m = initEvidence(docs);
  m.theme_basis = [{ type: 'search_console', query: '新大宮 ジム', period: '2026-11-01..2026-11-28' }];
  m.search_console_status = '取得';
  m.lead_answer = '初めての方は、まず一種目だけで大丈夫です。';
  m.claims.forEach((c) => { c.source ||= '[事実なし]'; });
  return { ...m, ...over };
};
const evid = (memo, d = docs) => checkDocuments(d, { facts, factsText, history: [], memo });

test('根拠メモがそろえば合格。ひな形のままは不合格', () => {
  assert.equal(evid(filled()).pass, true, evid(filled()).errors.join('\n'));
  assert.equal(evid(initEvidence(docs)).pass, false);
});

test('由来の空欄・抜けた文・質問サイトの由来・記録の無い店長談は不合格', () => {
  for (const source of ['', '[一次情報URL] https://detail.chiebukuro.yahoo.co.jp/qa/question_detail/q1', '[店長談 2099-01-01]']) {
    const m = filled(); m.claims[0].source = source;
    assert.equal(evid(m).checks.llmo_evidence_complete, false, source);
  }
  assert.equal(evid(filled({ claims: [] })).checks.llmo_evidence_complete, false);
  const ok = filled(); ok.claims[0].source = '[店長談 2026-11-30]';
  assert.equal(evid(ok).checks.llmo_evidence_complete, true);
});

test('数字のある文は「事実なし」にできない', () => {
  const d = [{ name: 'ARTICLE.json', data: article({ body_markdown: '30分に1回立ち上がります。' }) }];
  const m = initEvidence(d); m.claims.forEach((c) => { c.source = '[事実なし]'; });
  assert.equal(evid(m, d).checks.llmo_evidence_complete, false);
});

test('テーマの根拠が空・冒頭に答えが無いと不合格', () => {
  assert.equal(evid(filled({ theme_basis: [] })).checks.llmo_theme_has_basis, false);
  assert.equal(evid(filled({ theme_basis: [{ type: 'muse' }] })).checks.llmo_theme_has_basis, false);
  assert.equal(evid(filled({ theme_basis: [{ type: 'suggest', query: '足がつる', period: '2026-12-16' }] })).checks.llmo_theme_has_basis, false);
  assert.equal(evid(filled({ lead_answer: '本文のどこにも無い答えの文です。' })).checks.llmo_answers_in_lead, false);
});

test('「仕事帰り」と確認前の実績は不合格', () => {
  assert.equal(run({ body_markdown: '仕事帰りに寄れます。' }).checks.llmo_no_hours_contradiction, false);
  assert.equal(run({ body_markdown: '累計約5,000セッションの経験があります。' }).checks.llmo_facts_match, false);
});

function cli(mode, args, draft = JSON.stringify(article({ body_markdown: '仕事帰りに寄れます。' }))) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'column-llmo-'));
  fs.writeFileSync(path.join(dir, 'ARTICLE.json'), draft);
  fs.writeFileSync(path.join(dir, 'mode.json'), JSON.stringify({ mode }));
  const out = path.join(dir, 'out');
  const r = spawnSync(process.execPath, [path.join(ROOT, 'editorial/column-llmo/cli.mjs'), 'check', path.join(dir, 'ARTICLE.json'), '--out', out, ...args],
    { encoding: 'utf8', env: { ...process.env, THEREV_FACTS: '', COLUMN_LLMO_MODE_FILE: path.join(dir, 'mode.json') } });
  const read = (name) => (fs.existsSync(path.join(out, name)) ? JSON.parse(fs.readFileSync(path.join(out, name), 'utf8')) : null);
  const result = { status: r.status, stderr: r.stderr, report: read('LLMO_CHECK.json'), rendered: read('ARTICLE.json') };
  fs.rmSync(dir, { recursive: true, force: true });
  return result;
}
const PRIVATE = path.join(ROOT, 'editorial/column-llmo/fixtures/facts.md');
const MISSING = path.join(ROOT, 'editorial/column-llmo/fixtures/none.md');

test('警告モード: 正本が読めず不合格でも止めない', () => {
  const r = cli('warn', ['--facts', MISSING, '--run', 'morning']);
  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual([r.report.completed, r.report.pass, r.report.canon_source, r.report.run], [true, false, 'fallback', 'morning']);
  assert.ok(r.rendered);
  assert.match(r.stderr, /【警告】/);
});

test('警告モード: 検査が途中で失敗しても止めず、未完了と記録する', () => {
  const r = cli('warn', ['--facts', PRIVATE], '{壊れた原稿');
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.report.completed, false);
});

test('警告モード: 差し込めない記号を報告する', () => {
  const r = cli('warn', ['--facts', PRIVATE], JSON.stringify(article({ body_markdown: '{{fact:no.such}}' })));
  assert.deepEqual(r.report.unresolved_placeholders, ['{{fact:no.such}}']);
  assert.equal(r.report.canon_source, 'private');
});

test('停止モード: 正本が読めない・不合格は止まる', () => {
  assert.equal(cli('stop', ['--facts', MISSING, '--memo', MISSING]).status, 2);
  const memoMissing = cli('stop', ['--facts', PRIVATE]);
  assert.equal(memoMissing.status, 2);
  const failed = cli('stop', ['--facts', PRIVATE, '--memo', path.join(ROOT, 'editorial/column-llmo/mode.json')]);
  assert.equal(failed.status, 1, failed.stderr);
  assert.equal(failed.rendered, null);
});

test('リポジトリの設定は warn か stop', () => {
  assert.match(JSON.parse(fs.readFileSync(path.join(ROOT, 'editorial/column-llmo/mode.json'), 'utf8')).mode, /^(warn|stop)$/);
});
