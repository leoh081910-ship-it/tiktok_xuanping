/**
 * FOMO（错失恐惧）消息组件
 * Phase 3: 情感激发系统 - 动机层
 *
 * 创造紧迫感和行动动机
 */

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { AlertTriangle, Clock, TrendingUp, Users, Zap } from 'lucide-react';

interface FOMOMessage {
  id: string;
  type: 'urgency' | 'social_proof' | 'scarcity' | 'trend';
  message: string;
  icon: React.ReactNode;
}

interface FOMOMessagingProps {
  productId?: string;
  className?: string;
}

export function FOMOMessaging({ productId, className = '' }: FOMOMessagingProps) {
  const [currentMessageIndex, setCurrentMessageIndex] = useState(0);

  // FOMO消息模板
  const messages: FOMOMessage[] = [
    {
      id: '1',
      type: 'urgency',
      message: '过去7天，类似机会平均在3.5天内被抢占',
      icon: <Clock className="w-4 h-4" />,
    },
    {
      id: '2',
      type: 'social_proof',
      message: '您的竞品可能也在关注这个机会',
      icon: <Users className="w-4 h-4" />,
    },
    {
      id: '3',
      type: 'scarcity',
      message: '此机会窗口预计还有5天，建议尽快行动',
      icon: <AlertTriangle className="w-4 h-4" />,
    },
    {
      id: '4',
      type: 'trend',
      message: '该商品热度正在快速上升，现在入场时机最佳',
      icon: <TrendingUp className="w-4 h-4" />,
    },
    {
      id: '5',
      type: 'urgency',
      message: '过去24小时有127人查看了此商品',
      icon: <Zap className="w-4 h-4" />,
    },
  ];

  // 轮播消息
  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentMessageIndex((prev) => (prev + 1) % messages.length);
    }, 8000);

    return () => clearInterval(interval);
  }, [messages.length]);

  const currentMessage = messages[currentMessageIndex];

  return (
    <div className={className}>
      <AnimatePresence mode="wait">
        <motion.div
          key={currentMessage.id}
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 10 }}
          transition={{ duration: 0.5 }}
        >
          <Alert className="bg-orange-50 border-orange-200">
            <div className="flex items-center text-orange-700">
              {currentMessage.icon}
              <AlertDescription className="ml-2 text-sm">
                {currentMessage.message}
              </AlertDescription>
            </div>
          </Alert>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

export default FOMOMessaging;
