import { createDecipheriv } from "node:crypto";
import { readFile } from "node:fs/promises";
import { active, fetchPublic, response } from "./_lib/blog-seo.mjs";

const slug = "yavru-kedi-kopek-ilk-asi-ne-zaman-yapilir";
const files = new Set(["elci-blog-002-igg-emilim.png", "elci-blog-002-duyarlilik-penceresi.png"]);

export async function serveFigure(event, fetcher = fetch) {
  const name = event.queryStringParameters?.file;
  if (!["GET","HEAD"].includes(event.httpMethod)) return response(405,"");
  const key = event.queryStringParameters?.key;
  if (!/^[a-f0-9]{64}$/.test(key || "") || !files.has(name) || Date.now() < Date.parse("2027-01-29T10:00:00+03:00")) return response(404,"");
  try {
    const item = await fetchPublic("/content/blog/" + slug, fetcher);
    if (item?.slug !== slug || !active(item)) return response(404,"");
    if (!item.data.content?.includes("/blog-figures/" + key + "/" + name)) return response(404,"");
    const file = await readFile("netlify/functions/_lib/figures/" + name + ".enc");
    const decipher = createDecipheriv("aes-256-gcm",Buffer.from(key,"hex"),file.subarray(0,12));
    decipher.setAuthTag(file.subarray(-16));
    const png = Buffer.concat([decipher.update(file.subarray(12,-16)),decipher.final()]);
    const body = event.httpMethod === "HEAD" ? "" : png.toString("base64");
    return {...response(200,body,"image/png"),isBase64Encoded:true};
  } catch {
    return response(503,"");
  }
}
export const handler = event => serveFigure(event);
