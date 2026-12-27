# Hamilton Local design rules

Read this at the start of every round. These are locked. A round may change only what Frank asked for, and the visual check must show every other page unchanged.

Both day and night themes get every change. Do not merge or publish unless Frank asks.

## Navigation

Order is fixed: 首页, 实用工具, 本地生活, 周末活动, 亲子遛娃, 便民黄页.

English names: Home, Daily Essentials, Local Living, What's On, Kids & Family, Local Services.

The section is 实用工具, never 实用工具箱. English stays Daily Essentials.

屯里二三事 is not in the top nav (Frank, 2026-11-29). Readers reach /talk/ from its homepage section.

Phone and tablet header (below 1200px), option A, Frank 2026-11-30: the header uses the page colour (--hl-canvas, so it follows day and night), not a dark band. The six sections sit on one row that scrolls sideways, plain text, the current one bold with a 3px underline in --hl-fill. No boxed two-row grid. The header is about 100px tall, and page content starts at 124px. The desktop header (1200px and up) is unchanged.

## Homepage order

Frank, 2026-12-27: the 今天去哪儿 strip (HomeToday, links to /play/today/) is the first block below the hero, one slim line like the Waikato Hex Map card.

Frank, 2026-12-25: the student/Tron Talk section is numbered tabs over one large card (words and key figures left, photo right; src/talk-photos.ts maps photos, an article without one gets a drawn panel). Tron Prices has shops on the right, one row of categories, then rows of four cards. A saving is shown only for the same pack at another shop (src/deal-model.ts). Everything reads from the existing data files.

Frank, 2026-12-19: the Waikato Hex Map strip (HomeMap) is the first block below the hero, directly above the sheep strip and twice its height. Words sit on solid navy; the map picture fills the right end.

Frank, 2026-12-22: the sheep strip is off the homepage for now; the game stays at /play/sheep/ and under other tools. The next note is history.

Frank, 2026-12-14: the 剪羊毛 sheep card (HomeSheep) is the first block below the hero. It was tried inside the hero and looked out of place, so keep the hero free of it. The other blocks keep their order. 2026-12-16: the big card took too much room, so it is now one slim green strip (about a third of the old height) on every screen, sheep peeking out on the right.

Frank, 2026-11-30: six blocks below the hero, nothing repeated. Deals banner (Black Friday, then Festive deals 2–26 Dec); 常用工具 with the 一键查 address bar inside it, above the tool tiles (the address data loads only when someone clicks the box); 本周活动 (six picks marked `home` in events-and-markets.json, linking to the full calendar); 屯里食堂 (dice and occasion links); 屯里二三事; subscribe form. The stats block and the scrolling shortcuts were removed as duplicates.

## Let the layout explain

Frank, 2026-12-25: no unnecessary helper labels or explanations. The layout itself should explain; put the effort into the interface and the interaction. Keep words a reader cannot infer (dates, prices, sources, checked dates, what happens to their data) and give screen readers the words that icons replace.

## Titles

Chinese is line one. English is line two. Do not swap them.

Frank, 2026-12-25: homepage section titles are one bold sans line (30px, 24px on phones) in the reader's language, with no line above and no English line under the Chinese. Only a date may sit below.

## Colour and themes

Day is oatmeal canvas, basalt ink, and clay. Night is charcoal with a light ink. No glow, no neon, no text shadow used as a glow.

## Photos and type

Text never sits on the bare photograph. Titles, lists, and notes sit on a solid surface, or on a dark scrim that keeps the text readable. Section heroes may sit over the page photograph only with that scrim.

The homepage uses the same fixed photograph and sheet as the section pages, below the hero (Frank, 2026-12-25). Its photo is the home entry in section-photos.json.

Page backgrounds run continuously from the header to the footer. No extra colour band between the content and the footer.

Footnotes, photo credits, and the “发现信息有误？告诉我们” link share the left edge and width of the cards above them.

A photo credit is one small line at the very bottom of the page, near the copyright, and the same credit stays in the credits dialog. Do not put a credit pill in the list.

Use only images whose author and licence are recorded. Do not invent attribution. If a requested photo has no free Hamilton original, use the closest free Hamilton photograph and say so.

## Sub-tab bars

Every section sub-tab bar uses one full-width rounded track. On a desktop the items are evenly distributed as equal columns. On a phone, a bar of up to three labels stays on one row inside the frame, with smaller type and padding. A longer bar, including the 遛娃好去处 category bar, wraps into evenly spaced rows inside the frame. No label is cut by the border. Each section keeps its own active-pill colour.

实用工具 order: 垃圾清运, 急诊信息, 市区公交, 税后收入, 留学生清单, GST计算, 单位换算, 季节提醒, 其他工具.

周末活动 has 活动日历 and 周末集市 only. Festival items live inside 活动日历. 活动日历 shows the full week, not Friday to Sunday only. English for that tab is Events Calendar.

## Status pills

免费 is honey yellow. 待确认, TBC, and TBA are dusty blue, including a 时间待确认 time label. Priced pills are clay. Closed or sold-out pills are the faded outline. 免费入场 is shown as 免费, and Free in English. Qualifiers such as 免费，需报名 stay as written.

## Header

First language (Frank, 2026-12-19, src/site-lang.mjs): Chinese if Chinese is anywhere in the browser's language list, else English. A choice made before wins. When English was only guessed, a 切换到中文 button shows under the language pill.

The theme control reads 换个风格 in Chinese and Switch style in English (Frank, 2026-11-27), with the sun or moon icon before the words, and matches the language pill. The language pill stays beside it. On phone widths both pills get smaller together so the logo and name still fit.

## Homepage gallery

Lake Karapiro is not in the carriage window. Waiwhakareke wetland is second to last. Hamilton Lake is last.

## Copy that must not drift

Council off-leash areas are 免牵引绳区域, never 放绳区.

商家入驻 placeholders come after the real listings.

## Checking a round

`node qa/visual-regression.mjs check` compares the running build with `qa/baseline/`. Anything outside the round’s intended pages has to be fixed before the round ends. Update the baseline only after Frank approves the round.

`node qa/visual-regression.mjs baseline` rewrites `qa/baseline/` from the current build. Do not run it mid-round.
