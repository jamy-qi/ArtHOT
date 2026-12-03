// 英文版用的行业词：类别、标签、主题和机构的英文名。键是 taxonomy.ts、topics.json 里的中文写法或 key；
// 换行业时和它们一起改。网页英文页和英文的公开接口都读这里，没写到的词照原样显示；tests/industry-english.standalone.test.ts 检查都写到了。
import type { CATEGORIES } from "./taxonomy.ts";

type CategoryKey = (typeof CATEGORIES)[number]["key"];

/** 类别：筛选标签、分类 RSS 标题、日报栏目。 */
export const CATEGORY_EN: Record<CategoryKey, { label: string; feedLabel: string; section: string }> = {
  exhibitions: { label: "Exhibitions", feedLabel: "Exhibitions", section: "Exhibition openings" },
  market: { label: "Market", feedLabel: "Art Market", section: "Art market" },
  artists: { label: "Artists", feedLabel: "Artists", section: "Artist news" },
  institutions: { label: "Institutions", feedLabel: "Institutions", section: "Institutional news" },
  criticism: { label: "Opinion", feedLabel: "Criticism", section: "Criticism & opinion" },
  heritage: { label: "Heritage", feedLabel: "Heritage & Policy", section: "Heritage & policy" },
};

/** 标签（含 TAG_DISPLAY 里给读者看的短词）。 */
export const TAG_EN: Record<string, string> = {
  展览开幕: "Exhibition openings", 展览: "Exhibitions",
  拍卖成交: "Auction results", 拍卖: "Auctions",
  市场行情: "Market trends", 行情: "Market",
  画廊代理: "Gallery representation", 画廊: "Galleries",
  艺术家动态: "Artist news", 艺术家: "Artists",
  机构动态: "Institutional news", 机构: "Institutions",
  "政策/监管": "Policy", 政策: "Policy",
  文化遗产: "Cultural heritage", 遗产: "Heritage",
  "观点/评论": "Opinion", 观点: "Opinion",
  其他: "Other",
  绘画: "Painting", 雕塑: "Sculpture", 版画: "Printmaking", 摄影: "Photography", 装置: "Installation",
  "影像/新媒体": "Moving image & new media", 影像: "Moving image", 行为艺术: "Performance art",
  MoMA: "MoMA", 泰特: "Tate", 古根海姆: "Guggenheim", 卢浮宫: "Louvre", 大英博物馆: "British Museum",
  大都会: "The Met", 蓬皮杜: "Pompidou", 佳士得: "Christie's", 苏富比: "Sotheby's", 富艺斯: "Phillips",
  高古轩: "Gagosian", 佩斯画廊: "Pace Gallery", 卓纳画廊: "David Zwirner", 豪瑟沃斯: "Hauser & Wirth",
  UCCA: "UCCA", 龙美术馆: "Long Museum", 余德耀: "Yuz Museum", 嘉德: "China Guardian", 保利: "Poly Auction",
};

/** 主题（topics.json 的 slug）：名字和一句话介绍。 */
export const TOPIC_EN: Record<string, { name: string; definition: string }> = {
  moma: { name: "MoMA", definition: "Exhibitions, acquisitions and people at the Museum of Modern Art, New York." },
  tate: { name: "Tate", definition: "Exhibitions and news across Tate Modern, Tate Britain and Tate's other sites." },
  guggenheim: { name: "Guggenheim", definition: "The Guggenheim's network of museums, exhibitions and collection news." },
  louvre: { name: "Louvre", definition: "The Musée du Louvre's exhibitions, acquisitions and restitutions." },
  "british-museum": { name: "British Museum", definition: "Exhibitions, loans, restitution debates and news from the British Museum." },
  met: { name: "The Met", definition: "The Metropolitan Museum of Art's exhibitions, acquisitions and leadership." },
  pompidou: { name: "Pompidou", definition: "Centre Pompidou's exhibitions, collection and renovation news." },
  christies: { name: "Christie's", definition: "Christie's auction sales, records, private sales and market reports." },
  sothebys: { name: "Sotheby's", definition: "Sotheby's auctions, records, private sales and market data." },
  phillips: { name: "Phillips", definition: "Phillips auctions of contemporary art, design and photographs." },
  gagosian: { name: "Gagosian", definition: "Gagosian's gallery shows, artist signings and global expansion." },
  pace: { name: "Pace Gallery", definition: "Pace Gallery's exhibitions, artist representation and gallery news." },
  "david-zwirner": { name: "David Zwirner", definition: "David Zwirner's exhibitions, artists and gallery news." },
  "hauser-wirth": { name: "Hauser & Wirth", definition: "Hauser & Wirth's exhibitions, artists and gallery news." },
  ucca: { name: "UCCA", definition: "UCCA Center for Contemporary Art's exhibitions and programs in China." },
  "long-museum": { name: "Long Museum", definition: "Long Museum's exhibitions and collection across Shanghai and Chongqing." },
  "yuz-museum": { name: "Yuz Museum", definition: "Yuz Museum's exhibitions and contemporary art programs in Shanghai." },
  guardian: { name: "China Guardian", definition: "China Guardian's auctions of Chinese and contemporary art." },
  poly: { name: "Poly Auction", definition: "Poly Auction's sales of Chinese art, ceramics and contemporary work." },
  painting: { name: "Painting", definition: "Painting news: new works, exhibitions and artists working in the medium." },
  sculpture: { name: "Sculpture", definition: "Sculpture and public art: commissions, exhibitions and artists." },
  printmaking: { name: "Printmaking", definition: "Prints, editions and works on paper: news, editions and exhibitions." },
  photography: { name: "Photography", definition: "Photography as art: exhibitions, awards and photographers." },
  installation: { name: "Installation", definition: "Installation art and immersive work: new commissions and exhibitions." },
  "moving-image": { name: "Moving Image & New Media", definition: "Video art, digital and new-media work: exhibitions and commissions." },
  performance: { name: "Performance Art", definition: "Performance art: artists, new works and live events." },
  "exhibition-openings": { name: "Exhibition Openings", definition: "Notable exhibition openings, biennales and art fairs." },
  "auction-results": { name: "Auction Results", definition: "Auction sales, records and the numbers behind the art market." },
  "artist-news": { name: "Artist News", definition: "Artist awards, major commissions, studio news and obituaries." },
  "institutional-news": { name: "Institutional News", definition: "Museums and foundations: leadership, acquisitions, policy and openings." },
  "market-trends": { name: "Market Trends", definition: "Art market analysis, gallery representation and collecting trends." },
  opinion: { name: "Opinion", definition: "Criticism, interviews and curators' views on art today." },
  "heritage-policy": { name: "Heritage & Policy", definition: "Cultural heritage, restitution, copyright and arts policy." },
};

/** 主题分组（topics.json 的 groups）。 */
export const TOPIC_GROUP_EN: Record<string, { name: string; blurb: string }> = {
  company: { name: "Institutions & Galleries", blurb: "Follow the key museums, auction houses and galleries" },
  field: { name: "Art Forms", blurb: "Go deep by medium: painting, sculpture, photography, installation…" },
  genre: { name: "Content Types", blurb: "Browse by kind: exhibitions, auctions, artists, opinion…" },
};

/** 日报报头“N 个新展览”。 */
export const RELEASE_UNIT_EN = { one: "new exhibition", many: "new exhibitions" };
