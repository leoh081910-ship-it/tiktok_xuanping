-- Migration: 创建趋势分析函数
-- Created: 2026-02-23
-- Author: Claude
-- Description: 产品趋势分析和预测函数

-- 趋势分析结果类型
CREATE TYPE trend_direction AS ENUM ('rising', 'falling', 'stable', 'volatile');

-- 函数：计算产品趋势
CREATE OR REPLACE FUNCTION calculate_product_trend(
    p_product_id UUID,
    p_weeks INTEGER DEFAULT 8
)
RETURNS TABLE (
    direction trend_direction,
    strength DECIMAL(5,2),
    momentum DECIMAL(5,2),
    consistency DECIMAL(5,2),
    avg_rank DECIMAL(10,2),
    rank_slope DECIMAL(10,4),
    avg_sales DECIMAL(15,2),
    sales_growth_rate DECIMAL(5,2),
    predicted_next_rank INTEGER,
    predicted_next_sales BIGINT,
    confidence DECIMAL(5,2),
    data_points INTEGER
) AS $$
DECLARE
    v_count INTEGER;
    v_rank_slope DECIMAL(10,4);
    v_avg_rank DECIMAL(10,2);
    v_avg_sales DECIMAL(15,2);
    v_sales_growth DECIMAL(5,2);
    v_momentum DECIMAL(5,2);
    v_consistency DECIMAL(5,2);
    v_direction trend_direction;
    v_strength DECIMAL(5,2);
    v_predicted_rank INTEGER;
    v_predicted_sales BIGINT;
    v_confidence DECIMAL(5,2);
BEGIN
    -- 获取历史数据
    WITH history AS (
        SELECT
            pp.rank_total,
            pp.sales,
            pp.gmv,
            pp.score_total,
            ROW_NUMBER() OVER (ORDER BY per.period_date) as week_num
        FROM period_products pp
        JOIN periods per ON pp.period_id = per.id
        WHERE pp.product_id = p_product_id
          AND per.period_date >= CURRENT_DATE - (p_weeks || ' weeks')::INTERVAL
        ORDER BY per.period_date
    ),
    stats AS (
        SELECT
            COUNT(*) as cnt,
            AVG(rank_total) as avg_r,
            REGR_SLOPE(rank_total::numeric, week_num::numeric) as slope_r,
            AVG(sales) as avg_s,
            CASE
                WHEN COUNT(*) > 1 THEN
                    ((MAX(sales) - MIN(sales))::numeric / NULLIF(MIN(sales), 0) * 100 / (COUNT(*) - 1))
                ELSE 0
            END as growth_s,
            STDDEV(rank_total) as std_rank
        FROM history
    )
    SELECT
        cnt, avg_r, slope_r, avg_s, growth_s, std_rank
    INTO v_count, v_avg_rank, v_rank_slope, v_avg_sales, v_sales_growth, v_consistency
    FROM stats;

    -- 数据不足
    IF v_count < 2 THEN
        direction := 'stable';
        strength := 0;
        momentum := 0;
        consistency := 0;
        avg_rank := v_avg_rank;
        rank_slope := 0;
        avg_sales := v_avg_sales;
        sales_growth_rate := 0;
        predicted_next_rank := NULL;
        predicted_next_sales := NULL;
        confidence := 0;
        data_points := v_count;
        RETURN NEXT;
        RETURN;
    END IF;

    -- 确定趋势方向
    -- 排名斜率为负表示排名上升（数值变小）
    IF v_rank_slope < -2 THEN
        v_direction := 'rising';
        v_strength := LEAST(ABS(v_rank_slope) * 10, 100);
    ELSIF v_rank_slope > 2 THEN
        v_direction := 'falling';
        v_strength := LEAST(ABS(v_rank_slope) * 10, 100);
    ELSIF v_consistency > 20 THEN
        v_direction := 'volatile';
        v_strength := LEAST(v_consistency * 2, 100);
    ELSE
        v_direction := 'stable';
        v_strength := LEAST(100 - v_consistency * 3, 100);
    END IF;

    -- 计算动量（近期变化加权）
    v_momentum := CASE
        WHEN v_sales_growth > 50 THEN 90
        WHEN v_sales_growth > 30 THEN 70
        WHEN v_sales_growth > 10 THEN 50
        WHEN v_sales_growth > 0 THEN 30
        WHEN v_sales_growth > -10 THEN 10
        ELSE -20
    END;

    -- 预测下一期
    v_predicted_rank := GREATEST(1, ROUND(v_avg_rank + v_rank_slope)::INTEGER);
    v_predicted_sales := ROUND(v_avg_sales * (1 + v_sales_growth / 100))::BIGINT;

    -- 置信度（基于数据点数量）
    v_confidence := LEAST(v_count * 12.5, 100);

    -- 返回结果
    direction := v_direction;
    strength := v_strength;
    momentum := v_momentum;
    consistency := 100 - LEAST(v_consistency * 2, 100);
    avg_rank := v_avg_rank;
    rank_slope := v_rank_slope;
    avg_sales := v_avg_sales;
    sales_growth_rate := v_sales_growth;
    predicted_next_rank := v_predicted_rank;
    predicted_next_sales := v_predicted_sales;
    confidence := v_confidence;
    data_points := v_count;

    RETURN NEXT;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION calculate_product_trend(UUID, INTEGER) IS
'计算产品趋势分析：方向、强度、动量、预测等';

-- 函数：查找相似产品
CREATE OR REPLACE FUNCTION find_similar_products(
    p_product_id UUID,
    p_limit INTEGER DEFAULT 5
)
RETURNS TABLE (
    similar_product_id UUID,
    external_product_id VARCHAR(100),
    title VARCHAR(500),
    category VARCHAR(100),
    similarity_score DECIMAL(5,2),
    common_category BOOLEAN,
    score_diff DECIMAL(5,2)
) AS $$
BEGIN
    RETURN QUERY
    WITH target AS (
        SELECT
            p.category,
            p.title,
            pp.score_total,
            pp.rank_total
        FROM products p
        LEFT JOIN period_products pp ON p.id = pp.product_id
        WHERE p.id = p_product_id
        ORDER BY pp.created_at DESC
        LIMIT 1
    )
    SELECT
        p.id as similar_product_id,
        p.product_id as external_product_id,
        p.title,
        p.category,
        ROUND((
            CASE WHEN p.category = t.category THEN 50 ELSE 0 END +
            CASE WHEN ABS(COALESCE(pp.score_total, 0) - COALESCE(t.score_total, 0)) < 10 THEN 30 ELSE 0 END +
            CASE WHEN ABS(COALESCE(pp.rank_total, 999) - COALESCE(t.rank_total, 999)) < 50 THEN 20 ELSE 0 END
        )::numeric, 2) as similarity_score,
        p.category = t.category as common_category,
        ROUND((COALESCE(pp.score_total, 0) - COALESCE(t.score_total, 0))::numeric, 2) as score_diff
    FROM products p
    LEFT JOIN period_products pp ON p.id = pp.product_id
    CROSS JOIN target t
    WHERE p.id != p_product_id
      AND p.category IS NOT NULL
    ORDER BY similarity_score DESC, pp.score_total DESC NULLS LAST
    LIMIT p_limit;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION find_similar_products(UUID, INTEGER) IS
'查找相似产品：基于类别、评分、排名匹配';

-- 函数：生成周期报告
CREATE OR REPLACE FUNCTION generate_period_report(
    p_period_id UUID
)
RETURNS JSONB AS $$
DECLARE
    v_result JSONB;
BEGIN
    SELECT jsonb_build_object(
        'period_id', p_period_id,
        'generated_at', NOW(),
        'summary', jsonb_build_object(
            'total_products', COUNT(*),
            'new_products', COUNT(*) FILTER (WHERE pp.is_new),
            'rising_products', COUNT(*) FILTER (WHERE pp.is_rising),
            'dark_horse_products', COUNT(*) FILTER (WHERE pp.is_dark_horse),
            'avg_score', ROUND(AVG(pp.score_total)::numeric, 2),
            'top_category', (
                SELECT category FROM products
                WHERE id IN (SELECT product_id FROM period_products WHERE period_id = p_period_id)
                GROUP BY category
                ORDER BY COUNT(*) DESC
                LIMIT 1
            )
        ),
        'top_products', (
            SELECT jsonb_agg(jsonb_build_object(
                'rank', pp.rank_total,
                'title', p.title,
                'score', pp.score_total,
                'sales', pp.sales
            ) ORDER BY pp.rank_total)
            FROM period_products pp
            JOIN products p ON pp.product_id = p.id
            WHERE pp.period_id = p_period_id
            AND pp.rank_total <= 10
        ),
        'category_distribution', (
            SELECT jsonb_object_agg(
                COALESCE(p.category, 'Unknown'),
                cnt
            )
            FROM (
                SELECT p.category, COUNT(*) as cnt
                FROM period_products pp
                JOIN products p ON pp.product_id = p.id
                WHERE pp.period_id = p_period_id
                GROUP BY p.category
            ) t
        )
    )
    INTO v_result
    FROM period_products pp
    WHERE pp.period_id = p_period_id;

    RETURN v_result;
END;
$$ LANGUAGE plpgsql;

COMMENT ON FUNCTION generate_period_report(UUID) IS
'生成周期报告：包含汇总统计、Top产品、类别分布等';

-- 验证示例
-- SELECT * FROM calculate_product_trend('product-uuid-here', 8);
-- SELECT * FROM find_similar_products('product-uuid-here', 5);
-- SELECT generate_period_report('period-uuid-here');
