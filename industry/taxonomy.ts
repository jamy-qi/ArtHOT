// 这个行业的分类体系：类别、标签词表、机构（主体）名录，以及防止张冠李戴的身份词典。
// 模型按这里的词表打标签，主题页（topics.json）按标签归类，筛选栏按类别分组。
// 换行业时：类别的 key 会出现在网址里（/all?category=…），上线后就不要再改；标签和名录可以随时增减。

/**
 * 网页上的类别（筛选栏、卡片角标、RSS 分类订阅）。key 是网址和接口里的身份，上线后不要改。
 * section 是日报里的分节标题（几个类别可以共用一节，按这里的顺序排）；guide 告诉结构抽取模型这一类收什么、
 * 和相邻类别的边界在哪（总的归类原则写在 prompts/structure.md 里）。
 * commentary 标出评论类（观点）：日报写过的事又有评论类的后续报道，只占一行快讯（报道它的信源够多时除外）。
 * 没归上类的资料在日报里放进第一个 key 为 institutions 的类别所在的节（没有就放最后一节）。
 * tagColor 是飞书推送卡片里跟在标题后面的这一类小标签的颜色（飞书 text_tag 的颜色名）。
 * feedLabel 是分类 RSS 标题里的名字（不写就用 label）。公开接口、RSS 和 MCP 里要把一类并进另一类发布，写在站点设置里（site/site.ts 的 PUBLIC_CATEGORIES）。
 */
export const CATEGORIES = [
  { key: "exhibitions", tagColor: "indigo", label: "展览", feedLabel: "艺术展览", section: "展览开幕", guide: "重要展览、双年展/艺博会、个展群展的开幕、预告与展讯。把展览本身当作主要信息的归此类；展览期间的策展观点、市场反应另归观点或市场。" },
  { key: "market", tagColor: "turquoise", label: "市场", feedLabel: "艺术市场", section: "艺术市场", guide: "拍卖成交与纪录、画廊代理与签约、收藏交易、艺术市场行情与数据。拍卖行、画廊的商业动作归此类；博物馆的收藏捐赠归机构。" },
  { key: "artists", tagColor: "orange", label: "艺术家", feedLabel: "艺术家动态", section: "艺术家动态", guide: "以艺术家本人为主体的动态：获奖、重要创作与委托、工作室与驻地、逝世或纪念。艺术家的个展开幕归展览，获奖归此类。" },
  { key: "institutions", tagColor: "violet", label: "机构", feedLabel: "机构动态", section: "机构动态", guide: "博物馆、美术馆、基金会、非营利空间的重大人事、收藏捐赠、政策调整、开馆闭馆与扩建。已发生的经营与治理动作归此类。" },
  { key: "criticism", tagColor: "green", label: "观点", feedLabel: "评论与观点", section: "评论与观点", guide: "重点是作者的艺术评论、策展观点、访谈、行业判断与复盘。讨论市场不自动归市场，作者是名人不自动归观点。", commentary: true },
  { key: "heritage", tagColor: "purple", label: "遗产", feedLabel: "遗产与政策", section: "遗产与政策", guide: "文化遗产保护、文物返还与追索、版权与政策法规、艺术教育与资助政策。真实事故或调查进展归此类，不归机构。" },
] as const satisfies ReadonlyArray<{ key: string; tagColor: string; label: string; feedLabel?: string; section: string; guide: string; commentary?: true }>;

/**
 * 这个行业最受关注的一类发布（艺术行业是新展览）：日报报头的“N 个新展览”、改分类后修订已出的报告都按它数。
 * category 是类别，tag 是标签，两者都对上才算；unit 接在数字后面。
 * 没有这样一类的行业设成 null，报头就不显示这个数。
 */
export const RELEASE: { category: string; tag: string; unit: string } | null = { category: "exhibitions", tag: "展览开幕", unit: "个新展览" };

/** 周报月报的总述可以直接写、不必在报道里找到出处的行业通用词（小写）。站名会自动算进去。 */
export const PLAIN_TERMS: readonly string[] = ["art", "artist", "gallery", "museum", "auction", "exhibition", "biennale", "curator", "painting", "sculpture"];

/**
 * 内容理解一步给每篇资料判的“内容类型”（写在 prompts/content-understanding.md 里，改了类型要同步改那份提示词）。
 * 评分提示词（prompts/selection-score.md）按类型给五个维度不同的权重。
 */
export const ITEM_TYPES = ["exhibition_opening", "auction_result", "artist_achievement", "institution_event", "market_trend", "criticism_opinion", "collection_heritage"] as const;

// ── 标签词表 ────────────────────────────────────────────────────────────────────────────

/** 每篇资料的第一个标签必须是这些“分类标签”之一。 */
export const CATEGORY_TAGS = [
  "展览开幕", "拍卖成交", "市场行情", "画廊代理", "艺术家动态", "机构动态", "政策/监管", "文化遗产", "观点/评论", "其他",
] as const;

/** 可选的主题标签。 */
export const TOPIC_TAGS = [
  "绘画", "雕塑", "版画", "摄影", "装置", "影像/新媒体", "行为艺术",
] as const;

/** 可选的实体标签（机构、拍卖行、画廊）。 */
export const ENTITY_TAGS = ["MoMA", "泰特", "古根海姆", "卢浮宫", "大英博物馆", "大都会", "蓬皮杜", "佳士得", "苏富比", "富艺斯", "高古轩", "佩斯画廊", "卓纳画廊", "豪瑟沃斯", "UCCA", "龙美术馆", "余德耀", "嘉德", "保利"] as const;

/** 模型常写的近义词，统一成词表里的写法。 */
export const TAG_SYNONYMS: Readonly<Record<string, string>> = {
  展览: "展览开幕", 展讯: "展览开幕", 开幕: "展览开幕", 双年展: "展览开幕", 艺博会: "展览开幕", 个展: "展览开幕", 群展: "展览开幕",
  拍卖: "拍卖成交", 成交: "拍卖成交", 拍卖会: "拍卖成交", 成交价: "拍卖成交",
  市场: "市场行情", 行情: "市场行情", 艺术市场: "市场行情", 价格: "市场行情",
  画廊: "画廊代理", 签约: "画廊代理", 代理: "画廊代理",
  艺术家: "艺术家动态", 获奖: "艺术家动态", 奖项: "艺术家动态",
  机构: "机构动态", 博物馆: "机构动态", 美术馆: "机构动态", 基金会: "机构动态",
  政策: "政策/监管", 监管: "政策/监管", 法规: "政策/监管",
  文物: "文化遗产", 遗产: "文化遗产", 文保: "文化遗产", 返还: "文化遗产", 追索: "文化遗产",
  评论: "观点/评论", 观点: "观点/评论", 访谈: "观点/评论", 策展: "观点/评论",
};

/** 网页前端展示的标签名：把内部斜杠写法换成自然短词，null 表示不对读者展示（存储、接口与后台仍保留原标签）。 */
export const TAG_DISPLAY: Readonly<Record<string, string | null>> = {
  "展览开幕": "展览",
  "拍卖成交": "拍卖",
  "市场行情": "行情",
  "画廊代理": "画廊",
  "艺术家动态": "艺术家",
  "机构动态": "机构",
  "政策/监管": "政策",
  "文化遗产": "遗产",
  "观点/评论": "观点",
  "影像/新媒体": "影像",
};

// ── 机构与主体 ──────────────────────────────────────────────────────────────────────────

/**
 * 机构主题：id → 显示名、卡片上显示的标签（null 表示只用 entity:<id> 归类）、别名。
 * aliases 给结构抽取模型看；orgNames 是这家机构发消息时开头用的组织名（博物馆、画廊、拍卖行），
 * 在它自己的主题页上读者知道说的是谁，可以省去；otherNames 是机构的其他称呼（官方账号名、子品牌）。
 * 所有这些名字都用来认出说的是哪家机构，比如把事实的主体对到发布方。
 */
export const ENTITIES: Record<string, { name: string; displayTag: string | null; aliases: string[]; orgNames?: string[]; otherNames?: string[] }> = {
  moma: { name: "MoMA 现代艺术博物馆", displayTag: "MoMA", aliases: ["MoMA", "现代艺术博物馆", "Museum of Modern Art"], orgNames: ["MoMA", "The Museum of Modern Art"] },
  tate: { name: "泰特美术馆", displayTag: "泰特", aliases: ["泰特", "Tate", "泰特现代美术馆", "泰特不列颠"], orgNames: ["Tate", "Tate Modern", "Tate Britain"] },
  guggenheim: { name: "古根海姆博物馆", displayTag: "古根海姆", aliases: ["古根海姆", "Guggenheim", "所罗门·R·古根海姆"], orgNames: ["Guggenheim", "Solomon R. Guggenheim Museum"] },
  louvre: { name: "卢浮宫", displayTag: "卢浮宫", aliases: ["卢浮宫", "Louvre", "罗浮宫"], orgNames: ["Louvre", "Musée du Louvre"] },
  "british-museum": { name: "大英博物馆", displayTag: "大英博物馆", aliases: ["大英博物馆", "British Museum"], orgNames: ["The British Museum"] },
  met: { name: "大都会艺术博物馆", displayTag: "大都会", aliases: ["大都会", "大都会艺术博物馆", "Metropolitan Museum of Art", "The Met"], orgNames: ["The Met", "The Metropolitan Museum of Art"] },
  pompidou: { name: "蓬皮杜艺术中心", displayTag: "蓬皮杜", aliases: ["蓬皮杜", "蓬皮杜艺术中心", "Pompidou", "Centre Pompidou"], orgNames: ["Centre Pompidou"] },
  christies: { name: "佳士得", displayTag: "佳士得", aliases: ["佳士得", "Christie's", "Christies"], orgNames: ["Christie's"] },
  sothebys: { name: "苏富比", displayTag: "苏富比", aliases: ["苏富比", "Sotheby's", "Sothebys"], orgNames: ["Sotheby's"] },
  phillips: { name: "富艺斯", displayTag: "富艺斯", aliases: ["富艺斯", "Phillips"], orgNames: ["Phillips"] },
  gagosian: { name: "高古轩画廊", displayTag: "高古轩", aliases: ["高古轩", "Gagosian"], orgNames: ["Gagosian"] },
  pace: { name: "佩斯画廊", displayTag: "佩斯画廊", aliases: ["佩斯", "Pace Gallery", "Pace"], orgNames: ["Pace Gallery"] },
  "david-zwirner": { name: "卓纳画廊", displayTag: "卓纳画廊", aliases: ["卓纳", "David Zwirner"], orgNames: ["David Zwirner"] },
  "hauser-wirth": { name: "豪瑟沃斯", displayTag: "豪瑟沃斯", aliases: ["豪瑟沃斯", "Hauser & Wirth", "Hauser Wirth"], orgNames: ["Hauser & Wirth"] },
  ucca: { name: "UCCA 尤伦斯当代艺术中心", displayTag: "UCCA", aliases: ["UCCA", "尤伦斯当代艺术中心", "尤伦斯"], orgNames: ["UCCA", "UCCA Center for Contemporary Art"] },
  "long-museum": { name: "龙美术馆", displayTag: "龙美术馆", aliases: ["龙美术馆", "Long Museum"], orgNames: ["Long Museum"] },
  "yuz-museum": { name: "余德耀美术馆", displayTag: "余德耀", aliases: ["余德耀美术馆", "余德耀", "Yuz Museum"], orgNames: ["Yuz Museum"] },
  guardian: { name: "中国嘉德", displayTag: "嘉德", aliases: ["嘉德", "中国嘉德", "China Guardian"], orgNames: ["中国嘉德", "China Guardian"] },
  poly: { name: "保利拍卖", displayTag: "保利", aliases: ["保利", "保利拍卖", "北京保利", "Poly Auction"], orgNames: ["保利拍卖", "Poly Auction"] },
};

/**
 * 身份词典：摘要和标题里出现的机构，必须在原文里也出现过，否则退回原标题、丢掉摘要（防止模型张冠李戴）。
 * 行业没有这个问题时可以留空数组。
 */
export const IDENTITY_LEXICON: ReadonlyArray<{ id: string; name: string; patterns: RegExp[] }> = [
  { id: "moma", name: "MoMA", patterns: [/\bmoma\b|现代艺术博物馆|museum of modern art/i] },
  { id: "tate", name: "泰特美术馆", patterns: [/\btate\b|泰特/i] },
  { id: "guggenheim", name: "古根海姆", patterns: [/guggenheim|古根海姆/i] },
  { id: "louvre", name: "卢浮宫", patterns: [/louvre|卢浮宫|罗浮宫/i] },
  { id: "british-museum", name: "大英博物馆", patterns: [/british museum|大英博物馆/i] },
  { id: "met", name: "大都会艺术博物馆", patterns: [/metropolitan museum|\bthe met\b|大都会/i] },
  { id: "pompidou", name: "蓬皮杜艺术中心", patterns: [/pompidou|蓬皮杜/i] },
  { id: "christies", name: "佳士得", patterns: [/christie'?s|佳士得/i] },
  { id: "sothebys", name: "苏富比", patterns: [/sotheby'?s|苏富比/i] },
  { id: "phillips", name: "富艺斯", patterns: [/phillips|富艺斯/i] },
  { id: "gagosian", name: "高古轩", patterns: [/gagosian|高古轩/i] },
  { id: "pace", name: "佩斯画廊", patterns: [/pace gallery|佩斯/i] },
  { id: "david-zwirner", name: "卓纳画廊", patterns: [/david zwirner|卓纳/i] },
  { id: "hauser-wirth", name: "豪瑟沃斯", patterns: [/hauser & wirth|hauser wirth|豪瑟沃斯/i] },
  { id: "ucca", name: "UCCA", patterns: [/\bucca\b|尤伦斯/i] },
  { id: "long-museum", name: "龙美术馆", patterns: [/long museum|龙美术馆/i] },
  { id: "yuz-museum", name: "余德耀美术馆", patterns: [/yuz museum|余德耀/i] },
  { id: "guardian", name: "中国嘉德", patterns: [/china guardian|嘉德/i] },
  { id: "poly", name: "保利拍卖", patterns: [/poly auction|保利/i] },
];

/** 这些域名上的文章，发布方就是对应的机构（托管平台如 X、Facebook 不算）。 */
export const PUBLISHER_DOMAINS: ReadonlyArray<{ entityId: string; domains: readonly string[] }> = [
  { entityId: "moma", domains: ["moma.org"] },
  { entityId: "tate", domains: ["tate.org.uk"] },
  { entityId: "guggenheim", domains: ["guggenheim.org"] },
  { entityId: "louvre", domains: ["louvre.fr"] },
  { entityId: "british-museum", domains: ["britishmuseum.org"] },
  { entityId: "met", domains: ["metmuseum.org"] },
  { entityId: "pompidou", domains: ["centrepompidou.fr"] },
  { entityId: "christies", domains: ["christies.com"] },
  { entityId: "sothebys", domains: ["sothebys.com"] },
  { entityId: "phillips", domains: ["phillips.com"] },
  { entityId: "gagosian", domains: ["gagosian.com"] },
  { entityId: "pace", domains: ["pacegallery.com"] },
  { entityId: "david-zwirner", domains: ["davidzwirner.com"] },
  { entityId: "hauser-wirth", domains: ["hauserwirth.com"] },
  { entityId: "ucca", domains: ["ucca.org.cn"] },
  { entityId: "long-museum", domains: ["thelongmuseum.org"] },
  { entityId: "yuz-museum", domains: ["yuzmshanghai.org"] },
  { entityId: "guardian", domains: ["cguardian.com"] },
  { entityId: "poly", domains: ["polypm.com.cn"] },
];

/** 原文里的这些写法也算提到了对应机构。 */
export const IDENTITY_CONTEXT_ALIASES: ReadonlyArray<{ entityId: string; pattern: RegExp }> = [];
