# WOF / Rego 到期提醒 · 后端（中文 / English）

邮件语言跟着用户登记时的网页语言（subscribers.lang：zh / en）。

Cloudflare Worker + D1 数据库 + Resend 发信。网页在 `/tools/car/`（`source/src/CarReminders.tsx`）。

## 存了什么
只存邮箱、每辆车的 WOF / Rego 到期月份（年份选填）、用户自己起的称呼、一个随机码（用于修改和退订链接）。不收车牌、姓名、地址。7 天没确认的登记自动删除；退订直接删除记录。

## 什么时候发
`LEAD_MONTHS = "1,0"`：到期前一个月的 1 号一封、到期当月 1 号一封。定时任务每天跑一次，漏跑会补发，同一封不会发两次。没填年份的每年提醒；填了年份的只提醒一次，邮件里请用户改成下次的月份。

## 部署步骤（要 Frank 的账号，第一次约 20 分钟）
1. Resend 注册，添加域名 `hamiltonlocal.nz`，按它给的记录在 DNS 里加 SPF/DKIM，等验证通过。建一个 API key。
2. 本机装 Node 后：`npx wrangler login`
3. `npx wrangler d1 create hl-car-reminders`，把输出的 database_id 填进 `wrangler.toml`
4. `npx wrangler d1 execute hl-car-reminders --remote --file=schema.sql`
   （如果数据库是用 12-20 之前的旧 schema.sql 建的，再跑一次 `--file=migrations/0002_lang.sql` 加语言栏）
5. `npx wrangler secret put RESEND_API_KEY`（粘贴第 1 步的 key）
6. `npx wrangler deploy`，记下给出的网址，填进 `wrangler.toml` 的 `API_URL` 再 deploy 一次
7. 把同一个网址填进 `source/src/data/car-reminders.json` 的 `apiBase`，build 后网页才会真正提交

## 限流（2026-12-26）
- 同一个 IP 每小时最多提交 5 次登记（只存 IP 的散列值，两天后删）。
- 每天（UTC）确认信 / 修改链接信最多 30 封，所有邮件合计最多 95 封（Resend 免费版 100 封）。超了网页提示「明天再试」。
- 定时提醒只用当天剩下的额度，没发完的第二天补发。
- 已部署的库要跑一次：`npx wrangler d1 execute hl-car-reminders --remote --file=migrations/0003_rate_limit.sql`，再 `npx wrangler deploy`。

## 测试
`cd source && node --test tests/car-reminders.test.cjs`（用 node:sqlite 模拟 D1，不发真邮件）
