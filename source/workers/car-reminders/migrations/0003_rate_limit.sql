-- 2026-12-26：给已经部署的数据库加限流用的两张表（新建的库直接用 schema.sql）。
CREATE TABLE IF NOT EXISTS rate_hits (
  key TEXT NOT NULL,
  bucket TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (key, bucket)
);
CREATE TABLE IF NOT EXISTS send_log (
  day TEXT NOT NULL,
  kind TEXT NOT NULL,
  count INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (day, kind)
);
