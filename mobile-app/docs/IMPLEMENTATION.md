# 实施记录

需求与技术路线由 Frank 预先确定：Expo SDK 58、Expo Router、iOS/Android 共用代码、三栏真实数据；只新增 mobile-app，不改网站。当前阶段只交付骨架，视觉设计留给 Claude。

1. 从最新 main 建立 app/codex-scaffold，使用 default SDK 58 模板。
2. scripts/export-data.mjs 只读取正式来源，复现 agenda-data.ts 分类与排序，将发布文章与匹配的 Markdown 合并，忽略草稿、skipped 和无关网站配置。
3. src/data 声明数据类型，网络优先、5 秒超时或错误使用打包 JSON，首次渲染立即使用打包内容。
4. 根 Stack 包含三栏 tabs 与三种详情路由；原生 NativeTabs，web 用模板的 expo-router/ui；系统主题、网站主色、外链浏览器及 Markdown 阅读。
5. 检查类型、lint、web 导出；测试分类与网站一致、草稿隔离、远端和兜底及新西兰日期边界。记录真机检查和 EAS 尚未执行。
6. 中文 HANDOVER 说明结构、启动、数据契约、接手分工、已知限制。审查提交路径仅为 mobile-app，再提交和推送指定分支。

参考文档（实施前已查）：
- https://docs.expo.dev/versions/v58.0.0/
- https://docs.expo.dev/versions/v58.0.0/sdk/router/native-tabs/
- https://docs.expo.dev/versions/v58.0.0/sdk/router/stack/
- https://docs.expo.dev/versions/v58.0.0/sdk/webbrowser/
- https://docs.expo.dev/versions/v58.0.0/config/app/

Markdown display 7.0.2 为 JavaScript + React Native 组件，不要求自定义原生模块，可在 Expo Go 使用；上游已停止积极维护，后续替换需重新检查 Expo Go 兼容性。本次没有改用需要额外原生模块的 enriched-markdown。
