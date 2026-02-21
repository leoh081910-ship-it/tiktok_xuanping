/**
 * DiffCalculator 单元测试
 */

import { describe, it, expect, beforeEach } from 'vitest';
import {
  DiffCalculator,
  DEFAULT_NORMALIZATION_CONFIG,
} from '../DiffCalculator';
import type { PeriodProductData, PeriodInfo } from '@/types/dual-period';

describe('DiffCalculator', () => {
  // 测试数据工厂
  const createMockProduct = (
    overrides: Partial<PeriodProductData> = {}
  ): PeriodProductData => ({
    id: 'test-id',
    periodId: 'period-1',
    productId: 'product-1',
    rankTotal: 10,
    sales: 1000,
    gmv: 5000,
    videoUrls: ['https://example.com/video1.mp4'],
    createdAt: '2026-02-20T00:00:00Z',
    ...overrides,
  });

  const createMockPeriod = (
    overrides: Partial<PeriodInfo> = {}
  ): PeriodInfo => ({
    id: 'period-1',
    periodDate: '2026-02-20',
    periodType: 'week',
    year: 2026,
    month: 2,
    weekNumber: 8,
    dateStart: '2026-02-14',
    dateEnd: '2026-02-20',
    country: 'ALL',
    ...overrides,
  });

  describe('calculateDiff', () => {
    it('应该正确识别新品', () => {
      const current = createMockProduct();
      const diff = DiffCalculator.calculateDiff(current, null);

      expect(diff.isNewEntry).toBe(true);
      expect(diff.growthRate).toBeNull();
      expect(diff.rankChange).toBeNull();
      expect(diff.newAssets).toEqual(current.videoUrls);
    });

    it('应该正确计算排名变化', () => {
      const current = createMockProduct({ rankTotal: 10 });
      const reference = createMockProduct({ rankTotal: 45 });

      const diff = DiffCalculator.calculateDiff(current, reference);

      // 排名从45上升到10，变化为+35
      expect(diff.rankChange).toBe(35);
      expect(diff.referenceRank).toBe(45);
    });

    it('应该正确计算增长率', () => {
      const current = createMockProduct({ sales: 1000 });
      const reference = createMockProduct({ sales: 800 });

      const diff = DiffCalculator.calculateDiff(current, reference);

      // (1000 - 800) / 800 * 100 = 25%
      expect(diff.growthRate).toBe(25);
    });

    it('应该处理参考期销量为0的情况', () => {
      const current = createMockProduct({ sales: 1000 });
      const reference = createMockProduct({ sales: 0 });

      const diff = DiffCalculator.calculateDiff(current, reference);

      expect(diff.growthRate).toBeNull();
    });

    it('应该检测视频素材更替', () => {
      const current = createMockProduct({
        videoUrls: ['https://example.com/video1.mp4', 'https://example.com/video2.mp4'],
      });
      const reference = createMockProduct({
        videoUrls: ['https://example.com/video1.mp4', 'https://example.com/video3.mp4'],
      });

      const diff = DiffCalculator.calculateDiff(current, reference);

      expect(diff.hasAssetChange).toBe(true);
      expect(diff.newAssets).toContain('https://example.com/video2.mp4');
      expect(diff.replacedAssets).toContain('https://example.com/video3.mp4');
    });

    it('应该处理排名为0的情况', () => {
      const current = createMockProduct({ rankTotal: 0 });
      const reference = createMockProduct({ rankTotal: 50 });

      const diff = DiffCalculator.calculateDiff(current, reference);

      // 排名从50上升到0，变化为+50
      expect(diff.rankChange).toBe(50);
    });

    it('应该处理null值', () => {
      const current = createMockProduct({
        rankTotal: undefined,
        sales: undefined,
        gmv: undefined,
      });
      const reference = createMockProduct({
        rankTotal: 50,
        sales: 1000,
        gmv: 5000,
      });

      const diff = DiffCalculator.calculateDiff(current, reference);

      expect(diff.rankChange).toBeNull();
      expect(diff.growthRate).toBeNull();
      expect(diff.gmvGrowthRate).toBeNull();
    });
  });

  describe('calculateAlignedGrowth', () => {
    it('应该正确计算相同周期的增长率', () => {
      const growth = DiffCalculator.calculateAlignedGrowth(
        1000,
        800,
        'week',
        'week'
      );

      expect(growth).toBe(25);
    });

    it('应该正确处理周期对齐（周vs月）', () => {
      // 本期：周销量1000
      // 参考期：月销量4000（约等于周销量1000）
      const growth = DiffCalculator.calculateAlignedGrowth(
        1000,
        4000,
        'week',
        'month'
      );

      // 4000月销标准化为周销：4000 * 0.25 = 1000
      // 增长率 = (1000 - 1000) / 1000 * 100 = 0%
      expect(growth).toBe(0);
    });

    it('应该正确处理周期对齐（日vs周）', () => {
      // 本期：日销量150
      // 参考期：周销量1000
      const growth = DiffCalculator.calculateAlignedGrowth(
        150,
        1000,
        'day',
        'week'
      );

      // 150日销标准化为周销：150 * 7 = 1050
      // 增长率 = (1050 - 1000) / 1000 * 100 = 5%
      expect(growth).toBe(5);
    });

    it('应该处理参考值为0的情况', () => {
      const growth = DiffCalculator.calculateAlignedGrowth(
        1000,
        0,
        'week',
        'week'
      );

      expect(growth).toBeNull();
    });

    it('应该处理参考值为null的情况', () => {
      const growth = DiffCalculator.calculateAlignedGrowth(
        1000,
        null as unknown as number,
        'week',
        'week'
      );

      expect(growth).toBeNull();
    });
  });

  describe('normalizeToWeekly', () => {
    it('应该正确标准化日数据', () => {
      const normalized = DiffCalculator.normalizeToWeekly(100, 'day');
      expect(normalized).toBe(700); // 100 * 7
    });

    it('应该正确标准化周数据', () => {
      const normalized = DiffCalculator.normalizeToWeekly(100, 'week');
      expect(normalized).toBe(100); // 100 * 1
    });

    it('应该正确标准化月数据', () => {
      const normalized = DiffCalculator.normalizeToWeekly(100, 'month');
      expect(normalized).toBe(25); // 100 * 0.25
    });
  });

  describe('calculateDiffBatch', () => {
    it('应该批量计算差异', () => {
      const currentProducts = [
        createMockProduct({ productId: 'p1', sales: 1000 }),
        createMockProduct({ productId: 'p2', sales: 2000 }),
        createMockProduct({ productId: 'p3', sales: 3000 }),
      ];

      const referenceProducts = new Map([
        ['p1', createMockProduct({ productId: 'p1', sales: 800 })],
        ['p2', createMockProduct({ productId: 'p2', sales: 2000 })],
        // p3 是新品
      ]);

      const diffs = DiffCalculator.calculateDiffBatch(
        currentProducts,
        referenceProducts
      );

      expect(diffs.size).toBe(3);
      expect(diffs.get('p1')?.growthRate).toBe(25);
      expect(diffs.get('p2')?.growthRate).toBe(0);
      expect(diffs.get('p3')?.isNewEntry).toBe(true);
    });
  });

  describe('detectAssetChange', () => {
    it('应该检测无变化', () => {
      const urls = ['https://example.com/video1.mp4'];
      const result = DiffCalculator.detectAssetChange(urls, urls);

      expect(result.hasChange).toBe(false);
      expect(result.newAssets).toHaveLength(0);
      expect(result.replacedAssets).toHaveLength(0);
    });

    it('应该检测新增素材', () => {
      const current = ['https://example.com/video1.mp4', 'https://example.com/video2.mp4'];
      const reference = ['https://example.com/video1.mp4'];

      const result = DiffCalculator.detectAssetChange(current, reference);

      expect(result.hasChange).toBe(true);
      expect(result.newAssets).toEqual(['https://example.com/video2.mp4']);
      expect(result.replacedAssets).toHaveLength(0);
    });

    it('应该检测被替换的素材', () => {
      const current = ['https://example.com/video1.mp4'];
      const reference = ['https://example.com/video1.mp4', 'https://example.com/video2.mp4'];

      const result = DiffCalculator.detectAssetChange(current, reference);

      expect(result.hasChange).toBe(true);
      expect(result.newAssets).toHaveLength(0);
      expect(result.replacedAssets).toEqual(['https://example.com/video2.mp4']);
    });

    it('应该处理URL查询参数', () => {
      const current = ['https://example.com/video1.mp4?v=2'];
      const reference = ['https://example.com/video1.mp4?v=1'];

      const result = DiffCalculator.detectAssetChange(current, reference);

      // 应该忽略查询参数，认为没有变化
      expect(result.hasChange).toBe(false);
    });
  });

  describe('getRankChangeLevel', () => {
    it('应该正确分类飙升', () => {
      const result = DiffCalculator.getRankChangeLevel(50);
      expect(result.level).toBe('skyrocketing');
      expect(result.label).toBe('飙升');
    });

    it('应该正确分类上升', () => {
      const result = DiffCalculator.getRankChangeLevel(10);
      expect(result.level).toBe('rising');
      expect(result.label).toBe('上升');
    });

    it('应该正确分类持平', () => {
      const result = DiffCalculator.getRankChangeLevel(5);
      expect(result.level).toBe('stable');
      expect(result.label).toBe('持平');
    });

    it('应该正确分类下降', () => {
      const result = DiffCalculator.getRankChangeLevel(-15);
      expect(result.level).toBe('falling');
      expect(result.label).toBe('下降');
    });

    it('应该正确分类暴跌', () => {
      const result = DiffCalculator.getRankChangeLevel(-50);
      expect(result.level).toBe('plummeting');
      expect(result.label).toBe('暴跌');
    });

    it('应该处理新品（null）', () => {
      const result = DiffCalculator.getRankChangeLevel(null);
      expect(result.level).toBe('stable');
      expect(result.label).toBe('新上榜');
    });
  });

  describe('getGrowthLevel', () => {
    it('应该正确分类爆发增长', () => {
      const result = DiffCalculator.getGrowthLevel(100);
      expect(result.level).toBe('explosive');
      expect(result.label).toBe('爆发增长');
    });

    it('应该正确分类高速增长', () => {
      const result = DiffCalculator.getGrowthLevel(50);
      expect(result.level).toBe('high');
      expect(result.label).toBe('高速增长');
    });

    it('应该正确分类负增长', () => {
      const result = DiffCalculator.getGrowthLevel(-10);
      expect(result.level).toBe('negative');
      expect(result.label).toBe('下降');
    });

    it('应该处理null', () => {
      const result = DiffCalculator.getGrowthLevel(null);
      expect(result.level).toBe('none');
      expect(result.label).toBe('无数据');
    });
  });

  describe('setConfig', () => {
    beforeEach(() => {
      // 重置为默认配置
      DiffCalculator.setConfig(DEFAULT_NORMALIZATION_CONFIG);
    });

    it('应该允许自定义标准化配置', () => {
      DiffCalculator.setConfig({
        daysMap: {
          day: 7,
          week: 1,
          month: 0.23, // 更精确的月->周转换
        },
      });

      const normalized = DiffCalculator.normalizeToWeekly(100, 'month');
      expect(normalized).toBe(23);
    });
  });
});
