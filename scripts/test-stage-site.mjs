// Mandatory build-time checks for the isolated THE REV. prepublish site.
// Intentionally no browser emulator: this checks the built file relationships.
// Visual/interaction QA is maintained separately.
import fs from 'node:fs';
import path from 'node:path';
const preview = process.env.VERCEL_ENV === 'preview' || process.env.REV_STAGE_FULL_SITE === '1';
const dist=path.resolve('dist');
const routes={ '/':'index.html','/solution.html':'solution.html','/trainer.html':'trainer.html',
  '/conditioning60.html':'conditioning60.html','/price.html':'price.html','/blog/':'blog/index.html','/access.html':'access.html'};
const read=(relative)=>{const full=path.join(dist,relative);if(!fs.existsSync(full)) throw new Error('Missing: '+relative);
  const s=fs.readFileSync(full,'utf8');if(!s.includes('</html>')) throw new Error('Truncated HTML: '+relative);return s;};
const pages=Object.fromEntries(Object.entries(routes).map(([route,file])=>[route,read(file)]));
const top=pages['/'],rec=pages['/solution.html'];
if(!top.includes('id="service"') || !top.includes('id="trial"') || !top.includes('今の動きを見て')) throw new Error('Approved TOP markers or anchors missing');
if(!rec.includes('rv-denba') || !rec.includes('DENBA') || !rec.includes('id="top"')) throw new Error('Recovery markers/anchor missing');
for(const [route,html] of Object.entries(pages)){
  const policy = preview ? 'noindex,nofollow' : 'index,follow';
  const robotsTag=html.match(/<meta\b(?=[^>]*\bname=["']robots["'])[^>]*>/i)?.[0] || '';
  const actualPolicy=robotsTag.match(/\bcontent=["']([^"']*)["']/i)?.[1].replace(/\s/g,'');
  if(actualPolicy!==policy)throw new Error('Index policy mismatch: '+route);
  if(/<x-dc\b|text\/x-dc|rev-integrated-navigate|parent\.postMessage/.test(html))throw new Error('Prototype runtime leaked: '+route);
}
if(!rec.includes('id="recovery-precautions"'))throw new Error('Existing article safety anchor missing');
const labels=['コンディショニング60','サービス','リカバリー','トレーナー','料金','コラム','初回体験','アクセス'];
for(const [route,s] of Object.entries(pages)){
  const h=s.match(/<header\b[^>]*>[\s\S]*?<\/header>/i)?.[0];
  if(!h)throw new Error('Header missing: '+route);
  for(const label of labels)if(!h.includes(label))throw new Error('Missing navigation label: '+label+' '+route);
  const a=[...h.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>/gi)].map(m=>m[1].replace(/&amp;/g,'&'));
  for(const target of ['/conditioning60.html','/solution.html','/trainer.html','/price.html','/blog/','/access.html']){
    if(route===target)continue;
    if(!a.some(href=>href===target))throw new Error('Broken header route '+route+' -> '+target);
  }
  if(!a.some(href=>href==='#service'||href==='/#service'))throw new Error('Service route missing: '+route);
  if(!a.some(href=>href==='#trial'||href==='/#trial'))throw new Error('Trial route missing: '+route);
  if(route==='/conditioning60.html') {
    if(a.some(href=>href.startsWith('https://cl.gyms.jp/')) || !h.includes('90分体験を見る'))throw new Error('Conditioning60 dedicated trial routing mismatch');
  } else if(!a.some(href=>href.startsWith('https://cl.gyms.jp/')))throw new Error('Booking button missing: '+route);
  if(route!=='/' && route!=='/solution.html' && !s.includes('unified-header-v7.css'))
    throw new Error('Shared header stylesheet absent: '+route);
}
const c60=pages['/conditioning60.html'];
if(!c60.includes('id="wf-plan-track"') || !c60.includes('id="rev-motion-js"') || !c60.includes('data-placement="conditioning60_trial"') || c60.includes('booking.showModal'))throw new Error('Conditioning60 interactions missing or preview booking remains');
if(c60.includes('data-track="reserve_click"') || !c60.includes('LINEで90分体験を'))throw new Error('Conditioning60 must not send visitors to an unverified general booking');
if(!top.match(/<footer\b[^>]*>[\s\S]*?href="\/conditioning60.html"/))throw new Error('Homepage footer product link missing');
if(!top.includes('id="conditioning60"') || !pages['/price.html'].includes('id="cat-conditioning60"'))throw new Error('Conditioning60 entry/price missing');
if(!fs.readFileSync(path.join(dist,'sitemap.xml'),'utf8').includes('https://therev-lab.com/conditioning60.html'))throw new Error('Conditioning60 sitemap missing');
for(const match of c60.matchAll(/\/assets\/(?:images|fonts|approved-v7-v8)\/[a-zA-Z0-9_./-]+\.(?:webp|png|jpg|woff2)/g))if(!fs.existsSync(path.join(dist,match[0])))throw new Error('Missing Conditioning60 asset '+match[0]);
const css=path.join(dist,'assets/css/unified-header-v7.css');
if(!fs.existsSync(css))throw new Error('Shared CSS is missing from distribution');
console.log('[stage-qa] PASS: 7 real pages, linked headers, anchors, booking, environment-specific robots and CSS');
