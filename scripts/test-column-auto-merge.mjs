import test from 'node:test';
import assert from 'node:assert/strict';
import { planColumnAutoMerge } from '../lib/columnAutoMerge.mjs';

const dir = 'editorial/prepublication/2026-12-16-night-leg-cramps';
const ok = [
  { status: 'A', path: `${dir}/ARTICLE.json` },
  { status: 'A', path: `${dir}/checked/ARTICLE.json` },
  { status: 'M', path: 'editorial/hybrid-image-jobs/night-leg-cramps-winter.json' },
];
const errorsFor = (...extra) => planColumnAutoMerge([...ok, ...extra]).errors.length;

test('1記事分の原稿と画像ジョブは通る', () => {
  const plan = planColumnAutoMerge(ok);
  assert.deepEqual(plan.errors, []);
  assert.equal(plan.job.slug, 'night-leg-cramps-winter');
});

test('画像の作り直し（既存ジョブの変更だけ）は通る', () => {
  assert.deepEqual(planColumnAutoMerge([ok[2]]).errors, []);
  assert.ok(planColumnAutoMerge([{ ...ok[2], status: 'A' }]).errors.length);
});

test('コード、ワークフロー、削除、2記事、2ジョブ、空は止まる', () => {
  assert.ok(errorsFor({ status: 'M', path: 'lib/columnReadability.mjs' }));
  assert.ok(errorsFor({ status: 'M', path: '.github/workflows/column-auto-merge.yml' }));
  assert.ok(errorsFor({ status: 'D', path: `${dir}/SOURCES.md` }));
  assert.ok(errorsFor({ status: 'A', path: 'editorial/prepublication/2026-12-17-other/ARTICLE.json' }));
  assert.ok(errorsFor({ status: 'A', path: 'editorial/hybrid-image-jobs/other.json' }));
  assert.ok(errorsFor({ status: 'A', path: `${dir}/../../x.json` }));
  assert.ok(planColumnAutoMerge([]).errors.length);
});
