# AIGC 作品热榜模块 实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 新增 `aigc-works` 模块：从标了专用信源用途的 X 信源里按互动分排出「今日 AIGC 作品热榜」，在 `/aigc` 页面以画廊展示。

**Architecture:** 复用现有采集（图片/视频和互动量 `raw.favorite/retweet/views` 已在 `articles` 表里），模块只做「读 + 排 + 展示」。后端 `server.ts` 声明信源用途 `aigc-works` 并注册 `GET /api/site/aigc-works`；`backend/rank.ts` 从 `articles` 查这些信源最近 7 天带媒体的帖子，按时间衰减互动分排序；`web.tsx` 加导航，`web/aigc.tsx` 是画廊页。

**Tech Stack:** Node.js 24 / TypeScript（无构建，直接运行）/ Fastify / React Router (SSR) / PostgreSQL / Tailwind CSS。规格见 `docs/superpowers/specs/2026-12-05-aigc-works-design.md`。

---

## 文件结构

```
modules/aigc-works/
├── package.json          # @aihot/aigc-works，exports ./module ./server ./web ./types
├── types.ts              # 纯类型：Work / WorkMedia / WorksResponse（前后端共享，无 import）
├── module.ts             # 地址声明：/aigc 页面
├── server.ts             # 后端插口：信源用途 + http 路由
├── backend/
│   └── rank.ts           # listWorks：查信源帖子 → 质量门 → 互动分排序
├── web.tsx               # 网页插口：侧栏条目 + 手机 tab
├── web/
│   └── aigc.tsx          # /aigc 画廊页（route module）
└── tests/
    └── aigc-works.test.ts # rank 逻辑 + API 路由测试

修改：
- site/modules/index.ts    # MODULES 加 aigc-works
- site/modules/server.ts   # SERVER_MODULES 加 aigc-works
- site/modules/web.ts      # WEB_MODULES 加 aigc-works
- site/package.json        # dependencies 加 @aihot/aigc-works
- Dockerfile               # COPY modules/aigc-works/package.json
```

编译归属：`package.json`/`types.ts`/`module.ts`/`server.ts`/`backend/*`/`tests/*` 由 `tsc -p modules` 检查；`web.tsx`/`web/*` 由 `apps/web` 的 typecheck（`react-router typegen && tsc -p .`）检查。

---

## Task 1: 模块脚手架（package.json + types.ts + module.ts）

**Files:**
- Create: `modules/aigc-works/package.json`
- Create: `modules/aigc-works/types.ts`
- Create: `modules/aigc-works/module.ts`

- [ ] **Step 1: 创建 `modules/aigc-works/package.json`**

```json
{
  "name": "@aihot/aigc-works",
  "private": true,
  "type": "module",
  "exports": {
    "./module": "./module.ts",
    "./server": "./server.ts",
    "./web": "./web.tsx",
    "./types": "./types.ts"
  },
  "dependencies": {
    "@aihot/backend": "*",
    "@aihot/contracts": "*"
  }
}
```

- [ ] **Step 2: 创建 `modules/aigc-works/types.ts`**（纯类型，前后端共享）

```ts
// The AIGC works leaderboard's shapes, shared by the backend (rank.ts) and the web page (web/aigc.tsx).
// Pure types: imported by both compilation projects, so no runtime imports here.

export interface WorkMedia {
  kind: "image" | "video";
  /** Signed image-proxy URL of the image, or of the video's poster. */
  url: string;
  /** The video's cover, proxied; null for images and videos without a poster. */
  poster: string | null;
  width: number | null;
  height: number | null;
  alt: string | null;
}

export interface Work {
  id: string;
  /** The original post (X status) URL. */
  url: string;
  /** The post's first line, truncated by the engine. */
  title: string;
  /** The X handle that posted it. */
  author: string;
  publishedAt: string | null;
  media: WorkMedia[];
  favorite: number;
  retweet: number;
  views: number;
  /** Time-decayed engagement score; higher is hotter. */
  score: number;
}

export interface WorksResponse {
  generatedAt: string;
  works: Work[];
}
```

- [ ] **Step 3: 创建 `modules/aigc-works/module.ts`**

```ts
// The AIGC works leaderboard's address: one public page.
import { defineModule } from "@aihot/contracts/modules";

export default defineModule({
  name: "aigc-works",
  pages: [{ path: "aigc", file: "web/aigc.tsx" }],
});
```

- [ ] **Step 4: 提交**

```bash
git add modules/aigc-works/package.json modules/aigc-works/types.ts modules/aigc-works/module.ts
git commit -m "feat(aigc-works): module scaffold with shared types and page address"
```

---

## Task 2: `backend/rank.ts` 排序逻辑（TDD）

**Files:**
- Create: `modules/aigc-works/backend/rank.ts`
- Create: `modules/aigc-works/tests/aigc-works.test.ts`

- [ ] **Step 1: 写失败测试**

创建 `modules/aigc-works/tests/aigc-works.test.ts`（先只测 `listWorks` 排序与质量门；Task 3 再补 API 测试）：

```ts
import { tag } from "../../../tests/setup.ts";
import assert from "node:assert/strict";
import { after, test } from "node:test";
import { closeDb, sql } from "@aihot/backend/db";
import { listWorks, USE } from "../backend/rank.ts";

const T = `aw-${tag()}`;

after(async () => {
  await closeDb();
});

async function source(id: string, withUse = true) {
  await sql`INSERT INTO sources (id, name, kind, participation_mode, uses)
    VALUES (${id}, ${id}, 'x_search', 'isolated', ${withUse ? [USE] : []})`;
}

interface WorkOpts {
  hoursBefore: number;
  favorite?: number;
  retweet?: number;
  views?: number;
  media?: boolean;
}

async function work(id: string, sourceId: string, opts: WorkOpts) {
  const at = new Date(Date.now() - opts.hoursBefore * 3600_000);
  const media = opts.media === false ? [] : [{ kind: "image", url: `https://example.org/${id}.png` }];
  await sql`INSERT INTO articles (id, source_id, identity_key, url, title, author, published_at, timeline_at, media, raw)
    VALUES (${id}, ${sourceId}, ${id}, ${`https://x.com/a/status/${id}`}, ${id}, 'creator', ${at}, ${at},
      ${sql.json(media)}, ${sql.json({ favorite: opts.favorite ?? 0, retweet: opts.retweet ?? 0, views: opts.views ?? 0 })})`;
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
```

- [ ] **Step 2: 运行，确认失败**

```bash
DATABASE_URL=postgres://127.0.0.1:5432/arthot_test npm test -- --test-name-pattern="aigc-works"
```

Expected: 失败，报 `Cannot find module '../backend/rank.ts'`（或 `listWorks is not a function`）。

- [ ] **Step 3: 写 `modules/aigc-works/backend/rank.ts`**

```ts
// Rank the posts of sources marked for the AIGC works leaderboard by a time-decayed engagement score.
import { sql, type Db } from "@aihot/backend/db";
import { newsCondition, type MediaItem } from "@aihot/backend/content/materials";
import { proxiedImage } from "@aihot/backend/media/imgproxy";
import type { Work, WorkMedia } from "../types.ts";

/** The source use the operator marks AI-art accounts with (server.ts declares it). */
export const USE = "aigc-works";
/** How far back the leaderboard looks, by the post's timeline time. */
export const WINDOW_MS = 7 * 24 * 3600_000;
/** How many works the page shows. */
export const LIMIT = 60;
/** One retweet counts as this many favorites. */
export const RETWEET_WEIGHT = 3;
/** Views are divided by this before adding, so they weigh like favorites. */
export const VIEWS_DIVISOR = 100;
/** Hours added to a post's age so a brand-new post is not infinite. */
export const AGE_HOURS_OFFSET = 12;

interface Row {
  id: string;
  url: string;
  title: string;
  author: string | null;
  published_at: Date | null;
  timeline_at: Date;
  media: MediaItem[];
  raw: { favorite?: number; retweet?: number; views?: number } | null;
}

const num = (v: unknown): number => (typeof v === "number" && Number.isFinite(v) ? v : 0);

function mediaView(m: MediaItem): WorkMedia | null {
  const source = m.kind === "video" && m.poster ? m.poster : m.url;
  const url = proxiedImage(source, "card");
  if (!url) return null;
  return {
    kind: m.kind === "video" ? "video" : "image",
    url,
    poster: m.kind === "video" && m.poster ? proxiedImage(m.poster, "card") : null,
    width: m.width ?? null,
    height: m.height ?? null,
    alt: m.alt ?? null,
  };
}

export async function listWorks(now: Date = new Date(), db: Db = sql): Promise<Work[]> {
  const sources = await db<{ id: string }[]>`SELECT id FROM sources WHERE ${USE} = ANY(uses)`;
  if (sources.length === 0) return [];
  const ids = sources.map((s) => s.id);
  const windowStart = new Date(now.getTime() - WINDOW_MS);
  const rows = await db<Row[]>`
    SELECT a.id, a.url, a.title, a.author, a.published_at, a.timeline_at, a.media, a.raw
    FROM articles a
    WHERE (a.source_id = ANY(${ids}::text[])
       OR a.id IN (SELECT article_id FROM article_discoveries WHERE source_id = ANY(${ids}::text[])))
      AND ${newsCondition}
      AND jsonb_array_length(a.media) > 0
      AND a.timeline_at >= ${windowStart}`;
  return rows
    .map((row) => {
      const favorite = num(row.raw?.favorite);
      const retweet = num(row.raw?.retweet);
      const views = num(row.raw?.views);
      const engagement = favorite + RETWEET_WEIGHT * retweet + Math.round(views / VIEWS_DIVISOR);
      const ageHours = Math.max(0, (now.getTime() - row.timeline_at.getTime()) / 3600_000);
      const media = row.media.map(mediaView).filter((m): m is WorkMedia => m !== null);
      return {
        work: {
          id: row.id,
          url: row.url,
          title: row.title,
          author: row.author ?? "",
          publishedAt: row.published_at?.toISOString() ?? null,
          media,
          favorite,
          retweet,
          views,
          score: engagement / (ageHours + AGE_HOURS_OFFSET),
        } satisfies Work,
        engagement,
      };
    })
    .filter((w) => w.engagement > 0 && w.work.media.length > 0)
    .sort((a, b) => b.work.score - a.work.score)
    .slice(0, LIMIT)
    .map((w) => w.work);
}
```

- [ ] **Step 4: 运行，确认通过**

```bash
DATABASE_URL=postgres://127.0.0.1:5432/arthot_test npm test -- --test-name-pattern="aigc-works"
```

Expected: 4 个测试全部 PASS。

- [ ] **Step 5: 提交**

```bash
git add modules/aigc-works/backend/rank.ts modules/aigc-works/tests/aigc-works.test.ts
git commit -m "feat(aigc-works): rank works by time-decayed engagement"
```

---

## Task 3: `server.ts` 信源用途 + API 路由（TDD）

**Files:**
- Create: `modules/aigc-works/server.ts`
- Modify: `modules/aigc-works/tests/aigc-works.test.ts`

- [ ] **Step 1: 补 API 测试（失败）**

在 `tests/aigc-works.test.ts` 顶部改 import、加 app 安装与生命周期：

```ts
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
```

文件末尾追加：

```ts
test("GET /api/site/aigc-works returns ranked works", async () => {
  const s = `${T}-s3`;
  await source(s);
  await work(`${T}-c1`, s, { hoursBefore: 2, favorite: 100 });
  await work(`${T}-c2`, s, { hoursBefore: 1, favorite: 500 });
  const res = await app!.inject({ method: "GET", url: "/api/site/aigc-works" });
  assert.equal(res.statusCode, 200);
  const body = res.json();
  assert.ok(typeof body.generatedAt === "string");
  assert.deepEqual(body.works.map((w: { id: string }) => w.id), [`${T}-c2`, `${T}-c1`]);
});
```

- [ ] **Step 2: 运行，确认失败**

```bash
DATABASE_URL=postgres://127.0.0.1:5432/arthot_test npm test -- --test-name-pattern="aigc-works"
```

Expected: 新测试失败（`Cannot find module '../server.ts'`）。

- [ ] **Step 3: 写 `modules/aigc-works/server.ts`**

```ts
// The backend of the AIGC works leaderboard: a source use and one HTTP route.
import { defineServerModule } from "@aihot/backend/modules";
import { listWorks } from "./backend/rank.ts";

export default defineServerModule({
  name: "aigc-works",
  sourceUses: { "aigc-works": { label: "AIGC 作品热榜", minutes: 60 } },
  http(app) {
    app.get("/api/site/aigc-works", async () => {
      const works = await listWorks();
      return { generatedAt: new Date().toISOString(), works };
    });
  },
});
```

- [ ] **Step 4: 运行，确认全部通过**

```bash
DATABASE_URL=postgres://127.0.0.1:5432/arthot_test npm test -- --test-name-pattern="aigc-works"
```

Expected: 5 个测试全部 PASS。

- [ ] **Step 5: 提交**

```bash
git add modules/aigc-works/server.ts modules/aigc-works/tests/aigc-works.test.ts
git commit -m "feat(aigc-works): source use and API route"
```

---

## Task 4: `web.tsx` 导航 + `web/aigc.tsx` 画廊页

**Files:**
- Create: `modules/aigc-works/web.tsx`
- Create: `modules/aigc-works/web/aigc.tsx`

- [ ] **Step 1: 写 `modules/aigc-works/web.tsx`**

```tsx
// What the AIGC works leaderboard adds to the site's navigation.
import { defineWebModule } from "@aihot/web/modules";
import { IconSparkles } from "@aihot/web/components/icons";
import { L } from "@aihot/web/lib/i18n";

export default defineWebModule({
  name: "aigc-works",
  sidebar: {
    section: L("AIGC", "AIGC"),
    items: [{ to: "/aigc", label: L("AIGC 作品", "AIGC Works"), icon: IconSparkles }],
  },
  tabs: [{ key: "aigc", to: "/aigc", label: L("AIGC", "AIGC"), icon: IconSparkles }],
});
```

- [ ] **Step 2: 写 `modules/aigc-works/web/aigc.tsx`**

```tsx
import { useLoaderData } from "react-router";
import type { LoaderArgs, MetaFunction } from "@aihot/web/lib/route-types";
import type { Work, WorksResponse } from "../types";
import { apiIn, L, localeOf } from "@aihot/web/lib/i18n";
import { cachedPage, loadOr404, pageHeaders, pagePathname } from "@aihot/web/lib/api.server";
import { pageReuse } from "@aihot/web/lib/page-reuse";
import { titled } from "@aihot/web/lib/seo";
import { EmptyState } from "@aihot/web/components/ui/Page";
import { formatCount } from "@aihot/web/lib/format";
import type { Screen } from "@aihot/web/components/shell/screens";

export const handle: Screen = { tab: "aigc", name: L("AIGC 作品", "AIGC Works") };
export { pageHeaders as headers };
export const { clientLoader, shouldRevalidate } = pageReuse<typeof loader>();

export async function loader({ request }: LoaderArgs) {
  const data = await loadOr404<WorksResponse>(apiIn("/aigc-works", localeOf(pagePathname(request))), { signal: request.signal });
  return cachedPage(60, { data });
}

export const meta: MetaFunction = () => [{ title: titled("AIGC 作品") }];

function WorkCard({ work, rank }: { work: Work; rank: number }) {
  const thumb = work.media[0];
  return (
    <a href={work.url} target="_blank" rel="noreferrer" className="group block overflow-hidden rounded-xl border border-border bg-surface">
      <div className="relative aspect-square overflow-hidden bg-muted">
        {thumb ? (
          <img src={thumb.url} alt={thumb.alt ?? work.title} loading="lazy" className="h-full w-full object-cover transition group-hover:scale-[1.03]" />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-muted" />
        )}
        <span className="absolute left-2 top-2 rounded-md bg-black/60 px-1.5 py-0.5 text-xs font-semibold text-white">
          {rank}
        </span>
      </div>
      <div className="space-y-1 p-3">
        <p className="line-clamp-2 text-sm font-medium leading-snug">{work.title}</p>
        <p className="text-xs text-muted">@{work.author}</p>
        <p className="text-xs text-muted">
          {formatCount(work.favorite)} 赞 · {formatCount(work.retweet)} 转 · {formatCount(work.views)} 看
        </p>
      </div>
    </a>
  );
}

export default function AigcWorksPage() {
  const { data } = useLoaderData<typeof loader>();
  if (data.works.length === 0) {
    return <EmptyState title={L("还没有 AIGC 作品", "No AIGC works yet")} />;
  }
  return (
    <div className="mx-auto max-w-5xl px-4 py-6">
      <h1 className="mb-2 text-2xl font-semibold">{L("AIGC 作品热榜", "AIGC Works")}</h1>
      <p className="mb-6 text-sm text-muted">{L("近 7 天按互动量排行的 AI 作品", "AI works by engagement, last 7 days")}</p>
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
        {data.works.map((w, i) => (
          <WorkCard key={w.id} work={w} rank={i + 1} />
        ))}
      </div>
    </div>
  );
}
```

- [ ] **Step 3: 提交**

```bash
git add modules/aigc-works/web.tsx modules/aigc-works/web/aigc.tsx
git commit -m "feat(aigc-works): navigation and gallery page"
```

---

## Task 5: 登记模块（site/modules 三份清单 + 依赖 + Dockerfile）

**Files:**
- Modify: `site/modules/index.ts`
- Modify: `site/modules/server.ts`
- Modify: `site/modules/web.ts`
- Modify: `site/package.json`
- Modify: `Dockerfile`

- [ ] **Step 1: `site/modules/index.ts`**

把文件改成：

```ts
// The modules this site runs (modules/<name>/, see docs/architecture.md). A module has a line in each list
// it has an entry for: here for its addresses (module.ts), in server.ts for its backend, in web.ts for its
// pages' parts. Each list keeps the order its entries appear in on the site.
import type { ModuleDeclaration } from "@aihot/contracts/modules";
import aigcWorks from "@aihot/aigc-works/module";

export const MODULES: readonly ModuleDeclaration[] = [aigcWorks];
```

- [ ] **Step 2: `site/modules/server.ts`**

```ts
// The backend of the site's modules, installed by the api and the worker when they start (site/modules/index.ts).
import type { ServerModule } from "@aihot/backend/modules";
import aigcWorks from "@aihot/aigc-works/server";

export const SERVER_MODULES: readonly ServerModule[] = [aigcWorks];
```

- [ ] **Step 3: `site/modules/web.ts`**

```ts
// What the site's modules add to the web pages (site/modules/index.ts).
import type { WebModule } from "@aihot/web/modules";
import aigcWorks from "@aihot/aigc-works/web";

export const WEB_MODULES: readonly WebModule[] = [aigcWorks];
```

- [ ] **Step 4: `site/package.json` 加依赖**

在 `"exports": { … }` 之后加（注意 `sideEffects` 之后是 `exports`，`dependencies` 加在 `exports` 块之后）：

```json
  "dependencies": {
    "@aihot/aigc-works": "*"
  }
```

- [ ] **Step 5: `Dockerfile` 加 COPY**

在 `COPY site/package.json site/` 之后加一行：

```dockerfile
COPY modules/aigc-works/package.json modules/aigc-works/
```

- [ ] **Step 6: 安装并生成锁文件**

```bash
npm install
```

Expected: 成功，`package-lock.json` 更新，`node_modules/@aihot/aigc-works` 符号链接出现。

- [ ] **Step 7: 提交**

```bash
git add site/modules/index.ts site/modules/server.ts site/modules/web.ts site/package.json Dockerfile package-lock.json
git commit -m "feat(aigc-works): register module in site lists, deps and Dockerfile"
```

---

## Task 6: 全量验证

- [ ] **Step 1: 类型检查**

```bash
npm run typecheck
```

Expected: 全部通过（contracts / backend / api / worker / tests / modules / web）。

- [ ] **Step 2: 后端测试**

```bash
DATABASE_URL=postgres://127.0.0.1:5432/arthot_test npm test
```

Expected: 全绿，含新增 `aigc-works` 5 个测试。

- [ ] **Step 3: 网页构建与测试**

```bash
npm run build -w @aihot/web && npm run test:web
```

Expected: 构建成功，网页测试通过。

- [ ] **Step 4: 冒烟（站点跑起来后）**

```bash
node scripts/smoke.ts --base http://localhost:3000
```

Expected: 通过。打开 `/aigc` 看画廊页（空状态「还没有 AIGC 作品」），侧栏出现「AIGC 作品」，手机底栏出现「AIGC」tab。

---

## 自审记录

- 规格覆盖：信源用途（Task 3）、互动分排序（Task 2）、质量门（Task 2）、`/aigc` 页 + 导航（Task 4）、API 路由（Task 3）、登记（Task 5）、测试（Task 2/3）、验证命令（Task 6）。v1 范围外（独立表、模型写标题、后台纠偏）未包含，符合规格。
- 占位符：无 TBD/TODO；所有代码步骤含完整代码。
- 类型一致性：`Work`/`WorkMedia`/`WorksResponse` 在 `types.ts` 定义，`rank.ts` 与 `web/aigc.tsx` 引用一致；`USE` 常量在 `rank.ts` 定义、`server.ts` 与测试引用一致；模块名 `aigc-works`、页面路径 `aigc`、API 路径 `/api/site/aigc-works` 全文一致。
