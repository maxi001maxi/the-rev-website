// 記事ごとの根拠メモ。本文の文ごとの由来、テーマの根拠、冒頭の回答を検査する。
import { TEXT_FIELDS, PLACEHOLDER, sentences } from './columnLlmo.mjs';

const compact = (s) => String(s).normalize('NFKC').replace(/\s+/g, '');
const plain = (s) => s.replace(/^\s*(#{1,6}|[-*>]|\d+\.)\s+/, '').replace(/\*\*/g, '').trim();
const meaningful = (s) => s && !/^[-*_|:\s]+$/.test(s) && !/^https?:\/\/\S+$/.test(s);

export function documentSentences(documents) {
  const out = new Map();
  for (const { data } of documents) {
    for (const field of TEXT_FIELDS) {
      if (typeof data[field] !== 'string') continue;
      for (const s of sentences(data[field]).map(plain).filter(meaningful)) out.set(compact(s), s);
    }
  }
  return [...out.values()];
}

const idsIn = (s) => [...s.matchAll(PLACEHOLDER)].map((m) => m[1]);

export function initEvidence(documents) {
  return {
    theme_basis: [],
    search_console_status: '',
    lead_answer: '',
    claims: documentSentences(documents).map((text) => {
      const ids = [...new Set(idsIn(text))];
      return { text, source: ids.length ? `[facts.md] ${ids.join(', ')}` : '' };
    })
  };
}

// 質問サイトとMuseは「なぜこのテーマか」にだけ使う
const NOT_A_FACT_SOURCE = /chiebukuro|oshiete\.goo|muse\.ai|okwave/i;
const URL_RE = /^https:\/\/\S+$/;
const NUMBER_FACT = /\d[\d,.]*\s*(円|分|時|回|ヶ月|か月|カ月|週|日|年|%|kg|g|歳|人|件|セッション|戦|kcal|気圧|m)/;

function sourceError(source, sentence, facts, factsText) {
  const s = String(source || '').trim();
  const used = idsIn(sentence);
  let m;
  if (!s) return '由来が空欄';
  if (used.length && !s.startsWith('[facts.md]')) return '差し込みのある文は [facts.md] にする';
  if ((m = s.match(/^\[facts\.md\]\s+(.+)$/))) {
    const ids = m[1].split(',').map((v) => v.trim()).filter(Boolean);
    const bad = ids.filter((id) => facts.get(id)?.status !== '確認済み');
    if (bad.length) return `facts.md に確認済みの値が無い: ${bad.join(', ')}`;
    return used.every((id) => ids.includes(id)) ? '' : '差し込んだIDが由来に無い';
  }
  if ((m = s.match(/^\[店長談 (\d{4}-\d{2}-\d{2})\]$/))) {
    return factsText.includes(`店長談 ${m[1]}`) ? '' : `facts.md に [店長談 ${m[1]}] の記録が無い（先に追記する）`;
  }
  if ((m = s.match(/^\[(一次情報URL|近隣競合 \d{4}-\d{2}-\d{2})\]\s+(\S+)$/))) {
    if (!URL_RE.test(m[2])) return 'https のURLが必要';
    return NOT_A_FACT_SOURCE.test(m[2]) ? '質問サイト・Museは本文の事実の根拠にできない' : '';
  }
  if (s === '[事実なし]') return NUMBER_FACT.test(sentence.normalize('NFKC')) ? '数字を含む文には由来が必要' : '';
  return '由来の書き方は [facts.md] ID / [店長談 日付] / [一次情報URL] URL / [近隣競合 日付] URL / [事実なし]';
}

function basisError(b) {
  if (b?.type === 'muse') return URL_RE.test(b.url || '') ? '' : 'muse は質問のURLが必要';
  if (b?.type === 'search_console') return b.query && b.period ? '' : 'search_console は検索語(query)と期間(period)が必要';
  // 世間の検索の言い回し（サジェスト・質問サイト等）。2026-12-16 店長指示で需要の根拠に使う。
  if (b?.type === 'suggest') return b.query && b.period && URL_RE.test(b.url || '') ? '' : 'suggest は検索語(query)・確認日(period)・URLが必要';
  if (b?.type === 'ai_measurement') {
    const ok = /^\d{4}-\d{2}-\d{2}$/.test(b.date || '') && Number(b.question) >= 1 && Number(b.question) <= 15;
    return ok ? '' : 'ai_measurement は計測日(date)と質問番号(question 1〜15)が必要';
  }
  return '根拠の type は muse / search_console / suggest / ai_measurement';
}

export function checkEvidence(documents, memo, { facts, factsText }) {
  const themeErrors = [], claimErrors = [], leadErrors = [];
  const basis = Array.isArray(memo?.theme_basis) ? memo.theme_basis : [];
  if (!basis.length) themeErrors.push('テーマの根拠欄が空です。根拠の無いテーマは採用しない。');
  for (const b of basis) { const e = basisError(b); if (e) themeErrors.push(`テーマの根拠: ${e}`); }
  if (!String(memo?.search_console_status || '').trim()) themeErrors.push('search_console_status に「取得」か「取得できず（理由）」を書く。');

  const claims = new Map((memo?.claims || []).map((c) => [compact(c.text || ''), c.source]));
  for (const s of documentSentences(documents)) {
    if (!claims.has(compact(s))) { claimErrors.push(`根拠メモに無い文: ${s}`); continue; }
    const e = sourceError(claims.get(compact(s)), s, facts, factsText);
    if (e) claimErrors.push(`根拠メモ（${e}）: ${s}`);
  }

  const article = documents.find((d) => d.data.title && d.data.slug)?.data || {};
  const lead = sentences(article.body_markdown || article.body || '')
    .filter((s) => !/^\s*#/.test(s)).map(plain).filter(meaningful).slice(0, 3);
  const answer = compact(memo?.lead_answer || '');
  if (answer.length < 10 || !compact(lead.join('')).includes(answer)) {
    leadErrors.push('lead_answer に、本文の冒頭3文の中にある「悩みへの答え」をそのまま写す。');
  }

  return {
    checks: {
      llmo_theme_has_basis: themeErrors.length === 0,
      llmo_evidence_complete: claimErrors.length === 0,
      llmo_answers_in_lead: leadErrors.length === 0
    },
    errors: [...themeErrors, ...claimErrors, ...leadErrors]
  };
}
