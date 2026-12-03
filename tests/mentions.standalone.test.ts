// Names in the site's own text (a summary, an event's overview, a report's paragraphs) link to the page
// about them: a museum's or gallery's topic. Only the first mention on a page links, a longer name
// wins over a name inside it, and a Latin name must stand as a whole word.
import assert from "node:assert/strict";
import { test } from "node:test";
import { linkMentions, prepareMentionLookup, withoutSharedNames, type MentionRun, type MentionTarget } from "@aihot/contracts/mentions";

const targets: MentionTarget[] = [
  { href: "/topics/tate-modern", names: ["Tate Modern"] },
  { href: "/topics/tate", names: ["泰特美术馆", "Tate"] },
  { href: "/topics/moma-ps1", names: ["MoMA PS1"] },
  { href: "/topics/moma", names: ["MoMA"] },
  { href: "/topics/venice-biennale", names: ["Venice Biennale 61"] },
  { href: "/topics/art-basel", names: ["Art Basel 2026"] },
  { href: "/topics/documenta", names: ["documenta-16"] },
  { href: "/topics/pace", names: ["Pace Gallery"] },
  { href: "/topics/met", names: ["Met", "The Met"] },
  { href: "/topics/gagosian", names: ["高古轩"] },
  { href: "/topics/manifesta", names: ["Manifesta 16"] },
];

/** The linked runs of each text as "[name→href]" between plain strings. */
const show = (runs: MentionRun[][]) => runs.map((r) => r.map((x) => (typeof x === "string" ? x : `[${x.text}→${x.href}]`)).join(""));

test("the longest name wins, and only the first mention of each page links", () => {
  assert.deepEqual(show(linkMentions(["泰特美术馆介绍 Tate Modern，Tate 观众可以直接参观。", "Tate Modern 比 MoMA PS1 更大。"], targets)), [
    "[泰特美术馆→/topics/tate]介绍 [Tate Modern→/topics/tate-modern]，Tate 观众可以直接参观。",
    "Tate Modern 比 [MoMA PS1→/topics/moma-ps1] 更大。",
  ]);
});

test("a Latin name stands as a whole word; a Chinese one needs no boundary", () => {
  assert.deepEqual(show(linkMentions(["MoMA PS11 和 MoMA PS1-mini 不是 Metropolitan 里的 Met，Manifesta 16.1 也不是。高古轩揭幕新展。"], targets)), [
    "MoMA PS11 和 MoMA PS1-mini 不是 Metropolitan 里的 [Met→/topics/met]，Manifesta 16.1 也不是。[高古轩→/topics/gagosian]揭幕新展。",
  ]);
});

test("a name followed by a Latin word is the start of a longer name and does not link", () => {
  assert.deepEqual(show(linkMentions(["Tate Archive 和 MoMA PS1 Annex 更新，MoMA PS1 和 Tate 都在"], targets)), [
    "Tate Archive 和 MoMA PS1 Annex 更新，[MoMA PS1→/topics/moma-ps1] 和 [Tate→/topics/tate] 都在",
  ]);
  assert.deepEqual(show(linkMentions(["高古轩 Manifesta 16 合作，高古轩NYC"], targets)), ["高古轩 [Manifesta 16→/topics/manifesta] 合作，高古轩NYC"]);
  // A shorter name inside the longer one is part of it too, and its page still links at its next mention.
  const museum = [{ href: "/topics/china-art", names: ["中华艺术宫", "中华艺术馆", "中华"] }, { href: "/topics/documenta", names: ["Documenta16-2027"] }];
  assert.deepEqual(show(linkMentions(["中华艺术宫 Documenta16-2027 开幕，中华艺术馆 Documenta16-2027 展出，中华艺术宫说"], museum)), [
    "中华艺术宫 [Documenta16-2027→/topics/documenta] 开幕，中华艺术馆 Documenta16-2027 展出，[中华艺术宫→/topics/china-art]说",
  ]);
});

test("spaces and hyphens inside a name may differ from how the text writes it", () => {
  assert.deepEqual(show(linkMentions(["Venice-Biennale-61 对比 Art Basel2026 和 DOCUMENTA-16"], targets)), [
    "[Venice-Biennale-61→/topics/venice-biennale] 对比 [Art Basel2026→/topics/art-basel] 和 [DOCUMENTA-16→/topics/documenta]",
  ]);
});

test("a name without a version number must match its case exactly", () => {
  assert.deepEqual(show(linkMentions(["visit the pace gallery；Pace Gallery 开幕"], targets)), ["visit the pace gallery；[Pace Gallery→/topics/pace] 开幕"]);
});

test("a text links at most `perText` names; a name it has no room for links at its next mention", () => {
  assert.deepEqual(show(linkMentions(["MoMA、泰特美术馆、Met 和高古轩", "MoMA 和高古轩"], targets, 2)), [
    "[MoMA→/topics/moma]、[泰特美术馆→/topics/tate]、Met 和高古轩",
    "MoMA 和[高古轩→/topics/gagosian]",
  ]);
});

test("an address in the text is one link, short as X shows it, and no name inside it links", () => {
  const withUcca = [...targets, { href: "/topics/ucca", names: ["UCCA.org.cn"] }];
  assert.deepEqual(show(linkMentions(["过去 6 个月，https://UCCA.org.cn 的观众增长 20 倍，UCCA.org.cn 领先。", "见 https://www.tate.org.uk/research/components-of-art-history。"], withUcca)), [
    "过去 6 个月，[UCCA.org.cn→https://UCCA.org.cn] 的观众增长 20 倍，[UCCA.org.cn→/topics/ucca] 领先。",
    "见 [tate.org.uk/research/componen…→https://www.tate.org.uk/research/components-of-art-history]。",
  ]);
});

test("missing texts keep their place", () => {
  assert.deepEqual(show(linkMentions([null, "MoMA", undefined], targets)), ["", "[MoMA→/topics/moma]", ""]);
});

test("a name two pages claim links to neither, but a shorter name inside it does not link there either", () => {
  const shared = withoutSharedNames([
    { href: "/topics/modern", names: ["Modern", "Modern Art 2026"] },
    { href: "/topics/tate", names: ["Tate", "modern"] },
  ]);
  assert.deepEqual(shared, [
    { href: "/topics/modern", names: ["Modern Art 2026"] },
    { href: "/topics/tate", names: ["Tate"] },
    { href: null, names: ["Modern", "modern"] },
  ]);
  const museum = withoutSharedNames([{ href: "/a", names: ["中华艺术宫"] }, { href: "/b", names: ["中华艺术宫"] }, { href: "/c", names: ["中华"] }]);
  assert.deepEqual(show(linkMentions(["中华艺术宫开幕，中华说"], museum)), ["中华艺术宫开幕，[中华→/c]说"]);
});

test("a page is sent only the targets its texts name, with the names it found", () => {
  assert.deepEqual(prepareMentionLookup(targets)(["Tate Modern 开幕，泰特美术馆说"]), [
    { href: "/topics/tate-modern", names: ["Tate Modern"] },
    { href: "/topics/tate", names: ["泰特美术馆"] },
  ]);
});

// The api sends a page only the targets its texts name (prepareMentionLookup); the page links with those.
// A name that holds its place without linking ("中华艺术宫" before an English name) must reach the page too,
// or the page links the shorter name inside it.
test("a page linking with the targets sent for it links exactly as with the whole list", () => {
  const all = [...targets, { href: "/topics/china-art", names: ["中华艺术宫", "中华艺术馆", "中华"] }, { href: "/topics/documenta-future", names: ["Documenta16-2027"] }];
  const pages = [
    ["中华艺术宫 Documenta16-2027 开幕，中华说"],
    ["中华艺术馆 Documenta16-2027 展出", "中华艺术宫说 Tate Archive 和 MoMA PS1 Annex 更新，MoMA PS1 和 Tate 都在"],
    ["MoMA PS11 和 MoMA PS1-mini 不是 Metropolitan 里的 Met，Manifesta 16.1 也不是。"],
  ];
  const lookup = prepareMentionLookup(all);
  for (const texts of pages) assert.deepEqual(show(linkMentions(texts, lookup(texts))), show(linkMentions(texts, all)), texts[0]);
  assert.deepEqual(show(linkMentions(pages[0], lookup(pages[0]))), ["中华艺术宫 [Documenta16-2027→/topics/documenta-future] 开幕，[中华→/topics/china-art]说"]);
});
