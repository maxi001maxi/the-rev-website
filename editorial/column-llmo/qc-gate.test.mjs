// node --test editorial/column-llmo/qc-gate.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { gate, bodySha } from './qc-gate.mjs';

function folder(body, qc) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'qcgate-'));
  fs.writeFileSync(path.join(dir, 'ARTICLE.json'), JSON.stringify({ body_markdown: body }));
  if (qc) fs.writeFileSync(path.join(dir, 'TEXT_QC_EVIDENCE.json'), JSON.stringify(typeof qc === 'function' ? qc(dir) : qc));
  return dir;
}
const good = (dir) => ({ reader: { score: 80, would_read_again: true, reviewer: 'sub', body_sha256: bodySha(dir) }, sources: { score: 85 } });

test('採点がそろい、本文が採点時のままなら合格', () => {
  assert.deepEqual(gate(folder('本文', good)), []);
});
test('読者採点が無ければ不合格（出典の点だけでは進めない）', () => {
  const errs = gate(folder('本文', { scores: { sources_safety_out_of_20: 18 } }));
  assert.ok(errs.some((e) => e.includes('読者')));
});
test('75点未満・「また読みたい」なしは不合格', () => {
  const errs = gate(folder('本文', (d) => ({ ...good(d), reader: { ...good(d).reader, score: 59, would_read_again: false } })));
  assert.equal(errs.length, 2);
});
test('採点のあとに本文を直したら不合格（採点し直しが要る）', () => {
  const dir = folder('本文', good);
  fs.writeFileSync(path.join(dir, 'ARTICLE.json'), JSON.stringify({ body_markdown: '本文を直した' }));
  assert.ok(gate(dir).some((e) => e.includes('採点し直す')));
});
test('旧形式の出典20点満点は100点換算で読む', () => {
  const errs = gate(folder('本文', (d) => ({ reader: good(d).reader, scores: { sources_safety_out_of_20: 18 } })));
  assert.deepEqual(errs, []);
});
test('出典の文言修正だけなら、出典係の再確認つきで読者点を引き継げる', () => {
  const dir = folder('本文', good);
  const qc = JSON.parse(fs.readFileSync(path.join(dir, 'TEXT_QC_EVIDENCE.json'), 'utf8'));
  fs.writeFileSync(path.join(dir, 'ARTICLE.json'), JSON.stringify({ body_markdown: '本文（受診の目安を直した）' }));
  qc.reader.carry_over_reason = '出典係の必須指摘の文言修正のみ。冒頭・構成・発見は不変';
  qc.sources.body_sha256 = bodySha(dir);
  fs.writeFileSync(path.join(dir, 'TEXT_QC_EVIDENCE.json'), JSON.stringify(qc));
  assert.deepEqual(gate(dir), []);
});
