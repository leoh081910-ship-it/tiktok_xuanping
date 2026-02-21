-- Migration: 创建双周期对比物化视图
-- Created: 2026-02-23
-- Author: Claude
-- Description: 预计算双周期对比数据，加速查询性能

-- 创建物化视图：双周期对比
CREATE MATERIALIZED VIEW mv_dual_period_comparison AS
WITH current_period AS (
    SELECT
        pp.id as pp_id,
        pp.period_id,
        pp.product_id,
        pp.rank_total,
        pp.rank_gmv,
        pp.rank_surge,
        pp.rank_opportunity,
        pp.rank_keyword,
        pp.sales,
        pp.gmv,
        pp.score_total,
        pp.score_growth_potential,
        pp.is_new,
        pp.is_rising,
        pp.is_dark_horse,
        pp.video_urls,
        p.product_id as external_product_id,
        p.title,
        p.category,
        p.image_url,
        per.period_date as current_date,
        per.period_type as current_type,
        per.country
    FROM period_products pp
    JOIN products p ON pp.product_id = p.id
    JOIN periods per ON pp.period_id = per.id
    WHERE per.period_date >= CURRENT_DATE - INTERVAL '60 days'  -- 只保留最近60天的数据
),
reference_period AS (
    SELECT DISTINCT ON (pp.product_id)
        pp.product_id,
        pp.period_id as ref_period_id,
        pp.rank_total as ref_rank,
        pp.sales as ref_sales,
        pp.gmv as ref_gmv,
        per.period_date as ref_date,
        per.period_type as ref_type
    FROM period_products pp
    JOIN periods per ON pp.period_id = per.id
    WHERE per.period_date < CURRENT_DATE - INTERVAL '14 days'
    ORDER BY pp.product_id, per.period_date DESC  -- 取每个产品最近的参考期
)
SELECT
    cp.pp_id,
    cp.period_id as current_period_id,
    cp.product_id,
    cp.external_product_id,
    cp.title,
    cp.category,
    cp.image_url,
    cp.current_date,
    cp.current_type,
    cp.country,

    -- 本期数据
    cp.rank_total,
    cp.rank_gmv,
    cp.rank_surge,
    cp.rank_opportunity,
    cp.rank_keyword,
    cp.sales,
    cp.gmv,
    cp.score_total,
    cp.score_growth_potential,
    cp.is_new,
    cp.is_rising,
    cp.is_dark_horse,
    cp.video_urls,

    -- 参考期数据
    rp.ref_period_id,
    rp.ref_rank,
    rp.ref_sales,
    rp.ref_gmv,
    rp.ref_date,
    rp.ref_type,

    -- 差异计算
    CASE WHEN rp.ref_rank IS NOT NULL THEN rp.ref_rank - cp.rank_total END as rank_change,
    CASE
        WHEN rp.ref_sales IS NULL THEN NULL
        WHEN rp.ref_sales = 0 THEN NULL
        ELSE ROUND(((cp.sales - rp.ref_sales)::numeric / rp.ref_sales * 100), 2)
    END as sales_growth_pct,
    CASE
        WHEN rp.ref_gmv IS NULL THEN NULL
        WHEN rp.ref_gmv = 0 THEN NULL
        ELSE ROUND(((cp.gmv - rp.ref_gmv)::numeric / rp.ref_gmv * 100), 2)
    END as gmv_growth_pct,

    -- 新品标记
    (rp.ref_period_id IS NULL) as is_new_entry,

    -- 黑马标记（基于增长率和排名变化）
    CASE
        WHEN rp.ref_rank IS NULL THEN FALSE
        WHEN rp.ref_sales IS NULL OR rp.ref_sales = 0 THEN FALSE
        WHEN ((cp.sales - rp.ref_sales)::numeric / NULLIF(rp.ref_sales, 0) * 100) >= 50
             AND (rp.ref_rank - cp.rank_total) >= 10
             AND cp.score_growth_potential >= 70
        THEN TRUE
        ELSE FALSE
    END as is_dark_horse_calculated,

    -- 更新时间
    NOW() as refreshed_at

FROM current_period cp
LEFT JOIN reference_period rp ON cp.product_id = rp.product_id;

-- 创建唯一索引（用于并发刷新）
CREATE UNIQUE INDEX idx_mv_dual_period_comparison_unique
    ON mv_dual_period_comparison(pp_id);

-- 创建查询索引
CREATE INDEX idx_mv_dual_period_current_period ON mv_dual_period_comparison(current_period_id);
CREATE INDEX idx_mv_dual_period_product ON mv_dual_period_comparison(product_id);
CREATE INDEX idx_mv_dual_period_rank_change ON mv_dual_period_comparison(rank_change) WHERE rank_change IS NOT NULL;
CREATE INDEX idx_mv_dual_period_growth ON mv_dual_period_comparison(sales_growth_pct) WHERE sales_growth_pct IS NOT NULL;
CREATE INDEX idx_mv_dual_period_new_entry ON mv_dual_period_comparison(is_new_entry) WHERE is_new_entry = TRUE;
CREATE INDEX idx_mv_dual_period_dark_horse ON mv_dual_period_comparison(is_dark_horse_calculated) WHERE is_dark_horse_calculated = TRUE;

-- 添加注释
COMMENT ON MATERIALIZED VIEW mv_dual_period_comparison IS '双周期对比物化视图：预计算本期与参考期的对比数据';

-- 刷新函数
CREATE OR REPLACE FUNCTION refresh_dual_period_comparison()
RETURNS void AS $$
BEGIN
    REFRESH MATERIALIZED VIEW CONCURRENTLY mv_dual_period_comparison;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION refresh_dual_period_comparison() IS '刷新双周期对比物化视图（并发模式，不阻塞查询）';

-- 验证：查询示例
-- SELECT * FROM mv_dual_period_comparison WHERE is_dark_horse_calculated = TRUE LIMIT 10;
-- SELECT * FROM mv_dual_period_comparison WHERE is_new_entry = TRUE LIMIT 10;
