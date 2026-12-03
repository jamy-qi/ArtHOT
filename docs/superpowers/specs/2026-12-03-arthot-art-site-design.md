# ArtHOT 视觉艺术热点站改造设计

日期：2026-12-03
状态：设计已获批准

## 目标

把 AIHOT 默认的「AI 行业」示例站改造成 **ArtHOT**——一个视觉艺术/美术行业的热点站。改造范围集中在 `site/`（站名文案）和 `industry/`（分类、信源、提示词、门槛），引擎代码（`apps/`、`packages/`）不改。改完跑 `typecheck` 和 `test` 并同步修正测试里的 AI 行业例子。

## 已确认的决策（用户拍板）

| 项 | 值 |
|---|---|
| 站名 | ArtHOT |
| 行业词 | 艺术 |
| 领域定位 | 视觉艺术/美术：绘画、雕塑、版画、当代艺术、摄影、装置 |
| 信源 | 中英双语 |
| 精选口味 | 展览、拍卖、艺术家、机构（评论观点为次要，不进「重要」清单） |
| 日报报头计数 | 「N 个新展览」 |

## 改动清单

### 1. `site/site.ts` — 站名与文案

- `SITE.name`: `"ArtHOT"`
- `SITE.subject`: `"艺术"`
- `SITE.homeTitle`: `"ArtHOT — 艺术行业动态 · 每日精选与日报"`
- `SITE.topicsTitle`: 艺术主题目录页标题
- `SITE.description`: 一句话介绍（从艺术信源挑值得看的动态，聚簇事件，每日日报）
- `SITE.tagline`: `"值得关注的艺术动态"`
- `SITE.keywords`: `["艺术资讯", "艺术新闻", "艺术日报", "展览", "拍卖", "艺术市场"]`
- `SITE.organization.name`: `"ArtHOT"`
- `SITE.crawlerName`: `"ArtHOTBot/1.0"`
- `ABOUT.headline` / `ABOUT.lead` / `ABOUT.steps` / `ABOUT.copyright`: 换成艺术表述（展览、拍卖、艺术家、机构）
- `REPORTS.motto`: `SITE.subject`（自动跟随）；`REPORTS.descriptions`、`REPORTS.entry` 换成艺术语境
- `CARDS`: 各页分享图文案换成艺术语境
- `SEO_TITLES`: 换成艺术语境
- `footerNote`: `"由 AIHOT 开源框架驱动"` 保留

`ENGLISH` 保持 `null`（不做英文版）；`mcpPrefix` 保持 `"myhot"`（不能改，接口身份）；`PUBLIC_CATEGORIES`、`NAV.hidden`、`EDITION_TIMES` 保持不动。

### 2. `industry/taxonomy.ts` — 分类、标签、实体

**CATEGORIES（6 类）**，`key` 上线后不改：

| key | label | feedLabel | section | tagColor |
|---|---|---|---|---|
| exhibitions | 展览 | 艺术展览 | 展览开幕 | indigo |
| market | 市场 | 艺术市场 | 艺术市场 | turquoise |
| artists | 艺术家 | 艺术家动态 | 艺术家动态 | orange |
| institutions | 机构 | 机构动态 | 机构动态 | violet |
| criticism | 观点 | 评论与观点 | 评论与观点 | green（commentary: true） |
| heritage | 遗产 | 遗产与政策 | 遗产与政策 | purple |

**RELEASE**: `{ category: "exhibitions", tag: "展览开幕", unit: "个新展览" }`

**PLAIN_TERMS**: `["art", "artist", "gallery", "museum", "auction", "exhibition", "biennale", "curator"]`

**ITEM_TYPES（7 类）**:
`exhibition_opening`, `auction_result`, `artist_achievement`, `institution_event`, `market_trend`, `criticism_opinion`, `collection_heritage`

**CATEGORY_TAGS（分类标签，首个标签必选）**:
`"展览开幕", "拍卖成交", "市场行情", "画廊代理", "艺术家动态", "机构动态", "政策/监管", "文化遗产", "观点/评论", "其他"`

**TOPIC_TAGS（主题标签，艺术门类）**:
`"绘画", "雕塑", "版画", "摄影", "装置", "影像/新媒体", "行为艺术"`

**ENTITY_TAGS（实体标签，机构名）**: 见 ENTITIES 的 displayTag 非空项

**TAG_SYNONYMS / TAG_DISPLAY**: 换成艺术标签的归一化和展示名映射

**ENTITIES（机构名录，用于主题页「机构与画廊」组与身份词典）**:
MoMA、泰特美术馆、古根海姆、卢浮宫、大英博物馆、大都会艺术博物馆、蓬皮杜艺术中心、佳士得、苏富比、富艺斯、高古轩、佩斯画廊、卓纳画廊、豪瑟沃斯、UCCA、龙美术馆、余德耀美术馆、嘉德、保利

**IDENTITY_LEXICON / PUBLISHER_DOMAINS / IDENTITY_CONTEXT_ALIASES**: 换成上述艺术机构的身份词典与域名；艺术行业同样需要防张冠李戴（摘要/标题提到的机构必须在原文出现过），保留该机制。

### 3. `industry/topics.json` — 主题页

**groups**:
- `company` → `机构与画廊`（blurb: 追踪重点博物馆、拍卖行与画廊的展览、人事与动向）
- `field` → `艺术门类`（blurb: 按门类深挖：绘画、雕塑、摄影、装置……）
- `genre` → `内容类型`（blurb: 按内容形式看：展览、拍卖、艺术家、观点……）

**topics**:
- company 组（每项含 `entityId`）: moma, tate, guggenheim, louvre, british-museum, met, pompidou, christies, sothebys, phillips, gagosian, pace, david-zwirner, hauser-wirth, ucca, long-museum, yuz-museum, guardian（嘉德）, poly（保利）
- field 组（每项含 `tags`）: 绘画、雕塑、版画、摄影、装置、影像/新媒体、行为艺术
- genre 组（每项含 `tags`）: 展览开幕、拍卖成交、艺术家动态、机构动态、市场行情、观点/评论、遗产与政策

### 4. `industry/sources.json` — 信源（中英双语）

中文（`kind` 以 web_list / rss 为主）: 雅昌艺术网、艺术新闻中文版、Hi艺术、艺术中国
英文（`kind` 为 rss）: The Art Newspaper、Artnet News、Hyperallergic、Colossal、Artsy、Artforum、Ocula、e-flux

字段约定沿用现有格式：RSS 用 `feedUrl` + `_aihot.initialBackfillLimit`；官方/一手机构标 `T1`，媒体标 `T2`；`site_fulltext` / `syndicate_fulltext` 默认 `false`。RSS/网页地址实现时逐条验证；抓取失败的源在后台暂停或替换。

### 5. `industry/prompts/` — 精选标准与提示词

保留各文件的整体结构与安全边界，替换行业例子与词表：

- `prefilter.md`: AI 相关性 → 艺术相关性（PASS 视觉艺术/展览/拍卖/艺术家/机构/遗产信息，BLOCK 与艺术无关的普通内容）
- `selection-score.md`: 读者画像换成「关注视觉艺术、注意力有限的艺术爱好者、从业者、收藏者、画廊/拍卖从业者」；7 类内容类型换成艺术类型；五维权重表按艺术类型重排；「必须正常评价」换成重要展览开幕、拍卖纪录、艺术家获大奖、博物馆重大收藏/人事；「必须压住的噪声」换成画廊日常推广、课程培训广告、二手转卖软文
- `content-understanding.md`: 7 类 `itemType` 换成艺术类型，自洽映射（展览开幕↔`exhibition_opening` 等）
- `structure.md`: 类别/标签词表换成艺术分类，主体换成艺术机构
- `rules-domain.md`: AI 术语翻译规则 → 艺术术语翻译规则（艺术家名、机构名、流派、技法术语的中英处理）
- `mend-wording.md`（经 `wording.ts`）: `industry/wording.ts` 加艺术领域禁用/夸张词（重磅、炸裂等若适用），默认保持空或少量

### 6. `industry/english.ts` — 英文对照

`CATEGORY_EN`、`TAG_EN`、`TOPIC_EN`、`TOPIC_GROUP_EN`、`RELEASE_UNIT_EN` 换成艺术对应英文。`tests/industry-english.standalone.test.ts` 会校验都写到了。

### 7. `industry/selection.ts` — 门槛

`thresholds` 保持 `{ T1: 60, T1_5: 65, T2: 76 }`；`classes` 保留一个示范类 `gallery`（画廊，threshold 70，在 60–76 之间）——画廊官方账号的日常展览公告密集，读者要看的只是其中的重要展览。这是引擎「信源类别抬高门槛」机制的合理艺术对应（`tests/` 里该机制的测试依赖一个位于官方与媒体门槛之间的 class）；门槛值上线后需用自己的样本重新校准；`understandFloor`/`browseFloor` 保持。

### 8. 测试同步 — `tests/`

改 `industry/taxonomy.ts` 后，以下测试里写死的 AI 分类/标签/公司会失败，按「测规则不测写法」原则替换成艺术对应项（`ai-models`→`exhibitions`，`模型发布`→`展览开幕`，`Anthropic`/`OpenAI`→某艺术机构，`model_release`→`exhibition_opening` 等）：

- `analyze.test.ts`, `analyze-kill.test.ts`, `default-model.test.ts`（分析流程的 stub 返回）
- `category-corrections.test.ts`, `admin-corrections.test.ts`（分类修正）
- `content-freshness.test.ts`, `content-publication.test.ts`, `discovery-focus.test.ts`, `discovery-scope.test.ts`, `discovery-updates.test.ts`, `events.test.ts`, `grouping-reliability.test.ts`（数据入库的 category/tags）
- `daily-highlights.test.ts`, `english.test.ts`（日报分节/英文对照）
- `baidu-push.test.ts`（分类值）
- `mentions.standalone.test.ts`, `markdown-body.standalone.test.ts`（机构/页面名称例子）

不涉及 AI 行业语义的测试（`embedding-dimensions`、`media-performance` 等）不动。

## 验证

```bash
npm run typecheck
DATABASE_URL=postgres://127.0.0.1:5432/myhot_test npm test
npm run build -w @aihot/web && npm run test:web
```

改写提示词、重新校准门槛不会让测试失败（测试按渲染出的提示词认请求、门槛从 `selection.ts` 读）；只有写死 AI 行业例子、且测试意图被改动的用例需要同步。

## 未决/需用户后续自理

- 条款与隐私页 `site/pages/terms.md`、`privacy.md` 仍是模板，上线前需用户本人改写确认
- 品牌图标 `site/brand/` 仍是 AIHOT 占位，需用户换成自己的 Logo（不得用 AIHOT 名和 Logo）
- 精选门槛需用户用自己标注的样本（`scripts/eval-selection.ts`）重新校准
- 信源清单是示范，上线前在后台「信源」页换成自己行业真正要盯的源
