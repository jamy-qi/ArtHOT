# AIGC 作品热榜模块设计

日期：2026-12-05
状态：待实现

## 目标

在 ArtHOT（视觉艺术行业热点站）上增加一个「AIGC 作品热榜」模块：自动从专用信源采集每天火起来的 AIGC 作品（图片 / 视频 / AI 音乐），按互动量排名，在 `/aigc` 页面以画廊形式展示。

## 范围

### 做

- 一个标准模块 `modules/aigc-works/`，名为 `@aihot/aigc-works`。
- 声明一个专用信源用途 `aigc-works`，运营在后台把 AI 艺术 / 作品的 X 账号标上它。
- 从这些信源最近 7 天的帖子里挑出带媒体、互动量非零的，按互动分排序。
- 一个公开页面 `/aigc`：图片网格画廊（缩略图 + 标题 + 作者 + 互动量 + 原文链接），顶部「今日热榜」。
- 侧栏加「AIGC 作品」条目，手机底栏加一个 tab。
- 一个 HTTP 接口 `GET /api/site/aigc-works`。
- 模块测试（排序逻辑、接口、质量门）。

### 不做（v1 之外）

- 独立作品表、新的模型步骤写标题、后台审核 / 纠偏页。
- 分页（v1 返回固定上限，页面一次性展示）。
- 双语英文版（`en: true`）。
- RSS / MCP / 站点地图等额外出口。

## 背景事实（已核实）

- `modules/` 目前为空，`site/modules/` 三份清单（`index.ts` / `server.ts` / `web.ts`）都是空数组。
- 引擎已通过 SocialData 把 X 帖子的互动量存进素材的 `raw` 字段：`{ favorite, retweet, views }`（`packages/backend/src/sources/x.ts:192` 的 `tweetToCandidate`），但从未用于排名。现有热度按「独立来源数」算，与此无关。
- X 帖子的媒体（图片 / 视频）已存进 `media` 字段（`MediaItem`，`packages/backend/src/content/materials.ts`）。
- 模块插口齐全：`ServerModule`（`packages/backend/src/modules.ts`）有 `http`、`sourceUses`、`schedules`、`queues`、`models` 等；`WebModule`（`apps/web/app/modules.ts`）有 `sidebar`、`tabs`。
- `sourceUses` 机制（`packages/backend/src/sources/uses.ts`）：模块声明用途后，后台信源页出现该用途选项；`readsWhole` 对「有用途」的信源返回 true，模块自己读它的帖子（见 `article_discoveries`，帖子可能被记到其发布方名下）。
- 网页 loader 用 `loadOr404(apiIn(path))` 从 api 进程读数据（`apps/web/app/routes/all.tsx`）。
- 图片代理：`proxiedImage(url, mode)`（`packages/backend/src/media/imgproxy.ts`）生成签名代理 URL。

## 架构

```
X 账号（AI 艺术/作品）
  └─ 后台标上用途 "aigc-works"（participation_mode: isolated 或 editorial）
       └─ 引擎照常采集 → articles（media / raw.favorite / raw.retweet / raw.views 已在库里）
            └─ 模块 server.ts 的 http 路由 GET /api/site/aigc-works
                 └─ 读这些信源的帖子 → 质量门 → 互动分排序 → 返回 JSON
                      └─ 网页 /aigc 的 loader 拉取 → 画廊
```

## 组件

### 1. `modules/aigc-works/module.ts`

`defineModule`：`name: "aigc-works"`，`pages: [{ path: "aigc", file: "routes/aigc.tsx" }]`。无 `en`、无 `admin`、无 `apiPaths`（接口经 `server.ts` 的 `http` 注册）。

### 2. `modules/aigc-works/server.ts`

`defineServerModule`：

- `name: "aigc-works"`。
- `sourceUses: { "aigc-works": { label: "AIGC 作品热榜", minutes: 60 } }`。
- `http(app)`：注册 `GET /api/site/aigc-works`，返回 `{ generatedAt, works: Work[] }`。
- 无 `schedules`、`queues`、`models`（v1 不新调模型）。

### 3. `modules/aigc-works/rank.ts`（排序与读取逻辑，纯函数便于测试）

输入：`now: Date`、读取器依赖。输出：排序后的 `Work[]`。

`Work` 形状：

```ts
interface Work {
  id: string;            // article id
  url: string;           // 原文链接（X 帖子地址）
  title: string;         // 帖文首行截断（沿用引擎给 X 帖子定的 title）
  author: string;        // X handle（@ 用户名）
  publishedAt: string | null; // ISO
  media: MediaItem[];    // 经 proxiedImage 签名后的缩略图 / 视频封面
  favorite: number;
  retweet: number;
  views: number;
  score: number;
}
```

步骤：

1. 找出 `sources` 表中 `uses` 含 `aigc-works` 的信源 id。
2. 查这些信源的 `articles`（连同 `article_discoveries` 的归属，见 `sources/uses.ts` 的说明），条件：
   - `newsCondition`（非历史 / 非回灌，`packages/backend/src/content/materials.ts`）。
   - `media` 非空。
   - 时间在最近 7 天窗口内（按 `timeline_at`）。
3. 读 `raw->>'favorite'`、`raw->>'retweet'`、`raw->>'views'` 为数字（缺省 0）。
4. 互动分：

   ```
   engagement = favorite + 3 * retweet + round(views / 100)
   ageHours   = (now - timeline_at) / 3600_000
   score      = engagement / (ageHours + 12)
   ```

5. 过滤 `engagement === 0` 的帖子（不火）。
6. 按 `score` 降序，取前 `LIMIT`（默认 60）。

权重（`3`、`100`、`12`）作为 `rank.ts` 顶部的具名常量集中一处，上线看真实数据再调。

### 4. `modules/aigc-works/routes/aigc.tsx`

React Router 路由模块（模式同 `apps/web/app/routes/all.tsx`）：

- `loader`：`loadOr404(apiIn("/aigc-works", locale))`（沿用 `api.server` 与 `i18n` 的 `apiIn`）。
- `meta`：页面标题「AIGC 作品」。
- 组件：顶部「今日热榜」标题 + 网格画廊。每个卡片：媒体缩略图（图片代理 URL）、标题、作者、互动量（赞 / 转 / 观看，用 `formatCount`）、原文链接。
- `handle` 声明页面所属 tab（`screenTab`）。

### 5. `modules/aigc-works/web.tsx`

`defineWebModule`：

- `sidebar`：一个 section（`section: L("AIGC", "AIGC")`），含一项 `{ to: "/aigc", label: L("AIGC 作品", "AIGC Works"), icon: … }`。
- `tabs`：手机底栏加一项 `{ key: "aigc", to: "/aigc", label: L("AIGC", "AIGC"), icon: … }`。

### 6. 登记

- `site/modules/index.ts`：`MODULES` 加 `aigc-works` 的 module 声明。
- `site/modules/server.ts`：`SERVER_MODULES` 加 `aigc-works` 的 server 模块。
- `site/modules/web.ts`：`WEB_MODULES` 加 `aigc-works` 的 web 模块。
- `site/package.json`：`dependencies` 加 `"@aihot/aigc-works": "workspace:*"`。
- `Dockerfile`：`COPY modules/aigc-works/package.json modules/aigc-works/`（照其他包）。

## 错误处理

- 信源没有标用途 / 没有帖子：返回空列表，页面显示空状态（沿用 `EmptyState`）。
- `raw` 里互动量字段缺失：按 0 计，最终被 `engagement === 0` 过滤。
- 无媒体：不进榜。
- 接口读库失败：走 api 进程统一的错误处理（抛出后由 Fastify 处理）。

## 测试

`modules/aigc-works/tests/aigc-works.test.ts`（数据库测试，`npm test` 一起跑，库名 `_test` / `_ci`）：

- 排序：给定多帖不同互动量与时间，断言分数与顺序正确（含时间衰减方向）。
- 质量门：无媒体、互动量为 0、超 7 天窗口的帖子被排除。
- 接口：`GET /api/site/aigc-works` 返回排序正确的 JSON，空数据返回空列表。
- 权重与衰减：断言常量驱动的公式（不依赖运行机器时区，时间用显式 UTC）。

网页侧：`npm run build -w @aihot/web && npm run test:web`，并跑 `npm run typecheck`。

## 验证命令

```bash
npm run typecheck
DATABASE_URL=postgres://127.0.0.1:5432/arthot_test npm test
npm run build -w @aihot/web && npm run test:web
```
