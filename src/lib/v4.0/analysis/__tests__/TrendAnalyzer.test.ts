/**
 * TrendAnalyzer 单元测试
 */

import { describe, it, expect } from 'vitest';
import { TrendAnalyzer } from '../TrendAnalyzer';
import type { PeriodProductData } from '@/types/dual-period';

describe('TrendAnalyzer', () => {
  // 测试数据工厂
  const createMockHistory = (
    count: number,
    trend: 'rising' | 'falling' | 'stable' = 'stable'
  ): PeriodProductData[] => {
    const data: PeriodProductData[] = [];

    for (let i = 0; i < count; i++) {
      let rank = 50;
      let sales = 1000;

      if (trend === 'rising') {
        rank = 50 - i * 5; // 排名上升（数值变小）
        sales = 1000 + i * 200; // 销量增长
      } else if (trend === 'falling') {
        rank = 50 + i * 5; // 排名下降（数值变大）
        sales = 1000 - i * 100; // 销量下降
      }

      data.push({
        id: `id-${i}`,
        periodId: `period-${i}`,
        productId: 'product-1',
        rankTotal: Math.max(1, rank),
        sales: Math.max(0, sales),
        gmv: sales * 5,
        scoreTotal: 80,
        createdAt: `2026-02-${10 + i}T00:00:00Z`,
      });
    }

    return data;
  };

  describe('analyze', () => {
    it('应该处理数据不足的情况', () => {
      const data = createMockHistory(1);
      const analysis = TrendAnalyzer.analyze(data);

      expect(analysis.direction).toBe('stable');
      expect(analysis.strength).toBe(0);
      expect(analysis.confidence).toBe(0);
      expect(analysis.dataPoints).toBe(1);
    });

    it('应该识别上升趋势', () => {
      const data = createMockHistory(5, 'rising');
      const analysis = TrendAnalyzer.analyze(data);

      expect(analysis.direction).toBe('rising');
      expect(analysis.rankSlope).toBeLessThan(0); // 斜率为负表示排名上升
      expect(analysis.salesGrowthRate).toBeGreaterThan(0);
    });

    it('应该识别下降趋势', () => {
      const data = createMockHistory(5, 'falling');
      const analysis = TrendAnalyzer.analyze(data);

      expect(analysis.direction).toBe('falling');
      expect(analysis.rankSlope).toBeGreaterThan(0); // 斜率为正表示排名下降
      expect(analysis.salesGrowthRate).toBeLessThan(0);
    });

    it('应该识别稳定趋势', () => {
      const data = createMockHistory(5, 'stable');
      const analysis = TrendAnalyzer.analyze(data);

      expect(analysis.direction).toBe('stable');
      expect(analysis.rankSlope).toBeCloseTo(0, 1);
    });

    it('应该计算正确的平均值', () => {
      const data = createMockHistory(4, 'stable');
      const analysis = TrendAnalyzer.analyze(data);

      expect(analysis.avgRank).toBe(50);
      expect(analysis.avgSales).toBe(1000);
    });

    it('应该预测下期表现', () => {
      const data = createMockHistory(5, 'rising');
      const analysis = TrendAnalyzer.analyze(data);

      expect(analysis.predictedNextRank).toBeDefined();
      expect(analysis.predictedNextSales).toBeDefined();
      expect(analysis.predictedNextRank).toBeLessThan(50);
      expect(analysis.predictedNextSales).toBeGreaterThan(1000);
    });

    it('应该计算动量', () => {
      const data = createMockHistory(5, 'rising');
      const analysis = TrendAnalyzer.analyze(data);

      expect(analysis.momentum).toBeGreaterThan(0);
      expect(analysis.momentum).toBeLessThanOrEqual(100);
    });

    it('应该计算置信度', () => {
      const data5 = createMockHistory(5);
      const data8 = createMockHistory(8);

      const analysis5 = TrendAnalyzer.analyze(data5);
      const analysis8 = TrendAnalyzer.analyze(data8);

      expect(analysis5.confidence).toBeLessThan(analysis8.confidence);
    });
  });

  describe('predictNext', () => {
    it('应该返回预测结果', () => {
      const data = createMockHistory(5, 'rising');
      const prediction = TrendAnalyzer.predictNext(data);

      expect(prediction.rank).toBeDefined();
      expect(prediction.sales).toBeDefined();
      expect(prediction.confidence).toBeGreaterThan(0);
    });

    it('应该处理数据不足的情况', () => {
      const data = createMockHistory(1);
      const prediction = TrendAnalyzer.predictNext(data);

      expect(prediction.confidence).toBe(0);
    });
  });

  describe('linearRegression', () => {
    it('应该计算正确的线性回归', () => {
      // y = 2x + 1
      const x = [1, 2, 3, 4, 5];
      const y = [3, 5, 7, 9, 11];

      const result = TrendAnalyzer.linearRegression(x, y);

      expect(result.slope).toBeCloseTo(2, 2);
      expect(result.intercept).toBeCloseTo(1, 2);
      expect(result.rSquared).toBeCloseTo(1, 2);
    });

    it('应该处理负斜率', () => {
      // y = -2x + 10
      const x = [1, 2, 3, 4, 5];
      const y = [8, 6, 4, 2, 0];

      const result = TrendAnalyzer.linearRegression(x, y);

      expect(result.slope).toBeCloseTo(-2, 2);
      expect(result.rSquared).toBeCloseTo(1, 2);
    });

    it('应该处理数据不足', () => {
      const x = [1];
      const y = [5];

      const result = TrendAnalyzer.linearRegression(x, y);

      expect(result.slope).toBe(0);
      expect(result.intercept).toBe(5);
    });

    it('应该计算R²', () => {
      // 有噪声的数据
      const x = [1, 2, 3, 4, 5];
      const y = [3, 5.5, 6.5, 9.5, 10]; // 接近但不完全在直线上

      const result = TrendAnalyzer.linearRegression(x, y);

      expect(result.rSquared).toBeGreaterThan(0.8);
      expect(result.rSquared).toBeLessThan(1);
    });
  });

  describe('getDirectionLabel', () => {
    it('应该返回正确的标签', () => {
      expect(TrendAnalyzer.getDirectionLabel('rising')).toBe('上升趋势');
      expect(TrendAnalyzer.getDirectionLabel('falling')).toBe('下降趋势');
      expect(TrendAnalyzer.getDirectionLabel('stable')).toBe('保持稳定');
      expect(TrendAnalyzer.getDirectionLabel('volatile')).toBe('波动较大');
    });
  });

  describe('getDirectionColor', () => {
    it('应该返回正确的颜色', () => {
      expect(TrendAnalyzer.getDirectionColor('rising')).toBe('#10B981');
      expect(TrendAnalyzer.getDirectionColor('falling')).toBe('#EF4444');
      expect(TrendAnalyzer.getDirectionColor('stable')).toBe('#6B7280');
      expect(TrendAnalyzer.getDirectionColor('volatile')).toBe('#F59E0B');
    });
  });

  describe('边界情况', () => {
    it('应该处理销量为0的情况', () => {
      const data: PeriodProductData[] = [
        {
          id: '1',
          periodId: 'p1',
          productId: 'prod1',
          rankTotal: 10,
          sales: 0,
          gmv: 0,
          createdAt: '2026-02-20T00:00:00Z',
        },
        {
          id: '2',
          periodId: 'p2',
          productId: 'prod1',
          rankTotal: 8,
          sales: 100,
          gmv: 500,
          createdAt: '2026-02-21T00:00:00Z',
        },
      ];

      const analysis = TrendAnalyzer.analyze(data);

      expect(analysis.direction).toBe('rising');
      expect(analysis.salesGrowthRate).toBeGreaterThan(0);
    });

    it('应该处理排名为null的情况', () => {
      const data: PeriodProductData[] = [
        {
          id: '1',
          periodId: 'p1',
          productId: 'prod1',
          rankTotal: undefined,
          sales: 1000,
          createdAt: '2026-02-20T00:00:00Z',
        },
        {
          id: '2',
          periodId: 'p2',
          productId: 'prod1',
          rankTotal: undefined,
          sales: 1200,
          createdAt: '2026-02-21T00:00:00Z',
        },
      ];

      const analysis = TrendAnalyzer.analyze(data);

      expect(analysis.avgRank).toBe(999); // 默认值
      expect(analysis.direction).toBe('rising'); // 基于销量判断
    });

    it('应该处理波动数据', () => {
      const data: PeriodProductData[] = [
        { id: '1', periodId: 'p1', productId: 'prod1', rankTotal: 50, sales: 1000, createdAt: '2026-02-20T00:00:00Z' },
        { id: '2', periodId: 'p2', productId: 'prod1', rankTotal: 30, sales: 1200, createdAt: '2026-02-21T00:00:00Z' },
        { id: '3', periodId: 'p3', productId: 'prod1', rankTotal: 60, sales: 800, createdAt: '2026-02-22T00:00:00Z' },
        { id: '4', periodId: 'p4', productId: 'prod1', rankTotal: 20, sales: 1500, createdAt: '2026-02-23T00:00:00Z' },
      ];

      const analysis = TrendAnalyzer.analyze(data);

      expect(analysis.direction).toBe('volatile');
      expect(analysis.consistency).toBeLessThan(50);
    });
  });
});
