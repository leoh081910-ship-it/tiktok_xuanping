/**
 * V4.0 增强版分析看板
 * 集成智能伙伴进化版组件
 *
 * 新增功能：
 * - Phase 1: 用户意图识别
 * - Phase 2: 决策叙事引擎
 * - Phase 3: 情感激发系统
 * - Phase 4: 社会证明系统
 * - Phase 5: 行动引导系统
 */

import { useMemo, useState } from 'react';
import type { ScoredProduct } from '@/types/v4.0';
import { useNavigate } from 'react-router-dom';
import { useV4Store } from '@/stores/v4.0-store';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ScrollArea } from '@/components/ui/scroll-area';
import { ArrowLeft, RefreshCw, Sparkles, User, TrendingUp, Users, Zap } from 'lucide-react';

// 原有组件
import { DataTable } from '@/components/v4.0/dashboard/DataTable';

// ============ 新增：智能伙伴进化版组件 ============

// Phase 1: 用户意图识别
import { useUserIntentStore } from '@/stores/user-intent-store';

// Phase 2: 决策叙事引擎
import { OpportunityStoryCard } from '@/components/v4.0/narrative/OpportunityStoryCard';
import { ScenarioAnalysisPanel } from '@/components/v4.0/narrative/ScenarioAnalysis';

// Phase 3: 情感激发系统
import { OpportunityHeatIndicator } from '@/components/v4.0/urgency/OpportunityHeatIndicator';
import { FOMOMessaging } from '@/components/v4.0/urgency/FOMOMessaging';
import { GoalProgressTracker } from '@/components/v4.0/engagement/GoalProgressTracker';

// Phase 4: 社会证明系统
import { TrendingOpportunities } from '@/components/v4.0/social/TrendingOpportunities';
import { SuccessStories } from '@/components/v4.0/social/SuccessStories';

// Phase 5: 行动引导系统
import { ActionChecklist } from '@/components/v4.0/action/ActionChecklist';
import { MarketingAssetGenerator } from '@/components/v4.0/action/MarketingAssetGenerator';
import { PricingStrategy } from '@/components/v4.0/action/PricingStrategy';

/**
 * 增强版Dashboard组件
 */
export default function V4DashboardEnhanced() {
  const navigate = useNavigate();
  const { scoredData, reset } = useV4Store();

  // 用户意图状态
  const {
    persona,
    goals,
    isOnboardingComplete,
    showOnboardingAgain,
    getRecommendationExplanation,
  } = useUserIntentStore();

  // 选中的产品（用于智能伙伴分析）
  const [selectedProduct, setSelectedProduct] = useState<ScoredProduct | null>(null);
  const [isProductDetailOpen, setIsProductDetailOpen] = useState(false);

  /**
   * 统计计算
   */
  const stats = useMemo(() => {
    if (!scoredData || !scoredData.products || scoredData.products.length === 0) {
      return {
        totalProducts: 0,
        avgScore: 0,
        highScoreCount: 0,
      };
    }

    const products = scoredData.products;
    const totalProducts = products.length;
    const avgScore = products.reduce((sum, p) => sum + p.scores.totalScore, 0) / totalProducts;
    const highScoreCount = products.filter((p) => p.scores.totalScore >= 80).length;

    return {
      totalProducts,
      avgScore,
      highScoreCount,
    };
  }, [scoredData]);

  /**
   * 重新开始
   */
  const handleRestart = () => {
    reset();
    navigate('/v4.0/upload');
  };

  // 检查是否有数据
  const hasData = scoredData && scoredData.products && scoredData.products.length > 0;

  // 获取用户画像显示名称
  const getPersonaName = () => {
    const names: Record<string, string> = {
      newbie: '新手卖家',
      growing: '成长卖家',
      mature: '成熟卖家',
    };
    return names[persona] || '新手卖家';
  };

  // 获取用户画像图标
  const getPersonaIcon = () => {
    const icons: Record<string, string> = {
      newbie: '🌱',
      growing: '🌿',
      mature: '🌳',
    };
    return icons[persona] || '🌱';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50">
      {/* Header */}
      <header className="border-b bg-white/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <div>
                <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
                  TikTok选品系统 v4.0
                </h1>
                <p className="text-sm text-muted-foreground">智能伙伴进化版</p>
              </div>

              {/* 用户画像标识 */}
              <div className="hidden md:flex items-center gap-2 px-3 py-1.5 bg-primary/10 rounded-full">
                <span className="text-lg">{getPersonaIcon()}</span>
                <span className="text-sm font-medium">{getPersonaName()}</span>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 px-2 text-xs"
                  onClick={showOnboardingAgain}
                >
                  修改
                </Button>
              </div>
            </div>

            <div className="flex gap-2">
              <Button variant="outline" onClick={handleRestart}>
                <RefreshCw className="mr-2 h-4 w-4" />
                重新开始
              </Button>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* 个性化推荐说明 */}
        {isOnboardingComplete && (
          <Alert className="mb-6 bg-primary/5 border-primary/20">
            <Sparkles className="h-4 w-4 text-primary" />
            <AlertTitle className="text-primary">个性化推荐已启用</AlertTitle>
            <AlertDescription className="text-muted-foreground">
              {getRecommendationExplanation()}
            </AlertDescription>
          </Alert>
        )}

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <Card>
            <CardHeader className="pb-3">
              <CardDescription>总商品数</CardDescription>
              <CardTitle className="text-3xl">{stats.totalProducts.toLocaleString()}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardDescription>平均评分</CardDescription>
              <CardTitle className="text-3xl">{stats.avgScore.toFixed(1)}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardDescription>高评分商品</CardDescription>
              <CardTitle className="text-3xl text-green-600">
                {stats.highScoreCount.toLocaleString()}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-3">
              <CardDescription>当前身份</CardDescription>
              <div className="flex items-center gap-2">
                <span className="text-2xl">{getPersonaIcon()}</span>
                <CardTitle className="text-xl">{getPersonaName()}</CardTitle>
              </div>
            </CardHeader>
          </Card>
        </div>

        {/* Main Content */}
        {hasData ? (
          <Tabs defaultValue="smart" className="space-y-6">
            <TabsList className="grid w-full grid-cols-6">
              <TabsTrigger value="smart">
                <Sparkles className="w-4 h-4 mr-1" />
                智能伙伴
              </TabsTrigger>
              <TabsTrigger value="data">数据明细</TabsTrigger>
              <TabsTrigger value="opportunity">商机分层</TabsTrigger>
              <TabsTrigger value="three-dim">三维流量</TabsTrigger>
              <TabsTrigger value="compass">红蓝海图</TabsTrigger>
              <TabsTrigger value="video">视频资产</TabsTrigger>
            </TabsList>

            {/* ============ 智能伙伴标签页 ============ */}
            <TabsContent value="smart" className="space-y-6">
              {/* FOMO消息 */}
              <FOMOMessaging />

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* 左侧：目标进度 + 热门机会 */}
                <div className="space-y-6">
                  <GoalProgressTracker />
                  <TrendingOpportunities />
                  <SuccessStories />
                </div>

                {/* 中间：商品列表 + 叙事卡片 */}
                <div className="lg:col-span-2 space-y-6">
                  {/* 推荐商品列表 */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center">
                        <Sparkles className="w-5 h-5 mr-2 text-primary" />
                        为您推荐的商品
                      </CardTitle>
                      <CardDescription>
                        基于您的{getPersonaName()}身份和{goals.length > 0 ? goals.length : 1}个目标筛选
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <ScrollArea className="h-[400px]">
                        <div className="space-y-4">
                          {scoredData.products
                            .filter((p) => p.scores.totalScore >= 60)
                            .slice(0, 5)
                            .map((product, idx) => (
                              <div
                                key={idx}
                                className="p-4 border rounded-lg hover:border-primary cursor-pointer transition-colors"
                                onClick={() => {
                                  setSelectedProduct(product);
                                  setIsProductDetailOpen(true);
                                }}
                              >
                                <div className="flex items-start gap-4">
                                  {/* 图片 */}
                                  <div className="w-20 h-20 bg-muted rounded overflow-hidden flex-shrink-0">
                                    {product.imageUrl ? (
                                      <img
                                        src={product.imageUrl}
                                        alt={product.title}
                                        className="w-full h-full object-cover"
                                      />
                                    ) : (
                                      <div className="w-full h-full flex items-center justify-center text-2xl">
                                        📦
                                      </div>
                                    )}
                                  </div>

                                  {/* 信息 */}
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 mb-1">
                                      <h4 className="font-medium truncate">{product.title}</h4>
                                      {product.opportunityLayer && (
                                        <Badge
                                          className={
                                            product.opportunityLayer.opportunityType ===
                                            'dark_horse'
                                              ? 'bg-purple-100 text-purple-700'
                                              : product.opportunityLayer.opportunityType ===
                                                'blue_ocean'
                                              ? 'bg-blue-100 text-blue-700'
                                              : 'bg-gray-100'
                                          }
                                        >
                                          {product.opportunityLayer.opportunityType ===
                                            'dark_horse' && '🐴 黑马'}
                                          {product.opportunityLayer.opportunityType ===
                                            'blue_ocean' && '🌊 蓝海'}
                                          {product.opportunityLayer.opportunityType ===
                                            'red_ocean' && '🔴 红海'}
                                          {product.opportunityLayer.opportunityType ===
                                            'live_driven' && '📺 直播'}
                                        </Badge>
                                      )}
                                    </div>

                                    <div className="flex items-center gap-3 text-sm text-muted-foreground">
                                      <span className="font-bold text-primary">
                                        {product.scores.totalScore.toFixed(1)}分
                                      </span>
                                      <span>|</span>
                                      <span>社交{product.scores.socialBuzz.toFixed(0)}</span>
                                      <span>套利{product.scores.priceArbitrage.toFixed(0)}</span>
                                      <span>验证{product.scores.marketValidation.toFixed(0)}</span>
                                    </div>

                                    <p className="text-xs text-muted-foreground mt-2">
                                      点击查看完整分析和行动建议 →
                                    </p>
                                  </div>
                                </div>
                              </div>
                            ))}
                        </div>
                      </ScrollArea>
                    </CardContent>
                  </Card>

                  {/* 选中商品的详细分析 */}
                  {selectedProduct && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <OpportunityStoryCard product={selectedProduct} />
                      <ScenarioAnalysisPanel product={selectedProduct} />
                    </div>
                  )}
                </div>
              </div>
            </TabsContent>

            {/* ============ 数据明细标签页 ============ */}
            <TabsContent value="data">
              <DataTable products={scoredData.products} />
            </TabsContent>

            {/* ============ 商机分层标签页 ============ */}
            <TabsContent value="opportunity">
              <div className="text-center py-12 text-muted-foreground">
                <p>请使用原有的 V4Dashboard 查看商机分层</p>
                <p className="text-sm mt-2">或切换到"智能伙伴"标签页查看个性化推荐</p>
              </div>
            </TabsContent>

            {/* ============ 三维流量标签页 ============ */}
            <TabsContent value="three-dim">
              <div className="text-center py-12 text-muted-foreground">
                <p>请使用原有的 V4Dashboard 查看三维流量分析</p>
              </div>
            </TabsContent>

            {/* ============ 红蓝海图标签页 ============ */}
            <TabsContent value="compass">
              <div className="text-center py-12 text-muted-foreground">
                <p>请使用原有的 V4Dashboard 查看红蓝海图</p>
              </div>
            </TabsContent>

            {/* ============ 视频资产标签页 ============ */}
            <TabsContent value="video">
              <div className="text-center py-12 text-muted-foreground">
                <p>请使用原有的 V4Dashboard 查看视频资产</p>
              </div>
            </TabsContent>
          </Tabs>
        ) : (
          <div className="text-center py-12">
            <p className="text-muted-foreground">暂无数据，请先上传数据文件</p>
            <Button className="mt-4" onClick={handleRestart}>
              去上传
            </Button>
          </div>
        )}
      </main>

      {/* 产品详情对话框 */}
      <Dialog open={isProductDetailOpen} onOpenChange={setIsProductDetailOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          {selectedProduct && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2">
                  <span className="text-2xl">📦</span>
                  {selectedProduct.title}
                </DialogTitle>
                <DialogDescription>
                  综合评分 {selectedProduct.scores.totalScore.toFixed(1)} 分 |{' '}
                  {selectedProduct.opportunityLayer?.opportunityType === 'dark_horse'
                    ? '🐴 黑马机会'
                    : selectedProduct.opportunityLayer?.opportunityType === 'blue_ocean'
                    ? '🌊 蓝海机会'
                    : selectedProduct.opportunityLayer?.opportunityType === 'red_ocean'
                    ? '🔴 红海市场'
                    : selectedProduct.opportunityLayer?.opportunityType === 'live_driven'
                    ? '📺 直播驱动'
                    : '一般机会'}
                </DialogDescription>
              </DialogHeader>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
                {/* 左侧：叙事卡片 + 热度指示器 */}
                <div className="space-y-4">
                  <OpportunityHeatIndicator productId={selectedProduct.id} />
                  <OpportunityStoryCard product={selectedProduct} showScenarios={false} />
                </div>

                {/* 右侧：场景分析 + 行动清单 */}
                <div className="space-y-4">
                  <ScenarioAnalysisPanel product={selectedProduct} />
                  <ActionChecklist product={selectedProduct} />
                </div>
              </div>

              {/* 底部：营销素材 + 定价策略 */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-4">
                <MarketingAssetGenerator product={selectedProduct} />
                <PricingStrategy product={selectedProduct} />
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
