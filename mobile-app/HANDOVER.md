# Hamilton Local 手机 App 交接

## 项目约定

Frank 已确定 Expo（React Native）+ Expo Router，一套代码支持 iOS / Android，后续 EAS 云端打包，不需要 Mac。第一版只有「本周活动」「屯里食堂」「屯里二三事」。本次只交付框架，页面细节和样式打磨留给下一步 Claude。

版本：Expo ~58.1.1、expo-router ~58.0.34、React Native 0.88.1。每次修改 Expo API 前先看 `AGENTS.md` 及 https://docs.expo.dev/versions/v58.0.0/ 。安装依赖统一 `npx expo install <包名>`，不要盲目升级 SDK。

## 目录结构

| 路径 | 用途 |
| --- | --- |
| `src/app/_layout.tsx` | 根 Stack、系统主题、三类详情路由 |
| `src/app/(tabs)/` | 三栏列表及标签布局；index 是本周活动 |
| `src/app/events/[id].tsx` | 活动、市集详情 |
| `src/app/food/[id].tsx` | 商家详情 |
| `src/app/talk/[id].tsx` | 长文、短文、短讯详情 |
| `src/components/app-tabs.tsx` | SDK 58 NativeTabs，供 iOS / Android 使用 |
| `src/components/app-tabs.web.tsx` | 模板 expo-router/ui 的 web 三栏布局 |
| `src/components/content.tsx` | 基础页面、列表行、封面及浏览器外链 |
| `src/constants/theme.ts` | 网站原色和系统深浅主题 |
| `src/data/types.ts` | 三栏数据及 meta 的 TypeScript 类型 |
| `src/data/core.ts` | 网络读取、基础响应校验、新西兰日期及到期判断 |
| `src/data/index.ts` | 打包 JSON、readData、页面 useData hook |
| `scripts/export-data.mjs` | 从网站正式源码生成精简 JSON |
| `assets/data/` | events / food / talk / meta，离线打包兜底，不手改 |
| `assets/icon-512*.png` | 复制的网站临时图标 |
| `tests/data.test.mjs` | 分类一致性、草稿隔离、网络兜底、日期边界测试 |
| `docs/IMPLEMENTATION.md` | 实施范围和文档依据 |
| `app.json` / `eas.json` | 应用标识、图标及未绑定账号的云构建配置 |

## 启动

在完整仓库内（必须保留相邻 `source/`），进入 `mobile-app/`：

```sh
npm install
npm run export-data
npx expo start
```

手机安装支持 SDK 58 的 Expo Go，在同一网络扫码。终端按 `w` 可看 web。需要可运行 TypeScript 的现代 Node 来运行额外测试，建议 Node 24 或以上；实施环境 Node 26.13.0。

```sh
npm test
npx tsc --noEmit
npx expo lint
npx expo export --platform web
```

不需要注册账号即可导出数据、启动开发服务器和使用 Expo Go。EAS 首次构建/签名仍需将来由 Frank 决定账号和商店配置；本次未注册、登录或填入任何个人信息。`nz.hamiltonlocal.app` 是临时 iOS bundleIdentifier / Android package，上架前确认。slug `hamilton-local`，scheme `hamiltonlocal`。

## 数据来源和更新

只维护网站数据。网站内容更新后，在 app 目录重跑 `npm run export-data` 并提交生成结果，可更新新安装用户的离线兜底。

- `../source/src/events-and-markets.json` → `events.json`：本周标签、window，及 picks / markets / festivals。分类先基于原始读者可见字段执行，规则与网站 `agenda-data.ts` 一致；节庆并入精选，id 去重、首日期排序，普通市集单列。只取 already_on_site、hamilton_new、waikato_other，不取 skipped。
- `../source/src/data/food-guide.json` → `food.json`：places、perks、checked。保留名称、区域、地址、官网、营业时间、价格、场合和事实来源；缺失字段保留 null，不补编名称或数字。
- `../source/src/data/river-talk.json` + `talk-long.json` → `talk.json`：boards、alerts、news、已发布 articles。长文按 id 合并为 article.markdown，仅附属于正式文章；同时过滤 `draft: true`。**绝不读取或导出 river-talk-drafts.json。**
- `meta.json`：schema_version、UTC 导出时间、week_label_zh、window。
- cover 保持网站路径，组件解析为 `https://hamiltonlocal.nz/covers/...`，未复制文章封面。离线时图片可能无法显示，正文仍在本地。

`readData('events' | 'food' | 'talk' | 'meta')` 请求：

```text
https://hamiltonlocal.nz/app-data/v1/events.json
https://hamiltonlocal.nz/app-data/v1/food.json
https://hamiltonlocal.nz/app-data/v1/talk.json
https://hamiltonlocal.nz/app-data/v1/meta.json
```

这些地址目前尚未部署。本次不改网站或发布流程。下一个网站任务需要把相同 schema 的生成 JSON 部署到以上路径，并为 web 跨域预览配置 CORS；这应在单独分支完成。

读取器每次先尝试网络，HTTP 错误、断网、5 秒超时、JSON 解析失败或基础结构校验不通过时返回打包 JSON。页面首帧先显示本地数据，网络成功后替换，不必等待超时才能看到内容。不保存持久网络缓存，也未做定时后台同步；重新挂载页面会重新请求。未来内容更新无需 app 发版，但 schema 改动仍要兼容 v1 或新增版本地址。基础校验不是完整逐字段 schema 验证。

alerts/news 允许导出历史条目；列表按 **Pacific/Auckland** 的日历日期隐藏 until 早于今天的条目，当天仍有效。文章列表也按网站 validUntil 过滤；已过期文章直接路由显示提示，过期短讯不显示。跨午夜长时间保持同一页面的自动刷新还未实现。

## 已完成

- 三栏真实列表、三类 id 详情，长文 Markdown、短文事实/行动、商家官网/时间/事实、活动日期/地点/票价/来源。
- `expo-web-browser` 打开外部链接，正文相对链接转为网站完整地址。
- 系统深浅主题；网站 paper / ink / green / gold 等主色；移除模板 explore、Expo logo 和示例组件。
- 导出脚本及本地快照；网络与本地数据读取；EAS 配置占位（未绑定项目）。
- TypeScript 与 lint 无错误；web 导出成功；额外 iOS / Android JavaScript 导出成功（不等于原生安装包）。4 项数据测试通过。

## 未完成 / 已知问题

- **没有执行 Expo Go 真机检查**：当前环境没有可连接手机。web 交互预览也未完成：本地 Chrome 被环境权限阻止启动，备用浏览器访问宿主不可用。构建通过不能替代真机验收。接手后首先在手机逐一检查三栏、详情、返回、外链和深浅模式。
- 排版、卡片、搜索、筛选、长列表虚拟化、Markdown 宽表格横向滚动和细节交互留给 Claude；当前 ScrollView 骨架会一次呈现全部条目。
- Markdown 使用纯 JS / RN 组件的 `react-native-markdown-display`，无需新增原生模块，适用于 Expo Go；上游已停止积极维护，替换时重新确认 Expo Go 兼容性。
- npm 安装阶段曾报告 6 个依赖安全提示（4 moderate、2 high）；在线 audit 复核遇到 registry DNS 失败，未运行破坏性升级。后续在网络正常环境运行 `npm audit` 并评估 SDK 兼容修复，离线 audit 不作为安全结论。
- 未做 EAS 云构建、签名、商店账号、上架素材、隐私说明、远程接口上线，也未加入账号/密钥/token。

## 分工规则

每个 AI 从最新基线开自己的分支，不推 main。按栏目分开改，例如 `app/claude-events`、`app/claude-food`、`app/claude-talk`。共享的 src/data、components/content 和 theme 修改前先确认其他分支改动，避免覆盖。只在 mobile-app 内工作；网站另立任务和分支。完成后跑上述检查，末尾追加「日期 · 谁 · 改了什么 · 分支」。禁止手改生成 JSON，禁止导出草稿，禁止提交个人信息或密钥。

## 提交与环境

基线 main：`4cdf284`。当前工作区原 `.git` 是只读；实现文件在根目录 `mobile-app/`，提交使用工作区内独立 Git metadata `.app-git` 与检出 `.app-checkout`，仅将 mobile-app 加入指定分支，未改原 main。临时缓存和独立检出不进入提交。

**远端推送尚未完成（环境阻碍）**：Git HTTPS 推送无法使用 Windows wincredman 凭据存储，并且无法交互读取用户名；备用已连接 GitHub 工具的 create_branch 写入要求审批，而环境审批策略为 never，因此也未执行。没有远端成功发布记录。恢复 Git 凭据权限后，在原工作区运行 `git -C .app-checkout push -u origin app/codex-scaffold:app/codex-scaffold`。不要推 main。`.app-checkout/.git` 指向工作区内 `.app-git`，可以直接用 git -C 操作；不要把临时目录当产品文件提交。

最后实现提交：`8cde2549147ae6e3c5b46632c10498bebca14c3d`。记录哈希的交接补记本身会形成后续文档提交；分支最终 HEAD 请用 `git log -1 --oneline app/codex-scaffold` 或 GitHub 分支页面核对，Git 提交无法在自身内容中记录自己的哈希。

2026-12-08 · Codex · Expo SDK 58 三栏骨架、正式数据导出/网络兜底、详情及中文交接，完成类型/lint/三平台导出和数据测试 · app/codex-scaffold

## 第一版页面（2026-12-08 · Claude · 分支 claude/project-thread-1n2vww）

- 新增 `src/lib/`：`dates.ts`（周几、日期描述）、`links.ts`（外链、地图、分享）、`food.ts`（场合列表，与网站 food-guide.mjs 同步）。
- `src/components/content.tsx` 改成一套通用组件：TabScreen、DetailScreen、Card、Chips、Tag、InfoRow、Button、Callout、Bullets 等。卡片样式写在 Pressable 里面的 View 上（web 上 Link asChild 会丢掉函数式 style）。
- 本周活动：按天筛选（默认今天）、「适合带娃」筛选；详情页有日期/时间/地点（点开地图）/价格、主办方链接、导航按钮。
- 屯里食堂：按场合筛选（顺序同网站）、生日福利、「帮我选一家」随机；详情页地址点开地图、营业时间和价格带来源、店家资料逐条附来源。
- 屯里二三事：提醒、按栏目筛选、文章卡片带封面、短讯；文章详情有封面、先说结论、数据卡、Markdown 正文（表格可横向滑动）、分享（分享网站链接 /talk/<id>/）。
- 导出脚本多导出 `kickerZh`。
- 预览截图：用 `npx expo export --platform web` 后用 Playwright 按 iPhone 尺寸截图。云端容器访问不了 hamiltonlocal.nz，截图时把封面请求指到仓库里的 covers/。

## 改版（2026-12-08 · Claude · 分支 claude/project-thread-1n2vww）

- 按 Frank 给的设计（hamilton_local_mobile_app_ui.html）改风格：米色底、深绿 + 琥珀橙、标题衬线字体（系统字体：iOS Songti SC，安卓 serif）、悬浮圆角底栏、lucide 图标。设计里的示例内容（餐厅、新闻、GST 等）没有照搬，内容仍全部来自网站数据。
- 底部四栏，顺序按 Frank 原话：首页 / 二三事 / 活动 / 食堂。底栏在 `src/components/app-tabs.tsx`，三个平台同一套（不再用 NativeTabs）。
- 首页 `src/app/(tabs)/index.tsx`：拉绳换窗景大图（`src/components/window-hero.tsx`，用网站 7 张有授权的窗景照片，`assets/scenes/` + credits.json；CC0 不写署名，CC BY/BY-SA 写一行小字）、提醒、今天的活动（横滑）、摇一个、最新 3 篇文章。
- 活动 tab 路由改成 `/events`（文件 `(tabs)/events.tsx`）。
- 新依赖：lucide-react-native、react-native-svg、expo-linear-gradient（都在 Expo Go 里可用）。云端装依赖时 Expo API 被拦，用 `EXPO_OFFLINE=1 npx expo install ...`。
- 阅读时长按正文字数估算（约 400 字/分钟，表格行不算），见 `src/lib/talk.ts`。

## iOS 送审准备（2026-12-09 · Claude · 分支 claude/project-thread-1n2vww，未提交）

- 新增 `assets/icon-ios-1024.png`：用 `source/brand/logo-original.jpg` 抠出圆形徽标，放在 #f6f3ee 底上，1024×1024 不透明；app.json `ios.icon` 指向它（安卓图标不变）。
- app.json 加 `ios.config.usesNonExemptEncryption: false`（只用标准 HTTPS），上传 App Store 时不再问出口合规。
- iPad 支持保留（Frank 定的）。`content.tsx` 的 scroll 容器最大宽 820 居中；底栏在宽屏上限 600 宽居中。手机上无变化。
- App Store 截图在 `F:\Claude Code\hamilton-app\app-store\`（iPhone 6.9 寸 1290×2796、iPad 13 寸 2064×2752 各 5 张），用 web 导出 + Playwright（系统 Chrome）截的，字体和真机略有不同。

## ��ҳ���Ѹĳ����¶�Ѷ��2026-12-09 �� Claude �� ��֧ claude/project-thread-1n2vww��

- ��ҳԭ����ʾ��վ�� alerts�������������ѣ����� Frank Ҫ��ĳɶ����������� 2 ��δ���ڵĶ�Ѷ���㿪����Ѷ���顣alerts ���ݻ��ڵ�����app ��ҳ�����á�
- �ƻ���ƻ��ͨ�� 1.0.0 �󣬺�����վ�������ݡ����µ������� 1.0.1��ͬʱ��վ���� /app-data/v1/��Ҫ Frank ˵�����ߡ�����֮�����ݲ��÷�����ܸ��¡�

## ʳ����Ƭ�Ͳ�ϵ��2026-12-11 �� Claude �� ��֧ claude/project-thread-1n2vww���� 1.0.1��

- ������վ main��8aae8bd�������µ������ݣ�77 ���10 �м���58 �Ҳ�����8 ƪ���¡�
- ������� photo��photoPosition��cuisines �����ֶΣ�1.0 ����ʶ����ԣ�����Ƭ�� https://hamiltonlocal.nz/photos/<photo> ���أ�����ʱ����ʾ��
- ʳ�ã���������ǰ��ӡ�ȫ����������Ĭ�����Ǵ�����Է���������Ӳ�ϵһ����ȫ�� + 6 ��������վ food-guide.mjs һ�£�����Ƭ������ʾ��Ƭ������ҳ������ʾ��Ƭ��������û�в�ϵʱ��ϵ������ʾ��

## 2026-12-12 日常好去处（第五栏，1.0.1）
- Frank 定：底栏加第五栏「好去处」（首页/二三事/活动/食堂/好去处）。
- 数据：`scripts/export-data.mjs` 导出 `assets/data/places.json`，和网站「日常好去处」同一筛选（41 处），类型分组 `kinds` 按网站规则预先算好。照片从 hamiltonlocal.nz/photos/ 读取。
- 页面：`src/app/(tabs)/places.tsx`（类型 + 距离筛选），`src/app/places/[id].tsx`（CC BY/BY-SA 照片在详情页图下一行署名）。
- 网站 /app-data/v1/ 还没有 places.json，app 读不到就用打包数据；要在线更新需在网站 src/app-data.mjs 加 places（推 main 要 Frank 说「上线」）。
