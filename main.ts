// Entry program for the boost-x-daily-20261216-2000 bounty.
// It validates the hand-in list in POSTS.json and writes a canonical
// copy to the output directory, then reads it back to prove the bytes
// on disk match what was intended. Nothing here touches the network.
// The list order is preserved exactly as handed in: the first address
// anchors the account every other address must match.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const botDir = resolve(process.env.MAKEFUN_BOT_DIR ?? here);
const outDir = resolve(process.env.MAKEFUN_OUTPUT_DIR ?? join(here, "out"));

const raw = readFileSync(join(botDir, "POSTS.json"), "utf8");
const parsed: unknown = JSON.parse(raw);
if (typeof parsed !== "object" || parsed === null || !("posts" in parsed)) {
  throw new Error("POSTS.json must be an object with a posts list");
}
const posts = (parsed as { posts: unknown }).posts;
if (!Array.isArray(posts) || posts.length < 1 || posts.length > 4) {
  throw new Error("posts must name between 1 and 4 addresses");
}
const seen = new Set<string>();
const clean: string[] = [];
for (const item of posts) {
  if (typeof item !== "string") throw new Error("each post must be a string");
  const m = item.trim().match(
    /^https:\/\/(?:www\.|mobile\.)?(?:x\.com|twitter\.com)\/([A-Za-z0-9_]{1,15})\/status\/(\d+)(?:[?#].*)?$/,
  );
  if (!m) throw new Error(`not an X post address: ${item}`);
  const canonical = `https://x.com/${m[1]}/status/${m[2]}`;
  if (seen.has(m[2])) throw new Error(`duplicate post id: ${m[2]}`);
  seen.add(m[2]);
  clean.push(canonical);
}
const handles = new Set(clean.map((u) => u.split("/")[3].toLowerCase()));
if (handles.size !== 1) throw new Error("all posts must share one account");

const payload = JSON.stringify({ posts: clean }, null, 2) + "\n";
mkdirSync(outDir, { recursive: true });
const target = join(outDir, "POSTS.json");
writeFileSync(target, payload);
const back = readFileSync(target, "utf8");
if (back !== payload) throw new Error("read-back mismatch on POSTS.json");
