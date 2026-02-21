/**
 * 热门机会组件
 * Phase 4: 社会证明系统 - 信任层
 *
 * 显示"大家都在关注"的热门商品
 */

import React, { useEffect, useState } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Flame, TrendingUp, Eye, Clock } from 'lucide-react';

interface TrendingItem {
  id: string;
  rank: number;
  title: string;
  category: string;
  viewCount: number;
  trend: 'up' | 'down' | 'stable';
  hotScore: number;
  timeAgo: string;
}

interface TrendingOpportunitiesProps {
  className?: string;
}

export function TrendingOpportunities({ className = '' }: TrendingOpportunitiesProps) {
  const [trendingItems, setTrendingItems] = useState<TrendingItem[]>([]);
  const [lastHourNew, setLastHourNew] = useState(0);

  // 模拟热门数据
  useEffect(() => {
    const generateTrendingData = (): TrendingItem[] => {
      const categories = ['美妆护肤', '服装配饰', '家居生活', '数码电子', '食品饮料'];
      const items: TrendingItem[] = [];

      for (let i = 1; i <= 10; i++) {
        items.push({
          id: `trending-${i}`,
          rank: i,
          title: `热门商品示例 ${i} - ${categories[Math.floor(Math.random() * categories.length)]}`,
          category: categories[Math.floor(Math.random() * categories.length)],
          viewCount: Math.floor(Math.random() * 1000) + 100,
          trend: Math.random() > 0.4 ? 'up' : Math.random() > 0.5 ? 'stable' : 'down',
          hotScore: Math.floor(Math.random() * 40) + 60,
          timeAgo: `${Math.floor(Math.random() * 60)}分钟前`,
        });
      }

      return items.sort((a, b) => b.hotScore - a.hotScore);
    };

    setTrendingItems(generateTrendingData());
    setLastHourNew(Math.floor(Math.random() * 20) + 5);

    // 每60秒更新
    const interval = setInterval(() => {
      setTrendingItems(generateTrendingData());
      setLastHourNew(Math.floor(Math.random() * 20) + 5);
    }, 60000);

    return () => clearInterval(interval);
  }, []);

  return (
    <Card className={className}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center">
            <Flame className="w-5 h-5 mr-2 text-orange-500" />
            大家都在关注
          </CardTitle>
          <Badge variant="secondary" className="text-xs">
            实时更新
          </Badge>
        </div>
        <p className="text-sm text-muted-foreground">
          过去1小时新增 <span className="font-bold text-primary">{lastHourNew}</span> 个热门机会
        </p>
      </CardHeader>
      <CardContent>
        <ScrollArea className="h-[300px]">
          <div className="space-y-2">
            {trendingItems.map((item, index) => (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
                className="flex items-center gap-3 p-2 rounded-lg hover:bg-muted cursor-pointer transition-colors"
              >
                {/* 排名 */}
                <div
                  className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
                    index < 3
                      ? 'bg-primary text-primary-foreground'
                      : 'bg-muted text-muted-foreground'
                  }`}
                >
                  {item.rank}
                </div>

                {/* 内容 */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium truncate">
                      {item.title}
                    </span>
                    {item.trend === 'up' && (
                      <TrendingUp className="w-3 h-3 text-green-500 shrink-0" />
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Badge variant="outline" className="text-xs">
                      {item.category}
                    </Badge>
                    <span className="flex items-center">
                      <Eye className="w-3 h-3 mr-1" />
                      {item.viewCount}
                    </span>
                    <span className="flex items-center">
                      <Clock className="w-3 h-3 mr-1" />
                      {item.timeAgo}
                    </span>
                  </div>
                </div>

                {/* 热度 */}
                <div className="text-right">
                  <div className="text-sm font-bold text-orange-500">
                    {item.hotScore}°
                  </div>
                  <div className="text-xs text-muted-foreground">热度</div>
                </div>
              </motion.div>
            ))}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  );
}

export default TrendingOpportunities;
