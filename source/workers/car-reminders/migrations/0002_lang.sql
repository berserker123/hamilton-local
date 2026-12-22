-- 只给 2026-12-20 前已经用旧 schema.sql 建好的数据库用：加邮件语言一栏。
ALTER TABLE subscribers ADD COLUMN lang TEXT NOT NULL DEFAULT 'zh';
