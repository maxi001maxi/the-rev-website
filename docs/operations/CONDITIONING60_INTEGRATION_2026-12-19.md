# Conditioning60 Phase 4.3A–E integration candidate
Date: 2026-12-19 JST. Base: 5e53a7d174b715af4ef8533e441c09a9bb7739e4.
Status: implementation candidate, NOT production-approved. Follow VERCEL_RELEASE_POLICY_V1.md.

- A: Approved 4.2M.7 LP integrated as /conditioning60.html. Original photography, typography and scroll-motion/carousel code retained; base64 assets extracted, duplicate binary assets reused. Shared header, drawer and footer replace prototype chrome.
- B: New common desktop/mobile/footer navigation link in main pages and blog partials.
- C: Homepage editorial product teaser directly after hero, with product trial and price links; no replacement of existing hero or standalone services.
- D: Pricing category with monthly 22,000 JPY (four sessions, 5,500 each if fully used), admission 11,000 JPY, trial 90 min 3,300 JPY; standalone categories retained. Recovery page links to combined plan. LP hero and selected card scroll to trial; actual official LINE link is consultation while dedicated Gym's booking menu is unverified. No live booking submitted.
- E: Production canonical, Service JSON-LD, OG/Twitter meta, sitemap generator, analytics page classification, host-restricted GTM and noindex preview. Generated blog/sitemap are rebuilt by existing build; unrelated generated blog outputs are not committed.
- Local tests: production and preview vercel-build both passed, including stage QA extended to seven pages, anchor routes, assets, sitemap and analytics classification. Browser launch succeeded but page navigation crashed in local Chromium environment; visual/mobile/interaction validation NOT passed. Phase 4.4 must include actual desktop/mobile visual and motion audit, shared menu, CTA, layout and loading tests. Confirm actual 90-min reservation destination and fulfillment, finalized terms, stock-image commercial usage/attribution record before production. Do not automatically apply flyer-only promotions. No production deployment, main merge, DNS or analytics settings changes.

Next: review exact candidate SHA, run Phase 4.4 preview under existing release policy, obtain owner approval, then Phase 5 (separate approval).
