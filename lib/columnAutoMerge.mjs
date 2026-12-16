// コラムのブランチを、人の確認なしで main に入れてよいかを決める。
// 入れてよいのは、1記事分の原稿フォルダと画像ジョブだけ。コードや他の記事は対象外。

const ARTICLE_FILE = /^editorial\/prepublication\/(\d{4}-\d{2}-\d{2}-[a-z0-9-]+)\/(?:checked\/)?[A-Za-z0-9_-]+\.(?:json|md)$/;
const JOB_FILE = /^editorial\/hybrid-image-jobs\/([a-z0-9][a-z0-9-]*)\.json$/;

// changes: [{ status: 'A'|'M'|..., path }]
export function planColumnAutoMerge(changes) {
  const errors = [], dirs = new Set(), jobs = [];
  for (const { status, path } of changes) {
    const article = ARTICLE_FILE.exec(path), job = JOB_FILE.exec(path);
    if (status !== 'A' && status !== 'M') errors.push(`削除・改名は自動で入れません: ${path}`);
    else if (article) dirs.add(article[1]);
    else if (job) jobs.push({ path, status, slug: job[1] });
    else errors.push(`コラム以外のファイルがあります: ${path}`);
  }
  // 画像の作り直しは、既存ジョブの変更だけでもよい。
  const retryOnly = dirs.size === 0 && jobs.length === 1 && jobs[0].status === 'M';
  if (dirs.size !== 1 && !retryOnly) errors.push(`原稿フォルダは1つだけにします（現在 ${dirs.size}）。`);
  if (jobs.length > 1) errors.push('画像ジョブは1つだけにします。');
  return { errors, dir: dirs.size === 1 ? [...dirs][0] : null, job: jobs[0] || null };
}
