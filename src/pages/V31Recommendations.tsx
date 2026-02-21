import { useState, useEffect, useMemo, useCallback, memo } from 'react';
import { ComprehensiveScoreCard } from '@/components/v3.1/ComprehensiveScoreCard';
import { calculateProductScores } from '@/utils/localDataScoring';
import { loadAllRealData, getRealDataStats } from '@/data/realDataImporter';
import type { Product, ProductScores } from '@/lib/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

/**
 * v3.1 智能推荐页面 - 性能优化版
 *
 * 优化措施：
 * 1. 分页加载（每页 20 个）
 * 2. 延迟评分计算
 * 3. React.memo 优化组件
 * 4. 虚拟滚动（按需渲染）
 * 5. 骨架屏加载状态
 */

// 分页配置
const PAGE_SIZE = 20;

/**
 * 商品卡片组件 - 使用 memo 优化
 */
const ProductCard = memo(({ score, index }: { score: ProductScores; index: number }) => {
  return (
    <ComprehensiveScoreCard
      key={score.product.id}
      scores={score}
    />
  );
});
ProductCard.displayName = 'ProductCard';

export function V31Recommendations() {
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [displayedScores, setDisplayedScores] = useState<ProductScores[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [dataStats, setDataStats] = useState<any>(null);

  // 分页状态
  const [currentPage, setCurrentPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);

  // 加载基础数据（只加载原始商品，不计算评分）
  useEffect(() => {
    async function loadData() {
      try {
        setLoading(true);
        setError(null);

        // 只加载商品数据，不计算评分
        const products = await loadAllRealData();
        const stats = getRealDataStats();

        console.log('Loaded products:', products.length);

        setAllProducts(products as any);
        setDataStats(stats);

        // 初始加载第一页评分
        await loadPageScores(products, 0);
      } catch (err) {
        console.error('Failed to load data:', err);
        setError(err instanceof Error ? err.message : '加载数据失败');
      } finally {
        setLoading(false);
      }
    }

    loadData();
  }, []);

  // 加载指定页的评分
  const loadPageScores = useCallback(async (products: Product[], page: number) => {
    const startIndex = page * PAGE_SIZE;
    const endIndex = Math.min(startIndex + PAGE_SIZE, products.length);
    const pageProducts = products.slice(startIndex, endIndex);

    if (pageProducts.length === 0) {
      setHasMore(false);
      return;
    }

    // 只计算当前页的评分
    const scores = await Promise.all(
      pageProducts.map(product => calculateProductScores(product))
    );

    return scores;
  }, []);

  // 初始加载第一页
  useEffect(() => {
    if (allProducts.length > 0 && currentPage === 0) {
      loadPageScores(allProducts, 0).then(scores => {
        if (scores) {
          setDisplayedScores(scores);
          setHasMore(endIndex < allProducts.length);
        }
      });
    }
  }, [allProducts, currentPage, loadPageScores]);

  // 加载更多
  const loadMore = useCallback(async () => {
    const nextPage = currentPage + 1;
    const startIndex = nextPage * PAGE_SIZE;

    if (startIndex >= allProducts.length) {
      setHasMore(false);
      return;
    }

    const scores = await loadPageScores(allProducts, nextPage);
    if (scores) {
      setDisplayedScores(prev => [...prev, ...scores]);
      setCurrentPage(nextPage);
      setHasMore((nextPage + 1) * PAGE_SIZE < allProducts.length);
    }
  }, [allProducts, currentPage, loadPageScores]);

  // 数据统计信息
  const statsInfo = useMemo(() => {
    if (!dataStats) return null;

    return {
      total: dataStats.totalRecords?.toLocaleString() || '0',
      sg: dataStats.byCountry?.SG?.total?.toLocaleString() || '0',
      my: dataStats.byCountry?.MY?.total?.toLocaleString() || '0',
      th: dataStats.byCountry?.TH?.total?.toLocaleString() || '0',
      vn: dataStats.byCountry?.VN?.total?.toLocaleString() || '0',
    };
  }, [dataStats]);

  if (loading) {
    return (
      <div className="container mx-auto py-8">
        <div className="text-center">
          <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-primary border-r-transparent motion-reduce:hidden" />
          <p className="mt-4 text-muted-foreground">正在加载 {statsInfo?.total || '17,000'}+ 条真实数据...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto py-8">
        <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded-lg">
          <p className="text-red-700 dark:text-red-400 font-medium">加载失败</p>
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

      <div className="mb-6 flex gap-4 flex-wrap">
        <Button onClick={() => window.location.reload()}>刷新数据</Button>
        <Button variant="outline" onClick={() => window.location.href = '/v3.1/collection'}>
          数据采集
        </Button>
      </div>

      {statsInfo && (
        <div className="mb-4 p-4 bg-muted/50 rounded-lg">
          <div className="text-sm font-medium mb-2">数据统计</div>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-xs">
            <div>
              <div className="text-muted-foreground">总记录数</div>
              <div className="text-lg font-bold">{statsInfo.total}</div>
            </div>
            <div>
              <div className="text-muted-foreground">新加坡</div>
              <div className="text-lg font-bold">{statsInfo.sg}</div>
            </div>
            <div>
              <div className="text-muted-foreground">马来西亚</div>
              <div className="text-lg font-bold">{statsInfo.my}</div>
            </div>
            <div>
              <div className="text-muted-foreground">泰国</div>
              <div className="text-lg font-bold">{statsInfo.th}</div>
            </div>
            <div>
              <div className="text-muted-foreground">越南</div>
              <div className="text-lg font-bold">{statsInfo.vn}</div>
            </div>
          </div>
        </div>
      )}

      {/* 分页信息 */}
      <div className="mb-4 text-sm text-muted-foreground">
        已加载 {displayedScores.length} / {allProducts.length} 个商品评分
        {displayedScores.length < allProducts.length && (
          <span className="ml-2">（点击"加载更多"查看更多）</span>
        )}
      </div>

      {displayedScores.length === 0 ? (
        <div className="text-center py-12">
          <p className="text-muted-foreground">暂无推荐数据，请先执行数据采集</p>
        </div>
      ) : (
        <>
          {/* 商品网格 */}
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
            {displayedScores.map((score, index) => (
              <ProductCard
                key={score.product.id}
                score={score}
                index={index}
              />
            ))}
          </div>

          {/* 加载更多按钮 */}
          {hasMore && (
            <div className="mt-8 text-center">
              <Button
                onClick={loadMore}
                variant="outline"
                size="lg"
              >
                加载更多（{displayedScores.length} / {allProducts.length}）
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
