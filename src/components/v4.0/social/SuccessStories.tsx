/**
 * 成功案例展示
 * Phase 4: 社会证明系统 - 信任层
 *
 * 展示使用系统选品的卖家成功案例
 */

import React from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Quote, Star, TrendingUp, Calendar } from 'lucide-react';

interface SuccessStory {
  id: string;
  sellerName: string;
  avatar: string;
  persona: string;
  productCategory: string;
  selectionDate: string;
  results: {
    metric: string;
    value: string;
    improvement: string;
  };
  testimonial: string;
  rating: number;
}

interface SuccessStoriesProps {
  className?: string;
}

export function SuccessStories({ className = '' }: SuccessStoriesProps) {
  // 示例成功案例
  const stories: SuccessStory[] = [
    {
      id: '1',
      sellerName: '张***',
      avatar: '张',
      persona: '新手卖家',
      productCategory: '美妆护肤',
      selectionDate: '2026-01-15',
      results: {
        metric: '首月销售额',
        value: '$12,500',
        improvement: '+180%',
      },
      testimonial: '作为新手，这个系统帮我避了很多坑。推荐的商品确实容易出单，让我快速建立了信心。',
      rating: 5,
    },
    {
      id: '2',
      sellerName: '李***',
      avatar: '李',
      persona: '成长卖家',
      productCategory: '家居生活',
      selectionDate: '2026-01-20',
      results: {
        metric: '利润率提升',
        value: '35%',
        improvement: '+12%',
      },
      testimonial: '八维度评分让我更全面地评估商品，不再只看销量。现在选品更理性，利润也更稳定。',
      rating: 5,
    },
    {
      id: '3',
      sellerName: '王***',
      avatar: '王',
      persona: '成熟卖家',
      productCategory: '数码电子',
      selectionDate: '2026-01-25',
      results: {
        metric: '季度GMV',
        value: '$85,000',
        improvement: '+45%',
      },
      testimonial: '双周期对照功能太实用了，帮我发现了不少黑马商品。数据驱动的选品就是不一样。',
      rating: 5,
    },
  ];

  return (
    <Card className={className}>
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center">
          <TrendingUp className="w-5 h-5 mr-2 text-green-500" />
          卖家成功案例
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {stories.map((story, index) => (
            <motion.div
              key={story.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <Card className="bg-muted/50">
                <CardContent className="p-4">
                  {/* 头部信息 */}
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center">
                      <Avatar className="w-10 h-10 mr-3">
                        <AvatarFallback className="bg-primary/10 text-primary">
                          {story.avatar}
                        </AvatarFallback>
                      </Avatar>
                      <div>
                        <div className="font-medium">{story.sellerName}</div>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground">
                          <Badge variant="secondary" className="text-xs">
                            {story.persona}
                          </Badge>
                          <span>{story.productCategory}</span>
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="flex items-center justify-end">
                        {[...Array(story.rating)].map((_, i) => (
                          <Star
                            key={i}
                            className="w-3 h-3 text-yellow-500 fill-yellow-500"
                          />
                        ))}
                      </div>
                      <div className="text-xs text-muted-foreground flex items-center mt-1">
                        <Calendar className="w-3 h-3 mr-1" />
                        {story.selectionDate}
                      </div>
                    </div>
                  </div>

                  {/* 结果 */}
                  <div className="bg-primary/5 rounded-lg p-3 mb-3">
                    <div className="flex items-center justify-between">
                      <span className="text-sm text-muted-foreground">
                        {story.results.metric}
                      </span>
                      <div className="text-right">
                        <span className="text-lg font-bold text-primary">
                          {story.results.value}
                        </span>
                        <span className="text-sm text-green-500 ml-2">
                          {story.results.improvement}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* 评价 */}
                  <div className="flex items-start">
                    <Quote className="w-4 h-4 mr-2 text-muted-foreground shrink-0 mt-0.5" />
                    <p className="text-sm text-muted-foreground italic">
                      {story.testimonial}
                    </p>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* 统计 */}
        <div className="mt-4 pt-4 border-t grid grid-cols-3 gap-4 text-center">
          <div>
            <div className="text-2xl font-bold text-primary">1,200+</div>
            <div className="text-xs text-muted-foreground">成功选品</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-primary">89%</div>
            <div className="text-xs text-muted-foreground">满意度</div>
          </div>
          <div>
            <div className="text-2xl font-bold text-primary">$2.5M</div>
            <div className="text-xs text-muted-foreground">总GMV</div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

export default SuccessStories;
