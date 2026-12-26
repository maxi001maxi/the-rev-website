#!/usr/bin/env node
// コラムの「下書きに入れてよいか」の機械ゲート（2026-12-16 追加、v1.3 で最終品質チェック係の形に変更）。
// RULEBOOK §6.3〜6.4。使い方: node editorial/column-llmo/qc-gate.mjs <制作フォルダ> [--print-sha]
// 合格: 終了コード0。不合格: 理由を表示して終了コード1。不合格なら下書きに入れない。
//
// TEXT_QC_EVIDENCE.json の final_qc に次が必要:
//   score >= 70、publish_ready === true（事実・安全・出典に未解決の問題がない）、reviewer（書いた本体とは別の係）、
//   sources_opened === true（出典URLを開いて照合した）、
//   body_sha256 = 係が合格とした版の ARTICLE.json body_markdown の SHA-256（今の本文と一致 = 合格後に本文を変えていない）
import { readFileSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';

export const FINAL_MIN = 70; // 2026-12-23 店長指示で 80→70

export function bodySha(dir) {
  const a = JSON.parse(readFileSync(join(dir, 'ARTICLE.json'), 'utf8'));
  return createHash('sha256').update(a.body_markdown || '').digest('hex');
}

export function gate(dir) {
  const errors = [];
  const qcPath = join(dir, 'TEXT_QC_EVIDENCE.json');
  if (!existsSync(qcPath)) return ['TEXT_QC_EVIDENCE.json がない'];
  if (!existsSync(join(dir, 'ARTICLE.json'))) return ['ARTICLE.json がない'];
  const qc = JSON.parse(readFileSync(qcPath, 'utf8'));
  const f = qc.final_qc;
  if (!f || typeof f.score !== 'number') return ['最終品質チェック係の記録 final_qc がない（関所2を飛ばして下書きに進めない）'];
  if (f.score < FINAL_MIN) errors.push(`最終品質チェック ${f.score} < ${FINAL_MIN}`);
  if (f.publish_ready !== true) errors.push('係が「そのまま公開ボタンを押せる」と判定していない');
  if (!f.reviewer) errors.push('最終品質チェック係（書いた本体とは別）が記録されていない');
  if (f.sources_opened !== true) errors.push('出典URLを開いて照合した記録がない');
  if (!f.body_sha256) errors.push('係が合格とした本文の指紋 final_qc.body_sha256 がない');
  else if (f.body_sha256 !== bodySha(dir)) errors.push('係が合格とした後に本文が変わっている。変えたなら係に見せ直す');
  return errors;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const dir = process.argv[2];
  if (!dir) { console.error('使い方: node editorial/column-llmo/qc-gate.mjs <制作フォルダ> [--print-sha]'); process.exit(2); }
  if (process.argv.includes('--print-sha')) { console.log(bodySha(dir)); process.exit(0); }
  const errors = gate(dir);
  if (errors.length) { console.log('不合格（下書きに進めない）:\n- ' + errors.join('\n- ')); process.exit(1); }
  console.log('合格: 下書きに進めます');
}
