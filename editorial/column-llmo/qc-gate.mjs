#!/usr/bin/env node
// コラムの「下書きに入れてよいか」の採点ゲート（2026-12-16 追加）。
// 使い方: node editorial/column-llmo/qc-gate.mjs <制作フォルダ>
// 合格: 終了コード0。不合格: 理由を表示して終了コード1。不合格なら下書き投入に進まない。
//
// TEXT_QC_EVIDENCE.json に次が必要:
//   reader: { score: 0-100, would_read_again: true|false, reviewer: "..." }   読者（初見）採点
//   sources: { score: 0-100, reviewer: "..." }                                  出典とLLMO採点（旧形式 scores.sources_safety_out_of_20 も可）
//   reader.body_sha256: 読者採点をした時点の ARTICLE.json body_markdown の SHA-256
//     （今の本文と一致すること = 直した後に採点し直している）。
//   例外: 出典係の必須指摘の文言修正だけなら sources.body_sha256 = 今の本文、reader.carry_over_reason を記録すれば読者点を引き継げる。
//     指紋は `node editorial/column-llmo/qc-gate.mjs <制作フォルダ> --print-sha` で出せる。
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

const READER_MIN = 75;
const SOURCES_MIN = 75;

export function bodySha(dir) {
  const a = JSON.parse(readFileSync(join(dir, 'ARTICLE.json'), 'utf8'));
  return createHash('sha256').update(a.body_markdown || '').digest('hex');
}

export function gate(dir) {
  const errors = [];
  const qcPath = join(dir, 'TEXT_QC_EVIDENCE.json');
  if (!existsSync(qcPath)) return ['TEXT_QC_EVIDENCE.json がない'];
  const qc = JSON.parse(readFileSync(qcPath, 'utf8'));

  const reader = qc.reader;
  if (!reader || typeof reader.score !== 'number') errors.push('読者（初見）採点がない。読者採点を省略して下書きに進めない');
  else {
    if (reader.score < READER_MIN) errors.push(`読者採点 ${reader.score} < ${READER_MIN}`);
    if (reader.would_read_again !== true) errors.push('「また読みたい」と言われていない');
    if (!reader.reviewer) errors.push('読者採点の採点者（書いた本人以外）が記録されていない');
  }

  let sourcesScore = qc.sources?.score;
  if (typeof sourcesScore !== 'number' && typeof qc.scores?.sources_safety_out_of_20 === 'number') {
    sourcesScore = qc.scores.sources_safety_out_of_20 * 5;
  }
  if (typeof sourcesScore !== 'number') errors.push('出典・LLMO採点がない');
  else if (sourcesScore < SOURCES_MIN) errors.push(`出典採点 ${sourcesScore} < ${SOURCES_MIN}`);

  const articlePath = join(dir, 'ARTICLE.json');
  if (!existsSync(articlePath)) errors.push('ARTICLE.json がない');
  else if (reader) {
    const now = bodySha(dir);
    if (!reader.body_sha256) errors.push('読者採点をした本文の指紋 reader.body_sha256 がない');
    else if (reader.body_sha256 !== now) {
      // 例外（RULEBOOK 6.3-4）: 出典係の必須指摘の文言修正だけなら、出典係が直した版を再確認していれば読者点を引き継げる
      const carried = reader.carry_over_reason && qc.sources?.body_sha256 === now;
      if (!carried) errors.push('読者採点の後に本文が変わっている。直した後に採点し直す（出典の文言修正だけなら、出典係が今の版を再確認して sources.body_sha256 と reader.carry_over_reason を記録）');
    }
  }
  return errors;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const dir = process.argv[2];
  if (!dir) { console.error('使い方: node editorial/column-llmo/qc-gate.mjs <制作フォルダ>'); process.exit(2); }
  if (process.argv.includes('--print-sha')) { console.log(bodySha(dir)); process.exit(0); }
  const errors = gate(dir);
  if (errors.length) { console.log('不合格（下書きに進めない）:\n- ' + errors.join('\n- ')); process.exit(1); }
  console.log('合格: 下書きに進めます');
}
