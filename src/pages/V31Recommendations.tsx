import { useState, useEffect } from 'react';
import { ComprehensiveScoreCard } from '@/components/v3.1/ComprehensiveScoreCard';
import { useComprehensiveScores } from '@/integrations/v3.1/api';
import { Button } from '@/components/ui/button';

export function V31Recommendations() {
  const { scores, loading, error, getRecommendations } = useComprehensiveScores();
  const [filters, setFilters] = useState({
    countries: ['SG', 'MY', 'TH', 'VN'],
    min_score: 70,
    min_profit_margin: 15,
  });

  useEffect(() => {
    getRecommendations(filters);
  }, []);

  if (loading) {
    return (
      <div className="container mx-auto py-8">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary border-r-transparent motion-reduce:hidden" />
          <p className="mt-4 text-muted-foreground">加载中...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto py-8">
        <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded-lg">
          <p className="text-red-700 dark:text-red-400 font-medium">错误</p>
          <p className="text-sm text-red-600 dark:text-red-500">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">v3.1 智能推荐</h1>
        <p className="text-muted-foreground">基于8维度评分的综合商品推荐</p>
      </div>

      <div className="mb-6 flex gap-4">
        <Button onClick={() => getRecommendations(filters)}>刷新推荐</Button>
        <Button variant="outline" onClick={() => window.location.href = '/v3.1/collection'}>
          数据采集
        </Button>
      </div>

      {scores.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-muted-foreground">暂无推荐数据，请先执行数据采集</p>
        </div>
      ) : (
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {scores.map(score => (
            <ComprehensiveScoreCard key={score.product_id} scores={score} />
          ))}
        </div>
      )}
    </div>
  );
}
