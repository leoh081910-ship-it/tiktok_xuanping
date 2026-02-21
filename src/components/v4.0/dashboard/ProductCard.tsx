/**
 * 产品详情卡片组件
 * 展示单个AggregatedProduct的完整信息
 * 包含：基础信息、排名信息、流量构成、商机分层
 */

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { AggregatedProduct } from '@/lib/v4.0/MultiRankAggregator';
import { TrafficCompositionBar } from './TrafficCompositionBar';

interface ProductCardProps {
  product: AggregatedProduct;
}

export default function ProductCard({ product }: ProductCardProps) {
  const {
    title,
    totalRank,
    totalSales,
    totalGMV,
    category,
    price,
    imageUrl,
    channelPerformance,
  } = product;

  // 格式化数字
  const formatNumber = (num: number | null): string => {
    if (num === null || num === undefined) return 'N/A';
    if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
    if (num >= 1000) return `${(num / 1000).toFixed(1)}K`;
    return num.toLocaleString();
  };

  // 格式化价格
  const formatPrice = (priceRange: typeof price): string => {
    if (!priceRange) return 'N/A';
    const { min, max, currency } = priceRange;
    if (min === max) return `${min.toLocaleString()} ${currency}`;
    return `${min.toLocaleString()} - ${max.toLocaleString()} ${currency}`;
  };

  return (
    <Card className="overflow-hidden">
      <CardHeader>
        <CardTitle className="text-lg flex items-center justify-between">
          <span className="line-clamp-2 flex-1 mr-4">{title}</span>
          {category && (
            <Badge variant="outline" className="flex-shrink-0">
              {category}
            </Badge>
          )}
        </CardTitle>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* 商品图片 */}
        {imageUrl && (
          <div className="w-full h-48 rounded-lg overflow-hidden bg-gray-100">
            <img
              src={imageUrl}
              alt={title}
              className="w-full h-full object-cover"
            />
          </div>
        )}

        {/* 基础信息 */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div>
            <div className="text-sm text-muted-foreground mb-1">总榜排名</div>
            <div className="text-xl font-bold">
              {totalRank ? `#${totalRank}` : '未上榜'}
            </div>
          </div>
          <div>
            <div className="text-sm text-muted-foreground mb-1">7天销量</div>
            <div className="text-xl font-bold">
              {formatNumber(totalSales)}件
            </div>
          </div>
          <div>
            <div className="text-sm text-muted-foreground mb-1">7天GMV</div>
            <div className="text-xl font-bold">
              {formatNumber(totalGMV)}元
            </div>
          </div>
          <div>
            <div className="text-sm text-muted-foreground mb-1">价格</div>
            <div className="text-xl font-bold">
              {formatPrice(price)}
            </div>
          </div>
        </div>

        {/* 各榜单排名 */}
        <div className="space-y-2">
          <div className="text-sm font-medium text-muted-foreground">
            榜单表现
          </div>
          <div className="flex flex-wrap gap-2">
            {product.influencerRank && (
              <Badge variant="secondary">
                👥 达人榜: #{product.influencerRank}
              </Badge>
            )}
            {product.videoRank && (
              <Badge variant="secondary">
                🎬 视频榜: #{product.videoRank}
              </Badge>
            )}
            {product.liveRank && (
              <Badge variant="secondary">
                📺 直播榜: #{product.liveRank}
              </Badge>
            )}
            {product.cardRank && (
              <Badge variant="secondary">
                🛒 商品卡: #{product.cardRank}
              </Badge>
            )}
            {product.newRank && (
              <Badge variant="secondary">
                ⭐ 新品榜: #{product.newRank}
              </Badge>
            )}
          </div>
        </div>

        {/* ✅ 流量构成分析 */}
        <div className="p-4 bg-gray-50 rounded-lg">
          <TrafficCompositionBar product={product} />
        </div>

        {/* 最强渠道提示 */}
        {channelPerformance.bestChannel !== 'total' && (
          <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex items-start gap-2">
              <span className="text-2xl flex-shrink-0">💡</span>
              <div className="flex-1">
                <div className="font-semibold text-blue-900 mb-1">
                  最强渠道识别
                </div>
                <div className="text-sm text-blue-700">
                  {channelPerformance.bestChannel === 'video' && '视频渠道表现最佳，建议加大视频投放'}
                  {channelPerformance.bestChannel === 'live' && '直播渠道表现最佳，建议BD达人合作'}
                  {channelPerformance.bestChannel === 'influencer' && '达人渠道表现最佳，建议联系达人合作'}
                  {channelPerformance.bestChannel === 'card' && '商品卡渠道表现最佳，建议优化商品详情'}
                  {channelPerformance.bestChannel === 'new' && '新品渠道表现最佳，建议加大新品推广'}
                </div>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
