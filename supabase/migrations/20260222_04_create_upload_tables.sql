-- Migration: 创建上传管理表
-- Created: 2026-02-22
-- Author: Claude
-- Description: 管理文件上传批次和文件与周期的映射关系

-- 上传批次表
CREATE TABLE upload_batches (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- 批次信息
    batch_name VARCHAR(200) NOT NULL,
    batch_type VARCHAR(50) NOT NULL,        -- 'single' | 'multi' | 'auto'

    -- 关联周期
    period_id UUID REFERENCES periods(id),

    -- 状态
    status VARCHAR(20) DEFAULT 'pending',   -- 'pending' | 'processing' | 'completed' | 'failed'

    -- 统计
    total_files INTEGER DEFAULT 0,
    processed_files INTEGER DEFAULT 0,
    failed_files INTEGER DEFAULT 0,

    -- 元数据
    uploaded_by VARCHAR(100),
    uploaded_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    error_message TEXT,

    -- 原始配置（JSON格式）
    config JSONB DEFAULT '{}'
);

-- 文件周期映射表
CREATE TABLE file_period_mappings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

    -- 关联
    batch_id UUID NOT NULL REFERENCES upload_batches(id) ON DELETE CASCADE,
    period_id UUID REFERENCES periods(id),

    -- 文件信息
    file_name VARCHAR(500) NOT NULL,
    file_path TEXT,
    file_size BIGINT,
    file_hash VARCHAR(64),                  -- SHA256哈希，用于去重

    -- 榜单类型
    rank_type VARCHAR(50),                  -- 'gmv' | 'surge' | 'keyword' | 'video' | etc.

    -- 解析状态
    status VARCHAR(20) DEFAULT 'pending',   -- 'pending' | 'parsing' | 'completed' | 'failed'

    -- 解析结果统计
    total_rows INTEGER DEFAULT 0,
    parsed_rows INTEGER DEFAULT 0,
    skipped_rows INTEGER DEFAULT 0,
    error_rows INTEGER DEFAULT 0,

    -- 时间戳
    created_at TIMESTAMPTZ DEFAULT NOW(),
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,

    -- 错误信息
    error_message TEXT,

    -- 原始数据预览（前几条）
    preview JSONB DEFAULT '[]'
);

-- 创建索引
CREATE INDEX idx_upload_batches_period ON upload_batches(period_id);
CREATE INDEX idx_upload_batches_status ON upload_batches(status);
CREATE INDEX idx_upload_batches_uploaded_at ON upload_batches(uploaded_at);

CREATE INDEX idx_file_mappings_batch ON file_period_mappings(batch_id);
CREATE INDEX idx_file_mappings_period ON file_period_mappings(period_id);
CREATE INDEX idx_file_mappings_status ON file_period_mappings(status);
CREATE INDEX idx_file_mappings_rank_type ON file_period_mappings(rank_type);
CREATE INDEX idx_file_mappings_file_hash ON file_period_mappings(file_hash);

-- 添加表注释
COMMENT ON TABLE upload_batches IS '上传批次表：管理文件上传的批次信息';
COMMENT ON TABLE file_period_mappings IS '文件周期映射表：记录每个文件与周期的映射关系';

COMMENT ON COLUMN upload_batches.batch_type IS '批次类型：single(单文件)/multi(多文件)/auto(自动识别)';
COMMENT ON COLUMN upload_batches.status IS '批次状态：pending/processing/completed/failed';

COMMENT ON COLUMN file_period_mappings.file_hash IS '文件SHA256哈希，用于去重检测';
COMMENT ON COLUMN file_period_mappings.rank_type IS '榜单类型：gmv/surge/keyword/video等';
COMMENT ON COLUMN file_period_mappings.preview IS '原始数据预览（前5条数据）';

-- 验证：查询示例
-- SELECT * FROM upload_batches ORDER BY uploaded_at DESC LIMIT 5;
-- SELECT * FROM file_period_mappings WHERE batch_id = 'uuid-here';
