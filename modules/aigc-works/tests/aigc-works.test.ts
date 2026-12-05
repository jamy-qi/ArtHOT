import { tag } from "../../../tests/setup.ts";
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { closeDb, sql } from "@aihot/backend/db";
import { installModules } from "@aihot/backend/modules";
import { listWorks, USE } from "../backend/rank.ts";
import aigcWorks from "../server.ts";
import { buildApp } from "../../../apps/api/src/app.ts";

const T = `aw-${tag()}`;

installModules([aigcWorks]);
let app: Awaited<ReturnType<typeof buildApp>>;

before(async () => {
  app = await buildApp();
});
after(async () => {
  await app?.close();
  await closeDb();
});

async function source(id: string, withUse = true, siteFulltext = true) {
  await sql`INSERT INTO sources (id, name, kind, participation_mode, uses, site_fulltext)
    VALUES (${id}, ${id}, 'x_search', 'isolated', ${withUse ? [USE] : []}, ${siteFulltext})`;
}

interface WorkOpts {
  hoursBefore: number;
  favorite?: number;
  retweet?: number;
  views?: number;
  media?: boolean;
  withdrawn?: boolean;
}

async function work(id: string, sourceId: string, opts: WorkOpts) {
  const at = new Date(Date.now() - opts.hoursBefore * 3600_000);
  const media = opts.media === false ? [] : [{ kind: "image", url: `https://example.org/${id}.png` }];
  await sql`INSERT INTO articles (id, source_id, identity_key, url, title, author, published_at, discovered_at, timeline_at, media, raw)
    VALUES (${id}, ${sourceId}, ${id}, ${`https://x.com/a/status/${id}`}, ${id}, 'creator', ${at}, ${at}, ${at},
      ${sql.json(media)}, ${sql.json({ favorite: opts.favorite ?? 0, retweet: opts.retweet ?? 0, views: opts.views ?? 0 })})`;
  if (opts.withdrawn) {
    await sql`INSERT INTO publications (article_id, title, source_id, channel, url, discovered_at, timeline_at, sort_at, visibility)
      VALUES (${id}, ${id}, ${sourceId}, 'x', ${`https://x.com/a/status/${id}`}, ${at}, ${at}, ${at}, 'withdrawn')`;
  }
}

test("returns no works when no source has the use", async () => {
  // 本文件第一个测试：此时还没有任何带用途的信源。
  assert.deepEqual(await listWorks(new Date()), []);
});

test("ranks by time-decayed engagement and applies the quality gate", async () => {
  const s = `${T}-s`;
  await source(s);
  // 同年龄，互动量高的在前；同互动量，更新的在前。
  await work(`${T}-a1`, s, { hoursBefore: 2, favorite: 100 });
  await work(`${T}-a2`, s, { hoursBefore: 2, favorite: 300 });
  await work(`${T}-a3`, s, { hoursBefore: 1, favorite: 300 });
  // 互动量为 0 → 淘汰。
  await work(`${T}-a4`, s, { hoursBefore: 2, favorite: 0, retweet: 0, views: 0 });
  // 无媒体 → 淘汰。
  await work(`${T}-a5`, s, { hoursBefore: 2, favorite: 999, media: false });
  const works = await listWorks(new Date());
  assert.deepEqual(works.map((w) => w.id), [`${T}-a3`, `${T}-a2`, `${T}-a1`]);
  const top = works[0]!;
  assert.equal(top.favorite, 300);
  assert.equal(top.media.length, 1);
  assert.ok(top.media[0]!.url.startsWith("/api/img-proxy"), "media is a signed proxy URL");
});

test("ignores sources without the use", async () => {
  const plain = `${T}-plain`;
  await source(plain, false);
  await work(`${T}-d1`, plain, { hoursBefore: 1, favorite: 999 });
  const works = await listWorks(new Date());
  assert.ok(!works.some((w) => w.id === `${T}-d1`));
});

test("excludes a stale backfill", async () => {
  const s = `${T}-s2`;
  await source(s);
  await sql`INSERT INTO articles (id, source_id, identity_key, url, title, published_at, discovered_at, timeline_at, media, raw, backfill, backfill_reason)
    VALUES (${`${T}-b1`}, ${s}, ${`${T}-b1`}, ${`https://x.com/a/status/${T}-b1`}, ${`${T}-b1`},
      now() - interval '3 days', now(), now() - interval '3 days',
      ${sql.json([{ kind: "image", url: "https://example.org/b1.png" }])},
      ${sql.json({ favorite: 500, retweet: 0, views: 0 })}, true, 'stale-on-discovery')`;
  const works = await listWorks(new Date());
  assert.ok(!works.some((w) => w.id === `${T}-b1`));
});

test("hides media when the source does not allow full text", async () => {
  const s = `${T}-s4`;
  await source(s, true, false);
  await work(`${T}-e1`, s, { hoursBefore: 1, favorite: 500 });
  const works = await listWorks(new Date());
  const w = works.find((x) => x.id === `${T}-e1`);
  assert.ok(w, "the work still ranks without full text");
  assert.equal(w.media.length, 0, "media is withheld without the source's full-text licence");
});

test("excludes a withdrawn work", async () => {
  const s = `${T}-s5`;
  await source(s);
  await work(`${T}-f1`, s, { hoursBefore: 1, favorite: 500, withdrawn: true });
  await work(`${T}-f2`, s, { hoursBefore: 1, favorite: 100 });
  const works = await listWorks(new Date());
  assert.ok(!works.some((w) => w.id === `${T}-f1`), "withdrawn work is gone");
  assert.ok(works.some((w) => w.id === `${T}-f2`), "the other work stays");
});

test("GET /api/site/aigc-works returns ranked works", async () => {
  const s = `${T}-s3`;
  await source(s);
  await work(`${T}-c1`, s, { hoursBefore: 2, favorite: 100 });
  await work(`${T}-c2`, s, { hoursBefore: 1, favorite: 500 });
  const res = await app!.inject({ method: "GET", url: "/api/site/aigc-works" });
  assert.equal(res.statusCode, 200);
  const body = res.json();
  assert.ok(typeof body.generatedAt === "string");
  const ids = body.works.map((w: { id: string }) => w.id);
  const c2 = ids.indexOf(`${T}-c2`);
  const c1 = ids.indexOf(`${T}-c1`);
  assert.ok(c2 >= 0 && c1 >= 0, "both works are present");
  assert.ok(c2 < c1, "the higher-engagement, fresher work ranks first");
});
