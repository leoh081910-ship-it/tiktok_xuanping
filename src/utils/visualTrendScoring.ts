/**
 * 视觉趋势评分模块
 *
 * 用途：基于文本标签的视觉趋势匹配评分（v3.1.5 替代方案）
 * 版本：v3.1.5
 *
 * 核心思路：
 * - 提取榜单热门视觉关键词
 * - 匹配商机商品的视觉关键词
 * - 识别三种商机类型：跟款神器、潜力黑马、视觉差异化
 */

import type { Product } from '@/lib/types';

/**
 * 视觉趋势分析结果
 */
export interface VisualTrendAnalysis {
  /** 视觉趋势得分 (0-100) */
  score: number;

  /** 商机类型 */
  type: 'follower' | 'potential_hit' | 'disruptor' | 'normal';

  /** 置信度 */
  confidence: 'high' | 'medium' | 'low';

  /** 匹配的关键词 */
  matchedKeywords: string[];

  /** 当前热门关键词列表 */
  trendKeywords: string[];

  /** 说明 */
  description: string;

  /** 相似度（仅用于 AI 视觉 API 方案） */
  similarity?: number;
}

/**
 * v3.1.5: 基于文本标签的视觉趋势评分（替代方案）
 *
 * @param product - 商机商品
 * @param trendKeywords - 热门视觉关键词列表
 * @returns 视觉趋势得分 (0-100)
 *
 * @example
 * ```typescript
 * const product = loadProduct();
 * const trendKeywords = ['y2k', 'pearl', 'beaded', 'vintage'];
 * const score = calculateVisualTrendScore_TextBased(product, trendKeywords);
 * // => 80 (命中了 2 个热门词)
 * ```
 */
export function calculateVisualTrendScore_TextBased(
  product: Product,
  trendKeywords: string[]
): number {
  // 合并标题、标签、描述文本
  const productText = (
    product.name + ' ' +
    (product.tiktokData?.hashtags?.join(' ') || '') + ' ' +
    (product.description || '')
  ).toLowerCase();

  let matchCount = 0;
  const matchedKeywords: string[] = [];

  // 统计匹配的视觉词
  trendKeywords.forEach(keyword => {
    if (productText.includes(keyword)) {
      matchCount++;
      matchedKeywords.push(keyword);
    }
  });

  // 评分规则（v3.1.5）
  if (matchCount >= 4) return 100; // 命中4个+热门词，完美踩中趋势
  if (matchCount === 3) return 90;
  if (matchCount === 2) return 80;  // 符合热门风格
  if (matchCount === 1) return 60;  // 有点趋势
  return 40; // 风格迥异
}

/**
 * 视觉趋势分析（完整版）
 *
 * @param product - 商机商品
 * @param trendKeywords - 热门视觉关键词列表
 * @param rankingData - 榜单数据（可选，用于识别"视觉差异化"类型）
 * @returns 视觉趋势分析结果
 *
 * @example
 * ```typescript
 * const product = loadProduct();
 * const trendKeywords = await loadTrendKeywords();
 * const analysis = analyzeVisualTrend(product, trendKeywords);
 *
 * console.log('视觉趋势得分:', analysis.score);
 * console.log('商机类型:', analysis.type);
 * console.log('置信度:', analysis.confidence);
 * console.log('命中关键词:', analysis.matchedKeywords);
 * console.log('说明:', analysis.description);
 * ```
 */
export function analyzeVisualTrend(
  product: Product,
  trendKeywords: string[],
  rankingData?: Product['rankingData']
): VisualTrendAnalysis {
  const score = calculateVisualTrendScore_TextBased(product, trendKeywords);

  // 提取匹配的关键词
  const productText = (
    product.name + ' ' +
    (product.tiktokData?.hashtags?.join(' ') || '') + ' ' +
    (product.description || '')
  ).toLowerCase();

  const matchedKeywords = trendKeywords.filter(kw => productText.includes(kw));

  // 识别商机类型
  let type: VisualTrendAnalysis['type'];
  let confidence: VisualTrendAnalysis['confidence'];
  let description: string;

  if (score >= 90) {
    type = 'follower';
    confidence = 'high';
    description = '跟款神器：直接蹭流量，转化率有保障';
  } else if (score >= 60) {
    type = 'potential_hit';
    confidence = 'medium';
    description = '潜力黑马：符合审美趋势，有爆款潜质';
  } else {
    // 检查是否为"视觉差异化"类型
    const ctr = rankingData?.ctr ? rankingData.ctr * 100 : 0;

    if (ctr > 3) {
      // CTR > 3% 但视觉匹配度低 → 视觉差异化
      type = 'disruptor';
      confidence = 'low';
      description = '视觉差异化：开创了新画风蓝海商机';
    } else {
      type = 'normal';
      confidence = 'low';
      description = '普通商品：视觉风格不符合当前趋势';
    }
  }

  return {
    score,
    type,
    confidence,
    matchedKeywords,
    trendKeywords,
    description,
  };
}

/**
 * 批量分析视觉趋势
 *
 * @param products - 商机商品列表
 * @param trendKeywords - 热门视觉关键词列表
 * @returns 视觉趋势分析结果数组
 */
export function analyzeVisualTrends(
  products: Product[],
  trendKeywords: string[]
): VisualTrendAnalysis[] {
  return products.map(product =>
    analyzeVisualTrend(product, trendKeywords, product.rankingData)
  );
}

/**
 * 筛选特定类型的商机
 *
 * @param analyses - 视觉趋势分析结果数组
 * @param type - 商机类型
 * @returns 筛选后的分析结果
 */
export function filterByOpportunityType(
  analyses: VisualTrendAnalysis[],
  type: VisualTrendAnalysis['type']
): VisualTrendAnalysis[] {
  return analyses.filter(analysis => analysis.type === type);
}

/**
 * 统计商机类型分布
 *
 * @param analyses - 视觉趋势分析结果数组
 * @returns 商机类型统计
 */
export function getOpportunityTypeStats(
  analyses: VisualTrendAnalysis[]
): Record<VisualTrendAnalysis['type'], { count: number; percentage: number }> {
  const stats: Record<VisualTrendAnalysis['type'], { count: number; percentage: number }> = {
    follower: { count: 0, percentage: 0 },
    potential_hit: { count: 0, percentage: 0 },
    disruptor: { count: 0, percentage: 0 },
    normal: { count: 0, percentage: 0 },
  };

  // 统计各类型数量
  analyses.forEach(analysis => {
    stats[analysis.type].count++;
  });

  // 计算百分比
  const total = analyses.length;
  Object.keys(stats).forEach(key => {
    const type = key as VisualTrendAnalysis['type'];
    stats[type].percentage = total > 0 ? (stats[type].count / total) * 100 : 0;
  });

  return stats;
}

/**
 * 生成视觉趋势分析报告
 *
 * @param analyses - 视觉趋势分析结果数组
 * @returns 分析报告文本
 */
export function generateVisualTrendReport(analyses: VisualTrendAnalysis[]): string {
  const stats = getOpportunityTypeStats(analyses);

  const lines: string[] = [
    '# 视觉趋势分析报告',
    '',
    '## 📊 商机类型分布',
    '',
    `| 类型 | 数量 | 占比 |`,
    `|------|------|------|`,
    `| 跟款神器 (Follower) | ${stats.follower.count} | ${stats.follower.percentage.toFixed(1)}% |`,
    `| 潜力黑马 (Potential Hit) | ${stats.potential_hit.count} | ${stats.potential_hit.percentage.toFixed(1)}% |`,
    `| 视觉差异化 (Disruptor) | ${stats.disruptor.count} | ${stats.disruptor.percentage.toFixed(1)}% |`,
    `| 普通商品 (Normal) | ${stats.normal.count} | ${stats.normal.percentage.toFixed(1)}% |`,
    '',
    `**总计**: ${analyses.length} 个商品`,
    '',
    '## 💡 商机类型说明',
    '',
    '### 1️⃣ 跟款神器 (The Follower)',
    '',
    '**特征**:',
    '- 图片与当前榜单 No.1 爆款相似度极高',
    '- 视觉趋势匹配度 = 90-100 分',
    '',
    '**价值**:',
    '- ✅ 直接蹭流量，转化率有保障',
    '- ✅ 适合快速跟卖',
    '- ✅ 风险低，成功率高',
    '',
    '### 2️⃣ 潜力黑马 (The Potential Hit)',
    '',
    '**特征**:',
    '- 图片风格符合当下热门"视觉标签"',
    '- 虽不是同款，但"味儿对了"',
    '- 视觉趋势标签命中 1-2 个',
    '',
    '**价值**:',
    '- ✅ 符合审美趋势',
    '- ✅ 有爆款潜质',
    '- ✅ 竞争相对较小',
    '',
    '### 3️⃣ 视觉差异化 (The Disruptor)',
    '',
    '**特征**:',
    '- 与榜单图片完全不同',
    '- 但点击率（CTR）数据却很高',
    '- 开创了新画风蓝海',
    '',
    '**价值**:',
    '- ✅ 避开红海竞争',
    '- ✅ 创新视觉风格',
    '- ✅ 差异化竞争优势',
    '',
    '## 🔍 Top 10 跟款神器',
    '',
  ];

  // 添加 Top 10 跟款神器
  const topFollowers = filterByOpportunityType(analyses, 'follower')
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);

  if (topFollowers.length > 0) {
    topFollowers.forEach((analysis, index) => {
      lines.push(`${index + 1}. **得分**: ${analysis.score} | **命中关键词**: ${analysis.matchedKeywords.join(', ')}`);
    });
  } else {
    lines.push('暂无跟款神器商品');
  }

  lines.push('');
  lines.push('## 🚀 Top 10 潜力黑马');
  lines.push('');

  // 添加 Top 10 潜力黑马
  const topPotentialHits = filterByOpportunityType(analyses, 'potential_hit')
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);

  if (topPotentialHits.length > 0) {
    topPotentialHits.forEach((analysis, index) => {
      lines.push(`${index + 1}. **得分**: ${analysis.score} | **命中关键词**: ${analysis.matchedKeywords.join(', ')}`);
    });
  } else {
    lines.push('暂无潜力黑马商品');
  }

  lines.push('');
  lines.push('---');
  lines.push('');
  lines.push(`**生成时间**: ${new Date().toISOString()}`);
  lines.push(`**数据版本**: v3.1.5 (文本标签匹配)`);

  return lines.join('\n');
}
