-- 添加 SERPER API 配置支持
-- 用于 Google Shopping 数据采集

-- 修改 provider 约束，添加 serper
ALTER TABLE tiktok_api_configs
DROP CONSTRAINT IF EXISTS tiktok_api_configs_provider_check;

ALTER TABLE tiktok_api_configs
ADD CONSTRAINT tiktok_api_configs_provider_check
CHECK (provider IN ('echotik', 'fastmoss', 'serper'));

-- 添加注释
COMMENT ON TABLE tiktok_api_configs IS
'API配置表: echotik (TikTok数据), fastmoss (爬虫服务), serper (Google Shopping API)';

COMMENT ON COLUMN tiktok_api_configs.provider IS
'服务提供商: echotik, fastmoss, serper';

-- 验证约束
SELECT
  conname AS constraint_name,
  pg_get_constraintdef(oid) AS constraint_definition
FROM pg_constraint
WHERE conrelid = 'tiktok_api_configs'::regclass
  AND conname = 'tiktok_api_configs_provider_check';
