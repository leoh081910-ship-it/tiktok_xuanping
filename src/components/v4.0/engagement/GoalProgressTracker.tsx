/**
 * 目标进度追踪器
 * Phase 3: 情感激发系统 - 动机层
 *
 * 使用Goal-Gradient Effect激励行动
 */

import React from 'react';
import { motion } from 'framer-motion';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Target, Trophy, Zap, TrendingUp, CheckCircle2 } from 'lucide-react';
import { useUserIntentStore } from '@/stores/user-intent-store';

interface WeeklyGoal {
  id: string;
  name: string;
  target: number;
  current: number;
  unit: string;
  reward: string;
}

interface GoalProgressTrackerProps {
  className?: string;
}

export function GoalProgressTracker({ className = '' }: GoalProgressTrackerProps) {
  const persona = useUserIntentStore((state) => state.persona);
  const goals = useUserIntentStore((state) => state.goals);

  // 根据用户画像生成目标
  const getWeeklyGoals = (): WeeklyGoal[] => {
    const baseGoals: WeeklyGoal[] = [
      {
        id: '1',
        name: '本周选品目标',
        target: persona === 'newbie' ? 3 : persona === 'growing' ? 5 : 10,
        current: 1,
        unit: '个',
        reward: '解锁高级筛选功能',
      },
      {
        id: '2',
        name: '数据分析深度',
        target: 5,
        current: 2,
        unit: '次',
        reward: '获得专属报告',
      },
    ];

    // 根据目标添加额外目标
    if (goals.includes('quick_scale')) {
      baseGoals.push({
        id: '3',
        name: '快速起量进度',
        target: 1,
        current: 0,
        unit: '个',
        reward: '起量成功徽章',
      });
    }

    return baseGoals;
  };

  const weeklyGoals = getWeeklyGoals();

  return (
    <Card className={className}>
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center">
          <Target className="w-5 h-5 mr-2 text-primary" />
          本周目标进度
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {weeklyGoals.map((goal) => {
          const progress = (goal.current / goal.target) * 100;
          const isCompleted = progress >= 100;

          return (
            <div key={goal.id} className="space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center">
                  {isCompleted ? (
                    <CheckCircle2 className="w-4 h-4 mr-2 text-green-500" />
                  ) : (
                    <Zap className="w-4 h-4 mr-2 text-primary" />
                  )}
                  <span className={`text-sm ${isCompleted ? 'line-through text-muted-foreground' : ''}`}>
                    {goal.name}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium">
                    {goal.current}/{goal.target} {goal.unit}
                  </span>
                  {isCompleted && (
                    <Badge variant="secondary" className="text-xs">
                      <Trophy className="w-3 h-3 mr-1" />
                      完成
                    </Badge>
                  )}
                </div>
              </div>

              <div className="relative">
                <Progress value={progress} className="h-2" />
                {progress > 80 && progress < 100 && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    className="absolute -top-6 right-0 text-xs text-primary font-medium"
                  >
                    还差 {goal.target - goal.current} {goal.unit}！
                  </motion.div>
                )}
              </div>

              {isCompleted && (
                <div className="text-xs text-green-600 flex items-center">
                  <Trophy className="w-3 h-3 mr-1" />
                  奖励：{goal.reward}
                </div>
              )}
            </div>
          );
        })}

        {/* 总体进度 */}
        <div className="pt-4 border-t">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium">总体完成度</span>
            <span className="text-sm font-bold text-primary">
              {Math.round(
                weeklyGoals.reduce((acc, g) => acc + (g.current / g.target) * 100, 0) /
                  weeklyGoals.length
              )}%
            </span>
          </div>
          <Progress
            value={
              weeklyGoals.reduce((acc, g) => acc + (g.current / g.target) * 100, 0) /
              weeklyGoals.length
            }
            className="h-2"
          />
        </div>

        {/* 激励语 */}
        <div className="bg-primary/5 rounded-lg p-3 text-center">
          <p className="text-sm text-muted-foreground">
            {weeklyGoals.every((g) => g.current >= g.target)
              ? '🎉 太棒了！本周目标已全部完成！'
              : '💪 继续加油，离目标越来越近了！'}
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

export default GoalProgressTracker;
