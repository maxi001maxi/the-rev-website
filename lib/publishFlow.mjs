import {verifyLiveEditorialAsset,editorialQaBindsAsset} from './editorialAssetBytes.mjs';
import {validateEditorialTextQc,editorialProductionProgress} from './editorialProductionRecovery.mjs';
// THE REV. Editorial Console — Phase D: Publish Preflight（共通）
//
// /api/admin/publish-preview と /api/admin/publish の両方から同じ関数を呼び、
// 「Review画面でOKだったからPublishでは省略する」という状態を作らない。
// Publishボタン押下後も、必ずサーバー側でこのPreflightを再実行してから書き込む。

import {
  buildBlogMarkdown,
  canonicalFor,
  contentPathFor,
  publicUrlPathFor,
  validateDraftForPublish,
  isValidSlug
} from './blogMarkdown.mjs';
import { GithubError, checkConnection, getFile, publicGithubConfig } from './githubContent.mjs';
import { IMAGE_RENDER_VERSION, IMAGE_STYLE_TEMPLATE } from './editorialImage.mjs';
import { HYBRID_IMAGE_FORMAT, hybridQaReady } from './editorialHybridImageFormat.mjs';
import { imageQaAccepted } from './editorialSceneGrounding.mjs';
import { evaluateEditorialImageReview } from './editorialImageReviewGate.mjs';

export const CHECK_OK = 'ok';
export const CHECK_ERROR = 'error';
export const CHECK_SKIP = 'skip';

// Editorial target_date is a planning date. Public Blog published/updated dates
// must reflect the actual Human Publish operation in Japan time.
export function jstPublishDate(now = new Date()) {
  const date = now instanceof Date ? now : new Date(now);
  if (Number.isNaN(date.getTime())) throw new TypeError('Invalid publish timestamp');
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Tokyo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).formatToParts(date);
  const part = (type) => parts.find((p) => p.type === type)?.value;
  return `${part('year')}-${part('month')}-${part('day')}`;
}

export function draftWithActualPublishDates(draft, mode, now = new Date()) {
  const actualDate = jstPublishDate(now);
  return {
    ...draft,
    // First publish gets the actual Human Publish date. Updates preserve the
    // original publish date but refresh updated to the actual update date.
    published: mode === 'create' ? actualDate : draft?.published,
    updated: actualDate
  };
}

/**
 * Publish権限（GitHubへの書き込み権限）。
 * Productionでは public.admin_members を正本として判定する。
 * supabase が渡されない単体テスト等では、旧 ADMIN_PUBLISHER_USER_ID を
 * fail-closed fallback として使う。
 */
export async function checkPublisher(user, supabase = null) {
  if (!user?.id) {
    return {
      allowed: false,
      reason: 'not_publisher',
      message: 'このアカウントには記事を公開する権限がありません。'
    };
  }

  if (supabase) {
    const { data, error } = await supabase
      .from('admin_members')
      .select('can_publish,active')
      .eq('user_id', user.id)
      .maybeSingle();

    if (error) {
      return {
        allowed: false,
        reason: 'publisher_check_failed',
        message: '公開権限の確認に失敗しました。'
      };
    }

    if (!data?.active || !data?.can_publish) {
      return {
        allowed: false,
        reason: 'not_publisher',
        message: 'このアカウントには記事を公開する権限がありません。'
      };
    }

    return { allowed: true, reason: null, message: null };
  }

  const configured = (process.env.ADMIN_PUBLISHER_USER_ID || '').trim();
  if (!configured) {
    return {
      allowed: false,
      reason: 'publisher_not_configured',
      message: '公開者設定がないため、公開操作は許可されません。'
    };
  }
  if (user.id !== configured) {
    return {
      allowed: false,
      reason: 'not_publisher',
      message: 'このアカウントには記事を公開する権限がありません。'
    };
  }
  return { allowed: true, reason: null, message: null };
}

function check(id, label, status, message) {
  return { id, label, status, message: message || null };
}

async function publicAssetMatches(publicPath, expectedSize) {
  const path = String(publicPath || '').trim();
  if (!path.startsWith('/assets/') || !Number.isFinite(Number(expectedSize)) || Number(expectedSize) <= 0) {
    return { ok: false, status: null, size: null };
  }
  const base = String(process.env.PRODUCTION_URL || 'https://therev-lab.com').replace(/\/+$/, '');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  timer.unref?.();
  try {
    const res = await fetch(`${base}${path}?rev_asset_check=${Date.now()}`, {
      method: 'GET',
      cache: 'no-store',
      headers: { 'Cache-Control': 'no-cache' },
      signal: controller.signal
    });
    if (!res.ok) return { ok: false, status: res.status, size: null };
    const headerSize = Number(res.headers.get('content-length') || 0);
    if (headerSize > 0) {
      try { await res.body?.cancel(); } catch { /* no-op */ }
      return { ok: headerSize === Number(expectedSize), status: res.status, size: headerSize };
    }
    const bodySize = (await res.arrayBuffer()).byteLength;
    return { ok: bodySize === Number(expectedSize), status: res.status, size: bodySize };
  } catch {
    return { ok: false, status: null, size: null };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Publish前の検査をまとめて実行する。
 * GitHubへの書き込みは一切行わない（読み取りのみ）。
 */
export async function runPreflight({ supabase, user, articleId, now = new Date(), actor = 'human' }) {
  const checks = [];
  const githubConfig = publicGithubConfig();
  let blocker = null;
  const automationActor = actor === 'automation';

  // Authentication / publisher authorization are actor-specific. All article,
  // image, GitHub and production checks below are shared verbatim between the
  // Review UI, final Publish, and the Editorial automation.
  let publisher;
  if (automationActor) {
    checks.push(check('auth', '認証', CHECK_SKIP, 'Editorial Bridgeのサーバー間認証で実行しています。'));
    checks.push(check('publisher', 'Publisher権限', CHECK_SKIP, '自動化は公開しません。Human Publish時に権限を再確認します。'));
    publisher = { allowed: true, reason: null, message: null };
  } else {
    // --- 1. 認証（ここへ来ている時点で認証済み） ---
    checks.push(check('auth', '認証', CHECK_OK, `ログイン中：${user?.email || user?.id || '不明'}`));

    // --- 2. Publisher権限 ---
    publisher = await checkPublisher(user, supabase);
    if (publisher.allowed) {
      checks.push(check('publisher', 'Publisher権限', CHECK_OK, '公開権限があります。'));
    } else {
      checks.push(check('publisher', 'Publisher権限', CHECK_ERROR, publisher.message));
      blocker = blocker || { code: publisher.reason, status: 403, message: publisher.message };
    }
  }

  // --- 3. Draft存在 ---
  const { data: draft, error: dbError } = await supabase
    .from('admin_article_drafts')
    .select('*')
    .eq('id', articleId)
    .maybeSingle();

  if (dbError) {
    checks.push(check('draft', 'Draft存在', CHECK_ERROR, '下書きの取得に失敗しました。'));
    return {
      ok: false, mode: null, checks, draft: null, markdown: null,
      targetPath: null, publicUrl: null, canonical: null, github: githubConfig,
      blocker: { code: 'db_error', status: 500, message: '下書きの取得に失敗しました。' }
    };
  }
  if (!draft) {
    checks.push(check('draft', 'Draft存在', CHECK_ERROR, '対象の下書きが見つかりません。'));
    return {
      ok: false, mode: null, checks, draft: null, markdown: null,
      targetPath: null, publicUrl: null, canonical: null, github: githubConfig,
      blocker: { code: 'not_found', status: 404, message: '対象の下書きが見つかりません。' }
    };
  }
  checks.push(check('draft', 'Draft存在', CHECK_OK, '下書きを読み込みました。'));

  const mode = draft.source_path ? 'update' : 'create';
  const publishDraft = draftWithActualPublishDates(draft, mode, now);

  // --- 4. 必須項目 / 5. slug形式 ---
  const validationErrors = validateDraftForPublish(publishDraft);
  const slugErrors = validationErrors.filter((m) => m.startsWith('Slug '));
  const fieldErrors = validationErrors.filter((m) => !m.startsWith('Slug '));

  if (fieldErrors.length) {
    checks.push(check('required', '必須項目', CHECK_ERROR, fieldErrors.join(' ')));
    blocker = blocker || { code: 'validation_error', status: 422, message: fieldErrors.join(' ') };
  } else {
    checks.push(check('required', '必須項目', CHECK_OK, '必要な項目はすべて入力されています。'));
  }

  if (slugErrors.length || !isValidSlug(draft.slug || '')) {
    const msg = slugErrors[0] || 'Slug は半角英数字とハイフン（a-z 0-9 -）のみ使用できます。';
    checks.push(check('slug_format', 'Slug形式', CHECK_ERROR, msg));
    blocker = blocker || { code: 'validation_error', status: 422, message: msg };
  } else {
    checks.push(check('slug_format', 'Slug形式', CHECK_OK, `/blog/${draft.slug}/ として公開されます。`));
  }

  // --- Phase 10 v2: Editorial AI-managed articles require final designed images.
  // A path string alone is insufficient because an older plain-photo asset can
  // exist at the same filename.
  const editorialManaged = draft.editorial_source === 'the-rev-editorial-ai' || Boolean(draft.editorial_content_id);
  if(draft.editorial_content_id && draft.editorial_source!=='the-rev-editorial-ai'){
    checks.push(check('editorial_identity','Editorial制作元',CHECK_ERROR,'記事IDはEditorial AIですが、制作元属性が不足または不一致です。'));
    blocker=blocker||{code:'editorial_identity_missing',status:409,message:'制作元を照合してください。手動記事扱いで品質検査を省略できません。'};
  }
  if (editorialManaged) {
    const textProof=draft.image_qa?.editorial_text_qc;
    if(textProof || draft.image_qa?.independent_qc_pass===false || draft.image_qa?.bridge_synced===false){
      const textQc=validateEditorialTextQc(draft.body_markdown,textProof,{contentId:draft.editorial_content_id});
      checks.push(check('independent_text_qc','本文の独立QC',textQc.pass?CHECK_OK:CHECK_ERROR,
        textQc.pass?'現在の本文と独立QC証拠が一致しています。':'本文QCの未合格・証拠不足・原稿ハッシュ不一致: '+textQc.missing.join(', ')));
      if(!textQc.pass)blocker=blocker||{code:'independent_text_qc_required',status:409,message:'本文の独立QCを再確認してください。'};
    }
    const versionedThumb = typeof draft.thumbnail === 'string' && draft.image_asset_version && draft.thumbnail.includes(`-${draft.image_asset_version}.jpg`);
    const versionedOg = typeof draft.og_image === 'string' && draft.image_asset_version && draft.og_image.includes(`-${draft.image_asset_version}.jpg`);
    const commonImageReady =
      draft.image_status === 'READY' &&
      draft.image_asset_ready === true &&
      draft.image_style_template === IMAGE_STYLE_TEMPLATE &&
      Boolean(String(draft.image_headline_short || '').trim()) &&
      Boolean(String(draft.image_qa_report_path || '').trim()) &&
      versionedThumb &&
      versionedOg &&
      imageQaAccepted(draft.image_qa) &&
      Number(draft.image_qa?.series_consistency || 0) >= 8 &&
      Number(draft.image_qa?.article_visual_relevance || 0) >= 8;

    const sourceLockReady =
      commonImageReady &&
      draft.image_render_version === IMAGE_RENDER_VERSION &&
      String(draft.image_strategy || '').startsWith('reference-v2-source-lock-') &&
      Number(draft.image_qa?.source_identity_preservation || 0) >= 9 &&
      draft.image_qa?.invented_people_or_objects === false &&
      draft.image_qa?.source_photo_changed_materially === false;

    const imageReview = evaluateEditorialImageReview({ draft, qa: draft.image_qa || {} });

    checks.push(check(
      'image_review_gate',
      '画像Review Gate',
      imageReview.ok ? CHECK_OK : CHECK_ERROR,
      imageReview.ok
        ? `${imageReview.mode} / trainer absent / generated customer / recent-4 reuse check PASS。`
        : imageReview.errors.join(' ')
    ));

    if (!imageReview.ok) {
      const gateMessage = `画像Review Gate未通過: ${imageReview.errors.join(' ')}`;
      blocker = blocker || { code: 'image_review_gate_failed', status: 409, message: gateMessage };
    }

    const hybridReady =
      commonImageReady &&
      hybridQaReady(draft) &&
      imageReview.ok;

    // V2.4 policy: new/re-reviewed Editorial AI articles are publishable only
    // through the generated Hybrid route. Source-lock remains diagnostic only.
    const sourceLockReviewReady = false;
    const imageReady = hybridReady;

    if (imageReady) {
      const modeLabel = `GPT Image hybrid / ${HYBRID_IMAGE_FORMAT.policyRevision} / ${HYBRID_IMAGE_FORMAT.layoutTemplateId} / generated customer + real THE REV. environment`;
      checks.push(check(
        'image_release',
        '記事画像',
        CHECK_OK,
        `旧5記事参照 ${IMAGE_STYLE_TEMPLATE} / ${modeLabel} / Brand QA PASS。`
      ));
    } else {
      const msg = '記事画像の公開QCが未完了です。Hybrid生成、トレーナー不在、顧客のみ/人物なし、THE REV.実背景、直近4記事との画像・背景重複なし、versioned Thumbnail / OGP、ブランドQCをすべて満たすまで公開できません。';
      checks.push(check('image_release', '記事画像', CHECK_ERROR, msg));
      blocker = blocker || { code: 'image_not_ready', status: 409, message: msg };
    }
  } else {
    checks.push(check('image_release', '記事画像', CHECK_OK, '手動記事の画像パスを確認しました。'));
  }

  const targetPath = draft.source_path || (isValidSlug(draft.slug || '') ? contentPathFor(draft.slug) : null);
  const publicUrl = isValidSlug(draft.slug || '') ? publicUrlPathFor(draft.slug) : null;

  // --- 公開済み記事のslug変更が起きていないか（DB側の保険） ---
  if (mode === 'update' && isValidSlug(draft.slug || '') && draft.source_path !== contentPathFor(draft.slug)) {
    const msg = `公開済み記事のSlugが変更されています（公開時: ${draft.source_path}）。Phase Dではslug変更に対応していません。`;
    checks.push(check('slug_locked', 'Slug固定', CHECK_ERROR, msg));
    blocker = blocker || { code: 'slug_locked', status: 409, message: msg };
  }

  const markdown = fieldErrors.length || slugErrors.length ? null : buildBlogMarkdown(publishDraft);

  // --- 6〜9. GitHub側の確認 ---
  let githubCurrentSha = null;
  let githubHtmlUrl = null;

  // Publisher権限がない場合はGitHubへ一切アクセスしない（トークンを使わない）。
  if (!publisher.allowed) {
    checks.push(check('github_connection', 'GitHub接続', CHECK_SKIP, 'Publisher権限がないため確認をスキップしました。'));
    checks.push(check('github_target', mode === 'create' ? 'GitHub上のslug衝突' : 'GitHub上の記事', CHECK_SKIP, '確認をスキップしました。'));
    checks.push(check('source_sync', 'source_path / source_sha', CHECK_SKIP, '確認をスキップしました。'));
    return finish();
  }

  try {
    const conn = await checkConnection();
    checks.push(check('github_connection', 'GitHub接続', CHECK_OK, `${conn.repo} @ ${conn.branch} へ接続できました。`));

    if (editorialManaged && !blocker) {
      const toRepoPath = (value) => {
        const s = String(value || '').trim();
        return s.startsWith('/') && !s.startsWith('//') ? s.slice(1) : null;
      };
      const paths = [draft.thumbnail, draft.og_image, draft.gbp_image];
      if (paths.some(p=>!toRepoPath(p))) {
        checks.push(check('image_assets','画像3形式',CHECK_ERROR,'Thumbnail / OGP / GBP の管理パスが必要です。'));
        blocker ||= {code:'image_asset_missing',status:409,message:'画像3形式のパスが不足しています。'};
      } else {
        const files = await Promise.all(paths.map(p=>getFile(toRepoPath(p))));
        const complete=files.every((f,i)=>f.exists && f.sha256 && editorialQaBindsAsset(draft.image_qa,['thumbnail','og','gbp'][i],f));
        checks.push(check('image_assets','画像3形式',complete?CHECK_OK:CHECK_ERROR,complete?'GitHubの3画像を確認しました。':'GitHubの3画像またはハッシュが不足しています。'));
        if (!complete) blocker ||= {code:'image_asset_missing',status:409,message:'画像ファイル不足。生成済み成果物を保持し、同期から再開してください。'};
        else {
          const matches=await Promise.all(paths.map((p,i)=>verifyLiveEditorialAsset(p,files[i])));
          const live=matches.every(Boolean);
          checks.push(check('image_live','本番画像反映',live?CHECK_OK:CHECK_ERROR,live?'XserverとGitHubの3画像SHA256一致。':'XserverとGitHubの3画像の内容が一致していません。'));
          if (!live) blocker ||= {code:'image_live_not_ready',status:409,message:'Xserverの画像内容が未検証です。配信・照合から再開してください。'};
        }
      }
    }

    if (!targetPath) {
      checks.push(check('github_target', 'GitHub上の記事', CHECK_ERROR, 'Slugが不正なため書き込み先を決定できません。'));
      checks.push(check('source_sync', 'source_path / source_sha', CHECK_SKIP, '確認をスキップしました。'));
      return finish();
    }

    const file = await getFile(targetPath);
    githubCurrentSha = file.exists ? file.sha : null;
    githubHtmlUrl = file.exists ? file.htmlUrl : null;

    if (mode === 'create') {
      if (file.exists) {
        const msg = `GitHubに ${targetPath} がすでに存在します。別のSlugを使用してください。`;
        checks.push(check('github_target', 'GitHub上のslug衝突', CHECK_ERROR, msg));
        blocker = blocker || { code: 'slug_exists_on_github', status: 409, message: msg };
      } else {
        checks.push(check('github_target', 'GitHub上のslug衝突', CHECK_OK, `${targetPath} は未使用です（新規作成）。`));
      }
      checks.push(check('source_sync', 'source_path / source_sha', CHECK_OK, '新規公開のため未設定です（公開成功後に保存されます）。'));
    } else {
      if (!file.exists) {
        const msg = `GitHub上に ${targetPath} が見つかりません。別経路で削除・移動された可能性があります。`;
        checks.push(check('github_target', 'GitHub上の記事', CHECK_ERROR, msg));
        blocker = blocker || { code: 'source_conflict', status: 409, message: msg };
        checks.push(check('source_sync', 'source_path / source_sha', CHECK_ERROR, 'GitHub側のファイルが存在しないため照合できません。'));
      } else {
        checks.push(check('github_target', 'GitHub上の記事', CHECK_OK, `${targetPath} を更新します。`));
        if (!draft.source_sha) {
          const msg = 'source_sha が保存されていないため、上書きの安全性を確認できません。';
          checks.push(check('source_sync', 'source_path / source_sha', CHECK_ERROR, msg));
          blocker = blocker || { code: 'source_conflict', status: 409, message: msg };
        } else if (draft.source_sha !== githubCurrentSha) {
          const msg = 'GitHub側の記事が別経路で変更されています。Adminからの上書きはできません。';
          checks.push(check('source_sync', 'source_path / source_sha', CHECK_ERROR, msg));
          blocker = blocker || { code: 'source_conflict', status: 409, message: msg };
        } else {
          checks.push(check('source_sync', 'source_path / source_sha', CHECK_OK, `SHA一致（${String(githubCurrentSha).slice(0, 7)}）。安全に更新できます。`));
        }
      }
    }
  } catch (e) {
    if (e instanceof GithubError) {
      checks.push(check('github_connection', 'GitHub接続', CHECK_ERROR, e.message));
      checks.push(check('github_target', 'GitHub上の記事', CHECK_SKIP, 'GitHubへ接続できないため確認できません。'));
      checks.push(check('source_sync', 'source_path / source_sha', CHECK_SKIP, 'GitHubへ接続できないため確認できません。'));
      blocker = blocker || { code: e.code, status: e.status, message: e.message };
    } else {
      throw e;
    }
  }

  return finish();

  function finish() {
    const ok = !blocker && checks.every((c) => c.status !== CHECK_ERROR);
    return {
      ok,
      mode,
      checks,
      draft: draft || null,
      publishDraft,
      markdown,
      targetPath,
      publicUrl,
      canonical: draft && isValidSlug(draft.slug || '') ? (draft.canonical || canonicalFor(draft.slug)) : null,
      github: { ...githubConfig, currentSha: githubCurrentSha, htmlUrl: githubHtmlUrl },
      production_recovery: editorialManaged ? editorialProductionProgress(draft,{ok}) : null,
      blocker
    };
  }
}

/** Review画面へ返す用に、Draftから必要な項目だけを取り出す（body_markdownは別途返す）。 */
export function draftSummary(draft) {
  if (!draft) return null;
  return {
    id: draft.id,
    title: draft.title,
    slug: draft.slug,
    description: draft.description,
    category: draft.category,
    category_label: draft.category_label,
    author: draft.author,
    author_role: draft.author_role,
    published: draft.published,
    updated: draft.updated,
    thumbnail: draft.thumbnail,
    og_image: draft.og_image,
    cta_type: draft.cta_type,
    keywords: draft.keywords || [],
    featured: draft.featured,
    noindex: draft.noindex,
    canonical: draft.canonical,
    status: draft.status,
    source_path: draft.source_path,
    source_sha: draft.source_sha,
    body_markdown: draft.body_markdown,
    updated_at: draft.updated_at,
    editorial_source: draft.editorial_source,
    image_status: draft.image_status,
    image_render_version: draft.image_render_version,
    image_strategy: draft.image_strategy,
    image_source_path: draft.image_source_path,
    image_asset_ready: draft.image_asset_ready,
    image_checked_at: draft.image_checked_at,
    image_qa: draft.image_qa,
    image_attempts: draft.image_attempts,
    image_style_template: draft.image_style_template,
    image_headline_short: draft.image_headline_short,
    image_category_label: draft.image_category_label,
    image_series_label: draft.image_series_label,
    image_asset_version: draft.image_asset_version,
    image_job_path: draft.image_job_path,
    image_qa_report_path: draft.image_qa_report_path,
    image_generation_model: draft.image_generation_model,
    image_qa_model: draft.image_qa_model,
    image_brand_qa_score: draft.image_brand_qa_score,
    gbp_image: draft.gbp_image,
    gbp_image_status: draft.gbp_image_status,
    gbp_image_checked_at: draft.gbp_image_checked_at,
    gbp_image_qa: draft.gbp_image_qa,
    gbp_image_asset_version: draft.gbp_image_asset_version,
    gbp_image_last_error: draft.gbp_image_last_error,
    gbp_image_attempts: draft.gbp_image_attempts
  };
}


/**
 * Canonical Review readiness adapter.
 * GAS/Supervisor must consume this result instead of rebuilding QC rules.
 */
export function readinessFromPreflight(preflight) {
  const errors = Array.isArray(preflight?.checks)
    ? preflight.checks.filter((item) => item?.status === CHECK_ERROR)
    : [];
  const ready = preflight?.ok === true && errors.length === 0;
  return {
    ready,
    reason: ready
      ? null
      : `CANONICAL_PREFLIGHT_BLOCKED:${errors.map((item) => item.id).join(',') || preflight?.blocker?.code || 'unknown'}`,
    failed_check_ids: errors.map((item) => item.id),
    blocker: preflight?.blocker || null
  };
}
