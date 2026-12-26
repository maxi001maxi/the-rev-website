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
const good = (dir) => ({ final_qc: { score: 84, publish_ready: true, reviewer: 'opus-final', sources_opened: true, fixed: ['見出しを直した'], body_sha256: bodySha(dir) } });

test('最終チェックが70点以上・公開可・出典照合済み・本文そのままなら合格', () => {
  assert.deepEqual(gate(folder('本文', good)), []);
});
test('最終チェックの記録が無ければ不合格（旧形式の採点だけでは進めない）', () => {
  assert.ok(gate(folder('本文', { scores: { sources_safety_out_of_20: 18 } }))[0].includes('final_qc'));
});
test('70点未満・公開不可は不合格', () => {
  const errs = gate(folder('本文', (d) => ({ final_qc: { ...good(d).final_qc, score: 69, publish_ready: false } })));
  assert.equal(errs.length, 2);
});
test('出典を開いていなければ不合格', () => {
  const errs = gate(folder('本文', (d) => ({ final_qc: { ...good(d).final_qc, sources_opened: false } })));
  assert.ok(errs.some((e) => e.includes('出典')));
});
test('係の合格後に本文を変えたら不合格', () => {
  const dir = folder('本文', good);
  fs.writeFileSync(path.join(dir, 'ARTICLE.json'), JSON.stringify({ body_markdown: '本文を直した' }));
  assert.ok(gate(dir).some((e) => e.includes('見せ直す')));
});
