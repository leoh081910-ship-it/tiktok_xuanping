import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { DimensionScoreBar } from './DimensionScoreBar';
import type { ComprehensiveScores } from '@/integrations/v3.1/api';

interface ComprehensiveScoreCardProps {
  scores: ComprehensiveScores;
}

const DIMENSION_CONFIG = [
  { key: 'social_viral_score', name: '社交爆火', weight: 0.25, color: '#6366f1' },
  { key: 'arbitrage_score', name: '价差套利', weight: 0.20, color: '#8b5cf6' },
  { key: 'market_validation_score', name: '市场验证', weight: 0.15, color: '#ec4899' },
  { key: 'image_matching_score', name: '图片匹配', weight: 0.10, color: '#f59e0b' },
  { key: 'ranking_hot_score', name: '榜单热度', weight: 0.10, color: '#10b981' },
  { key: 'keyword_trend_score', name: '关键词趋势', weight: 0.08, color: '#06b6d4' },
  { key: 'rank_trend_score', name: '排名趋势', weight: 0.07, color: '#f97316' },
  { key: 'content_preference_score', name: '内容偏好', weight: 0.05, color: '#84cc16' },
];

export function ComprehensiveScoreCard({ scores }: ComprehensiveScoreCardProps) {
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

  return (
    <Card>
      <CardHeader>
        <div className="flex justify-between items-start">
          <div>
            <CardTitle>v3.1 综合评分</CardTitle>
            <CardDescription>8维度加权评分模型</CardDescription>
          </div>
          {getRecommendationBadge()}
        </div>
        <div className="mt-4">
          <div className="text-4xl font-bold">{scores.comprehensive_score.toFixed(1)}</div>
          <div className="text-sm text-muted-foreground">综合得分 (满分100)</div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        {DIMENSION_CONFIG.map(dim => (
          <DimensionScoreBar
            key={dim.key}
            name={dim.name}
            score={scores[dim.key as keyof ComprehensiveScores] as number}
            weight={dim.weight}
            color={dim.color}
          />
        ))}
      </CardContent>
    </Card>
  );
}
