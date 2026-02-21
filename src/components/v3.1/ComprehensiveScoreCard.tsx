import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { DimensionScoreBar } from './DimensionScoreBar';
import { LazyImage } from './LazyImage';
import type { ProductScores } from '@/utils/localDataScoring';
import { memo } from 'react';

interface ComprehensiveScoreCardProps {
  scores: ProductScores;
}

const DIMENSION_CONFIG = [
  { key: 'ranking_hot_score', name: '榜单热度', weight: 0.25, color: '#6366f1', desc: '基于GMV、点击量、CTR、排名' },
  { key: 'competition_opportunity_score', name: '竞争机会', weight: 0.20, color: '#8b5cf6', desc: '同类产品数量越少，机会越大' },
  { key: 'market_validation_score', name: '市场验证', weight: 0.15, color: '#ec4899', desc: '基于销量和增长率' },
  { key: 'arbitrage_score', name: '价差套利', weight: 0.15, color: '#f59e0b', desc: '基于利润率和折扣空间' },
  { key: 'growth_trend_score', name: '增长趋势', weight: 0.10, color: '#10b981', desc: '基于增长率趋势和幅度' },
  { key: 'visual_trend_match_score', name: '视觉趋势匹配', weight: 0.10, color: '#8b5cf6', desc: '与爆款风格相似度（v3.1.5）' },
  { key: 'category_fit_score', name: '类目适配', weight: 0.05, color: '#f97316', desc: '东南亚热门类目匹配' },
];

export const ComprehensiveScoreCard = memo(function ComprehensiveScoreCard({ scores }: ComprehensiveScoreCardProps) {
  const product = scores.product;

  const getRecommendationBadge = () => {
    switch (scores.recommendation_level) {
      case 'super_opportunity':
        return <Badge className="bg-yellow-500 text-white">⭐⭐⭐ 超级机会</Badge>;
      case 'strong_recommend':
        return <Badge className="bg-green-500 text-white">⭐⭐ 强烈推荐</Badge>;
      case 'recommend':
        return <Badge className="bg-blue-500 text-white">⭐ 推荐</Badge>;
      case 'watch':
        return <Badge variant="secondary">👁️ 观察</Badge>;
      default:
        return <Badge variant="destructive">❌ 不推荐</Badge>;
    }
  };

  // 获取机会标志徽章（v3.1.5：包含视觉趋势商机类型）
  const getOpportunityBadges = () => {
    const badges: JSX.Element[] = [];
    const flags = scores.opportunity_flags;
    const visualAnalysis = scores.visual_trend_analysis;

    // ===== v3.1.5 新增：视觉趋势商机类型 =====
    if (flags.is_follower) {
      badges.push(<Badge key="follower" className="bg-purple-600 text-white">🎯 跟款神器</Badge>);
    }
    if (flags.is_potential_hit) {
      badges.push(<Badge key="potential" className="bg-green-600 text-white">🌱 潜力黑马</Badge>);
    }
    if (flags.is_disruptor) {
      badges.push(<Badge key="disruptor" className="bg-blue-600 text-white">🎨 视觉差异化</Badge>);
    }

    // ===== 原有商机类型 =====
    if (flags.is_super_opportunity) {
      badges.push(<Badge key="super" className="bg-yellow-500 text-white">⭐ 超级机会</Badge>);
    }
    if (flags.is_viral_potential) {
      badges.push(<Badge key="viral" className="bg-pink-500 text-white">🔥 爆款潜力</Badge>);
    }
    if (flags.is_arbitrage_opportunity) {
      badges.push(<Badge key="arbitrage" className="bg-emerald-500 text-white">💰 套利机会</Badge>);
    }
    if (flags.is_blue_ocean) {
      badges.push(<Badge key="blue" className="bg-cyan-500 text-white">🌊 蓝海市场</Badge>);
    }
    if (flags.is_fast_growth) {
      badges.push(<Badge key="growth" className="bg-orange-500 text-white">📈 快速增长</Badge>);
    }

    return badges;
  };

  return (
    <Card>
      <CardHeader>
        {/* 商品图片和基本信息 */}
        <div className="flex gap-4 mb-4">
          {product.images && product.images.length > 0 ? (
            <div className="w-24 h-24 flex-shrink-0 rounded-lg overflow-hidden bg-muted">
              <LazyImage
                src={product.images[0]}
                alt={product.name}
                width={96}
                height={96}
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = 'none';
                }}
              />
            </div>
          ) : (
            <div className="w-24 h-24 flex-shrink-0 rounded-lg bg-muted flex items-center justify-center">
              <span className="text-muted-foreground text-xs">无图片</span>
            </div>
          )}
          <div className="flex-1 min-w-0">
            <CardTitle className="text-lg line-clamp-2">{product.name}</CardTitle>
            <CardDescription className="text-xs mt-1">
              {product.category.primary} • {product.countries.join(', ')}
            </CardDescription>
            <div className="flex gap-2 mt-2 text-sm flex-wrap">
              <span className="text-muted-foreground">价格:</span>
              <span className="font-medium">¥{product.price.value.toFixed(2)}</span>
              <span className="text-muted-foreground ml-2">销量:</span>
              <span className="font-medium">{product.sales.total.toLocaleString()}</span>
              <span className="text-muted-foreground ml-2">利润率:</span>
              <span className="font-medium text-green-600">{product.profitMargin}%</span>
            </div>
            {/* 榜单数据展示 */}
            {product.rankingData && (
              <div className="flex gap-2 mt-2 text-xs text-muted-foreground flex-wrap">
                {product.rankingData.rank && (
                  <span>排名: #{product.rankingData.rank}</span>
                )}
                {product.rankingData.gmv && (
                  <span>GMV: ¥{product.rankingData.gmv.toLocaleString()}</span>
                )}
                {product.rankingData.clicks && (
                  <span>点击: {product.rankingData.clicks.toLocaleString()}</span>
                )}
                {product.rankingData.ctr && (
                  <span>CTR: {(product.rankingData.ctr * 100).toFixed(2)}%</span>
                )}
                {product.rankingData.productCount && (
                  <span>同类产品: {product.rankingData.productCount}</span>
                )}
              </div>
            )}
          </div>
        </div>

        {/* 评分和推荐等级 */}
        <div className="flex justify-between items-start">
          <div>
            <CardTitle>v3.1 优化评分模型</CardTitle>
            <CardDescription>基于真实榜单数据 • 8维度加权评分</CardDescription>
          </div>
          {getRecommendationBadge()}
        </div>
        <div className="mt-4">
          <div className="text-4xl font-bold">{scores.comprehensive_score.toFixed(1)}</div>
          <div className="text-sm text-muted-foreground">综合得分 (满分100)</div>
        </div>

        {/* 机会标志 */}
        {getOpportunityBadges().length > 0 && (
          <div className="flex gap-2 mt-3 flex-wrap">
            {getOpportunityBadges()}
          </div>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {/* v3.1.5: 视觉趋势分析详情 */}
        {scores.visual_trend_analysis && (
          <div className="rounded-lg border bg-muted/50 p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium">视觉趋势分析</span>
              <Badge variant={scores.visual_trend_analysis.confidence === 'high' ? 'default' :
                             scores.visual_trend_analysis.confidence === 'medium' ? 'secondary' : 'outline'}
                    className="text-xs">
                置信度: {scores.visual_trend_analysis.confidence}
              </Badge>
            </div>

            {/* 商机类型说明 */}
            <div className="text-xs text-muted-foreground mb-2">
              {scores.visual_trend_analysis.type === 'follower' && '🎯 跟款神器：与爆款相似度≥90%，直接蹭流量'}
              {scores.visual_trend_analysis.type === 'potential_hit' && '🌱 潜力黑马：符合热门视觉趋势，竞争较小'}
              {scores.visual_trend_analysis.type === 'disruptor' && '🎨 视觉差异化：独特风格，开创蓝海'}
              {scores.visual_trend_analysis.type === 'normal' && '📦 普通商品：无明显趋势特征'}
            </div>

            {/* 匹配的关键词 */}
            {scores.visual_trend_analysis.matchedKeywords &&
             scores.visual_trend_analysis.matchedKeywords.length > 0 && (
              <div className="flex flex-wrap gap-1">
                {scores.visual_trend_analysis.matchedKeywords.map((keyword, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center rounded-md bg-primary/10 px-2 py-1 text-xs font-medium text-primary"
                  >
                    {keyword}
                  </span>
                ))}
              </div>
            )}
          </div>
        )}

        {/* 8维度评分进度条 */}
        {DIMENSION_CONFIG.map(dim => (
          <DimensionScoreBar
            key={dim.key}
            name={dim.name}
            score={scores[dim.key as keyof ProductScores] as number}
            weight={dim.weight}
            color={dim.color}
            description={dim.desc}
          />
        ))}
      </CardContent>
    </Card>
  );
});

ComprehensiveScoreCard.displayName = 'ComprehensiveScoreCard';
