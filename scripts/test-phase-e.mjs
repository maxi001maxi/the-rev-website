import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import {
  parseServiceAccount,
  resolveDateRange,
  normalizeSummary,
  normalizeTopPages,
  normalizeTraffic,
  normalizeDevice,
  normalizeNewReturning,
  normalizeEvents,
  normalizeRealtime,
  percentChange
} from '../lib/ga4Data.mjs';
import { pagePresentation, sourcePresentation, sourceKindLabel } from '../admin/js/analytics-presentation.mjs';

function read(path) {
  return fs.readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
}

const fakeAccount = {
  client_email: 'analytics-reader@example.iam.gserviceaccount.com',
  private_key: crypto.generateKeyPairSync('rsa',{modulusLength:2048}).privateKey.export({type:'pkcs8',format:'pem'})
};

assert.equal(parseServiceAccount(JSON.stringify(fakeAccount)).client_email, fakeAccount.client_email);
assert.equal(
  parseServiceAccount(Buffer.from(JSON.stringify(fakeAccount)).toString('base64')).client_email,
  fakeAccount.client_email
);
assert.throws(() => parseServiceAccount(''), /not configured/);
assert.throws(() => parseServiceAccount('{}'), /missing client_email/);

assert.deepEqual(resolveDateRange('today').current, { startDate: 'today', endDate: 'today' });
assert.deepEqual(resolveDateRange('7d').current, { startDate: '7daysAgo', endDate: 'yesterday' });
assert.deepEqual(resolveDateRange('28d').previous, { startDate: '56daysAgo', endDate: '29daysAgo' });
assert.equal(resolveDateRange('nonsense').key, '7d');

const summaryReport = {
  rows: [{
    metricValues: [
      { value: '12' }, { value: '20' }, { value: '44' }, { value: '7' }, { value: '15' }
    ]
  }]
};
assert.deepEqual(normalizeSummary(summaryReport), {
  users: 12, sessions: 20, views: 44, newUsers: 7, totalUsers: 15
});
assert.equal(percentChange(120, 100), 20);
assert.equal(percentChange(90, 100), -10);
assert.equal(percentChange(5, 0), null);
assert.equal(percentChange(0, 0), 0);

assert.equal(pagePresentation('/price.html').title, '料金・プラン');
assert.match(pagePresentation('/blog/shinomiya-gym-erabikata-dosen/').title, /新大宮/);
assert.equal(sourcePresentation('google / organic').label, 'Google検索');
assert.equal(sourcePresentation('l.instagram.com / referral').label, 'Instagram');
assert.equal(sourcePresentation('chatgpt.com / ai-assistant').label, 'ChatGPT');
assert.equal(sourceKindLabel(sourcePresentation('tagassistant.google.com / referral').kind), '内部・テスト');
assert.equal(sourceKindLabel(sourcePresentation('(direct) / (none)').kind), '判別不能');

assert.deepEqual(normalizeTopPages({
  rows: [{
    dimensionValues: [{ value: '/price.html' }, { value: '料金' }],
    metricValues: [{ value: '9' }, { value: '6' }]
  }]
})[0], { path: '/price.html', title: '料金', views: 9, users: 6 });

assert.deepEqual(normalizeTraffic({
  rows: [{
    dimensionValues: [{ value: 'google / organic' }],
    metricValues: [{ value: '8' }, { value: '5' }]
  }]
})[0], { sourceMedium: 'google / organic', sessions: 8, users: 5 });

assert.deepEqual(normalizeDevice({
  rows: [{
    dimensionValues: [{ value: 'mobile' }],
    metricValues: [{ value: '5' }, { value: '7' }]
  }]
})[0], { device: 'mobile', users: 5, sessions: 7 });

assert.deepEqual(normalizeNewReturning({
  rows: [
    { dimensionValues: [{ value: 'new' }], metricValues: [{ value: '7' }] },
    { dimensionValues: [{ value: 'returning' }], metricValues: [{ value: '3' }] }
  ]
}), { new: 7, returning: 3, other: 0 });

assert.deepEqual(normalizeEvents({
  rows: [{
    dimensionValues: [{ value: 'reserve_click' }],
    metricValues: [{ value: '2' }]
  }]
})[0], { event: 'reserve_click', count: 2 });

assert.deepEqual(normalizeRealtime({
  rows: [{ metricValues: [{ value: '1' }, { value: '3' }, { value: '2' }] }]
}), { activeUsers: 1, eventCount: 3, views: 2 });

const api = read('api/admin/analytics.mjs');
const adminPage = read('admin/analytics/index.html');
const adminClient = read('admin/js/admin-analytics.mjs');
const adminApiClient = read('admin/js/admin-api.mjs');
const privacy = read('privacy.html');
const envExample = read('.env.example');
const vercelConfig = JSON.parse(read('vercel.json'));

assert.match(api, /getAuthedContext\(req\)/, 'Analytics API must require Admin auth.');
assert.match(api, /GA4_PROPERTY_ID/, 'Analytics API must use the direct GA4 property.');
assert.match(api, /GA4_SERVICE_ACCOUNT_JSON/, 'Analytics API must use a server-only GA4 service account.');
assert.match(api, /google-analytics-data-api-direct/, 'Analytics API must identify the direct Google Analytics Data API provider.');
assert.doesNotMatch(api, /GSC_WIZARD_API_KEY|ga4Dataset/, 'Admin Analytics must not depend on GSC Wizard.');
assert.ok(!api.includes('siteInsights/providers/ga4'), 'Admin Analytics must not import the Site Insights GA4 provider.');
assert.match(api, /Cache-Control.*no-store/, 'Analytics API must prevent caching.');

assert.match(adminPage, /requireSession|admin-analytics\.mjs/, 'Analytics page must load the authenticated client.');
assert.match(adminPage, /どこからサイトに来たか/);
assert.match(adminPage, /ページ名・内容/);
assert.match(adminClient, /pagePresentation/);
assert.match(adminClient, /sourcePresentation/);
assert.match(adminClient, /requireSession\(\)/, 'Analytics client must require a session.');
assert.match(adminApiClient, /getAnalytics/, 'Admin API client must expose Analytics.');
assert.ok(!adminPage.includes('GA4_SERVICE_ACCOUNT_JSON'));
assert.ok(!adminClient.includes('GA4_SERVICE_ACCOUNT_JSON'));
assert.ok(!adminPage.includes('private_key'));
assert.ok(!adminClient.includes('private_key'));

assert.match(privacy, /Google Analytics 4/);

const mainJs = read('assets/js/main.js');
const homeHtml = read('index.html');
const buildBlog = read('scripts/build-blog.mjs');

assert.match(mainJs, /TRACK_EVENT_VERSION = 'e1_v1'/);
assert.match(mainJs, /event_version: TRACK_EVENT_VERSION/);
assert.match(mainJs, /site_version: trackingSiteVersion\(\)/);
assert.match(mainJs, /page_type: trackingPageType\(\)/);
assert.match(mainJs, /pushTrackingEvent\('section_view'/);
assert.match(mainJs, /pushTrackingEvent\('faq_open'/);
assert.match(mainJs, /eventName !== 'reserve_click'.*destination_type === 'reserve'/s);
assert.ok(!mainJs.includes('health_condition'));
assert.ok(!mainJs.includes('injury_or_medical_information'));

const faqStart = homeHtml.indexOf('<section id="faq"');
assert.ok(faqStart >= 0, 'TOP must keep its FAQ section.');
const faqItems = homeHtml.slice(faqStart, homeHtml.indexOf('</section>', faqStart)).match(/<details[^>]*>/g) || [];
assert.ok(faqItems.length > 0, 'TOP FAQ must have items.');
for (const item of faqItems) {
  assert.match(item, /data-faq-id="[a-z-]+"/);
  assert.match(item, /data-faq-topic="[a-z-]+"/);
}
assert.equal(new Set(faqItems.map((item) => item.match(/data-faq-id="([^"]+)"/)[1])).size, faqItems.length, 'FAQ ids must be unique.');
assert.ok(mainJs.includes("details[data-faq-id]"), 'main.js must track native <details> FAQ opens.');

assert.match(buildBlog, /event: 'article_view'/);
assert.match(buildBlog, /event_version: 'e1_v1'/);
assert.match(buildBlog, /page_type: 'blog_article'/);

assert.match(privacy, /Google Tag Manager/);
assert.match(privacy, /健康情報その他の要配慮個人情報をGoogle Analyticsへ送信しません/);

assert.match(envExample, /^GA4_PROPERTY_ID=/m);
assert.match(envExample, /^GA4_SERVICE_ACCOUNT_JSON=/m);
assert.match(envExample, /^GSC_WIZARD_API_KEY=/m);

const adminDomainRedirect = (vercelConfig.redirects || []).find((rule) =>
  rule.source === '/' &&
  rule.destination === '/admin/login/' &&
  Array.isArray(rule.has) &&
  rule.has.some((cond) =>
    cond.type === 'host' &&
    cond.value === 'admin\\.therev-lab\\.com'
  )
);
assert.ok(adminDomainRedirect, 'admin.therev-lab.com root must redirect to /admin/login/.');
assert.equal(adminDomainRedirect.permanent, false);


console.log('Phase E Analytics checks passed.');
