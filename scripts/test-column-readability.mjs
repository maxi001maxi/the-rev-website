import test from 'node:test';
import assert from 'node:assert/strict';
import { columnReadabilityErrors, mainText } from '../lib/columnReadability.mjs';

const filler = 'ふくらはぎは寝ている間に縮みやすくなります。'.repeat(12);
const good = `明け方、ふくらはぎが固まって飛び起きる。\n\n## 寝ている足\n\n${filler}\n\n## 今夜できること\n\n${filler}\n\n参考：[研究](https://example.com)\n\n## 新大宮のジムから\n\n調査の話`;

test('身体の仕組みを書いた本文は通る（参考と店の案内は数えない）', () => {
  assert.deepEqual(columnReadabilityErrors({ title: '足がつるのはつま先のせい？', description: '寝る前の1分', body: good }), []);
  assert.ok(!mainText(good).includes('参考'));
});

test('研究を書き出しと中心にした本文は止まる', () => {
  const bad = good.replace('飛び起きる。', '飛び起きる。カナダの研究チームの調査では夏に多い。');
  const errors = columnReadabilityErrors({ title: '研究で分かった足のつり', description: '海外の調査があります', body: bad });
  assert.equal(errors.length, 3);
});

test('研究の文が2つ以上、短すぎ、小見出し不足は止まる', () => {
  assert.equal(columnReadabilityErrors({ body: good.replace('## 今夜できること', '## 今夜できること\n\n研究があります。試験もあります。') }).length, 1);
  assert.equal(columnReadabilityErrors({ body: '短い。' }).length, 2);
});
