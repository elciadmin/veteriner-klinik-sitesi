import { listingHandler } from "./_lib/blog-list.mjs";
import { LIST_TEMPLATE } from "./_lib/blog-list-template.mjs";
export const handler = event => listingHandler(event,LIST_TEMPLATE);
