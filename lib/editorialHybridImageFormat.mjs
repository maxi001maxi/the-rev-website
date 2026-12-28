import {editorialAssetRejected} from './editorialRejectedAsset.mjs';
import { SCENE_PLAUSIBILITY_VERSION, scenePlausibilityPass } from './editorialScenePlausibility.mjs';
import { sceneGroundingRequired, sceneGroundingPass, imageQaAccepted, ownerAdoptedView } from './editorialSceneGrounding.mjs';
import { r7OwnerApprovedDistinctSceneReuse } from './editorialR7ApprovedReuse.mjs';
import {routeBQaReuse} from './editorialOct18RouteB.mjs';
import { typographyAcceptanceRequired, typographyAcceptancePass } from './editorialThumbnailTypography.mjs';
// THE REV. Editorial AI — Reference V2.3 Hybrid engine + V2.4 thumbnail policy
//
// This module is the code-level contract for the image style approved on
// 2026-09-19. It intentionally describes a design grammar, not a rigid
// coordinate template: GPT Image can create the editorial composition, while
// the environment must remain recognizably THE REV. and no unknown trainer may
// be invented.

export const SEMANTIC_QC_CUTOVER = '2026-09-26T00:00:00.000Z';

export const HYBRID_IMAGE_FORMAT = Object.freeze({
  id: 'rev-column-reference-v2.3-hybrid',
  policyRevision: 'editorial-thumbnail-v2.4',
  layoutTemplateId: 'rev-column-v24-fixed-overlay-v1',
  designRevision: 'editorial-thumbnail-v2.6-human-first',
  defaultLayoutVariant: 'human-first-v1',
  layoutVariants: Object.freeze({
    legacy: 'legacy-v24',
    impact: 'impact-v1',
    humanFirst: 'human-first-v1'
  }),
  status: 'ACTIVE_STANDARD',
  activationMode: 'github-actions-auto-operator-v1',
  fallbackBeforeHybridReady: 'reference-v2.2-source-lock',
  jobTemplatePath: 'editorial/hybrid-image-jobs/_template.json',
  validatorScript: 'scripts/validate-hybrid-image-jobs.mjs',
  strategy: 'reference-v2-gpt-image-hybrid-drive-source',
  styleTemplate: 'rev-column-reference-v2',
  generationModel: 'gpt-image-hybrid',
  qaModel: 'gpt-5.6-sol-visual-qc',
  driveRootFolderId: '1I2qrLVBSlnC035b6U6z76dtyHXNc-6iG',
  sourceSelectionPolicy: 'relevance-first-lineage-recency-v2',
  recentReferenceWindow: 4,
  recentThumbnailCopyWindow: 25,
  publishBoundary: 'REVIEW_AND_PUBLISH',
  designReferenceAssets: Object.freeze([
    'assets/images/blog/thumb-after-work-tired-strength-training-reference-v23-hybrid-4387-75.jpg',
    'assets/images/blog/thumb-no-time-for-gym-starting-friction-reference-v23-hybrid-3978-20.jpg'
  ]),
  output: Object.freeze({
    thumbnail: Object.freeze({ width: 1200, height: 675, ratio: '16:9' }),
    ogp: Object.freeze({ width: 1200, height: 630, ratio: '1.91:1' }),
    gbp: Object.freeze({ width: 1200, height: 900, ratio: '4:3' })
  }),
  sourcePolicy: Object.freeze({
    scope: 'specified-drive-root-only',
    staticImageAllowed: true,
    videoFrameAllowed: true,
    fullDriveSearchAllowed: false,
    preferArticleRelevance: true,
    preferNeverUsedWithinEqualRelevance: true,
    avoidRecentReuseWithinEqualRelevance: true
  }),
  generationPolicy: Object.freeze({
    realTheRevEnvironmentRequired: true,
    generatedCustomerAllowed: true,
    generatedCustomerRequired: true,
    defaultGeneratedCustomerCount: 1,
    maxGeneratedCustomerCount: 1,
    trainerPresentForbidden: true,
    unknownTrainerForbidden: true,
    nonCustomerPeopleForbidden: true,
    customerOnlyOrNoPeopleRequired: true,
    facilityOnlyThumbnailForbidden: true,
    fixedOverlayRequired: true,
    hybridGenerationRequiredByDefault: true,
    fakeGymEnvironmentForbidden: true,
    sceneAwareIntegrationRequiredForExercise: true,
    isolatedPersonCutoutCompositeForbiddenForExercise: true,
    preferredHighMotionModelClass: 'FLUX Kontext/Pro or equivalent scene-aware photoreal editor',
    unavailableHighMotionProviderPolicy: 'simplify scene or keep PREPARING; never silently accept a cutout composite',
    backgroundTreatmentAllowed: Object.freeze([
      'crop',
      'resize',
      'soften',
      'blur',
      'depth-adjustment',
      'lighting-harmonization',
      'editorial-color-grading'
    ]),
    rule: 'THE REV.の実素材を空間の正本として使う。人物生成は顧客役のみ許可し、未知のトレーナー・スタッフ・第三者は生成しない。背景は実素材の構造がTHE REV.として認識できる範囲でぼかし・柔らかさ・奥行き調整を許可する。全身のトレーニング動作を入れる場合は人物切り抜き貼付ではなくscene-awareな生成/編集を必須とし、縮尺・遠近・床接地・影・光・器具との接触が自然に成立しない画像は採用しない。高難度動作はFLUX Kontext/Pro等のscene-aware photoreal editorを優先し、利用できない場合は静的な場面へ簡略化するかPREPARINGで止める。'
  }),
  designGrammar: Object.freeze({
    mode: 'fixed-editorial-overlay-flexible-scene',
    intent: 'V2.6 Human Firstでは人物をサムネイルの主役にし、THE REV.実背景は場所が分かる程度に残しながら軽くぼかして引き立て役へ下げる。人物の表情・行動と記事固有の意味を最優先し、文字は決定論的Overlayで大きく正確に合成する。',
    requirements: Object.freeze([
      '実THE REV.背景を視覚的なアンカーにする',
      '写真をただ貼るだけでなく、余白・タイポグラフィ・写真処理を一体設計する',
      '記事タイトル丸写しではなく短いEditorial Copyを使う',
      'TRAINING / HEALTH等のカテゴリとCOLUMN番号を小さく整然と配置する',
      '生成顧客は必須かつ1人だけ。複数人物は使わない',
      '男性・女性の顧客表現を直近履歴を見ながら偏らせず交互に近い形で使う',
      '人物は視覚的注意の約60〜70%を担い、顔・表情・記事に合った行動が一覧サイズでも読み取れる',
      'THE REV.背景はブランドアンカーが分かる程度に残し、浅い被写界深度または自然なsoft blurで人物より一段弱くする',
      '背景の細部再現を主目的にしない。実レイアウトとの微細な差を目立たせるほど背景をシャープに作り込まない',
      'トレーナー・スタッフ・コーチ風人物は出さない',
      '施設だけの完成サムネイルは禁止',
      '人物情景は記事ごとに変えてよいが、文字・ラベル・余白は固定Overlayへ寄せる',
      '写真の存在感と文字の可読性を両立する',
      '写真はThumbnail面積の過半を視覚的に占め、THE REV.実空間と顧客行動が一覧サイズでも判別できる',
      '見出しは一覧カードへ縮小した状態でも一読できるサイズを確保し、小さなキャプションのように見せない',
      '余白は量ではなく意図で評価し、意味のない広い空白を作らない',
      '全身運動を描く場合、受付・通路ではなく実際のトレーニングエリアとして意味が通る位置に人物を置く',
      '人物の縮尺、カメラ遠近、足裏の床接地、接触影、光源方向、器具との接触を一枚の写真として自然に一致させる',
      '人物だけを後貼りしたステッカー/切り抜き合成に見える画像は禁止する'
    ])
  }),
  qc: Object.freeze({
    minSeriesConsistency: 8,
    minEditorialQuality: 8,
    minTypographyHarmony: 8,
    minNegativeSpace: 8,
    minPhotoTreatment: 8,
    minArticleVisualRelevance: 8,
    minMainClaimVisualization: 8,
    minHumanSubjectProminence: 8,
    minHumanVisualAttentionShare: 58,
    maxHumanVisualAttentionShare: 75,
    requireFaceExpressionReadable: true,
    requireBackgroundSecondaryPass: true,
    requireBackgroundSoftBlurPass: true,
    requireTheRevAnchorVisible: true,
    requireCustomerPresentationMatchesPlan: true,
    requireArticleThemeInferableWithoutTitle: true,
    requireSceneActionArticleSpecific: true,
    requireGenericPassivePoseWithoutArticleReasonFalse: true,
    minRevEnvironmentConsistency: 8,
    minBrandSpaceAuthenticity: 8,
    realismQcVersion: 'v1',
    minHumanEnvironmentIntegration: 8,
    minPerspectiveScaleConsistency: 8,
    minGroundContactShadowConsistency: 8,
    minLightingConsistency: 8,
    minAnatomyPoseRealism: 8,
    requireNoCutoutOrStickerLook: true,
    requireLocationSemanticsPass: true,
    requireExercisePosePlausible: true,
    requireManualVisualRejectionFalse: true,
    requireSourceMaterialScopePass: true,
    requireTrainerAbsent: true,
    requireUnknownTrainerAbsent: true,
    requireNonCustomerPeopleAbsent: true,
    requireCustomerOnlyOrNoPeople: true,
    requireGeneratedCustomerPresent: true,
    minGeneratedCustomerCount: 1,
    maxGeneratedCustomerCount: 1,
    requireFacilityOnlyThumbnailFalse: true,
    requireFixedOverlayLayout: true,
    requireRealTheRevBackground: true,
    requireBackgroundSourceRecorded: true,
    requireBackgroundSelectionReasonRecorded: true,
    requireImageGenerationUsed: true,
    requireRecentSimilarityCheck: true,
    requireNoRecentImageReuse: true,
    requireNoRecentBackgroundReuse: true,
    requireNoTrainerPhotoReuse: true,
    recentSimilarityWindow: 4,
    requireExpectedCopyPresent: true,
    requireCopyLegible: true,
    requireNotTooPromotional: true
  }),
  acceptedReferences: Object.freeze([
    Object.freeze({
      slug: 'after-work-tired-strength-training',
      assetVersion: 'reference-v23-hybrid-4387-75',
      thumbnail: 'assets/images/blog/thumb-after-work-tired-strength-training-reference-v23-hybrid-4387-75.jpg',
      ogp: 'assets/images/blog/og/og-after-work-tired-strength-training-reference-v23-hybrid-4387-75.jpg',
      backgroundOrigin: 'IMG_4387.MOV',
      backgroundFrameRatio: 0.75
    }),
    Object.freeze({
      slug: 'no-time-for-gym-starting-friction',
      assetVersion: 'reference-v23-hybrid-3978-20',
      thumbnail: 'assets/images/blog/thumb-no-time-for-gym-starting-friction-reference-v23-hybrid-3978-20.jpg',
      ogp: 'assets/images/blog/og/og-no-time-for-gym-starting-friction-reference-v23-hybrid-3978-20.jpg',
      backgroundOrigin: 'IMG_3978.MOV',
      backgroundFrameRatio: 0.2
    })
  ])
});

function clean(value) {
  return String(value ?? '').trim();
}

function slugSafe(value) {
  return clean(value).toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^-+|-+$/g, '');
}

export function isHybridImageFormat(draft) {
  return (
    clean(draft?.image_render_version) === HYBRID_IMAGE_FORMAT.id &&
    clean(draft?.image_strategy) === HYBRID_IMAGE_FORMAT.strategy
  );
}

export function hybridQaReady(draft, recordedQa = draft?.image_qa) {
  const qa = ownerAdoptedView(recordedQa);
  if (editorialAssetRejected(draft,qa) || !isHybridImageFormat(draft) || !qa || !imageQaAccepted(qa)) return false;
  if (sceneGroundingRequired({...qa,asset_version:draft?.image_asset_version || qa.asset_version}) && !sceneGroundingPass(qa)) return false;
  return (
    (!typographyAcceptanceRequired(qa) || typographyAcceptancePass(qa)) &&
    Number(qa.series_consistency || 0) >= HYBRID_IMAGE_FORMAT.qc.minSeriesConsistency &&
    Number(qa.editorial_quality || 0) >= HYBRID_IMAGE_FORMAT.qc.minEditorialQuality &&
    Number(qa.typography_harmony || 0) >= HYBRID_IMAGE_FORMAT.qc.minTypographyHarmony &&
    Number(qa.negative_space || 0) >= HYBRID_IMAGE_FORMAT.qc.minNegativeSpace &&
    Number(qa.photo_treatment || 0) >= HYBRID_IMAGE_FORMAT.qc.minPhotoTreatment &&
    Number(qa.article_visual_relevance || 0) >= HYBRID_IMAGE_FORMAT.qc.minArticleVisualRelevance &&
    (
      clean(qa.design_revision) !== HYBRID_IMAGE_FORMAT.designRevision ||
      (
        Number(qa.human_subject_prominence || 0) >= HYBRID_IMAGE_FORMAT.qc.minHumanSubjectProminence &&
        Number(qa.human_visual_attention_share || 0) >= HYBRID_IMAGE_FORMAT.qc.minHumanVisualAttentionShare &&
        Number(qa.human_visual_attention_share || 0) <= HYBRID_IMAGE_FORMAT.qc.maxHumanVisualAttentionShare &&
        qa.face_expression_readable === HYBRID_IMAGE_FORMAT.qc.requireFaceExpressionReadable &&
        qa.background_secondary_pass === HYBRID_IMAGE_FORMAT.qc.requireBackgroundSecondaryPass &&
        qa.background_soft_blur_pass === HYBRID_IMAGE_FORMAT.qc.requireBackgroundSoftBlurPass &&
        qa.the_rev_anchor_visible === HYBRID_IMAGE_FORMAT.qc.requireTheRevAnchorVisible &&
        qa.customer_presentation_matches_plan === HYBRID_IMAGE_FORMAT.qc.requireCustomerPresentationMatchesPlan &&
        Number(qa.generated_customer_count) === 1
      )
    ) &&
    (
      !(
        Number.isFinite(Date.parse(clean(qa.checked_at))) &&
        Date.parse(clean(qa.checked_at)) >= Date.parse(SEMANTIC_QC_CUTOVER)
      ) ||
      (
        (qa.scene_plausibility_version === SCENE_PLAUSIBILITY_VERSION
          ? scenePlausibilityPass(qa)
          : Number(qa.main_claim_visualization || 0) >= HYBRID_IMAGE_FORMAT.qc.minMainClaimVisualization && qa.article_theme_inferable_without_title === HYBRID_IMAGE_FORMAT.qc.requireArticleThemeInferableWithoutTitle) &&
        qa.scene_action_has_article_specific_meaning === HYBRID_IMAGE_FORMAT.qc.requireSceneActionArticleSpecific &&
        qa.generic_passive_pose_without_article_reason === false
      )
    ) &&
    Number(qa.rev_environment_consistency || 0) >= HYBRID_IMAGE_FORMAT.qc.minRevEnvironmentConsistency &&
    Number(qa.brand_space_authenticity || 0) >= HYBRID_IMAGE_FORMAT.qc.minBrandSpaceAuthenticity &&
    qa.manual_visual_rejection !== true &&
    (
      clean(qa.realism_qc_version) !== HYBRID_IMAGE_FORMAT.qc.realismQcVersion ||
      (
        Number(qa.human_environment_integration || 0) >= HYBRID_IMAGE_FORMAT.qc.minHumanEnvironmentIntegration &&
        Number(qa.perspective_scale_consistency || 0) >= HYBRID_IMAGE_FORMAT.qc.minPerspectiveScaleConsistency &&
        Number(qa.ground_contact_shadow_consistency || 0) >= HYBRID_IMAGE_FORMAT.qc.minGroundContactShadowConsistency &&
        Number(qa.lighting_consistency || 0) >= HYBRID_IMAGE_FORMAT.qc.minLightingConsistency &&
        Number(qa.anatomy_pose_realism || 0) >= HYBRID_IMAGE_FORMAT.qc.minAnatomyPoseRealism &&
        qa.no_cutout_or_sticker_look === HYBRID_IMAGE_FORMAT.qc.requireNoCutoutOrStickerLook &&
        qa.location_semantics_pass === HYBRID_IMAGE_FORMAT.qc.requireLocationSemanticsPass &&
        qa.exercise_pose_plausible === HYBRID_IMAGE_FORMAT.qc.requireExercisePosePlausible
      )
    ) &&
    qa.source_material_scope_pass === HYBRID_IMAGE_FORMAT.qc.requireSourceMaterialScopePass &&
    qa.trainer_present === false &&
    qa.unknown_trainer_present === false &&
    qa.non_customer_people_present === false &&
    qa.customer_only_or_no_people === true &&
    (
      HYBRID_IMAGE_FORMAT.acceptedReferences.some((ref) =>
        ref.assetVersion === clean(draft?.image_asset_version || qa.asset_version)
      ) ||
      (
        qa.generated_customer_present === true &&
        Number.isInteger(Number(qa.generated_customer_count)) &&
        Number(qa.generated_customer_count) >= HYBRID_IMAGE_FORMAT.qc.minGeneratedCustomerCount &&
        Number(qa.generated_customer_count) <= HYBRID_IMAGE_FORMAT.qc.maxGeneratedCustomerCount &&
        qa.facility_only_thumbnail === false &&
        qa.fixed_overlay_layout_confirmed === true &&
        clean(qa.layout_template_id) === HYBRID_IMAGE_FORMAT.layoutTemplateId &&
        clean(qa.policy_revision) === HYBRID_IMAGE_FORMAT.policyRevision
      )
    ) &&
    qa.real_the_rev_background_confirmed === true &&
    qa.background_source_recorded === true &&
    qa.background_selection_reason_recorded === true &&
    qa.image_generation_used === true &&
    qa.fallback_used === false &&
    qa.recent_similarity_check_pass === true &&
    qa.same_image_as_recent_articles === false &&
    (
      qa.same_background_as_recent_articles === false ||
      r7OwnerApprovedDistinctSceneReuse(draft, qa) ||
      routeBQaReuse(draft, qa) ||
      (
        qa.background_reuse_relevance_exception === true &&
        qa.recent_reference_guard?.repeated_due_to_relevance === true &&
        Number(qa.recent_reference_guard?.repeat_distance) >= 3 &&
        Array.isArray(qa.recent_reference_guard?.required_equipment) &&
        qa.recent_reference_guard.required_equipment.length > 0
      )
    ) &&
    qa.trainer_photo_reused === false &&
    Number(qa.recent_similarity_window || 0) >= HYBRID_IMAGE_FORMAT.qc.recentSimilarityWindow &&
    (
      !clean(draft?.gbp_image_asset_version) ||
      (
        qa.gbp_image_required === true &&
        qa.gbp_aspect_ratio_pass === true &&
        qa.gbp_safe_area_pass === true &&
        qa.gbp_copy_legible === true
      )
    ) &&
    qa.expected_copy_present === HYBRID_IMAGE_FORMAT.qc.requireExpectedCopyPresent &&
    qa.copy_legible === HYBRID_IMAGE_FORMAT.qc.requireCopyLegible &&
    qa.too_promotional === false
  );
}

export function shouldPreserveHybridImageOnEditorialSync(existingDraft, incoming = {}) {
  if (
    !existingDraft ||
    existingDraft.image_status !== 'READY' ||
    existingDraft.image_asset_ready !== true ||
    !hybridQaReady(existingDraft)
  ) {
    return false;
  }

  const checks = [
    ['slug', existingDraft.slug, incoming.slug],
    ['title', existingDraft.title, incoming.title],
    ['category', existingDraft.category, incoming.category]
  ];
  for (const [, current, next] of checks) {
    if (clean(next) && clean(current) !== clean(next)) return false;
  }

  const requestedCopy = clean(incoming.imageHeadlineShort);
  if (requestedCopy && requestedCopy !== clean(existingDraft.image_headline_short) &&
      !r7OwnerApprovedDistinctSceneReuse(existingDraft, existingDraft.image_qa)) return false;

  return true;
}

export function hybridImageInfoFromDraft(draft) {
  if (!isHybridImageFormat(draft)) {
    throw new Error('Cannot build Hybrid image info from a non-Hybrid draft.');
  }
  return {
    status: draft.image_status || 'READY',
    preserveReady: draft.image_status === 'READY' && draft.image_asset_ready === true,
    renderVersion: draft.image_render_version,
    strategy: draft.image_strategy,
    styleTemplate: draft.image_style_template || HYBRID_IMAGE_FORMAT.styleTemplate,
    sourcePath: draft.image_source_path || null,
    imageHeadlineShort: draft.image_headline_short || null,
    categoryLabel: draft.image_category_label || null,
    seriesLabel: draft.image_series_label || null,
    assetVersion: draft.image_asset_version || null,
    jobPath: draft.image_job_path || null,
    qaReportPath: draft.image_qa_report_path || null,
    generationModel: draft.image_generation_model || HYBRID_IMAGE_FORMAT.generationModel,
    qaModel: draft.image_qa_model || HYBRID_IMAGE_FORMAT.qaModel,
    thumbnail: draft.thumbnail || null,
    ogImage: draft.og_image || null,
    gbpImage: draft.gbp_image || null,
    gbpImageStatus: draft.gbp_image_status || null,
    gbpImageAssetVersion: draft.gbp_image_asset_version || null,
    gbpImageQa: draft.gbp_image_qa || null,
    qa: draft.image_qa || null,
    brandQaScore: draft.image_brand_qa_score ?? null,
    attempts: draft.image_attempts ?? null,
    assetReady: draft.image_asset_ready === true
  };
}

export function buildPendingHybridImageInfo({
  slug,
  title,
  categoryLabel,
  columnLabel,
  imageHeadlineShort
}) {
  const safeSlug = slugSafe(slug);
  if (!safeSlug || !clean(title)) {
    throw new Error('Pending Hybrid image info requires slug and title.');
  }
  return {
    status: 'PREPARING',
    preserveReady: false,
    renderVersion: HYBRID_IMAGE_FORMAT.id,
    strategy: HYBRID_IMAGE_FORMAT.strategy,
    styleTemplate: HYBRID_IMAGE_FORMAT.styleTemplate,
    sourcePath: null,
    imageHeadlineShort: clean(imageHeadlineShort) || null,
    categoryLabel: clean(categoryLabel) || null,
    seriesLabel: clean(columnLabel) || null,
    assetVersion: null,
    jobPath: `editorial/hybrid-image-jobs/${safeSlug}.json`,
    qaReportPath: null,
    generationModel: HYBRID_IMAGE_FORMAT.generationModel,
    qaModel: HYBRID_IMAGE_FORMAT.qaModel,
    thumbnail: null,
    ogImage: null,
    gbpImage: null,
    gbpImageStatus: 'PREPARING',
    gbpImageAssetVersion: null,
    gbpImageQa: null,
    qa: null,
    brandQaScore: null,
    attempts: null,
    assetReady: false,
    operatorRequired: true
  };
}

export function hybridAssetPaths(slug, assetVersion) {
  const safeSlug = slugSafe(slug);
  const safeVersion = slugSafe(assetVersion);
  if (!safeSlug || !safeVersion) throw new Error('Hybrid image path requires slug and assetVersion.');
  return {
    thumbnailRepoPath: `assets/images/blog/thumb-${safeSlug}-${safeVersion}.jpg`,
    ogRepoPath: `assets/images/blog/og/og-${safeSlug}-${safeVersion}.jpg`,
    gbpRepoPath: `assets/images/gbp/gbp-${safeSlug}-${safeVersion}.jpg`,
    thumbnailPublicPath: `/assets/images/blog/thumb-${safeSlug}-${safeVersion}.jpg`,
    ogPublicPath: `/assets/images/blog/og/og-${safeSlug}-${safeVersion}.jpg`,
    gbpPublicPath: `/assets/images/gbp/gbp-${safeSlug}-${safeVersion}.jpg`
  };
}

export function buildHybridImageJob({
  slug,
  title,
  categoryLabel,
  columnLabel,
  imageHeadlineShort,
  assetVersion,
  qaReportPath,
  backgroundSource,
  sceneIntent,
  generatedCustomerCount = HYBRID_IMAGE_FORMAT.generationPolicy.defaultGeneratedCustomerCount,
  generationModel = HYBRID_IMAGE_FORMAT.generationModel,
  qaModel = HYBRID_IMAGE_FORMAT.qaModel,
  designRevision = HYBRID_IMAGE_FORMAT.designRevision,
  layoutVariant = HYBRID_IMAGE_FORMAT.defaultLayoutVariant,
  customerPresentation = ''
}) {
  const safeSlug = slugSafe(slug);
  const paths = hybridAssetPaths(safeSlug, assetVersion);
  if (!safeSlug || !clean(title) || !clean(imageHeadlineShort)) {
    throw new Error('Hybrid image job requires slug, title, and imageHeadlineShort.');
  }
  const customerCount = Number(generatedCustomerCount);
  if (!Number.isInteger(customerCount) || customerCount !== 1) {
    throw new Error('Human First Hybrid image job requires exactly one generated customer.');
  }
  const presentation = clean(customerPresentation).toLowerCase();
  if (!['male', 'female'].includes(presentation)) {
    throw new Error('Human First Hybrid image job requires customerPresentation male or female.');
  }
  if (!clean(sceneIntent)) {
    throw new Error('Hybrid image job requires sceneIntent for the generated customer scene.');
  }
  if (
    !backgroundSource?.originVideoFileId &&
    !backgroundSource?.driveFileId &&
    !backgroundSource?.cachedFrameDriveFileId
  ) {
    throw new Error('Hybrid image job requires Drive provenance for an image, cached frame, or origin video.');
  }

  return {
    slug: safeSlug,
    article_title: clean(title),
    category_label: clean(categoryLabel) || 'COLUMN',
    column_label: clean(columnLabel) || 'COLUMN',
    image_headline_short: clean(imageHeadlineShort),
    image_style_template: HYBRID_IMAGE_FORMAT.styleTemplate,
    policy_revision: HYBRID_IMAGE_FORMAT.policyRevision,
    layout_template_id: HYBRID_IMAGE_FORMAT.layoutTemplateId,
    design_revision: clean(designRevision) || HYBRID_IMAGE_FORMAT.designRevision,
    layout_variant: clean(layoutVariant) || HYBRID_IMAGE_FORMAT.defaultLayoutVariant,
    scene_intent: clean(sceneIntent),
    generated_customer_count: customerCount,
    customer_presentation: presentation,
    generated_scene_path: `assets/images/editorial-generated/${safeSlug}-${slugSafe(assetVersion)}-scene.jpg`,
    style_references: [...HYBRID_IMAGE_FORMAT.designReferenceAssets],
    render_version: HYBRID_IMAGE_FORMAT.id,
    image_strategy: HYBRID_IMAGE_FORMAT.strategy,
    asset_version: clean(assetVersion),
    thumbnail: paths.thumbnailRepoPath,
    og_image: paths.ogRepoPath,
    gbp_image: paths.gbpRepoPath,
    gbp_image_required: true,
    gbp_image_width: HYBRID_IMAGE_FORMAT.output.gbp.width,
    gbp_image_height: HYBRID_IMAGE_FORMAT.output.gbp.height,
    gbp_image_aspect_ratio: HYBRID_IMAGE_FORMAT.output.gbp.ratio,
    qa_report_path: clean(qaReportPath),
    generation_model: generationModel,
    qa_model: qaModel,
    publish_requires_human_approval: true,
    policy: {
      generated_customer_allowed: HYBRID_IMAGE_FORMAT.generationPolicy.generatedCustomerAllowed,
      generated_customer_required: HYBRID_IMAGE_FORMAT.generationPolicy.generatedCustomerRequired,
      generated_customer_default_count: HYBRID_IMAGE_FORMAT.generationPolicy.defaultGeneratedCustomerCount,
      generated_customer_max_count: HYBRID_IMAGE_FORMAT.generationPolicy.maxGeneratedCustomerCount,
      customer_presentation: presentation,
      human_visual_attention_share_target: '60-70%',
      background_role: 'secondary-recognizable-the-rev-soft-blur',
      facility_only_thumbnail_forbidden: HYBRID_IMAGE_FORMAT.generationPolicy.facilityOnlyThumbnailForbidden,
      fixed_overlay_required: HYBRID_IMAGE_FORMAT.generationPolicy.fixedOverlayRequired,
      gbp_image_required: true,
      gbp_image_ratio: HYBRID_IMAGE_FORMAT.output.gbp.ratio,
      layout_template_id: HYBRID_IMAGE_FORMAT.layoutTemplateId,
      policy_revision: HYBRID_IMAGE_FORMAT.policyRevision,
      design_revision: clean(designRevision) || HYBRID_IMAGE_FORMAT.designRevision,
      layout_variant: clean(layoutVariant) || HYBRID_IMAGE_FORMAT.defaultLayoutVariant,
      trainer_present_forbidden: HYBRID_IMAGE_FORMAT.generationPolicy.trainerPresentForbidden,
      unknown_trainer_forbidden: HYBRID_IMAGE_FORMAT.generationPolicy.unknownTrainerForbidden,
      non_customer_people_forbidden: HYBRID_IMAGE_FORMAT.generationPolicy.nonCustomerPeopleForbidden,
      customer_only_or_no_people_required: HYBRID_IMAGE_FORMAT.generationPolicy.customerOnlyOrNoPeopleRequired,
      real_the_rev_background_required: HYBRID_IMAGE_FORMAT.generationPolicy.realTheRevEnvironmentRequired,
      scene_aware_integration_required_for_exercise: HYBRID_IMAGE_FORMAT.generationPolicy.sceneAwareIntegrationRequiredForExercise,
      isolated_person_cutout_composite_forbidden_for_exercise: HYBRID_IMAGE_FORMAT.generationPolicy.isolatedPersonCutoutCompositeForbiddenForExercise,
      preferred_high_motion_model_class: HYBRID_IMAGE_FORMAT.generationPolicy.preferredHighMotionModelClass,
      unavailable_high_motion_provider_policy: HYBRID_IMAGE_FORMAT.generationPolicy.unavailableHighMotionProviderPolicy,
      realism_qc_version: HYBRID_IMAGE_FORMAT.qc.realismQcVersion,
      source_scope: HYBRID_IMAGE_FORMAT.sourcePolicy.scope,
      drive_root_folder_id: HYBRID_IMAGE_FORMAT.driveRootFolderId,
      recent_reference_window: HYBRID_IMAGE_FORMAT.recentReferenceWindow,
      selection_policy: HYBRID_IMAGE_FORMAT.sourceSelectionPolicy,
      publish_boundary: HYBRID_IMAGE_FORMAT.publishBoundary
    },
    background_source: {
      drive_file_id: clean(backgroundSource.driveFileId),
      cached_frame_drive_file_id: clean(backgroundSource.cachedFrameDriveFileId),
      origin_video_file_id: clean(backgroundSource.originVideoFileId),
      origin_video_file_name: clean(backgroundSource.originVideoFileName),
      frame_position_ratio: backgroundSource.framePositionRatio ?? null,
      selection_reason: clean(backgroundSource.selectionReason),
      treatment: clean(backgroundSource.treatment) || 'real THE REV source; editorial soften/blur/depth allowed'
    }
  };
}

export function hybridGenerationBrief({
  articleTitle,
  editorialCopy,
  categoryLabel,
  columnLabel,
  backgroundDescription = ''
}) {
  return [
    'THE REV. CONDITIONING LAB. のBlog/Column用Editorial画像を作る。',
    'V2.6 Human Firstでは、THE REV.実空間をブランド背景として使いながら人物1人を主役に生成し、文字は後段の固定Editorial Overlayで合成する。',
    '',
    `記事: ${clean(articleTitle)}`,
    `短い画像コピー: ${clean(editorialCopy)}`,
    `ラベル: ${clean(categoryLabel)} / ${clean(columnLabel)}`,
    '',
    '背景・空間ルール:',
    '- 添付/指定されたTHE REV.実素材を空間の正本として使う。',
    '- 壁、天井、受付、マシン、床などの主要構造を別ジムへ置き換えない。',
    '- 実素材は誌面のためのcrop、ぼかし、soften、depth、光の調和、色調整は可。',
    '- 顧客役を必ず1人だけ生成する。複数人物は禁止。',
    '- 男性・女性は記事テーマで固定せず、最近の投稿履歴に偏りが出ないように使い分ける。',
    '- 人物は視覚的注意の60〜70%を担う主役にする。顔・表情・行動が小さい一覧表示でも読み取れる寄りの構図を優先する。',
    '- THE REV.背景はロゴ、受付、特徴的設備など最低1つのブランドアンカーで場所が分かる程度に残し、自然な被写界深度/soft blurで人物より弱くする。',
    '- 背景の細部を精密再構築すること自体を目的にしない。実空間との微細なズレが違和感になるほど背景をシャープに見せない。',
    '- 顧客の表情・姿勢・動作は記事テーマのscene intentに合わせる。',
    '- 全身のトレーニング動作は人物だけを切り抜いて後貼りしない。背景を含むscene-aware編集/生成で、縮尺・遠近・床接地・影・光・器具接触を一体で成立させる。',
    '- 高難度の運動動作はFLUX Kontext/Pro等のscene-aware photoreal editorを優先する。利用できない場合は、セット直後に自然に立つ・ベンチで休む等の低難度シーンへ簡略化するか、画像をPREPARINGのまま止める。',
    '- 受付や通路でスクワット等、店舗の使われ方として不自然な配置は禁止する。',
    '- 実在・生成を問わず、トレーナー、スタッフ、コーチ風人物は画像に入れない。',
    '- 施設だけの完成サムネイルにしない。',
    '- 直近4記事で使用した同一画像・同一背景provenanceを再利用しない。',
    '- Thumbnail Copyは直近12投稿と完全一致だけでなく、4文字以上の主要フレーズや意味の近い言い回しが重なる場合も避ける。候補を変えても回避できなければ自動生成を止める。',
    '- THE REV.ではない架空のジム空間を作らない。',
    backgroundDescription ? `- 背景メモ: ${clean(backgroundDescription)}` : '',
    '',
    'デザインルール:',
    '- 既存Style Referenceは写真の質感・静けさだけを参照し、構図はV2.6 Human Firstを優先する。人物を小さくして背景を主役にする旧構図は継承しない。',
    `- 最終文字レイアウトは ${HYBRID_IMAGE_FORMAT.layoutTemplateId} の固定Overlayを使う。画像生成モデルに日本語文字を描かせない。`,
    ...HYBRID_IMAGE_FORMAT.designReferenceAssets.map((p) => `- Style Reference: ${p}`),
    '- quiet luxury / premium editorial / warm ivory / restrained Japanese typography。',
    '- ただし「余白が多いほど上質」とは扱わない。Blog一覧サイズで見出しが即読でき、写真と人物行動が視覚の主役になる。',
    '- 小さすぎる文字、面積の半分近くが意味のない無地になる構図、博物館のキャプションのような弱いサムネイルは不可。',
    '- 人物情景は記事ごとに設計するが、最終の文字・ラベル・ヘアライン・余白位置は固定Overlayで統一する。',
    '- 広告っぽい強いCTA、派手なグラデーション、過剰な装飾は禁止。',
    '- 既存シリーズと並べたときに同じ編集部が作った一枚に見えること。',
    '- 生成シーンには日本語文字を描かせない。短いEditorial Copyは固定Overlay rendererだけが描画する。'
  ].filter(Boolean).join('\n');
}
