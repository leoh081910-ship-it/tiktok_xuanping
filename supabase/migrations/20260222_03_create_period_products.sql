-- Migration: 创建周期产品快照表 period_products（分区表）
-- Created: 2026-02-22
-- Author: Claude
-- Description: 存储每个周期内产品的排名、销售、评分等快照数据

CREATE TABLE period_products (
    id UUID DEFAULT gen_random_uuid(),
    period_id UUID NOT NULL REFERENCES periods(id),
    product_id UUID NOT NULL REFERENCES products(id),

    -- 排名数据（来自不同榜单）
    rank_total INTEGER,              -- 总榜排名
    rank_video INTEGER,              -- 视频榜排名
    rank_influencer INTEGER,         -- 达人榜排名
    rank_live INTEGER,               -- 直播榜排名
    rank_card INTEGER,               -- 商品卡排名
    rank_new INTEGER,                -- 新品榜排名
    rank_gmv INTEGER,                -- GMV榜排名
    rank_surge INTEGER,              -- 飙升榜排名
    rank_opportunity INTEGER,        -- 机会榜排名
    rank_keyword INTEGER,            -- 关键词榜排名

    -- 销售数据
    sales BIGINT,                    -- 销量
    gmv DECIMAL(15,2),               -- GMV
    price_min DECIMAL(10,2),         -- 最低价格
    price_max DECIMAL(10,2),         -- 最高价格
    price_median DECIMAL(10,2),      -- 中位数价格

    -- 八维度评分
    score_social_buzz DECIMAL(5,2),          -- 社媒热度
    score_price_arbitrage DECIMAL(5,2),      -- 价格套利
    score_market_validation DECIMAL(5,2),    -- 市场验证
    score_visual_trend DECIMAL(5,2),         -- 视觉趋势
    score_video_engagement DECIMAL(5,2),     -- 视频互动
    score_price_competitive DECIMAL(5,2),    -- 价格竞争力
    score_growth_potential DECIMAL(5,2),     -- 增长潜力
    score_review_quality DECIMAL(5,2),       -- 评论质量
    score_total DECIMAL(5,2),                -- 综合评分

    -- 环比变化（相对于上一周期）
    change_rank INTEGER,             -- 排名变化（正数=上升）
    change_sales_pct DECIMAL(5,2),   -- 销量变化百分比
    change_gmv_pct DECIMAL(5,2),     -- GMV变化百分比

    -- 标记
    is_new BOOLEAN DEFAULT FALSE,    -- 是否新品
    is_rising BOOLEAN DEFAULT FALSE, -- 是否上升
    is_dark_horse BOOLEAN DEFAULT FALSE, -- 是否黑马

    -- 视频素材（JSON格式存储多个视频链接）
    video_urls JSONB DEFAULT '[]',

    -- 元数据
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),

    -- 复合主键
    PRIMARY KEY (period_id, product_id)
) PARTITION BY RANGE (period_id);

-- 创建分区（按年份分区）
-- 2025年分区
CREATE TABLE period_products_2025 PARTITION OF period_products
    FOR VALUES FROM ('00000000-0000-0000-0000-000000000000') TO ('ffffffff-ffff-ffff-ffff-ffffffffffff');

-- 注意：实际项目中可能需要更细粒度的分区策略
-- 这里使用简化方案，实际可根据 period_id 的 UUID v7 时间特性分区

-- 创建索引
CREATE INDEX idx_period_products_period ON period_products(period_id);
CREATE INDEX idx_period_products_product ON period_products(product_id);
CREATE INDEX idx_period_products_rank_total ON period_products(rank_total) WHERE rank_total IS NOT NULL;
CREATE INDEX idx_period_products_score_total ON period_products(score_total) WHERE score_total IS NOT NULL;
CREATE INDEX idx_period_products_is_new ON period_products(is_new) WHERE is_new = TRUE;
CREATE INDEX idx_period_products_is_dark_horse ON period_products(is_dark_horse) WHERE is_dark_horse = TRUE;

-- 创建触发器：自动更新 updated_at
CREATE TRIGGER update_period_products_updated_at
    BEFORE UPDATE ON period_products
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- 添加表注释
COMMENT ON TABLE period_products IS '周期产品快照表：存储每个周期内产品的排名、销售、评分等数据';
COMMENT ON COLUMN period_products.rank_total IS '总榜排名';
COMMENT ON COLUMN period_products.score_total IS '综合评分（八维度加权）';
COMMENT ON COLUMN period_products.change_rank IS '排名变化（正数表示排名上升）';
COMMENT ON COLUMN period_products.is_new IS '是否本期新上榜';
COMMENT ON COLUMN period_products.is_dark_horse IS '是否黑马产品';
COMMENT ON COLUMN period_products.video_urls IS '视频素材链接列表（JSON数组）';

-- 验证：查询分区信息
-- SELECT * FROM pg_partitions WHERE tablename = 'period_products';
