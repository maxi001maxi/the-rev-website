// コラムが「研究の紹介文」になっていないかを機械で止める。基準は docs/operations/COLUMN_RULEBOOK.md §5（旧 COLUMN_WRITING_GUIDE_V1）。
// 2026-12-16: 海外の研究と検索数を中心にした下書きが「全く面白くない」と却下された再発防止。
// 面白さそのものは判定できない。ここで止めるのは、却下された型だけ。

const RESEARCH = /研究|論文|調査|チーム|大学|被験者|試験|検索数|偽薬/;
export const MAIN_MIN = 500;
export const MAIN_MAX = 1100;

// 本文の主な部分: 参考文献と、店の案内より前。
export function mainText(body) {
  const text = String(body || '').replace(/\r\n/g, '\n');
  const cuts = [text.search(/^参考[:：]/m), text.search(/^## .*ジムから/m)].filter((i) => i >= 0);
  return (cuts.length ? text.slice(0, Math.min(...cuts)) : text).trim();
}

const sentences = (t) => t.split(/(?<=[。！？!?])|\n/).map((s) => s.trim()).filter(Boolean);

export function columnReadabilityErrors({ title = '', description = '', body = '' }) {
  const errors = [];
  const main = mainText(body);
  if (RESEARCH.test(title)) errors.push('題名に研究・調査の話を使っています。読者の体で起きることを題名にします。');
  if (RESEARCH.test(description)) errors.push('説明文に研究・調査の話を使っています。');
  const lead = main.split(/^## /m)[0];
  if (RESEARCH.test(lead)) errors.push('書き出しに研究・調査の話があります。読者が心当たりのある場面と、その答えから始めます。');
  const research = sentences(main).filter((s) => RESEARCH.test(s));
  if (research.length > 1) errors.push(`本文に研究・調査の文が${research.length}文あります（1文まで）。仕組みを身近な言葉で説明します。`);
  const length = main.replace(/^## /gm, '').replace(/\s/g, '').length;
  if (length < MAIN_MIN || length > MAIN_MAX) errors.push(`本文が${length}字です（参考と店の案内を除いて${MAIN_MIN}〜${MAIN_MAX}字）。`);
  if ((main.match(/^## /gm) || []).length < 2) errors.push('小見出しが2つ未満です。');
  return errors;
}
