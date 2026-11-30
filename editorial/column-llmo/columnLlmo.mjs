// コラムのLLMO追加チェック（事実の差し込み・事実の一致・同テーマの重複・営業時間との矛盾）。
// 既存の品質チェックと公開Gateは変えない。追加の検査だけを行う。
import { evaluateArticleOverlap } from '../../lib/editorialArticleOverlap.mjs';
import { checkEvidence } from './evidence.mjs';

export const TEXT_FIELDS = ['title', 'description', 'body_markdown', 'body', 'image_headline_short', 'gbp_body'];
export const PLACEHOLDER = /\{\{fact:([a-z0-9_.]+)\}\}/g;

// ---------- 事実の正本 ----------
export function parseFacts(markdown) {
  const facts = new Map();
  for (const line of String(markdown).split(/\r?\n/)) {
    const cells = line.split('|').slice(1, -1).map((c) => c.trim());
    if (cells.length !== 5 || !/^[a-z0-9_]+\.[a-z0-9_]+$/.test(cells[0])) continue;
    const [id, value, status, source, match] = cells;
    if (facts.has(id)) throw new Error(`facts.md に同じIDが2行あります: ${id}`);
    if (!['確認済み', '未確認'].includes(status)) throw new Error(`facts.md の状態が不正です: ${id} ${status}`);
    facts.set(id, { id, value, status, source, match });
  }
  if (!facts.size) throw new Error('facts.md から事実を読み取れません。');
  return facts;
}

export function renderFacts(text, facts) {
  const errors = [], used = [];
  const rendered = String(text).replace(PLACEHOLDER, (whole, id) => {
    const f = facts.get(id);
    if (!f) { errors.push(`facts.md に無いIDです: ${id}`); return whole; }
    if (f.status !== '確認済み') { errors.push(`未確認の事実は記事に書けません: ${id}`); return whole; }
    used.push(id);
    return f.value;
  });
  if (/\{\{/.test(rendered) && !errors.length) errors.push('差し込み記号 {{ }} の書き方が壊れています。');
  return { text: rendered, errors, used };
}

export const sentences = (text) => String(text).split(/(?<=[。！？!?])|\n/).map((s) => s.trim()).filter(Boolean);
const narrow = (s) => String(s).normalize('NFKC');

// 店の事実を述べている文かどうか
const STORE_FACT_CONTEXT = /THE REV|当店|当ジム|当館|初回|体験|入会|回数券|予約|キャンセル|営業|定休|新大宮|法華寺|ご来店|料金/i;

const HANDWRITTEN = [
  { name: '確認前の実績の数字', re: /[\d,]{4,}\s*セッション|(プロ|通算)[^。\n]{0,8}\d+\s*戦/, always: true },
  { name: '確認前の酸素ルームの仕組み', re: /酸素(を)?濃縮|濃縮(した)?酸素/, always: true },
  { name: '住所', re: /法華寺町\s*\d|FKビル/, always: true },
  { name: '電話番号', re: /0742-?\d{2}-?\d{4}/, always: true },
  { name: '駅からの時間', re: /駅[^。\n]{0,8}徒歩約?\s*\d+\s*分/, always: true },
  { name: 'キャンセル期限', re: /前日[^。\n]{0,6}\d{1,2}\s*(:|時)/, always: true },
  { name: '利用時間', re: /(初回|体験|予約枠|指導|セッション|コース)[^。\n]{0,12}\d{2,3}\s*分/, always: true },
  { name: '金額', re: /(¥\s*\d|\d[\d,]*\s*円|\d+(\.\d+)?万円)/, always: false },
  { name: '時刻', re: /\d{1,2}:\d{2}|\d{1,2}時(まで|から)/, always: false }
];

// 差し込み前の原稿に、店の事実が手書きされていないかを調べる
export function findHandwrittenFacts(source) {
  const errors = [], warnings = [];
  for (const s of sentences(source)) {
    const t = narrow(s.replace(PLACEHOLDER, ' ').replace(/https?:\/\/\S+/g, ' '));
    for (const rule of HANDWRITTEN) {
      if (!rule.re.test(t)) continue;
      if (rule.always || STORE_FACT_CONTEXT.test(t)) errors.push(`事実の手書き（${rule.name}）: ${s} → facts.md の {{fact:ID}} を使う`);
      else warnings.push(`${rule.name}の記述あり。店の事実でないこと、出典があることを確認: ${s}`);
    }
    if (/THE\s*REV(?![.\w])|The Rev\b/.test(t)) errors.push(`店名の表記が正本と違います: ${s}`);
  }
  return { errors, warnings };
}

// ---------- 営業時間・サービス内容との矛盾 ----------
const VISIT_CONTEXT = /THE REV|当店|当ジム|当館|通え|通い|通う|営業|予約|利用でき|ご利用|来店|ご案内/i;
const NEGATED = /ません|ない[。、]|ではなく|定休|お休み/;

export function findHoursContradictions(rendered, { storeField = false } = {}) {
  const errors = [], warnings = [];
  for (const s of sentences(rendered)) {
    const t = narrow(s);
    const hits = [];
    if (/夜遅く|深夜|夜間も/.test(t)) hits.push('夜遅い時間の訴求（平日は19:00まで、土日は18:00まで）');
    if (/早朝/.test(t)) hits.push('早朝の訴求（営業は9:00から）');
    if (/年中無休|毎日(営業|利用|通え)|無休で/.test(t)) hits.push('定休日（月・金）と矛盾');
    if (/24時間(営業|利用|通え|いつでも)/.test(t)) hits.push('24時間利用の訴求');
    if (/(月曜|金曜)日?[^。]{0,12}(営業|利用でき|通え|予約でき|開いて|受け付け)/.test(t)) hits.push('定休日の曜日に利用できると読める');
    const hours = [...t.matchAll(/(\d{1,2})(?::\d{2}|時)/g)].map((m) => Number(m[1]));
    const context = storeField || VISIT_CONTEXT.test(t);
    if (context && !/23:59/.test(t) && hours.some((h) => h >= 20 || h < 9)) hits.push('営業時間外の時刻');
    for (const h of hits) {
      if (context && !NEGATED.test(t)) errors.push(`営業時間との矛盾（${h}）: ${s}`);
      else warnings.push(`営業時間の表現を確認（${h}）: ${s}`);
    }
  }
  for (const s of sentences(rendered)) {
    if (/仕事帰り/.test(s)) errors.push(`営業時間との矛盾（「仕事帰り」は使わない。営業は夕方まで）: ${s}`);
  }
  return { errors, warnings };
}

// ---------- 同テーマの重複 ----------
const REGION = /新大宮|奈良市|奈良|法華寺/;
const SERVICES = {
  training: /パーソナル(トレーニング|ジム)|筋トレジム/,
  boxing: /ボクシング/,
  oxygen: /酸素ルーム/,
  menu: /メニュー作成/
};
const CONCERNS = {
  beginner: /初心者|未経験|運動が苦手/,
  diet: /ダイエット|ボディメイク|減量/,
  inactive: /運動不足|体力に自信/,
  posture: /姿勢|猫背/,
  after_work: /仕事帰り|仕事の後|お仕事の後/,
  weekend: /週末|土日/,
  reservation: /完全予約|予約制/,
  trial: /体験|初回/,
  price: /料金|費用|値段/,
  choose: /選び方|選ぶ|比較/,
  new_year: /正月太り/,
  new_life: /新生活/
};

export function themeOf(article) {
  const text = narrow([article.title, article.description, ...(article.keywords || [])].filter(Boolean).join(' '));
  const keys = (table) => Object.keys(table).filter((k) => table[k].test(text));
  return { region: REGION.test(text), services: keys(SERVICES), concerns: keys(CONCERNS) };
}

export function findDuplicateThemes(candidate, history, { updating = '' } = {}) {
  const errors = [], warnings = [];
  const others = history.filter((h) => !(updating && h.slug === updating));
  if (!updating && others.some((h) => h.slug === candidate.slug)) errors.push(`同じslugの記事があります: ${candidate.slug} → 更新案にする（--update ${candidate.slug}）`);
  const a = themeOf(candidate);
  const same = (x, y) => x.length === y.length && x.every((v) => y.includes(v));
  if (a.region && a.services.length) {
    for (const past of others) {
      const b = themeOf(past);
      if (!b.region || !same(a.services, b.services) || !same(a.concerns, b.concerns)) continue;
      errors.push(`同テーマの重複（地域×悩み・条件×サービスが同じ）: ${past.slug}「${past.title}」→ 新規にせず、この記事の更新案にする`);
    }
  }
  const overlap = evaluateArticleOverlap(
    { title: candidate.title, primary_query: candidate.primary_query, description: candidate.description },
    others.filter((h) => h.slug !== candidate.slug)
  );
  for (const m of overlap.matches) errors.push(`同テーマの重複（既存の重複判定）: ${m.duplicate_of_content_id}「${m.duplicate_of_title}」→ 更新案にする`);
  if (!a.region || !(a.services.length || a.concerns.length)) {
    warnings.push('地域語＋悩み／サービス語の型ではありません。全国向けの一般テーマは、集客上の理由を選定理由に記録する。');
  }
  return { errors, warnings };
}

// ---------- 公開済み記事の読み取り ----------
export function parseFrontmatter(markdown) {
  const block = String(markdown).match(/^---\r?\n([\s\S]*?)\r?\n---/);
  const out = { keywords: [] };
  if (!block) return out;
  let list = false;
  for (const line of block[1].split(/\r?\n/)) {
    const item = line.match(/^\s+-\s+(.*)$/);
    if (list && item) { out.keywords.push(item[1].replace(/^"|"$/g, '')); continue; }
    const kv = line.match(/^([a-z_]+):\s*(.*)$/);
    if (!kv) continue;
    list = kv[1] === 'keywords' && !kv[2];
    if (['title', 'slug', 'description', 'primary_query'].includes(kv[1])) out[kv[1]] = kv[2].replace(/^"|"$/g, '');
  }
  return out;
}

// ---------- まとめ ----------
// documents: [{ name, data }]。data はJSONの原稿。title と slug を持つものを記事本体とする。
export function checkDocuments(documents, { facts, history, updating = '', memo, factsText = '' }) {
  const factErrors = [], hoursErrors = [], duplicateErrors = [], warnings = [], used = new Set();
  const rendered = documents.map(({ name, data }) => {
    const out = { ...data };
    for (const field of TEXT_FIELDS) {
      if (typeof data[field] !== 'string') continue;
      const hand = findHandwrittenFacts(data[field]);
      const r = renderFacts(data[field], facts);
      out[field] = r.text;
      r.used.forEach((id) => used.add(id));
      const hours = findHoursContradictions(r.text, { storeField: field === 'title' || field === 'description' ? /通え|営業|予約|ジム/.test(r.text) : false });
      const tag = (m) => `[${name}:${field}] ${m}`;
      factErrors.push(...[...hand.errors, ...r.errors].map(tag));
      hoursErrors.push(...hours.errors.map(tag));
      warnings.push(...[...hand.warnings, ...hours.warnings].map(tag));
    }
    if (Array.isArray(data.keywords)) out.keywords = data.keywords.map((k) => renderFacts(k, facts).text);
    return { name, data: out };
  });
  const article = rendered.find((d) => d.data.title && d.data.slug)?.data;
  if (!article) throw new Error('title と slug を持つ記事ファイルがありません。');
  const dup = findDuplicateThemes(article, history, { updating });
  duplicateErrors.push(...dup.errors);
  warnings.push(...dup.warnings);
  const checks = {
    llmo_facts_match: factErrors.length === 0,
    llmo_no_duplicate_theme: duplicateErrors.length === 0,
    llmo_no_hours_contradiction: hoursErrors.length === 0
  };
  // memo を渡した場合は、根拠メモ・テーマの根拠・冒頭の回答も検査する（CLIでは必須）
  const evidence = memo === undefined ? { checks: {}, errors: [] } : checkEvidence(documents, memo, { facts, factsText });
  Object.assign(checks, evidence.checks);
  return {
    pass: Object.values(checks).every(Boolean), checks,
    errors: [...factErrors, ...duplicateErrors, ...hoursErrors, ...evidence.errors], warnings,
    facts_used: [...used].sort(), rendered
  };
}

// ---------- facts.md とサイトのずれ ----------
export function siteText(source) {
  return String(source)
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, ' ')
    .replace(/<a\b[^>]*href="([^"]*)"[^>]*>/gi, ' $1 ')
    .replace(/<[^>]*>/g, '')
    .normalize('NFKC').replace(/[−–—‐]/g, '-').replace(/[〜~]/g, '~').replace(/\*\*/g, '').replace(/\s+/g, '');
}

export function verifyFacts(facts, readSource) {
  const errors = [];
  for (const f of facts.values()) {
    if (f.status !== '確認済み' || f.match === '-') continue;
    const raw = readSource(f.source);
    if (raw == null) { errors.push(`${f.id}: 出典ファイルがありません ${f.source}`); continue; }
    if (!siteText(raw).includes(siteText(f.match))) errors.push(`${f.id}: ${f.source} に「${f.match}」がありません`);
  }
  return errors;
}

// ---------- 変更ログ ----------
export const LOG_KINDS = ['記事公開', '記事更新', '固定ページ下書き', '固定ページ公開', 'GBP編集', '登録サイト追加', '事実の変更', 'ルール変更', '計測', '固定質問の変更'];

export function changeLogRow({ date, kind, target, summary, basis }) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '')) throw new Error('日付は YYYY-MM-DD で指定します。');
  if (!LOG_KINDS.includes(kind)) throw new Error(`種類は次から選びます: ${LOG_KINDS.join(' / ')}`);
  const cell = (v, label) => {
    const s = String(v || '').replace(/\r?\n/g, ' ').replace(/\|/g, '／').trim();
    if (!s) throw new Error(`${label}が空です。`);
    return s;
  };
  return `| ${date} | ${kind} | ${cell(target, '対象')} | ${cell(summary, '内容')} | ${cell(basis, '根拠（無ければ「仮説」）')} |`;
}
