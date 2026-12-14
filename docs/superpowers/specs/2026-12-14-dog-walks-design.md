# 遛狗好去处：设计

日期：2026-12-14　分支：`claude/dog-walks`（从 `main` f5a82e8 拉出）　状态：待 Frank 确认

## 要做什么，为什么

在「本地生活」下单独开一页，让狗主人一眼看出：今天去哪遛、能不能松绳、有没有时段限制、哪些地方别带狗去。

现在只有宠物页里夹着 4 个免牵引绳区域，不好找，也没有时段、禁区和周边城镇。

## 做法比较

| 做法 | 取舍 |
|---|---|
| **单独开一页（Frank 已选，2026-12-14）** | 好找、好转发、能被搜索到；本地生活的标签栏多一项 |
| 扩充宠物页 | 改动最小；去处埋在商家黄页里 |

## 页面

- 地址 `/living/dogs/`，中文「遛狗好去处」，英文 “Dog walks”。
- 标签放在「日常好去处」后面。
- 卡片、筛选按钮、表格都用网站现有样式，不新造。

从上到下：

1. **标题和一句提醒**：规定会变，以现场标识为准。附核对日期。
2. **筛选**：全部 / 有围栏 / 全天可松绳 / 限时松绳 / 牵绳散步 / 周末出城。
3. **精选卡片，约 12 个**：每张必有规则标签、地点、一句特点、注意事项、地图、官方来源。
4. **市内免牵引绳区域全名单**：紧凑表格，列公园、区域、可松绳时段。30 多个区域不全做成卡片，手机上太长。
5. **这些地方别带狗**：Hamilton Gardens 围合花园、Waiwhakareke、Miropiko Reserve、所有墓园、Hamilton Lake 的 Verandah Café 周围草坪和游乐场、Porritt Stadium 场内、所有游乐场 10 米内、滑板场、Hakarimata 从 Brownlee Avenue 到水坝一段。
6. **出门前**：街道和河边步道须牵绳；发情期母狗不能在市内任何地方松绳；清理粪便；夏天先摸路面烫不烫。

卡片示意：

    [ 全天可松绳 · 全围栏 ]        Forest Lake
    Minogue Park
    全市唯一全围栏的狗狗活动区，召回还不稳的狗先来这里。
    Moore Street, Forest Lake        地图  复制地址

## 精选候选

- 市内：Minogue Park、Days Park、Claudelands Park、Pukete Farm Park、Hamilton Lake Domain（仅水库旁绿地可松绳，湖边步道须牵绳）、Hamilton Gardens（Hungerford Crescent 以北与 Coxhead Flat）、Taitua Arboretum（牵绳）。
- 出城：Tamahere Park、Riverside Reserve（Horotiu）、Great South Road 围栏狗区（Ngāruawāhia）、Wainui Reserve 停车场至 Ngarunui Beach（Raglan）、Sunset Beach（Port Waikato，限时）。

## 内容规则

- 用词统一为「免牵引绳区域」，不写「放绳区」。
- 每条规定都要有市政来源。第三方指南只用来找线索，不当依据，也不照抄它的名单。
- 查不到官方依据的不上；时段没核实的标「待确认」。
- 市内名单以 2025 年 7 月 1 日生效的 Dog Control Policy 附表 1 为准。
- 照片只用有作者和授权记录的；没有就用现有占位图。

## 连带改动

- 宠物页的 4 条免牵引绳区域换成一个指向新页的入口，旧的 `pet-dog-parks` 链接仍可用。
- 站内搜「遛狗」「狗公园」「dog park」能到新页。
- 补上标题、描述、站点地图，中英文和日夜主题都要有。

## 这一版不做

- 可带狗的咖啡馆（资料偏旧，要逐家确认）。
- 交互地图。
- 手机 app 里的同款页面。
- Waipā（Cambridge、Te Awamutu）：市政页面读不到，规则近年又改过，核实后再加。

## 怎样算完成

- 每张卡片和每行名单都能点到或查到市政来源。
- 现有测试通过；手机和电脑、日夜主题、中英文都看过；其他页面没有意外变化。
- 先给 Frank 看预览。他说「上线」之前不动 `main`。

## 由我定的细节

标签位置、英文名、精选约 12 个、其余用表格、第一版不含 Waipā。
