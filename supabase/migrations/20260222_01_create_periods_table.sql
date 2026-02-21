-- Migration: 创建周期维度表 periods
-- Created: 2026-02-22
-- Author: Claude
-- Description: 双周期对比功能的核心维度表，存储日/周/月周期信息

-- 创建周期类型枚举
CREATE TYPE period_type AS ENUM ('day', 'week', 'month');

-- 创建周期表
CREATE TABLE periods (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    period_date DATE NOT NULL,
    period_type period_type NOT NULL,
    year INTEGER NOT NULL,
    month INTEGER,
    week_number INTEGER,
    day_number INTEGER,
    date_start DATE NOT NULL,
    date_end DATE NOT NULL,
    data_source VARCHAR(50) DEFAULT 'tiktok',
    country VARCHAR(10) DEFAULT 'ALL',
    source_files TEXT[],
    total_products INTEGER DEFAULT 0,
    total_sales BIGINT DEFAULT 0,
    total_gmv DECIMAL(15,2) DEFAULT 0,
    avg_price DECIMAL(10,2),
    top_category VARCHAR(100),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),

    -- 唯一约束：同一国家、同类型、同日期的周期只能有一个
    UNIQUE(country, period_type, period_date)
);

-- 创建索引
CREATE INDEX idx_periods_date ON periods(period_date);
CREATE INDEX idx_periods_country_date ON periods(country, period_date);
CREATE INDEX idx_periods_year_week ON periods(year, week_number) WHERE week_number IS NOT NULL;
CREATE INDEX idx_periods_year_month ON periods(year, month) WHERE month IS NOT NULL;
CREATE INDEX idx_periods_type_date ON periods(period_type, period_date);

-- 创建更新时间触发器
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_periods_updated_at
    BEFORE UPDATE ON periods
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- 添加表注释
COMMENT ON TABLE periods IS '周期维度表：存储日/周/月周期信息';
COMMENT ON COLUMN periods.period_date IS '周期代表日期';
COMMENT ON COLUMN periods.period_type IS '周期类型：day/week/month';
COMMENT ON COLUMN periods.date_start IS '周期开始日期';
COMMENT ON COLUMN periods.date_end IS '周期结束日期';
COMMENT ON COLUMN periods.source_files IS '源文件列表';
COMMENT ON COLUMN periods.total_products IS '该周期产品总数';
COMMENT ON COLUMN periods.total_sales IS '该周期总销量';
COMMENT ON COLUMN periods.total_gmv IS '该周期总GMV';

-- 验证：插入测试数据
-- INSERT INTO periods (period_date, period_type, year, month, week_number, day_number, date_start, date_end, country)
-- VALUES ('2026-02-15', 'week', 2026, 2, 7, NULL, '2026-02-09', '2026-02-15', 'ALL');
