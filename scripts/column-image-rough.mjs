// APIを使わないラフ画。素材写真に見出しを重ねて、文字の大きさと改行を先に確かめる。
// 使い方: node scripts/column-image-rough.mjs <job.json> "見出し1行目/2行目" ["別案/2行目" ...]
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const [jobPath, ...headlines] = process.argv.slice(2);
if (!jobPath || !headlines.length) { console.error('usage: node scripts/column-image-rough.mjs <job.json> "1行目/2行目" ...'); process.exit(2); }
const job = JSON.parse(fs.readFileSync(jobPath, 'utf8'));
const registry = JSON.parse(fs.readFileSync('editorial/automated-image-sources.json', 'utf8'));
const entry = (registry.sources || registry).find((x) => (x.id || x.source_id) === job.scene_plan?.source_id);
const source = process.env.ROUGH_SOURCE || entry?.repo_path;
if (!source || !fs.existsSync(source)) { console.error('素材写真が見つかりません。ROUGH_SOURCE=<画像パス> を指定してください。'); process.exit(2); }

const outDir = path.join('story-shots', 'rough', job.slug);
fs.mkdirSync(outDir, { recursive: true });
headlines.forEach((headline, i) => {
  const version = `rough${i + 1}`;
  const rough = { ...job, asset_version: version, generated_scene_path: source, image_headline_short: headline.split('/').join('\n'),
    thumbnail: `${outDir}/${version}-thumb.jpg`, og_image: `${outDir}/${version}-og.jpg`, gbp_image: `${outDir}/${version}-gbp.jpg`,
    qa_report_path: `${outDir}/${version}-qa.json` };
  const roughJob = path.join(outDir, `${version}.job.json`);
  fs.writeFileSync(roughJob, JSON.stringify(rough, null, 2));
  const run = spawnSync(process.execPath, ['scripts/render-hybrid-editorial-overlay.mjs', roughJob], { encoding: 'utf8' });
  if (run.status !== 0) { console.log(`案${i + 1} NG: ${(run.stderr.match(/Error: (.*)/) || [])[1] || '描画に失敗'}`); return; }
  const report = JSON.parse(run.stdout.slice(run.stdout.indexOf('{"slug"')));
  const t = report.typography.variants.thumbnail;
  console.log(`案${i + 1} OK: ${t.lines.join('｜')}（文字サイズ ${t.line_font_sizes.map(Math.round).join('/')}）`);
  // 描画側は assets/ に書くので、ラフは story-shots/ へ移して本番の素材置き場を汚さない。
  for (const file of [report.thumbnail, report.og, report.gbp].filter(Boolean)) {
    for (const f of fs.readdirSync(path.dirname(file))) {
      if (f.startsWith(path.basename(file, '.jpg'))) fs.renameSync(path.join(path.dirname(file), f), path.join(outDir, f));
    }
  }
  console.log(`  ${path.join(outDir, path.basename(report.thumbnail))}`);
});
