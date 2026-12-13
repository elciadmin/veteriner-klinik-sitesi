import { sitemapHandler } from "./_lib/blog-seo.mjs";
import { SITE_IMAGES } from "./_lib/site-image-inventory.mjs";
export const handler = event => sitemapHandler(event,fetch,SITE_IMAGES);
