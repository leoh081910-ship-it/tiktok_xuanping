/**
 * 定价策略建议
 * Phase 5: 行动引导系统 - 执行层
 *
 * 基于成本和市场数据推荐定价区间
 */

import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { DollarSign, TrendingUp, Package, Calculator, AlertTriangle } from 'lucide-react';
import type { ScoredProduct } from '@/lib/v4.0/ScoringEngine';
import { useUserIntentStore } from '@/stores/user-intent-store';

interface PricingStrategyProps {
  product: ScoredProduct;
  className?: string;
}

export function PricingStrategy({ product, className = '' }: PricingStrategyProps) {
  const persona = useUserIntentStore((state) => state.persona);

  // 计算定价建议
  const calculatePricing = () => {
    // 获取产品价格（假设有CNY价格）
    const costPrice = product.price?.cny || 50; // 默认成本50元

    // 根据用户画像调整利润率
    const marginRates: Record<string, number> = {
      newbie: 0.3,    // 新手30%利润率
      growing: 0.4,   // 成长40%利润率
      mature: 0.5,    // 成熟50%利润率
    };

    const targetMargin = marginRates[persona] || 0.4;

    // 计算建议售价
    const minPrice = costPrice * (1 + targetMargin * 0.8);
    const recommendedPrice = costPrice * (1 + targetMargin);
    const maxPrice = costPrice * (1 + targetMargin * 1.3);

    // 计算利润率
    const minMargin = ((minPrice - costPrice) / minPrice) * 100;
    const recommendedMargin = ((recommendedPrice - costPrice) / recommendedPrice) * 100;
    const maxMargin = ((maxPrice - costPrice) / maxPrice) * 100;

    return {
      costPrice,
      minPrice,
      recommendedPrice,
      maxPrice,
      minMargin,
      recommendedMargin,
      maxMargin,
    };
  };

  const pricing = calculatePricing();

  // 获取定价策略建议
  const getStrategyAdvice = () => {
    const strategies: Record<string, string> = {
      newbie: '建议采用渗透定价策略，以较低价格快速获取市场份额',
      growing: '建议采用竞争定价策略，参考竞品价格进行差异化定价',
      mature: '建议采用价值定价策略，根据品牌溢价能力定价',
    };
    return strategies[persona] || strategies.growing;
  };

  return (
    <Card className={className}>
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center">
          <DollarSign className="w-5 h-5 mr-2 text-primary" />
          定价策略建议
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* 价格区间 */}
        <div className="bg-muted rounded-lg p-4">
          <div className="text-sm text-muted-foreground mb-2">建议售价区间</div>
          <div className="flex items-end justify-between">
            <div className="text-center">
              <div className="text-lg font-bold">¥{pricing.minPrice.toFixed(0)}</div>
              <div className="text-xs text-muted-foreground">最低</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-primary">
                ¥{pricing.recommendedPrice.toFixed(0)}
              </div>
              <div className="text-xs text-primary">推荐</div>
            </div>
            <div className="text-center">
              <div className="text-lg font-bold">¥{pricing.maxPrice.toFixed(0)}</div>
              <div className="text-xs text-muted-foreground">最高</div>
            </div>
          </div>

          {/* 价格条 */}
          <div className="mt-4 relative h-2 bg-gray-200 rounded-full overflow-hidden">
            <div
              className="absolute h-full bg-primary/30 rounded-full"
              style={{ left: '0%', width: '100%' }}
            />
            <div
              className="absolute h-full bg-primary rounded-full"
              style={{ left: '35%', width: '30%' }}
            />
            <div
              className="absolute w-3 h-3 bg-primary rounded-full top-1/2 -translate-y-1/2"
              style={{ left: '50%' }}
            />
          </div>
        </div>

        {/* 利润率 */}
        <div className="grid grid-cols-3 gap-4">
          <div className="text-center p-3 bg-green-50 rounded-lg">
            <div className="text-lg font-bold text-green-600">
              {pricing.minMargin.toFixed(0)}%
            </div>
            <div className="text-xs text-green-600">最低利润率</div>
          </div>
          <div className="text-center p-3 bg-primary/10 rounded-lg">
            <div className="text-lg font-bold text-primary">
              {pricing.recommendedMargin.toFixed(0)}%
            </div>
            <div className="text-xs text-primary">推荐利润率</div>
          </div>
          <div className="text-center p-3 bg-blue-50 rounded-lg">
            <div className="text-lg font-bold text-blue-600">
              {pricing.maxMargin.toFixed(0)}%
            </div>
            <div className="text-xs text-blue-600">最高利润率</div>
          </div>
        </div>

        {/* 成本分析 */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground flex items-center">
              <Package className="w-4 h-4 mr-1" />
              预估成本
            </span>
            <span className="font-medium">¥{pricing.costPrice.toFixed(0)}</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground flex items-center">
              <Calculator className="w-4 h-4 mr-1" />
              建议售价
            </span>
            <span className="font-bold text-primary">
              ¥{pricing.recommendedPrice.toFixed(0)}
            </span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground flex items-center">
              <TrendingUp className="w-4 h-4 mr-1" />
              预期利润
            </span>
            <span className="font-medium text-green-600">
              ¥{(pricing.recommendedPrice - pricing.costPrice).toFixed(0)}/件
            </span>
          </div>
        </div>

        {/* 策略建议 */}
        <div className="bg-primary/5 rounded-lg p-3">
          <div className="flex items-start">
            <AlertTriangle className="w-4 h-4 text-primary mr-2 mt-0.5" />
            <div>
              <div className="text-sm font-medium mb-1">定价策略</div>
              <p className="text-xs text-muted-foreground">{getStrategyAdvice()}</p>
            </div>
          </div>
        </div>

        {/* 注意事项 */}
        <div className="text-xs text-muted-foreground space-y-1">
          <p>• 以上价格为参考值，实际定价请结合竞品分析</p>
          <p>• 建议初期采用较低价格测试市场反应</p>
          <p>• 根据销售数据动态调整价格策略</p>
        </div>
      </CardContent>
    </Card>
  );
}

export default PricingStrategy;
