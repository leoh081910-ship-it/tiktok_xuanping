-- Migration: 创建产品维度表 products
-- Created: 2026-02-22
-- Author: Claude
-- Description: 产品维度表，存储产品基本信息和生命周期数据

CREATE TABLE products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id VARCHAR(100) UNIQUE NOT NULL,
    title VARCHAR(500) NOT NULL,
    title_normalized VARCHAR(500),
    category VARCHAR(100),
    sub_category VARCHAR(100),
    image_url TEXT,

    -- 生命周期追踪
    first_seen_period UUID REFERENCES periods(id),
    first_seen_date DATE,
    last_seen_period UUID REFERENCES periods(id),
    last_seen_date DATE,
    total_weeks INTEGER DEFAULT 0,

    -- 历史峰值
    peak_rank INTEGER,
    peak_sales BIGINT,
    peak_gmv DECIMAL(15,2),

    -- 状态
    current_status VARCHAR(20) DEFAULT 'active',

    -- 元数据
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),

    -- 全文搜索向量
    search_vector TSVECTOR
);

-- 创建索引
CREATE INDEX idx_products_product_id ON products(product_id);
CREATE INDEX idx_products_category ON products(category);
CREATE INDEX idx_products_status ON products(current_status);
CREATE INDEX idx_products_first_seen ON products(first_seen_date);
CREATE INDEX idx_products_last_seen ON products(last_seen_date);

-- 创建全文搜索索引
CREATE INDEX idx_products_search_vector ON products USING GIN(search_vector);

-- 创建触发器：自动更新 updated_at
CREATE TRIGGER update_products_updated_at
    BEFORE UPDATE ON products
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- 创建触发器：自动更新 search_vector
CREATE OR REPLACE FUNCTION update_products_search_vector()
RETURNS TRIGGER AS $$
BEGIN
    NEW.search_vector :=
        setweight(to_tsvector('simple', COALESCE(NEW.title, '')), 'A') ||
        setweight(to_tsvector('simple', COALESCE(NEW.category, '')), 'B') ||
        setweight(to_tsvector('simple', COALESCE(NEW.sub_category, '')), 'C');
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_products_search_vector
    BEFORE INSERT OR UPDATE ON products
    FOR EACH ROW
    EXECUTE FUNCTION update_products_search_vector();

-- 添加表注释
COMMENT ON TABLE products IS '产品维度表：存储产品基本信息和生命周期';
COMMENT ON COLUMN products.product_id IS '外部产品ID（如TikTok的商品ID）';
COMMENT ON COLUMN products.title_normalized IS '标准化后的标题（用于匹配）';
COMMENT ON COLUMN products.first_seen_period IS '首次出现的周期ID';
COMMENT ON COLUMN products.last_seen_period IS '最近一次出现的周期ID';
COMMENT ON COLUMN products.total_weeks IS '累计上榜周数';
COMMENT ON COLUMN products.peak_rank IS '历史最高排名';
COMMENT ON COLUMN products.current_status IS '当前状态：active/inactive/discontinued';
COMMENT ON COLUMN products.search_vector IS '全文搜索向量';

-- 验证：插入测试数据
-- INSERT INTO products (product_id, title, category, sub_category)
-- VALUES ('TEST001', 'iPhone 16 Pro', 'Electronics', 'Smartphones');
--
-- -- 验证全文搜索
-- SELECT * FROM products WHERE search_vector @@ plainto_tsquery('simple', 'iPhone');
