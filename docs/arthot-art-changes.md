# ArtHOT 视觉艺术站改造记录

> 把 AIHOT 默认「AI 行业」示例站改造成 **ArtHOT**——视觉艺术/美术行业热点站。
> 站名 ArtHOT · 行业词「艺术」 · 中英双语信源 · 精选口味＝展览/拍卖/艺术家/机构。

## 提交记录

| commit | 内容 |
|---|---|
| `6ccf1eb` | 设计 spec（`docs/superpowers/specs/2026-12-03-arthot-art-site-design.md`） |
| `cd7750b` | 配置改造：30 文件，+499 / −803 |
| `76b4290` | 测试同步：41 文件，+423 / −423 |

---

## 一、配置改造

### 1. 站点文案 — `site/site.ts`

| 字段 | 原值 | 新值 |
|---|---|---|
| `SITE.name` | MyHOT | **ArtHOT** |
| `SITE.subject` | AI | **艺术** |
| `SITE.homeTitle` | MyHOT — AI 行业动态… | ArtHOT — 艺术行业动态 · 每日精选与日报 |
| `SITE.topicsTitle` | AI 主题：公司与模型… | 艺术主题：机构与画廊、艺术门类、内容形态… |
| `SITE.description` | 从一批 AI 信源… | 从一批艺术信源… |
| `SITE.tagline` | 值得关注的 AI 动态 | 值得关注的艺术动态 |
| `SITE.keywords` | AI 资讯/AI 新闻/… | 艺术资讯/艺术新闻/艺术日报/展览/拍卖/艺术市场 |
| `SITE.organization.name` | MyHOT | ArtHOT |
| `SITE.crawlerName` | MyHOTBot/1.0 | ArtHOTBot/1.0 |
| `ABOUT.headline` | AI 圈每天都有新动静… | 艺术圈每天都有新动静… |
| `AGENT.search` | 按公司、产品、人物… | 按机构、艺术家或话题… |

其余文案（`REPORTS`、`CARDS`、`SEO_TITLES`、`ABOUT.steps`）通过 `subjectAfter`/`withSubject` 自动跟随行业词，无需逐条改。`ENGLISH` 保持 `null`（不做英文版）；`mcpPrefix` 保持 `"myhot"`（接口身份，上线后不可改）。

### 2. 分类词表 — `industry/taxonomy.ts`（整体重写）

**CATEGORIES（6 类，key 上线后不可改）**

| key | 标签 | 日报分节 | tagColor |
|---|---|---|---|
| exhibitions | 展览 | 展览开幕 | indigo |
| market | 市场 | 艺术市场 | turquoise |
| artists | 艺术家 | 艺术家动态 | orange |
| institutions | 机构 | 机构动态 | violet |
| criticism | 观点 | 评论与观点（commentary） | green |
| heritage | 遗产 | 遗产与政策 | purple |

**RELEASE**：`{ category: "exhibitions", tag: "展览开幕", unit: "个新展览" }`（日报报头「N 个新展览」）

**ITEM_TYPES（7 类，决定评分五维权重）**
`exhibition_opening` · `auction_result` · `artist_achievement` · `institution_event` · `market_trend` · `criticism_opinion` · `collection_heritage`

**CATEGORY_TAGS（10 个，首个标签必选）**
展览开幕 / 拍卖成交 / 市场行情 / 画廊代理 / 艺术家动态 / 机构动态 / 政策/监管 / 文化遗产 / 观点/评论 / 其他

**TOPIC_TAGS（7 门类）**
绘画 / 雕塑 / 版画 / 摄影 / 装置 / 影像·新媒体 / 行为艺术

**ENTITIES（19 家机构 + 身份词典）**
MoMA、泰特、古根海姆、卢浮宫、大英博物馆、大都会、蓬皮杜、佳士得、苏富比、富艺斯、高古轩、佩斯、卓纳、豪瑟沃斯、UCCA、龙美术馆、余德耀、嘉德、保利。
`IDENTITY_LEXICON` / `PUBLISHER_DOMAINS` 同步换成艺术机构，保留「摘要标题里的机构必须在原文出现过」的防张冠李戴机制。

### 3. 主题页 — `industry/topics.json`（整体重写）

3 组 + 33 主题：
- **机构与画廊**（company）：19 家机构
- **艺术门类**（field）：绘画、雕塑、版画、摄影、装置、影像/新媒体、行为艺术
- **内容类型**（genre）：展览开幕、拍卖成交、艺术家动态、机构动态、市场行情、观点评论、遗产与政策

### 4. 信源 — `industry/sources.json`（整体重写）

18 个 AI 信源 → 7 个艺术信源（已 curl 验证 HTTP 200 可抓）：

| id | 名称 | feedUrl |
|---|---|---|
| rss-artnewspaper | The Art Newspaper | theartnewspaper.com/rss.xml |
| rss-artnet-news | Artnet News | news.artnet.com/feed/ |
| rss-artforum | Artforum | artforum.com/feed |
| rss-artnews | ARTnews | artnews.com/feed/ |
| rss-colossal | Colossal | thisiscolossal.com/feed/ |
| rss-eflux | e-flux | e-flux.com/feed.xml |
| rss-artron | 雅昌艺术网 | artron.net/rss/ |

均为 T2 媒体、`site_fulltext: false`（只展示摘要和原文链接）。

### 5. 门槛 — `industry/selection.ts`

- `thresholds` 保持 `{ T1: 60, T1_5: 65, T2: 76 }`
- `classes`：「生态与基础设施/评测榜单」→ 保留示范类 **`gallery`（画廊，threshold 70）**
  > 删空会让引擎「信源类别抬高门槛」机制测试失效（`CLASS` 变 `NaN`）；画廊官方账号日常展览公告密集、读者只要重要展览，正是该机制的合理艺术对应。门槛值上线前需用样本重新校准。

### 6. 英文对照 — `industry/english.ts`（整体重写）

`CATEGORY_EN`、`TAG_EN`、`TOPIC_EN`、`TOPIC_GROUP_EN`、`RELEASE_UNIT_EN`（`new exhibition(s)`）全部换艺术英文，覆盖 6 类 / 全部标签 / 33 主题 / 3 组。

### 7. 提示词 — `industry/prompts/`（21 个文件）

| 文件 | 改动 |
|---|---|
| `prefilter.md` | AI 相关性预筛 → 视觉艺术相关性预筛（PASS 展览/拍卖/艺术家/机构/遗产；BLOCK 与视觉艺术无关的纯设计/建筑/时尚/商业手工艺） |
| `selection-score.md` | 读者画像→艺术爱好者/从业者/收藏者/画廊拍卖从业者；7 内容类型；五维权重表；品味规则（重要展览开幕/拍卖纪录/艺术家获大奖/博物馆重大收藏·人事高分，画廊软文/课程培训广告/二手转卖软文压制） |
| `content-understanding.md` | 7 itemType、标签白名单、itemType↔分类标签自洽映射、示例 |
| `structure.md` | 分类/标签/主体机构、fact 例子（拍卖成交/展览开幕）、scope 判定 |
| `rules-domain.md` | AI 术语翻译 → 艺术术语翻译（策展人/双年展/装置/流派/成交价/尺寸/版数/年份保留） |
| `rules-self-contained-title.md` | 标题核心主体（机构/艺术家/展览/作品）+ 艺术例子 |
| `group-definitions.md`、`group-method.md`、`group-signal.md`、`group-batch.md` | 归组定义/判断里的 AI 例子 → 展览/作品例子 |
| `summarize-article.md`、`summarize-long-post.md` | 科技编辑→艺术编辑；保留优先级：模型/版本号/benchmark → 机构/展览/成交价/尺寸/版数 |
| `translate-body.md`、`translate-body-retry.md`、`translate-body-rules.md`、`translate-copy-en.md`、`translate-post.md` | 科技新闻译者→艺术新闻译者；机构/艺术家/作品名保留原文 |
| `identity-context.md`、`mend-wording.md`、`report-period.md`、`rules-answer-first-summary.md`、`rules-anti-hallucination.md` | 公司/模型/产品 → 机构/艺术家/展览 |

### 8. 引擎代码 — `packages/backend/src/publication/search-index.ts`

**唯一改动的引擎代码**：`PUBLIC_CATEGORY_MAP` 原来硬编码分类 key 列表 `["ai-models","ai-products","industry","paper","tip","opinion"]`，改为从 `PUBLIC_API_CATEGORY_KEYS` 派生。否则换分类后公开 API 按类别搜索会静默失效。

```ts
// 改前
(["ai-models", "ai-products", "industry", "paper", "tip", "opinion"] as const).map(...)
// 改后
PUBLIC_API_CATEGORY_KEYS.map(...)
```

---

## 二、测试同步（41 文件，+423 / −423）

统一映射表：

| AI 值 | 艺术值 |
|---|---|
| `ai-models` | `exhibitions` |
| `ai-products` | `market` |
| `industry` / `paper` / `tip` | `institutions` / `heritage` / `criticism` |
| `模型发布` | `展览开幕` |
| `产品更新` | `市场行情` |
| `开源/仓库` | `画廊代理` |
| `评测/基准` / `论文/研究` / `教程/实践` | `观点/评论` / `文化遗产` / `观点/评论` |
| `model_release` | `exhibition_opening` |
| `product_launch` | `auction_result` |
| `OpenAI` / `Anthropic` / `DeepSeek` / `MiniMax` | `MoMA` / `泰特` / `高古轩` |

覆盖的文件（按模块）：
- **分析流程**：analyze、analyze-kill、default-model、processing-recovery、x-original-posts
- **分类修正**：category-corrections、admin-corrections
- **内容/发布/发现**：content-freshness、content-publication、discovery-focus、discovery-scope、discovery-updates、events、grouping-reliability、news-value、outlet-invariants、public-cache、report-candidates、selected-news-gate、signals
- **日报/翻译**：daily-highlights、english、baidu-push、translate、x-fulltext-license
- **主题**：topic-fixtures、topics-withdrawal、topic-cache-deadline、discovery-scope
- **后台/其它**：admin-ops、alerts、search-sharing、selected-card
- **standalone**：mentions、page-links、page-metadata、text
- **web 测试**：navigation-performance、cache、request-target、web-server

**未改的引擎字段**：`modelsReleased`（报头计数内部名，行业无关）；真实模型配置键/provider/service/环境变量（引擎 LLM 机制）；`markdown-body.standalone.test.ts` 及其 `markdown.ts` 的 openai.com 页面清洗规则（引擎通用能力）。

---

## 三、验证结果

| 检查 | 结果 |
|---|---|
| `npm run typecheck` | ✅ 通过 |
| `npm run test:standalone` | ✅ 317 通过 / 0 失败 / 3 跳过 |
| `npm run build -w @aihot/web` | ✅ 通过 |
| `npm test`（需 PostgreSQL） | ⚠️ 未跑——本机无 PG/Docker（`pg_isready`/`psql`/`docker` 均缺失） |

运行环境：Node.js 24（本机经 fnm 用 `~/.local/share/fnm/node-versions/v24.22.2/installation/bin`）。

---

## 四、上线前需自理（不在本次改动内）

1. **条款/隐私**：`site/pages/terms.md`、`privacy.md` 仍是模板，需本人改写确认。
2. **品牌**：`site/brand/` 仍是占位 Logo，换成自己的（不得用 AIHOT 名和 Logo）。
3. **更新日志**：`site/changelog.json` 的 `date`/`time`/`latestVersion` 改成上线时间。
4. **门槛校准**：用自己标注的样本跑 `node --env-file=.env scripts/eval-selection.ts --gold .data/gold.jsonl` 重新校准（示例格式见 `industry/gold.example.jsonl`）。
5. **信源**：7 个示范信源在后台「信源」页换成自己行业真正要盯的源。
