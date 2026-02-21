/**
 * 行动清单组件
 * Phase 5: 行动引导系统 - 执行层
 *
 * 每个推荐商品附带"下一步行动清单"
 */

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Checkbox } from '@/components/ui/checkbox';
import { Progress } from '@/components/ui/progress';
import type { ScoredProduct } from '@/lib/v4.0/ScoringEngine';
import { useUserIntentStore } from '@/stores/user-intent-store';
import {
  CheckCircle2,
  Circle,
  Truck,
  Package,
  Video,
  DollarSign,
  MessageSquare,
  TrendingUp,
  ExternalLink,
} from 'lucide-react';

interface ActionItem {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  estimatedTime: string;
  priority: 'high' | 'medium' | 'low';
  links?: { label: string; url: string }[];
}

interface ActionChecklistProps {
  product: ScoredProduct;
  className?: string;
}

export function ActionChecklist({ product, className = '' }: ActionChecklistProps) {
  const [completedItems, setCompletedItems] = useState<Set<string>>(new Set());
  const persona = useUserIntentStore((state) => state.persona);

  // 生成行动清单
  const getActionItems = (): ActionItem[] => {
    const items: ActionItem[] = [
      {
        id: '1',
        title: '联系供应商',
        description: '确认库存、价格、起订量、交货时间',
        icon: <MessageSquare className="w-4 h-4" />,
        estimatedTime: '30分钟',
        priority: 'high',
        links: [
          { label: '1688', url: 'https://1688.com' },
          { label: '淘宝', url: 'https://taobao.com' },
        ],
      },
      {
        id: '2',
        title: '确认库存',
        description: '核实供应商库存，避免断货风险',
        icon: <Package className="w-4 h-4" />,
        estimatedTime: '15分钟',
        priority: 'high',
      },
      {
        id: '3',
        title: '制定定价策略',
        description: `建议售价区间：根据成本和市场分析`,
        icon: <DollarSign className="w-4 h-4" />,
        estimatedTime: '20分钟',
        priority: 'medium',
      },
      {
        id: '4',
        title: '制作营销视频',
        description: '参考竞品视频，制作差异化内容',
        icon: <Video className="w-4 h-4" />,
        estimatedTime: '2-4小时',
        priority: 'medium',
      },
      {
        id: '5',
        title: '安排物流',
        description: '确认发货方式和物流成本',
        icon: <Truck className="w-4 h-4" />,
        estimatedTime: '20分钟',
        priority: persona === 'newbie' ? 'low' : 'medium',
      },
      {
        id: '6',
        title: '监控数据',
        description: '上架后持续监控点击率、转化率',
        icon: <TrendingUp className="w-4 h-4" />,
        estimatedTime: '每日10分钟',
        priority: 'low',
      },
    ];

    return items;
  };

  const actionItems = getActionItems();

  const toggleItem = (id: string) => {
    setCompletedItems((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  };

  const progress = (completedItems.size / actionItems.length) * 100;

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'high':
        return 'bg-red-100 text-red-700';
      case 'medium':
        return 'bg-yellow-100 text-yellow-700';
      case 'low':
        return 'bg-blue-100 text-blue-700';
      default:
        return 'bg-gray-100 text-gray-700';
    }
  };

  return (
    <Card className={className}>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-lg flex items-center">
            <CheckCircle2 className="w-5 h-5 mr-2 text-primary" />
            行动清单
          </CardTitle>
          <Badge variant="secondary">
            {completedItems.size}/{actionItems.length}
          </Badge>
        </div>
        <Progress value={progress} className="h-2" />
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {actionItems.map((item, index) => {
            const isCompleted = completedItems.has(item.id);

            return (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.05 }}
                className={`p-3 rounded-lg border transition-all ${
                  isCompleted
                    ? 'bg-muted border-muted'
                    : 'bg-white border-border hover:border-primary/50'
                }`}
              >
                <div className="flex items-start gap-3">
                  <Checkbox
                    checked={isCompleted}
                    onCheckedChange={() => toggleItem(item.id)}
                    className="mt-1"
                  />

                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <span
                        className={`text-muted-foreground ${
                          isCompleted ? 'line-through' : ''
                        }`}
                      >
                        {item.icon}
                      </span>
                      <span
                        className={`font-medium ${
                          isCompleted ? 'line-through text-muted-foreground' : ''
                        }`}
                      >
                        {item.title}
                      </span>
                      <Badge className={`text-xs ${getPriorityColor(item.priority)}`}>
                        {item.priority === 'high'
                          ? '高优先级'
                          : item.priority === 'medium'
                          ? '中优先级'
                          : '低优先级'}
                      </Badge>
                    </div>

                    <p
                      className={`text-sm text-muted-foreground mb-2 ${
                        isCompleted ? 'line-through' : ''
                      }`}
                    >
                      {item.description}
                    </p>

                    <div className="flex items-center justify-between">
                      <span className="text-xs text-muted-foreground">
                        预计时间: {item.estimatedTime}
                      </span>

                      {item.links && (
                        <div className="flex gap-2">
                          {item.links.map((link) => (
                            <Button
                              key={link.label}
                              variant="ghost"
                              size="sm"
                              className="h-6 text-xs"
                              onClick={() => window.open(link.url, '_blank')}
                            >
                              {link.label}
                              <ExternalLink className="w-3 h-3 ml-1" />
                            </Button>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>

        {progress === 100 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="mt-4 p-4 bg-green-50 rounded-lg text-center"
          >
            <CheckCircle2 className="w-8 h-8 text-green-500 mx-auto mb-2" />
            <p className="text-sm font-medium text-green-700">
              恭喜！您已完成所有行动项
            </p>
            <p className="text-xs text-green-600 mt-1">
              商品已准备好上架销售
            </p>
          </motion.div>
        )}
      </CardContent>
    </Card>
  );
}

export default ActionChecklist;
