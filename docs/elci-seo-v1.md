# Elçi SEO V1 — first release

- Preserve /blog-post.html?slug= and /sitemap.xml; use the existing public Cloudflare API (read only).
- Active articles return server-rendered HTML with one H1, canonical, BlogPosting, visible FAQ (when supplied), semantic headings and safe links, image alt/captions, actual dimensions only when supplied, clinic footer and mobile actions. Missing/draft/expired articles return 404; upstream outage returns 503.
- Sitemap lists current active articles and their images; no synthetic lastmod on static pages. No new service pages.
- Preserve brand: never use the standalone competing clinic name "Meram Veteriner Kliniği" as our name. Use Elçi Veteriner Kliniği and natural geographic descriptions.
- Admin cover alt field and homepage four-card limit. Existing visual-block alt fields reused.
- Preview checklist: GET /blog-post.html without slug => 404; GET /sitemap.xml => XML with public pages and active articles; inspect blog listing and homepage; all npm verify checks pass. No test article published to real CMS.
- Remaining: server-rendered listing/home links, real per-image dimensions and WebP upload metadata, structured FAQ/related links editor, visual preview parity, site-wide image inventory and Search Console validation. Do not claim index/rank guarantee or use paid integrations.
