-- 中文车务提醒：只存邮箱、到期月份和随机码，不存车牌、姓名、地址。
CREATE TABLE IF NOT EXISTS subscribers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  token TEXT NOT NULL UNIQUE,          -- 管理/退订链接里的随机码
  lang TEXT NOT NULL DEFAULT 'zh',     -- 邮件语言：zh / en，跟登记时的网页语言
  confirmed_at TEXT,                   -- 点了确认邮件才发提醒
  confirm_sent_at TEXT,                -- 防止反复发确认邮件
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS vehicles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  subscriber_id INTEGER NOT NULL REFERENCES subscribers(id) ON DELETE CASCADE,
  label TEXT,                          -- 用户自己起的称呼，如「白色那辆」，选填
  wof_month INTEGER,                   -- 1-12，可空（不要 WOF 提醒）
  wof_year INTEGER,                    -- 选填
  rego_month INTEGER,
  rego_year INTEGER
);
CREATE INDEX IF NOT EXISTS vehicles_subscriber ON vehicles(subscriber_id);
-- 记录发过哪封提醒，定时任务重跑也不重复发
CREATE TABLE IF NOT EXISTS sent (
  vehicle_id INTEGER NOT NULL REFERENCES vehicles(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,                  -- 'wof' | 'rego'
  due TEXT NOT NULL,                   -- 'YYYY-MM' 到期月
  stage INTEGER NOT NULL,              -- 提前几个月（1 = 前一个月，0 = 当月）
  sent_at TEXT NOT NULL,
  PRIMARY KEY (vehicle_id, kind, due, stage)
);
-- 限流：按 IP 的提交次数（只存 IP 的散列值，按小时分桶，两天后删除）
CREATE TABLE IF NOT EXISTS rate_hits (
  key TEXT NOT NULL,                   -- HMAC(IP)，不存原始 IP
  bucket TEXT NOT NULL,                -- 'YYYY-MM-DDTHH'（UTC）
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (key, bucket)
);
-- 每天（UTC）已发邮件数，确认信和提醒信共用 Resend 每天 100 封的额度
CREATE TABLE IF NOT EXISTS send_log (
  day TEXT NOT NULL,                   -- 'YYYY-MM-DD'（UTC）
  kind TEXT NOT NULL,                  -- 'confirm' | 'reminder'
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, kind)
);
