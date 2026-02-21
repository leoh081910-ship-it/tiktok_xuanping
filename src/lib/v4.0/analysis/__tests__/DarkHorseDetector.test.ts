/**
 * DarkHorseDetector 单元测试
 */

import { describe, it, expect, beforeEach } from 'vitest';
import {
  DarkHorseDetector,
  DEFAULT_DARK_HORSE_CRITERIA,
} from '../DarkHorseDetector';
import type { PeriodProductData, DiffData } from '@/types/dual-period';

describe('DarkHorseDetector', () => {
  // 测试数据工厂
  const createMockProduct = (
    overrides: Partial<PeriodProductData> = {}
  ): PeriodProductData => ({
    id: 'test-id',
    periodId: 'period-1',
    productId: 'product-1',
    rankTotal: 15,
    sales: 2800,
    scoreGrowthPotential: 85,
    videoUrls: [],
    createdAt: '2026-02-20T00:00:00Z',
    ...overrides,
  });

  const createMockDiff = (
    overrides: Partial<DiffData> = {}
  ): DiffData => ({
    isNewEntry: false,
    isDropped: false,
    growthRate: 120.5,
    gmvGrowthRate: 100,
    rankChange: 33,
    referenceRank: 48,
    referenceSales: 1200,
    referenceGmv: 6000,
    referencePeriodId: 'period-0',
    hasAssetChange: false,
    newAssets: [],
    replacedAssets: [],
    ...overrides,
  });

  beforeEach(() => {
    // 重置为默认配置
    DarkHorseDetector.setCriteria(DEFAULT_DARK_HORSE_CRITERIA);
  });

  describe('detect', () => {
    it('应该识别常规黑马产品', () => {
      const product = createMockProduct();
      const diff = createMockDiff();

      const result = DarkHorseDetector.detect(product, diff);

      expect(result.isDarkHorse).toBe(true);
      expect(result.confidence).toBeGreaterThan(0);
      expect(result.reasons.length).toBeGreaterThanOrEqual(3);
      expect(result.conditionsMet).toBeGreaterThanOrEqual(3);
    });

    it('应该识别新品黑马', () => {
      const product = createMockProduct({ rankTotal: 20 });
      const diff = createMockDiff({ isNewEntry: true });

      const result = DarkHorseDetector.detect(product, diff);

      expect(result.isDarkHorse).toBe(true);
      expect(result.reasons).toContain('本期排名 #20（头部区间）');
      expect(result.reasons).toContain('机会分数 85.0');
    });

    it('不应该识别非黑马产品', () => {
      const product = createMockProduct({
        rankTotal: 80,
        scoreGrowthPotential: 50,
      });
      const diff = createMockDiff({
        growthRate: 10,
        rankChange: 5,
        referenceRank: 85,
      });

      const result = DarkHorseDetector.detect(product, diff);

      expect(result.isDarkHorse).toBe(false);
      expect(result.confidence).toBe(0);
    });

    it('应该处理缺少参考数据的情况', () => {
      const product = createMockProduct();
      const diff = createMockDiff({
        referenceRank: null,
        referenceSales: null,
      });

      const result = DarkHorseDetector.detect(product, diff);

      expect(result.isDarkHorse).toBe(false);
    });

    it('应该正确计算各项条件', () => {
      const product = createMockProduct();
      const diff = createMockDiff({
        growthRate: 60,     // 满足增长率
        rankChange: 15,     // 满足排名变化
        referenceRank: 50,  // 满足参考期排名范围
      });

      const result = DarkHorseDetector.detect(product, diff);

      expect(result.conditionsMet).toBeGreaterThanOrEqual(3);
      expect(result.score).toBeGreaterThan(0);
    });

    it('应该生成识别理由', () => {
      const product = createMockProduct();
      const diff = createMockDiff();

      const result = DarkHorseDetector.detect(product, diff);

      expect(result.reasons.length).toBeGreaterThan(0);
      expect(result.reasons.some((r) => r.includes('销量增长'))).toBe(true);
      expect(result.reasons.some((r) => r.includes('排名上升'))).toBe(true);
    });
  });

  describe('detectBatch', () => {
    it('应该批量检测黑马', () => {
      const products = [
        createMockProduct({ productId: 'p1' }),
        createMockProduct({ productId: 'p2', rankTotal: 100 }), // 非黑马
        createMockProduct({ productId: 'p3' }),
      ];

      const diffs = new Map([
        ['p1', createMockDiff({ growthRate: 100, rankChange: 20 })],
        ['p2', createMockDiff({ growthRate: 5, rankChange: 2 })], // 非黑马
        ['p3', createMockDiff({ growthRate: 80, rankChange: 15 })],
      ]);

      const results = DarkHorseDetector.detectBatch(products, diffs);

      expect(results.length).toBe(2);
      expect(results[0].product.productId).toBe('p1');
      expect(results[1].product.productId).toBe('p3');
    });

    it('应该按置信度排序', () => {
      const products = [
        createMockProduct({ productId: 'p1' }),
        createMockProduct({ productId: 'p2' }),
      ];

      const diffs = new Map([
        ['p1', createMockDiff({ growthRate: 50, rankChange: 10 })],  // 较低
        ['p2', createMockDiff({ growthRate: 200, rankChange: 50 })], // 较高
      ]);

      const results = DarkHorseDetector.detectBatch(products, diffs);

      expect(results[0].product.productId).toBe('p2'); // 置信度更高的在前
      expect(results[1].product.productId).toBe('p1');
    });
  });

  describe('quickCheck', () => {
    it('应该快速检测潜在黑马', () => {
      const product = createMockProduct();
      const diff = createMockDiff();

      const isPotential = DarkHorseDetector.quickCheck(product, diff);

      expect(isPotential).toBe(true);
    });

    it('应该排除明显非黑马', () => {
      const product = createMockProduct();
      const diff = createMockDiff({
        growthRate: 5,
        rankChange: 2,
      });

      const isPotential = DarkHorseDetector.quickCheck(product, diff);

      expect(isPotential).toBe(false);
    });

    it('应该快速检测新品', () => {
      const product = createMockProduct({ rankTotal: 30 });
      const diff = createMockDiff({ isNewEntry: true });

      const isPotential = DarkHorseDetector.quickCheck(product, diff);

      expect(isPotential).toBe(true);
    });
  });

  describe('getLevel', () => {
    it('应该正确分类超级黑马', () => {
      const level = DarkHorseDetector.getLevel(95);
      expect(level.level).toBe('super');
      expect(level.label).toBe('超级黑马');
    });

    it('应该正确分类高潜黑马', () => {
      const level = DarkHorseDetector.getLevel(80);
      expect(level.level).toBe('high');
      expect(level.label).toBe('高潜黑马');
    });

    it('应该正确分类潜力黑马', () => {
      const level = DarkHorseDetector.getLevel(65);
      expect(level.level).toBe('medium');
      expect(level.label).toBe('潜力黑马');
    });

    it('应该正确分类观察对象', () => {
      const level = DarkHorseDetector.getLevel(50);
      expect(level.level).toBe('low');
      expect(level.label).toBe('观察对象');
    });
  });

  describe('setCriteria', () => {
    it('应该允许自定义标准', () => {
      DarkHorseDetector.setCriteria({
        minGrowthRate: 100, // 更严格
        minRankChange: 20,
      });

      const criteria = DarkHorseDetector.getCriteria();
      expect(criteria.minGrowthRate).toBe(100);
      expect(criteria.minRankChange).toBe(20);
    });

    it('自定义标准应该影响检测结果', () => {
      DarkHorseDetector.setCriteria({
        minGrowthRate: 200, // 非常严格
      });

      const product = createMockProduct();
      const diff = createMockDiff({ growthRate: 100 }); // 不满足新标准

      const result = DarkHorseDetector.detect(product, diff);

      expect(result.isDarkHorse).toBe(false);
    });
  });

  describe('generateReport', () => {
    it('应该生成报告', () => {
      const darkHorses = [
        {
          product: createMockProduct({ productId: 'p1' }),
          result: {
            isDarkHorse: true,
            confidence: 95,
            reasons: ['销量增长 120%', '排名上升 30位'],
            score: 90,
            conditionsMet: 4,
            totalConditions: 5,
          },
        },
        {
          product: createMockProduct({ productId: 'p2' }),
          result: {
            isDarkHorse: true,
            confidence: 70,
            reasons: ['销量增长 60%'],
            score: 60,
            conditionsMet: 3,
            totalConditions: 5,
          },
        },
      ];

      const report = DarkHorseDetector.generateReport(darkHorses);

      expect(report).toContain('黑马产品报告');
      expect(report).toContain('超级黑马');
      expect(report).toContain('潜力黑马');
      expect(report).toContain('95%');
    });

    it('应该处理空列表', () => {
      const report = DarkHorseDetector.generateReport([]);

      expect(report).toContain('未发现黑马产品');
    });
  });

  describe('边界情况', () => {
    it('应该处理增长率为0的情况', () => {
      const product = createMockProduct();
      const diff = createMockDiff({ growthRate: 0 });

      const result = DarkHorseDetector.detect(product, diff);

      expect(result.isDarkHorse).toBe(false);
    });

    it('应该处理排名变化为0的情况', () => {
      const product = createMockProduct();
      const diff = createMockDiff({ rankChange: 0 });

      const result = DarkHorseDetector.detect(product, diff);

      expect(result.isDarkHorse).toBe(false);
    });

    it('应该处理边界值', () => {
      const product = createMockProduct({
        rankTotal: 50, // 刚好在边界
        scoreGrowthPotential: 70, // 刚好达标
      });
      const diff = createMockDiff({
        growthRate: 50, // 刚好达标
        rankChange: 10, // 刚好达标
        referenceRank: 11, // 刚好在范围
      });

      const result = DarkHorseDetector.detect(product, diff);

      expect(result.isDarkHorse).toBe(true);
      expect(result.conditionsMet).toBeGreaterThanOrEqual(3);
    });

    it('应该处理机会分数为null的情况', () => {
      const product = createMockProduct({
        scoreGrowthPotential: undefined,
      });
      const diff = createMockDiff();

      const result = DarkHorseDetector.detect(product, diff);

      // 机会分数为0，不满足条件
      expect(result.reasons.some((r) => r.includes('机会分数'))).toBe(false);
    });
  });
});
